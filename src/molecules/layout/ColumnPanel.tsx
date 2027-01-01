import React, {ReactNode, useEffect, useMemo, useState} from "react";
import yaml from "js-yaml";
import {
    ATTRS, AnchorShift, Attr, Edit, KeyAttr, Net, addMirror, addZone, applyEdits, deleteColumn, deleteMirror, deleteRow, deleteZone,
    findAnchorShift, findChildValue, findKeySite, findRowSite, findSite, findValue, insertEntry,
    isName, keyMentions, nextName, parseLength, splitShift,
} from "../../utils/layoutEdit";
import {Column, Meta, Site, Units, columnSites, editableLength, format, keepRest, netsOf} from "./geometry";
import {NET_COLORS} from "./styles";
import styled from "styled-components";
import {About, Actions, Button, CardHead, CardShell, CardTabs, Check, Chips, Field, Gap, Section, Status} from "../../ui";
import {Dialog} from "../../ui";
import {useT} from "../../i18n";
import {messageOf} from "../../utils/messageOf";

const UNITS: Record<Attr, string> = {stagger: 'mm', spread: 'mm', splay: '°'};

type PanelProps = {
    column: Column,
    text: string,
    units: Units,
    effective?: Record<Attr, number>,
    next?: { col: string, effective: Record<Attr, number> },
    onCommit: (text: string) => void,
    // folded down to its title
    folded: boolean,
    onFold: (folded: boolean) => void,
    // the names of the zone's keys in a column, a row, or both (the mirrored ones too)
    keysOf: (col?: string, row?: string) => string[],
    // the column picked after one is added or deleted
    onSelect: (column: Column | null) => void,
    // the picked key, as ergogen made it: what its settings come to
    keyMeta?: Meta,
    // the tab shown, for the layout to light what it edits
    onTab?: (tab: Tab) => void,
    // every key of the board, by zone (the source half's names), for a zone's anchor and the mirror's
    boardKeys?: { zone: string, name: string }[],
    // the keys of the picked key's board at both its row_net and its column_net (netMarks)
    clashes?: string[],
};

// What the panel shows: the picked key's own settings, its column's, its row's or its zone's, or the matrix nets of
// the key, its column and its row. The tab picked stays from key to key.
export type Tab = 'key' | 'column' | 'row' | 'zone' | 'nets';
const TABS: Tab[] = ['key', 'column', 'row', 'zone', 'nets'];
let lastTab: Tab = 'column';

// at the layout editor's top right
const Card = styled(CardShell)`
  top: 0.75rem;
  right: 0.75rem;
  width: 16rem;
`;

// after a net's box, the colour its keys have on the board
const Swatch = styled.span<{ $color: string }>`
  display: block;
  width: 0.7rem;
  height: 0.7rem;
  border: 1px solid ${p => p.$color};
  border-radius: 0.15rem;
  background: ${p => p.$color}59;
`;

const rawOf = (site: Site) => typeof site === 'string' ? '' : site.raw ?? '';
const reason = (site: Site) => typeof site === 'string' && site;

// a tab's box: a label, the box, and the unit after it (the panel's field, which keeps what is typed in it)
type FieldOf = (label: string, key: string, value: string, placeholder: string, disabled: string | false,
                commit: () => void, unit?: ReactNode, title?: string) => JSX.Element;

// The picked key's own settings: its size, rotation and shift, and hiding it
const KeyTab = ({mirrored, keySites, keyMeta, shiftRaw, field, commitKey, commitShift, onHide}: {
    mirrored: boolean, keySites: Record<KeyAttr, Site>, keyMeta?: Meta, shiftRaw: [string, string] | null, field: FieldOf,
    commitKey: (attr: KeyAttr) => void, commitShift: () => void, onHide: () => void,
}) => {
    const t = useT();
    return <>
        <About>{t.column.keyAbout(mirrored)}</About>
        {field(t.column.width, 'key.width', rawOf(keySites.width), keyMeta ? format(keyMeta.width) : '', reason(keySites.width), () => commitKey('width'), 'mm')}
        {field(t.column.height, 'key.height', rawOf(keySites.height), keyMeta ? format(keyMeta.height) : '', reason(keySites.height), () => commitKey('height'), 'mm')}
        {field(t.column.rotate, 'key.rotate', rawOf(keySites.rotate), keyMeta ? format(keyMeta.rotate) : '', reason(keySites.rotate), () => commitKey('rotate'), '°')}
        {(['X', 'Y'] as const).map((axis, i) => field(t.column.shift(axis), `key.shift${axis}`, shiftRaw?.[i] ?? '',
            keyMeta ? format(keyMeta.shift?.[i] ?? 0) : '0', reason(keySites.shift), commitShift, 'mm', t.column.keyFrame))}
        <Actions>
            <Gap/>
            <Button $variant="danger" title={t.column.hideTitle} onClick={onHide}>{t.column.hide}</Button>
        </Actions>
    </>;
};

