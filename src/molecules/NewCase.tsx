import {useMemo, useState} from "react";
import yaml from "js-yaml";
import {useConfigContext} from "../context/ConfigContext";
import {Button, Dialog, Field} from "../ui";
import {appendEntry, caseLines, insertIntoStack, mirrorCaseLines} from "../utils/layoutEdit";
import {useT} from "../i18n";
import {messageOf} from "../utils/messageOf";

// A new case (cases.<name>), from the "+" on the project list's Cases: a copy of another case's parts, or an
// outline extruded; on a split board with a mirrored case for the other half too; and put into an assembly's
// stack above one of its layers (the mirrored one into the other half's assembly, above the same layer's mirror).

type Props = {
    // the new case is shown, by its preview key (cases.<name>.stl)
    onCreated: (previewKey: string) => void,
    onCancel: () => void,
};

// the other half's name for a case, a pcb or an assembly: right_x is left_x, x_right is x_left (and the other way
// round), others get _mirrored
export const mirrorName = (name: string) => {
    const swap = (side: string) => side === 'right' ? 'left' : 'right';
    if (/^(right|left)_/.test(name)) return name.replace(/^(right|left)_/, (_, side) => `${swap(side)}_`);
    if (/_(right|left)$/.test(name)) return name.replace(/_(right|left)$/, (_, side) => `_${swap(side)}`);
    return `${name}_mirrored`;
};

const NewCase = ({onCreated, onCancel}: Props): JSX.Element | null => {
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
    const cases = Object.entries(config?.cases ?? {}) as [string, any][];
    // cases with parts of their own, to copy; the mirrored ones are made of those
    const ownCases = cases.filter(([, c]) => !c?.mirror).map(([n]) => n);
    const outlines = Object.keys(config?.outlines ?? {});
    const assemblies = Object.entries(config?.assemblies ?? {}) as [string, any][];
    const split = cases.some(([, c]) => c?.mirror?.from);

    const [form, setForm] = useState(() => {
        // at the top of the first assembly's stack
        const stack: any[] = assemblies[0]?.[1]?.stack ?? [];
        const top = stack.length ? String(typeof stack[stack.length - 1] === 'string' ? stack[stack.length - 1] : stack[stack.length - 1]?.name) : '';
        return {
            name: '', start: 'copy' as 'copy' | 'outline', copy: ownCases[0] ?? '', outline: outlines[0] ?? '', thick: '3',
            mirror: split, mirrorName: null as string | null, assembly: assemblies[0]?.[0] ?? '', above: top,
        };
    });
    const [note, setNote] = useState<string | null>(null);

    if (!configContext) return null;

    const stackOf = (assembly: string): string[] => ((config?.assemblies?.[assembly]?.stack ?? []) as any[])
        .map(e => typeof e === 'string' ? e : String(e?.name));
    const other = form.mirrorName ?? (form.name.trim() ? mirrorName(form.name.trim()) : '');

    const create = () => {
        const name = form.name.trim();
        if (!/^[A-Za-z_][\w-]*$/.test(name)) return setNote(t.project.nameRule);
        if (config?.cases?.[name]) return setNote(t.project.newCase.exists(name));
        if (form.mirror && (config?.cases?.[other] || other === name)) return setNote(t.project.newCase.exists(other));
        try {
            const lines = form.start === 'copy'
                ? caseLines(text, form.copy)
                : ['- what: outline', `  name: ${form.outline}`, `  extrude: ${form.thick.trim() || '3'}`];
            let next = appendEntry(text, ['cases'], name, lines);
            if (form.mirror) next = appendEntry(next, ['cases'], other, mirrorCaseLines(name));
            if (form.assembly) {
                // above the layer picked, or at the bottom
                const stack = stackOf(form.assembly);
                const at = form.above ? stack.indexOf(form.above) + 1 : 0;
                next = insertIntoStack(next, form.assembly, name, at);
                if (form.mirror && form.above) {
                    // the mirrored case goes into the stack that has the picked layer's mirror, above it
                    const mirrorOfAbove = cases.find(([, c]) => c?.mirror?.from === form.above)?.[0];
                    const into = assemblies.find(([a]) => a !== form.assembly && mirrorOfAbove && stackOf(a).includes(mirrorOfAbove))?.[0];
                    if (into && mirrorOfAbove) next = insertIntoStack(next, into, other, stackOf(into).indexOf(mirrorOfAbove) + 1);
                }
            }
            configContext.setConfigInput(next);
            onCreated(`cases.${name}.stl`);
        } catch (err: unknown) {
            setNote(t.project.newCase.cantAdd(t.reason(messageOf(err))));
        }
    };

    return (
        <Dialog title={t.project.newCase.title} onClose={onCancel}>
            <Field label={t.project.name}>
                <input autoFocus placeholder={t.project.newCase.placeholder} value={form.name}
                       onChange={e => setForm({...form, name: e.target.value})} onKeyDown={e => e.key === 'Enter' && create()}/>
            </Field>
            <Field label={t.project.startsAs}>
                <div className="controls">
                    <select value={form.start} title={t.project.howItStarts} onChange={e => setForm({...form, start: e.target.value as 'copy' | 'outline'})}>
                        <option value="copy">{t.project.newCase.copy}</option>
                        <option value="outline">{t.project.newCase.outline}</option>
                    </select>
                </div>
            </Field>
            {form.start === 'copy'
                ? <Field label={t.project.newCase.case}>
                    <select value={form.copy} onChange={e => setForm({...form, copy: e.target.value})} title={t.project.newCase.caseTitle}>
                        {ownCases.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </Field>
                : <div className="field">
                    <span>{t.project.newCase.outlineLabel}</span>
                    <div className="controls">
                        <select value={form.outline} onChange={e => setForm({...form, outline: e.target.value})} title={t.project.newCase.outlineTitle}>
                            {outlines.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                        <input className="short" value={form.thick} title={t.project.newCase.thickTitle} onChange={e => setForm({...form, thick: e.target.value})}/> mm
                    </div>
                </div>}
            <Field label={t.project.mirrored}>
                <div className="controls">
                    <input type="checkbox" checked={form.mirror} title={t.project.newCase.mirrorTitle}
                           onChange={e => setForm({...form, mirror: e.target.checked})}/>
                    <input value={other} disabled={!form.mirror} title={t.project.newCase.mirroredTitle} placeholder={t.project.mirroredName}
                           onChange={e => setForm({...form, mirrorName: e.target.value})}/>
                </div>
            </Field>
            {assemblies.length > 0 && (
                <Field label={t.project.newCase.assembly}>
                    <div className="controls">
                        <select value={form.assembly} onChange={e => {
                            const stack = stackOf(e.target.value);
                            setForm({...form, assembly: e.target.value, above: stack[stack.length - 1] ?? ''});
                        }}>
                            <option value="">{t.project.newCase.noAssembly}</option>
                            {assemblies.map(([a]) => <option key={a} value={a}>{a}</option>)}
                        </select>
                        {form.assembly && (
                            <select value={form.above} onChange={e => setForm({...form, above: e.target.value})} title={t.project.newCase.aboveTitle}>
                                <option value="">{t.project.newCase.bottom}</option>
                                {stackOf(form.assembly).map(l => <option key={l} value={l}>{t.project.newCase.above(l)}</option>)}
                            </select>
                        )}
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

export default NewCase;
