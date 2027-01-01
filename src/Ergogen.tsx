import {ElementType, HTMLAttributes, ReactNode, useEffect, useRef, useState} from "react";
import ErrorBoundary from "./atoms/ErrorBoundary";
import {ConfigError, configErrors, revealLine, setShowConfigEditor} from "./utils/configErrors";
import {withHint} from "./utils/reasonHints";
import styled from "styled-components";
import Split from "react-split";

import ConfigEditor from "./molecules/ConfigEditor";
import Downloads from "./molecules/Dowloads";
import FilePreview from "./molecules/FilePreview";
import LayoutEditor from "./molecules/LayoutEditor";

import {useConfigContext} from "./context/ConfigContext";
import {useT} from "./i18n";
import Button from "./atoms/Button";
import Loading from "./atoms/Loading";
import Header from "./atoms/Header";
import PinIcon from "./atoms/PinIcon";
import {ConfigOption, exampleOptions } from "./examples";
import {colors, paneHeight, radius, shadow} from "./ui/theme";
import Select, {StylesConfig} from "react-select";
import yaml from "js-yaml";
import ErgoCai from "./examples/ErgoCai";

// fills the screen below the header: 100vh minus the header (4rem) and the split padding (2rem)
const EditorContainer = styled.div`
  position: relative;
  height: ${paneHeight};
  display: flex;
  flex-direction: column;
  width: 100%;
  flex-grow: 1;
`;

// the rest of the window below the header: a few px more in a pane (Firefox) are cut off here, they no longer push
// the header smaller, and by another amount with the editor shown than hidden
const FlexContainer = styled.div`
  display: flex;
  flex-flow: wrap;
  flex: 1;
  min-height: 0;
  overflow: hidden;
`;

const Error = styled.div`
  /* an error the config's line is known for: a click shows it */
  &.located, .located {
    cursor: pointer;
  }

  &.located:hover, .located:hover {
    text-decoration: underline;
  }

  background: #ff6d6d;
  color: #a31111;
  padding: 1em;
  margin: 0.5em 0 0.5em 0;
  border: 1px solid #a31111;
  border-radius: 0.3em;
`;

const StyledFilePreview = styled(FilePreview)`
  height: 100%;
`;

// as tall as the previews (KicanvasPreview), so the spinner sits in the middle of the pane
const PreviewLoading = styled(Loading)`
  height: ${paneHeight};
`;

const StyledConfigEditor = styled(ConfigEditor)`
  position: relative;
  flex-grow: 1;
  min-height: 0;
`;

const GenerateContainer = styled.div`
  display: flex;
  gap: 0.5em;
`;

const GenerateButton = styled(Button)`
  flex-grow: 1;
`;

const IconButton = styled(Button)`
  display: inline-flex;
  align-items: center;
  padding: 0 0.8rem;

  /* a toggle that is on */
  &[aria-pressed='true'], &[aria-pressed='true']:hover {
    background-color: ${colors.accent};
    color: ${colors.accentInk};
  }
`;

// the example menu, where the header had the app's name: it reads as that title (its font and size), with a small
// arrow after it; the list is in the same type, smaller
const TITLE = {fontFamily: "'Noto Sans', sans-serif", fontSize: '1.5rem', fontWeight: 700};
const LIST = {...TITLE, fontSize: '1rem'};
const exampleMenuStyles: StylesConfig<ConfigOption, false> = {
    control: base => ({...base, ...TITLE, minHeight: 0, border: 'none', boxShadow: 'none', background: 'transparent', cursor: 'pointer'}),
    valueContainer: base => ({...base, padding: 0}),
    singleValue: base => ({...base, margin: 0, color: colors.strong}),
    placeholder: base => ({...base, margin: 0, color: colors.strong}),
    input: base => ({...base, margin: 0, padding: 0}),
    indicatorSeparator: () => ({display: 'none'}),
    dropdownIndicator: (base, state) => ({...base, padding: '0 0 0 0.35rem', color: state.isFocused ? colors.strong : colors.muted,
        ':hover': {color: colors.strong}}),
    menu: base => ({...base, ...LIST, width: 'max-content', minWidth: '100%', marginTop: '0.3rem', zIndex: 20,
        background: colors.panel, border: `1px solid ${colors.border}`, borderRadius: radius.card, boxShadow: shadow}),
    menuList: base => ({...base, padding: '0.3rem 0', maxHeight: paneHeight}),
    group: base => ({...base, padding: '0.2rem 0'}),
    groupHeading: base => ({...base, color: colors.muted, fontSize: '0.75rem', fontWeight: 400, textTransform: 'none',
        margin: '0.2rem 0', padding: '0 0.9rem'}),
    option: (base, state) => ({...base, padding: '0.2rem 0.9rem', cursor: 'pointer',
        color: state.isSelected ? colors.accent : colors.strong,
        background: state.isFocused ? colors.buttonHover : 'transparent',
        ':active': {background: colors.button}}),
};

