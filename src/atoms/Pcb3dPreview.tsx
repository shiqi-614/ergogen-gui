import {ReactNode, useEffect, useRef, useState} from "react";
import styled from "styled-components";
import {Actions, Field, AddMenu, Button, CardHead, CardShell, CardTabs, Gap, Status as StatusText, Tip, colors, fontSize} from "../ui";
import * as THREE from "three";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls";
import {STLLoader} from "three/examples/jsm/loaders/STLLoader";
import {BoardData, Model3d, PlacedFootprint, readBoard} from "../utils/pcb3d/board";
import {BOARD_EDGE, boardSection, buildBoard, loadManifold, SOLDER_MASK, toGeometry} from "../utils/pcb3d/boardMesh";
import {boardPieces, Fold, Folding, foldKey, footprintFrame, nearestFold} from "../utils/pcb3d/fold";
import {CaseSolid, findFoldedCollisions, KeyGroup, levelSlabs} from "../utils/pcb3d/foldedCollisions";
import {Body, Collision, findCollisions, findLayerCollisions, Slab, stlSolid, TOLERANCE} from "../utils/pcb3d/collisions";
import {MeshPart} from "../utils/pcb3d/meshCache";
import {loadModel, loadSources} from "../utils/pcb3d/models";
import {modelMatrix} from "../utils/pcb3d/placement";
import {exportGlb, InstanceNames} from "../utils/pcb3d/exportGlb";
import {mm, StackEdit} from "../utils/assemblyEdit";
import {saveFile} from "../utils/saveFile";
import {Messages, Msg, useT} from "../i18n";

// a case part stacked with the board, as config.assemblies says (z: its bottom's height)
export type StackedPart = { name: string, z: number, height: number, stl: Blob };
// one of the assembly's other parts, a 3D model (a module board exported from KiCad, say): where its origin is
export type StackedModel = { name: string, model: string, x: number, y: number, r: number, z: number };
// the board in the stack, and how the config places it: level with a part's top, on a part, or at a height, shifted;
// or folded (a curved layout's: each footprint with its key, the board a piece per key, see fold.ts)
export type StackedPcb = { z: number, thickness: number, shift: number, top: string | null, on: string | null, fold?: Folding | null };
export type Stack = { name: string, pcb: StackedPcb, parts: StackedPart[], models: StackedModel[] };

// an assembly of a run's results as stacked in 3D, its case parts those that were made; null if the results have no
// such assembly (on that board, if one is named)
export const stackOf = (results: any, assembly: string, board?: string): Stack | null => {
    const found = results?.assemblies?.[assembly];
    if (!found || (board !== undefined && found.pcb?.name !== board)) return null;
    const parts = (found.layers || [])
        .map((l: any) => ({name: l.name, z: l.z, height: l.height, stl: results?.cases?.[l.name]?.stl}))
        .filter((p: any) => p.stl instanceof Blob);
    const models = (found.parts || []).map((p: any) => ({name: p.name, model: p.model, x: p.x, y: p.y, r: p.r || 0, z: p.z || 0}));
    const {z, thickness, shift, top, on} = found.pcb;
    const fold = typeof found.pcb.fold === 'number' ? {depth: found.pcb.fold, folds: found.pcb.folds || []} : null;
    return {name: assembly, pcb: {z, thickness, shift: shift || 0, top: top || null, on: on || null, fold}, parts, models};
};

type Props = {
    pcb: string,
    // the board's name in the config, e.g. ergo_cai_right
    board: string,
    // the case parts around the board, if an assembly in the config holds it
    stack?: Stack | null,
    // writes moved parts back into the config
    onSave?: (edit: StackEdit) => void,
    // the assembly's other parts, edited in a tab beside its case's heights
    partsTab?: ReactNode,
    // the cases a stack can take, and putting one on its top, moving one up or down, taking one out of it, and
    // which case the board is placed by (its pcb.top or pcb.on)
    stackCases?: {
        available: string[], add: (name: string) => void, remove: (name: string) => void,
        move: (name: string, delta: number) => void, placeBy: (name: string) => void,
    },
};

// where the panel has the board and each case part (their bottoms' heights), and the other parts (their origins')
type Positions = { pcb: number, parts: Record<string, number>, models: number[] };

const positionsOf = (stack?: Stack | null): Positions => ({
    pcb: stack?.pcb.z ?? 0,
    parts: Object.fromEntries((stack?.parts || []).map(p => [p.name, p.z])),
    models: (stack?.models || []).map(m => m.z),
});

const differs = (a: number, b: number) => Math.abs(a - b) > 1e-6;

const moved = (stack: Stack, at: Positions) => differs(at.pcb, stack.pcb.z)
    || stack.parts.some(p => differs(at.parts[p.name], p.z)) || stack.models.some((m, i) => differs(at.models[i], m.z));

// the other parts' switches, apart from the case parts'
const modelKey = (i: number) => `model ${i}`;

// The config's terms for where things are: each part's gap to the one below it, and the board's shift from where
// its placement (level with a part's top, on a part, or at a height) puts it, taken at the parts' new heights.
const editOf = (stack: Stack, at: Positions): StackEdit => {
    const parts = stack.parts.map((p, i) => {
        const below = stack.parts[i - 1];
        return {name: p.name, gap: at.parts[p.name] - (below ? at.parts[below.name] + below.height : 0)};
    });
    const part = (name: string) => stack.parts.find(p => p.name === name);
    const {top, on, thickness} = stack.pcb;
    const ref = part(top || on || '');
    const base = ref ? at.parts[ref.name] + ref.height - (top ? thickness : 0) : stack.pcb.z - stack.pcb.shift;
    const models = stack.models.map((m, i) => ({index: i, z: at.models[i]})).filter((m, i) => differs(m.z, stack.models[i].z));
    return {parts, pcbShift: at.pcb - base, models};
};

