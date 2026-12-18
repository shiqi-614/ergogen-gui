import React, {useEffect, useMemo, useState} from "react";
import styled from "styled-components";
import {useLocalStorage} from "react-use";
import {Messages, Msg, useT} from "../../i18n";
import {About, Actions, Button, CardHead, CardShell, CardTabs, Check, Field, Gap, Section, Status, Tip, colors, fontSize} from "../../ui";
import {applyEdits} from "../../utils/layoutEdit";
import {Points, Vec, computePoints} from "./geometry";
import {
    DEFAULT_HAND, FINGERS, Finger, Fit, Hand, HandShape, Mapping, PAIRS, estimatedDots, fitLayout, isMsg, mirrorAxis, mirrorShape, withDefaults,
} from "./handFit";
import MeasureFigure, {Measure, PaperSide} from "./MeasureFigure";

export const HAND_STORAGE_KEY = 'LOCAL_STORAGE_HAND';

// What the panel shows on the board: the hand on each half, and the keys as the adopted values would place them
export type HandView = { hands: HandShape[], preview: Points | null };

type Props = {
    text: string,
    onCommit: (text: string) => void,
    onShow: (view: HandView | null) => void,
    onClose: () => void,
    folded: boolean,
    onFold: (folded: boolean) => void,
};

type Tab = 'hand' | 'recommended';
const TABS: Tab[] = ['hand', 'recommended'];

// the measurements, by section: where each one is in a Hand, and its label
const MEASURES: { section: keyof Messages['hand']['sections'], boxes: [Measure, (t: Messages) => string][] }[] = [
    {section: 'tip', boxes: FINGERS.map(f => [`tip.${f}`, t => t.hand.finger[f]])},
    {section: 'finger', boxes: FINGERS.map(f => [`finger.${f}`, t => t.hand.finger[f]])},
    {section: 'palm', boxes: [['palm', t => t.hand.boxes.palm], ['span', t => t.hand.boxes.span]]},
    {section: 'thumb', boxes: [['thumb.index', t => t.hand.boxes.thumbIndex], ['thumb.pinky', t => t.hand.boxes.thumbPinky], ['thumb.wrist', t => t.hand.boxes.thumbWrist]]},
];

const valueAt = (hand: Hand, path: string): number => path.split('.').reduce((v: any, k) => v?.[k], hand);
const withValue = (hand: Hand, path: string, value: number): Hand => {
    const [a, b] = path.split('.') as [keyof Hand, string?];
    return {...hand, [a]: b ? {...(hand[a] as object), [b]: value} : value};
};

// at the layout editor's top right, where a column's panel goes
const Card = styled(CardShell)`
  top: 0.75rem;
  right: 0.75rem;
  width: 19rem;

  /* the measurement the picture shows */
  .measuring .label {
    color: ${colors.accent};
  }
`;

// the recommended values next to those in the config, each adopted or not
const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: ${fontSize.small};

  th {
    color: ${colors.muted};
    font-weight: normal;
    text-align: left;
  }

  td, th {
    padding: 0.15rem 0.2rem;
    vertical-align: top;
  }

  td.next {
    color: ${colors.accent};
  }

  tr.problem td {
    color: ${colors.muted};
  }