// The column's stagger, spread and splay, the keys of it that are skipped (to bring back), and adding and deleting
// columns
const ColumnTab = ({col, sites, effective, hidden, field, commitAttr, onBringBack, addColumn, removeColumn}: {
    col: string, sites: Record<Attr, Site>, effective?: Record<Attr, number>, hidden: string[], field: FieldOf,
    commitAttr: (attr: Attr) => void, onBringBack: (row: string) => void, addColumn: (right: boolean) => void, removeColumn: () => void,
}) => {
    const t = useT();
    return <>
        {ATTRS.map(attr => field(t.column.attrs[attr], attr, rawOf(sites[attr]),
            effective ? format(effective[attr]) : '', reason(sites[attr]), () => commitAttr(attr), UNITS[attr]))}
        {hidden.length > 0 && (
            <Chips>
                {t.column.hidden}
                {hidden.map(row => (
                    <Button key={row} title={t.column.bringBack(row)} onClick={() => onBringBack(row)}>{row} ↺</Button>
                ))}
            </Chips>
        )}
        <Actions>
            <Button title={t.column.leftTitle} onClick={() => addColumn(false)}>{t.column.left}</Button>
            <Button title={t.column.rightTitle} onClick={() => addColumn(true)}>{t.column.right}</Button>
            <Gap/>
            <Button $variant="danger" title={t.column.deleteColumn(col)} onClick={removeColumn}>{t.column.delete}</Button>
        </Actions>
    </>;
};

// Adding a row above the picked one or below, and deleting it
const RowTab = ({row, zone, addRow, removeRow}: { row: string, zone: string, addRow: (above: boolean) => void, removeRow: () => void }) => {
    const t = useT();
    return <>
        <About>{t.column.rowAbout(row, zone)}</About>
        <Actions>
            <Button title={t.column.aboveTitle} onClick={() => addRow(true)}>{t.column.above}</Button>
            <Button title={t.column.belowTitle} onClick={() => addRow(false)}>{t.column.below}</Button>
            <Gap/>
            <Button $variant="danger" title={t.column.deleteRow(row)} onClick={removeRow}>{t.column.delete}</Button>
        </Actions>
    </>;
};

