import NewCase from "./NewCase";
import NewPcb from "./NewPcb";
import NewAssembly from "./NewAssembly";
import {NewUnit, UnitList, useUnits} from "./Units";
import {ConfirmDelete, Deletable} from "./DeleteItem";
import {colors} from "../ui";
import {configErrors, revealLine} from "../utils/configErrors";
import DownloadRow from "../atoms/DownloadRow";
import {exportAssembly, useAssemblyGlb} from "../atoms/Pcb3dPreview";
import {saveFile} from "../utils/saveFile";
import Loading, {Spinner} from "../atoms/Loading";
import yaml from 'js-yaml';
import styled from "styled-components";
import {useConfigContext} from "../context/ConfigContext";
import {useContext, useEffect, useRef, useState} from "react";
import {TabContext} from "../organisms/Tabs";
import {Messages, useT} from "../i18n";
import {messageOf} from "../utils/messageOf";


const DownloadsContainer = styled.div`
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  padding-left: 1rem;
`;

const Title = styled.h3`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: 0;
`;

const SectionContainer = styled.div`
  margin-bottom: 0.5em;
`;

// the title opens and closes the section; PCBs, Cases and Assemblies also have a "+" for a new one (outlines are
// added in the demo's layout editor)
const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5em;
  padding: 0 0.5rem 0 0;
  border-radius: 0.25rem;
  background: ${colors.header};
  transition: background-color 150ms ease-in-out;

  &:hover {
    background: ${colors.headerHover};
  }

  button {
    border: none;
    color: #ffffff;
    font: inherit;
    cursor: pointer;
  }

  button.toggle {
    display: flex;
    justify-content: space-between;
    flex-grow: 1;
    padding: 0.5rem 0 0.5rem 1rem;
    background: transparent;
    text-align: left;
  }

  button.new {
    width: 1.4rem;
    height: 1.4rem;
    padding: 0;
    border-radius: 0.2rem;
    background: #6f6f6f;
    line-height: 1;
  }

  button.new:hover, button.new[aria-pressed="true"] {
    background: ${colors.go};
  }
