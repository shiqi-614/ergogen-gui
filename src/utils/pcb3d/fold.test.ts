import {expect, it} from "vitest";
import {Matrix4, Vector3} from "three";
import {boardPieces, foldKey, footprintFrame, Folding, nearestFold, unfold} from "./fold";
import {PlacedFootprint} from "./board";

// a key's fold as ergogen gives it: turned about the x axis through its place (x, y), and lifted z
const folded = (x: number, y: number, degrees: number, z: number) => new Matrix4().makeTranslation(x, y, z)
    .multiply(new Matrix4().makeRotationX(degrees * Math.PI / 180))
    .multiply(new Matrix4().makeTranslation(-x, -y, 0)).toArray();
const folding: Folding = {
    depth: -5, folds: [
        {x: 0, y: 0, fold: folded(0, 0, 15, 20)},
        {x: 19, y: 10, fold: folded(19, 10, -10, 25)},
    ]
};
const apply = (fold: number[], p: [number, number, number]) => new Vector3(...p).applyMatrix4(new Matrix4().fromArray(fold));

it('picks the fold of the footprint at a place, or else of the nearest', () => {
    expect(nearestFold(folding, 0, 0)).toBe(folding.folds[0]);
    expect(nearestFold(folding, 12, 6)).toBe(folding.folds[1]);
    expect(nearestFold({depth: -5, folds: []}, 0, 0)).toBeNull();
});

it('folds a footprint with its key, the board\'s top depth under the key\'s plate top', () => {
    // KiCad's y is down: the footprint at (19, -10) is the key at (19, 10)
    const fp: PlacedFootprint = {reference: 'SW2', at: [19, -10], angle: 0, back: false, models: []};
    const frame = footprintFrame(folding, fp, 1.6);
    // the flat view has the board's bottom at 0, its top at its thickness
    const top = new Vector3(19, 10, 1.6).applyMatrix4(frame);
    expect(top.distanceTo(apply(folding.folds[1].fold, [19, 10, -5]))).toBeLessThan(1e-9);
    const bottom = new Vector3(21, 12, 0).applyMatrix4(frame);
    expect(bottom.distanceTo(apply(folding.folds[1].fold, [21, 12, -6.6]))).toBeLessThan(1e-9);
});

it('cuts the board into a piece per closed part, each folded with the footprint nearest its middle', async () => {
    const wasm = (await import('manifold-3d')).default;
    const m = await wasm();
    m.setup();
    const [a, b] = [m.CrossSection.square([15, 15], true), m.CrossSection.square([15, 15], true).translate([19, 10])];
    const section = m.CrossSection.union([a, b]);
    const pieces = boardPieces(section, folding, 1.6);
    expect(pieces.length).toBe(2);
    for (const {piece, fold, frame} of pieces) {
        const {min, max} = piece.bounds();
        const middle: [number, number] = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2];
        const key = folding.folds.find(f => Math.hypot(f.x - middle[0], f.y - middle[1]) < 1e-9)!;
        expect(fold).toBe(key);
        const top = new Vector3(middle[0], middle[1], 1.6).applyMatrix4(frame);
        expect(top.distanceTo(apply(key.fold, [middle[0], middle[1], -5]))).toBeLessThan(1e-9);
        piece.delete();
    }
    [a, b, section].forEach(s => s.delete());
});

it('takes a fold back, and tells folds apart', () => {
    const back = unfold(folding.folds[1]).multiply(new Matrix4().fromArray(folding.folds[1].fold));
    back.elements.forEach((v, i) => expect(v).toBeCloseTo(new Matrix4().elements[i], 12));
    expect(unfold(null).equals(new Matrix4())).toBe(true);
    expect(foldKey(folding.folds[0])).toBe(foldKey({...folding.folds[0], fold: [...folding.folds[0].fold]}));
    expect(foldKey(folding.folds[0])).not.toBe(foldKey(folding.folds[1]));
    expect(foldKey(null)).toBe('flat');
});
