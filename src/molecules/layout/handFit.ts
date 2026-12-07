// "Fit to your hand" on a flat board, the 2D way: a hand measured with a ruler, where its fingertips rest in typing
// posture, and the columns' spread, stagger and splay and the thumb zone's anchor that put a key under each.
//
// The hand is a right hand seen from above, palm down, in millimetres: x across it toward the pinky, y along it from the
// wrist crease toward the fingers. A left hand is its mirror image.
import type {Msg} from "../../i18n";
import {
    AnchorShift, Edit, EditSite, Length, applyEdits, findAnchorShift, findChildValue, findSite, formatLength, isPlainNumber, parseLength,
} from "../../utils/layoutEdit";
import {Point, Points, Units, Vec, columnFrame, columnOrder, format, rotate, round, rowOrder} from "./geometry";

export const FINGERS = ['index', 'middle', 'ring', 'pinky'] as const;
export type Finger = typeof FINGERS[number];

export type Hand = {
    // from the wrist crease to the fingertip, straight along the hand: palm up, fingers straight and together
    tip: Record<Finger, number>,
    // the finger: from the crease where it meets the palm to its tip
    finger: Record<Finger, number>,
    // the palm's width across the knuckles
    palm: number,
    // from the index fingertip to the pinky's, resting in typing posture
    span: number,
    // from the thumb tip to the index fingertip and to the pinky's, in typing posture
    thumb: { index: number, pinky: number },
    // how far forward of its knuckle a fingertip rests, as a share of the finger's length (%): 100 for fingers nearly
    // straight, less for curled ones
    reach: number,
};

// a hand of about the middle of adults' sizes
export const DEFAULT_HAND: Hand = {
    tip: {index: 175, middle: 185, ring: 178, pinky: 157},
    finger: {index: 70, middle: 78, ring: 73, pinky: 57},
    palm: 82,
    span: 60,
    thumb: {index: 68, pinky: 102},
    reach: 100,
};

// where each finger's knuckle is across the palm, in quarters of its width from the middle
const ACROSS: Record<Finger, number> = {index: -1.5, middle: -0.5, ring: 0.5, pinky: 1.5};
// how far the thumb swings comfortably about where it rests (degrees, both ways together): how many keys fit its arc
const THUMB_SWEEP = 40;

// what the config's own checks (layoutEdit) say, in English: their words aren't in the languages' files yet
const asSaid = (text: string): Msg => () => text;
export const isMsg = (value: unknown): value is Msg => typeof value === 'function';

const radians = (degrees: number) => degrees * Math.PI / 180;
const degrees = (rad: number) => rad * 180 / Math.PI;
const byFinger = <T>(f: (finger: Finger) => T) => Object.fromEntries(FINGERS.map(n => [n, f(n)])) as Record<Finger, T>;
const plus = (a: Vec, b: Vec): Vec => ({x: a.x + b.x, y: a.y + b.y});
const minus = (a: Vec, b: Vec): Vec => ({x: a.x - b.x, y: a.y - b.y});
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

export type HandModel = {
    palm: number,
    // the crease at each finger's base, and where its tip rests
    knuckle: Record<Finger, Vec>,
    tip: Record<Finger, Vec>,
    // which way each finger points, in degrees from the hand's axis toward the pinky
    angle: Record<Finger, number>,
    // from one fingertip to the next, across the hand, and what the span alone gives
    gap: number,
    spanGap: number,
    // where the thumb tip rests, and the joint at its base it swings about
    thumb: Vec,
    pivot: Vec,
};

export const handProblem = (hand: Hand): Msg | null => {
    const lengths = [...Object.values(hand.tip), ...Object.values(hand.finger), hand.palm, hand.span, hand.thumb.index, hand.thumb.pinky];
    if (lengths.some(v => !Number.isFinite(v) || v <= 0)) return t => t.hand.fit.positive;
    const long = FINGERS.find(f => hand.finger[f] >= hand.tip[f]);
    if (long) return t => t.hand.fit.tooLong(long);
    if (!(hand.reach >= 50 && hand.reach <= 100)) return t => t.hand.fit.reach;
    if (hand.thumb.index >= hand.thumb.pinky) return t => t.hand.fit.thumbSide;
    return null;
};

