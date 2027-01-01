// A part of the page that fails to draw takes only itself down
import {assert, config, deleteFromList, freshApp} from '../app.mjs';

const broken = `[...document.querySelectorAll('[data-error-boundary]')].map(b => b.dataset.errorBoundary)`;
// a dev build of React also reports an error a boundary caught as uncaught: the one thrown on purpose is expected
const expected = page => { page.errors = page.errors.filter(e => !e.includes('broken on purpose')); };

export const tests = [
    {
        name: "errors: a case's parts panel that fails leaves the case, the list and the editor working",
        async run(page, {url}) {
            await freshApp(page, url);
            await page.ev(`window.__breakArea = "the case's parts"`);
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ Cases'))?.click()`);
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent === 'right_top.stl')?.click()`);
            await page.until(`${broken}.includes("the case's parts")`, 60, 'the panel to show its error');
            assert(await page.ev(`!!document.querySelector('canvas')`), 'the case should still be drawn');
            assert(await page.ev(`[...document.querySelectorAll('button')].some(b => b.textContent === 'right_middle.stl')`), 'the project list should still be there');
            assert(await page.ev(`!!window.monaco.editor.getModels()[0]`), 'the config editor should still be there');
            // fixed, it comes back
            await page.ev(`window.__breakArea = undefined`);
            await page.press('Try again');
            await page.until(`${broken}.length === 0 && document.querySelectorAll('.line').length > 0`, 30, 'the panel back');
            expected(page);
        },
    },
    {
        name: 'errors: a project list that fails leaves the preview and the editor working',
        async run(page, {url}) {
            await freshApp(page, url);
            await page.ev(`window.__breakArea = 'the project list'`);
            // a change to the config draws the list again
            await page.ev(`(() => { const m = window.monaco.editor.getModels()[0]; m.applyEdits([{range: m.getFullModelRange(), text: m.getValue() + '\\n'}]) })()`);
            await page.until(`${broken}.includes('the project list')`, 30, 'the list to show its error');
            assert(await page.ev(`!!document.querySelector('img, svg')`), 'the preview should still be there');
            await page.ev(`window.__breakArea = undefined`);
            await page.press('Try again');
            await page.until(`${broken}.length === 0 && [...document.querySelectorAll('button')].some(b => b.textContent.startsWith('▸ PCBs'))`, 30, 'the list back');
            expected(page);
        },
    },
    {
        name: 'errors: a pcb ergogen cannot make is shown as failed, and everything else is still made',
        async run(page, {url}) {
            await freshApp(page, url);
            // a pcb whose board edge is an outline the config does not have
            await page.ev(`(() => { const m = window.monaco.editor.getModels()[0]; const t = m.getValue(); const i = t.indexOf('\\ncases:');
                m.applyEdits([{range: m.getFullModelRange(), text: t.slice(0, i) + '\\n  e2e_broken:\\n    outlines:\\n      edge:\\n        outline: no_such_outline' + t.slice(i)}]) })()`);
            await page.until(`'e2e_broken' in jsyaml.load(${config}).pcbs`, 30, 'the broken pcb in the config');
            await page.until(`/pcbs.e2e_broken could not be made/.test(document.querySelector('[data-ergogen-error]')?.textContent ?? '')`, 120, 'the error to name it');
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ PCBs'))?.click()`);
            await page.until(`!!document.querySelector('[data-failed="e2e_broken"]')`, 10, 'its row, marked failed');
            assert(/e2e_broken.outlines.edge.outline/.test(await page.ev(`document.querySelector('[data-failed="e2e_broken"]').title`)), 'its row should say why');
            assert(await page.ev(`[...document.querySelectorAll('button')].some(b => b.textContent === 'ergo_cai_right.kicad_pcb')`), 'the other boards should still be made');
            // the editor underlines the line that names the missing outline, and the row goes there
            const line = await page.ev(`window.monaco.editor.getModels()[0].getValue().split('\\n').findIndex(l => l.includes('outline: no_such_outline')) + 1`);
            await page.until(`window.monaco.editor.getModelMarkers({owner: 'ergogen'}).some(m => m.startLineNumber === ${line})`, 30, 'the error marked on its line');
            await page.ev(`document.querySelector('[data-failed="e2e_broken"]').click()`);
            await page.until(`window.monaco.editor.getEditors()[0].getPosition().lineNumber === ${line}`, 10, 'the editor to show that line');
            // the page starts with the editor hidden: the jump shows it
            assert(await page.ev(`!!document.querySelector('.monaco-editor')?.offsetParent`), 'the jump should show the editor');
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ Cases'))?.click()`);
            assert(await page.ev(`[...document.querySelectorAll('button')].some(b => b.textContent === 'right_top.stl')`), 'the cases should still be made');
            // deleted from its row, the error goes
            await deleteFromList(page, 'PCBs', 'e2e_broken');
            await page.until(`!document.querySelector('[data-ergogen-error]')`, 120, 'the error to go');
        },
    },
    {
        name: 'errors: a module board GitHub does not give is named with its repo and commit, in English and in Chinese',
        async run(page, {url}) {
            // GitHub has no e2e_missing, and refuses e2e_refused
            page.githubAnswer = u => u.includes('/e2e_missing/') ? {status: 404, body: '404: Not Found'}
                : u.includes('/e2e_refused/') ? {status: 403, body: 'Forbidden'} : null;
            await freshApp(page, url);
            const example = await page.ev(config);
            // two pcbs, each with a module board of ErgoCai.modules that GitHub does not give
            const pcb = name => `\n  e2e_${name}:\n    modules:\n      mcu:\n        what:\n          github:\n`
                + `            repo: shiqi-614/ErgoCai.modules\n            file: mcu/e2e_${name}/e2e_${name}.kicad_pcb`;
            const i = example.indexOf('\ncases:');
            const text = example.slice(0, i) + pcb('missing') + pcb('refused') + example.slice(i);
            await page.ev(`(() => { const m = window.monaco.editor.getModels()[0]; m.applyEdits([{range: m.getFullModelRange(), text: ${JSON.stringify(text)}}]) })()`);
            const line = item => `[...document.querySelectorAll('[data-ergogen-error] div')].map(d => d.textContent).find(t => t.startsWith(${JSON.stringify(item)})) ?? ''`;
            // the file, its repo and the commit, and what to do
            const missing = /^pcbs\.e2e_missing could not be made: There is no file mcu\/e2e_missing\/e2e_missing\.kicad_pcb in shiqi-614\/ErgoCai\.modules \((commit [0-9a-f]{7}|branch main)\): it may have been removed or renamed\. If the config came from an example: reload the page, then pick the example again in the Example menu at the top left\.$/;
            await page.until(`${missing}.test(${line('pcbs.e2e_missing')})`, 120, 'the missing board, named');
            // GitHub's status: picking the example again would not help, so no hint
            const refused = /^pcbs\.e2e_refused could not be made: GitHub answered 403 to the download of mcu\/e2e_refused\/e2e_refused\.kicad_pcb from shiqi-614\/ErgoCai\.modules \((commit [0-9a-f]{7}|branch main)\)\. Try again later\.$/;
            assert(refused.test(await page.ev(line('pcbs.e2e_refused'))), `the refused board, named: ${await page.ev(line('pcbs.e2e_refused'))}`);
            // the editor says it where the config names the pcb
            assert(await page.ev(`window.monaco.editor.getModelMarkers({owner: 'ergogen'}).some(m => m.message.startsWith('pcbs.e2e_missing could not be made: There is no file') && m.message.includes('reload the page'))`),
                'the editor to say it under the pointer');
            // the other boards are still made
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ PCBs'))?.click()`);
            await page.until(`[...document.querySelectorAll('button')].some(b => b.textContent === 'ergo_cai_right.kicad_pcb')`, 30, 'the other boards');

            await page.choose(`document.querySelector('select[aria-label="Language"]')`, 'zh-CN');
            const missingZh = /^pcbs\.e2e_missing 生成失败：shiqi-614\/ErgoCai\.modules 里没有 mcu\/e2e_missing\/e2e_missing\.kicad_pcb 这个文件\((提交 [0-9a-f]{7}|分支 main)\)：可能删了或者改了名。配置要是从示例来的：先刷新页面，再在左上角的「示例」菜单里重新选一次。$/;
            await page.until(`${missingZh}.test(${line('pcbs.e2e_missing')})`, 30, 'the missing board, named in Chinese');
            const refusedZh = /^pcbs\.e2e_refused 生成失败：从 shiqi-614\/ErgoCai\.modules 下载 mcu\/e2e_refused\/e2e_refused\.kicad_pcb\((提交 [0-9a-f]{7}|分支 main)\)时，GitHub 回了 403。过一会儿再试。$/;
            assert(refusedZh.test(await page.ev(line('pcbs.e2e_refused'))), `the refused board, named in Chinese: ${await page.ev(line('pcbs.e2e_refused'))}`);
            await page.choose(`document.querySelector('select[aria-label="语言"]')`, 'en');

            // the config as it was, the errors go
            await page.ev(`(() => { const m = window.monaco.editor.getModels()[0]; m.applyEdits([{range: m.getFullModelRange(), text: ${JSON.stringify(example)}}]) })()`);
            await page.until(`!document.querySelector('[data-ergogen-error]')`, 120, 'the errors to go');
        },
    },
    {
        name: "errors: an error box whose line the config has shows that line when clicked: the run's error, and a part's",
        async run(page, {url}) {
            await freshApp(page, url);
            const example = await page.ev(config);
            const setText = text => page.ev(`(() => { const m = window.monaco.editor.getModels()[0]; m.applyEdits([{range: m.getFullModelRange(), text: ${JSON.stringify(text)}}]) })()`);
            const position = `window.monaco.editor.getEditors()[0].getPosition()`;
            await page.ev(`document.querySelector('button[title="Show the config editor"]').click()`);
            // the whole run fails, on a field the text has: the box itself is the link
            await setText('points:\n  zones:\n    matrix:\n      anchor:\n        shift: x\n');
            const box = `document.querySelector('[data-ergogen-error]')`;
            await page.until(`${box}?.textContent.includes('points.zones.matrix.anchor.shift')`, 60, "the run's error");
            assert(await page.ev(`${box}.classList.contains('located') && ${box}.title === 'Show line 5 in the config'`), `the box should say it shows line 5: ${await page.ev(`${box}.className + ' | ' + ${box}.title`)}`);
            await page.ev(`window.monaco.editor.getEditors()[0].setPosition({lineNumber: 1, column: 1})`);
            await page.ev(`${box}.click()`);
            await page.until(`${position}.lineNumber === 5 && ${position}.column === 9`, 10, 'the editor at line 5, column 9');
            // a part that cannot be made: its line in the box is the link
            const i = example.indexOf('\ncases:');
            await setText(example.slice(0, i) + '\n  e2e_broken:\n    outlines:\n      edge:\n        outline: no_such_outline' + example.slice(i));
            const item = `[...document.querySelectorAll('[data-ergogen-error] > div')].find(d => d.querySelector('b')?.textContent === 'pcbs.e2e_broken')`;
            await page.until(`!!${item}`, 120, "the part's line in the error box");
            const line = await page.ev(`${config}.split('\\n').findIndex(l => l.includes('outline: no_such_outline')) + 1`);
            assert(await page.ev(`${item}.classList.contains('located') && ${item}.title === 'Show line ${line} in the config'`), `the part's line should say it shows line ${line}`);
            assert(await page.ev(`!${box}.classList.contains('located')`), 'the box around the parts should not be a link itself');
            await page.ev(`${item}.click()`);
            await page.until(`${position}.lineNumber === ${line}`, 10, `the editor at line ${line}`);
            await setText(example);
            await page.until(`!document.querySelector('[data-ergogen-error]')`, 120, 'the errors to go');
        },
    },
];
