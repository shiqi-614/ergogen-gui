// How to take a measurement of the hand: the hand drawn to the sizes given, in the pose the measurement is taken in,
// with the measurement's line in the accent colour, then what it is and how to take it. Reach, which isn't measured but
// picked, is a finger from the side, curled as much as the reach says; so is the knuckles' height, a curved zone's.
import styled from "styled-components";
import {Messages, useT} from "../../i18n";
import {colors, fontSize} from "../../ui";
import {Vec, rotate} from "./geometry";
import {DEFAULT_HAND, FINGERS, Finger, Hand, HandModel, PAIRS, Pair, Placement, handModel, handShape, isMsg} from "./handFit";

export type Measure = `tip.${Finger}` | `finger.${Finger}` | 'palm' | 'span' | 'thumb.index' | 'thumb.pinky' | 'thumb.wrist'
    | `line.${Finger}` | `between.${Pair}` | 'reach' | 'knuckle';

// the figure's height on the card (px), and how far the relaxed thumb turns out from the hand's axis when flat
const HEIGHT = 150, REACH_HEIGHT = 80, THUMB_OUT = 35;
const ARROW = 'hand-measure-arrow';

// the words for each measurement: those of a finger say which, the others are their own
const KEYS = {palm: 'palm', span: 'span', 'thumb.index': 'thumbIndex', 'thumb.pinky': 'thumbPinky', 'thumb.wrist': 'thumbWrist', reach: 'reach',
    knuckle: 'knuckle'} as const;

const words = (t: Messages, measure: Measure): { name: string, how: string } => {
    const [kind, finger] = measure.split('.') as ['tip' | 'finger' | 'line' | 'between', Finger & Pair];
    if (kind === 'tip' || kind === 'finger' || kind === 'line' || kind === 'between') {
        return {name: t.hand.name[kind](finger), how: t.hand.how[kind](finger)};
    }
    const key = KEYS[measure as keyof typeof KEYS];
    return {name: t.hand.name[key], how: t.hand.how[key]};
};

const Figure = styled.div<{ $sticky: boolean }>`
  position: ${p => p.$sticky ? 'sticky' : 'static'};
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 -0.7rem 0.4rem;
  padding: 0.35rem 0.7rem;
  /* the card's colour, opaque: the boxes scroll under it */
  background: rgb(40, 40, 40);
  color: ${colors.muted};
  font-size: ${fontSize.small};

  svg {
    flex: none;
  }

  strong {
    display: block;
    margin-bottom: 0.2rem;
    color: ${colors.strong};
  }
`;

const HAND = '#2f5675', CREASE = '#9cc9ef', TIP = '#4dabf7';

// the measurement: a line from a to b with an arrowhead at each end
const Span = ({a, b}: { a: Vec, b: Vec }) => (
    <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={colors.accent} strokeWidth={1.8} markerStart={`url(#${ARROW}-start)`} markerEnd={`url(#${ARROW}-end)`}/>
);

// the drawing's frame: the hand's millimetres, y down as on the screen, framed by the points given
const frame = (points: Vec[], pad: number) => {
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const [x, y] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
    return {viewBox: `${x} ${y} ${Math.max(...xs) + pad - x} ${Math.max(...ys) + pad - y}`, aspect: (Math.max(...xs) + pad - x) / (Math.max(...ys) + pad - y)};
};