// Where the fingertips rest. Each tip is reach × its length forward of its knuckle, and the tips are a gap apart across
// the hand: the span, less how far the index tip is ahead of the pinky tip, over the three gaps, but no less than the
// keys' pitch. A finger whose tip is not straight ahead of its knuckle points that way (the column it bends along is
// splayed with it). rows: how far the columns go above and below the home row, where neighbouring columns that close up
// have to stay a pitch apart too.
export const handModel = (hand: Hand, pitch: number, rows = {above: 0, below: 0}): HandModel | Msg => {
    const problem = handProblem(hand);
    if (problem) return problem;
    const share = hand.reach / 100;
    const knuckle = byFinger(f => ({x: ACROSS[f] * hand.palm / 4, y: hand.tip[f] - hand.finger[f]}));
    const ahead = (f: Finger, angle: number) => knuckle[f].y + share * hand.finger[f] * Math.cos(radians(angle));
    // each finger's direction for tips a gap apart: its sideways reach from its knuckle over its length
    const anglesFor = (gap: number) => {
        const sines = byFinger(f => ACROSS[f] * (gap - hand.palm / 4) / (share * hand.finger[f]));
        return FINGERS.some(f => Math.abs(sines[f]) > 0.9) ? null : byFinger(f => degrees(Math.asin(sines[f])));
    };
    // how much more than a pitch neighbouring columns need, where they close up at the top row or the bottom one
    const closing = (angle: Record<Finger, number>) => Math.max(0, ...FINGERS.slice(1).map((f, i) => {
        const opening = Math.sin(radians(angle[f])) - Math.sin(radians(angle[FINGERS[i]]));
        return Math.max(-rows.above * opening, rows.below * opening);
    }));
    // the gap the span gives, or the least one at which the columns close up no nearer than a pitch: the further
    // apart the tips, the less the fingers turn, so between the two a halving search finds it
    const gapFor = (spanGap: number): number | null => {
        const tight = (gap: number) => {
            const angle = anglesFor(gap);
            return angle && gap < pitch + closing(angle);
        };
        let [low, high] = [Math.max(spanGap, pitch), Math.max(spanGap, pitch) + rows.above + rows.below];
        if (!anglesFor(low)) return null;
        if (!tight(low)) return low;
        for (let step = 0; step < 50; step++) {
            const middle = (low + high) / 2;
            if (tight(middle)) low = middle;
            else high = middle;
        }
        return high;
    };
    let angle = byFinger(() => 0);
    let gap = pitch, spanGap = pitch;
    // the index tip's lead over the pinky's depends a little on the angles: a few rounds settle it
    for (let pass = 0; pass < 6; pass++) {
        const rise = ahead('index', angle.index) - ahead('pinky', angle.pinky);
        if (hand.span <= Math.abs(rise)) {
            return t => t.hand.fit.span(hand.span, format(Math.abs(rise)));
        }
        spanGap = Math.sqrt(hand.span ** 2 - rise ** 2) / 3;
        const found = gapFor(spanGap);
        const turned = found === null ? null : anglesFor(found);
        if (found === null || !turned) {
            const apart = format(Math.max(spanGap, pitch));
            return t => t.hand.fit.apart(apart, hand.palm);
        }
        [gap, angle] = [found, turned];
    }
    const tip = byFinger(f => ({x: ACROSS[f] * gap, y: ahead(f, angle[f])}));

    // the thumb tip is where its two distances meet, on the wrist's side of the line from the index tip to the pinky's
    const [a, b] = [tip.index, tip.pinky];
    const d = distance(a, b);
    const along = (hand.thumb.index ** 2 - hand.thumb.pinky ** 2 + d ** 2) / (2 * d);
    const off = hand.thumb.index ** 2 - along ** 2;
    if (off < 0) return t => t.hand.fit.thumbTip(hand.thumb.index, hand.thumb.pinky, format(d));
    const e = {x: (b.x - a.x) / d, y: (b.y - a.y) / d};
    const thumb = {x: a.x + along * e.x + Math.sqrt(off) * e.y, y: a.y + along * e.y - Math.sqrt(off) * e.x};
    // the joint at the thumb's base (its CMC), from the hand's proportions: under the index finger, near the wrist
    const pivot = {x: -3 / 8 * hand.palm, y: hand.tip.middle / 12};
    return {palm: hand.palm, knuckle, tip, angle, gap, spanGap, thumb, pivot};
};