// Where the zone starts and how it turns, adding and deleting zones, and the board's mirror
const ZoneTab = ({zone, zoneSites, anchor, anchorKeys, mirrored, boardKeys, field, setSite, commitDraft, commitAnchor, onAddZone, removeZone,
                     toggleMirror}: {
    zone: string,
    zoneSites: { ref: Site, anchorRotate: Site, rotate: Site, mirrorRef: Site | null, mirrorDistance: Site | null },
    anchor: AnchorShift | string, anchorKeys: string[], mirrored: boolean, boardKeys: { zone: string, name: string }[], field: FieldOf,
    setSite: (site: Site | null, value: string, what: string) => void, commitDraft: (key: string, site: Site | null, what: string) => void,
    commitAnchor: () => void, onAddZone: () => void, removeZone: () => void, toggleMirror: (on: boolean) => void,
}) => {
    const t = useT();
    return <>
        <About>{t.column.zoneAbout(zone)}</About>
        <Field label={t.column.fromKey} title={t.column.fromKeyTitle}>
            <select value={rawOf(zoneSites.ref)} disabled={typeof zoneSites.ref === 'string'}
                    onChange={e => e.target.value && setSite(zoneSites.ref, e.target.value, t.column.sets.anchorKey)}>
                {!rawOf(zoneSites.ref) && <option value="">{t.column.origin}</option>}
                {rawOf(zoneSites.ref) && !anchorKeys.includes(rawOf(zoneSites.ref)) && <option value={rawOf(zoneSites.ref)}>{rawOf(zoneSites.ref)}</option>}
                {anchorKeys.map(k => <option key={k} value={k}>{k}</option>)}
            </select>
        </Field>
        {(['X', 'Y'] as const).map((axis, i) => field(t.column.shift(axis), `anchor${axis}`,
            typeof anchor === 'string' ? '' : anchor.raw[i] ?? '', '0', typeof anchor === 'string' && anchor, commitAnchor, 'mm'))}
        {field(t.column.turn, 'zone.anchorRotate', rawOf(zoneSites.anchorRotate), '0', reason(zoneSites.anchorRotate),
            () => commitDraft('zone.anchorRotate', zoneSites.anchorRotate, t.column.sets.anchorRotate), '°', t.column.turnTitle)}
        {field(t.column.rotate, 'zone.rotate', rawOf(zoneSites.rotate), '0', reason(zoneSites.rotate),
            () => commitDraft('zone.rotate', zoneSites.rotate, t.column.sets.zoneRotate), '°', t.column.zoneRotateTitle)}
        <Actions>
            <Button title={t.column.addZoneTitle} onClick={onAddZone}>{t.column.addZone}</Button>
            <Gap/>
            <Button $variant="danger" title={t.column.deleteZone(zone)} onClick={removeZone}>{t.column.delete}</Button>
        </Actions>
        <Section>{t.column.mirror}</Section>
        <Check className="check">
            <input type="checkbox" checked={mirrored} onChange={e => toggleMirror(e.target.checked)}/>
            {mirrored ? t.column.isMirrored : t.column.mirrorIt}
        </Check>
        {mirrored && <>
            <Field label={t.column.axisKey} title={t.column.axisKeyTitle}>
                <select value={rawOf(zoneSites.mirrorRef)} disabled={typeof zoneSites.mirrorRef === 'string'}
                        onChange={e => e.target.value && setSite(zoneSites.mirrorRef, e.target.value, t.column.sets.mirrorKey)}>
                    {rawOf(zoneSites.mirrorRef) && !boardKeys.some(k => k.name === rawOf(zoneSites.mirrorRef)) &&
                        <option value={rawOf(zoneSites.mirrorRef)}>{rawOf(zoneSites.mirrorRef)}</option>}
                    {boardKeys.map(k => <option key={k.name} value={k.name}>{k.name}</option>)}
                </select>
            </Field>
            {field(t.column.distance, 'mirror.distance', rawOf(zoneSites.mirrorDistance), '0', reason(zoneSites.mirrorDistance),
                () => commitDraft('mirror.distance', zoneSites.mirrorDistance, t.column.sets.mirrorDistance), 'mm', t.column.distanceTitle)}
        </>}
    </>;
};

// The picked key's matrix nets, and those of every key of its column and of its row
const NetsTab = ({col, row, zone, isZoneRow, keySites, nets, clashes, columnNet, rowNet, field, commitKey, commitDraft}: {
    col: string, row: string, zone: string, isZoneRow: boolean, keySites: Record<KeyAttr, Site>, nets?: Record<Net, string>,
    clashes: string[], columnNet: Site, rowNet: Site, field: FieldOf, commitKey: (attr: KeyAttr) => void,
    commitDraft: (key: string, site: Site | null, what: string) => void,
}) => {
    const t = useT();
    return <>
        <About>{t.column.netsAbout}</About>
        {(['row_net', 'column_net'] as Net[]).map(net =>
            field(net, `key.${net}`, rawOf(keySites[net]), nets?.[net] ?? '', reason(keySites[net]), () => commitKey(net),
                <Swatch $color={NET_COLORS[net]} title={t.column.netColour(net)}/>))}
        {clashes.length > 0 && nets && (
            <Status>{t.column.clash(nets.row_net, nets.column_net, clashes.join(', '))}</Status>
        )}
        <Section>{t.column.columnKeys(col)}</Section>
        {field('column_net', 'column_net', rawOf(columnNet), col, reason(columnNet),
            () => commitDraft('column_net', columnNet, t.column.sets.columnNet))}
        {isZoneRow && <>
            <Section>{t.column.rowKeys(row, zone)}</Section>
            {field('row_net', 'row_net', rawOf(rowNet), row, reason(rowNet),
                () => commitDraft('row_net', rowNet, t.column.sets.rowNet))}
        </>}
    </>;
};

