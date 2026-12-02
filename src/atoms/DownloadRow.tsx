import styled, {css} from "styled-components";
import {Dispatch, SetStateAction} from "react";
import DownloadIcon from "./DownloadIcon";
import TrashIcon from "./TrashIcon";
import {Spinner} from "./Loading";
import {Button, colors} from "../ui";
import {saveFile} from "../utils/saveFile";

type Props = {
    fileName: string,
    extension: string,
    content: string,
    preview?: string,
    // shown instead of the file name; an entry without content only previews
    label?: string,
    // the preview pane shows this file
    active?: boolean,
    setPreview: (preview: string) => void,
    setTabIndex: Dispatch<SetStateAction<number>> | undefined,
    // deletes what the row is from the config (after asking)
    onDelete?: () => void,
    // why ergogen could not make it, and showing where in the config
    error?: string,
    // not made yet, or made of an older config: opening it makes it
    state?: 'pending' | 'stale',
    onShowError?: () => void,
    // a row without content that downloads what this makes (a case's STL, an assembly's .glb), and what its download
    // button says: what it downloads, or why it cannot yet
    onDownload?: () => void,
    downloadTitle?: string,
    // its download being made: what is being done, in full and short (how many models are in)
    busy?: { what: string, short: string },
};

// download, name, whether it is made, delete: every row has the four columns, so that the names and the buttons line
// up down the list; a file with a preview shows a hand and lights up under the pointer, the one on show stays marked
const Row = styled.div<{ $previewable: boolean, $active: boolean }>`
  display: grid;
  grid-template-columns: 1.6rem minmax(0, 1fr) auto 1.6rem;
  column-gap: 0.4rem;
  align-items: center;
  margin-bottom: 0.3em;
  padding: 0.1rem 0.1rem 0.1rem 0.35rem;
  border-left: 0.2rem solid ${p => p.$active ? '#28a745' : 'transparent'};
  border-radius: 0.25rem;
  background: ${p => p.$active ? 'rgba(40, 167, 69, 0.18)' : 'transparent'};
  transition: background-color 150ms ease-in-out;

  ${p => p.$previewable && !p.$active && css`
    &:hover {
      background: rgba(255, 255, 255, 0.08);
    }
  `}
`;

// a file that only downloads: dimmer
const FileName = styled.div`
    overflow: hidden;
    text-overflow: ellipsis;
    color: #a6a6a6;
`;

// a file with a preview opens it when its name is clicked
const PreviewLink = styled.button<{ $active: boolean }>`
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 0.1rem 0;
    border: none;
    background: none;
    color: ${p => p.$active ? '#5fd17a' : '#ffffff'};
    font: inherit;
    text-align: left;
    cursor: pointer;

    &:hover {
      color: #5fd17a;
      text-decoration: underline;
    }
`;

// the download (green, grey when there is nothing to download) and the delete (outlined in red until pointed at)
const IconButton = styled(Button)`
    display: inline-flex;
    padding: 0.3rem;
    font-size: inherit;
`;

// a case or an assembly the preview has not made (again) yet
const Later = styled.span`
    color: ${colors.muted};
    font-size: 0.8rem;
    cursor: help;
`;

// a row of something ergogen could not make: its name in red, the reason under the pointer
const Failed = styled.div`
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: ${colors.dangerInk};
    cursor: help;
`;

const DownloadRow = ({fileName, extension, content, preview, label, active = false, setPreview, setTabIndex, onDelete, error, onShowError, state,
                         onDownload, downloadTitle, busy}: Props): JSX.Element => {
    const fullName = label || `${fileName}.${extension}`;
    const download = content ? () => saveFile(fullName, content) : onDownload;
    return (
        <Row $previewable={!!preview} $active={active}>
            <IconButton $variant="go" disabled={!download || !!busy} onClick={download}
                        title={busy ? busy.what : download ? downloadTitle ?? `Download ${fullName}`
                            : error ? `${fullName} could not be made: there is nothing to download`
                            : downloadTitle ?? 'Nothing to download'}>
                {busy ? <Spinner $size="1rem" role="status" aria-label={busy.what}/> : <DownloadIcon/>}
            </IconButton>
            {error ? (
                <Failed title={`${error}\n(click to show it in the config)`} data-failed={fileName} onClick={onShowError}>⚠ {fullName}: could not be made</Failed>
            ) : preview ? (
                <PreviewLink
                    $active={active}
                    title={`Preview ${fullName}`}
                    aria-current={active || undefined}
                    onClick={()=>{
                        setPreview(preview);
                        setTabIndex?.(0)
                    }}
                >
                    {fullName}
                </PreviewLink>
            ) : (
                <FileName>{fullName}</FileName>
            )}
            {busy ? <Later title={busy.what}>{busy.short}</Later>
                : state ? <Later title={state === 'pending' ? 'not made yet: opening it or its download makes it'
                    : 'made before the last change: opening it or its download makes it again'}>
                    {state === 'pending' ? 'not made yet' : '↻'}</Later> : <span/>}
            {onDelete ? (
                <IconButton $variant="danger" title={`Delete ${label || fileName}`} onClick={onDelete}>
                    <TrashIcon/>
                </IconButton>
            ) : <span/>}
        </Row>
    );
};

export default DownloadRow;