// how much lower a column one step aside of a finger's is: the finger swings about its knuckle to reach it
export const stretchDrop = (model: HandModel, finger: Finger, step: number) => {
    const length = distance(model.tip[finger], model.knuckle[finger]);
    return step < length ? length - Math.sqrt(length ** 2 - step ** 2) : NaN;
};

// how many keys a pitch apart fit the arc the thumb tip sweeps comfortably
const thumbKeys = (model: HandModel, pitch: number) =>
    1 + Math.floor(distance(model.thumb, model.pivot) * radians(THUMB_SWEEP) / pitch);

// The hand on the board: its index fingertip on the index column's home key, the finger along that column. side is
// 1 when the pinky's column is on the right of the index's (a right hand), -1 when on the left (a left hand).
export type Placement = { at: (v: Vec) => Vec, turn: (angle: number) => number };

export const placeHand = (model: HandModel, home: Vec, column: number, side: 1 | -1): Placement => {
    const axis = column + side * model.angle.index;
    const local = (v: Vec) => rotate({x: side * v.x, y: v.y}, axis);
    const origin = minus(home, local(model.tip.index));
    return {at: v => plus(origin, local(v)), turn: angle => axis - side * angle};
};

// A column's anchor and the way it goes (degrees, 0 is up), as geometry's columnFrame finds them
export type Anchor = { at: Vec, r: number };
export type Attrs = { spread: number, stagger: number, splay: number };

// Where ergogen puts a column after the one before it (points.js): spread and stagger in the zone's frame as the
// previous column turned it, then the splay turns everything from here on about the column's anchor plus origin
export const nextColumn = (prev: Anchor, attrs: Attrs, origin: Vec): Anchor => {
    const r = prev.r + attrs.splay;
    const step = rotate({x: attrs.spread, y: attrs.stagger}, prev.r);
    return {at: plus(plus(prev.at, step), minus(rotate(origin, prev.r), rotate(origin, r))), r};
};

// and back: what a column has to set to go from where the one before it is to a place
export const attrsBetween = (prev: Anchor, next: Anchor, origin: Vec): Attrs => {
    const turn = minus(rotate(origin, prev.r), rotate(origin, next.r));
    const step = rotate(minus(minus(next.at, prev.at), turn), -prev.r);
    return {spread: step.x, stagger: step.y, splay: next.r - prev.r};
};

// where a zone is anchored and which way it turns, from its first column: ergogen staggers and splays that column from
// the anchor too, but leaves out its spread
export const zoneAnchor = (first: Anchor, stagger: number, splay: number, origin: Vec): Anchor => {
    const r = first.r - splay;
    return {at: minus(minus(first.at, rotate({x: 0, y: stagger}, r)), minus(rotate(origin, r), rotate(origin, first.r))), r};
};

// A thumb zone as ergogen made it: its first column (where it is, what it sets) and its keys (r: the direction the
// zone's row runs at the key), and the zone's anchor shift (mm) and rotate as written
export type ThumbZone = {
    first: Anchor,
    stagger: number,
    splay: number,
    origin: Vec,
    keys: (Vec & { r: number })[],
    shift: Vec,
    rotate: number,
};

// The anchor shift and rotate that put the zone's key nearest the thumb tip on it, its row along the arc the thumb
// swings on there. The anchor is ref + shift in the frame of ref (and orient), and the zone turns about it by
// that frame plus rotate (anchor.js): its frame is the zone's turn less the rotate.
export const fitThumb = (zone: ThumbZone, tip: Vec, pivot: Vec): { shift: Vec, rotate: number, home: number } => {
    const {at: anchor, r: turn} = zoneAnchor(zone.first, zone.stagger, zone.splay, zone.origin);
    const home = zone.keys.reduce((best, key, i) => distance(key, tip) < distance(zone.keys[best], tip) ? i : best, 0);
    const offset = rotate(minus(zone.keys[home], anchor), -turn);
    const radial = minus(tip, pivot);
    const row = zone.keys[home].r;
    const side = Math.cos(radians(row)) * radial.y - Math.sin(radians(row)) * radial.x >= 0 ? 1 : -1;
    const turned = turn + (((degrees(Math.atan2(side * -radial.x, side * radial.y)) - row) % 360 + 540) % 360 - 180);
    const moved = rotate(minus(minus(tip, rotate(offset, turned)), anchor), -(turn - zone.rotate));
    return {shift: plus(zone.shift, moved), rotate: zone.rotate + turned - turn, home};
};

