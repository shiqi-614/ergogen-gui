// Collisions on a folded board (fold.ts: a curved layout's, a single-key board under every key). Seen from above a
// curved case's switch holes and plates are slanted, and slabs (collisions.ts) would take their slanted walls for
// material the switches run into. So each key is checked in its own flat frame, where its plate is level again: its
// models and its board's piece against every case part taken back by the key's fold and cut down to a box round
// them, in slabs there. The case parts against each other exactly, by the solid they share, its area seen from above.
// There the case is no prism (a plate with notches under it, a rim under that, the web and the walls slanting off),
// so its slabs start and end at the heights of its level faces: a slab across a plate's top would take the plate for
// material some way above it too, where a switch's top rests.
import {Matrix4} from "three";
import {Body, caseSlabs, Collision, findCollisions, Slab, TOLERANCE} from "./collisions";
import {Fold, unfold} from "./fold";

// what goes with one key: its fold and its bodies (in the view's frame), and where each is in the caller's list
export type KeyGroup = { fold: Fold | null, bodies: Body[], indices: number[] };
// a case part's solid in the view's frame (the caller's to delete)
export type CaseSolid = { name: string, solid: any };

// mm round a key's bodies that its box of case takes in
const MARGIN = 1;
// mm³: smaller overlaps between case parts are noise
const MIN_VOLUME = 1e-3;
const MIN_AREA = 0.01;
// mm: how far apart a level face's corners may be in height (and two levels to be one)
const LEVEL = 1e-3;

// The heights between z0 and z1 where a solid has level faces (it in the key's flat frame), with z0 and z1: where its
// slabs start and end. Levels close together stay apart (taking one for the other could put a slab's end over a
// plate's top); the slabs between them that are too thin for TOLERANCE are left out.
export const levelsOf = (solid: any, z0: number, z1: number): number[] => {
    const {vertProperties: v, triVerts: t, numProp} = solid.getMesh();
    const found = [z0, z1];
    for (let i = 0; i < t.length; i += 3) {
        const [a, b, c] = [t[i], t[i + 1], t[i + 2]].map(k => v[k * numProp + 2]);
        if (Math.abs(a - b) < LEVEL && Math.abs(a - c) < LEVEL && a > z0 && a < z1) found.push(a);
    }
    found.sort((p, q) => p - q);
    const levels = [found[0]];
    for (const z of found) if (z - levels[levels.length - 1] >= LEVEL) levels.push(z);
    return levels;
};

// A case part's slabs from z0 to z1, split at its levels first, a folded key's or a flat board's: between two levels
// an extruded part is a prism, one slab, so that no slab takes a section over a height where it isn't there (a
// bottom plate's under a post on it, which raises the part's top, would run into the layer on the plate)
export const levelSlabs = (name: string, solid: any, z0: number, z1: number): Slab[] => {
    const levels = levelsOf(solid, z0, z1);
    const slabs: Slab[] = [];
    for (let k = 0; k + 1 < levels.length; k++) {
        if (levels[k + 1] - levels[k] <= 2 * TOLERANCE) continue;
        caseSlabs(name, solid, levels[k], levels[k + 1]).forEach(slab => slabs.push(slab));
    }
    return slabs;
};

// the box round bodies (a model part's corners, a board piece's section and heights)
const boxOf = (bodies: Body[]) => {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    const take = (x: number, y: number, z: number) => {
        [x, y, z].forEach((v, k) => {
            lo[k] = Math.min(lo[k], v);
            hi[k] = Math.max(hi[k], v);
        });
    };
    for (const b of bodies) {
        if (b.section) {
            const {min, max} = b.section.bounds();
            take(min[0], min[1], b.bottom as number);
            take(max[0], max[1], b.top as number);
            continue;
        }
        const p = b.positions as Float32Array, e = (b.matrix as Matrix4).elements;
        for (let k = 0; k < p.length; k += 3) {
            const [x, y, z] = [p[k], p[k + 1], p[k + 2]];
            take(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        }
    }
    return {lo: lo.map(v => v - MARGIN), hi: hi.map(v => v + MARGIN)};
};

export const findFoldedCollisions = async (wasm: any, groups: KeyGroup[], cases: CaseSolid[],
                                           progress?: (done: number, total: number) => void): Promise<Collision[]> => {
    const found: Collision[] = [];
    for (let g = 0; g < groups.length; g++) {
        const group = groups[g];
        const back = unfold(group.fold);
        // the key's bodies in its flat frame (a board piece is in it already)
        const bodies = group.bodies.map(b => b.section ? b : {...b, matrix: back.clone().multiply(b.matrix as Matrix4)});
        const {lo, hi} = boxOf(bodies);
        const slabs: Slab[] = [];
        for (const c of cases) {
            const moved = c.solid.transform(back.elements);
            const box = wasm.Manifold.cube([hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]]);
            const placed = box.translate(lo);
            const near = moved.intersect(placed);
            if (!near.isEmpty()) {
                const {min, max} = near.boundingBox();
                levelSlabs(c.name, near, min[2], max[2]).forEach(slab => slabs.push(slab));
            }
            [moved, box, placed, near].forEach(x => x.delete());
        }
        try {
            const hits = await findCollisions(wasm, bodies, slabs);
            hits.forEach(h => found.push({...h, body: group.indices[h.body]}));
        } finally {
            slabs.forEach(slab => slab.material.delete());
        }
        progress?.(g + 1, groups.length);
        await new Promise(resolve => setTimeout(resolve));
    }
    // the case parts against each other
    for (let i = 0; i < cases.length; i++) {
        for (let j = i + 1; j < cases.length; j++) {
            const common = cases[i].solid.intersect(cases[j].solid);
            if (common.volume() > MIN_VOLUME) {
                const shadow = common.project();
                const area = shadow.area();
                shadow.delete();
                if (area > MIN_AREA) found.push({body: -1, reference: cases[i].name, model: '', layer: cases[j].name, area});
            }
            common.delete();
        }
    }
    return found.sort((a, b) => b.area - a.area);
};
