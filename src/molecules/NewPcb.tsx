import {useMemo, useState} from "react";
import yaml from "js-yaml";
import {useConfigContext} from "../context/ConfigContext";
import {Button, Dialog, Field} from "../ui";
import {mirrorName} from "./NewCase";
import {appendEntry, entryLines, mirrorCaseLines} from "../utils/layoutEdit";
import {useT} from "../i18n";
import {messageOf} from "../utils/messageOf";

// A new pcb (pcbs.<name>), from the "+" on the project list's PCBs: a copy of another pcb (its outlines,
// footprints and modules), or an empty board whose edge is an outline; on a split board with a mirrored pcb for
// the other half too.

type Props = {
    // the new pcb is shown, by its preview key
    onCreated: (previewKey: string) => void,
    onCancel: () => void,
};

const NewPcb = ({onCreated, onCancel}: Props): JSX.Element | null => {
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
    // pcbs with footprints of their own, to copy; the mirrored ones are made of those
    const ownPcbs = pcbs.filter(([, p]) => !p?.mirror).map(([n]) => n);
    const outlines = Object.keys(config?.outlines ?? {});
    const split = pcbs.some(([, p]) => p?.mirror?.from);

    const [form, setForm] = useState({
        name: '', start: (ownPcbs.length ? 'copy' : 'empty') as 'copy' | 'empty', copy: ownPcbs[0] ?? '',
        outline: outlines.includes('board') ? 'board' : outlines[0] ?? '', mirror: split, mirrorName: null as string | null,
    });
    const [note, setNote] = useState<string | null>(null);
    if (!configContext) return null;
    const other = form.mirrorName ?? (form.name.trim() ? mirrorName(form.name.trim()) : '');

    const create = () => {
        const name = form.name.trim();
        if (!/^[A-Za-z_][\w-]*$/.test(name)) return setNote(t.project.nameRule);
        if (config?.pcbs?.[name]) return setNote(t.project.newPcb.exists(name));
        if (form.mirror && (config?.pcbs?.[other] || other === name || !other)) return setNote(t.project.newPcb.mirrorName);
        if (form.start === 'empty' && !form.outline) return setNote(t.project.newPcb.noEdge);
        try {
            const lines = form.start === 'copy' ? entryLines(text, 'pcbs', form.copy) : ['outlines:', '  edge:', `    outline: ${form.outline}`];
            let next = appendEntry(text, ['pcbs'], name, lines);
            if (form.mirror) next = appendEntry(next, ['pcbs'], other, mirrorCaseLines(name));
            configContext.setConfigInput(next);
            onCreated(`pcbs.${name}.preview.kicad_pcb`);
        } catch (err: unknown) {
            setNote(t.project.newPcb.cantAdd(t.reason(messageOf(err))));
        }
    };

    return (
        <Dialog title={t.project.newPcb.title} onClose={onCancel}>
            <Field label={t.project.name}>
                <input autoFocus placeholder={t.project.newPcb.placeholder} value={form.name}
                       onChange={e => setForm({...form, name: e.target.value})} onKeyDown={e => e.key === 'Enter' && create()}/>
            </Field>
            <Field label={t.project.startsAs}>
                <select value={form.start} title={t.project.howItStarts} onChange={e => setForm({...form, start: e.target.value as 'copy' | 'empty'})}>
                    {ownPcbs.length > 0 && <option value="copy">{t.project.newPcb.copy}</option>}
                    <option value="empty">{t.project.newPcb.empty}</option>
                </select>
            </Field>
            {form.start === 'copy'
                ? <Field label={t.project.newPcb.pcb}>
                    <select value={form.copy} title={t.project.newPcb.pcbTitle}
                            onChange={e => setForm({...form, copy: e.target.value})}>
                        {ownPcbs.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                </Field>
                : <Field label={t.project.newPcb.edge}>
                    <select value={form.outline} title={t.project.newPcb.edgeTitle} onChange={e => setForm({...form, outline: e.target.value})}>
                        {outlines.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                </Field>}
            <Field label={t.project.mirrored}>
                <div className="controls">
                    <input type="checkbox" checked={form.mirror} title={t.project.newPcb.mirrorTitle}
                           onChange={e => setForm({...form, mirror: e.target.checked})}/>
                    <input value={other} disabled={!form.mirror} title={t.project.newPcb.mirroredTitle} placeholder={t.project.mirroredName}
                           onChange={e => setForm({...form, mirrorName: e.target.value})}/>
                </div>
            </Field>
            {note && <div className="note">{note}</div>}
            <div className="buttons">
                <Button onClick={onCancel}>{t.project.cancel}</Button>
                <Button $variant="go" onClick={create}>{t.project.create}</Button>
            </div>
        </Dialog>
    );
};

export default NewPcb;
