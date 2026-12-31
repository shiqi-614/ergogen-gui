import type {Messages} from "../i18n/en";

// What to do about a reason the page shows (an item ergogen could not make, a Generate that failed), said after it in
// the page's language (en.ts, zh.ts: hints): the hint of the first pattern that matches the whole reason, an "Error: "
// before it left out. The patterns read the English words the reason is given in, as zh.ts does.
const HINTS: [RegExp, keyof Messages['hints']][] = [
    // ergogen (kicad/github_fetcher.js): a file the config names is not in its repo at the newest commit GitHub named,
    // or on its main branch. One the page's own example names is there at the page's commit: the page is older than
    // the library
    [/^There is no file .+ in \S+ \((?:commit|branch) \S+\): it may have been removed or renamed$/, 'exampleAgain'],
];

export const hintOf = (t: Messages, reason: string): string | null => {
    const plain = reason.replace(/^Error: /, '');
    const found = HINTS.find(([pattern]) => pattern.test(plain));
    return found ? t.hints[found[1]] : null;
};

// said, the words for reason, with the hint for reason after it, if it has one
export const withHint = (t: Messages, reason: string, said: string): string => {
    const hint = hintOf(t, reason);
    return hint ? t.hinted(said, hint) : said;
};