`;

// the project's sections, each named for the part of the config it holds
type SectionKey = keyof Omit<Messages['project']['sections'], 'units'>;

// the sections a new item can be added to, and what it is called
const NEW_ITEM: Partial<Record<SectionKey, Deletable>> = {pcbs: 'PCB', cases: 'case', assemblies: 'assembly'};

// the sections that open by themselves when they are made again with something in them that could not be made, so it
// and why are in view without a click: the KiCad projects, which each Generate makes again (the error box that also
// lists them is hidden with the config editor, as the page opens)
const OPEN_WHEN_FAILED: SectionKey[] = ['kicad'];

type Props = {
    setPreview: (key: string) => void,
    label: string | undefined,
    // what the preview pane shows, marked in the list
    previewKey?: string,
};

type DownloadObj = {
    fileName: string,
    extension: string,
    content: string,
    preview?: string,
    // shown instead of the file name, for an entry that only previews (no content to download)
    label?: string,
    // why ergogen could not make it (it has nothing to show or download, but it can be deleted)
    error?: string,
    // that reason written out in the row, in the page's language (a KiCad project's: kicadgen's answer)
    reason?: string,
    // a case or an assembly not made yet, or made of an older config (opening it makes it)
    state?: 'pending' | 'stale',
    // a case's STL or an assembly's .glb, made when it is clicked or from the 3D view on show, and what its download
    // button says; what is being done while it is made
    onDownload?: () => void,
    downloadTitle?: string,
    busy?: { what: string, short: string },
};

type DownloadArr = Array<DownloadObj>;

type DownloadSection = {
    key: SectionKey,
    items: DownloadArr
};

const Downloads = ({setPreview, label, previewKey}: Props) => {
    const t = useT();
    const configContext = useConfigContext();
    const tabContext = useContext(TabContext);
    // sections start closed, a click on the title opens one (and one of OPEN_WHEN_FAILED opens by itself)
    const [open, setOpen] = useState<Record<string, boolean>>({});
    // the section whose new-item form is open
    const [adding, setAdding] = useState<string | null>(null);
    const units = useUnits();
    // the row whose delete is being confirmed
    const [deleting, setDeleting] = useState<{ kind: Deletable, name: string } | null>(null);
    // the assembly whose 3D view is on show: its row downloads it
    const glb = useAssemblyGlb();
    // the rows whose download is being made, and what is being done
    const [busy, setBusy] = useState<Record<string, { what: string, short: string }>>({});
    // what each OPEN_WHEN_FAILED section was last made of, its part of the results: a new one each time it is made
    // again (the KiCad projects stay the same ones when the cases are made after a Generate). Made again with a row
    // marked failed (results.errors' kicad.<pcb>, as below), it opens; its title closes it as before
    const latest = configContext?.results;
    const lastMade = useRef<Record<string, unknown>>({});
    useEffect(() => {
        const failed = OPEN_WHEN_FAILED.filter(key => {
            const again = latest?.[key] !== lastMade.current[key];
            lastMade.current[key] = latest?.[key];
            return again && Object.keys(latest?.errors ?? {}).some(item => item.startsWith(`${key}.`) && item.split('.').length === 2);
        });
        if (failed.length) setOpen(o => ({...o, ...Object.fromEntries(failed.map(key => [key, true]))}));
    }, [latest]);
    if(!configContext) return null;

    const {configInput, results, error, running, makeCases} = configContext;
    // A download made when it is clicked, of the config as it is then: the row says what is being done until the file is
    // saved, first what it starts with, drawn before the run that makes the cases keeps the page busy. A case or an
    // assembly that cannot be made saves nothing: its row says why once the run is in.
    const making = (row: string, first: string, make: (say: (what: string, short?: string) => void) => Promise<void>) => () => {
        const say = (what: string, short = '') => setBusy(b => ({...b, [row]: {what, short}}));
        say(first);
        new Promise(drawn => requestAnimationFrame(() => setTimeout(drawn)))
            .then(() => make(say))
            .catch((e: unknown) => window.alert(t.project.cannotDownload(row, t.reason(messageOf(e)))))
            .finally(() => setBusy(b => Object.fromEntries(Object.entries(b).filter(([name]) => name !== row))));
    };
    // what the config has, for the items a run may leave out
    const configured: any = (() => { try { return yaml.load(configInput ?? '') ?? {}; } catch (e: unknown) { return {}; } })();

    const sections: Array<DownloadSection> = [];
    const section = (key: SectionKey) => {
        const items: DownloadArr = [];
        sections.push({key, items});
        return items;
    };

    if (results?.demo) {
        let rawFileName = label + "_raw";
        section('config').push({
                fileName: rawFileName,
                extension: 'yaml',
                content: configInput ?? ''
            },
            {
                fileName: 'demo',
                extension: 'dxf',
                content: results?.demo?.dxf,
                preview: "demo.svg"
            },
            {
                fileName: 'points',
                extension: 'yaml',
                content: yaml.dump(results.points)
            },
            {
                fileName: 'units',
                extension: 'yaml',
                content: yaml.dump(results.units)
            });
    }

    if (results) {
        const pcbs = section('pcbs');
        for (const [pcb_name, pcb_data] of Object.entries((results.pcbs ?? {}) as Record<string, { preview?: { kicad_pcb?: string } }>)) {
            if (pcb_data?.preview?.kicad_pcb) {
                pcbs.push({
                        fileName: pcb_name,
                        extension: 'kicad_pcb',
                        content: pcb_data.preview.kicad_pcb,
                        preview: `pcbs.${pcb_name}.preview.kicad_pcb`,
                    }
                )
            }
        }
    }


    if (results) {
        const cases = section('cases');
        // the config's cases, made or not: a preview leaves them out unless one is on show (opening it makes them, and a
        // download does, of the config as it is then)
        for (const name of Object.keys(configured.cases ?? {})) {
            if (results.errors?.[`cases.${name}`]) continue;
            const made = results.cases?.[name];
            const file = `${name}.stl`;
            cases.push({fileName: name, extension: 'stl', content: '', preview: `cases.${name}.stl`,
                state: !made ? 'pending' : results.casesStale ? 'stale' : undefined,
                onDownload: making(file, t.project.making(file), async () => {
                    const stl = (await makeCases())?.cases?.[name]?.stl;
                    if (stl) saveFile(file, stl);
                }),
                downloadTitle: !made ? t.project.madeWhenClicked(file) : results.casesStale ? t.project.madeAgain(file) : undefined,
                busy: busy[file]});
        }

    }

    // the KiCad projects a Generate made, a zip each, and the ones kicadgen did not make (results.errors' kicad.<pcb>)
    if (results?.kicad || Object.keys(results?.errors ?? {}).some(item => item.startsWith('kicad.'))) {
        const kicad = section('kicad');
        for (const [name, content] of Object.entries(results?.kicad ?? {})) {
            if (typeof content === "string") {
                const binaryString = atob(content);

                // Create a Uint8Array from the binary string
                const binaryArray = new Uint8Array(binaryString.length);

                for (let i = 0; i < binaryString.length; i++) {
                    binaryArray[i] = binaryString.charCodeAt(i);
                }

                kicad.push(
                    {
                        fileName: name,
                        extension: 'zip',
                        // @ts-ignore
                        content: binaryArray
                    }
                )
            }
        }
    }

    // what ergogen could not make, in its section: e.g. "pcbs.left" under PCBs, "kicad.left" under KiCad projects. A
    // KiCad project's reason is written out in its row: it is kicadgen's answer, which no line of the config shows
    for (const [item, message] of Object.entries((results?.errors ?? {}) as Record<string, string>)) {
        const [kind, ...rest] = item.split('.');
        // a part of an item (pcbs.right.footprints.diodes) is in the error box: the item itself was made
        if (rest.length !== 1) continue;
        const found = sections.find(s => s.key === kind);
        if (found) found.items.push({fileName: rest.join('.'), extension: '', content: '', label: rest.join('.'), error: message,
            reason: kind === 'kicad' ? t.reason(message) : undefined});
    }



    // the case parts stacked around a board (config.assemblies): shown in the board's 3D view, from which its row
    // downloads them as .glb
    if (results) {
        const assemblies = section('assemblies');
        for (const name of Object.keys(configured.assemblies ?? {})) {
            if (results.errors?.[`assemblies.${name}`]) continue;
            const made = results.assemblies?.[name] as { pcb?: { name: string } } | undefined;
            const board = made?.pcb?.name;
            if (made && (!board || !results?.pcbs?.[board]?.preview?.kicad_pcb)) continue;
            // on show, the file is what its 3D view shows; else it is made with every case part
            const shown = glb?.assembly === name ? glb : null;
            assemblies.push({fileName: name, extension: '', content: '', preview: `assemblies.${name}`, label: name,
                state: !made ? 'pending' : results.casesStale ? 'stale' : undefined,
                onDownload: shown ? shown.save : making(name, t.project.making(`${name}.glb`), async say => {
                    const now = await makeCases();
                    if (!now?.assemblies?.[name]) return;
                    const file = await exportAssembly(now, name, (done, total) => done < total
                        ? say(t.project.loadingModels(name, done, total), `${done}/${total}`) : say(t.project.exporting(`${name}.glb`)), t);
                    saveFile(`${name}.glb`, file, 'model/gltf-binary');
                }),
                downloadTitle: shown ? (shown.save ? t.project.glbShown(`${name}.glb`) : shown.why?.(t)) : t.project.glb(`${name}.glb`),
                busy: busy[name]});
        }
    }

    return (
      <DownloadsContainer>
          <Title>
              {t.project.title}
              {/* a run after the first: the files below are about to change */}
              {running && results && <Spinner $size="0.9rem" title={t.project.generating} role="status" aria-label={t.project.generatingLabel}/>}
          </Title>
          {!results && !error && <Loading text={t.project.generating}/>}
          {deleting && (
              // what the preview showed goes with it: Ergogen.tsx then goes back to the layout editor
              <ConfirmDelete kind={deleting.kind} name={deleting.name} onDone={() => setDeleting(null)}/>
          )}
          {/* the config's own units: not a download, but what everything below is measured in */}
          {results && (
              <SectionContainer>
                  <SectionHeader>
                      <button className="toggle" aria-expanded={!!open.units} onClick={() => setOpen({...open, units: !open.units})}>
                          <span>{open.units ? '▾' : '▸'} {t.project.sections.units}</span>
                          <span>{units.length}</span>
                      </button>
                      <button className="new" title={t.project.add.units} aria-pressed={adding === 'units'}
                              onClick={() => { setAdding('units'); setOpen({...open, units: true}); }}>+</button>
                  </SectionHeader>
                  {adding === 'units' && <NewUnit onClose={() => setAdding(null)}/>}
                  {open.units && <UnitList/>}
              </SectionContainer>
          )}
          {
              sections.map(({key: title, items}) => {
                  const shown = items.filter(download => !download.fileName.startsWith("_"));
                  const what = NEW_ITEM[title];
                  const addable = !!what;
                  if (!shown.length && !addable) return null;
                  const isOpen = !!open[title];

                  return (
                      <SectionContainer key={title}>
                          <SectionHeader>
                              <button className="toggle" aria-expanded={isOpen} onClick={() => setOpen({...open, [title]: !isOpen})}>
                                  <span>{isOpen ? '▾' : '▸'} {t.project.sections[title]}</span>
                                  <span>{shown.length}</span>
                              </button>
                              {addable && (
                                  <button className="new" title={t.project.add[title as keyof typeof t.project.add]} aria-pressed={adding === title}
                                          onClick={() => { setAdding(title); setOpen({...open, [title]: true}); }}>+</button>
                              )}
                          </SectionHeader>
                          {adding === title && title === 'cases' &&
                              <NewCase onCancel={() => setAdding(null)} onCreated={key => { setAdding(null); setPreview(key); }}/>}
                          {adding === title && title === 'pcbs' &&
                              <NewPcb onCancel={() => setAdding(null)} onCreated={key => { setAdding(null); setPreview(key); }}/>}
                          {adding === title && title === 'assemblies' &&
                              <NewAssembly onCancel={() => setAdding(null)} onCreated={key => { setAdding(null); setPreview(key); }}/>}
                          {isOpen && shown.map((download, i) =>
                              <DownloadRow key={i} {...download} setPreview={setPreview} setTabIndex={tabContext?.setTabIndex}
                                           active={!!download.preview && download.preview === previewKey}
                                           onDelete={what ? () => setDeleting({kind: what, name: download.fileName}) : undefined}
                                           onShowError={download.error ? () => {
                                               const at = configErrors(configInput ?? '', null, {[`${title}.${download.fileName}`]: download.error as string})[0];
                                               if (at) revealLine(at.line, at.column);
                                           } : undefined}/>
                          )}
                      </SectionContainer>
                  );
              })
          }
      </DownloadsContainer>
  );
};

      export default Downloads;
