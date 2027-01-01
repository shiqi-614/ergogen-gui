import React, {createContext, Dispatch, SetStateAction, useCallback, useContext, useEffect, useRef, useState} from 'react';
import { DebouncedFunc } from "lodash-es";
import yaml from "js-yaml";
import debounce from "lodash.debounce";
import { useLocalStorage } from 'react-use';
import { jsonRequest } from '../utils/jsonRequest';
import { NO_ANSWER, replyError } from '../utils/replyError';
import { fromBase64 } from '../utils/fromBase64';

type Props = {
    initialInput: string,
    children: React.ReactNode[] | React.ReactNode,
};

type Results = { [key: string]: any|Results };

type ContextProps = {
    configInput: string | undefined,
    setConfigInput: Dispatch<SetStateAction<string | undefined>>,
    processInput: DebouncedFunc<(textInput: string | undefined, options?: ProcessOptions) => Promise<void>>,
    error: string | null,
    results: Results | null,
    // an ergogen run is in progress
    running: boolean,
    debug: boolean,
    setDebug: Dispatch<SetStateAction<boolean>>,
    autoGen: boolean,
    setAutoGen: Dispatch<SetStateAction<boolean>>,
    autoGen3D: boolean,
    setAutoGen3D: Dispatch<SetStateAction<boolean>>,
    // whether what is on show needs the cases (a case, an assembly): without, a run leaves them out, which is
    // most of its time, and the last ones made stay, marked results.casesStale
    setWantCases: (want: boolean) => void,
    // the results with the cases and assemblies made of the config as it is now, for a download: the last ones if they
    // are of this text, else a run's with them (one run for a text, however many ask); null if the config cannot be made
    makeCases: () => Promise<Results | null>,
};

type ProcessOptions = {
    is_preview: boolean,
    setProcessing?: (state: boolean) => void
};

export const ConfigContext = createContext<ContextProps | null>(null);
export const CONFIG_LOCAL_STORAGE_KEY = 'LOCAL_STORAGE_CONFIG'

// ergogen hands over each case as a binary STL: bytes when it runs in this page, base64 when it ran on the server
function stlBlob(stl: Uint8Array<ArrayBuffer> | string): Blob {
  const bytes = typeof stl === 'string' ? fromBase64(stl) : stl;
  return new Blob([bytes], { type: 'model/stl' });
}

// each case's STL as a Blob, in place
const withBlobs = (results: Results | null) => {
    for (const caseObj of Object.values((results?.cases ?? {}) as Record<string, Record<string, any>>)) {
        if (caseObj.stl && !(caseObj.stl instanceof Blob)) caseObj.stl = stlBlob(caseObj.stl);
    }
    return results;
};


const GENERATE_TIMEOUT_MS = 3 * 60 * 1000;