type NewZone = { name: string, ref: string, x: string, y: string };

// A new zone: its name, the key it starts from and the shift from there
const NewZoneDialog = ({newZone, boardKeys, note, onChange, onCreate, onClose}: {
    newZone: NewZone, boardKeys: { zone: string, name: string }[], note: string | null,
    onChange: (zone: NewZone) => void, onCreate: () => void, onClose: () => void,
}) => {
    const t = useT();
    return (
        <Dialog title={t.column.newZone} onClose={onClose}>
            <Field label={t.project.name}>
                <input autoFocus value={newZone.name} onChange={e => onChange({...newZone, name: e.target.value})}
                       onKeyDown={e => e.key === 'Enter' && onCreate()}/>
            </Field>
            <Field label={t.column.startsAt}>
                <select value={newZone.ref} onChange={e => onChange({...newZone, ref: e.target.value})}>
                    {boardKeys.map(k => <option key={k.name} value={k.name}>{k.name}</option>)}
                </select>
            </Field>
            <Field label={t.column.shiftLabel} unit="mm">
                <div className="controls">
                    x <input className="short" value={newZone.x} onChange={e => onChange({...newZone, x: e.target.value})}/>
                    y <input className="short" value={newZone.y} onChange={e => onChange({...newZone, y: e.target.value})}/>
                </div>
            </Field>
            <div className="hint">{t.column.newZoneHint}</div>
            {note && <div className="note">{note}</div>}
            <div className="buttons">
                <Button onClick={onClose}>{t.project.cancel}</Button>
                <Button $variant="go" onClick={onCreate}>{t.project.create}</Button>
            </div>
        </Dialog>
    );
};

