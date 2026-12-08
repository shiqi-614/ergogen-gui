import {useEffect, useMemo, useState} from "react";
import {useMeasure} from "react-use";
import styled from "styled-components";
import {useConfigContext} from "../context/ConfigContext";
import {Button, Dialog, Field, colors, fontSize, radius} from "../ui";
import {appendEntry, applyEdits, deleteUnit, isPlainNumber, nudge, unitEntries, unitMentions} from "../utils/layoutEdit";
import {useT} from "../i18n";

// The config's units and variables, at the top of the project list: what each is written as, what an expression comes to
// and how often the config uses it. A changed value is written as typed and everything made again, so the preview
// shows what it does; ↑ and ↓ nudge a value by 0.1 (with Shift 1, with Alt 0.01) and keep how it is written.

const List = styled.div`
  margin: 0 0 0.5em 0.35rem;
  font-size: 0.85rem;

  .unit {
    display: grid;
    grid-template-columns: minmax(5rem, 8rem) 1fr 3.6rem 3.4rem 1rem;
    align-items: center;
    gap: 0.4rem;
    padding: 0.1rem 0.25rem;
    border-radius: 0.2rem;
  }

  .unit:hover {
    background: rgba(255, 159, 28, 0.12);
  }

  /* too narrow for a value beside its name: the value gets a line of its own, as wide as the list */
  &.narrow .unit {
    grid-template-columns: minmax(0, 1fr) 3.6rem 3.4rem 1rem;
  }

  &.narrow input {
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .name {
    overflow: hidden;
    font-family: monospace;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .name.documented {
    text-decoration: underline dotted ${colors.muted};
    cursor: help;
  }

  input {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
    padding: 0.1rem 0.35rem;
    border: 1px solid ${colors.fieldBorder};
    border-radius: ${radius.small};
    background: ${colors.field};
    color: ${colors.strong};
    font: inherit;
    font-family: monospace;
  }

  .value, .uses {
    color: ${colors.muted};
    font-size: ${fontSize.small};
    text-align: right;
    white-space: nowrap;
  }

  .uses.unused {
    color: ${colors.warn};
  }

  .group {
    margin: 0.4rem 0 0.15rem 0.25rem;
    color: ${colors.muted};
    font-size: 0.75rem;
    text-transform: uppercase;
  }

  .note {
    margin: 0.3rem 0 0 0.25rem;
    color: ${colors.dangerInk};
  }
`;

const format = (value: unknown) => typeof value === 'number' ? String(Number(value.toFixed(3))) : '?';

// the list's width (px, 25rem) below which a value beside its name would have less than about 7rem
const NARROW = 400;

export const useUnits = () => {
    const text = useConfigContext()?.configInput ?? '';
    return useMemo(() => unitEntries(text), [text]);
};