// The outline drawn for the hand, on the board
export type HandShape = { palm: Vec[], fingers: { name: string, from: Vec, to: Vec, width: number }[] };

export const handShape = (model: HandModel, place: Placement): HandShape => {
    const {palm: width, knuckle, tip} = model;
    const edge = (f: Finger, side: number) => ({x: knuckle[f].x + side * width / 8, y: knuckle[f].y});
    const palm = [
        {x: -0.4 * width, y: 0}, {x: 0.4 * width, y: 0}, {x: 0.5 * width, y: 0.7 * knuckle.pinky.y}, edge('pinky', 1),
        ...[...FINGERS].reverse().map(f => knuckle[f]), edge('index', -1), {x: -0.5 * width, y: 0.6 * knuckle.index.y},
    ];
    return {
        palm: palm.map(place.at),
        fingers: [
            ...FINGERS.map(f => ({name: f, from: place.at(knuckle[f]), to: place.at(tip[f]), width: (f === 'pinky' ? 0.7 : 0.85) * width / 4})),
            {name: 'thumb', from: place.at(model.pivot), to: place.at(model.thumb), width: 0.26 * width},
        ],
    };
};

export const mirrorShape = (shape: HandShape, axis: number): HandShape => {
    const flip = (v: Vec) => ({x: 2 * axis - v.x, y: v.y});
    return {palm: shape.palm.map(flip), fingers: shape.fingers.map(f => ({...f, from: flip(f.from), to: flip(f.to)}))};
};

// where the board is mirrored: halfway between a key and its mirror image
export const mirrorAxis = (points: Points): number | null => {
    const key = Object.entries(points).find(([name, p]) => !p.meta.mirrored && points[`mirror_${name}`]);
    return key ? (key[1].x + points[`mirror_${key[0]}`].x) / 2 : null;
};

// Which columns the fingers rest on, the home row, and the zone of the thumb's keys
export type Mapping = { zone: string, index: string, toward: 1 | -1, home: string, thumbs: string | null };

const sourceKeys = (points: Points, zone: string, col?: string) => Object.values(points)
    .filter(p => !p.meta.mirrored && p.meta.zone.name === zone && (col === undefined || p.meta.col.name === col));
// a zone's columns in order; one without columns is one column of ergogen's own
const columnsOf = (config: any, points: Points, zone: string) => {
    const cols = columnOrder(config, zone);
    return cols.length ? cols : Array.from(new Set(sourceKeys(points, zone).map(p => p.meta.col.name)));
};
const meanX = (keys: Point[]) => keys.reduce((sum, p) => sum + p.x, 0) / (keys.length || 1);

// The zone with the most keys, its fingers' columns counted from the thumb's side (7 or more columns: those before the
// index's stretch are left as they are; 5 or 6: the index's stretch comes first), its home row the one called home or
// the middle one, and the thumbs the zone called thumb…, else the first other one
const guessMapping = (points: Points, config: any): Mapping | null => {
    const zones = Object.keys(config?.points?.zones ?? {}).filter(z => sourceKeys(points, z).length);
    const zone = zones.filter(z => columnsOf(config, points, z).length >= 4)
        .sort((a, b) => sourceKeys(points, b).length - sourceKeys(points, a).length)[0];
    if (!zone) return null;
    const cols = columnsOf(config, points, zone);
    const others = zones.filter(z => z !== zone);
    const thumbs = others.find(z => /thumb/i.test(z)) ?? others[0] ?? null;
    const xs = cols.map(col => sourceKeys(points, zone, col)).filter(keys => keys.length).map(meanX);
    const grows = xs[xs.length - 1] >= xs[0];
    const thumbLow = !thumbs || meanX(sourceKeys(points, thumbs)) < meanX(sourceKeys(points, zone));
    const toward = grows === thumbLow ? 1 : -1;
    const fromThumb = cols.length >= 7 ? cols.length - 5 : cols.length >= 5 ? 1 : 0;
    const index = cols[toward === 1 ? fromThumb : cols.length - 1 - fromThumb];
    const rows = rowOrder(config, {zone, col: index});
    const home = rows.find(r => /home/i.test(r)) ?? rows[Math.floor((rows.length - 1) / 2)];
    return {zone, index, toward, home, thumbs};
};