const ColumnPanel = ({column, text, units, effective, next, onCommit, folded, onFold, keysOf, onSelect, keyMeta, onTab, boardKeys = [], clashes = []}: PanelProps) => {
    const t = useT();
    const sites = useMemo(() => columnSites(text, column.zone, column.col), [text, column.zone, column.col]);
    const nextSites = useMemo(() => next && columnSites(text, column.zone, next.col), [text, column.zone, next]);
    const anchor = useMemo(() => findAnchorShift(text, column.zone), [text, column.zone]);
    const [drafts, setDrafts] = useState<Record<string, string | undefined>>({});
    useEffect(() => setDrafts({}), [text, column.zone, column.col]);

    const commitAttr = (attr: Attr) => {
        const draft = drafts[attr]?.trim();
        const site = sites[attr];
        if (draft === undefined || typeof site === 'string') return;
        if (draft === '' || draft === (site.raw ?? '')) {
            setDrafts({...drafts, [attr]: undefined});
            return;
        }
        const edits: Edit[] = [{site, value: draft}];
        // like a drag, a new stagger or spread leaves the columns after this one where they are
        const typed = attr !== 'splay' && parseLength(draft, units);
        const nextSite = nextSites && editableLength(nextSites[attr], units);
        if (typed && effective && next && nextSite && typeof nextSite !== 'string') {
            const change = typed.mm - effective[attr];
            edits.push(keepRest(nextSite, next.effective[attr], change));
        }
        onCommit(applyEdits(text, edits));
    };

    const commitAnchor = () => {
        if (typeof anchor === 'string') return;
        const x = drafts.anchorX?.trim() ?? anchor.raw[0] ?? '0';
        const y = drafts.anchorY?.trim() ?? anchor.raw[1] ?? '0';
        if (x === (anchor.raw[0] ?? '0') && y === (anchor.raw[1] ?? '0')) return;
        onCommit(applyEdits(text, anchor.edits(x || '0', y || '0')));
    };

    // the zone's columns and rows, in the config's order: columns left to right, rows bottom up
    const zone = useMemo(() => {
        try {
            const points = (yaml.load(text) as any)?.points;
            const z = points?.zones?.[column.zone];
            // a row written dotted (bottom.shift: …) is row bottom
            const rows = Array.from(new Set(Object.keys(z?.rows ?? {}).map(row => row.split('.')[0])));
            return {columns: Object.keys(z?.columns ?? {}), rows, zones: Object.keys(points?.zones ?? {}),
                mirrored: points?.mirror !== undefined && points?.mirror !== null};
        } catch (e: unknown) {
            return {columns: [], rows: [], zones: [], mirrored: false};
        }
    }, [text, column.zone]);
    // where the zone starts and how it turns, and the whole board's mirror
    const zonePathOf = ['points', 'zones', column.zone];
    const zoneSites = useMemo(() => ({
        ref: findChildValue(text, zonePathOf, 'anchor', 'ref'),
        anchorRotate: findChildValue(text, zonePathOf, 'anchor', 'rotate'),
        rotate: findValue(text, zonePathOf, 'rotate'),
        mirrorRef: zone.mirrored ? findValue(text, ['points', 'mirror'], 'ref') : null,
        mirrorDistance: zone.mirrored ? findValue(text, ['points', 'mirror'], 'distance') : null,
    }), [text, column.zone, zone.mirrored]); // eslint-disable-line react-hooks/exhaustive-deps
    const [newZone, setNewZone] = useState<NewZone | null>(null);
    const [note, setNote] = useState<string | null>(null);
    useEffect(() => setNote(null), [column.zone, column.col, column.row]);
    const zonePath = ['points', 'zones', column.zone];
    const tryWrite = (what: string, make: () => string, then: () => void) => {
        try {
            onCommit(make());
            then();
        } catch (err: unknown) {
            setNote(t.cant(what, t.reason(messageOf(err))));
        }
    };
    // a new column to the right of this one on the screen, or the left (the other way round on the mirrored
    // half), starting where ergogen puts one: a key's width on
    const addColumn = (right: boolean) => {
        const name = nextName(zone.columns, 'col');
        tryWrite(t.column.what.addColumn, () => insertEntry(text, [...zonePath, 'columns'], name, [], column.col, right !== !!column.mirrored),
            () => onSelect({...column, col: name}));
    };
    // a new row above this one, or below: in the zone's every column
    const addRow = (above: boolean) => {
        if (!column.row) return;
        const name = nextName(zone.rows, 'row');
        tryWrite(t.column.what.addRow, () => insertEntry(text, [...zonePath, 'rows'], name, [], column.row!, above),
            () => onSelect({...column, row: name}));
    };
    // what still names the keys that go (an anchor, an outline point, a footprint's where) is listed first
    const confirmDelete = (what: string, keys: string[]) => {
        const mentions = keyMentions(text, keys);
        const shown = mentions.slice(0, 8).map(m => `  ${m}`).join('\n') + (mentions.length > 8 ? `\n  ${t.column.more(mentions.length - 8)}` : '');
        return window.confirm(t.column.confirm(what) + (mentions.length ? t.column.namedBy(shown) : ''));
    };
    const removeColumn = () => {
        if (!confirmDelete(t.column.deletes.column(column.col, column.zone), keysOf(column.col))) return;
        tryWrite(t.column.what.delete(column.col), () => deleteColumn(text, column.zone, column.col), () => onSelect(null));
    };
    const removeRow = () => {
        if (!column.row || !confirmDelete(t.column.deletes.row(column.row, column.zone), keysOf(undefined, column.row))) return;
        tryWrite(t.column.what.delete(column.row), () => deleteRow(text, column.zone, column.row!), () => onSelect({...column, row: undefined}));
    };

    const [tab, setTabState] = useState<Tab>(lastTab);
    const setTab = (next: Tab) => { lastTab = next; setTabState(next); };
    const keySites = useMemo(() => column.row
        ? Object.fromEntries((['width', 'height', 'rotate', 'shift', 'skip', 'row_net', 'column_net'] as KeyAttr[])
            .map(attr => [attr, findKeySite(text, column.zone, column.col, column.row!, attr)])) as Record<KeyAttr, Site>
        : null, [text, column.zone, column.col, column.row]);
    // the net of every key of the column, and of the row
    const columnNet = useMemo(() => findSite(text, column.zone, column.col, 'column_net'), [text, column.zone, column.col]);
    const rowNet = useMemo(() => column.row ? findRowSite(text, column.zone, column.row, 'row_net') : t.column.noKey,
        [text, column.zone, column.row, t]);
    // the picked key's nets, as KicadGen takes them
    const nets = keyMeta && netsOf(keyMeta);
    const setKey = (row: string, attr: KeyAttr, value: string, site?: Site) => {
        const at = site ?? findKeySite(text, column.zone, column.col, row, attr);
        if (typeof at === 'string') return setNote(t.column.cantSet(attr, t.reason(at)));
        if (value === (at.raw ?? '')) return;
        onCommit(applyEdits(text, [{site: at, value}]));
    };
    const commitKey = (attr: KeyAttr) => {
        const draft = drafts[`key.${attr}`]?.trim();
        if (draft === undefined || !keySites || !column.row) return;
        setDrafts({...drafts, [`key.${attr}`]: undefined});
        if (draft !== '') setKey(column.row, attr, draft, keySites[attr]);
    };
    const shiftRaw = keySites && typeof keySites.shift !== 'string' ? splitShift(keySites.shift.raw) : null;
    const commitShift = () => {
        if (!keySites || !column.row || typeof keySites.shift === 'string') return;
        const x = drafts['key.shiftX']?.trim(), y = drafts['key.shiftY']?.trim();
        if (x === undefined && y === undefined) return;
        setDrafts({...drafts, 'key.shiftX': undefined, 'key.shiftY': undefined});
        if (keySites.shift.raw !== undefined && !shiftRaw) return setNote(t.column.shiftNotList);
        setKey(column.row, 'shift', `[${x || shiftRaw?.[0] || '0'}, ${y || shiftRaw?.[1] || '0'}]`, keySites.shift);
    };
    // the column's keys that are skipped (on both halves): shown to be brought back
    const hidden = zone.rows.filter(row => keysOf(column.col, row).length === 0);

    const setSite = (site: Site | null, value: string, what: string) => {
        if (!site) return;
        if (typeof site === 'string') return setNote(t.column.cantSet(what, t.reason(site)));
        if (value === (site.raw ?? '')) return;
        onCommit(applyEdits(text, [{site, value}]));
    };
    const commitDraft = (key: string, site: Site | null, what: string) => {
        const typed = drafts[key]?.trim();
        if (typed === undefined) return;
        setDrafts({...drafts, [key]: undefined});
        if (typed !== '') setSite(site, typed, what);
    };
    // the keys a zone can start from: those of the zones before it in the config (ergogen makes them in order)
    const anchorKeys = boardKeys.filter(k => zone.zones.indexOf(k.zone) < zone.zones.indexOf(column.zone)).map(k => k.name);
    const createZone = () => {
        if (!newZone) return;
        const name = newZone.name.trim();
        if (!isName(name)) return setNote(t.column.zoneNameRule);
        if (zone.zones.includes(name)) return setNote(t.column.zoneExists(name));
        // after the last zone, so it can start from any key
        tryWrite(t.column.what.addZone, () => addZone(text, name, zone.zones[zone.zones.length - 1], newZone.ref, [newZone.x.trim() || '0', newZone.y.trim() || '0']),
            () => { setNewZone(null); onSelect({zone: name, col: 'col0', row: 'row0'}); });
    };
    const removeZone = () => {
        if (!confirmDelete(t.column.deletes.zone(column.zone), keysOf())) return;
        tryWrite(t.column.what.delete(column.zone), () => deleteZone(text, column.zone), () => onSelect(null));
    };
    const toggleMirror = (on: boolean) => {
        if (on) return tryWrite(t.column.what.mirror, () => addMirror(text, keyMeta?.name.replace(/^mirror_/, '') ?? boardKeys[0]?.name ?? '', '0'), () => {});
        const mirroredKeys = boardKeys.map(k => `mirror_${k.name}`);
        if (!confirmDelete(t.column.deletes.mirror, mirroredKeys)) return;
        tryWrite(t.column.what.unmirror, () => deleteMirror(text), () => onSelect({...column, mirrored: false}));
    };

    const input = (key: string, value: string, placeholder: string, disabled: string | false, commit: () => void) => (
        <input
            value={drafts[key] ?? value}
            placeholder={placeholder}
            disabled={!!disabled}
            title={disabled ? t.cantEdit(t.reason(disabled)) : undefined}
            onChange={e => setDrafts({...drafts, [key]: e.target.value})}
            onKeyDown={e => e.key === 'Enter' && commit()}
            onBlur={commit}
        />
    );

    // a label, a box, and the unit after it
    const field = (label: string, key: string, value: string, placeholder: string, disabled: string | false,
                   commit: () => void, unit: ReactNode = '', title?: string) => (
        <Field key={key} label={label} unit={unit} title={title}>
            {input(key, value, placeholder, disabled, commit)}
        </Field>
    );
    const isZoneRow = !!column.row && zone.rows.includes(column.row);
    const shown: Tab = ((tab === 'key' || tab === 'nets') && !keySites) || (tab === 'row' && !isZoneRow) ? 'column' : tab;
    useEffect(() => onTab?.(shown), [shown]); // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <Card onPointerDown={e => e.stopPropagation()}>
            <CardHead title={keyMeta?.name ?? `${column.zone} / ${column.col}`} folded={folded} onFold={onFold}
                      subtitle={[t.column.zone(column.zone), column.col, column.row, column.mirrored && t.column.mirrored].filter(Boolean).join(' · ')}/>
            {!folded && <>
                <CardTabs value={shown} onChange={setTab} tabs={TABS.map(value => ({
                    value, label: t.column.tabs[value], disabled: ((value === 'key' || value === 'nets') && !keySites) || (value === 'row' && !isZoneRow)}))}/>
                <div className="body">
                    {shown === 'key' && keySites && <KeyTab mirrored={!!column.mirrored} keySites={keySites} keyMeta={keyMeta} shiftRaw={shiftRaw} field={field}
                                                            commitKey={commitKey} commitShift={commitShift}
                                                            onHide={() => setKey(column.row!, 'skip', 'true', keySites.skip)}/>}
                    {shown === 'column' && <ColumnTab col={column.col} sites={sites} effective={effective} hidden={hidden} field={field} commitAttr={commitAttr}
                                                      onBringBack={row => setKey(row, 'skip', 'false')} addColumn={addColumn} removeColumn={removeColumn}/>}
                    {shown === 'row' && <RowTab row={column.row ?? ''} zone={column.zone} addRow={addRow} removeRow={removeRow}/>}
                    {shown === 'zone' && <ZoneTab zone={column.zone} zoneSites={zoneSites} anchor={anchor} anchorKeys={anchorKeys} mirrored={zone.mirrored}
                                                  boardKeys={boardKeys} field={field} setSite={setSite} commitDraft={commitDraft} commitAnchor={commitAnchor}
                                                  onAddZone={() => setNewZone({
                                                      name: nextName(zone.zones, 'zone'), ref: keyMeta?.name.replace(/^mirror_/, '') ?? anchorKeys[0] ?? '', x: '0', y: '-1.5u'})}
                                                  removeZone={removeZone} toggleMirror={toggleMirror}/>}
                    {shown === 'nets' && keySites && <NetsTab col={column.col} row={column.row ?? ''} zone={column.zone} isZoneRow={isZoneRow} keySites={keySites}
                                                            nets={nets} clashes={clashes} columnNet={columnNet} rowNet={rowNet} field={field}
                                                            commitKey={commitKey} commitDraft={commitDraft}/>}
                    {note && <Status>{note}</Status>}
                </div>
            </>}
            {newZone && <NewZoneDialog newZone={newZone} boardKeys={boardKeys} note={note} onChange={setNewZone} onCreate={createZone}
                                       onClose={() => setNewZone(null)}/>}
        </Card>
    );
};

export default ColumnPanel;
