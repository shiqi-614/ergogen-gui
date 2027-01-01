import {describe, expect, it} from "vitest";
import yaml from "js-yaml";
import {
    Anchor, DEFAULT_HAND, FINGERS, Finger, Hand, HandModel, Item, PAIRS, attrsBetween, bend, estimatedDots, fitCurve, fitThumb, handModel,
    handProblem, isMsg, nextColumn, placeHand, straighten, stretchDrop, withDefaults, zoneAnchor,
} from "./handFit";
import {applyEdits} from "../../utils/layoutEdit";
import {rotate} from "./geometry";
import en from "../../i18n/en";
import zh from "../../i18n/zh";

const near = (a: number, b: number, digits = 6) => expect(a).toBeCloseTo(b, digits);
const hand = (change: Partial<Hand> = {}): Hand => ({...DEFAULT_HAND, ...change});
// the hand's model, or the test fails with what is wrong with the hand
const modelOf = (...args: Parameters<typeof handModel>): HandModel => {
    const model = handModel(...args);
    if (isMsg(model)) throw new Error(model(en));
    return model;
};

describe('columns', () => {
    it('finds back the spread, stagger and splay that put a column where it is', () => {
        const prev: Anchor = {at: {x: 12, y: -3}, r: 7};
        for (const [attrs, origin] of [
            [{spread: 19, stagger: 2.5, splay: 0}, {x: 0, y: 0}],
            [{spread: 21, stagger: -4, splay: -8}, {x: 0, y: 0}],
            [{spread: 18, stagger: 6, splay: 12}, {x: -9, y: 30}],
        ] as const) {
            const next = nextColumn(prev, attrs, origin);
            const back = attrsBetween(prev, next, origin);
            near(back.spread, attrs.spread);
            near(back.stagger, attrs.stagger);
            near(back.splay, attrs.splay);
        }
    });

    it("finds a zone's anchor back from its first column, which has a stagger and a splay but no spread", () => {
        const anchor: Anchor = {at: {x: 5, y: 8}, r: 20};
        const origin = {x: 3, y: -4};
        const first = nextColumn(anchor, {spread: 0, stagger: 6, splay: -7}, origin);
        const back = zoneAnchor(first, 6, -7, origin);
        near(back.at.x, anchor.at.x);
        near(back.at.y, anchor.at.y);
        near(back.r, anchor.r);
    });

    it('steps along the column before it, turned, and splays about the anchor plus origin', () => {
        const next = nextColumn({at: {x: 0, y: 0}, r: 90}, {spread: 10, stagger: 0, splay: 0}, {x: 0, y: 0});
        near(next.at.x, 0);
        near(next.at.y, 10);
        // a quarter turn about a point 10 up from where the column would be: it ends up 10 to the right of that point
        const turned = nextColumn({at: {x: 0, y: 0}, r: 0}, {spread: 0, stagger: 0, splay: -90}, {x: 0, y: 10});
        near(turned.at.x, -10);
        near(turned.at.y, 10);
        near(turned.r, -90);
    });
});