// what the mapping can be: four columns in a row of a zone (index to pinky, either way), a row, a zone for the thumbs
export type Choices = { fingers: { zone: string, index: string, toward: 1 | -1, label: string }[], rows: string[], zones: string[] };

const choicesOf = (points: Points, config: any, mapping: Mapping): Choices => {
    const zones = Object.keys(config?.points?.zones ?? {}).filter(z => sourceKeys(points, z).length);
    const fingers = zones.flatMap(zone => {
        const cols = columnsOf(config, points, zone);
        return cols.flatMap((index, i) => ([1, -1] as const).filter(toward => cols[i + 3 * toward])
            .map(toward => ({zone, index, toward, label: `${zone}: ${index} → ${cols[i + 3 * toward]}`})));
    });
    return {fingers, rows: rowOrder(config, {zone: mapping.zone, col: mapping.index}), zones: zones.filter(z => z !== mapping.zone)};
};

// One value the fit would write: shown as it is and as it would be, adopted or not on its own
export type Item = {
    key: string,
    label: string,
    now: string,
    next: string,
    edits: Edit[],
    // why it can't be written here
    problem?: Msg,
};

export type Fit = {
    mapping: Mapping,
    choices: Choices,
    items: Item[],
    hand: HandShape,
    // where the fingertips and the thumb tip rest, on the board
    tips: Record<Finger | 'thumb', Vec>,
    // where the board is mirrored now, if it is
    axis: number | null,
    notes: Msg[],
};

// an ergogen run of a config text: canonical is what ergogen made of the config (dotted keys nested)
export type Run = (text: string) => Promise<{ points: Points, units: Units, canonical: any }>;

// values are written to these steps (mm, degrees); a column or a thumb zone less than KEEP (mm, degrees) from where it
// should be is left as it is
const LENGTH_STEP = 0.1, ANGLE_STEP = 0.1, KEEP = 0.3;

// whether a column is near enough where it should be: its home key (else its anchor), and its direction
const near = (a: Anchor, b: Anchor, offset: Vec = {x: 0, y: 0}) => {
    const d = minus(plus(a.at, rotate(offset, a.r)), plus(b.at, rotate(offset, b.r)));
    return Math.hypot(d.x, d.y) < KEEP && Math.abs(a.r - b.r) < KEEP;
};

const originOf = (p: Point): Vec => ({x: p.meta.origin?.[0] ?? 0, y: p.meta.origin?.[1] ?? 0});

// a column's setting as written now, if it can be written over: a length (or a number of a unit), or a plain angle
const writable = (text: string, units: Units, zone: string, col: string, attr: keyof Attrs): { site: EditSite, like: Length | null } | Msg => {
    const site = findSite(text, zone, col, attr);
    if (typeof site === 'string') return asSaid(site);
    if (site.raw === undefined) return {site, like: null};
    const like = attr === 'splay' ? null : parseLength(site.raw, units);
    return (attr === 'splay' ? isPlainNumber(site.raw) : like) ? {site, like} : t => t.hand.fit.written(site.raw!);
};

// A zone's anchor shift and rotate as written, and where to write them
type AnchorSites = { shift: AnchorShift, now: [Length, Length], rotate: EditSite, turn: number };

const anchorSites = (text: string, units: Units, zone: string): AnchorSites | Msg => {
    const shift = findAnchorShift(text, zone);
    if (typeof shift === 'string') return asSaid(shift);
    const [x, y] = shift.raw.map(raw => raw === undefined ? {mm: 0} : parseLength(raw, units));
    if (!x || !y) return t => t.hand.fit.shiftWritten(shift.raw.join(', '));
    const rotate = findChildValue(text, ['points', 'zones', zone], 'anchor', 'rotate');
    if (typeof rotate === 'string') return asSaid(rotate);
    if (rotate.raw !== undefined && !isPlainNumber(rotate.raw)) return t => t.hand.fit.rotateWritten(rotate.raw!);
    return {shift, now: [x, y], rotate, turn: Number(rotate.raw ?? 0)};
};

