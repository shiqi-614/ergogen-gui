// "Fit to your hand" on a flat board, the 2D way: a hand measured with a ruler, where its fingertips rest in typing
// posture, and the columns' spread, stagger and splay and the thumb zone's anchor that put a key under each, the thumb's
// keys along the arc it swings on. On a curved zone, each finger's column's curve too (fitCurve).
//
// The hand is a right hand seen from above, palm down, in millimetres: x across it toward the pinky, y along it from the
// wrist crease toward the fingers. A left hand is its mirror image.
import type {Msg} from "../../i18n";
import {
    AnchorShift, Edit, EditSite, Length, applyEdits, findAnchorShift, findChildValue, findSite, formatLength, isPlainNumber, parseLength,
} from "../../utils/layoutEdit";
import {Point, Points, Units, Vec, columnFrame, columnOrder, format, radians, rotate, round, rowOrder} from "./geometry";

export const FINGERS = ['index', 'middle', 'ring', 'pinky'] as const;
export type Finger = typeof FINGERS[number];
// a finger and the next one toward the pinky
export type Pair = Exclude<Finger, 'pinky'>;
export const PAIRS: Pair[] = ['index', 'middle', 'ring'];

export type Hand = {
    // from the wrist crease to the fingertip, straight along the hand: palm up, fingers straight and together
    tip: Record<Finger, number>,
    // the finger: from the crease where it meets the palm to its tip
    finger: Record<Finger, number>,
    // the palm's width across the knuckles
    palm: number,
    // from the index fingertip to the pinky's, resting in typing posture
    span: number,
    // from the thumb tip to the index fingertip, to the pinky's and to the wrist crease's end on the thumb's side, in
    // typing posture
    thumb: { index: number, pinky: number, wrist: number },
    // how far forward of its knuckle a fingertip rests, as a share of the finger's length (%): 100 for fingers nearly
    // straight, less for curled ones
    reach: number,
    // the fingertips dotted on paper in typing posture, with a line drawn along the wrist crease: each dot's distance
    // from the line, and from the next finger's dot. With paper on, they place the fingertips in place of span and reach.
    paper: boolean,
    line?: Record<Finger, number>,
    between?: Record<Pair, number>,
    // how high the knuckles at the fingers' bases are over the keycaps the fingertips rest on (a curved zone's lifts)
    knuckle: number,
};

// a hand of about the middle of adults' sizes
export const DEFAULT_HAND: Hand = {
    tip: {index: 175, middle: 185, ring: 178, pinky: 157},
    finger: {index: 70, middle: 78, ring: 73, pinky: 57},
    palm: 82,
    span: 60,
    thumb: {index: 68, pinky: 102, wrist: 122},
    reach: 100,
    paper: false,
    knuckle: 35,
};

// a hand kept from before a measurement was added takes the default one
export const withDefaults = (hand?: Partial<Hand>): Hand => ({...DEFAULT_HAND, ...hand, thumb: {...DEFAULT_HAND.thumb, ...hand?.thumb}});

// the dots on paper, when they place the fingertips
const dotsOf = (hand: Hand) => hand.paper && hand.line && hand.between ? {line: hand.line, between: hand.between} : null;

// where each finger's knuckle is across the palm, in quarters of its width from the middle, and the wrist crease's ends,
// in widths
const ACROSS: Record<Finger, number> = {index: -1.5, middle: -0.5, ring: 0.5, pinky: 1.5};
const WRIST = 0.4;
// how far the thumb swings comfortably about where it rests (degrees, both ways together): how many keys fit its arc
const THUMB_SWEEP = 40;

// what the config's own checks (layoutEdit) say, in English, in the language picked (its reason)
const asSaid = (text: string): Msg => t => t.reason(text);
export const isMsg = (value: unknown): value is Msg => typeof value === 'function';

