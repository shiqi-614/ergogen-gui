import {useMemo, useState} from "react";
import yaml from "js-yaml";
import {useConfigContext} from "../context/ConfigContext";
import {Button, Dialog, Field} from "../ui";
import {isName} from "../utils/layoutEdit";
import {useT} from "../i18n";

// A new outline (outlines.<name>), from the "+" beside the layout editor's outline menu: a name and how it starts.
// The layout editor makes it, with its keys at hand, and opens it (or starts drawing its points).

export type Template = 'draw' | 'hull' | 'plate-mx' | 'plate-choc';
export const TEMPLATES: Template[] = ['draw', 'hull', 'plate-mx', 'plate-choc'];

// what the layout editor is asked to make: on a mirrored layout, a template covers one half or both
export type OutlineRequest = { name: string, template: Template, both: boolean };

type Props = {
    onCreate: (request: OutlineRequest) => void,
    onCancel: () => void,
};

const NewOutline = ({onCreate, onCancel}: Props): JSX.Element | null => {
    const configContext = useConfigContext();
    const t = useT();
    const text = configContext?.configInput ?? '';
    const config = useMemo(() => {
        try {
            return yaml.load(text) as any;
        } catch (e: unknown) {
            return null;
        }
    }, [text]);
    const mirrors = Object.values((configContext?.results?.points ?? {}) as Record<string, any>).some(p => p?.meta?.mirrored);
    // a split board makes each half's pcb or case with "mirror: from:"; a unibody has both halves on one
    const looksSplit = ['pcbs', 'cases'].some(section =>
        Object.values(config?.[section] ?? {}).some((v: any) => v && typeof v === 'object' && v.mirror?.from));

    const [name, setName] = useState('');
    const [template, setTemplate] = useState<Template>('draw');
    const [both, setBoth] = useState<boolean | null>(null);
    const [note, setNote] = useState<string | null>(null);

    const create = () => {
        const trimmed = name.trim();
        if (!isName(trimmed)) return setNote(t.project.nameRule);
        if (config?.outlines?.[trimmed]) return setNote(t.layout.exists(trimmed));
        onCreate({name: trimmed, template, both: mirrors ? both ?? !looksSplit : true});
    };

    return (
        <Dialog title={t.layout.newOutline.title} onClose={onCancel}>
            <Field label={t.project.name}>
                <input autoFocus placeholder={t.layout.newOutline.placeholder} value={name}
                       onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && create()}/>
            </Field>
            <Field label={t.project.startsAs}>
                <select value={template} onChange={e => setTemplate(e.target.value as Template)} title={t.project.howItStarts}>
                    {TEMPLATES.map(value => <option key={value} value={value}>{t.layout.newOutline.templates[value]}</option>)}
                </select>
            </Field>
            {template === 'draw' && <div className="hint">{t.layout.newOutline.drawHint}</div>}
            {mirrors && template !== 'draw' && (
                <Field label={t.layout.newOutline.covers}>
                    <select value={(both ?? !looksSplit) ? 'both' : 'half'} onChange={e => setBoth(e.target.value === 'both')}
                            title={t.layout.newOutline.coversTitle}>
                        <option value="half">{t.layout.newOutline.half}</option>
                        <option value="both">{t.layout.newOutline.both}</option>
                    </select>
                </Field>
            )}
            {note && <div className="note">{note}</div>}
            <div className="buttons">
                <Button onClick={onCancel}>{t.project.cancel}</Button>
                <Button $variant="go" onClick={create}>{template === 'draw' ? t.layout.newOutline.draw : t.project.create}</Button>
            </div>
        </Dialog>
    );
};

export default NewOutline;