// same sizing as the other previews
const Container = styled.div`
  position: relative;
  width: 100%;
  height: calc(100vh - 6rem);
  min-height: 20rem;
  overflow: hidden;

  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
`;

const Message = styled.div`
  position: absolute;
  top: 3rem;
  width: 100%;
  text-align: center;
`;

const Status = styled.div`
  position: absolute;
  left: 0.75rem;
  bottom: 0.75rem;
  max-width: calc(100% - 1.5rem);
  padding: 0.35rem 0.6rem;
  border-radius: 0.25rem;
  background: rgba(0, 0, 0, 0.6);
  color: ${colors.text};
  font-size: ${fontSize.small};

  summary {
    cursor: pointer;
  }

  ul {
    max-height: 30vh;
    margin: 0.3rem 0 0;
    padding-left: 1.2rem;
    overflow: auto;
  }
`;

// the case parts and the collision check, in the top left corner
const Card = styled(CardShell)`
  top: 0.5rem;
  left: 0.5rem;
  width: min(22rem, calc(100% - 1rem));
  max-height: calc(100% - 4rem);

  label {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    cursor: pointer;
  }

  ul {
    margin: 0.3rem 0 0;
    padding-left: 1.1rem;
  }

  summary {
    cursor: pointer;
  }
`;

// a part's row: its switch, the height of its bottom, where its top is then, and (a case) its ↑ ↓ ×
const Row = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 4.2rem 3.6rem 3.6rem;

  label, > span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 0.2rem;

  .top {
    color: ${colors.muted};
    font-size: ${fontSize.small};
  }

  .tools {
    display: flex;
    justify-content: flex-end;
  }
`;

// a group's name: the board, and the other parts after it
const GroupHead = styled.div`
  margin: 0.5rem 0 0.25rem;
  padding-top: 0.4rem;
  border-top: 1px solid ${colors.rule};
  color: ${colors.muted};
  font-size: ${fontSize.small};
