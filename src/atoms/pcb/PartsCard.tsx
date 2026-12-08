import styled from "styled-components";
import {About, Actions, Button, CardHead, CardShell, CardTabs, Check, Field, Gap, List, ListRow, Status, Tip, colors} from "../../ui";
import {PcbParts} from "./usePcbParts";
import {useT} from "../../i18n";

// The card the parts are edited in: Modules / Footprints / Board edge, the picked part, or the list to pick from.

// the "Edit parts" button, in the top left corner, while the card is closed
const OpenButton = styled(Button)`
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
  padding: 0.25rem 0.7rem;
  font-size: 0.85rem;
`;

// the card the parts are edited in, in the top left corner
const Card = styled(CardShell)`
  top: 0.5rem;
  left: 0.5rem;
`;

// the picked module or footprint: its name, and its file and where it is
const PickedName = styled.div`
  margin-bottom: 0.5rem;

  strong {
    color: ${colors.strong};
  }

  small {
    display: block;
    color: ${colors.muted};
  }
`;

const Picked = ({name, detail}: { name: string, detail: string }): JSX.Element => (
    <PickedName><strong>{name}</strong><small>{detail}</small></PickedName>
);

const PartsCard = ({parts}: { parts: PcbParts }): JSX.Element => {
    const t = useT();
    const {pcb, active, setActive, tab, setTab, moving, note, setNote, adding, setAdding, chosen, setChosen, choosingKeys, setChoosingKeys, chosenModule, setChosenModule, setChosenInstance, setFields, setHoverOutline, listFolded, setListFolded, setLit, source, half, modules, instances, config, followsKeys, target, placementFields, remove, startAdding, keyList, chosenConfig, describeWhere, setSide, outlineTarget, boardOutlines, outlineNames, toggleOutline, footprintFiles, moduleFiles} = parts;
    return (
        <>
            {!active && (
                <OpenButton onClick={() => { setActive(true); setNote(null); }}>{t.pcb.edit}</OpenButton>
            )}
            {active && (
                <Card onPointerDown={e => e.stopPropagation()} onMouseLeave={() => { setLit(null); setHoverOutline(null); }}>
                    <CardHead title={t.pcb.title(pcb)} subtitle={source !== pcb ? t.pcb.mirroredFrom(source) : undefined}
                              folded={listFolded} onFold={setListFolded} foldAt="left"
                              actions={<Button $variant="go" onClick={() => { setActive(false); setNote(null); setAdding(null); setChoosingKeys(false); }}>{t.pcb.done}</Button>}/>
                    {!listFolded && <>
                        <CardTabs value={tab} onChange={value => { setTab(value); setAdding(null); setChoosingKeys(false); setNote(null); }}
                                  tabs={(['modules', 'footprints', 'outline'] as const).map(value => ({value, label: t.pcb.tabs[value]}))}/>
                        <div className="body">
                            {/* a new part: named and given its file, then placed with a click (or put on keys) */}
                            {adding && !adding.placing && <>
                                <Field label={t.pcb.name}>
                                    <input autoFocus placeholder={t.pcb.placeholder(adding.tab === 'modules')} value={adding.name}
                                           onChange={e => setAdding({...adding, name: e.target.value})}
                                           onKeyDown={e => e.key === 'Enter' ? startAdding() : e.key === 'Escape' && setAdding(null)}/>
                                </Field>
                                <Field label={t.pcb.file}>
                                    <select value={adding.file} onChange={e => setAdding({...adding, file: e.target.value})} title={adding.file.replace('|', '/')}>
                                        {(adding.tab === 'modules' ? moduleFiles : footprintFiles).map(f =>
                                            <option key={f} value={f}>{f.split('|')[1].split('/').slice(-2).join('/')}</option>)}
                                    </select>
                                </Field>
                                {adding.tab === 'footprints' && (
                                    <Field label={t.pcb.where}>
                                        <select value={adding.onKeys ? 'keys' : 'point'} onChange={e => setAdding({...adding, onKeys: e.target.value === 'keys'})}>
                                            <option value="keys">{t.pcb.onKeys}</option>
                                            <option value="point">{t.pcb.atPoint}</option>
                                        </select>
                                    </Field>
                                )}
                                <Actions>
                                    <Gap/>
                                    <Button onClick={() => setAdding(null)}>{t.pcb.cancel}</Button>
                                    <Button $variant="go" onClick={startAdding}>{adding.tab === 'footprints' && adding.onKeys ? t.pcb.add : t.pcb.place}</Button>
                                </Actions>
                            </>}
                            {adding?.placing && <>
                                <About>{t.pcb.placing(adding.name)}</About>
                                <Actions><Gap/><Button onClick={() => setAdding(null)}>{t.pcb.cancel}</Button></Actions>
                            </>}

                            {!adding && tab === 'modules' && (chosenModule ? <>
                                <Picked name={chosenModule} detail={String(config()?.pcbs?.[source]?.modules?.[chosenModule]?.what?.github?.file ?? '').split('/').pop()}/>
                                {placementFields()}
                                <Tip>{t.pcb.moduleTip}</Tip>
                                <Actions>
                                    <Button onClick={() => { setChosenModule(null); setFields({}); }}>{t.pcb.deselect}</Button>
                                    <Gap/>
                                    <Button $variant="danger" title={t.pcb.deleteModule(chosenModule)} onClick={() => { remove('modules', chosenModule); setChosenModule(null); }}>{t.pcb.delete}</Button>
                                </Actions>
                            </> : <>
                                <About>{t.pcb.modulesAbout}</About>
                                <List>
                                    {modules.map(({module}) => (
                                        <ListRow key={module} onMouseEnter={() => setLit(module)}
                                                 onClick={() => { setChosenModule(module); setFields({}); setNote(null); }}>
                                            <span>{module}</span>
                                            <small>{String(config()?.pcbs?.[source]?.modules?.[module]?.what?.github?.file ?? '').split('/').slice(-2, -1)[0] ?? ''}</small>
                                        </ListRow>
                                    ))}
                                </List>
                                <Actions>
                                    <Button $variant="go" onClick={() => setAdding({tab, name: '', file: moduleFiles[0] ?? '', onKeys: true, placing: false})}>{t.pcb.addModule}</Button>
                                </Actions>
                            </>)}

                            {!adding && tab === 'footprints' && (chosen ? <>
                                <Picked name={chosen} detail={`${String(chosenConfig?.what?.github?.file ?? '').split('/').pop()}, ${describeWhere(chosenConfig?.where)}`}/>
                                <Field label={t.pcb.side}>
                                    <select value={String(chosenConfig?.side ?? 'front').toLowerCase()} onChange={e => setSide(e.target.value)}>
                                        <option value="front">front</option>
                                        <option value="back">back</option>
                                    </select>
                                </Field>
                                {target && placementFields()}
                                <Tip>
                                    {choosingKeys ? t.pcb.choosing(chosen) : t.pcb.footprintTip(followsKeys(chosen))}
                                </Tip>
                                <Actions>
                                    {keyList && typeof keyList !== 'string' && (
                                        <Button $variant={choosingKeys ? 'accent' : 'plain'} onClick={() => setChoosingKeys(!choosingKeys)}>{choosingKeys ? t.pcb.keysChosen : t.pcb.chooseKeys}</Button>
                                    )}
                                    <Button onClick={() => { setChosen(null); setChoosingKeys(false); }}>{t.pcb.deselect}</Button>
                                    <Gap/>
                                    <Button $variant="danger" title={t.pcb.deleteFootprint(chosen)} onClick={() => { remove('footprints', chosen); setChosen(null); }}>{t.pcb.delete}</Button>
                                </Actions>
                            </> : <>
                                <About>{t.pcb.footprintsAbout}</About>
                                <List>
                                    {Object.keys(config()?.pcbs?.[source]?.footprints ?? {}).map(name => (
                                        <ListRow key={name} onMouseEnter={() => setLit(name)}
                                                 onClick={() => { setChosen(name); setChosenInstance(instances.find(i => i.name === name)?.key ?? null); setFields({}); setNote(null); }}>
                                            <span>{name}</span>
                                            <small>{describeWhere(config()?.pcbs?.[source]?.footprints?.[name]?.where)}</small>
                                        </ListRow>
                                    ))}
                                </List>
                                <Actions>
                                    <Button $variant="go" onClick={() => setAdding({tab, name: '', file: footprintFiles[0] ?? '', onKeys: true, placing: false})}>{t.pcb.addFootprint}</Button>
                                </Actions>
                            </>)}

                            {!adding && tab === 'outline' && <>
                                <About>
                                    {t.pcb.edgeAbout(outlineTarget)}
                                    {outlineTarget !== pcb && t.pcb.edgeFrom(pcb, outlineTarget)}
                                    {half === 'source' ? t.pcb.pointAt : ''}
                                </About>
                                <List>
                                    {typeof boardOutlines === 'string' ? <span>{t.reason(boardOutlines)}</span> : outlineNames.map(name => (
                                        <Check key={name} onMouseEnter={() => setHoverOutline(name)}>
                                            <input type="checkbox" checked={boardOutlines.some(e => e.outline === name)} onChange={() => toggleOutline(name)}/>
                                            {name}
                                        </Check>
                                    ))}
                                </List>
                            </>}

                            {moving && moving.kind !== 'turn' && (
                                <Status>{`${moving.kind === 'module' ? moving.module : moving.name}: ${moving.delta.x.toFixed(1)}, ${(-moving.delta.y).toFixed(1)} mm`}</Status>
                            )}
                            {!moving && note && <Status>{note}</Status>}
                        </div>
                    </>}
                </Card>
            )}

        </>
    );
};

export default PartsCard;