describe('hand', () => {
    it('says what is wrong with a measurement', () => {
        expect(handProblem(DEFAULT_HAND)).toBeNull();
        expect(handProblem(hand({palm: 0}))?.(en)).toMatch(/above 0/);
        expect(handProblem(hand({finger: {...DEFAULT_HAND.finger, ring: 200}}))?.(en)).toMatch(/ring/);
        expect(handProblem(hand({reach: 30}))?.(en)).toMatch(/Reach/);
        expect(handProblem(hand({thumb: {index: 110, pinky: 100, wrist: 122}}))?.(en)).toMatch(/thumb/);
        expect(handProblem(hand({thumb: {...DEFAULT_HAND.thumb, wrist: 0}}))?.(en)).toMatch(/above 0/);
    });

    it('says it in the language picked', () => {
        expect(handProblem(hand({finger: {...DEFAULT_HAND.finger, ring: 200}}))?.(zh)).toBe('无名指的长度不能大于等于手腕到指尖的距离');
        const span = handModel(hand({span: 15}), 19);
        expect(isMsg(span) && span(zh)).toMatch(/^跨度\(15 mm\)要大于食指尖比小指尖靠前的距离\(18 mm\)$/);
    });

    it('rests straight fingers with their tips where they reach, knuckles a pitch apart', () => {
        // a palm of 4 pitches and a span of 3 pitches across: no finger has to turn
        const rise = DEFAULT_HAND.tip.index - DEFAULT_HAND.tip.pinky;
        const model = modelOf(hand({palm: 76, span: Math.hypot(57, rise)}), 19);
        near(model.gap, 19);
        for (const f of FINGERS) {
            near(model.angle[f], 0);
            near(model.tip[f].y, DEFAULT_HAND.tip[f]);
        }
        near(model.tip.middle.x - model.tip.index.x, 19);
        near(Math.hypot(model.thumb.x - model.tip.index.x, model.thumb.y - model.tip.index.y), DEFAULT_HAND.thumb.index);
        near(Math.hypot(model.thumb.x - model.tip.pinky.x, model.thumb.y - model.tip.pinky.y), DEFAULT_HAND.thumb.pinky);
        expect(model.thumb.x).toBeLessThan(model.tip.index.x);
        expect(model.thumb.y).toBeLessThan(model.tip.index.y);
    });

    it('rests curled fingers that share of their length ahead of their knuckles', () => {
        const model = modelOf(hand({palm: 76, span: 70, reach: 60}), 19);
        for (const f of FINGERS) {
            const length = Math.hypot(model.tip[f].x - model.knuckle[f].x, model.tip[f].y - model.knuckle[f].y);
            near(length, 0.6 * DEFAULT_HAND.finger[f]);
        }
    });

    it('turns the fingers in when the knuckles are further apart than the keys, the columns no nearer than a pitch', () => {
        const rows = {above: 38, below: 38};
        for (const reach of [100, 70]) {
            const model = modelOf(hand({palm: 96, reach}), 19, rows);
            // the index points toward the pinky, the pinky toward the index
            expect(model.angle.index).toBeGreaterThan(0);
            expect(model.angle.pinky).toBeLessThan(0);
            // the gap is the least that keeps the columns a pitch apart at the top row
            const nearest = Math.min(...FINGERS.slice(1).map((f, i) =>
                model.gap + rows.above * (Math.sin(model.angle[f] * Math.PI / 180) - Math.sin(model.angle[FINGERS[i]] * Math.PI / 180))));
            expect(model.gap).toBeGreaterThan(model.ownGap);
            near(nearest, 19, 4);
        }
    });

    it("swings the thumb about the point of the wrist crease the thumb's length from its tip, nearer the crease's end", () => {
        const model = modelOf(DEFAULT_HAND, 19);
        near(model.pivot.y, 0);
        near(Math.hypot(model.thumb.x - model.pivot.x, model.thumb.y - model.pivot.y), DEFAULT_HAND.thumb.wrist);
        // of the two points of the crease that far from the tip, the one nearer the crease's end on the thumb's side
        const [end, other] = [-0.4 * DEFAULT_HAND.palm, 2 * model.thumb.x - model.pivot.x];
        expect(Math.abs(model.pivot.x - end)).toBeLessThan(Math.abs(other - end));
        // a longer thumb with its tip where it was comes from further along the crease
        const longer = modelOf(hand({thumb: {...DEFAULT_HAND.thumb, wrist: 130}}), 19);
        near(Math.hypot(longer.thumb.x - longer.pivot.x, longer.thumb.y), 130);
        expect(longer.pivot.x).toBeGreaterThan(model.pivot.x);
        // a thumb shorter than its tip is ahead of the crease doesn't reach it
        const short = handModel(hand({thumb: {...DEFAULT_HAND.thumb, wrist: model.thumb.y - 1}}), 19);
        expect(isMsg(short) && short(en)).toMatch(/wrist crease/);
        expect(isMsg(short) && short(zh)).toMatch(/^拇指尖到手腕横纹/);
    });

    it("says when a span can't hold the stagger", () => {
        const model = handModel(hand({span: 15}), 19);
        expect(isMsg(model) && model(en)).toMatch(/span/);
    });

    it('drops a column aside by how much the swing shortens the finger', () => {
        const model = modelOf(hand({palm: 76, span: Math.hypot(57, 18)}), 19);
        near(stretchDrop(model, 'index', 19), 70 - Math.sqrt(70 ** 2 - 19 ** 2));
        expect(stretchDrop(model, 'pinky', 60)).toBeNaN();
    });

    it('lays the index fingertip on its home key, the finger along its column, mirrored for a left hand', () => {
        const model = modelOf(DEFAULT_HAND, 19);
        for (const side of [1, -1] as const) {
            const place = placeHand(model, {x: 50, y: 40}, 10, side);
            const tip = place.at(model.tip.index);
            near(tip.x, 50);
            near(tip.y, 40);
            near(place.turn(model.angle.index), 10);
            // the pinky is on that side of the index, across the index's column
            const pinky = place.at(model.tip.pinky);
            const across = rotate({x: 1, y: 0}, 10);
            expect(Math.sign((pinky.x - tip.x) * across.x + (pinky.y - tip.y) * across.y)).toBe(side);
        }
    });
});

