// The GUI's languages. Each one's words are in a file of their own, with the same keys as English's (Messages); the
// language picked is kept in the browser, and until one is picked it is the browser's own, if it is one of these.
// Every part of the GUI has its words here. What ergogen itself says (its errors), and the words built into the config
// editor (Monaco) and the board's viewer (KiCanvas), stay in English.
import {ReactNode, createContext, useContext, useEffect} from "react";
import {useLocalStorage} from "react-use";
import en, {Messages} from "./en";
import zh from "./zh";

export type {Messages};
// a message worked out without a language, e.g. by the hand's fit: the panel shows it in the one picked
export type Msg = (t: Messages) => string;

export const LANGS = {en: {name: 'English', words: en}, 'zh-CN': {name: '中文', words: zh}};
export type Lang = keyof typeof LANGS;

export const LANG_STORAGE_KEY = 'LOCAL_STORAGE_LANG';

const browserLang = (): Lang => /^zh\b/i.test(navigator.language) ? 'zh-CN' : 'en';

const LangContext = createContext<{ lang: Lang, setLang: (lang: Lang) => void }>({lang: 'en', setLang: () => undefined});

export const LangProvider = ({children}: { children: ReactNode }): JSX.Element => {
    const [stored, setLang] = useLocalStorage<Lang>(LANG_STORAGE_KEY);
    const lang = stored && stored in LANGS ? stored : browserLang();
    // the page's language, for the fonts the browser picks (Chinese forms of the characters, not Japanese ones)
    useEffect(() => {
        document.documentElement.lang = lang;
    }, [lang]);
    return <LangContext.Provider value={{lang, setLang}}>{children}</LangContext.Provider>;
};

export const useLang = () => useContext(LangContext);

// the words of the language picked
export const useT = (): Messages => LANGS[useLang().lang].words;

// the menu of the languages, in the page's header
export const LangMenu = (): JSX.Element => {
    const {lang, setLang} = useLang();
    return (
        <select aria-label={LANGS[lang].words.language} value={lang} onChange={e => setLang(e.target.value as Lang)}>
            {Object.entries(LANGS).map(([value, {name}]) => <option key={value} value={value}>{name}</option>)}
        </select>
    );
};
