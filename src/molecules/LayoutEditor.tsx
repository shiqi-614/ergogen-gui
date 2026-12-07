import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useConfigContext} from "../context/ConfigContext";
import {Messages, useT} from "../i18n";
import {
    ATTRS, Attr, Length, addOutline, appendOutline, findAnchorShift, findShift, findSite, findKeySite,
    insertPolygonPoint, isPlainNumber, splitShift, parseLength, plateLines, removePolygonPoint,
} from "../utils/layoutEdit";
import {OutlineHandle, Polygon, keyHull, nearMisses, outlineHandles} from "../utils/outlineGeometry";
import {
    Column, Frame, Point, Points, Side, Site, Transform, Units, Vec, View,
    columnFrame, columnOrder, computePoints, evaluator, fitView, netMarks, place, radians, rotate, rowOrder, sameColumn,
    sideOf, signOf,
} from "./layout/geometry";
import {
    Canvas, CenterHandle, Container, EdgeTarget, ErrorText, Key, OutlineBar, RotateHandle, StatusBar, VertexHandle,
} from "./layout/styles";
import ColumnPanel, {Tab} from "./layout/ColumnPanel";
import OutlinePanel from "./layout/OutlinePanel";
import HandPanel, {HandOverlay, HandView} from "./layout/HandPanel";
import {usePanZoom} from "../ui";
import ErrorBoundary from "../atoms/ErrorBoundary";
import NewOutline, {OutlineRequest} from "./NewOutline";
import {Drag, HandleAt, HandleDrag, stepDrag} from "./layout/drags";
import {Cursor, Drawing, placeNear as placeNearKey, pointAt as snapDrawnPoint} from "./layout/drawing";


// six decimals: enough for a snapped point to stay exactly in line, and short for round ones
const exactText = (v: number) => String(Number(v.toFixed(6)));

// what the pointer and the keys do here, shown while the pointer is on the "?" beside the outline menu (only the
// Hand's words are in the languages' files so far)
const HELP = (t: Messages): [string, string[]][] => [
    ['Keys', [
        'Drag a key: moves its column (along it: stagger, across it: spread); the columns after it stay put, hold Shift to take them along',
        "Alt + drag a key: moves its whole zone (the zone's anchor shift)",
        "On the panel's Key tab, a drag moves that key alone (its shift)",
        'Click a key: picks its column and opens its panel; drag the green dot above the column to change its splay',
        'Click the background: drops the selection',
    ]],
    ['View', [
        'Wheel: zooms about the pointer',
        'Right-drag: moves the view',
        'Double-click the background, or Fit: the whole board',
    ]],
    [t.hand.button, [t.hand.help]],
    ['Outlines (pick one in the Outline menu)', [
        'Drag a point (square) or a centre (circle); a point snaps to its neighbours',
        'Click an edge: adds a point there; click a point, then Delete or Backspace: removes it',
        '+ with "draw its points": click to add points, Enter or the first point to finish, Backspace to take one back, Esc to cancel',
    ]],
];

