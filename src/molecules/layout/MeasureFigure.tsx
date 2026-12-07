// How to take a measurement of the hand: the hand drawn to the sizes given, in the pose the measurement is taken in,
// with the measurement's line in the accent colour, then what it is and how to take it. Reach, which isn't measured but
// picked, is a finger from the side, curled as much as the reach says.
import styled from "styled-components";
import {Messages, useT} from "../../i18n";
import {colors, fontSize} from "../../ui";
import {Vec, rotate} from "./geometry";
import {DEFAULT_HAND, FINGERS, Finger, Hand, HandModel, Placement, handModel, handShape, isMsg} from "./handFit";

export type Measure = `tip.${Finger}` | `finger.${Finger}` | 'palm' | 'span' | 'thumb.index' | 'thumb.pinky' | 'reach';

// the figure's height on the card (px), and how far the relaxed thumb turns out from the hand's axis when flat
const HEIGHT = 150, REACH_HEIGHT = 80, THUMB_OUT = 35;
const ARROW = 'hand-measure-arrow';

// the words for each measurement: those of a finger say which, the others are their own
const KEYS = {palm: 'palm', span: 'span', 'thumb.index': 'thumbIndex', 'thumb.pinky': 'thumbPinky', reach: 'reach'} as const;

const words = (t: Messages, measure: Measure): { name: string, how: string } => {
    const [kind, finger] = measure.split('.') as ['tip' | 'finger', Finger];
    if (kind === 'tip' || kind === 'finger') return {name: t.hand.name[kind](finger), how: t.hand.how[kind](finger)};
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

// The hand, flat and palm up (its thumb on the right) or resting on the keys from above (palm down)
const HandDrawing = ({model, hand, measure, label}: { model: HandModel, hand: Hand, measure: Measure, label: string }) => {
    const flat = !['span', 'thumb.index', 'thumb.pinky'].includes(measure);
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
    const [kind, finger] = measure.split('.') as [string, Finger];
    const knuckles = Math.min(model.knuckle.index.y, model.knuckle.pinky.y) - 4;
    const lines: Record<string, () => [Vec, Vec]> = {
        tip: () => [{x: tip[finger].x, y: 0}, tip[finger]],
        finger: () => [model.knuckle[finger], tip[finger]],
        palm: () => [{x: -model.palm / 2, y: knuckles}, {x: model.palm / 2, y: knuckles}],
        span: () => [tip.index, tip.pinky],
        thumb: () => [thumb, tip[finger]],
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
                // where the tips rest
                [...FINGERS.map(f => tip[f]), thumb].map(screen).map((v, i) => <circle key={i} cx={v.x} cy={v.y} r={2} fill={TIP}/>)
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

const MeasureFigure = ({hand, measure, sticky = false}: { hand: Hand, measure: Measure, sticky?: boolean }): JSX.Element => {
    const t = useT();
    const {name, how} = words(t, measure);
    // a hand whose sizes don't make one is drawn as the default hand
    const own = handModel(hand, 1);
    const drawn = isMsg(own) ? {...DEFAULT_HAND, reach: hand.reach} : hand;
    const model = isMsg(own) ? handModel(DEFAULT_HAND, 1) as HandModel : own;
    return (
        <Figure $sticky={sticky} data-measure={measure}>
            {measure === 'reach' ? <ReachDrawing hand={drawn} label={name}/> : <HandDrawing model={model} hand={drawn} measure={measure} label={name}/>}
            <div><strong>{name}</strong>{how}</div>
        </Figure>
    );
};

export default MeasureFigure;