// the item that moves a zone's anchor to a shift (mm), if it is far enough, and the shift it writes
const shiftItem = (zone: string, sites: AnchorSites, units: Units, mm: Vec, keep: number): { item?: Item, written: Vec } => {
    const now = {x: sites.now[0].mm, y: sites.now[1].mm};
    const [x, y] = [round(mm.x, LENGTH_STEP), round(mm.y, LENGTH_STEP)];
    if (Math.abs(x - now.x) < keep && Math.abs(y - now.y) < keep) return {written: now};
    const written: [string, string] = [formatLength(x, sites.now[0]), formatLength(y, sites.now[1])];
    return {
        item: {
            key: `${zone}.anchor.shift`, label: `${zone} shift`, now: `[${sites.shift.raw.map(raw => raw ?? '0').join(', ')}]`,
            next: `[${written.join(', ')}]`, edits: sites.shift.edits(...written),
        },
        written: {x: parseLength(written[0], units)?.mm ?? x, y: parseLength(written[1], units)?.mm ?? y},
    };
};

// The fit of a config to a hand: the columns of the fingers' zone, then the thumbs, after a run of the config with the
// columns fitted (the thumbs' anchor is often a key of the fingers' zone). Each column's values are worked out from
// where the column before it lands as written, so the rounding doesn't add up along the columns.
export const fitLayout = async (text: string, hand: Hand, chosen: Mapping | null, run: Run): Promise<Fit | Msg> => {
    const now = await run(text);
    const {points, canonical: config, units} = now;
    const valid = chosen && columnsOf(config, points, chosen.zone).includes(chosen.index)
        && rowOrder(config, {zone: chosen.zone, col: chosen.index}).includes(chosen.home);
    const mapping = valid ? chosen : guessMapping(points, config);
    if (!mapping) return t => t.hand.fit.noZone;
    const {zone, toward} = mapping;
    const cols = columnsOf(config, points, zone);
    const at = byFinger(f => cols.indexOf(mapping.index) + FINGERS.indexOf(f) * toward);
    if (FINGERS.some(f => !cols[at[f]])) return t => t.hand.fit.noColumns(zone, mapping.index);

    const columns = cols.map(col => {
        const keys = sourceKeys(points, zone, col);
        const frame = columnFrame(keys, rowOrder(config, {zone, col}));
        if (!frame) return null;
        const home = keys.find(p => p.meta.row === mapping.home);
        return {
            frame: {at: frame.pivot, r: frame.theta},
            attrs: {spread: keys[0].meta.spread, stagger: keys[0].meta.stagger, splay: keys[0].meta.splay},
            origin: originOf(keys[0]),
            home,
            // the home key from the column's anchor, in the column's frame
            offset: home && rotate(minus(home, frame.pivot), -frame.theta),
        };
    });
    const missing = cols.find((col, i) => !columns[i]);
    if (missing) return t => t.hand.fit.noKeys(missing, zone);
    const column = (i: number) => columns[i]!;
    const homeless = FINGERS.find(f => !column(at[f]).home);
    if (homeless) return t => t.hand.fit.noHome(cols[at[homeless]], mapping.home);
    const home = byFinger(f => column(at[f]).home!);

    const rows = rowOrder(config, {zone, col: mapping.index});
    const below = rows.indexOf(mapping.home) * home.index.meta.padding;
    const above = (rows.length - 1) * home.index.meta.padding - below;
    const pitch = 1 + Math.max(...FINGERS.map(f => home[f].meta.width));
    const model = handModel(hand, pitch, {above, below});
    if (isMsg(model)) return model;

    const across = rotate({x: 1, y: 0}, column(at.index).frame.r);
    const side = (home.pinky.x - home.index.x) * across.x + (home.pinky.y - home.index.y) * across.y >= 0 ? 1 : -1;
    const place = placeHand(model, home.index, column(at.index).frame.r, side);

    // where each column should be: a finger's with its tip on its home key, bent the way the finger points
    const targets: (Anchor | null)[] = cols.map(() => null);
    for (const f of FINGERS) {
        const r = place.turn(model.angle[f]);
        targets[at[f]] = {at: minus(place.at(model.tip[f]), rotate(column(at[f]).offset!, r)), r};
    }
    // the columns beside the index and the pinky, which they reach sideways: as far aside as now, lower by how much
    // the finger's swing about its knuckle takes off its reach. One after its finger's column goes from where that
    // column lands as written.
    const notes: Msg[] = [];
    const aside: Record<number, (own: Anchor) => Anchor> = {};
    for (const [f, i] of [['index', at.index - toward], ['pinky', at.pinky + toward]] as [Finger, number][]) {
        if (!columns[i]) continue;
        const after = i > at[f];
        const step = column(after ? i : at[f]).attrs.spread;
        const drop = stretchDrop(model, f, step);
        if (Number.isNaN(drop)) {
            notes.push(t => t.hand.fit.cantReach(f, cols[i], format(step)));
            continue;
        }
        if (after) aside[i] = own => ({at: plus(own.at, rotate({x: step, y: -drop}, own.r)), r: own.r});
        else {
            const own = targets[at[f]]!;
            targets[i] = {at: minus(own.at, rotate({x: step, y: drop}, own.r)), r: own.r};
        }
    }

    const first = column(0);
    const zoneAt = zoneAnchor(first.frame, first.attrs.stagger, first.attrs.splay, first.origin);
    // the values for the columns from start on, each worked out from where the one before it lands as written, and the
    // last column with a value that can't be written
    const fitColumns = (start: number) => {
        const found: Item[] = [], said: Msg[] = [];
        let blocked = -1;
        // the value written for a column's setting, and what it comes to: the one there now when it is as near as a
        // rounded one would be
        const settle = (i: number, attr: keyof Attrs, value: number, current: number): number => {
            const [unit, step] = attr === 'splay' ? ['°', ANGLE_STEP] : ['', LENGTH_STEP];
            if (Math.abs(value - current) <= step / 2) return current;
            const next = round(value, step);
            const site = writable(text, units, zone, cols[i], attr);
            const now = (isMsg(site) ? undefined : site.site.raw) ?? format(current);
            const item = {key: `${zone}.${cols[i]}.${attr}`, label: `${cols[i]} ${attr}`, now: now + unit};
            if (isMsg(site)) {
                found.push({...item, next: format(next) + unit, edits: [], problem: site});
                blocked = i;
                return current;
            }
            const written = formatLength(next, site.like);
            found.push({...item, next: written + unit, edits: [{site: site.site, value: written}]});
            return parseLength(written, units)?.mm ?? next;
        };
        // ergogen staggers and splays the first column from the zone's anchor but leaves out its spread: moving it
        // across is moving the anchor, whose shift is in the frame of its ref, which the zone turns from by its rotate
        const across = (target: Anchor): Anchor => {
            const move = attrsBetween(zoneAt, target, first.origin).spread;
            const sites = Math.abs(move) <= LENGTH_STEP / 2 ? null : anchorSites(text, units, zone);
            if (isMsg(sites)) said.push(t => t.hand.fit.cantMove(cols[0], sites(t)));
            if (!sites || isMsg(sites)) return zoneAt;
            const frame = zoneAt.r - sites.turn, by = rotate({x: move, y: 0}, sites.turn);
            const {item, written} = shiftItem(zone, sites, units, {x: sites.now[0].mm + by.x, y: sites.now[1].mm + by.y}, LENGTH_STEP / 2);
            if (item) found.push(item);
            return {at: plus(zoneAt.at, rotate({x: written.x - sites.now[0].mm, y: written.y - sites.now[1].mm}, frame)), r: zoneAt.r};
        };
        let prev = start ? column(start - 1).frame : zoneAt;
        for (let i = start; i < cols.length; i++) {
            const {attrs, origin, offset} = column(i);
            const asIs = nextColumn(prev, {...attrs, spread: i === 0 ? 0 : attrs.spread}, origin);
            const target = aside[i] ? aside[i](prev) : targets[i];
            if (!target || near(asIs, target, offset)) {
                prev = asIs;
                continue;
            }
            if (i === 0) prev = across(target);
            const exact = attrsBetween(prev, target, origin);
            prev = nextColumn(prev, {
                spread: i === 0 ? 0 : settle(i, 'spread', exact.spread, attrs.spread),
                stagger: settle(i, 'stagger', exact.stagger, attrs.stagger),
                splay: settle(i, 'splay', exact.splay, attrs.splay),
            }, origin);
        }
        return {found, said, blocked};
    };
    // a column with a value that can't be written is left as it is, and so are the columns before it, which would move it
    const items: Item[] = [];
    for (let start = 0; ;) {
        const {found, said, blocked} = fitColumns(start);
        if (blocked < 0) {
            items.push(...found);
            notes.push(...said);
            break;
        }
        items.push(...found.filter(item => item.problem));
        const [from, to] = [cols[start], cols[blocked]];
        notes.push(blocked > start ? t => t.hand.fit.leftAsTheyAre(from, to) : t => t.hand.fit.leftAsItIs(to));
        start = blocked + 1;
    }
    if (model.gap > model.spanGap + 0.05) {
        notes.push(t => t.hand.fit.wider(format(model.gap), format(pitch)));
    }

    const tips = {...byFinger(f => place.at(model.tip[f])), thumb: place.at(model.thumb)};
    const fit: Fit = {mapping, choices: choicesOf(points, config, mapping), items, hand: handShape(model, place), tips, axis: mirrorAxis(points), notes};
    if (mapping.thumbs && config.points.zones[mapping.thumbs]) {
        const fitted = items.some(i => i.edits.length) ? await run(applyEdits(text, items.flatMap(i => i.edits))) : now;
        const thumbs = fitThumbs(text, fitted.points, fitted.canonical, units, mapping.thumbs, tips.thumb, place.at(model.pivot));
        if (isMsg(thumbs)) notes.push(t => t.hand.fit.noThumbs(thumbs(t)));
        else {
            items.push(...thumbs.items);
            const [keys, zone] = [thumbKeys(model, pitch), mapping.thumbs];
            notes.push(t => t.hand.fit.thumbKeys(keys, format(pitch), THUMB_SWEEP, zone, thumbs.count, thumbs.home));
        }
    }
    return fit;
};