`;

// The view lights linear colours and draws in sRGB. The colours here are sRGB, as KiCad gives them, and go in
// converted; the models' come linear already (meshCache.ts). Lit as if they were linear, sRGB colours show much
// darker than in KiCad.
const colour = (r: number, g: number, b: number) => new THREE.Color(r, g, b).convertSRGBToLinear();
// models without a colour of their own are grey, as in KiCad
const DEFAULT_COLOUR = colour(0.7, 0.7, 0.7);
const COPPER = new THREE.MeshStandardMaterial({color: colour(0.79, 0.64, 0.23), metalness: 0.7, roughness: 0.35});
// the case parts, see-through so the board shows, one tint each from the bottom up
const CASE_TINTS = [[0.62, 0.71, 0.85], [0.85, 0.77, 0.55], [0.62, 0.82, 0.6], [0.85, 0.63, 0.75], [0.6, 0.82, 0.82]];
// footprints whose models run into the case
const HIT = new THREE.Color(1, 0.12, 0.08);
const UNHIT = new THREE.Color(1, 1, 1);

type Placement = { fp: PlacedFootprint, model: Model3d };
// a model, or every model (path null), not shown, and why
type Missing = { path: string | null, why: Msg };

// what buildScene builds, for the view (its download, the case part switches and the collision check) and for a
// download without the view
type Scene = {
    root: THREE.Group,
    // the board, its copper and its models, at the board's height in the stack
    onBoard: THREE.Group,
    board: BoardData,
    // a folded board's: how, and its pieces (each a single-key board where its key is)
    folding: Folding | null,
    pieces: { mesh: THREE.Mesh, fold: Fold | null }[],
    // the footprints' models, and the other parts'
    models: THREE.InstancedMesh[],
    parts: Record<string, { mesh: THREE.Mesh, stl: ArrayBuffer, height: number }>,
    // the other parts, by their place in the stack's list, once loaded
    stacked: THREE.Group[],
};
type Built = Scene & { render: () => void };

// footprints that run into one case part with the same models by the same amount (the switches, say), their
// model parts' overlaps summed
type Found = { references: string[], layer: string, area: number, models: string[] };
type CheckState =
    { state: 'idle' } | { state: 'running', done: number, total: number }
    | { state: 'done', found: Found[] } | { state: 'failed', why: string };

// the instances in `hit` ("<index in models>:<instance>") in red, the others in their own colours
const mark = (v: Built, hit: Set<string>) => {
    v.models.forEach((mesh, k) => {
        if (!hit.size && !mesh.instanceColor) return;
        for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, hit.has(`${k}:${i}`) ? HIT : UNHIT);
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        // the shader only takes instance colours once it is built again with them
        (mesh.material as THREE.Material).needsUpdate = true;
    });
    v.render();
};

const summarize = (collisions: Collision[]): Found[] => {
    const byPair: Record<string, { reference: string, layer: string, area: number, models: string[] }> = {};
    collisions.forEach(c => {
        const key = `${c.reference}|${c.layer}`;
        const f = byPair[key] = byPair[key] || {reference: c.reference, layer: c.layer, area: 0, models: []};
        f.area += c.area;
        if (c.model && !f.models.includes(c.model)) f.models.push(c.model);
    });
    const groups: Record<string, Found> = {};
    Object.values(byPair).forEach(f => {
        const key = `${f.layer}|${f.models.sort().join(',')}|${f.area.toFixed(2)}`;
        const g = groups[key] = groups[key] || {references: [], layer: f.layer, area: f.area, models: f.models};
        g.references.push(f.reference);
    });
    return Object.values(groups).sort((a, b) => b.area * b.references.length - a.area * a.references.length);
};

const count = (found: Found[]) => found.reduce((n, f) => n + f.references.length, 0);

// SW1, SW2, SW3 and 29 more
const listed = (references: string[], t: Messages) => {
    const sorted = references.slice().sort((a, b) => a.localeCompare(b, undefined, {numeric: true}));
    return sorted.length <= 4 ? sorted.join(', ') : t.view3d.listed(sorted.slice(0, 3).join(', '), sorted.length - 3);
};

const messageOf = (e: unknown) => e instanceof Error ? e.message : String(e);

// at most this many models download and convert at once
const PARALLEL = 4;

// The assembly on show in 3D, for its row in the project list, which downloads it: save once the board and its models
// are in, why not until then (in the row's language).
export type AssemblyGlb = { assembly: string, save?: () => void, why?: Msg };
let assemblyGlb: AssemblyGlb | null = null;
const glbWatchers = new Set<(glb: AssemblyGlb | null) => void>();
const showGlb = (glb: AssemblyGlb | null) => {
    assemblyGlb = glb;
    glbWatchers.forEach(watch => watch(glb));
};
export const useAssemblyGlb = (): AssemblyGlb | null => {
    const [glb, setGlb] = useState(assemblyGlb);
    useEffect(() => {
        glbWatchers.add(setGlb);
        setGlb(assemblyGlb);
        return () => {
            glbWatchers.delete(setGlb);
        };
    }, []);
    return glb;
};

// what a scene being built tells as it goes: something new to draw, the board built or why not, how many of its models
// are in, one that is not, and how high an other part reaches over its origin
type SceneEvents = {
    changed?: () => void,
    built?: () => void,
    failed?: (why: Msg) => void,
    progress?: (done: number, total: number) => void,
    missing?: (m: Missing) => void,
    top?: (i: number, top: number) => void,
};

// A board in 3D in root, for the view or for a download: its body, holes and pads, every footprint's models, and in an
// assembly its case parts and other parts, each where at() has it and shown unless hidden() says so when it comes in.
// ready settles once all of them are in or known to be missing; dispose frees them.
const buildScene = (board: BoardData, stack: Stack | null | undefined, at: () => Positions,
                    hidden: () => Record<string, boolean>, on: SceneEvents) => {
    let disposed = false;
    const disposables: { dispose: () => void }[] = [];
    const root = new THREE.Group();
    const onBoard = new THREE.Group();
    onBoard.position.z = at().pcb;
    root.add(onBoard);

    const folding = stack?.pcb.fold || null;
    const pieces: Scene['pieces'] = [];
    // a folded board: a piece per key, each where its key is (the board itself is not there)
    const foldedIn = !folding ? null : Promise.all([loadManifold(), boardSection(board)]).then(([, section]) => {
        if (disposed) {
            section.delete();
            return;
        }
        const body = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.6, metalness: 0});
        disposables.push(body);
        for (const {piece, fold, frame} of boardPieces(section, folding, board.thickness)) {
            const solid = piece.extrude(board.thickness);
            const geometry = toGeometry(solid, nz => Math.abs(nz) > 0.5 ? SOLDER_MASK : BOARD_EDGE);
            solid.delete();
            piece.delete();
            const mesh = new THREE.Mesh(geometry, body);
            mesh.name = 'board';
            mesh.matrixAutoUpdate = false;
            mesh.matrix.copy(frame);
            onBoard.add(mesh);
            pieces.push({mesh, fold});
            disposables.push(geometry);
        }
        section.delete();
        on.built?.();
        on.changed?.();
    }).catch((e: unknown) => {
        const why = messageOf(e);
        if (!disposed) on.failed?.(t => t.view3d.cantBuild(t.reason(why)));
    });
    const boardIn = folding ? foldedIn : buildBoard(board).then(geometry => {
        if (disposed) return;
        const body = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.6, metalness: 0});
        disposables.push(geometry.body, body);
        const named = (mesh: THREE.Mesh, name: string) => {
            mesh.name = name;
            onBoard.add(mesh);
        };
        named(new THREE.Mesh(geometry.body, body), 'board');
        if (geometry.front) named(new THREE.Mesh(geometry.front, COPPER), 'copper, front');
        if (geometry.back) named(new THREE.Mesh(geometry.back, COPPER), 'copper, back');
        [geometry.front, geometry.back].forEach(side => side && disposables.push(side));
        on.built?.();
        on.changed?.();
    }).catch((e: unknown) => {
        const why = messageOf(e);
        if (!disposed) on.failed?.(t => t.view3d.cantBuild(t.reason(why)));
    });

    // every footprint that uses a model, by model; a model is converted once and drawn once per footprint
    const placements: Record<string, Placement[]> = {};
    board.footprints.forEach(fp => fp.models.forEach(model => {
        const key = `${model.opacity < 1 ? model.opacity : 1}|${model.path}`;
        (placements[key] = placements[key] || []).push({fp, model});
    }));

    const models: THREE.InstancedMesh[] = [];
    const parts: Scene['parts'] = {};
    const stacked: THREE.Group[] = [];

    // the case parts, each at its height in the stack
    const partsIn = (stack?.parts || []).map((part, i) => part.stl.arrayBuffer().then(stl => {
        if (disposed) return;
        const geometry = new STLLoader().parse(stl);
        const tint = CASE_TINTS[i % CASE_TINTS.length];
        const material = new THREE.MeshStandardMaterial({
            color: colour(tint[0], tint[1], tint[2]), roughness: 0.8, metalness: 0,
            transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = part.name;
        mesh.position.z = at().parts[part.name] ?? part.z;
        mesh.visible = !hidden()[part.name];
        root.add(mesh);
        parts[part.name] = {mesh, stl, height: part.height};
        disposables.push(geometry, material);
        on.changed?.();
    }).catch((e: unknown) => {
        const why = messageOf(e);
        if (!disposed) on.missing?.({path: part.name, why: t => t.view3d.cantReadStl(t.reason(why))});
    }));

    // a model's parts, drawn at each of the matrices (in parent's frame), each instance named by its reference
    const instanced = (parts: MeshPart[], matrices: THREE.Matrix4[], references: string[], opacity: number,
                       name: string, parent: THREE.Object3D, folds?: (Fold | null)[]) => {
        // parts of a model can share their vertices
        const shared = new Map<Float32Array, THREE.BufferAttribute>();
        const attribute = (array: Float32Array) => {
            if (!shared.has(array)) shared.set(array, new THREE.BufferAttribute(array, 3));
            return shared.get(array) as THREE.BufferAttribute;
        };
        for (const part of parts) {
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', attribute(part.position));
            geometry.setIndex(new THREE.BufferAttribute(part.index, 1));
            if (part.normal) geometry.setAttribute('normal', attribute(part.normal));
            else geometry.computeVertexNormals();
            const material = new THREE.MeshStandardMaterial({
                color: part.color ? new THREE.Color(part.color[0], part.color[1], part.color[2]) : DEFAULT_COLOUR,
                roughness: 0.6,
                metalness: 0.1,
                // a model's scale can mirror it, which turns its faces inside out
                side: THREE.DoubleSide,
                transparent: opacity < 1,
                opacity,
            });
            const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
            matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
            mesh.name = name;
            (mesh.userData as InstanceNames).footprints = references;
            if (folds) mesh.userData.folds = folds;
            mesh.instanceMatrix.needsUpdate = true;
            // three.js would cull the instances by the model's own bounds, at the origin
            mesh.frustumCulled = false;
            parent.add(mesh);
            models.push(mesh);
            disposables.push(geometry, material, mesh);
        }
        on.changed?.();
    };

    // one of the assembly's other parts, at its place and the panel's height
    const showStacked = (parts: MeshPart[], m: StackedModel, i: number) => {
        const group = new THREE.Group();
        group.name = m.name;
        group.position.set(m.x, m.y, at().models[i] ?? m.z);
        group.rotation.z = THREE.MathUtils.degToRad(m.r);
        group.visible = !hidden()[modelKey(i)];
        root.add(group);
        stacked[i] = group;
        instanced(parts, [new THREE.Matrix4()], [m.name], 1, m.model.split('/').pop() || m.name, group);
        let top = -Infinity;
        parts.forEach(p => {
            for (let k = 2; k < p.position.length; k += 3) top = Math.max(top, p.position[k]);
        });
        on.top?.(i, top);
    };

    // every model to load: the assembly's other parts, then the footprints' models, the most used first (the
    // switches and keycaps show up early)
    const jobs: { path: string, show: (parts: MeshPart[]) => void }[] = [
        ...(stack?.models || []).map((m, i) => ({path: m.model, show: (parts: MeshPart[]) => showStacked(parts, m, i)})),
        ...Object.values(placements).sort((a, b) => b.length - a.length).map(where => ({
            path: where[0].model.path,
            show: (parts: MeshPart[]) => instanced(parts, where.map(p => folding
                    ? footprintFrame(folding, p.fp, board.thickness).multiply(modelMatrix(p.fp, p.model, board.thickness))
                    : modelMatrix(p.fp, p.model, board.thickness)),
                where.map(p => p.fp.reference), where[0].model.opacity, where[0].model.path.split('/').pop() || 'model', onBoard,
                folding ? where.map(p => nearestFold(folding, p.fp.at[0], -p.fp.at[1])) : undefined),
        })),
    ];
    const total = jobs.length;
    on.progress?.(0, total);

    const modelsIn = loadSources().then(sources => {
        let done = 0;
        const next = (): Promise<void> => {
            const job = jobs.shift();
            if (!job || disposed) return Promise.resolve();
            return loadModel(job.path, sources)
                .then(parts => {
                    if (!disposed) job.show(parts);
                })
                .catch((e: unknown) => {
                    const why = messageOf(e);
                    if (!disposed) on.missing?.({path: job.path, why: t => t.reason(why)});
                })
                .then(() => {
                    if (!disposed) on.progress?.(++done, total);
                    return next();
                });
        };
        return Promise.all(Array.from({length: PARALLEL}, next));
    }).catch((e: unknown) => {
        if (disposed) return;
        const why = messageOf(e);
        on.missing?.({path: null, why: t => t.view3d.cantReadAddresses(t.reason(why))});
        on.progress?.(total, total);
    });

    return {
        root, onBoard, board, folding, pieces, models, parts, stacked,
        ready: Promise.all([boardIn, ...partsIn, modelsIn]).then(() => undefined),
        dispose: () => {
            disposed = true;
            disposables.forEach(d => d.dispose());
        },
    };
};

// An assembly's .glb without its view, from a run's results: its board, every model and every case part, as its view
// first shows them; progress tells how many of the models are in, t says why it can't be made
export const exportAssembly = async (results: any, assembly: string, progress: (done: number, total: number) => void, t: Messages) => {
    const stack = stackOf(results, assembly);
    const pcb = results?.pcbs?.[results?.assemblies?.[assembly]?.pcb?.name]?.preview?.kicad_pcb;
    if (!stack || !pcb) throw new Error(t.view3d.noBoard(assembly));
    const failures: Msg[] = [];
    const built = buildScene(readBoard(pcb), stack, () => positionsOf(stack), () => ({}), {progress, failed: why => failures.push(why)});
    try {
        await built.ready;
        if (failures.length) throw new Error(failures[0](t));
        return await exportGlb(built.root, assembly);
    } finally {
        built.dispose();
    }
};

// A board in 3D: its body, holes and pads, and every footprint's 3D models (from the addresses in ErgoCaiLib's
// 3dmodels/sources.yaml); in an assembly, also its case parts and other parts. Left drag orbits, right drag pans,
// the wheel zooms.
const Pcb3dPreview = ({pcb, board, stack, onSave, partsTab, stackCases}: Props): JSX.Element => {
    const t = useT();
    const container = useRef<HTMLDivElement>(null);
    const view = useRef<Built | null>(null);
    // case parts switched off, by name; a ref too, for parts that load after a switch
    const [hidden, setHidden] = useState<Record<string, boolean>>({});
    // the heights card, folded down to its title, and the tab it shows
    const [panelFolded, setPanelFolded] = useState(false);
    const [cardTab, setCardTab] = useState<'case' | 'parts'>('case');
    const hiddenNow = useRef(hidden);
    hiddenNow.current = hidden;
    const [check, setCheck] = useState<CheckState>({state: 'idle'});
    // where the panel has moved things to; a ref too, for parts that load after a move
    const [positions, setPositions] = useState<Positions>(positionsOf(stack));
    const positionsNow = useRef(positions);
    positionsNow.current = positions;
    // bumped to put the height fields back to the positions
    const [fields, setFields] = useState(0);
    // the other parts' tops, above their origins, once loaded
    const [tops, setTops] = useState<Record<number, number>>({});
    const [built, setBuilt] = useState(false);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState<Msg | null>(null);
    const [progress, setProgress] = useState<{ done: number, total: number }>({done: 0, total: 0});
    const [missing, setMissing] = useState<Missing[]>([]);

    useEffect(() => {
        const host = container.current;
        if (!host) return;
        setError(null);
        setMissing([]);
        setProgress({done: 0, total: 0});
        setBuilt(false);
        setCheck({state: 'idle'});
        setTops({});
        positionsNow.current = positionsOf(stack);
        setPositions(positionsNow.current);
        setFields(n => n + 1);

        const renderer = new THREE.WebGLRenderer({antialias: true});
        renderer.setPixelRatio(window.devicePixelRatio);
        renderer.outputEncoding = THREE.sRGBEncoding;
        host.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        // the clear colour goes out as it is, unconverted
        scene.background = new THREE.Color(0x2b2b2b);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x606060, 1.1));
        const light = new THREE.DirectionalLight(0xffffff, 0.8);
        scene.add(light);
        // the board's scene, built below once the board is read; the view draws it
        let built: ReturnType<typeof buildScene> | null = null;

        const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 10000);
        camera.up.set(0, 0, 1);
        const controls = new OrbitControls(camera, renderer.domElement);

        const render = () => {
            light.position.copy(camera.position);
            renderer.render(scene, camera);
        };
        const resize = () => {
            const {clientWidth: width, clientHeight: height} = host;
            if (!width || !height) return;
            renderer.setSize(width, height, false);
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            render();
        };
        controls.addEventListener('change', render);
        const observer = new ResizeObserver(resize);
        observer.observe(host);

        const cleanup = () => {
            view.current = null;
            observer.disconnect();
            controls.dispose();
            built?.dispose();
            renderer.dispose();
            // browsers allow only a few live WebGL contexts, and every preview switch mounts a new one
            renderer.forceContextLoss();
            host.removeChild(renderer.domElement);
        };

        let board: ReturnType<typeof readBoard>;
        try {
            board = readBoard(pcb);
        } catch (e) {
            const why = messageOf(e);
            setError(() => (t: Messages) => t.view3d.cantRead(t.reason(why)));
            return cleanup;
        }
        built = buildScene(board, stack, () => positionsNow.current, () => hiddenNow.current, {
            changed: render,
            built: () => setBuilt(true),
            failed: why => setError(() => why),
            progress: (done, total) => setProgress({done, total}),
            missing: m => setMissing(ms => ms.concat(m)),
            top: (i, top) => setTops(t => ({...t, [i]: top})),
        });
        const {root} = built;
        scene.add(root);
        view.current = {...built, render};

        // the board in the middle, seen from the front and above
        const xs: number[] = [], ys: number[] = [];
        // a folded board: where its footprints are folded to
        const folds = stack?.pcb.fold?.folds || [];
        folds.forEach(f => {
            const at = new THREE.Vector3(f.x, f.y, 0).applyMatrix4(new THREE.Matrix4().fromArray(f.fold));
            xs.push(at.x);
            ys.push(at.y);
        });
        if (!folds.length) board.outline.forEach(loop => loop.forEach(([x, y]) => {
            xs.push(x);
            ys.push(-y);
        }));
        if (!xs.length) board.footprints.forEach(fp => {
            xs.push(fp.at[0]);
            ys.push(-fp.at[1]);
        });
        if (!xs.length) {
            xs.push(0);
            ys.push(0);
        }
        const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const boardZ = stack?.pcb.z ?? 0;
        const [minZ, maxZ] = [Math.min(boardZ, ...(stack?.parts || []).map(p => p.z)),
            Math.max(boardZ + board.thickness, ...(stack?.parts || []).map(p => p.z + p.height), ...(stack?.models || []).map(m => m.z))];
        root.position.set(-(minX + maxX) / 2, -(minY + maxY) / 2, -(minZ + maxZ) / 2);
        const radius = Math.max(10, Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) / 2);
        const distance = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.1;
        camera.position.set(0, -distance * 0.6, distance * 0.8);
        camera.near = distance / 100;
        camera.far = distance * 10;
        controls.target.set(0, 0, 0);
        controls.update();
        resize();

        return cleanup;
    }, [pcb, stack]);

    // the board or a case part moved in the panel; what was checked no longer holds
    useEffect(() => {
        const v = view.current;
        if (!v) return;
        v.onBoard.position.z = positions.pcb;
        Object.keys(v.parts).forEach(name => {
            if (positions.parts[name] !== undefined) v.parts[name].mesh.position.z = positions.parts[name];
        });
        v.stacked.forEach((group, i) => {
            if (positions.models[i] !== undefined) group.position.z = positions.models[i];
        });
        mark(v, new Set());
        setCheck(c => c.state === 'done' ? {state: 'idle'} : c);
        v.render();
    }, [positions]);

    const moveTo = (name: string | null, raw: string) => {
        const z = parseFloat(raw);
        if (isNaN(z)) return;
        setPositions(p => name === null ? {...p, pcb: z} : {...p, parts: {...p.parts, [name]: z}});
    };
    const moveModel = (i: number, raw: string) => {
        const z = parseFloat(raw);
        if (isNaN(z)) return;
        setPositions(p => ({...p, models: p.models.map((at, k) => k === i ? z : at)}));
    };
    const reset = () => {
        setPositions(positionsOf(stack));
        setFields(n => n + 1);
    };

    // a case part switched on or off; what was checked no longer holds
    useEffect(() => {
        const v = view.current;
        if (!v) return;
        Object.keys(v.parts).forEach(name => {
            v.parts[name].mesh.visible = !hidden[name];
        });
        v.stacked.forEach((group, i) => {
            group.visible = !hidden[modelKey(i)];
        });
        mark(v, new Set());
        setCheck(c => c.state === 'done' ? {state: 'idle'} : c);
        v.render();
    }, [hidden]);

    const loading = progress.done < progress.total;

    // the board, its models and the case parts shown, each where the view stacks it, as a file for Blender and other 3D
    // tools: from the assembly's row in the project list
    useEffect(() => {
        if (!stack) return;
        const save = () => {
            if (!view.current) return;
            setExporting(true);
            exportGlb(view.current.root, stack.name)
                .then(glb => saveFile(`${stack.name}.glb`, glb, 'model/gltf-binary'))
                .catch((e: unknown) => {
                    const why = messageOf(e);
                    setError(() => (t: Messages) => t.view3d.cantExport(t.reason(why)));
                })
                .finally(() => setExporting(false));
        };
        showGlb({assembly: stack.name, ...(exporting ? {why: t => t.project.glbExporting} : !built || loading ? {why: t => t.project.glbLoading} : {save})});
        return () => showGlb(null);
    }, [stack, built, loading, exporting]);

    // A folded board's check (foldedCollisions.ts): each key's models and board piece in that key's own frame, the case
    // parts against each other exactly
    const checkFolded = async (v: Built) => {
        const made: any[] = [];
        try {
            const wasm = await loadManifold();
            const cases: CaseSolid[] = [];
            Object.keys(v.parts).filter(name => !hidden[name]).forEach(name => {
                const {stl, mesh} = v.parts[name];
                const solid = stlSolid(wasm, stl, mesh.position.z);
                made.push(solid);
                cases.push({name, solid});
            });
            const groups: Record<string, KeyGroup> = {};
            const group = (fold: Fold | null) => groups[foldKey(fold)] = groups[foldKey(fold)] || {fold, bodies: [], indices: []};
            // every body, with where in the view it is (a model instance) or nothing (a board piece)
            const where: ({ mesh: THREE.InstancedMesh, index: number } | null)[] = [];
            const section = await boardSection(v.board);
            made.push(section);
            const pieces = section.decompose();
            pieces.forEach((piece: any) => made.push(piece));
            const z0 = v.folding!.depth - v.board.thickness;
            pieces.forEach((piece: any) => {
                const {min, max} = piece.bounds();
                const g = group(nearestFold(v.folding!, (min[0] + max[0]) / 2, (min[1] + max[1]) / 2));
                g.bodies.push({reference: 'board', model: '', section: piece, bottom: z0, top: z0 + v.board.thickness});
                g.indices.push(where.length);
                where.push(null);
            });
            v.root.updateMatrixWorld(true);
            const fromWorld = v.root.matrixWorld.clone().invert();
            v.models.forEach(mesh => {
                let shown = true;
                mesh.traverseAncestors(a => {
                    shown = shown && a.visible;
                });
                if (!shown) return;
                const frame = fromWorld.clone().multiply(mesh.matrixWorld);
                const names = (mesh.userData as InstanceNames).footprints;
                const folds: (Fold | null)[] = mesh.userData.folds || [];
                const positions = (mesh.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
                const index = (mesh.geometry.getIndex() as THREE.BufferAttribute).array as Uint32Array;
                for (let i = 0; i < mesh.count; i++) {
                    const m = new THREE.Matrix4();
                    mesh.getMatrixAt(i, m);
                    const g = group(folds[i] || null);
                    g.bodies.push({reference: names[i], model: mesh.name, positions, index, matrix: frame.clone().multiply(m)});
                    g.indices.push(where.length);
                    where.push({mesh, index: i});
                }
            });
            const collisions = await findFoldedCollisions(wasm, Object.values(groups), cases,
                (done, total) => setCheck({state: 'running', done, total}));
            const hit = new Set<string>();
            collisions.forEach(c => {
                const w = c.body >= 0 ? where[c.body] : null;
                if (w) hit.add(`${v.models.indexOf(w.mesh)}:${w.index}`);
            });
            mark(v, hit);
            setCheck({state: 'done', found: summarize(collisions)});
        } catch (e) {
            setCheck({state: 'failed', why: e instanceof Error ? e.message : String(e)});
        } finally {
            made.forEach(m => m.delete());
        }
    };

    const checkCollisions = async () => {
        const v = view.current;
        if (!v) return;
        setCheck({state: 'running', done: 0, total: 0});
        const made: any[] = [];
        if (v.folding) return checkFolded(v);
        try {
            const wasm = await loadManifold();
            const slabs: Slab[] = [];
            Object.keys(v.parts).filter(name => !hidden[name]).forEach(name => {
                const {stl, mesh, height} = v.parts[name];
                const solid = stlSolid(wasm, stl, mesh.position.z);
                levelSlabs(name, solid, mesh.position.z, mesh.position.z + height).forEach(slab => {
                    made.push(slab.material);
                    slabs.push(slab);
                });
                solid.delete();
            });
            const section = await boardSection(v.board);
            made.push(section);
            const z = v.onBoard.position.z;
            // the board, then every model part of every footprint and other part shown, with where in the view each is
            const bodies: Body[] = [{reference: 'board', model: '', section, bottom: z, top: z + v.board.thickness}];
            const where: ({ mesh: THREE.InstancedMesh, index: number } | null)[] = [null];
            v.root.updateMatrixWorld(true);
            const fromWorld = v.root.matrixWorld.clone().invert();
            v.models.forEach(mesh => {
                let shown = true;
                mesh.traverseAncestors(a => {
                    shown = shown && a.visible;
                });
                if (!shown) return;
                // the mesh's frame in the view's: on the board, or where its part is
                const frame = fromWorld.clone().multiply(mesh.matrixWorld);
                const names = (mesh.userData as InstanceNames).footprints;
                const positions = (mesh.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
                const index = (mesh.geometry.getIndex() as THREE.BufferAttribute).array as Uint32Array;
                for (let i = 0; i < mesh.count; i++) {
                    const m = new THREE.Matrix4();
                    mesh.getMatrixAt(i, m);
                    bodies.push({reference: names[i], model: mesh.name, positions, index, matrix: frame.clone().multiply(m)});
                    where.push({mesh, index: i});
                }
            });
            const collisions = await findCollisions(wasm, bodies, slabs, (done, total) => setCheck({state: 'running', done, total}));
            const hit = new Set<string>();
            collisions.forEach(c => {
                const w = where[c.body];
                if (w) hit.add(`${v.models.indexOf(w.mesh)}:${w.index}`);
            });
            mark(v, hit);
            setCheck({state: 'done', found: summarize([...collisions, ...findLayerCollisions(slabs)])});
        } catch (e) {
            setCheck({state: 'failed', why: e instanceof Error ? e.message : String(e)});
        } finally {
            made.forEach(m => m.delete());
        }
    };
    return (
        <Container ref={container}>
            {stack && (
                <Card>
                    <CardHead title={t.view3d.caseTitle(stack.name)} subtitle={t.view3d.caseSubtitle}
                              folded={panelFolded} onFold={setPanelFolded} foldAt="left"/>
                    {!panelFolded && partsTab && <CardTabs value={cardTab} onChange={v => setCardTab(v as 'case' | 'parts')}
                                                           tabs={[{value: 'case', label: t.view3d.tabs.case}, {value: 'parts', label: t.view3d.tabs.parts}]}/>}
                    {!panelFolded && partsTab && cardTab === 'parts' && <div className="body">{partsTab}</div>}
                    {!panelFolded && (!partsTab || cardTab === 'case') && <div className="body">
                    {stack.parts.map(p => {
                        const z = positions.parts[p.name] ?? p.z;
                        return (
                            <Row key={p.name}>
                                <label>
                                    <input type="checkbox" checked={!hidden[p.name]}
                                           onChange={() => setHidden(h => ({...h, [p.name]: !h[p.name]}))}/>
                                    {p.name}
                                </label>
                                <input key={`${p.name}|${fields}`} type="number" step="0.1" defaultValue={mm(z)}
                                       title={t.view3d.bottom(p.name)} onChange={e => moveTo(p.name, e.target.value)}/>
                                <span className="top">– {mm(z + p.height)}</span>
                                {stackCases && (() => {
                                    const holds = stack.pcb.top === p.name || stack.pcb.on === p.name;
                                    const at = stack.parts.indexOf(p);
                                    return <span className="tools">
                                        <Button $variant="ghost" disabled={at === stack.parts.length - 1} onClick={() => stackCases.move(p.name, 1)}
                                                title={t.view3d.up(p.name)}>↑</Button>
                                        <Button $variant="ghost" disabled={at === 0} onClick={() => stackCases.move(p.name, -1)}
                                                title={t.view3d.down(p.name)}>↓</Button>
                                        <Button $variant="ghost" disabled={holds} onClick={() => stackCases.remove(p.name)}
                                                title={holds ? t.view3d.holds(p.name, stack.pcb.top === p.name ? 'top' : 'on')
                                                    : t.view3d.takeOut(p.name)}>×</Button>
                                    </span>;
                                })()}
                            </Row>
                        );
                    })}
                    {stackCases && (
                        <Actions>
                            <AddMenu label={t.view3d.addCase} title={t.view3d.addCaseTitle} options={stackCases.available} onPick={stackCases.add}/>
                        </Actions>
                    )}
                    <GroupHead>{t.view3d.board}</GroupHead>
                    <Row>
                        <span>{board}</span>
                        <input key={`pcb|${fields}`} type="number" step="0.1" defaultValue={mm(positions.pcb)}
                               title={t.view3d.boardBottom} onChange={e => moveTo(null, e.target.value)}/>
                        <span className="top">– {mm(positions.pcb + stack.pcb.thickness)}</span>
                    </Row>
                    {stackCases && (stack.pcb.top || stack.pcb.on) && (
                        <Field label={stack.pcb.top ? t.view3d.topWith : t.view3d.liesOn}>
                            <select value={(stack.pcb.top || stack.pcb.on) as string} onChange={e => stackCases.placeBy(e.target.value)}
                                    title={stack.pcb.top ? t.view3d.topWithTitle : t.view3d.liesOnTitle}>
                                {stack.parts.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
                            </select>
                        </Field>
                    )}
                    {stack.models.length > 0 && <GroupHead>{t.view3d.others}</GroupHead>}
                    {stack.models.map((m, i) => {
                        const z = positions.models[i] ?? m.z;
                        return (
                            <Row key={`model|${i}`}>
                                <label>
                                    <input type="checkbox" checked={!hidden[modelKey(i)]}
                                           onChange={() => setHidden(h => ({...h, [modelKey(i)]: !h[modelKey(i)]}))}/>
                                    {m.name}
                                </label>
                                <input key={`model|${i}|${fields}`} type="number" step="0.1" defaultValue={mm(z)}
                                       title={t.view3d.origin(m.name)}
                                       onChange={e => moveModel(i, e.target.value)}/>
                                <span className="top">{tops[i] !== undefined && `– ${mm(z + tops[i])}`}</span>
                            </Row>
                        );
                    })}
                    <Actions>
                        <Button onClick={checkCollisions} disabled={!built || loading || check.state === 'running'}
                                title={t.view3d.checkTitle(TOLERANCE)}>
                            {check.state === 'running' ? t.view3d.checking(check.done, check.total) : t.view3d.check}
                        </Button>
                        <Gap/>
                        {moved(stack, positions) && <>
                            <Button onClick={reset}>{t.view3d.reset}</Button>
                            <Button $variant="go" onClick={() => onSave?.(editOf(stack, positions))} disabled={!onSave}
                                    title={t.view3d.saveTitle}>
                                {t.view3d.save}
                            </Button>
                        </>}
                    </Actions>
                    {check.state === 'done' && (check.found.length === 0
                        ? <Tip>{t.view3d.clear}</Tip>
                        : <details open>
                            <summary>{t.view3d.runInto(count(check.found))}</summary>
                            <ul>{check.found.map(f => (
                                <li key={`${f.layer}|${f.references.join(',')}`} title={f.references.join(', ') + (f.models.length ? `\n${f.models.join(', ')}` : '')}>
                                    {listed(f.references, t)} – {f.layer}: {f.area < 1 ? f.area.toFixed(2) : f.area.toFixed(1)} mm²
                                    {f.references.length > 1 ? t.view3d.each : ''}
                                </li>
                            ))}</ul>
                        </details>)}
                    {check.state === 'failed' && <StatusText>{t.view3d.cantCheck(t.reason(check.why))}</StatusText>}
                    </div>}
                </Card>
            )}
            {error && <Message>{error(t)}</Message>}
            {(loading || missing.length > 0) && (
                <Status role="status">
                    {loading && <div>{t.view3d.loading(progress.done, progress.total)}</div>}
                    {missing.length > 0 && (
                        <details>
                            <summary>{t.view3d.notShown(missing.length)}</summary>
                            <ul>{missing.map(m => <li key={m.path ?? ''}><code>{m.path ?? t.view3d.everyModel}</code>: {m.why(t)}</li>)}</ul>
                        </details>
                    )}
                </Status>
            )}
        </Container>
    );
};

export default Pcb3dPreview;
