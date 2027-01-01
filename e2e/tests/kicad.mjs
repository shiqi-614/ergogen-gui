// A Generate's KiCad projects: the ones the server made are downloads, the ones kicadgen did not make (the reply's
// results.errors, kicad.<pcb>) are rows marked failed in the same section, with why written out, in either language;
// a Generate with one of those opens the section by itself
import {assert, config, freshApp} from '../app.mjs';

// what the server said about the pcbs kicadgen made no project for (ergogen's kicadgenFailure)
const SAID = {
    ergo_cai_left: "KicadGen answered 400: Duplicate row_net 'home' and column_net 'pinky' found in 'thumb_near_home' and '['matrix_pinky_home']'",
    ergo_cai_right_trackball: 'KicadGen did not answer (ECONNREFUSED)',
};

// The server's reply to the next Generate, made here: the page's own run of the config it sends, as the server makes
// it, with a project for ergo_cai_right and none for the pcbs said (by default the other two)
const fakeGenerate = (page, said = SAID) => page.ev(`(() => {
    const real = window.fetch;
    window.fetch = async (url, options) => {
        if (!String(url).endsWith('/api/ergogen')) return real(url, options);
        window.fetch = real;
        const c = jsyaml.load(${config});
        const input = Object.fromEntries(['points', 'units', 'variables', 'outlines', 'pcbs', 'cases', 'assemblies'].map(k => [k, {...c[k]}]));
        const results = await window.ergogen.process({...input, is_preview: true}, true, () => {}, {skip: ['cases']});
        results.kicad = {ergo_cai_right: btoa('zip of ergo_cai_right')};
        results.errors = Object.fromEntries(Object.entries(${JSON.stringify(said)}).map(([pcb, why]) => ['kicad.' + pcb, why]));
        return new Response(JSON.stringify({message: 'Data received', results}), {status: 201, headers: {'Content-Type': 'application/json'}});
    };
})()`);

// the KiCad section's header (its title in the page's language), and its rows once it is open: their text, and the
// failed ones' reason written out
const section = title => `[...document.querySelectorAll('button.toggle')].find(b => b.firstElementChild?.textContent.endsWith(' ' + ${JSON.stringify(title)}))`;
const rows = title => `[...${section(title)}.parentElement.parentElement.children].slice(1).map(r => r.children[1].textContent)`;
const reason = pcb => `document.querySelector('[data-reason="${pcb}"]')?.textContent`;
const isOpen = title => `${section(title)}?.getAttribute('aria-expanded') === 'true'`;
const count = title => `+(${section(title)}?.lastElementChild.textContent)`;

// a Generate with the fake reply, its KiCad section once it says n projects (the made one, then the failed ones)
const generate = async (page, n, said) => {
    await fakeGenerate(page, said);
    await page.press('Generate');
    await page.until(`${count('KiCad projects')} === ${n} && !document.querySelector('[role="status"]')`, 120, `the KiCad section with its ${n} projects`);
};

export const tests = [
    {
        name: 'kicad: a KiCad project kicadgen did not make is shown failed in its section, opened by itself, with why, in English and in Chinese',
        async run(page, {url}) {
            await freshApp(page, url);
            await generate(page, 3);
            // open by itself, as two of its projects were not made: no click on its title
            assert(await page.ev(isOpen('KiCad projects')), 'the KiCad section should open by itself');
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
            await page.until(`!!${section('KiCad projects')}`, 10, 'the KiCad section in English');
            assert(await page.ev(isOpen('KiCad projects')), 'the KiCad section should stay open in the other language');

            // its title closes it, and it stays closed when the cases are made after the Generate (a download of a
            // case not made yet makes them): the KiCad projects, and the ones not made, are the same ones
            await page.ev(`${section('KiCad projects')}.click()`);
            assert(!await page.ev(isOpen('KiCad projects')), 'the KiCad section should close with its title');
            await page.ev(`(() => { window.e2eSaved = []; HTMLAnchorElement.prototype.click = function () { if (this.download) window.e2eSaved.push(this.download); }; })()`);
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ Cases'))?.click()`);
            await page.ev(`[...document.querySelectorAll('button[title="Preview right_middle.stl"]')][0].parentElement.firstElementChild.click()`);
            await page.until(`window.e2eSaved.includes('right_middle.stl')`, 180, 'the cases, made for a download');
            await page.until(`!document.querySelector('[role="status"]')`, 60, 'the run that made the cases to end');
            await new Promise(r => setTimeout(r, 300));
            // the list is the cases run's now: right_middle is made
            const title = await page.ev(`[...document.querySelectorAll('button[title="Preview right_middle.stl"]')][0].parentElement.firstElementChild.title`);
            assert(!/is made when clicked/.test(title), `right_middle.stl should be made now: "${title}"`);
            assert(await page.ev(count('KiCad projects')) === 3, `the KiCad section should keep its 3 projects: ${await page.ev(count('KiCad projects'))}`);
            assert(!await page.ev(isOpen('KiCad projects')), 'the KiCad section should stay closed when the cases are made');

            // the next Generate that does not make one opens it again; one that makes them all leaves it as it is
            await generate(page, 2, {ergo_cai_left: SAID.ergo_cai_left});
            assert(await page.ev(isOpen('KiCad projects')), 'the next Generate with a project not made should open the KiCad section again');
            await page.ev(`${section('KiCad projects')}.click()`);
            await generate(page, 1, {});
            assert(!await page.ev(isOpen('KiCad projects')), 'a Generate that made every project should leave the KiCad section closed');
            await page.ev(`${section('KiCad projects')}.click()`);
            const made = await page.ev(rows('KiCad projects'));
            assert(JSON.stringify(made) === JSON.stringify(['ergo_cai_right.zip']), `only the made project, no failed row: ${JSON.stringify(made)}`);

            // the next run of the config is a preview, without the Generate's projects and their errors
            await page.ev(`(() => { const m = window.monaco.editor.getModels()[0]; m.applyEdits([{range: m.getFullModelRange(), text: m.getValue() + '\\n'}]) })()`);
            await page.until(`!${section('KiCad projects')} && !document.querySelector('[data-ergogen-error]')`, 120, 'the KiCad section and its errors to go with the next run');
        },
    },
    {
        name: "kicad: a KiCad project downloads as the zip the server sent, byte for byte",
        async run(page, {url}) {
            await freshApp(page, url);
            // every project made: no failed one left in the error box
            await generate(page, 1, {});
            // the file the row saves, as the browser would: its name and its bytes
            await page.ev(`(() => {
                window.e2eSaved = [];
                HTMLAnchorElement.prototype.click = function () {
                    const name = this.download;
                    fetch(this.href).then(r => r.arrayBuffer()).then(data => window.e2eSaved.push({name, bytes: [...new Uint8Array(data)]}));
                };
            })()`);
            // all made, it stays closed: its title opens it
            await page.ev(`${section('KiCad projects')}.click()`);
            await page.until(isOpen('KiCad projects'), 10, 'the KiCad section open');
            await page.ev(`[...${section('KiCad projects')}.parentElement.parentElement.children][1].querySelector('button').click()`);
            await page.until(`window.e2eSaved.length === 1`, 30, 'the zip, saved');
            const [zip] = await page.ev(`window.e2eSaved`);
            assert(zip.name === 'ergo_cai_right.zip', `it should be ergo_cai_right.zip: ${zip.name}`);
            assert(String.fromCharCode(...zip.bytes) === 'zip of ergo_cai_right', `its bytes should be the server's: ${String.fromCharCode(...zip.bytes)}`);
        },
    },
];