const degrees = (rad: number) => rad * 180 / Math.PI;
// an angle as the turn nearest to nought it comes to, from -180 up to 180
const wrap = (angle: number) => ((angle % 360) + 540) % 360 - 180;
const byFinger = <T>(f: (finger: Finger) => T) => Object.fromEntries(FINGERS.map(n => [n, f(n)])) as Record<Finger, T>;
// the least value from low up to high at which tight no longer holds (it holds below some value and not above it): low
// itself when tight doesn't hold there, else what 50 halvings come to, from above
const leastLoose = (low: number, high: number, tight: (value: number) => boolean) => {
    if (!tight(low)) return low;
    for (let step = 0; step < 50; step++) {
        const middle = (low + high) / 2;
        if (tight(middle)) low = middle;
        else high = middle;
    }
    return high;
};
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
    // from one fingertip to the next across the hand, on average, and what the hand alone gives (its span, or its dots)
    gap: number,
    ownGap: number,
    // where the thumb tip rests, and the joint at its base it swings about
    thumb: Vec,
    pivot: Vec,
};

// The dots on paper that the span and the reach rest the tips on (before they are spread for the keys), to a tenth of a
// millimetre: what the boxes start from, to be measured over
export const estimatedDots = (hand: Hand): Required<Pick<Hand, 'line' | 'between'>> => {
    const model = handModel({...hand, paper: false}, 0);
    const {tip} = isMsg(model) ? handModel(DEFAULT_HAND, 0) as HandModel : model;
    const tenth = (mm: number) => Math.round(mm * 10) / 10;
    return {
        line: byFinger(f => tenth(tip[f].y)),
        between: Object.fromEntries(PAIRS.map((f, i) => [f, tenth(distance(tip[f], tip[FINGERS[i + 1]]))])) as Record<Pair, number>,
    };
};

export const handProblem = (hand: Hand): Msg | null => {
    const dots = dotsOf(hand);
    const lengths = [
        ...Object.values(hand.tip), ...Object.values(hand.finger), hand.palm, hand.span, ...Object.values(hand.thumb),
        ...(dots ? [...Object.values(dots.line), ...Object.values(dots.between)] : []),
    ];
    if (lengths.some(v => !Number.isFinite(v) || v <= 0)) return t => t.hand.fit.positive;
    const long = FINGERS.find(f => hand.finger[f] >= hand.tip[f]);
    if (long) return t => t.hand.fit.tooLong(long);
    const far = dots && FINGERS.find(f => dots.line[f] > hand.tip[f]);
    if (far) return t => t.hand.fit.dotTooFar(far);
    if (!dots && !(hand.reach >= 50 && hand.reach <= 100)) return t => t.hand.fit.reach;
    if (hand.thumb.index >= hand.thumb.pinky) return t => t.hand.fit.thumbSide;
    return null;
};

type Rows = { above: number, below: number };
// the fingertips, which way each finger points, and the gaps between the tips as in HandModel
type Fingers = Pick<HandModel, 'tip' | 'angle' | 'gap' | 'ownGap'>;
// how much more than a pitch the columns of a pair of fingers need, where they close up at the top row or the bottom one
type Closing = (angle: Record<Finger, number>, pair: number) => number;