`;

const HandPanel = ({text, onCommit, onShow, onClose, folded, onFold}: Props): JSX.Element => {
    const t = useT();
    const [stored, setHand] = useLocalStorage<Hand>(HAND_STORAGE_KEY, DEFAULT_HAND);
    // a new hand only when the kept one changes: the fit runs again for every new one
    const hand = useMemo(() => withDefaults(stored), [stored]);
    const [tab, setTab] = useState<Tab>('hand');
    const [drafts, setDrafts] = useState<Record<string, string>>({});
    // the measurement the picture shows: the one pointed at, else the last one gone into
    const [focused, setFocused] = useState<Measure>('tip.index');
    const [pointed, setPointed] = useState<Measure | null>(null);
    const measure = pointed ?? focused;
    // the columns and the zones picked here, or none: the fit's own guess
    const [mapping, setMapping] = useState<Mapping | null>(null);
    // the fit, or what keeps it from being made (a function: set it as () => message)
    const [fit, setFit] = useState<Fit | Msg | null>(null);
    // the values not to write, by their item's key
    const [ignored, setIgnored] = useState<Set<string>>(new Set());
    const [preview, setPreview] = useState<Points | null>(null);

    useEffect(() => {
        let current = true;
        const timer = setTimeout(() => fitLayout(text, hand, mapping, config => computePoints(config, false))
            .then(result => current && setFit(() => result), e => current && setFit(() => (words: Messages) => words.reason(String(e)))), 250);
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [text, hand, mapping]);

    const items = typeof fit === 'object' && fit ? fit.items : [];
    const adopted = items.filter(item => !item.problem && !ignored.has(item.key));
    const fitted = adopted.length ? applyEdits(text, adopted.flatMap(item => item.edits)) : text;

    useEffect(() => {
        let current = true;
        if (fitted === text) setPreview(null);
        else computePoints(fitted, false).then(r => current && setPreview(r.points), () => current && setPreview(null));
        return () => {
            current = false;
        };
    }, [fitted, text]);

    useEffect(() => {
        if (typeof fit !== 'object' || !fit) return onShow(null);
        const axis = preview ? mirrorAxis(preview) : fit.axis;
        onShow({hands: axis === null ? [fit.hand] : [fit.hand, mirrorShape(fit.hand, axis)], preview});
    }, [fit, preview]); // eslint-disable-line react-hooks/exhaustive-deps

    const commitBox = (path: string) => {
        const draft = drafts[path];
        if (draft === undefined) return;
        const value = Number(draft);
        if (draft.trim() !== '' && Number.isFinite(value)) setHand(withValue(hand, path, value));
        setDrafts(all => {
            const rest = {...all};
            delete rest[path];
            return rest;
        });
    };
    const box = (path: string, label: string, unit: string, help?: string, disabled = false) => (
        <Field key={path} label={label} unit={unit} title={disabled ? t.hand.unused : help}>
            <input
                name={path}
                disabled={disabled}
                inputMode="decimal"
                value={drafts[path] ?? String(valueAt(hand, path) ?? '')}
                onChange={e => setDrafts({...drafts, [path]: e.target.value})}
                onKeyDown={e => e.key === 'Enter' && commitBox(path)}
                onBlur={() => commitBox(path)}
            />
        </Field>
    );
    // a measurement's box, which the picture shows while it is pointed at, or since it was gone into
    const measured = (path: Measure, label: string, disabled = false) => (
        <div key={path} className={path === measure ? 'measuring' : undefined}
             onFocus={() => setFocused(path)} onMouseEnter={() => setPointed(path)} onMouseLeave={() => setPointed(null)}>
            {box(path, label, 'mm', undefined, disabled)}
        </div>
    );
    // the dots on paper on or off: the first time on, their boxes start from where the span and reach rest the tips
    const setPaper = (paper: boolean) => setHand({...hand, ...(paper && !(hand.line && hand.between) ? estimatedDots(hand) : {}), paper});

    const apply = () => {
        onCommit(fitted);
        setIgnored(new Set());
    };
    const toggle = (key: string, on: boolean) => {
        const next = new Set(ignored);
        if (on) next.delete(key);
        else next.add(key);
        setIgnored(next);
    };

    const fitBody = (fit: Fit) => {
        const {mapping: used, choices} = fit;
        return (
            <>
                <Field label={t.hand.fingers} title={t.hand.fingersTitle}>
                    <select value={`${used.zone} ${used.index} ${used.toward}`} onChange={e => {
                        const [zone, index, toward] = e.target.value.split(' ');
                        setMapping({...used, zone, index, toward: Number(toward) as 1 | -1});
                    }}>
                        {choices.fingers.map(c => <option key={`${c.zone} ${c.index} ${c.toward}`} value={`${c.zone} ${c.index} ${c.toward}`}>{c.label}</option>)}
                    </select>
                </Field>
                <Field label={t.hand.homeRow} title={t.hand.homeRowTitle}>
                    <select value={used.home} onChange={e => setMapping({...used, home: e.target.value})}>
                        {choices.rows.map(row => <option key={row} value={row}>{row}</option>)}
                    </select>
                </Field>
                <Field label={t.hand.thumbs} title={t.hand.thumbsTitle}>
                    <select value={used.thumbs ?? ''} onChange={e => setMapping({...used, thumbs: e.target.value || null})}>
                        <option value="">{t.hand.noThumbs}</option>
                        {choices.zones.map(zone => <option key={zone} value={zone}>{zone}</option>)}
                    </select>
                </Field>
                {used.thumbs && (
                    <Check title={t.hand.fanTitle}>
                        <input type="checkbox" name="fan" checked={used.fan} onChange={e => setMapping({...used, fan: e.target.checked})}/>
                        {t.hand.fan}
                    </Check>
                )}
                {items.length ? (
                    <Table>
                        <thead><tr><th/><th>{t.hand.setting}</th><th>{t.hand.now}</th><th>{t.hand.fitted}</th></tr></thead>
                        <tbody>
                            {items.map(item => (
                                <tr key={item.key} data-item={item.key} className={item.problem ? 'problem' : undefined}
                                    title={item.problem && t.hand.cantWrite(item.problem(t))}>
                                    <td>
                                        <input type="checkbox" aria-label={t.hand.adopt(item.label)} disabled={!!item.problem}
                                               checked={!item.problem && !ignored.has(item.key)} onChange={e => toggle(item.key, e.target.checked)}/>
                                    </td>
                                    <td>{item.label}</td>
                                    <td>{item.now}</td>
                                    <td className="next">{item.next}</td>
                                </tr>
                            ))}
                        </tbody>
                    </Table>
                ) : <About>{t.hand.fits}</About>}
                <Actions>
                    <Button onClick={() => setIgnored(new Set())}>{t.hand.all}</Button>
                    <Button onClick={() => setIgnored(new Set(items.map(item => item.key)))}>{t.hand.none}</Button>
                    <Gap/>
                    <Button $variant="go" disabled={!adopted.length} onClick={apply}>{t.hand.apply(adopted.length)}</Button>
                </Actions>
                {fit.notes.map(note => note(t)).map(note => <Tip key={note}>{note}</Tip>)}
                {items.length > 0 && <Tip>{t.hand.dashed}</Tip>}
            </>
        );
    };

    return (
        <Card>
            <CardHead title={t.hand.title} subtitle={typeof fit === 'object' && fit?.curved ? t.hand.subtitleCurved : t.hand.subtitle} folded={folded} onFold={onFold}
                      actions={<Button $variant="ghost" title={t.hand.close} onClick={onClose}>×</Button>}/>
            {!folded && (
                <>
                    <CardTabs<Tab> value={tab} onChange={setTab} tabs={TABS.map(value => ({value, label: t.hand.tabs[value]}))}/>
                    <div className="body">
                        {tab === 'hand' && (
                            <>
                                <About>{t.hand.about}</About>
                                <MeasureFigure hand={hand} measure={measure} sticky/>
                                {MEASURES.map(({section, boxes}) => (
                                    <React.Fragment key={section}>
                                        <Section>{t.hand.sections[section]}</Section>
                                        {boxes.map(([path, label]) => measured(path, label(t), path === 'span' && hand.paper))}
                                    </React.Fragment>
                                ))}
                                <Section>{t.hand.sections.paper}</Section>
                                <Check title={t.hand.paperTitle}>
                                    <input type="checkbox" name="paper" checked={hand.paper} onChange={e => setPaper(e.target.checked)}/>
                                    {t.hand.paper}
                                </Check>
                                {hand.paper && (
                                    <>
                                        {/* the finger of the dot's box on show, else the middle one */}
                                        <PaperSide hand={hand} finger={/^(line|between)\./.test(measure) ? measure.split('.')[1] as Finger : 'middle'}/>
                                        <About>{t.hand.toLine}</About>
                                        {FINGERS.map(f => measured(`line.${f}`, t.hand.finger[f]))}
                                        <About>{t.hand.toNext}</About>
                                        {PAIRS.map(p => measured(`between.${p}`, t.hand.pair[p]))}
                                    </>
                                )}
                                <Actions>
                                    <Button onClick={() => setHand(DEFAULT_HAND)}>{t.hand.defaults}</Button>
                                    <Gap/>
                                    <Button $variant="go" onClick={() => setTab('recommended')}>{t.hand.recommend}</Button>
                                </Actions>
                            </>
                        )}
                        {tab === 'recommended' && (
                            <>
                                {/* reach first: it stays when the fit can't be made, so that it can be changed back */}
                                {hand.paper ? <About>{t.hand.paperUsed}</About> : (
                                    <>
                                        {box('reach', t.hand.reach, '%', t.hand.how.reach)}
                                        <MeasureFigure hand={hand} measure="reach"/>
                                    </>
                                )}
                                {typeof fit === 'object' && fit?.curved && <>
                                    {box('knuckle', t.hand.knuckle, 'mm', t.hand.how.knuckle)}
                                    <MeasureFigure hand={hand} measure="knuckle"/>
                                </>}
                                {typeof fit === 'object' && fit ? fitBody(fit) : <Status>{isMsg(fit) ? fit(t) : t.hand.fitting}</Status>}
                            </>
                        )}
                        {tab === 'hand' && isMsg(fit) && <Status>{fit(t)}</Status>}
                    </div>
                </>
            )}
        </Card>
    );
};

// the hand and the fitted keys, drawn in the board's coordinates (y up) over the keys; clicks go through
export const HandOverlay = ({view}: { view: HandView }): JSX.Element => {
    const line = (points: Vec[]) => points.map(v => `${v.x},${v.y}`).join(' ');
    return (
        <g pointerEvents="none">
            {view.preview && Object.entries(view.preview).map(([name, p]) => (
                <rect key={name} data-fitted={name} transform={`translate(${p.x} ${p.y}) rotate(${p.r})`}
                      x={-p.meta.width / 2 + 0.5} y={-p.meta.height / 2 + 0.5} width={p.meta.width - 1} height={p.meta.height - 1} rx={1}
                      fill="none" stroke={colors.accent} strokeWidth={0.5} strokeDasharray="1.5 1"/>
            ))}
            {view.hands.map((hand, i) => (
                <g key={i}>
                    <polygon points={line(hand.palm)} fill="rgba(77, 171, 247, 0.12)" stroke="#4dabf7" strokeWidth={0.4}/>
                    {/* each finger from its knuckle, the thumb from the joint at its base it swings about */}
                    {hand.fingers.map(f => (
                        <line key={f.name} data-finger={i === 0 ? f.name : undefined} x1={f.from.x} y1={f.from.y} x2={f.to.x} y2={f.to.y}
                              stroke="rgba(77, 171, 247, 0.22)" strokeWidth={f.width} strokeLinecap="round"/>
                    ))}
                    {/* where each tip rests: the middle of the key under it */}
                    {hand.fingers.map(f => (
                        <circle key={`${f.name} tip`} data-tip={i === 0 ? f.name : undefined} cx={f.to.x} cy={f.to.y} r={1.4} fill="#4dabf7"/>
                    ))}
                </g>
            ))}
        </g>
    );
};

export default HandPanel;