describe('dots on paper', () => {
    const line = {index: 170, middle: 181, ring: 175, pinky: 152};
    const between = {index: 22, middle: 21, ring: 30};
    const paper = (change: Partial<Hand> = {}) => hand({paper: true, line, between, ...change});

    it('rests each tip as far from the crease as its dot is from the line, the dots as far apart as measured, centred', () => {
        // a pitch the dots are all further apart than: they aren't spread
        const model = modelOf(paper(), 15);
        for (const f of FINGERS) near(model.tip[f].y, line[f]);
        PAIRS.forEach((f, i) => {
            const next = model.tip[FINGERS[i + 1]];
            near(Math.hypot(next.x - model.tip[f].x, next.y - model.tip[f].y), between[f]);
        });
        near(FINGERS.reduce((sum, f) => sum + model.tip[f].x, 0) / 4, 0);
        near(model.gap, model.ownGap);
        // the span and the reach aren't used
        const other = modelOf(paper({span: 40, reach: 30}), 15);
        for (const f of FINGERS) near(other.tip[f].x, model.tip[f].x);
    });

    it('spreads the dots out about the middle when two are nearer than a pitch, as little as keeps them a pitch apart', () => {
        const model = modelOf(paper(), 21);
        const nearest = Math.min(...PAIRS.map((f, i) => model.tip[FINGERS[i + 1]].x - model.tip[f].x));
        near(nearest, 21, 4);
        expect(model.gap).toBeGreaterThan(model.ownGap);
        near(FINGERS.reduce((sum, f) => sum + model.tip[f].x, 0) / 4, 0);
        for (const f of FINGERS) near(model.tip[f].y, line[f]);
    });

    it('uses the dots only when they are on and all there', () => {
        const reach = modelOf(DEFAULT_HAND, 19);
        expect(modelOf(hand({line, between}), 19).tip).toEqual(reach.tip);
        expect(modelOf(withDefaults({...DEFAULT_HAND, paper: true, line}), 19).tip).toEqual(reach.tip);
    });

    it('starts the dots where the span and the reach rest the tips, so that turning them on changes little', () => {
        const dots = estimatedDots(DEFAULT_HAND);
        const [reach, own] = [modelOf(DEFAULT_HAND, 0), modelOf(paper(dots), 0)];
        for (const f of FINGERS) {
            near(own.tip[f].x, reach.tip[f].x, 1);
            near(own.tip[f].y, reach.tip[f].y, 1);
        }
    });

    it('says what is wrong with the dots, in the language picked', () => {
        expect(handProblem(paper({line: {...line, ring: 0}}))?.(en)).toMatch(/above 0/);
        expect(handProblem(paper({line: {...line, ring: 190}}))?.(en)).toMatch(/ring/);
        expect(handProblem(paper({line: {...line, ring: 190}}))?.(zh)).toMatch(/无名指/);
        // two dots no further apart than one is ahead of the other
        const apart = handModel(paper({between: {...between, middle: 5}}), 19);
        expect(isMsg(apart) && apart(en)).toMatch(/^The middle and ring dots can't be 5 mm apart/);
        expect(isMsg(apart) && apart(zh)).toMatch(/^中指和无名指的点相距 5 mm/);
    });
});

describe('thumbs', () => {
    // a zone anchored at A turned 25°, its first column staggered 4, keys along its row
    const turn = 25, anchor = {x: -40, y: -30}, stagger = 4;
    const at = (local: { x: number, y: number }) => {
        const v = rotate(local, turn);
        return {x: anchor.x + v.x, y: anchor.y + v.y};
    };
    const shift = {x: -45, y: -42}, rotateNow = 25;
    const tip = {x: 0, y: -20}, pivot = {x: -30, y: -110};
    // what ergogen makes of the new anchor: ref + shift in the anchor's frame (here 0°), turned by rotate
    const ref = {x: anchor.x - shift.x, y: anchor.y - shift.y};

    it('puts the nearest key on the thumb tip, the zone along the arc the thumb swings on', () => {
        const keys = [{x: 0, y: stagger}, {x: 19, y: stagger}, {x: 38, y: stagger}].map(k => ({...at(k), r: turn}));
        const solved = fitThumb({first: {at: keys[0], r: turn}, stagger, splay: 0, origin: {x: 0, y: 0}, keys, shift, rotate: rotateNow}, tip, pivot);
        expect(solved.home).toBe(2);
        const moved = {x: ref.x + solved.shift.x, y: ref.y + solved.shift.y};
        const home = rotate({x: 38, y: stagger}, solved.rotate);
        near(moved.x + home.x, tip.x);
        near(moved.y + home.y, tip.y);
        // the zone's row is square to the line from the pivot
        const row = rotate({x: 1, y: 0}, solved.rotate);
        near(row.x * (tip.x - pivot.x) + row.y * (tip.y - pivot.y), 0);
        expect(Math.abs(solved.rotate - rotateNow)).toBeLessThan(90);
    });

    it("lays the row through the home key along the arc when it runs other than the zone's anchor", () => {
        // the first column splayed a quarter turn back, the row running along it
        const keys = [{x: 0, y: stagger}, {x: 0, y: stagger + 19}].map(k => ({...at(k), r: turn - 90}));
        const solved = fitThumb({first: {at: keys[0], r: turn - 90}, stagger, splay: -90, origin: {x: 0, y: 0}, keys, shift, rotate: rotateNow}, tip, pivot);
        const row = rotate({x: 1, y: 0}, keys[solved.home].r + solved.rotate - rotateNow);
        near(row.x * (tip.x - pivot.x) + row.y * (tip.y - pivot.y), 0);
        expect(Math.abs(solved.rotate - rotateNow)).toBeLessThan(90);
    });
});

describe('fan', () => {
    const pivot = {x: 30, y: -100}, tip = {x: 0, y: 0};
    const radius = Math.hypot(tip.x - pivot.x, tip.y - pivot.y);
    // the direction whose up points out from the pivot at the tip: a key there stands square to the arc
    const square = Math.atan2(-(tip.x - pivot.x), tip.y - pivot.y) * 180 / Math.PI;
    const along = rotate({x: 1, y: 0}, square), out = rotate({x: 0, y: 1}, square);
    const at = (s: number, n: number) => ({x: tip.x + s * along.x + n * out.x, y: tip.y + s * along.y + n * out.y});

    it('bends a place onto the arc: as far along it as along the tangent, as far out as from it, turned with it', () => {
        const home = bend(tip, pivot, {at: tip, r: square});
        near(home.at.x, tip.x);
        near(home.at.y, tip.y);
        near(home.r, square);
        for (const [s, n] of [[19, 0], [-38, 0], [20, 9.5], [-21, -9.5]]) {
            const bent = bend(tip, pivot, {at: at(s, n), r: square});
            near(Math.hypot(bent.at.x - pivot.x, bent.at.y - pivot.y), radius + n);
            // turned by the angle of the arc between: still square to it
            near(bent.r - square, -s / radius * 180 / Math.PI);
            const radial = Math.atan2(-(bent.at.x - pivot.x), bent.at.y - pivot.y) * 180 / Math.PI;
            near(bent.r, radial);
        }
    });

    it('straightens what it bent back to the row it was, whichever way the keys face, and leaves a row not bent as it is', () => {
        // a row of keys with steps and staggers, all turned as the home key (the third) is
        const steps = [[0, 0], [19, 9.5], [21, -4], [17, 0], [19, 6]];
        for (const flip of [0, 180]) {
            const r = square + flip, sign = flip ? -1 : 1;
            let [s, n] = [-57, 3];
            const row = steps.map(([ds, dn]) => {
                [s, n] = [s + sign * ds, n + sign * dn];
                return {at: at(s - (-57 + sign * 40), n - (3 + sign * 5.5)), r};
            });
            near(row[2].at.x, tip.x);
            const bent = row.map(key => bend(tip, pivot, key));
            const back = straighten(bent, 2);
            row.forEach((key, i) => {
                near(back[i].x, key.at.x);
                near(back[i].y, key.at.y);
            });
            const straight = straighten(row, 2);
            row.forEach((key, i) => {
                near(straight[i].x, key.at.x);
                near(straight[i].y, key.at.y);
            });
        }
    });
});

describe('curve', () => {
    // a curved zone as typed, and as ergogen reads it (dotted keys nested)
    const TEXT = `points:
  zones:
    matrix:
      curve:
        home: row1
        column: 15
        center: b
      columns:
        a:
          key.stagger: 2
          curve.lift: 2 # raised
        b:
          curve:
            column: 12
        c:
        d:
          key:
            spread: 20
      rows:
        row1:
`;
    const config = (curve: object = {}, columns: object = {}) => ({points: {zones: {matrix: {
        curve: {home: 'row1', column: 15, center: 'b', ...curve},
        columns: {a: {key: {stagger: 2}, curve: {lift: 2}}, b: {curve: {column: 12}}, c: null, d: {key: {spread: 20}}, ...columns},
    }}}});
    const FINGERED: { col: string, finger: Finger, pitch: number }[] =
        [['a', 'index'], ['b', 'middle'], ['c', 'ring'], ['d', 'pinky']].map(([col, finger]) => ({col, finger: finger as Finger, pitch: 19}));
    const fitOf = (...args: Parameters<typeof fitCurve>): Item[] => {
        const items = fitCurve(...args);
        if (isMsg(items)) throw new Error(items(en));
        return items;
    };
    const next = (items: Item[]) => Object.fromEntries(items.map(i => [i.label, i.next]));

    it("fits each finger's column: keycap tops a pitch apart on the arc its tip sweeps, shorter fingers lifted", () => {
        const items = fitOf(TEXT, config(), 'matrix', FINGERED, DEFAULT_HAND);
        // the centre column's lift stays, and so does a value already as near as a rounded one (c's 14.96°)
        expect(next(items)).toEqual({
            'a curve.column': '15.6°', 'a curve.lift': '3.6',
            'b curve.column': '14°',
            'c curve.lift': '2.2',
            'd curve.column': '19.2°', 'd curve.lift': '9.4',
        });
        expect(items.find(i => i.label === 'a curve.lift')?.now).toBe('2');
        expect(items.find(i => i.label === 'c curve.lift')?.now).toBe('0');

        // written where they are, dotted or nested, else added; what was there stays as typed
        const text = applyEdits(TEXT, items.flatMap(i => i.edits));
        const zone = (yaml.load(text) as any).points.zones.matrix;
        expect(zone.columns.a).toEqual({'curve.column': 15.6, 'key.stagger': 2, 'curve.lift': 3.6});
        expect(zone.columns.b).toEqual({curve: {column: 14}});
        expect(zone.columns.c).toEqual({'curve.lift': 2.2});
        expect(zone.columns.d).toEqual({'curve.lift': 9.4, 'curve.column': 19.2, key: {spread: 20}});
        expect(text).toContain('curve.lift: 3.6 # raised');
    });

    it('goes by the centre column, its lift kept: higher knuckles lift the others more, curled fingers steepen every column', () => {
        const centred = next(fitOf(TEXT, config({lift: -3}), 'matrix', FINGERED, {...DEFAULT_HAND, knuckle: 50}));
        expect(centred['d curve.lift']).toBe(String(Number((-3 + 50 * 21 / 78).toFixed(1))));
        expect(centred['b curve.lift']).toBeUndefined();
        const curled = next(fitOf(TEXT, config(), 'matrix', FINGERED, {...DEFAULT_HAND, reach: 80}));
        expect(curled['b curve.column']).toBe('17.5°');
        // every tip comes back by the same share: the same lifts
        expect(curled['d curve.lift']).toBe('9.4');
    });

    it("takes each tip's rest ahead of its knuckle as it is given (from the dots on paper), not from the reach", () => {
        // the middle tip 60 mm ahead of its knuckle: 2 asin(19 / 120) = 18.2°; the pinky's 48: lifted 35 × 12 / 60
        const rest = {index: 55, middle: 60, ring: 57, pinky: 48};
        const items = next(fitOf(TEXT, config(), 'matrix', FINGERED, {...DEFAULT_HAND, reach: 50}, rest));
        expect(items['b curve.column']).toBe('18.2°');
        expect(items['d curve.lift']).toBe('7');
    });

    it("says what it can't fit, and what it can't write", () => {
        const say = (...args: Parameters<typeof fitCurve>) => {
            const r = fitCurve(...args);
            return isMsg(r) ? r(en) : null;
        };
        expect(say(TEXT, config({center: 'e'}), 'matrix', FINGERED, DEFAULT_HAND)).toMatch(/centred on e/);
        expect(say(TEXT, config(), 'matrix', FINGERED, {...DEFAULT_HAND, knuckle: -1})).toMatch(/knuckles/);
        expect(say(TEXT, config(), 'matrix', FINGERED, {...DEFAULT_HAND, finger: {...DEFAULT_HAND.finger, pinky: 9}})).toMatch(/pinky finger is too short/);
        expect(say(TEXT, config({}, {b: {curve: {lift: 'u/4'}}}), 'matrix', FINGERED, DEFAULT_HAND)).toMatch(/lift of b.*"u\/4"/);
        // a value written as an expression is shown, not written over
        const typed = TEXT.replace('curve.lift: 2 # raised', 'curve.lift: 1+1');
        const item = fitOf(typed, config({}, {a: {key: {stagger: 2}, curve: {lift: '1+1'}}}), 'matrix', FINGERED, DEFAULT_HAND)
            .find(i => i.label === 'a curve.lift')!;
        expect(item.now).toBe('1+1');
        expect(item.edits).toEqual([]);
        expect(item.problem?.(zh)).toMatch(/1\+1/);
    });
});

describe('as worked out now', () => {
    // every number of the model, to the last bit, for hands whose tips come out a pitch apart only after a halving
    // search (a short span, dots nearer than the pitch) and for ones that need none: a change that only moves code
    // keeps them all
    const line = {index: 170, middle: 181, ring: 175, pinky: 152};
    const between = {index: 22, middle: 21, ring: 30};
    const cases: [string, Hand, number, {above: number, below: number}?][] = [
        ['the default hand', DEFAULT_HAND, 19],
        ['a span too short for the pitch', hand({span: 15}), 19],
        ['a short span, rows above and below', hand({span: 30}), 19, {above: 38, below: 19}],
        ['less reach', hand({reach: 80, span: 50}), 18],
        ['dots on paper, far enough apart', hand({paper: true, line, between}), 15],
        ['dots on paper, spread to the pitch', hand({paper: true, line, between}), 21],
        ['dots on paper, spread, rows above and below', hand({paper: true, line, between}), 21, {above: 38, below: 19}],
    ];
    for (const [name, h, pitch, rows] of cases) {
        it(name, () => {
            const model = handModel(h, pitch, rows);
            expect(isMsg(model) ? model(en) : model).toMatchSnapshot();
        });
    }
});