// Each tip reach × its length forward of its knuckle, the tips a gap apart across the hand: the span, less how far the
// index tip is ahead of the pinky tip, over the three gaps, but no less than the keys' pitch
const fromReach = (hand: Hand, knuckle: Record<Finger, Vec>, pitch: number, closing: Closing, rows: Rows): Fingers | Msg => {
    const share = hand.reach / 100;
    const ahead = (f: Finger, angle: number) => knuckle[f].y + share * hand.finger[f] * Math.cos(radians(angle));
    // each finger's direction for tips a gap apart: its sideways reach from its knuckle over its length
    const anglesFor = (gap: number) => {
        const sines = byFinger(f => ACROSS[f] * (gap - hand.palm / 4) / (share * hand.finger[f]));
        return FINGERS.some(f => Math.abs(sines[f]) > 0.9) ? null : byFinger(f => degrees(Math.asin(sines[f])));
    };
    // the gap the span gives, or the least one at which the columns close up no nearer than a pitch: the further
    // apart the tips, the less the fingers turn, so between the two a halving search finds it
    const gapFor = (spanGap: number): number | null => {
        const tight = (gap: number) => {
            const angle = anglesFor(gap);
            return angle && gap < pitch + Math.max(0, ...PAIRS.map((f, i) => closing(angle, i)));
        };
        const low = Math.max(spanGap, pitch);
        return anglesFor(low) ? leastLoose(low, low + rows.above + rows.below, tight) : null;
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
    return {tip: byFinger(f => ({x: ACROSS[f] * gap, y: ahead(f, angle[f])})), angle, gap, ownGap: spanGap};
};

// Each tip as far from the wrist crease as its dot is from the line along it; across, the dots centred on the hand's
// axis, as the knuckles are. Tips nearer than a pitch (where their columns close up too) are spread out about the
// middle, as little as keeps every two a pitch apart.
const fromPaper = (dots: { line: Record<Finger, number>, between: Record<Pair, number> }, knuckle: Record<Finger, Vec>,
                   pitch: number, closing: Closing, rows: Rows): Fingers | Msg => {
    const {line, between} = dots;
    const across = [0];
    for (let i = 0; i < PAIRS.length; i++) {
        const f = PAIRS[i], rise = Math.abs(line[FINGERS[i + 1]] - line[f]);
        if (between[f] <= rise) return t => t.hand.fit.dots(f, between[f], format(rise));
        across.push(across[i] + Math.sqrt(between[f] ** 2 - rise ** 2));
    }
    const middle = across.reduce((sum, x) => sum + x) / 4;
    const spread = (scale: number) => {
        const tip = byFinger(f => ({x: scale * (across[FINGERS.indexOf(f)] - middle), y: line[f]}));
        const angle = byFinger(f => degrees(Math.atan2(tip[f].x - knuckle[f].x, tip[f].y - knuckle[f].y)));
        return {tip, angle, tight: PAIRS.some((f, i) => tip[FINGERS[i + 1]].x - tip[f].x < pitch + closing(angle, i))};
    };
    // as far apart as every gap, at its narrowest, takes a pitch and the most two columns can close up by: not tight
    const high = Math.max(1, (pitch + 2 * (rows.above + rows.below)) / Math.min(...PAIRS.map((f, i) => across[i + 1] - across[i])));
    const scale = leastLoose(1, high, s => spread(s).tight);
    const own = (across[3] - across[0]) / 3;
    const {tip, angle} = spread(scale);
    return {tip, angle, gap: scale * own, ownGap: own};
};

// Where the fingertips rest: from their dots on paper when the hand has them on, else from its span and reach. A finger
// whose tip is not straight ahead of its knuckle points that way (the column it bends along is splayed with it). rows:
// how far the columns go above and below the home row, where neighbouring columns that close up have to stay a pitch
// apart too. The thumb swings about the joint at its base (its CMC), taken at the wrist crease's end on the thumb's
// side: the point of the crease the thumb's length from its tip (Glove80's thumb arc: about the CMC, the thumb's length
// out).
export const handModel = (hand: Hand, pitch: number, rows: Rows = {above: 0, below: 0}): HandModel | Msg => {
    const problem = handProblem(hand);
    if (problem) return problem;
    const knuckle = byFinger(f => ({x: ACROSS[f] * hand.palm / 4, y: hand.tip[f] - hand.finger[f]}));
    const closing: Closing = (angle, pair) => {
        const opening = Math.sin(radians(angle[FINGERS[pair + 1]])) - Math.sin(radians(angle[FINGERS[pair]]));
        return Math.max(-rows.above * opening, rows.below * opening);
    };
    const dots = dotsOf(hand);
    const fingers = dots ? fromPaper(dots, knuckle, pitch, closing, rows) : fromReach(hand, knuckle, pitch, closing, rows);
    if (isMsg(fingers)) return fingers;

    // the thumb tip is where its two distances meet, on the wrist's side of the line from the index tip to the pinky's
    const [a, b] = [fingers.tip.index, fingers.tip.pinky];
    const d = distance(a, b);
    const along = (hand.thumb.index ** 2 - hand.thumb.pinky ** 2 + d ** 2) / (2 * d);
    const off = hand.thumb.index ** 2 - along ** 2;
    if (off < 0) return t => t.hand.fit.thumbTip(hand.thumb.index, hand.thumb.pinky, format(d));
    const e = {x: (b.x - a.x) / d, y: (b.y - a.y) / d};
    const thumb = {x: a.x + along * e.x + Math.sqrt(off) * e.y, y: a.y + along * e.y - Math.sqrt(off) * e.x};
    // of the two points on the crease, the one nearer where the crease ends
    const aside = hand.thumb.wrist ** 2 - thumb.y ** 2;
    if (aside < 0) return t => t.hand.fit.thumbWrist(hand.thumb.wrist, format(thumb.y));
    const pivot = [1, -1].map(side => ({x: thumb.x + side * Math.sqrt(aside), y: 0}))
        .reduce((best, p) => Math.abs(p.x + WRIST * hand.palm) < Math.abs(best.x + WRIST * hand.palm) ? p : best);
    return {palm: hand.palm, knuckle, ...fingers, thumb, pivot};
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

// The anchor shift and rotate that move a zone's anchor from where it is to a place. The anchor is ref + shift in the
// frame of ref (and orient), and the zone turns about it by that frame plus rotate (anchor.js): its frame is the zone's
// turn less the rotate.
export const anchorTo = (zone: ThumbZone, now: Anchor, next: Anchor): { shift: Vec, rotate: number } =>
    ({shift: plus(zone.shift, rotate(minus(next.at, now.at), -(now.r - zone.rotate))), rotate: zone.rotate + next.r - now.r});

// The anchor shift and rotate that put the zone's key nearest the thumb tip on it, its row along the arc the thumb
// swings on there
export const fitThumb = (zone: ThumbZone, tip: Vec, pivot: Vec): { shift: Vec, rotate: number, home: number } => {
    const anchor = zoneAnchor(zone.first, zone.stagger, zone.splay, zone.origin);
    const home = zone.keys.reduce((best, key, i) => distance(key, tip) < distance(zone.keys[best], tip) ? i : best, 0);
    const offset = rotate(minus(zone.keys[home], anchor.at), -anchor.r);
    const radial = minus(tip, pivot);
    const row = zone.keys[home].r;
    const side = Math.cos(radians(row)) * radial.y - Math.sin(radians(row)) * radial.x >= 0 ? 1 : -1;
    const turned = anchor.r + wrap(degrees(Math.atan2(side * -radial.x, side * radial.y)) - row);
    return {...anchorTo(zone, anchor, {at: minus(tip, rotate(offset, turned)), r: turned}), home};
};

// A place bent onto the thumb's arc about pivot, through tip: as far along the arc from the tip as it is along the
// tangent there, as far out from the arc as it is from the tangent, turned as the arc turns between them
export const bend = (tip: Vec, pivot: Vec, place: Anchor): Anchor => {
    const radius = distance(tip, pivot);
    const out = {x: (tip.x - pivot.x) / radius, y: (tip.y - pivot.y) / radius};
    const d = minus(place.at, tip);
    const turn = degrees((out.x * d.y - out.y * d.x) / radius);
    const far = radius + out.x * d.x + out.y * d.y;
    return {at: plus(pivot, rotate({x: out.x * far, y: out.y * far}, turn)), r: place.r + turn};
};

// The row a fan is bent from: each column's key (at, and r the way its column goes) as far along from the one before it
// as the arc between them is long, as far out from the home key as it is, all turned as the home column is, which stays
// where it is. Two keys ν_a and ν_b out from an arc of radius R, their columns square to it and 2φ apart, are
// (2R + ν_a + ν_b)·sin φ along and (ν_b - ν_a)·cos φ out from each other in the frame halfway between theirs: what
// bend makes of keys 2Rφ along and ν_b - ν_a out. A row not bent (φ = 0) stays as it is.
export const straighten = (row: Anchor[], home: number): Vec[] => {
    const at = row.map(key => key.at);
    for (const way of [-1, 1]) {
        let out = 0;
        for (let a = home, b = home + way; b >= 0 && b < row.length; a = b, b += way) {
            const turn = wrap(row[b].r - row[a].r), half = -radians(turn) / 2;
            const step = rotate(minus(row[b].at, row[a].at), -(row[a].r + turn / 2));
            const next = out + step.y / Math.cos(half);
            const along = step.x * (half === 0 ? 1 : half / Math.sin(half)) - (out + next) * half;
            at[b] = plus(at[a], rotate({x: along, y: next - out}, row[home].r));
            out = next;
        }
    }
    return at;
};

// The outline drawn for the hand, on the board
export type HandShape = { palm: Vec[], fingers: { name: string, from: Vec, to: Vec, width: number }[] };

export const handShape = (model: HandModel, place: Placement): HandShape => {
    const {palm: width, knuckle, tip} = model;
    const edge = (f: Finger, side: number) => ({x: knuckle[f].x + side * width / 8, y: knuckle[f].y});
    const palm = [
        {x: -WRIST * width, y: 0}, {x: WRIST * width, y: 0}, {x: 0.5 * width, y: 0.7 * knuckle.pinky.y}, edge('pinky', 1),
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

// Which columns the fingers rest on, the home row, the zone of the thumb's keys, and whether those keys fan out along
// the thumb's arc (else the zone only moves and turns)
export type Mapping = { zone: string, index: string, toward: 1 | -1, home: string, thumbs: string | null, fan: boolean };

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
    return {zone, index, toward, home, thumbs, fan: true};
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
    // whether the fingers' zone is curved: its columns' curve is fitted too, with the knuckles' height
    curved: boolean,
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
// a column as ergogen placed it, from its keys: its frame (its anchor and which way it turns), the spread, stagger and
// splay it has, and its origin; null when it has no keys
const columnOf = (config: any, zone: string, col: string, keys: Point[]) => {
    const frame = columnFrame(keys, rowOrder(config, {zone, col}));
    return frame && {
        keys, frame: {at: frame.pivot, r: frame.theta}, origin: originOf(keys[0]),
        attrs: {spread: keys[0].meta.spread, stagger: keys[0].meta.stagger, splay: keys[0].meta.splay},
    };
};

// a column's setting as written now, if it can be written over: a length (or a number of a unit), or a plain angle
const writable = (text: string, units: Units, zone: string, col: string, attr: keyof Attrs): { site: EditSite, like: Length | null } | Msg => {
    const site = findSite(text, zone, col, attr);
    if (typeof site === 'string') return asSaid(site);
    if (site.raw === undefined) return {site, like: null};
    const like = attr === 'splay' ? null : parseLength(site.raw, units);
    return (attr === 'splay' ? isPlainNumber(site.raw) : like) ? {site, like} : t => t.hand.fit.written(site.raw!);
};

// A column's setting written as value: rounded to its step, in the unit it is written in, with the item that writes it
// (or says why it can't be), and what it comes to; the one there now when it is as near as a rounded one would be
const settle = (text: string, units: Units, zone: string, col: string, attr: keyof Attrs, value: number, current: number): { mm: number, item?: Item } => {
    const [unit, step] = attr === 'splay' ? ['°', ANGLE_STEP] : ['', LENGTH_STEP];
    if (Math.abs(value - current) <= step / 2) return {mm: current};
    const next = round(value, step);
    const site = writable(text, units, zone, col, attr);
    const now = (isMsg(site) ? undefined : site.site.raw) ?? format(current);
    const item = {key: `${zone}.${col}.${attr}`, label: `${col} ${attr}`, now: now + unit};
    if (isMsg(site)) return {mm: current, item: {...item, next: format(next) + unit, edits: [], problem: site}};
    const written = formatLength(next, site.like);
    return {mm: parseLength(written, units)?.mm ?? next, item: {...item, next: written + unit, edits: [{site: site.site, value: written}]}};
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
        const found = columnOf(config, zone, col, sourceKeys(points, zone, col));
        if (!found) return null;
        const home = found.keys.find(p => p.meta.row === mapping.home);
        return {
            ...found, home,
            // the home key from the column's anchor, in the column's frame
            offset: home && rotate(minus(home, found.frame.at), -found.frame.r),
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
        const settled = (i: number, attr: keyof Attrs, value: number, current: number): number => {
            const {mm, item} = settle(text, units, zone, cols[i], attr, value, current);
            if (item) found.push(item);
            if (item?.problem) blocked = i;
            return mm;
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
                spread: i === 0 ? 0 : settled(i, 'spread', exact.spread, attrs.spread),
                stagger: settled(i, 'stagger', exact.stagger, attrs.stagger),
                splay: settled(i, 'splay', exact.splay, attrs.splay),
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
    if (model.gap > model.ownGap + 0.05) {
        notes.push(t => t.hand.fit.wider(format(model.gap), format(pitch), !!dotsOf(hand)));
    }

    const tips = {...byFinger(f => place.at(model.tip[f])), thumb: place.at(model.thumb)};
    const curved = !!config.points.zones[zone].curve;
    const fit: Fit = {mapping, choices: choicesOf(points, config, mapping), items, hand: handShape(model, place), tips, axis: mirrorAxis(points), curved, notes};
    if (mapping.thumbs && config.points.zones[mapping.thumbs]) {
        const fitted = items.some(i => i.edits.length) ? await run(applyEdits(text, items.flatMap(i => i.edits))) : now;
        const thumbs = fitThumbs(text, fitted.points, fitted.canonical, units, mapping.thumbs, tips.thumb, place.at(model.pivot), mapping.fan);
        if (isMsg(thumbs)) notes.push(t => t.hand.fit.noThumbs(thumbs(t)));
        else {
            items.push(...thumbs.items);
            if (thumbs.note) notes.push(thumbs.note);
            const [keys, radius, zone] = [thumbKeys(model, pitch), format(distance(model.thumb, model.pivot)), mapping.thumbs];
            notes.push(t => t.hand.fit.thumbKeys(keys, format(pitch), THUMB_SWEEP, radius, zone, thumbs.count, thumbs.home));
        }
    }
    if (curved) {
        // the fingers' columns and those the index and the pinky reach sideways, each with its home key's padding
        const fingers = ([...FINGERS.map(f => [at[f], f]), [at.index - toward, 'index'], [at.pinky + toward, 'pinky']] as [number, Finger][])
            .filter(([i]) => cols[i]).sort(([a], [b]) => a - b).map(([i, f]) => ({col: cols[i], finger: f, pitch: (column(i).home ?? home[f]).meta.padding}));
        const curve = fitCurve(text, config, zone, fingers, hand, byFinger(f => distance(model.knuckle[f], model.tip[f])));
        if (isMsg(curve)) notes.push(t => t.hand.fit.noCurve(curve(t)));
        else {
            items.push(...curve);
            notes.push(t => t.hand.fit.curve(zone));
        }
    }
    return fit;
};

// On a curved zone (ergogen's points.zones.<zone>.curve), the curve of each finger's column, the four fingers curled the
// same way, scaled to their lengths: a tip rests rho ahead of its knuckle (rest: reach × its finger, or as far as its
// dot on paper puts it), and the knuckles are level, hand.knuckle over the keycap of the column the zone's curve is
// centred on. So:
//   curve.column, the degrees between neighbouring rows: keycap tops a pitch apart (the home key's padding, as ergogen's
//     curve has it) on the arc the tip sweeps as the finger curls, a circle of radius rho: 2 asin(pitch / (2 rho));
//   curve.lift: a shorter finger's tip rests higher, by knuckle × (rho_c - rho) / rho_c over the centre column's, which
//     keeps its own.
// The row curvature, tent, tilt and z stay as they are: a ruler doesn't measure them.
export const fitCurve = (text: string, config: any, zone: string, fingers: { col: string, finger: Finger, pitch: number }[], hand: Hand,
                         rest: Record<Finger, number> = byFinger(f => hand.reach / 100 * hand.finger[f])): Msg | Item[] => {
    const {curve, columns} = config.points.zones[zone];
    const center = String(curve.center ?? columnOrder(config, zone)[0]);
    const centred = fingers.find(c => c.col === center);
    if (!centred) return t => t.hand.fit.curveCenter(center);
    if (!(hand.knuckle >= 0)) return t => t.hand.fit.knuckle;
    const rho = (f: Finger) => rest[f];
    const short = fingers.find(c => 2 * rho(c.finger) <= c.pitch);
    if (short) return t => t.hand.fit.curveShort(short.finger, format(short.pitch));
    // what a column has now: its own, else the zone's
    const now = (col: string, attr: 'column' | 'lift') => columns?.[col]?.curve?.[attr] ?? curve[attr] ?? 0;
    const lift = now(center, 'lift');
    if (typeof lift !== 'number') return t => t.hand.fit.curveLift(center, String(lift));
    const items: Item[] = [];
    for (const {col, finger, pitch} of fingers) {
        const fitted = {
            column: 2 * degrees(Math.asin(pitch / (2 * rho(finger)))),
            lift: lift + hand.knuckle * (rho(centred.finger) - rho(finger)) / rho(centred.finger),
        };
        for (const attr of ['column', 'lift'] as const) {
            const [unit, step] = attr === 'column' ? ['°', ANGLE_STEP] : ['', LENGTH_STEP];
            const current = now(col, attr);
            if (typeof current === 'number' && Math.abs(fitted[attr] - current) <= step / 2) continue;
            const next = format(round(fitted[attr], step));
            const site = findSite(text, zone, col, attr, 'curve');
            const raw = typeof site === 'string' ? undefined : site.raw;
            const item = {key: `${zone}.${col}.curve.${attr}`, label: `${col} curve.${attr}`, now: (raw ?? String(current)) + unit, next: next + unit};
            if (typeof site === 'string') items.push({...item, edits: [], problem: asSaid(site)});
            else if (raw !== undefined && !isPlainNumber(raw)) items.push({...item, edits: [], problem: t => t.hand.fit.written(raw)});
            else items.push({...item, edits: [{site, value: next}]});
        }
    }
    return items;
};

// The thumb zone's anchor shift and rotate (written where they are in text), from where the zone is in points, and with
// fan each column's spread, stagger and splay after the first: the zone's row through the home key straightened (out of
// the fan it may be in already, so that a fan fitted and written back fits as it is), then bent along the thumb's arc,
// each column's key as far along the arc as it is along the row and square to it. A fan that can't be written gives way
// to the zone only moved and turned, with a note that says why.
const fitThumbs = (text: string, points: Points, config: any, units: Units, zone: string, tip: Vec, pivot: Vec, fan: boolean):
    Msg | { items: Item[], count: number, home: string, note?: Msg } => {
    const keys = sourceKeys(points, zone);
    const cols = columnsOf(config, points, zone);
    const columns = cols.map(col => columnOf(config, zone, col, keys.filter(p => p.meta.col.name === col)));
    const first = columns[0];
    if (!first) return t => t.hand.fit.noFirst(cols[0]);
    const sites = anchorSites(text, units, zone);
    if (isMsg(sites)) return sites;
    // the direction the zone's row runs at a key: from the key of the column before it to that of the column after it
    // (in its row), else its own column's (a key turned in its place, like a wide one standing up, doesn't turn the row)
    const rowAt = (p: Point) => {
        const i = cols.indexOf(p.meta.col.name);
        const inRow = (col?: string) => keys.find(k => k.meta.col.name === col && k.meta.row === p.meta.row) ?? p;
        const [a, b] = [inRow(cols[i - 1]), inRow(cols[i + 1])];
        return a === b ? p.r - p.meta.orient - p.meta.rotate : degrees(Math.atan2(b.y - a.y, b.x - a.x));
    };
    const thumbZone: ThumbZone = {
        first: first.frame, stagger: first.attrs.stagger, splay: first.attrs.splay, origin: first.origin,
        keys: keys.map(p => ({x: p.x, y: p.y, r: rowAt(p)})), shift: {x: sites.now[0].mm, y: sites.now[1].mm}, rotate: sites.turn,
    };
    const anchor = zoneAnchor(first.frame, first.attrs.stagger, first.attrs.splay, first.origin);
    // the items that write the anchor's shift and rotate, and where the zone's anchor comes to as written
    const anchorItems = (to: { shift: Vec, rotate: number }) => {
        const items: Item[] = [];
        const {item, written} = shiftItem(zone, sites, units, to.shift, KEEP);
        if (item) items.push(item);
        const turn = round(to.rotate, ANGLE_STEP);
        const turned = Math.abs(turn - sites.turn) >= KEEP;
        if (turned) {
            items.push({
                key: `${zone}.anchor.rotate`, label: `${zone} rotate`, now: `${format(sites.turn)}°`, next: `${format(turn)}°`,
                edits: [{site: sites.rotate, value: format(turn)}],
            });
        }
        const at = plus(anchor.at, rotate(minus(written, thumbZone.shift), anchor.r - sites.turn));
        return {items, at: {at, r: anchor.r + (turned ? turn - sites.turn : 0)}};
    };
    const solved = fitThumb(thumbZone, tip, pivot);
    const home = keys[solved.home];
    const rigid = {items: anchorItems(solved).items, count: keys.length, home: home.meta.name};
    // the columns fanned out: up to the last with keys on this half (any after it have none to place), and none before
    // that without keys, which there would be no knowing where to put
    const last = columns.reduce((found, c, i) => c ? i : found, -1);
    if (!fan || last < 1) return rigid;
    const keyless = columns.slice(0, last + 1).findIndex(c => !c);
    if (keyless >= 0) return {...rigid, note: t => t.hand.fit.noFan(t.hand.fit.keyless(cols[keyless]))};

    // where each column goes: its key in the home key's row, the row straightened out of any fan it is in, moved with its
    // home key onto the thumb tip and turned so that the home column stands square to the arc there (pointing out from
    // the pivot or in, whichever is the lesser turn), then bent onto the arc
    const row = columns.slice(0, last + 1).map(c => {
        const key = c!.keys.find(p => p.meta.row === home.meta.row) ?? c!.keys[0];
        return {at: {x: key.x, y: key.y}, r: c!.frame.r, offset: rotate(minus(key, c!.frame.at), -c!.frame.r)};
    });
    const h = cols.indexOf(home.meta.col.name);
    const straight = straighten(row, h);
    const out = degrees(Math.atan2(-(tip.x - pivot.x), tip.y - pivot.y));
    const turn = [0, 180].map(flip => wrap(out + flip - row[h].r)).reduce((a, b) => Math.abs(b) < Math.abs(a) ? b : a);
    const targets = row.map((key, i) => {
        const bent = bend(tip, pivot, {at: plus(tip, rotate(minus(straight[i], straight[h]), turn)), r: row[h].r + turn});
        return {at: minus(bent.at, rotate(key.offset, bent.r)), r: bent.r, offset: key.offset};
    });
    const placed = anchorItems(anchorTo(thumbZone, anchor, zoneAnchor(targets[0], first.attrs.stagger, first.attrs.splay, first.origin)));
    const items = [...placed.items];
    let prev = nextColumn(placed.at, {...first.attrs, spread: 0}, first.origin);
    for (let i = 1; i <= last; i++) {
        const {attrs, origin} = columns[i]!;
        const asIs = nextColumn(prev, attrs, origin);
        if (near(asIs, targets[i], targets[i].offset)) {
            prev = asIs;
            continue;
        }
        const exact = attrsBetween(prev, targets[i], origin);
        // labelled with the zone: its columns may be named as the fingers' are
        const to = (attr: keyof Attrs) => {
            const {mm, item} = settle(text, units, zone, cols[i], attr, exact[attr], attrs[attr]);
            if (item) items.push({...item, label: `${zone} ${item.label}`});
            return mm;
        };
        prev = nextColumn(prev, {spread: to('spread'), stagger: to('stagger'), splay: to('splay')}, origin);
    }
    const blocked = items.find(item => item.problem);
    return blocked ? {...rigid, note: t => t.hand.fit.noFan(t.hand.fit.unwritable(blocked.label, blocked.problem!(t)))} : {...rigid, items};
};
