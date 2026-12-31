// A Generate's KiCad projects: the ones the server made are downloads, the ones kicadgen did not make (the reply's
// results.errors, kicad.<pcb>) are rows marked failed in the same section, with why written out, in either language
import {assert, config, freshApp} from '../app.mjs';

// what the server said about the pcbs kicadgen made no project for (ergogen's kicadgenFailure)
const SAID = {
    ergo_cai_left: "KicadGen answered 400: Duplicate row_net 'home' and column_net 'pinky' found in 'thumb_near_home' and '['matrix_pinky_home']'",
    ergo_cai_right_trackball: 'KicadGen did not answer (ECONNREFUSED)',
};

// The server's reply to the next Generate, made here: the page's own run of the config it sends, as the server makes
// it, with a project for ergo_cai_right and none for the other two
const fakeGenerate = page => page.ev(`(() => {
    const real = window.fetch;
    window.fetch = async (url, options) => {
        if (!String(url).endsWith('/api/ergogen')) return real(url, options);
        window.fetch = real;
        const c = jsyaml.load(${config});
        const input = Object.fromEntries(['points', 'units', 'variables', 'outlines', 'pcbs', 'cases', 'assemblies'].map(k => [k, {...c[k]}]));
        const results = await window.ergogen.process({...input, is_preview: true}, true, () => {}, {skip: ['cases']});
        results.kicad = {ergo_cai_right: btoa('zip of ergo_cai_right')};
        results.errors = Object.fromEntries(Object.entries(${JSON.stringify(SAID)}).map(([pcb, why]) => ['kicad.' + pcb, why]));
        return new Response(JSON.stringify({message: 'Data received', results}), {status: 201, headers: {'Content-Type': 'application/json'}});
    };
})()`);

// the KiCad section's header (its title in the page's language), and its rows once it is open: their text, and the
// failed ones' reason written out
const section = title => `[...document.querySelectorAll('button.toggle')].find(b => b.firstElementChild?.textContent.endsWith(' ' + ${JSON.stringify(title)}))`;
const rows = title => `[...${section(title)}.parentElement.parentElement.children].slice(1).map(r => r.children[1].textContent)`;
const reason = pcb => `document.querySelector('[data-reason="${pcb}"]')?.textContent`;

export const tests = [
    {
        name: 'kicad: a KiCad project kicadgen did not make is shown failed in its section, with why, in English and in Chinese',
        async run(page, {url}) {
            await freshApp(page, url);
            await fakeGenerate(page);
            await page.press('Generate');
            await page.until(`+(${section('KiCad projects')}?.lastElementChild.textContent) === 3`, 120, 'the KiCad section with its 3 projects');
            await page.ev(`${section('KiCad projects')}.click()`);
            const shown = await page.ev(rows('KiCad projects'));
            assert(JSON.stringify(shown) === JSON.stringify(['ergo_cai_right.zip', '⚠ ergo_cai_left: could not be made', '⚠ ergo_cai_right_trackball: could not be made']),
                `the made project, then the two that were not: ${JSON.stringify(shown)}`);
            for (const [pcb, why] of Object.entries(SAID)) {
                assert(await page.ev(reason(pcb)) === why, `${pcb}'s row should say why: ${await page.ev(reason(pcb))}`);
                assert((await page.ev(`document.querySelector('[data-failed="${pcb}"]').title`)).startsWith(why), `${pcb}'s row should say why under the pointer`);
            }
            // the made one still downloads
            assert(await page.ev(`[...${section('KiCad projects')}.parentElement.parentElement.children][1].querySelector('button').disabled === false`), 'ergo_cai_right.zip should download');
            // the error box says it too, and the row goes to the pcb in the config
            const box = await page.ev(`document.querySelector('[data-ergogen-error]')?.textContent ?? ''`);
            assert(box.includes(`kicad.ergo_cai_left could not be made: ${SAID.ergo_cai_left}`), `the error box should name it: ${box}`);
            const line = await page.ev(`${config}.split('\\n').findIndex(l => l === '  ergo_cai_left:' || l === '  ergo_cai_left: ') + 1`);
            assert(line > 0, 'the config should have the pcb ergo_cai_left');
            await page.ev(`document.querySelector('[data-failed="ergo_cai_left"]').click()`);
            await page.until(`window.monaco.editor.getEditors()[0].getPosition().lineNumber === ${line}`, 10, 'the editor to show the pcb');

            await page.choose(`document.querySelector('select[aria-label="Language"]')`, 'zh-CN');
            await page.until(`!!${section('KiCad 项目')}`, 10, 'the KiCad section in Chinese');
            const zh = await page.ev(rows('KiCad 项目'));
            assert(JSON.stringify(zh) === JSON.stringify(['ergo_cai_right.zip', '⚠ ergo_cai_left：生成失败', '⚠ ergo_cai_right_trackball：生成失败']), `in Chinese: ${JSON.stringify(zh)}`);
            assert(await page.ev(reason('ergo_cai_left')) === "KicadGen 回了一个错误(400)：Duplicate row_net 'home' and column_net 'pinky' found in 'thumb_near_home' and '['matrix_pinky_home']'",
                `ergo_cai_left's reason in Chinese: ${await page.ev(reason('ergo_cai_left'))}`);
            assert(await page.ev(reason('ergo_cai_right_trackball')) === 'KicadGen 没有回应(ECONNREFUSED)', `the trackball's reason in Chinese: ${await page.ev(reason('ergo_cai_right_trackball'))}`);
            await page.choose(`document.querySelector('select[aria-label="语言"]')`, 'en');

            // the next run of the config is a preview, without the Generate's projects and their errors
            await page.ev(`(() => { const m = window.monaco.editor.getModels()[0]; m.applyEdits([{range: m.getFullModelRange(), text: m.getValue() + '\\n'}]) })()`);
            await page.until(`!${section('KiCad projects')} && !document.querySelector('[data-ergogen-error]')`, 120, 'the KiCad section and its errors to go with the next run');
        },
    },
];
