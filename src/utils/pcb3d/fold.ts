// A curved layout's board (ergogen: an assembly's pcb with fold, see its curve.js): every footprint goes with its key
// as the key is folded into 3D, and the board is cut into a piece per key (each closed part of its outline, as a
// single-key board), each folded with the footprint nearest its middle. ergogen gives each footprint's place in the
// flat layout (y up) and its fold, a 4x4 transform (column-major) from the flat layout to 3D; the board's top is
// depth under each key's plate top.
import {Matrix4} from "three";
import {PlacedFootprint} from "./board";

export type Fold = { x: number, y: number, fold: number[] };
export type Folding = { depth: number, folds: Fold[] };

// the fold of the footprint ergogen placed at (x, y) (y up), or of the nearest footprint (a piece of the board)
export const nearestFold = (folding: Folding, x: number, y: number): Fold | null => {
    let best: Fold | null = null, far = Infinity;
    for (const f of folding.folds) {
        const d = Math.hypot(f.x - x, f.y - y);
        if (d < far) {
            best = f;
            far = d;
        }
    }
    return best;
};

const matrixOf = (fold: Fold | null) => fold ? new Matrix4().fromArray(fold.fold) : new Matrix4();

// a key's frame for a folded footprint: its fold, after the flat frame with the board's bottom at depth - thickness
export const footprintFrame = (folding: Folding, fp: PlacedFootprint, thickness: number): Matrix4 =>
    matrixOf(nearestFold(folding, fp.at[0], -fp.at[1])).multiply(new Matrix4().makeTranslation(0, 0, folding.depth - thickness));

// a fold's name, to group what goes with the same key
export const foldKey = (fold: Fold | null) => fold ? fold.fold.map(v => v.toFixed(4)).join(',') : 'flat';

// The board's pieces, one per closed part of its section (y up, the caller's to delete), each with the fold of the
// footprint nearest its middle and the frame it goes to (the fold, the board's bottom at depth - thickness)
export const boardPieces = (section: any, folding: Folding, thickness: number) => section.decompose().map((piece: any) => {
    const {min, max} = piece.bounds();
    const fold = nearestFold(folding, (min[0] + max[0]) / 2, (min[1] + max[1]) / 2);
    return {piece, fold, frame: matrixOf(fold).multiply(new Matrix4().makeTranslation(0, 0, folding.depth - thickness))};
});

// the inverse of a fold, as a matrix: from 3D back to the flat layout
export const unfold = (fold: Fold | null) => matrixOf(fold).invert();