export const UnitList = (): JSX.Element | null => {
    const t = useT();
    const configContext = useConfigContext();
    const text = configContext?.configInput ?? '';
    const entries = useUnits();
    const values = (configContext?.results?.units ?? {}) as Record<string, number>;
    const [drafts, setDrafts] = useState<Record<string, string | undefined>>({});
    useEffect(() => setDrafts({}), [text]);
    const [note, setNote] = useState<string | null>(null);
    const [list, {width}] = useMeasure<HTMLDivElement>();
    if (!configContext) return null;

    const write = (index: number, value: string) => {
        const site = entries[index].site;
        if (typeof site === 'string') return setNote(t.project.units.cantChange(entries[index].name, site));
        if (value === site.raw) return;
        setNote(null);
        configContext.setConfigInput(applyEdits(text, [{site, value}]));
    };
    const commit = (index: number) => {
        const typed = drafts[entries[index].name]?.trim();
        setDrafts({...drafts, [entries[index].name]: undefined});
        if (typed) write(index, typed);
    };
    const remove = (index: number) => {
        const {name, section} = entries[index];
        const uses = unitMentions(text, name);
        const shown = uses.slice(0, 8).map(u => `  ${u}`).join('\n') + (uses.length > 8 ? `\n  ${t.project.units.more(uses.length - 8)}` : '');
        if (!window.confirm(t.project.units.confirm(`${section}.${name}`) + (uses.length ? `\n${t.project.units.usedBy}\n${shown}` : ''))) return;
        try {
            configContext.setConfigInput(deleteUnit(text, section, name));
        } catch (err: unknown) {
            setNote(t.project.units.cantDelete(name, t.reason(err instanceof Error ? err.message : String(err))));
        }
    };

    return (
        <List ref={list} className={width && width < NARROW ? 'narrow' : undefined}>
            {entries.length === 0 && <div className="group">{t.project.units.none}</div>}
            {entries.map((entry, index) => {
                const uses = unitMentions(text, entry.name);
                const first = index === 0 || entries[index - 1].section !== entry.section;
                return (
                    <div key={`${entry.section}.${entry.name}`}>
                        {first && entries.some(e => e.section === 'variables') && <div className="group">{entry.section}</div>}
                        <div className="unit">
                            <span className={`name${entry.comment ? ' documented' : ''}`} title={entry.comment || entry.name}>{entry.name}</span>
                            <input value={drafts[entry.name] ?? entry.raw} aria-label={entry.name} disabled={typeof entry.site === 'string'}
                                   title={typeof entry.site === 'string' ? entry.site : t.project.units.nudge}
                                   onChange={e => setDrafts({...drafts, [entry.name]: e.target.value})}
                                   onBlur={() => commit(index)}
                                   onKeyDown={e => {
                                       if (e.key === 'Enter') commit(index);
                                       else if (e.key === 'Escape') setDrafts({...drafts, [entry.name]: undefined});
                                       else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                           e.preventDefault();
                                           const step = (e.shiftKey ? 1 : e.altKey ? 0.01 : 0.1) * (e.key === 'ArrowUp' ? 1 : -1);
                                           write(index, nudge(drafts[entry.name] ?? entry.raw, step, values));
                                           setDrafts({...drafts, [entry.name]: undefined});
                                       }
                                   }}/>
                            {/* what an expression comes to; a plain number is that already */}
                            <span className="value" title={t.project.units.value}>{isPlainNumber(entry.raw) ? '' : `= ${format(values[entry.name])}`}</span>
                            <span className={`uses${uses.length ? '' : ' unused'}`} title={uses.length ? uses.join('\n') : t.project.units.unused}>{t.project.units.uses(uses.length)}</span>
                            <Button $variant="ghost" title={t.project.remove(entry.name)} onClick={() => remove(index)}>×</Button>
                        </div>
                    </div>
                );
            })}
            {note && <div className="note">{note}</div>}
        </List>
    );
};

type NewProps = { onClose: () => void };

// a new unit, at the end of the units (where it can use all the others)
export const NewUnit = ({onClose}: NewProps): JSX.Element | null => {
    const t = useT();
    const configContext = useConfigContext();
    const entries = useUnits();
    const [name, setName] = useState('');
    const [value, setValue] = useState('');
    const [note, setNote] = useState<string | null>(null);
    if (!configContext) return null;
    const create = () => {
        const n = name.trim(), v = value.trim();
        if (!/^[A-Za-z_$][\w$]*$/.test(n)) return setNote(t.project.newUnit.nameRule);
        if (entries.some(e => e.name === n)) return setNote(t.project.newUnit.exists(n));
        if (!v) return setNote(t.project.newUnit.noValue);
        try {
            configContext.setConfigInput(appendEntry(configContext.configInput ?? '', ['units'], n, [], v));
            onClose();
        } catch (err: unknown) {
            setNote(t.project.newUnit.cantAdd(t.reason(err instanceof Error ? err.message : String(err))));
        }
    };
    return (
        <Dialog title={t.project.newUnit.title} onClose={onClose}>
            <Field label={t.project.name}>
                <input autoFocus placeholder={t.project.newUnit.placeholder} value={name} onChange={e => setName(e.target.value)}
                       onKeyDown={e => e.key === 'Enter' && create()}/>
            </Field>
            <Field label={t.project.newUnit.value}>
                <input placeholder={t.project.newUnit.valuePlaceholder} value={value} onChange={e => setValue(e.target.value)}
                       onKeyDown={e => e.key === 'Enter' && create()}/>
            </Field>
            <div className="hint">{t.project.newUnit.hint}</div>
            {note && <div className="note">{note}</div>}
            <div className="buttons">
                <Button onClick={onClose}>{t.project.cancel}</Button>
                <Button $variant="go" onClick={create}>{t.project.create}</Button>
            </div>
        </Dialog>
    );
};
