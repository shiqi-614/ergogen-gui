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
import {useContext, useState} from "react";
import {TabContext} from "../organisms/Tabs";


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

// the config section of each project section that holds items ergogen makes
const SECTION_OF: Record<string, string> = {outlines: 'Outlines', pcbs: 'PCBs', cases: 'Cases', assemblies: 'Assemblies'};

// the sections a new item can be added to, and what it is called
const NEW_ITEM: Record<string, string> = {PCBs: 'PCB', Cases: 'case', Assemblies: 'assembly'};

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
    title: string,
    items: DownloadArr
};

const Downloads = ({setPreview, label, previewKey}: Props) => {
    const configContext = useConfigContext();
    const tabContext = useContext(TabContext);
    // sections start closed, a click on the title opens one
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
            .catch((e: unknown) => window.alert(`Cannot download ${row}: ${e instanceof Error ? e.message : e}`))
            .finally(() => setBusy(b => Object.fromEntries(Object.entries(b).filter(([name]) => name !== row))));
    };
    // what the config has, for the items a run may leave out
    const configured: any = (() => { try { return yaml.load(configInput ?? '') ?? {}; } catch (e: unknown) { return {}; } })();

    const sections: Array<DownloadSection> = [];
    const section = (title: string) => {
        const items: DownloadArr = [];
        sections.push({title, items});
        return items;
    };

    if (results?.demo) {
        let rawFileName = label + "_raw";
        section('Config & points').push({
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
        const pcbs = section('PCBs');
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
        const cases = section('Cases');
        // the config's cases, made or not: a preview leaves them out unless one is on show (opening it makes them, and a
        // download does, of the config as it is then)
        for (const name of Object.keys(configured.cases ?? {})) {
            if (results.errors?.[`cases.${name}`]) continue;
            const made = results.cases?.[name];
            const file = `${name}.stl`;
            cases.push({fileName: name, extension: 'stl', content: '', preview: `cases.${name}.stl`,
                state: !made ? 'pending' : results.casesStale ? 'stale' : undefined,
                onDownload: making(file, `Making the cases for ${file}…`, async () => {
                    const stl = (await makeCases())?.cases?.[name]?.stl;
                    if (stl) saveFile(file, stl);
                }),
                downloadTitle: !made ? `Download ${file}: it is made when clicked`
                    : results.casesStale ? `Download ${file}: made before the last change, it is made again when clicked` : undefined,
                busy: busy[file]});
        }

    }

    // what ergogen could not make, in its section: e.g. "pcbs.left" under PCBs
    for (const [item, message] of Object.entries((results?.errors ?? {}) as Record<string, string>)) {
        const [kind, ...rest] = item.split('.');
        // a part of an item (pcbs.right.footprints.diodes) is in the error box: the item itself was made
        if (rest.length !== 1) continue;
        const found = sections.find(s => s.title === SECTION_OF[kind]);
        if (found) found.items.push({fileName: rest.join('.'), extension: '', content: '', label: rest.join('.'), error: message});
    }

    if (results?.kicad) {
        const kicad = section('KiCad projects');
        for (const [name, content] of Object.entries(results.kicad)) {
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



    // the case parts stacked around a board (config.assemblies): shown in the board's 3D view, from which its row
    // downloads them as .glb
    if (results) {
        const assemblies = section('Assemblies');
        for (const name of Object.keys(configured.assemblies ?? {})) {
            if (results.errors?.[`assemblies.${name}`]) continue;
            const made = results.assemblies?.[name] as { pcb?: { name: string } } | undefined;
            const board = made?.pcb?.name;
            if (made && (!board || !results?.pcbs?.[board]?.preview?.kicad_pcb)) continue;
            // on show, the file is what its 3D view shows; else it is made with every case part
            const shown = glb?.assembly === name ? glb : null;
            assemblies.push({fileName: name, extension: '', content: '', preview: `assemblies.${name}`, label: name,
                state: !made ? 'pending' : results.casesStale ? 'stale' : undefined,
                onDownload: shown ? shown.save : making(name, `Making the cases for ${name}.glb…`, async say => {
                    const now = await makeCases();
                    if (!now?.assemblies?.[name]) return;
                    const file = await exportAssembly(now, name, (done, total) => done < total
                        ? say(`Loading the 3D models of ${name}: ${done} of ${total}`, `${done}/${total}`) : say(`Exporting ${name}.glb…`));
                    saveFile(`${name}.glb`, file, 'model/gltf-binary');
                }),
                downloadTitle: shown ? (shown.save ? `Download ${name}.glb: the board, its models and the case parts shown, as glTF for Blender and other 3D tools` : shown.why)
                    : `Download ${name}.glb: the board, its models and its case parts, as glTF for Blender and other 3D tools; it is made when clicked`,
                busy: busy[name]});
        }
    }

    return (
      <DownloadsContainer>
          <Title>
              Project
              {/* a run after the first: the files below are about to change */}
              {running && results && <Spinner $size="0.9rem" title="Generating…" role="status" aria-label="Generating"/>}
          </Title>
          {!results && !error && <Loading text="Generating…"/>}
          {deleting && (
              // what the preview showed goes with it: Ergogen.tsx then goes back to the layout editor
              <ConfirmDelete kind={deleting.kind} name={deleting.name} onDone={() => setDeleting(null)}/>
          )}
          {/* the config's own units: not a download, but what everything below is measured in */}
          {results && (
              <SectionContainer>
                  <SectionHeader>
                      <button className="toggle" aria-expanded={!!open.Units} onClick={() => setOpen({...open, Units: !open.Units})}>
                          <span>{open.Units ? '▾' : '▸'} Units</span>
                          <span>{units.length}</span>
                      </button>
                      <button className="new" title="A new unit" aria-pressed={adding === 'Units'}
                              onClick={() => { setAdding('Units'); setOpen({...open, Units: true}); }}>+</button>
                  </SectionHeader>
                  {adding === 'Units' && <NewUnit onClose={() => setAdding(null)}/>}
                  {open.Units && <UnitList/>}
              </SectionContainer>
          )}
          {
              sections.map(({title, items}) => {
                  const shown = items.filter(download => !download.fileName.startsWith("_"));
                  const what = NEW_ITEM[title];
                  const addable = !!what;
                  if (!shown.length && !addable) return null;
                  const isOpen = !!open[title];

                  return (
                      <SectionContainer key={title}>
                          <SectionHeader>
                              <button className="toggle" aria-expanded={isOpen} onClick={() => setOpen({...open, [title]: !isOpen})}>
                                  <span>{isOpen ? '▾' : '▸'} {title}</span>
                                  <span>{shown.length}</span>
                              </button>
                              {addable && (
                                  <button className="new" title={`A new ${what}`} aria-pressed={adding === title}
                                          onClick={() => { setAdding(title); setOpen({...open, [title]: true}); }}>+</button>
                              )}
                          </SectionHeader>
                          {adding === title && title === 'Cases' &&
                              <NewCase onCancel={() => setAdding(null)} onCreated={key => { setAdding(null); setPreview(key); }}/>}
                          {adding === title && title === 'PCBs' &&
                              <NewPcb onCancel={() => setAdding(null)} onCreated={key => { setAdding(null); setPreview(key); }}/>}
                          {adding === title && title === 'Assemblies' &&
                              <NewAssembly onCancel={() => setAdding(null)} onCreated={key => { setAdding(null); setPreview(key); }}/>}
                          {isOpen && shown.map((download, i) =>
                              <DownloadRow key={i} {...download} setPreview={setPreview} setTabIndex={tabContext?.setTabIndex}
                                           active={!!download.preview && download.preview === previewKey}
                                           onDelete={what ? () => setDeleting({kind: what as Deletable, name: download.fileName}) : undefined}
                                           onShowError={download.error ? () => {
                                               const kind = Object.entries(SECTION_OF).find(([, t]) => t === title)?.[0];
                                               const at = configErrors(configInput ?? '', null, {[`${kind}.${download.fileName}`]: download.error as string})[0];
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