// The hand, flat and palm up (its thumb on the right), or resting on the keys from above (palm down) with the line along
// its wrist crease
const HandDrawing = ({model, hand, measure, label}: { model: HandModel, hand: Hand, measure: Measure, label: string }) => {
    const flat = /^(tip|finger)\.|^palm$/.test(measure);
    // flat, the fingers are straight and together: each tip straight ahead of its knuckle, the thumb out to its side
    const tip = flat ? Object.fromEntries(FINGERS.map(f => [f, {x: model.knuckle[f].x, y: hand.tip[f]}])) as Record<Finger, Vec> : model.tip;
    const out = rotate({x: 0, y: Math.hypot(model.thumb.x - model.pivot.x, model.thumb.y - model.pivot.y)}, THUMB_OUT);
    const thumb = flat ? {x: model.pivot.x + out.x, y: model.pivot.y + out.y} : model.thumb;
    const screen = (v: Vec) => ({x: flat ? -v.x : v.x, y: -v.y});
    const place: Placement = {at: screen, turn: angle => angle};
    const shape = handShape({...model, tip, thumb}, place);
    // each finger drawn to its tip: a stroke whose round end stops there
    const fingers = shape.fingers.map(f => {
        const length = Math.hypot(f.to.x - f.from.x, f.to.y - f.from.y);
        const back = Math.min(f.width / 2, length) / length;
        return {...f, end: {x: f.to.x - (f.to.x - f.from.x) * back, y: f.to.y - (f.to.y - f.from.y) * back}};
    });
    // from where to where the measurement goes
    const [kind, finger] = measure.split('.') as [string, Finger & Pair];
    const knuckles = Math.min(model.knuckle.index.y, model.knuckle.pinky.y) - 4;
    const lines: Record<string, () => [Vec, Vec]> = {
        tip: () => [{x: tip[finger].x, y: 0}, tip[finger]],
        line: () => [{x: tip[finger].x, y: 0}, tip[finger]],
        between: () => [tip[finger], tip[FINGERS[PAIRS.indexOf(finger) + 1]]],
        finger: () => [model.knuckle[finger], tip[finger]],
        palm: () => [{x: -model.palm / 2, y: knuckles}, {x: model.palm / 2, y: knuckles}],
        span: () => [tip.index, tip.pinky],
        thumb: () => [thumb, measure === 'thumb.wrist' ? model.pivot : tip[finger]],
    };
    const [from, to] = lines[kind]();
    // framed with each finger's width about its ends
    const ends = fingers.flatMap(f => [f.from, f.to].flatMap(v => [-1, 1].map(side => ({x: v.x + side * f.width / 2, y: v.y + side * f.width / 2}))));
    const {viewBox, aspect} = frame([...ends, ...shape.palm], 2);
    return (
        <svg viewBox={viewBox} width={Math.round(HEIGHT * aspect)} height={HEIGHT} role="img" aria-label={label}>
            <Arrows/>
            <polygon points={shape.palm.map(v => `${v.x},${v.y}`).join(' ')} fill={HAND}/>
            {fingers.map(f => <line key={f.name} x1={f.from.x} y1={f.from.y} x2={f.end.x} y2={f.end.y} stroke={HAND} strokeWidth={f.width} strokeLinecap="round"/>)}
            {flat ? (
                <g stroke={CREASE} strokeWidth={0.6}>
                    {/* the crease at the wrist, and where each finger meets the palm */}
                    <line x1={-0.42 * model.palm} y1={0} x2={0.42 * model.palm} y2={0} strokeDasharray="2 1.5"/>
                    {fingers.slice(0, 4).map(f => <line key={f.name} x1={f.from.x - f.width / 2} y1={f.from.y} x2={f.from.x + f.width / 2} y2={f.from.y}/>)}
                </g>
            ) : (
                <>
                    {/* the line along the wrist crease, from its end on the thumb's side, and where the tips rest */}
                    <line x1={model.pivot.x} y1={0} x2={0.45 * model.palm} y2={0} stroke={CREASE} strokeWidth={0.8}/>
                    {[...FINGERS.map(f => tip[f]), thumb].map(screen).map((v, i) => <circle key={i} cx={v.x} cy={v.y} r={2} fill={TIP}/>)}
                </>
            )}
            <Span a={screen(from)} b={screen(to)}/>
        </svg>
    );
};

// arrowheads at both ends of a measurement
const Arrows = () => (
    <defs>
        {[['start', 'M10,0 L0,5 L10,10 z', 0], ['end', 'M0,0 L10,5 L0,10 z', 10]].map(([end, d, x]) => (
            <marker key={end} id={`${ARROW}-${end}`} viewBox="0 0 10 10" refX={x} refY={5} markerWidth={3.5} markerHeight={3.5} orient="auto">
                <path d={d as string} fill={colors.accent}/>
            </marker>
        ))}
    </defs>
);

