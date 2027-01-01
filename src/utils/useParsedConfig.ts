import {useMemo} from "react";
import yaml from "js-yaml";

// The config's text read as YAML, null while it doesn't parse; read again only when the text changes
export const useParsedConfig = (text: string): any => useMemo(() => {
    try {
        return yaml.load(text) as any;
    } catch (e: unknown) {
        return null;
    }
}, [text]);
