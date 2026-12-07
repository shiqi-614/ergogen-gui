import {describe, expect, it} from "vitest";
import {
    Anchor, DEFAULT_HAND, FINGERS, Hand, HandModel, attrsBetween, fitThumb, handModel, handProblem, isMsg, nextColumn, placeHand, stretchDrop,
    zoneAnchor,
} from "./handFit";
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
        expect(handProblem(hand({thumb: {index: 110, pinky: 100}}))?.(en)).toMatch(/thumb/);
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
            expect(model.gap).toBeGreaterThan(model.spanGap);
            near(nearest, 19, 4);
        }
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