// A finger from the side, curled so that its tip rests reach % of its length ahead of its knuckle: each of its three
// joints bends as much (its bones about 45, 30 and 25 % of it)
const ReachDrawing = ({hand, label}: { hand: Hand, label: string }) => {
    const length = hand.finger.middle, width = 0.85 * hand.palm / 4;
    const bones = [0.45, 0.3, 0.25].map(b => b * length);
    const joints = (bend: number) => bones.reduce((at, bone, i) => {
        const last = at[at.length - 1], a = (i + 1) * bend * Math.PI / 180;
        return [...at, {x: last.x + bone * Math.cos(a), y: last.y + bone * Math.sin(a)}];
    }, [{x: 0, y: 0}]);
    // the tip comes back as the joints bend: a halving search finds the bend for a reach
    const curled = (reach: number) => {
        let [low, high] = [0, 45];
        for (let step = 0; step < 30; step++) {
            const middle = (low + high) / 2;
            if (joints(middle)[3].x > Math.min(Math.max(reach, 50), 100) / 100 * length) low = middle;
            else high = middle;
        }
        return joints(low);
    };
    const at = curled(hand.reach), tip = at[3], under = tip.y + width / 2 + 9;
    // framed for the most curled finger, so that the drawing doesn't jump as the reach changes
    const {viewBox, aspect} = frame([{x: -0.45 * length, y: -width}, {x: length, y: curled(50)[3].y + width / 2 + 11}], 2);
    return (
        <svg viewBox={viewBox} width={Math.round(REACH_HEIGHT * aspect)} height={REACH_HEIGHT} role="img" aria-label={label}>
            <Arrows/>
            {/* the back of the hand, the finger straight (100 %) faint, the key under the tip */}
            <line x1={-0.45 * length} y1={-width / 3} x2={0} y2={0} stroke={HAND} strokeWidth={width * 1.4} strokeLinecap="round"/>
            <line x1={0} y1={0} x2={length - width / 2} y2={0} stroke={colors.muted} strokeWidth={width} strokeOpacity={0.25} strokeLinecap="round"/>
            <polyline points={at.map(v => `${v.x},${v.y}`).join(' ')} fill="none" stroke={HAND} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"/>
            <rect x={tip.x - 9} y={tip.y + width / 2} width={18} height={5} rx={1} fill="none" stroke={colors.label} strokeWidth={0.8}/>
            <Span a={{x: 0, y: under}} b={{x: tip.x, y: under}}/>
        </svg>
    );
};

// how much each joint of a finger resting on the keys bends (degrees: at its knuckle, its middle joint and its last), and
// the side view's height (px)
const CURL = [30, 40, 20], SIDE_HEIGHT = 70;

const Side = styled.div`
  margin-bottom: 0.4rem;
  color: ${colors.muted};
  font-size: ${fontSize.small};
`;

// The hand from the side, resting on paper the way it rests on the keys, to show where the dots and the line go: the
// forearm and the wrist on the paper, the wrist crease right over the line; the finger's joints bent as in typing (CURL),
// the palm tilted up just enough for the tip to rest on the paper, on its dot. The arrow is the length to take, on the
// paper from the line to the dot. Drawn to the finger's and the palm's sizes; the bend is a typical one, not the dot's.
export const PaperSide = ({hand, finger}: { hand: Hand, finger: Finger }): JSX.Element => {
    const t = useT();
    const sizes = isMsg(handModel(hand, 1)) ? DEFAULT_HAND : hand;
    // how thick, from the side: the wrist, the palm at the knuckles, and each of the finger's bones
    const wrist = 0.45 * sizes.palm, width = 0.85 * sizes.palm / 4, knuckle = 1.5 * width, bones = [1, 0.9, 0.8].map(b => b * width);
    // the palm to the knuckle, then the finger's bones (about 45, 30 and 25 % of it)
    const lengths = [sizes.tip[finger] - sizes.finger[finger], ...[0.45, 0.3, 0.25].map(b => b * sizes.finger[finger])];
    // the wrist's middle, the knuckle, the two joints and the tip, the palm tilted up by tilt degrees (y down, the paper's
    // top at 0)
    const joints = (tilt: number) => lengths.reduce((at, length, i) => {
        const last = at[at.length - 1], a = (tilt - CURL.slice(0, i).reduce((sum, c) => sum + c, 0)) * Math.PI / 180;
        return [...at, {x: last.x + length * Math.cos(a), y: last.y - length * Math.sin(a)}];
    }, [{x: 0, y: -wrist / 2}]);
    // a halving search finds the tilt that rests the tip on the paper
    let [low, high] = [-30, 60];
    for (let step = 0; step < 30; step++) {
        const middle = (low + high) / 2;
        if (joints(middle)[4].y > -bones[2] / 2) low = middle;
        else high = middle;
    }
    const at = joints(low), dot = at[4].x, back = -0.5 * lengths[0], under = 6;
    // the palm, as thick as the wrist where it starts and narrowing to the knuckle
    const [w, k] = at, n = {x: (k.y - w.y) / lengths[0], y: (w.x - k.x) / lengths[0]};
    const palm = [[w, wrist], [k, knuckle], [k, -knuckle], [w, -wrist]].map(([v, thick]) => {
        const [p, half] = [v as Vec, (thick as number) / 2];
        return `${p.x + n.x * half},${p.y + n.y * half}`;
    });
    const {viewBox} = frame([{x: back - wrist / 2, y: Math.min(-wrist, k.y - knuckle)}, {x: dot + width / 2, y: under + 3}], 2);
    return (
        <Side data-side={finger}>
            <svg viewBox={viewBox} width="100%" height={SIDE_HEIGHT} role="img" aria-label={t.hand.side}>
                <Arrows/>
                <rect x={back - wrist / 2} y={0} width={dot + width / 2 - back + wrist / 2} height={1.5} fill={colors.label}/>
                <line x1={back} y1={-wrist / 2} x2={0} y2={-wrist / 2} stroke={HAND} strokeWidth={wrist} strokeLinecap="round"/>
                <polygon points={palm.join(' ')} fill={HAND}/>
                <circle cx={k.x} cy={k.y} r={knuckle / 2} fill={HAND}/>
                {bones.map((thick, i) => (
                    <line key={i} data-bone={i} x1={at[i + 1].x} y1={at[i + 1].y} x2={at[i + 2].x} y2={at[i + 2].y} stroke={HAND} strokeWidth={thick}
                          strokeLinecap="round"/>
                ))}
                {/* the line along the wrist crease, seen end on, and the dot under the fingertip */}
                <line x1={0} y1={-2} x2={0} y2={under + 2} stroke={CREASE} strokeWidth={0.8}/>
                <circle cx={dot} cy={0} r={2} fill={TIP}/>
                <Span a={{x: 0, y: under}} b={{x: dot, y: under}}/>
            </svg>
            {t.hand.side}
        </Side>
    );
};

