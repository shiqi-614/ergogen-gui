import {useMemo, useState} from "react";
import yaml from "js-yaml";
import {useConfigContext} from "../context/ConfigContext";
import {Button, Dialog, Field} from "../ui";
import {mirrorName} from "./NewCase";
import {AssemblyPart, appendEntry, assemblyLines} from "../utils/layoutEdit";
import {useT} from "../i18n";
import {messageOf} from "../utils/messageOf";

// A new assembly (assemblies.<name>), from the "+" on the project list's Assemblies: a board and the cases
// stacked around it, from the bottom up, the board's top level with one of them; on a split board with the same
// for the other half too, made of the mirrored board and cases. Other 3D models go on it as parts, e.g. a module
// board on standoffs: each at a module of the pcb (turned with it) and a height.

type Props = {
    // the new assembly is shown, by its preview key
    onCreated: (previewKey: string) => void,
    onCancel: () => void,
};

const NewAssembly = ({onCreated, onCancel}: Props): JSX.Element | null => {
    const t = useT();
    const configContext = useConfigContext();
    const text = configContext?.configInput ?? '';
    const config = useMemo(() => {
        try {
            return yaml.load(text) as any;
        } catch (e: unknown) {
            return null;
        }
    }, [text]);
    const pcbs = Object.entries(config?.pcbs ?? {}) as [string, any][];
    const cases = Object.entries(config?.cases ?? {}) as [string, any][];
    const assemblies = Object.values(config?.assemblies ?? {}) as any[];
    const held = new Set(assemblies.map(a => typeof a?.pcb === 'string' ? a.pcb : a?.pcb?.name));
    // the other half's pcb or case: the one mirrored from it, or the one it mirrors
    const counterpart = (entries: [string, any][], name: string) =>
        entries.find(([n, v]) => n !== name && v?.mirror?.from === name)?.[0]
        ?? entries.find(([n]) => n === name)?.[1]?.mirror?.from;

    const [form, setForm] = useState({
        name: '', pcb: pcbs.find(([n]) => !held.has(n))?.[0] ?? pcbs[0]?.[0] ?? '', stack: [] as string[], top: '',
        mirror: false, mirrorName: null as string | null, parts: [] as AssemblyPart[],
    });
    const [note, setNote] = useState<string | null>(null);
    if (!configContext) return null;

    const otherPcb = form.pcb ? counterpart(pcbs, form.pcb) : undefined;
    // the board's modules, a part's place: a mirrored pcb has the ones of the pcb it mirrors
    const ownBoard = config?.pcbs?.[form.pcb]?.mirror?.from ?? form.pcb;
    const modules = Object.keys(config?.pcbs?.[ownBoard]?.modules ?? {});
    const setPart = (index: number, change: Partial<AssemblyPart>) =>
        setForm({...form, parts: form.parts.map((p, i) => i === index ? {...p, ...change} : p)});
    const otherStack = form.stack.map(c => counterpart(cases, c));
    const canMirror = !!otherPcb && otherStack.every(Boolean);
    const other = form.mirrorName ?? (form.name.trim() ? mirrorName(form.name.trim()) : '');
    // the stack is the order the cases are ticked in, from the bottom up
    const toggle = (name: string, on: boolean) => {
        const stack = on ? [...form.stack, name] : form.stack.filter(n => n !== name);
        setForm({...form, stack, top: stack.includes(form.top) ? form.top : ''});
    };

    const create = () => {
        const name = form.name.trim();
        if (!/^[A-Za-z_][\w-]*$/.test(name)) return setNote(t.project.nameRule);
        if (config?.assemblies?.[name]) return setNote(t.project.newAssembly.exists(name));
        if (!form.pcb) return setNote(t.project.newAssembly.noBoard);
        const mirror = form.mirror && canMirror;
        if (mirror && (config?.assemblies?.[other] || other === name || !other)) return setNote(t.project.newAssembly.otherNameOwn);
        const parts = form.parts.map(p => ({name: p.name.trim(), model: p.model.trim(), at_module: p.at_module || undefined, z: p.z?.trim() || undefined}));
        if (parts.some(p => !p.model)) return setNote(t.project.newAssembly.noModel);
        try {
            let next = appendEntry(text, ['assemblies'], name, assemblyLines(form.stack, form.pcb, form.top || undefined, parts));
            if (mirror) {
                const top = form.top ? counterpart(cases, form.top) : undefined;
                next = appendEntry(next, ['assemblies'], other, assemblyLines(otherStack as string[], otherPcb as string, top, parts));
            }
            configContext.setConfigInput(next);
            onCreated(`assemblies.${name}`);
        } catch (err: unknown) {
            setNote(t.project.newAssembly.cantAdd(t.reason(messageOf(err))));
        }
    };

    return (
        <Dialog title={t.project.newAssembly.title} onClose={onCancel}>
            <Field label={t.project.name}>
                <input autoFocus placeholder={t.project.newAssembly.placeholder} value={form.name}
                       onChange={e => setForm({...form, name: e.target.value})} onKeyDown={e => e.key === 'Enter' && create()}/>
            </Field>
            <Field label={t.project.newAssembly.board}>
                <select value={form.pcb} title={t.project.newAssembly.boardTitle} onChange={e => setForm({...form, pcb: e.target.value})}>
                    {pcbs.map(([p]) => <option key={p} value={p}>{p}</option>)}
                </select>
            </Field>
            <Field label={t.project.newAssembly.stack}>
                <div className="controls checks" title={t.project.newAssembly.stackTitle}>
                    {cases.map(([c]) => (
                        <label key={c}>
                            <input type="checkbox" checked={form.stack.includes(c)} onChange={e => toggle(c, e.target.checked)}/> {c}
                            {form.stack.includes(c) && <span className="order">{form.stack.indexOf(c) + 1}</span>}
                        </label>
                    ))}
                </div>
            </Field>
            <div className="hint">{t.project.newAssembly.order(form.stack)}</div>
            <Field label={t.project.newAssembly.level}>
                <select value={form.top} title={t.project.newAssembly.levelTitle} onChange={e => setForm({...form, top: e.target.value})}>
                    <option value="">{t.project.newAssembly.levelBottom}</option>
                    {form.stack.map(c => <option key={c} value={c}>{t.project.newAssembly.levelWith(c)}</option>)}
                </select>
            </Field>
            <Field label={t.project.newAssembly.parts}>
                <div className="controls">
                    <Button title={t.project.newAssembly.partTitle}
                            onClick={() => setForm({...form, parts: [...form.parts, {name: '', model: '', at_module: modules[0] ?? '', z: '0'}]})}>{t.project.newAssembly.part}</Button>
                </div>
            </Field>
            {form.parts.map((part, i) => (
                <div key={i} className="part">
                    <div className="row">
                        <input placeholder={t.project.newAssembly.partName} value={part.name} title={t.project.newAssembly.partNameTitle} onChange={e => setPart(i, {name: e.target.value})}/>
                        <select value={part.at_module ?? ''} title={t.project.newAssembly.atTitle} onChange={e => setPart(i, {at_module: e.target.value})}>
                            <option value="">{t.project.newAssembly.atOrigin}</option>
                            {modules.map(m => <option key={m} value={m}>{t.project.newAssembly.at(m)}</option>)}
                        </select>
                        z <input className="short" value={part.z ?? ''} title={t.project.newAssembly.zTitle} onChange={e => setPart(i, {z: e.target.value})}/>
                        <Button $variant="ghost" title={t.project.newAssembly.leaveOut} onClick={() => setForm({...form, parts: form.parts.filter((_, j) => j !== i)})}>×</Button>
                    </div>
                    <input className="model" placeholder={t.project.newAssembly.model} value={part.model}
                           title={t.project.newAssembly.modelTitle}
                           onChange={e => setPart(i, {model: e.target.value})}/>
                </div>
            ))}
            {canMirror && (
                <Field label={t.project.newAssembly.otherHalf}>
                    <div className="controls">
                        <input type="checkbox" checked={form.mirror} title={t.project.newAssembly.otherHalfTitle(String(otherPcb))}
                               onChange={e => setForm({...form, mirror: e.target.checked})}/>
                        <input value={other} disabled={!form.mirror} title={t.project.newAssembly.otherName} placeholder={t.project.newAssembly.otherPlaceholder}
                               onChange={e => setForm({...form, mirrorName: e.target.value})}/>
                    </div>
                </Field>
            )}
            {note && <div className="note">{note}</div>}
            <div className="buttons">
                <Button onClick={onCancel}>{t.project.cancel}</Button>
                <Button $variant="go" onClick={create}>{t.project.create}</Button>
            </div>
        </Dialog>
    );
};

export default NewAssembly;
