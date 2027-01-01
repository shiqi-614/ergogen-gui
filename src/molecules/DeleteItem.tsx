import {useState} from "react";
import {useConfigContext} from "../context/ConfigContext";
import {Button, Dialog, Field} from "../ui";
import {caseReferences, deleteCase, deleteEntry, deleteOutline, deletePcb, outlineReferences, pcbReferences} from "../utils/layoutEdit";
import {Msg, useT} from "../i18n";
import {messageOf} from "../utils/messageOf";

// Deleting an outline, a pcb, a case or an assembly, from its row in the project list: what goes with it, and a
// dialog to say yes to first. The editor's undo brings it all back.

export type Deletable = 'outline' | 'PCB' | 'case' | 'assembly';

// what else the config loses with it, and the text without it all
export const deletion = (text: string, kind: Deletable, name: string): { uses: Msg[], apply: () => string } => {
    if (kind === 'outline') {
        return {uses: outlineReferences(text, name).map(r => () => r.label), apply: () => deleteOutline(text, name, true)};
    }
    if (kind === 'case') {
        const refs = caseReferences(text, name);
        return {
            uses: [
                ...refs.mirrors.map((m): Msg => t => t.project.confirmDelete.mirroredCase(m)),
                ...refs.stacks.map((a): Msg => t => t.project.confirmDelete.stackLayer(a)),
                ...refs.parts.map((p): Msg => t => t.project.confirmDelete.casePart(p.split('.')[1], p.split('.')[0])),
            ],
            apply: () => deleteCase(text, name, true),
        };
    }
    if (kind === 'PCB') {
        const {mirrors, assemblies} = pcbReferences(text, name);
        return {
            uses: [...mirrors.map((m): Msg => t => t.project.confirmDelete.mirroredPcb(m)), ...assemblies.map((a): Msg => t => t.project.confirmDelete.assembly(a))],
            apply: () => deletePcb(text, name),
        };
    }
    return {uses: [], apply: () => deleteEntry(text, ['assemblies'], name)};
};

type Props = {
    kind: Deletable,
    name: string,
    onDone: (deleted: boolean) => void,
};

export const ConfirmDelete = ({kind, name, onDone}: Props): JSX.Element | null => {
    const t = useT();
    const configContext = useConfigContext();
    const [note, setNote] = useState<string | null>(null);
    if (!configContext) return null;
    const {uses, apply} = deletion(configContext.configInput ?? '', kind, name);
    const remove = () => {
        try {
            configContext.setConfigInput(apply());
            onDone(true);
        } catch (err: unknown) {
            setNote(t.project.confirmDelete.cantDelete(t.reason(messageOf(err))));
        }
    };
    return (
        <Dialog title={t.project.confirmDelete.title(kind, name)} onClose={() => onDone(false)}>
            {uses.length > 0
                ? <>
                    <div className="message">{t.project.confirmDelete.goes}</div>
                    <ul className="uses">{uses.map(use => use(t)).map(u => <li key={u}>{u}</li>)}</ul>
                </>
                : <div className="message">{kind === 'assembly' ? t.project.confirmDelete.stays : t.project.confirmDelete.alone}</div>}
            <div className="hint-plain">{t.project.confirmDelete.undo}</div>
            {note && <div className="note">{note}</div>}
            <div className="buttons">
                <Button onClick={() => onDone(false)}>{t.project.cancel}</Button>
                <Button $variant="destructive" autoFocus onClick={remove}>{t.project.confirmDelete.delete}</Button>
            </div>
        </Dialog>
    );
};