const LayoutEditor = (): JSX.Element | null => {
    const configContext = useConfigContext();
    const t = useT();
    const configInput = configContext?.configInput ?? '';

    const [points, setPoints] = useState<Points | null>(null);
    const [units, setUnits] = useState<Units>({});
    const [error, setError] = useState<string | null>(null);
    const [hint, setHint] = useState<string | null>(null);
    const [selected, setSelected] = useState<Column | null>(null);
    const [view, setView] = useState<View | null>(null);
    const [transform, setTransform] = useState<Transform | null>(null);
    // the panel at the top right, folded down to its title (it can cover points near the board's top)
    const [panelFolded, setPanelFolded] = useState(false);
    // the panel's tab: the keys it edits are the ones lit
    const [panelTab, setPanelTab] = useState<Tab>('column');
    const [outline, setOutline] = useState<string>('');
    // the Hand panel, in the place of the others, and what it draws over the keys
    const [handOpen, setHandOpen] = useState(false);
    const [handView, setHandView] = useState<HandView | null>(null);
    const [paths, setPaths] = useState<Record<string, string>>({});
    const [handleAt, setHandleAt] = useState<HandleAt | null>(null);
    const [drawing, setDrawing] = useState<Drawing | null>(null);
    const [cursor, setCursor] = useState<Cursor | null>(null);
    // the outline point clicked last, which Delete removes
    const [chosenPoint, setChosenPoint] = useState<string | null>(null);
    // Enter, Backspace and Escape while drawing; set each render so it sees the current state
    const onDrawingKey = useRef<(e: KeyboardEvent) => void>();
    useEffect(() => {
        const listener = (e: KeyboardEvent) => onDrawingKey.current?.(e);
        window.addEventListener('keydown', listener);
        return () => window.removeEventListener('keydown', listener);
    }, []);
    const showOutlines = useRef(false);
    showOutlines.current = outline !== '';

    const svgRef = useRef<SVGSVGElement>(null);
    const boardRef = useRef<SVGGElement>(null);
    const drag = useRef<Drag | null>(null);
    const lastConfig = useRef<any>(null);

    // one ergogen run at a time; while one runs, only the newest text waits for the next
    const runner = useRef<{ busy: boolean, pending: string | null }>({busy: false, pending: null});
    const run = useCallback((text: string) => {
        const state = runner.current;
        state.pending = text;
        if (state.busy) return;
        state.busy = true;
        (async () => {
            while (state.pending !== null) {
                const next = state.pending;
                state.pending = null;
                try {
                    const {points, units, config, paths, outlineError} = await computePoints(next, showOutlines.current);
                    lastConfig.current = config;
                    setPoints(points);
                    setUnits(units);
                    setPaths(paths);
                    if (!drag.current) {
                        setTransform(null);
                        setHandleAt(null);
                    }
                    setView(view => view ?? fitView(points));
                    setError(outlineError ? `outlines: ${outlineError}` : null);
                } catch (e: unknown) {
                    setError(String(e));
                }
            }
            state.busy = false;
        })();
    }, []);

    useEffect(() => {
        if (drag.current) return;
        const timer = setTimeout(() => run(configInput), 150);
        return () => clearTimeout(timer);
    }, [configInput, outline, run]);

    // the shown outline's draggable anchors, and its edges that are almost straight
    const outlineInfo = useMemo(() => {
        if (!outline || !points) return null;
        const {handles, polygons, skipped} = outlineHandles(lastConfig.current, outline, points, evaluator(units));
        return {handles, polygons, skipped, misses: polygons.flatMap(polygon => nearMisses(polygon))};
    }, [outline, points, units]);

    // the selected column's keys on each side, and where each side's column is anchored
    const columnInfo = useMemo(() => {
        if (!points || !selected) return null;
        const keys = Object.values(points).filter(p => sameColumn(p, selected));
        const rows = rowOrder(lastConfig.current, selected);
        const frames: Partial<Record<Side, Frame>> = {};
        for (const side of ['source', 'mirror'] as Side[]) {
            const frame = columnFrame(keys.filter(p => sideOf(p) === side), rows);
            if (frame) frames[side] = frame;
        }
        const order = columnOrder(lastConfig.current, selected.zone);
        const nextCol = order[order.indexOf(selected.col) + 1];
        const nextKey = nextCol && Object.values(points).find(p => sameColumn(p, {zone: selected.zone, col: nextCol}));
        const effectiveOf = (p: Point) => ({stagger: p.meta.stagger, spread: p.meta.spread, splay: p.meta.splay});
        return {
            frames,
            effective: keys[0] && effectiveOf(keys[0]),
            next: nextKey ? {col: nextCol, effective: effectiveOf(nextKey)} : undefined,
        };
    }, [points, selected]);

    // the New outline dialog, from the + beside the outline menu
    const [newOutline, setNewOutline] = useState(false);
    // the outline part pointed at in its panel ("board.0"), lit on the board
    const [litPart, setLitPart] = useState<string | null>(null);

    // right-drag moves the view, the wheel zooms it about the pointer (the view box is in board millimetres)
    usePanZoom(svgRef, {
        pan: ({dx, dy}) => setView(v => {
            const scale = svgRef.current?.getScreenCTM()?.a || 1;
            return v && {...v, x: v.x - dx / scale, y: v.y - dy / scale};
        }),
        zoom: (factor, px, py) => setView(v => {
            const ctm = svgRef.current?.getScreenCTM();
            const box = svgRef.current?.getBoundingClientRect();
            if (!v || !ctm || !box) return v;
            // the board point under the pointer stays under it
            const at = new DOMPoint(box.left + px, box.top + py).matrixTransform(ctm.inverse());
            return {x: at.x - (at.x - v.x) * factor, y: at.y - (at.y - v.y) * factor, w: v.w * factor, h: v.h * factor};
        }),
    });

    if (!configContext) return null;

    // pointer position in board millimetres (y up)
    const toBoard = (e: React.PointerEvent): Vec => {
        const matrix = boardRef.current?.getScreenCTM()?.inverse();
        const svg = svgRef.current;
        if (!matrix || !svg) return {x: 0, y: 0};
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const {x, y} = pt.matrixTransform(matrix);
        return {x, y};
    };

    const zoneKeys = (zone: string, keep: (col: number) => boolean = () => true) => {
        const order = columnOrder(lastConfig.current, zone);
        return new Set(Object.entries(points ?? {})
            .filter(([, q]) => q.meta.zone.name === zone && keep(order.indexOf(q.meta.col.name)))
            .map(([name]) => name));
    };

    const startZoneDrag = (e: React.PointerEvent, p: Point) => {
        const zone = p.meta.zone.name;
        const anchor = findAnchorShift(configInput, zone);
        if (typeof anchor === 'string') {
            setHint(`Can't move zone ${zone}: ${anchor}`);
            return;
        }
        const base = anchor.raw.map(raw => raw === undefined ? {mm: 0} : parseLength(raw, units));
        if (!base[0] || !base[1]) {
            setHint(`Can't move zone ${zone}: its shift is [${anchor.raw.join(', ')}], change it in the panel`);
            return;
        }
        const config = lastConfig.current?.points?.zones?.[zone] ?? {};
        const ref = config.anchor?.ref ?? config['anchor.ref'];
        const orient = config.anchor?.orient ?? config['anchor.orient'];
        const frame = (typeof ref === 'string' ? points?.[ref]?.r ?? 0 : 0) + (typeof orient === 'number' ? orient : 0);
        const mirrorRef = lastConfig.current?.points?.mirror?.ref;
        drag.current = {
            kind: 'zone',
            zone,
            sourceText: configInput,
            start: toBoard(e),
            mirrored: !!p.meta.mirrored,
            frame,
            base: base as [Length, Length],
            anchor,
            names: zoneKeys(zone),
            movesAxis: typeof mirrorRef === 'string' && points?.[mirrorRef]?.meta.zone.name === zone,
        };
    };

    const startColumnDrag = (e: React.PointerEvent, p: Point) => {
        const column = {zone: p.meta.zone.name, col: p.meta.col.name};
        const order = columnOrder(lastConfig.current, column.zone);
        const from = Math.max(order.indexOf(column.col), 0);
        const sitesOf = (col: string) =>
            Object.fromEntries(ATTRS.map(attr => [attr, findSite(configInput, column.zone, col, attr)])) as Record<Attr, Site>;
        const nextCol = order[from + 1];
        const nextKey = nextCol && Object.values(points ?? {}).find(q => sameColumn(q, {zone: column.zone, col: nextCol}));
        const sign = signOf(p);
        drag.current = {
            kind: 'column',
            column,
            sourceText: configInput,
            start: toBoard(e),
            // the source column's direction: a mirrored key turns the other way
            theta: radians(sign * p.r - p.meta.orient - p.meta.rotate),
            mirrored: !!p.meta.mirrored,
            firstCol: from === 0,
            own: zoneKeys(column.zone, i => i === from),
            withRest: zoneKeys(column.zone, i => i >= from),
            base: {stagger: p.meta.stagger, spread: p.meta.spread, splay: p.meta.splay},
            sites: sitesOf(column.col),
            next: nextKey ? {
                col: nextCol,
                base: {stagger: nextKey.meta.stagger, spread: nextKey.meta.spread, splay: nextKey.meta.splay},
                sites: sitesOf(nextCol),
            } : undefined,
        };
    };

    const startKeyDrag = (e: React.PointerEvent, p: Point) => {
        e.stopPropagation();
        setSelected({zone: p.meta.zone.name, col: p.meta.col.name, row: p.meta.row, mirrored: !!p.meta.mirrored});
        setHint(null);
        if (e.button !== 0) return;
        svgRef.current?.setPointerCapture(e.pointerId);
        if (e.altKey) startZoneDrag(e, p);
        else if (panelTab === 'key') startKeyMove(e, p);
        else startColumnDrag(e, p);
    };

    const startKeyMove = (e: React.PointerEvent, p: Point) => {
        const site = findKeySite(configInput, p.meta.zone.name, p.meta.col.name, p.meta.row, 'shift');
        const raw = typeof site === 'string' ? null : site.raw === undefined ? [undefined, undefined] as [undefined, undefined] : splitShift(site.raw);
        if (typeof site === 'string' || !raw) {
            setHint(`Can't move ${p.meta.name}: ${typeof site === 'string' ? site : `its shift is "${site.raw}", change it in the panel`}`);
            return;
        }
        const source = p.meta.name.replace(/^mirror_/, '');
        drag.current = {
            kind: 'key', name: source, sourceText: configInput, start: toBoard(e), sign: signOf(p),
            frame: p.r - signOf(p) * p.meta.rotate, raw, site, names: new Set([source, `mirror_${source}`]),
        };
    };

    const startRotate = (e: React.PointerEvent, side: Side) => {
        e.stopPropagation();
        if (e.button !== 0 || !selected || !columnInfo) return;
        const frame = columnInfo.frames[side];
        const site = findSite(configInput, selected.zone, selected.col, 'splay');
        if (!frame) return;
        if (typeof site === 'string' || (site.raw !== undefined && !isPlainNumber(site.raw))) {
            setHint(`Can't rotate ${selected.col}: ${typeof site === 'string' ? site : `its splay is "${site.raw}", change it in the panel`}`);
            return;
        }
        svgRef.current?.setPointerCapture(e.pointerId);
        const now = toBoard(e);
        const order = columnOrder(lastConfig.current, selected.zone);
        const from = Math.max(order.indexOf(selected.col), 0);
        drag.current = {
            kind: 'rotate',
            sourceText: configInput,
            sign: side === 'mirror' ? -1 : 1,
            pivot: frame.pivot,
            startAngle: Math.atan2(now.y - frame.pivot.y, now.x - frame.pivot.x),
            base: columnInfo.effective?.splay ?? 0,
            site,
            withRest: zoneKeys(selected.zone, i => i >= from),
            pivots: {source: columnInfo.frames.source?.pivot, mirror: columnInfo.frames.mirror?.pivot},
        };
    };

    const startHandleDrag = (e: React.PointerEvent, handle: OutlineHandle) => {
        e.stopPropagation();
        if (e.button !== 0) return;
        const shift = findShift(configInput, handle.path);
        if (typeof shift === 'string') {
            setHint(`Can't move ${handle.label}: ${shift}`);
            return;
        }
        svgRef.current?.setPointerCapture(e.pointerId);
        const polygon = outlineInfo?.polygons.find(p => p.id === handle.polygon)?.handles ?? [];
        const index = polygon.indexOf(handle);
        const neighbors = (index < 0 || polygon.length < 2 ? [] : [
            polygon[(index - 1 + polygon.length) % polygon.length],
            polygon[(index + 1) % polygon.length],
        ]).map(n => {
            const written = findShift(configInput, n.path);
            return {handle: n, raw: typeof written === 'string' ? [undefined, undefined] : written.raw} as HandleDrag['neighbors'][number];
        });
        drag.current = {kind: 'handle', handle, sourceText: configInput, start: toBoard(e), shift, neighbors};
        setChosenPoint(handle.kind === 'vertex' ? handle.key : null);
        setHint(`${handle.label}: shift [${shift.raw.map(v => v ?? '0').join(', ')}]`);
    };

    const moveDrag = (e: React.PointerEvent) => {
        const d = drag.current;
        if (!d) return;
        // an outline point snaps to its neighbours within 6 pixels
        const step = stepDrag(d, {now: toBoard(e), shiftKey: e.shiftKey, snap: 6 / (boardRef.current?.getScreenCTM()?.a || 1), units});
        if (!step) return;
        if (step.text !== undefined) d.text = step.text;
        if (step.transform !== undefined) setTransform(step.transform);
        if (step.handleAt) setHandleAt(step.handleAt);
        setHint(step.hint);
    };

    const endDrag = () => {
        const d = drag.current;
        drag.current = null;
        if (d?.text && d.text !== d.sourceText) configContext.setConfigInput(d.text);
        else {
            setTransform(null);
            setHandleAt(null);
        }
    };

    const outlineNames = Object.keys(lastConfig.current?.outlines ?? {});
    const nameProblem = (name: string) =>
        !/^[A-Za-z_][\w-]*$/.test(name) ? 'Use letters, digits, _ or -, starting with a letter'
            : outlineNames.includes(name) ? `There already is an outline called ${name}` : null;

    // a new outline: drawn point by point, or written from a template and opened
    const create = ({name, template, both}: OutlineRequest) => {
        const problem = nameProblem(name);
        if (problem) return setHint(problem);
        setSelected(null);
        setHint(null);
        if (template === 'draw') return setDrawing({name, points: []});
        try {
            let text: string;
            if (template === 'hull') {
                const corners = keyHull(points ?? {}, both);
                if (corners.length < 3) return setHint('There are no keys to wrap an outline around');
                text = addOutline(configInput, name, corners.map(c => ({ref: c.ref, shift: [exactText(c.shift[0]), exactText(c.shift[1])]})));
            } else {
                text = appendOutline(configInput, name, plateLines(template === 'plate-mx' ? 14 : 13.8, both));
            }
            configContext.setConfigInput(text);
            setOutline(name);
            setHint(`Added outline ${name}` + (template === 'hull' ? ': click an edge to add a point, select a point and press Delete to remove it' : ''));
        } catch (e: unknown) {
            setError(String(e));
        }
    };

    const placeNear = (wanted: Vec, exact: boolean) => placeNearKey(points, wanted, exact);

    // A click on an outline edge adds a point there, between the edge's two points
    const insertOnEdge = (e: React.PointerEvent, polygon: Polygon, index: number) => {
        e.stopPropagation();
        if (e.button !== 0) return;
        const from = polygon.handles[index].at;
        const to = polygon.handles[(index + 1) % polygon.handles.length].at;
        const click = toBoard(e);
        // onto the edge itself, so the new point keeps the line where it was
        const [dx, dy] = [to.x - from.x, to.y - from.y];
        const t = Math.min(1, Math.max(0, ((click.x - from.x) * dx + (click.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
        const point = placeNear({x: from.x + t * dx, y: from.y + t * dy}, false);
        const first = polygon.handles[0];
        if (!point || first.kind !== 'vertex') return;
        const list = first.path.slice(0, -1);
        try {
            configContext.setConfigInput(insertPolygonPoint(configInput, list, index + 1,
                {ref: point.ref, shift: [exactText(point.shift[0]), exactText(point.shift[1])]}));
            setChosenPoint([...list, index + 1].join('.'));
            setHint(`Added a point to ${polygon.id}; drag it into place, or press Delete to remove it`);
        } catch (err: unknown) {
            setHint(`Can't add a point here: ${err instanceof Error ? err.message : String(err)}`);
        }
    };

    const removeChosenPoint = () => {
        const handle = outlineInfo?.handles.find(h => h.key === chosenPoint);
        if (!handle || handle.kind !== 'vertex' || handle.index === undefined) return false;
        const polygon = outlineInfo?.polygons.find(p => p.id === handle.polygon);
        if (!polygon || polygon.handles.length <= 3) {
            setHint('A polygon needs at least 3 points');
            return true;
        }
        try {
            configContext.setConfigInput(removePolygonPoint(configInput, handle.path.slice(0, -1), handle.index));
            setHint(`Removed ${handle.label}`);
        } catch (err: unknown) {
            setHint(`Can't remove ${handle.label}: ${err instanceof Error ? err.message : String(err)}`);
        }
        setChosenPoint(null);
        return true;
    };

    // the whole board in view, after panning and zooming
    const fitAll = () => points && setView(fitView(points));

    // the point a click would add (drawing.ts), at the view's scale
    const pointAt = (e: React.PointerEvent, d: Drawing): Cursor | null =>
        snapDrawnPoint(points, d, toBoard(e), boardRef.current?.getScreenCTM()?.a || 1);

    const finishDrawing = (d: Drawing) => {
        if (d.points.length < 3) return setHint('An outline needs at least 3 points');
        try {
            const text = addOutline(configInput, d.name, d.points.map(p => ({ref: p.ref, shift: [exactText(p.shift[0]), exactText(p.shift[1])]})));
            configContext.setConfigInput(text);
            setOutline(d.name);
            setHint(`Added outline ${d.name}; drag its points to adjust them`);
        } catch (e: unknown) {
            setError(String(e));
        }
        setDrawing(null);
        setCursor(null);
    };

    const drawClick = (e: React.PointerEvent) => {
        e.stopPropagation();
        if (!drawing || e.button !== 0) return;
        const next = pointAt(e, drawing);
        if (!next) return;
        if (next.closes) return finishDrawing(drawing);
        setDrawing({...drawing, points: [...drawing.points, next.point]});
    };

    onDrawingKey.current = e => {
        if ((e.target as HTMLElement)?.closest?.('input, textarea, select, .monaco-editor')) return;
        if (!drawing) {
            if ((e.key === 'Delete' || e.key === 'Backspace') && chosenPoint && removeChosenPoint()) e.preventDefault();
            return;
        }
        if (e.key === 'Enter') finishDrawing(drawing);
        else if (e.key === 'Backspace') setDrawing({...drawing, points: drawing.points.slice(0, -1)});
        else if (e.key === 'Escape') {
            setDrawing(null);
            setCursor(null);
            setHint('Drawing cancelled');
        } else return;
        e.preventDefault();
    };

    // a dragged handle shows where it is going; its polygon follows it
    const handlePosition = (h: OutlineHandle): Vec => handleAt?.key === h.key ? handleAt.at : h.at;

    const commit = (text: string) => configContext.setConfigInput(text);

    // what the panel's tab edits: the picked key (on both halves, its own settings or its nets), its row, its zone, or
    // its column
    const lit = (p: Point) => !!selected && p.meta.zone.name === selected.zone && (
        panelTab === 'key' || panelTab === 'nets' ? p.meta.col.name === selected.col && p.meta.row === selected.row
            : panelTab === 'row' ? p.meta.row === selected.row
                : panelTab === 'zone' ? true
                    : p.meta.col.name === selected.col);
    // the picked key, on the half it was picked on, and on the Nets tab the keys on its row net, its column net or both
    const picked = selected && Object.entries(points ?? {}).find(([, p]) => sameColumn(p, selected) && p.meta.row === selected.row
        && !!p.meta.mirrored === !!selected.mirrored);
    const marks = panelTab === 'nets' && points && picked ? netMarks(points, picked[0], configContext.results) : {};

    // the rotate handle sits above each side's column, on the line from its pivot
    const handles = selected && columnInfo && !transform
        ? (Object.entries(columnInfo.frames) as [Side, Frame][]).map(([side, frame]) => {
            const tip = rotate({x: 0, y: frame.top + 6}, frame.theta);
            return {side, pivot: frame.pivot, handle: {x: frame.pivot.x + tip.x, y: frame.pivot.y + tip.y}};
        })
        : [];

    return (
        <Container>
            <Canvas
                ref={svgRef}
                viewBox={view ? `${view.x} ${view.y} ${view.w} ${view.h}` : '0 0 100 100'}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onPointerDown={() => { setSelected(null); setChosenPoint(null); }}
                // a double click on the background: the whole board
                onDoubleClick={e => { if (e.target === e.currentTarget) fitAll(); }}
            >
                {/* the part pointed at in the panel: its polygon, filled and drawn over the rest */}
                {/* the handles' positions are the board's, y up: flipped like the keys */}
                <g transform="scale(1 -1)">
                    {litPart && outlineInfo?.polygons.filter(p => p.id === litPart || litPart.startsWith(`${p.id}.points[`)).map(p => (
                        <polygon key={p.id} points={p.handles.map(h => { const v = handlePosition(h); return `${v.x},${v.y}`; }).join(' ')}
                                 fill="rgba(255, 159, 28, 0.28)" stroke="#ffffff" strokeWidth={0.6} strokeDasharray="2 1" pointerEvents="none"/>
                    ))}
                </g>
                {outline && paths[outline] && (
                    // ergogen's own result for the outline, already in the view's flipped coordinates
                    <path d={paths[outline]} fill="rgba(255, 159, 28, 0.08)" stroke="#ff9f1c" strokeWidth={0.5}
                          fillRule="evenodd" opacity={handleAt ? 0.35 : 1} pointerEvents="none"/>
                )}
                <g ref={boardRef} transform="scale(1 -1)">
                    {points && Object.entries(points).map(([name, p]) => {
                        const at = place(name, p, transform);
                        return (
                            <g key={name} transform={`translate(${at.x} ${at.y}) rotate(${at.r})`}>
                                <Key
                                    x={-p.meta.width / 2 + 0.5}
                                    y={-p.meta.height / 2 + 0.5}
                                    width={p.meta.width - 1}
                                    height={p.meta.height - 1}
                                    rx={1}
                                    selected={lit(p)}
                                    className={marks[name]}
                                    onPointerDown={e => startKeyDrag(e, p)}
                                >
                                    <title>{name}</title>
                                </Key>
                            </g>
                        );
                    })}
                    {handOpen && handView && <HandOverlay view={handView}/>}
                    {outlineInfo?.polygons.filter(() => !!handleAt).map(polygon => (
                        <polygon key={polygon.id} points={polygon.handles.map(h => { const v = handlePosition(h); return `${v.x},${v.y}`; }).join(' ')}
                                 fill="none" stroke="#ff9f1c" strokeWidth={0.4} strokeDasharray="1.5 1" pointerEvents="none"/>
                    ))}
                    {!handleAt && outlineInfo?.misses.map(({from, to}) => (
                        <line key={`${from.key}-${to.key}`} x1={from.at.x} y1={from.at.y} x2={to.at.x} y2={to.at.y}
                              stroke="#ff4d4d" strokeWidth={1.2} pointerEvents="none">
                            <title>Almost straight</title>
                        </line>
                    ))}
                    {handleAt?.guides.map(([a, b], i) => (
                        <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#4dabf7" strokeWidth={0.4} strokeDasharray="1 1" pointerEvents="none"/>
                    ))}
                    {!handleAt && !drawing && outlineInfo?.polygons.map(polygon => polygon.handles.map((h, i) => {
                        const next = polygon.handles[(i + 1) % polygon.handles.length];
                        return (
                            <EdgeTarget key={`edge-${h.key}`} x1={h.at.x} y1={h.at.y} x2={next.at.x} y2={next.at.y}
                                        onPointerDown={e => insertOnEdge(e, polygon, i)}>
                                <title>Click to add a point here</title>
                            </EdgeTarget>
                        );
                    }))}
                    {/* the point pointed at in the panel */}
                    {outlineInfo?.handles.filter(h => h.label === litPart).map(h => {
                        const v = handlePosition(h);
                        return <circle key={`lit-${h.key}`} cx={v.x} cy={v.y} r={3} fill="none" stroke="#ffffff" strokeWidth={0.6} pointerEvents="none"/>;
                    })}
                    {outlineInfo?.handles.map(h => {
                        const v = handlePosition(h);
                        const title = <title>{h.label}</title>;
                        return h.kind === 'vertex'
                            ? <VertexHandle key={h.key} x={v.x - 1.2} y={v.y - 1.2} width={2.4} height={2.4} chosen={h.key === chosenPoint}
                                            onPointerDown={e => startHandleDrag(e, h)}>{title}</VertexHandle>
                            : <CenterHandle key={h.key} cx={v.x} cy={v.y} r={1.5}
                                            onPointerDown={e => startHandleDrag(e, h)}>{title}</CenterHandle>;
                    })}
                    {drawing && (() => {
                        const line = [...drawing.points.map(p => p.at), ...(cursor && !cursor.closes ? [cursor.point.at] : [])];
                        return (
                            <g pointerEvents="none">
                                <polyline points={line.map(v => `${v.x},${v.y}`).join(' ')} fill="none" stroke="#ff9f1c" strokeWidth={0.5}/>
                                {line.length >= 3 && (
                                    <line x1={line[line.length - 1].x} y1={line[line.length - 1].y} x2={line[0].x} y2={line[0].y}
                                          stroke="#ff9f1c" strokeWidth={0.4} strokeDasharray="1.5 1"/>
                                )}
                                {drawing.points.map((p, i) => (
                                    <rect key={i} x={p.at.x - 1.2} y={p.at.y - 1.2} width={2.4} height={2.4} fill="#ff9f1c"
                                          stroke={i === 0 && cursor?.closes ? '#ffffff' : 'none'} strokeWidth={0.6}/>
                                ))}
                                {cursor?.guides.map(([a, b], i) => (
                                    <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#4dabf7" strokeWidth={0.4} strokeDasharray="1 1"/>
                                ))}
                            </g>
                        );
                    })()}
                    {handles.map(({side, pivot, handle}) => (
                        <g key={side}>
                            {/* the line and the pivot only show the turn: a key under them still drags */}
                            <line x1={pivot.x} y1={pivot.y} x2={handle.x} y2={handle.y}
                                  stroke="#28a745" strokeWidth={0.4} strokeDasharray="1 1" pointerEvents="none"/>
                            <circle cx={pivot.x} cy={pivot.y} r={0.8} fill="#28a745" pointerEvents="none"/>
                            <RotateHandle cx={handle.x} cy={handle.y} r={2.2} onPointerDown={e => startRotate(e, side)}>
                                <title>Drag to change the splay</title>
                            </RotateHandle>
                        </g>
                    ))}
                </g>
                {drawing && view && (
                    // takes every click while drawing, so the keys under it don't start drags
                    <rect x={view.x} y={view.y} width={view.w} height={view.h} fill="transparent" style={{cursor: 'crosshair'}}
                          onPointerDown={drawClick}
                          onPointerMove={e => setCursor(pointAt(e, drawing))}
                          onPointerLeave={() => setCursor(null)}/>
                )}
            </Canvas>

            {handOpen && (
                <ErrorBoundary area="the hand panel" resetKey={configInput}>
                <HandPanel text={configInput} onCommit={commit} onShow={setHandView} folded={panelFolded} onFold={setPanelFolded}
                           onClose={() => { setHandOpen(false); setHandView(null); }}/>
                </ErrorBoundary>
            )}

            {!handOpen && !selected && outline && !drawing && (
                <ErrorBoundary area="the outline's panel" resetKey={configInput}>
                <OutlinePanel outline={outline} text={configInput} onCommit={commit} folded={panelFolded} onFold={setPanelFolded}
                              dxf={configContext.results?.outlines?.[outline]?.dxf} onLight={setLitPart}
                              chosenPoint={outlineInfo?.handles.find(h => h.key === chosenPoint)?.label ?? null}
                              onChoosePoint={label => setChosenPoint(outlineInfo?.handles.find(h => h.label === label)?.key ?? null)}
                              pointNames={Object.keys(points ?? {})} onPick={setOutline}
                              onDeleted={name => { setOutline(''); setHint(`Deleted outline ${name}; undo in the editor brings it back`); }}/>
                </ErrorBoundary>
            )}

            {!handOpen && selected && (
                <ErrorBoundary area="the panel" resetKey={`${JSON.stringify(selected)} ${configInput}`}>
                <ColumnPanel
                    column={selected}
                    text={configInput}
                    units={units}
                    effective={columnInfo?.effective}
                    next={columnInfo?.next}
                    onCommit={commit}
                    folded={panelFolded}
                    onFold={setPanelFolded}
                    keysOf={(col, row) => Object.entries(points ?? {})
                        .filter(([, p]) => p.meta.zone.name === selected.zone && (!col || p.meta.col.name === col) && (!row || p.meta.row === row))
                        .map(([name]) => name)}
                    onSelect={setSelected}
                    onTab={setPanelTab}
                    boardKeys={Object.entries(points ?? {}).filter(([, p]) => !p.meta.mirrored).map(([name, p]) => ({zone: p.meta.zone.name, name}))}
                    keyMeta={picked?.[1].meta}
                    clashes={Object.keys(marks).filter(name => marks[name] === 'both')}
                />
                </ErrorBoundary>
            )}

            <OutlineBar onPointerDown={e => e.stopPropagation()}>
                <div className="row">
                    <select value={outline} disabled={!!drawing} onChange={e => setOutline(e.target.value)} title="The outline to edit">
                        <option value="">Outline: none</option>
                        {outlineNames.map(name => <option key={name} value={name}>{name}</option>)}
                    </select>
                    <button title="A new outline" disabled={!!drawing || !points} onClick={() => setNewOutline(true)}>+</button>
                    <button className="secondary" title="Fit the whole board in the view (a double click on the background does it too)"
                            disabled={!points} onClick={fitAll}>Fit</button>
                    <button className="secondary" aria-pressed={handOpen} disabled={!points} title={t.hand.buttonTitle}
                            onClick={() => { setHandOpen(!handOpen); setHandView(null); }}>{t.hand.button}</button>
                    <button className="secondary help" aria-label="How to edit the layout" aria-describedby="layout-help">?</button>
                    <div className="help-text" id="layout-help" role="tooltip">
                        {HELP(t).map(([title, lines]) => <div key={title}><b>{title}</b>{lines.map(line => <div key={line}>{line}</div>)}</div>)}
                    </div>
                </div>
                {newOutline && <NewOutline onCancel={() => setNewOutline(false)} onCreate={request => { setNewOutline(false); create(request); }}/>}
                {drawing && (
                    <div className="row">
                        <button onClick={() => finishDrawing(drawing)} disabled={drawing.points.length < 3}>Finish</button>
                        <button className="secondary" onClick={() => { setDrawing(null); setCursor(null); }}>Cancel</button>
                    </div>
                )}
                {outlineInfo && outlineInfo.misses.length > 0 && (
                    <ErrorText>{outlineInfo.misses.length} edge{outlineInfo.misses.length > 1 ? 's' : ''} almost straight (red)</ErrorText>
                )}
                {outlineInfo && outlineInfo.skipped.length > 0 && (
                    <span title={outlineInfo.skipped.join('\n')}>{outlineInfo.skipped.length} part(s) can't be dragged</span>
                )}
            </OutlineBar>

            {/* only when there is something to say: an error, how drawing goes, or what an edit did. The outline's
                panel is 20rem wide, the hand's 19rem, a column's 16rem, all 0.75rem in */}
            {(error || drawing || hint) && (
                <StatusBar $right={handOpen ? '20.5rem' : selected ? '17.5rem' : outline && !drawing ? '21.5rem' : undefined}>
                    {error ? <ErrorText>{error}</ErrorText> : <span>{drawing
                        ? `Drawing ${drawing.name}: click to add points (each one is a shift from its nearest key), `
                            + 'click the first point or press Enter to finish, Backspace to undo, Esc to cancel'
                        : hint}</span>}
                </StatusBar>
            )}
        </Container>
    );
};

export default LayoutEditor;