// the strip the hidden config editor leaves: a click shows the editor
const ShowButton = styled.button`
  width: 100%;
  height: ${paneHeight};
  writing-mode: vertical-rl;
  letter-spacing: 0.05em;
  border: none;
  border-radius: 0.25rem;
  background: ${colors.header};
  color: ${colors.strong};
  font: inherit;
  cursor: pointer;

  &:hover {
    background: #6f6f6f;
  }
`;

// the strip the hidden editor leaves, in px
const FOLDED_WIDTH = 32;

// whether a config still has what a preview key shows (pcbs.<name>…, cases.<name>…, assemblies.<name>); a config that
// does not parse, half typed, is taken to have it
const hasPreview = (text: string, previewKey: string) => {
    if (previewKey === 'demo.svg') return true;
    const [kind, name] = previewKey.split('.');
    try {
        return !!(yaml.load(text) as any)?.[kind]?.[name];
    } catch (e: unknown) {
        return true;
    }
};

// @ts-ignore
const StyledSplit = styled(Split)`
  width: 100%;
  height: 100%;
  display: flex;
  padding: 1rem;

  .gutter {
    background-color: #878787;
    border-radius: 0.15rem;

    background-repeat: no-repeat;
    background-position: 50%;

    &:hover {
      background-color: #a0a0a0;
    }

    &.gutter-horizontal {
      cursor: col-resize;
      background-image: url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAUAAAAeCAYAAADkftS9AAAAIklEQVQoU2M4c+bMfxAGAgYYmwGrIIiDjrELjpo5aiZeMwF+yNnOs5KSvgAAAABJRU5ErkJggg==');
    }
  }
`;

// the outer split already pads the page, the nested one lines up with the editor's top
// @ts-ignore
const InnerSplit = styled(StyledSplit)`
  padding: 0;
`;

type Mode = 'preview' | 'layout';

const LeftSplitPane = styled.div`
    position: relative;
`;

const RightSplitPane = styled.div`
    position: relative;
`;

// the project list scrolls in its pane, as tall as the previews: the page below the header does not scroll
const DownloadsPane = styled.div`
    height: ${paneHeight};
    overflow-y: auto;
`;

// The config editor, hidden down to a strip at the left, as the page starts: the preview has the room until ▸ Config, or
// a jump to an error's line, shows it. It hides again once the pointer has left it (leave; stay while it is on it, and
// on the strip between it and the preview, which a drag widens it by), unless it is pinned. openSizes: the split's
// sizes it goes back to.
const useAutoHide = () => {
    const [editorHidden, setEditorHidden] = useState(true);
    const [openSizes, setOpenSizes] = useState([30, 70]);
    // the strip's listeners are bound once, with the first render's state, so they cannot see the pin: it overrides
    // what they set instead
    const [pinned, setPinned] = useState(false);
    const hidden = editorHidden && !pinned;
    const hideTimer = useRef<number>();
    const dragging = useRef(false);
    const stay = () => window.clearTimeout(hideTimer.current);
    const leave = () => {
        stay();
        if (!dragging.current) hideTimer.current = window.setTimeout(() => setEditorHidden(true), 300);
    };
    useEffect(() => stay, []);
    useEffect(() => {
        setShowConfigEditor(() => setEditorHidden(false));
        return () => setShowConfigEditor(null);
    }, []);
    const dragStart = () => { dragging.current = true; stay(); };
    // dragging the strip out shows the editor again, at the width it is dragged to
    const dragEnd = (sizes: number[]) => { dragging.current = false; setEditorHidden(false); setOpenSizes(sizes); };
    return {hidden, openSizes, pinned, setPinned, setEditorHidden, stay, leave, dragStart, dragEnd};
};

