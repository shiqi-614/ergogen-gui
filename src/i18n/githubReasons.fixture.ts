// What ergogen says of a file it could not get from GitHub (kicad/github_fetcher.js and its tests,
// test/unit/github_errors.js): one of each, for zh.test.ts and reasonHints.test.ts
const newest = (why: string, when: string) => 'There is no file mcu/ErgoCai_card_2x20/ErgoCai_card_2x20.kicad_pcb in shiqi-614/ErgoCai.modules '
    + `at commit 423ebf7. That is the newest commit known here, as GitHub did not answer which one is the newest (${why}); `
    + `the file may have been added since. Try again ${when}.`;
export const GITHUB = {
    missing: 'There is no file mcu/ErgoCai_card_2x25/ErgoCai_card_2x25.kicad_pcb in shiqi-614/ErgoCai.modules (commit 368cd9a): it may have been removed or renamed',
    missingOnMain: 'There is no file mcu/x/x.kicad_pcb in test-branch/modules (branch main): it may have been removed or renamed',
    limited: newest('it answers 60 requests an hour, and they are used up', 'in 23 minutes'),
    limitedAMinute: newest('it answers 60 requests an hour, and they are used up', 'in a minute'),
    answered: newest('it answered 500', 'later'),
    unreachableCheck: newest('it could not be reached (ECONNREFUSED)', 'later'),
    lateCheck: newest('it did not answer in time', 'later'),
    status: 'GitHub answered 403 to the download of mcu/x/x.kicad_pcb from test-status/modules (commit 1234567). Try again later.',
    unreachable: 'Could not reach GitHub to download mcu/x/x.kicad_pcb from test-unreachable/modules (commit 1234567): ECONNREFUSED. Try again later.',
    timeout: 'GitHub did not answer in time to the download of mcu/x/x.kicad_pcb from test-late/modules (commit 1234567). Try again later.',
};