// The middle finger from the side, its tip resting reach % of its length ahead of its knuckle on a keycap the knuckles'
// height below it; the finger is a curve between the two, not drawn to its length
const KnuckleDrawing = ({hand, label}: { hand: Hand, label: string }) => {
    const ahead = Math.min(Math.max(hand.reach, 50), 100) / 100 * hand.finger.middle, width = 0.85 * hand.palm / 4;
    const high = Math.max(hand.knuckle, 0);
    // framed for knuckles at least 50 mm up, so that the drawing doesn't jump as the height changes
    const {viewBox, aspect} = frame([{x: -0.25 * hand.finger.middle, y: -width}, {x: ahead + 9, y: Math.max(high, 50) + 5}], 2);
    return (
        <svg viewBox={viewBox} width={Math.round(REACH_HEIGHT * aspect)} height={REACH_HEIGHT} role="img" aria-label={label}>
            <Arrows/>
            {/* the back of the hand to the knuckle, the finger down to the key, the keycap tops' level */}
            <line x1={-0.25 * hand.finger.middle} y1={-width / 3} x2={0} y2={0} stroke={HAND} strokeWidth={width * 1.4} strokeLinecap="round"/>
            <path d={`M0,0 Q${0.8 * ahead},0 ${ahead},${high - width / 2}`} fill="none" stroke={HAND} strokeWidth={width} strokeLinecap="round"/>
            <rect x={ahead - 9} y={high} width={18} height={5} rx={1} fill="none" stroke={colors.label} strokeWidth={0.8}/>
            <line x1={0} y1={high} x2={ahead - 9} y2={high} stroke={colors.label} strokeWidth={0.5} strokeDasharray="1.5 1.5"/>
            <Span a={{x: 0, y: high}} b={{x: 0, y: 0}}/>
        </svg>
    );
};

const MeasureFigure = ({hand, measure, sticky = false}: { hand: Hand, measure: Measure, sticky?: boolean }): JSX.Element => {
    const t = useT();
    const {name, how} = words(t, measure);
    // a hand whose sizes don't make one is drawn as the default hand
    const own = handModel(hand, 1);
    const drawn = isMsg(own) ? {...DEFAULT_HAND, reach: hand.reach, knuckle: hand.knuckle} : hand;
    const model = isMsg(own) ? handModel(DEFAULT_HAND, 1) as HandModel : own;
    return (
        <Figure $sticky={sticky} data-measure={measure}>
            {measure === 'reach' ? <ReachDrawing hand={drawn} label={name}/>
                : measure === 'knuckle' ? <KnuckleDrawing hand={drawn} label={name}/>
                : <HandDrawing model={model} hand={drawn} measure={measure} label={name}/>}
            <div><strong>{name}</strong>{how}</div>
        </Figure>
    );
};

export default MeasureFigure;