// What ergogen could not make, about a line the config has (at: configErrors'): clicked, it shows that line in the config
// editor. The run's error is a box of its own (as={Error}), each item ergogen left out a line in a box.
const LocatedError = ({at, as: Tag = 'div', children, ...rest}: { at?: ConfigError, as?: ElementType, children: ReactNode } & HTMLAttributes<HTMLElement>) => {
    const t = useT();
    return <Tag {...rest} className={at ? 'located' : ''} title={at ? t.page.showLine(at.line) : undefined}
                onClick={() => at && revealLine(at.line, at.column)}>{children}</Tag>;
};

const Ergogen = () => {
    const [previewKey, setPreviewKey] = useState("demo.svg");
    const [selectedOption, setSelectedOption] = useState<ConfigOption|null>(ErgoCai);
    const configContext = useConfigContext();
    const t = useT();
    const [isProcessing, setIsProcessing] = useState(false);
    // demo.svg is the points and outlines, shown in the layout editor; everything else in its own preview
    const mode: Mode = previewKey === 'demo.svg' ? 'layout' : 'preview';

    // the cases are made only while a case or an assembly is on show (they take most of a run's time)
    const wantCases = mode === 'preview' && (previewKey.startsWith('cases.') || previewKey.startsWith('assemblies.'));
    useEffect(() => configContext?.setWantCases(wantCases), [wantCases]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(()=>{
        if(selectedOption?.value) {
            configContext?.setConfigInput(selectedOption.value)
        }
    }, [selectedOption]);

    // what is on show is gone from the config (another example, a delete, an edit): back to the layout editor
    const configInput = configContext?.configInput ?? '';
    useEffect(() => {
        if (!hasPreview(configInput, previewKey)) setPreviewKey('demo.svg');
    }, [configInput, previewKey]);

    const {hidden, openSizes, pinned, setPinned, setEditorHidden, stay, leave, dragStart, dragEnd} = useAutoHide();

    if (!configContext) return null;


    let walkArray = configContext?.results;
    // Walk through the JSON keys until we get the content of the desired previewKey
    previewKey.split(".").forEach((key) => walkArray = walkArray?.[key]);

    let previewContent: string | Blob = typeof walkArray === 'string' || walkArray instanceof Blob ? walkArray : "";
    let selectedOptionLabel = selectedOption?.label;

    // the full run goes on in the layout editor too: without the cases (made only while one is on show) it is quick
    const showPreview = (key: string) => setPreviewKey(key);

    return (
        <>
        {/* the example menu in the header: hiding the config editor does not hide it */}
        <Header>
            <Select<ConfigOption, false>
                aria-label={t.page.example}
                classNamePrefix="example-menu"
                options={exampleOptions}
                value={selectedOption}
                onChange={option => setSelectedOption(option)}
                isSearchable={false}
                placeholder="Ergogen"
                styles={exampleMenuStyles}
            />
        </Header>
        <FlexContainer>
            <StyledSplit
                direction={"horizontal"}
                // hidden, the editor's pane shrinks to its minimum: the strip with the button that shows it
                sizes={hidden ? [0, 100] : openSizes}
                minSize={[FOLDED_WIDTH, 100]}
                gutterSize={10}
                snapOffset={0}
                // the strip between the editor and the preview counts as the editor's: the pointer on it keeps it
                gutter={(index: number, direction: string) => {
                    const gutter = document.createElement('div');
                    gutter.className = `gutter gutter-${direction}`;
                    gutter.addEventListener('mouseenter', stay);
                    gutter.addEventListener('mouseleave', leave);
                    return gutter;
                }}
                onDragStart={dragStart}
                onDragEnd={dragEnd}
            >
                <LeftSplitPane onMouseEnter={stay} onMouseLeave={leave}>
                    {hidden && <ShowButton title={t.page.showEditor} onClick={() => setEditorHidden(false)}>{t.page.editor}</ShowButton>}
                    {/* hidden, not unmounted: the editor keeps its undo history */}
                    <EditorContainer style={hidden ? {display: 'none'} : undefined}>
                        <ErrorBoundary area="configEditor"><StyledConfigEditor/></ErrorBoundary>

                        <GenerateContainer>
                            <GenerateButton
                              size={'medium'}
                              disabled={isProcessing}
                              onClick={() => {
                                configContext?.processInput(configContext?.configInput, {is_preview: false, setProcessing: setIsProcessing});
                                // sent at the click: left to the debounce, a preview asked for within its 300 ms (typing on,
                                // opening a case) would run in its place
                                configContext?.processInput.flush();
                              }}
                            >
                              {isProcessing ? t.page.processing : t.page.generate}
                            </GenerateButton>
                            {/* unpinned, the editor stays until the pointer (on the pin now) leaves it */}
                            <IconButton
                              size={'medium'}
                              aria-pressed={pinned}
                              title={pinned ? t.page.unpin : t.page.pin}
                              onClick={() => { setPinned(!pinned); setEditorHidden(false); }}
                            >
                              <PinIcon/>
                            </IconButton>
                        </GenerateContainer>
                        {configContext?.error && (
                            <LocatedError as={Error} role="alert" data-ergogen-error
                                          at={configErrors(configContext.configInput ?? '', configContext.error, undefined)[0]}>
                                {withHint(t, configContext.error ?? '', t.reason(configContext.error ?? ''))}
                            </LocatedError>
                        )}
                        {/* the parts ergogen could not make; the rest is made and shown */}
                        {!configContext?.error && Object.keys(configContext?.results?.errors ?? {}).length > 0 && (
                            <Error role="alert" data-ergogen-error>
                                {Object.entries(configContext.results.errors as Record<string, string>).map(([item, message]) => (
                                    <LocatedError key={item} at={configErrors(configContext.configInput ?? '', null, {[item]: message})[0]}>
                                        <b>{item}</b> {withHint(t, message, t.page.failed(t.reason(message)))}
                                    </LocatedError>
                                ))}
                            </Error>
                        )}
                    </EditorContainer>
                </LeftSplitPane>

                <RightSplitPane>
                    <InnerSplit
                        direction={"horizontal"}
                        sizes={[70, 30]}
                        minSize={100}
                        gutterSize={10}
                        snapOffset={0}
                    >
                        <LeftSplitPane>
                            <ErrorBoundary area={mode === 'layout' ? 'layoutEditor' : 'preview'}
                                           resetKey={`${mode} ${previewKey} ${configContext.configInput}`}>
                                {mode === 'layout'
                                    // made again for another example, so that its view is fitted to that example's keys
                                    ? <LayoutEditor key={selectedOption?.label ?? ''}/>
                                    // until the first run has results (or an error) there is nothing to preview
                                    : configContext.results || configContext.error
                                        ? <StyledFilePreview key={previewKey} previewKey={previewKey} previewContent={previewContent}/>
                                        : <PreviewLoading text={t.page.generatingPreview}/>}
                            </ErrorBoundary>
                        </LeftSplitPane>
                        <RightSplitPane>
                            <DownloadsPane>
                                <ErrorBoundary area="projectList" resetKey={configContext.configInput}>
                                    <Downloads setPreview={showPreview} label={selectedOptionLabel}
                                               previewKey={previewKey}/>
                                </ErrorBoundary>
                            </DownloadsPane>
                        </RightSplitPane>
                    </InnerSplit>
                </RightSplitPane>
            </StyledSplit>
        </FlexContainer>
        </>
    );
}

export default Ergogen;