// the thumb zone's anchor shift and rotate (written where they are in text), from where the zone is in points
const fitThumbs = (text: string, points: Points, config: any, units: Units, zone: string, tip: Vec, pivot: Vec): Msg | { items: Item[], count: number, home: string } => {
    const keys = sourceKeys(points, zone);
    const cols = columnsOf(config, points, zone), first = cols[0];
    const firstKeys = keys.filter(p => p.meta.col.name === first);
    const frame = columnFrame(firstKeys, rowOrder(config, {zone, col: first}));
    if (!frame) return t => t.hand.fit.noFirst(first);
    const sites = anchorSites(text, units, zone);
    if (isMsg(sites)) return sites;
    const meta = firstKeys[0].meta;
    // the direction the zone's row runs at a key: from the key of the column before it to that of the column after it
    // (in its row), else its own column's (a key turned in its place, like a wide one standing up, doesn't turn the row)
    const rowAt = (p: Point) => {
        const i = cols.indexOf(p.meta.col.name);
        const inRow = (col?: string) => keys.find(k => k.meta.col.name === col && k.meta.row === p.meta.row) ?? p;
        const [a, b] = [inRow(cols[i - 1]), inRow(cols[i + 1])];
        return a === b ? p.r - p.meta.orient - p.meta.rotate : degrees(Math.atan2(b.y - a.y, b.x - a.x));
    };
    const solved = fitThumb({
        first: {at: frame.pivot, r: frame.theta}, stagger: meta.stagger, splay: meta.splay, origin: originOf(firstKeys[0]),
        keys: keys.map(p => ({x: p.x, y: p.y, r: rowAt(p)})), shift: {x: sites.now[0].mm, y: sites.now[1].mm}, rotate: sites.turn,
    }, tip, pivot);
    const items: Item[] = [];
    const {item} = shiftItem(zone, sites, units, solved.shift, KEEP);
    if (item) items.push(item);
    const turn = round(solved.rotate, ANGLE_STEP);
    if (Math.abs(turn - sites.turn) >= KEEP) {
        items.push({
            key: `${zone}.anchor.rotate`, label: `${zone} rotate`, now: `${format(sites.turn)}°`, next: `${format(turn)}°`,
            edits: [{site: sites.rotate, value: format(turn)}],
        });
    }
    return {items, count: keys.length, home: keys[solved.home].meta.name};
};