const ConfigContextProvider = ({initialInput, children}: Props) => {
    const [configInput, setConfigInput] = useLocalStorage<string>(CONFIG_LOCAL_STORAGE_KEY, initialInput);
    const [error, setError] = useState<string|null>(null);
    const [results, setResults] = useState<Results|null>(null);
    // runs in progress: a new one can start while another still runs
    const [runs, setRuns] = useState<number>(0);
    const [debug, setDebug] = useState<boolean>(true);
    const [autoGen, setAutoGen] = useState<boolean>(true);
    const [autoGen3D, setAutoGen3D] = useState<boolean>(false);
    const wantCases = useRef(false);
    // the results of the last run that made the cases and assemblies, and the config they were made from
    const lastCases = useRef<{ text: string | undefined, results: Results } | null>(null);
    // the run with the cases that a download is waiting for, and the config it makes
    const making = useRef<{ text: string | undefined, run: Promise<Results | null> } | null>(null);
    // the config in the editor now, for a run that ends after another edit
    const textNow = useRef(configInput);
    textNow.current = configInput;


    const parseConfig = (inputString: string): [string, { [key: string]: any[] }] => {
        let type = 'UNKNOWN';
        let parsedConfig = null;

        try {
            parsedConfig = JSON.parse(inputString);
            type = 'JSON';
        } catch (e: unknown) {
            // Input is not valid JSON
        }

        try {
            parsedConfig = yaml.load(inputString);
            type = 'YAML';
        } catch (e: unknown) {
            // Input is not valid YAML
        }

        return [type, parsedConfig]
    };

    // What ergogen is given: only these sections of the config. If there is no 'points' key we send the input to
    // Ergogen as-is, it could be KLE or invalid.
    const inputOf = (textInput: string | undefined, is_preview: boolean) => {
        const [,parsedConfig] = parseConfig(textInput ?? '');
        return {
            points: {...parsedConfig?.points},
            units: {...parsedConfig?.units},
            variables: {...parsedConfig?.variables},
            outlines: {...parsedConfig?.outlines},
            pcbs: {...parsedConfig?.pcbs},
            cases: {...parsedConfig?.cases},
            assemblies: {...parsedConfig?.assemblies},
            is_preview,
            raw: textInput
        };
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const processInput = useCallback(
        debounce(async (textInput: string | undefined, 
            options: ProcessOptions = { 
                is_preview: true, 
            }
        ) => {
            let results = null;
            const inputConfig = inputOf(textInput, options.is_preview);

            setError(null);


            setRuns(n => n + 1);
            try {
                options.setProcessing?.(true);
                console.log("Current Environment:", import.meta.env.MODE);
                // @ts-ignore
                window.stage = import.meta.env.MODE || 'production';
                if (options.is_preview) {
                    console.log("is preview");
                    const skipCases = !wantCases.current;
                    results = await window.ergogen.process(
                        inputConfig,
                        debug, // debug
                        (m: string) => console.log(m), // logger
                        // an outline, pcb, case or assembly that fails is left out, in results.errors, and the rest shown
                        {tolerant: true, skip: skipCases ? ['cases'] : []}
                    );
                    if (results && skipCases) {
                        // the cases as they were last made, until one is on show again or downloaded
                        results.cases = lastCases.current?.results.cases;
                        results.assemblies = lastCases.current?.results.assemblies;
                        results.casesStale = !lastCases.current || lastCases.current.text !== textInput;
                    } else if (results) {
                        lastCases.current = {text: textInput, results};
                    }
                } else {
                    console.log("get result from ergogen api");
                    // https://ergo.shiqi614.win/api/ergogen
                    // http://localhost:3001/api/ergogen
                    let apiUrl = import.meta.env.VITE_ERGOGEN_API_URL;
                    console.log("Current api URL:" + apiUrl);
                    if (apiUrl) {
                        // generating the KiCad project takes a while, give up after 3 minutes
                        const controller = new AbortController();
                        const timer = setTimeout(() => controller.abort(), GENERATE_TIMEOUT_MS);
                        let postResponse: Response;
                        try {
                            const {headers, body} = await jsonRequest(JSON.stringify(inputConfig));
                            postResponse = await fetch(apiUrl, {
                                method: 'POST',
                                headers,
                                body,
                                signal: controller.signal
                            });
                        } catch (e: unknown) {
                            if (controller.signal.aborted) {
                                throw new Error(`Generate timed out after ${GENERATE_TIMEOUT_MS / 60000} minutes`);
                            }
                            // no reply at all, which fetch says only as "Failed to fetch"
                            if (e instanceof TypeError) throw new Error(NO_ANSWER);
                            throw e;
                        } finally {
                            clearTimeout(timer);
                        }
                        if (!postResponse.ok) {
                            // Handle 400 and 500-level errors
                            throw new Error(await replyError(postResponse));
                        }
                        const data = await postResponse.json();

                        results = data.results;
                    }
                }

            } catch (e: unknown) {
                if(!e) return;
                if (typeof e === "string"){
                    setError(e);
                }
                if (typeof e === "object"){
                    // @ts-ignore
                    setError(e.toString());
                }
                console.log(e);
                options.setProcessing?.(false);
                return;
            } finally {
                setRuns(n => n - 1);
            }
            withBlobs(results);
            options.setProcessing?.(false);
            setResults(results);

        }, 300),
        [window.ergogen]
    );

    // a case or an assembly on show: one more run, with the cases, when the ones there are were made of an older config
    const setWantCases = (want: boolean) => {
        const was = wantCases.current;
        wantCases.current = want;
        if (want && !was && (results?.casesStale || !results) && autoGen) processInput(configInput, {is_preview: true});
    };

    const makeCases = (): Promise<Results | null> => {
        const text = configInput;
        if (lastCases.current?.text === text) return Promise.resolve(lastCases.current.results);
        if (making.current?.text !== text) {
            const run = (async () => {
                setRuns(n => n + 1);
                try {
                    const made = withBlobs(await window.ergogen.process(inputOf(text, true), debug, (m: string) => console.log(m), {tolerant: true}));
                    lastCases.current = {text, results: made as Results};
                    // the list shows them, unless the config has changed since; the KiCad projects a Generate made stay,
                    // and so do the ones it could not make (kicad.<pcb> in its errors)
                    if (textNow.current === text) setResults(shown => ({...made, kicad: shown?.kicad,
                        errors: {...made?.errors, ...Object.fromEntries(Object.entries(shown?.errors ?? {}).filter(([item]) => item.startsWith('kicad.')))}}));
                    return made;
                } catch (e: unknown) {
                    console.log(e);
                    return null;
                } finally {
                    setRuns(n => n - 1);
                    if (making.current?.run === run) making.current = null;
                }
            })();
            making.current = {text, run};
        }
        return making.current.run;
    };

    useEffect(() => {
        if(autoGen) {
            processInput(configInput, { is_preview: true});
        }
    }, [configInput, processInput]);


    return (
        <ConfigContext.Provider
            value={ {
                configInput,
                setConfigInput,
                processInput,
                error,
                results,
                running: runs > 0,
                debug,
                setDebug,
                autoGen,
                setAutoGen,
                autoGen3D,
                setAutoGen3D,
                setWantCases,
                makeCases,
            } }
        >
            { children }
        </ConfigContext.Provider>
    );
};

export default ConfigContextProvider;

export const useConfigContext = () => useContext(ConfigContext);
