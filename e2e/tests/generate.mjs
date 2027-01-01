// Generate sends the config at the click, whatever the page does next: a preview asked for within the 300 ms the
// previews wait (typing on, an edit) runs after it, as previews do, and no longer takes its place
import {assert, config, freshApp} from '../app.mjs';

export const tests = [
    {
        name: 'generate: a click on Generate sends the config, also when it is edited within 300 ms of the click',
        async run(page, {url}) {
            await freshApp(page, url);
            // the POSTs to the server, answered once the test says so, with the page's own run of the config they carry;
            // and each of the page's ergogen runs: when it started, of which config
            await page.ev(`(() => {
                const real = window.fetch, run = window.ergogen.process;
                window.__posts = [];
                window.__runs = [];
                window.ergogen.process = (input, ...rest) => { window.__runs.push({at: performance.now(), raw: input.raw}); return run(input, ...rest); };
                window.fetch = async (url, options) => {
                    if (!String(url).endsWith('/api/ergogen')) return real(url, options);
                    const sent = JSON.parse(await new Response(options.body.stream().pipeThrough(new DecompressionStream('gzip'))).text());
                    window.__posts.push(sent);
                    await new Promise(answer => { window.__answer = answer; });
                    const results = await run({...sent, is_preview: true}, true, () => {}, {skip: ['cases']});
                    return new Response(JSON.stringify({message: 'Data received', results}), {status: 201, headers: {'Content-Type': 'application/json'}});
                };
            })()`);
            const clicked = await page.ev(config);
            // the click, and an edit right after it, in the same task: well within the 300 ms
            const editedAt = await page.ev(`(() => {
                [...document.querySelectorAll('button')].find(b => b.textContent === 'Generate').click();
                window.monaco.editor.getModels()[0].setValue(${config} + '\\n# typed on after Generate\\n');
                return performance.now();
            })()`);
            await page.until(`window.__posts.length === 1`, 10, 'the Generate request');
            const sent = await page.ev(`window.__posts[0]`);
            assert(sent.is_preview === false && sent.raw === clicked,
                `the Generate should send the config as it was at the click: is_preview ${sent.is_preview}, raw ${sent.raw === clicked ? 'that config' : 'another'}`);
            assert(await page.ev(`[...document.querySelectorAll('button')].some(b => b.textContent === 'Processing...' && b.disabled)`),
                'Generate should say Processing... while the server works');
            await page.until(`window.__runs.some(r => r.raw === ${config})`, 30, 'the preview of the edit');
            await page.ev(`window.__answer()`);
            await page.until(`[...document.querySelectorAll('button')].some(b => b.textContent === 'Generate' && !b.disabled)`, 60, 'Generate once the server has answered');
            // the edit is previewed as before: once, 300 ms after it
            const edited = await page.ev(`window.__runs.filter(r => r.raw === ${config}).map(r => r.at)`);
            assert(edited.length === 1 && edited[0] - editedAt >= 300,
                `the edit should be previewed once, not before 300 ms: ${JSON.stringify(edited.map(at => Math.round(at - editedAt)))} ms after it`);
            assert(await page.ev(`window.__posts.length`) === 1, 'one Generate, one request');
        },
    },
];
