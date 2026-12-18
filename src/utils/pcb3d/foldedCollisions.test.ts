import {beforeAll, expect, it} from "vitest";
import {Matrix4} from "three";
import {Body, caseSlabs, findLayerCollisions, TOLERANCE} from "./collisions";
import {Fold} from "./fold";
import {findFoldedCollisions, levelSlabs, levelsOf} from "./foldedCollisions";

let m: any;
beforeAll(async () => {
    const wasm = (await import('manifold-3d')).default;
    m = await wasm();
    m.setup();
});

const box = (size: [number, number, number], z0: number, at: [number, number] = [0, 0]) =>
    m.Manifold.cube(size, true).translate([at[0], at[1], z0 + size[2] / 2]);

// a key at (10, 20) in the flat layout, turned 25 degrees about the x axis through it and lifted 30
const KEY: [number, number] = [10, 20];
const turn = new Matrix4().makeTranslation(KEY[0], KEY[1], 30).multiply(new Matrix4().makeRotationX(25 * Math.PI / 180))
    .multiply(new Matrix4().makeTranslation(-KEY[0], -KEY[1], 0));
const fold: Fold = {x: KEY[0], y: KEY[1], fold: turn.toArray()};

// its plate in its flat frame (its top at 0, 3 thick) with a switch's 14 mm hole and, 1.5 under its top, a 15 mm
// pocket for the switch's latches, as the case would have it in 3D
const plate = () => {
    const parts = [box([19, 19, 3], -3, KEY), box([14, 14, 10], -5, KEY), box([15, 15, 1.51], -3.01, KEY)];
    const flat = parts[0].subtract(parts[1]).subtract(parts[2]);
    const folded = flat.transform(turn.toArray());
    [...parts, flat].forEach(p => p.delete());
    return folded;
};

// a model part (a box) where the view has it: on the key, folded with it
const part = (reference: string, size: [number, number, number], z0: number): Body => {
    const solid = box(size, z0);
    const mesh = solid.getMesh();
    solid.delete();
    return {
        reference, model: `${reference}.step`, positions: Float32Array.from(mesh.vertProperties), index: Uint32Array.from(mesh.triVerts),
        matrix: turn.clone().multiply(new Matrix4().makeTranslation(KEY[0], KEY[1], 0)),
    };
};

it('finds the heights of a solid\'s level faces between two, keeping close ones apart', () => {
    const steps = [box([10, 10, 1], 0), box([6, 6, 0.05], 1), box([4, 4, 0.95], 1.05)];
    const stack = m.Manifold.union(steps);
    const levels = levelsOf(stack, 0, 2);
    expect(levels.length).toBe(4);
    [0, 1, 1.05, 2].forEach((z, i) => expect(levels[i]).toBeCloseTo(z, 6));
    // the two heights it is given, and only the levels between them
    const some = levelsOf(stack, 0.5, 1.5);
    expect(some.length).toBe(4);
    [0.5, 1, 1.05, 1.5].forEach((z, i) => expect(some[i]).toBeCloseTo(z, 6));
    [...steps, stack].forEach(s => s.delete());
});

it('checks a slanted plate in its key\'s frame: a switch resting on it and its latches under it are clear', async () => {
    const shell = plate();
    const bodies = [
        // the switch's top on the plate's top, its bottom through the hole, its latches in the pocket
        part('SW1', [15.6, 15.6, 6], 0), part('SW1', [13.9, 13.9, 5], -5), part('SW1', [14.8, 4, 0.9], -2.5),
        // a board piece under the plate, in the flat frame already
        {reference: 'board', model: '', section: m.CrossSection.square([17, 17], true).translate(KEY), bottom: -6.6, top: -5},
    ];
    const found = await findFoldedCollisions(m, [{fold, bodies, indices: [3, 4, 5, 6]}], [{name: 'shell', solid: shell}]);
    expect(found).toEqual([]);
    bodies[3].section.delete();
    shell.delete();
});

it('reports what runs into it there, by the area it shares with the plate seen from its key', async () => {
    const shell = plate();
    const bodies = [
        // 1 mm into the plate's top, all round the hole
        part('SW2', [16, 16, 2], -1),
        // a board piece up in the pocket's level
        {reference: 'board', model: '', section: m.CrossSection.square([17, 17], true).translate(KEY), bottom: -2.6, top: -1},
    ];
    const found = await findFoldedCollisions(m, [{fold, bodies, indices: [7, 8]}], [{name: 'shell', solid: shell}]);
    const hole = 14 + 2 * TOLERANCE, pocket = 15 + 2 * TOLERANCE;
    expect(found.map(c => [c.body, c.reference, c.layer])).toEqual([[8, 'board', 'shell'], [7, 'SW2', 'shell']]);
    // the part's sides seen from above are strips TOLERANCE wide (collisions.ts), so a little more than its ring
    expect(found[1].area).toBeGreaterThan(16 * 16 - hole * hole - 1e-3);
    expect(found[1].area).toBeLessThan((16 + TOLERANCE) ** 2 - hole * hole + 1e-3);
    // the pocket's level and the hole's: under the pocket the ring round it, over it the ring round the hole
    expect(found[0].area).toBeCloseTo(17 * 17 - pocket * pocket + 17 * 17 - hole * hole, 3);
    bodies[1].section.delete();
    shell.delete();
});

it('reports case parts that run into each other, not ones that only touch', async () => {
    const shell = plate();
    // a floor far under it, and a lid on its plate's top
    const floor = box([30, 30, 3], -3);
    const lid = box([19, 19, 1], 0, KEY).transform(turn.toArray());
    const found = await findFoldedCollisions(m, [], [{name: 'shell', solid: shell}, {name: 'floor', solid: floor}, {name: 'lid', solid: lid}]);
    expect(found).toEqual([]);
    // one 1 mm down into it
    const sunk = box([19, 19, 2], -1, KEY).transform(turn.toArray());
    const hits = await findFoldedCollisions(m, [], [{name: 'shell', solid: shell}, {name: 'sunk', solid: sunk}]);
    expect(hits.map(c => [c.body, c.reference, c.layer])).toEqual([[-1, 'shell', 'sunk']]);
    [shell, floor, lid, sunk].forEach(s => s.delete());
});

it('splits a flat case part at its levels: a post on a bottom plate does not put the plate under the layer on it', () => {
    // a bottom plate 3 thick with a post 2.1 high on it, and the frame on the plate (3 to 8) open round the post
    const parts = [box([40, 40, 3], 0), box([5, 5, 2.1], 3), box([40, 40, 5], 3), box([20, 20, 6], 2.5)];
    const bottom = parts[0].add(parts[1]);
    const frame = parts[2].subtract(parts[3]);
    const slabsOf = (make: typeof levelSlabs, z: number) => [...make('bottom', bottom, 0, 5.1),
        ...make('frame', frame.translate([0, 0, z - 3]), z, z + 5)];
    const pairs = (slabs: ReturnType<typeof levelSlabs>) => {
        const found = findLayerCollisions(slabs).map(c => [c.reference, c.layer]);
        slabs.forEach(s => s.material.delete());
        return found;
    };
    expect(pairs(slabsOf(levelSlabs, 3))).toEqual([]);
    // the same height cut in even slabs (5.1 in six) takes the plate's section up to 3.4, into the frame
    expect(pairs(slabsOf(caseSlabs, 3))).toEqual([['bottom', 'frame']]);
    // the frame 0.1 lower runs into the plate
    expect(pairs(slabsOf(levelSlabs, 2.9))).toEqual([['bottom', 'frame']]);
    [...parts, bottom, frame].forEach(s => s.delete());
});
