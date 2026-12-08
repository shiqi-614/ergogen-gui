// The project list's rows: download at the left, the name, delete at the right, lined up; a download that cannot be
// had greyed, saying why; a case or an assembly not on show made when its download is clicked, of the config as it is
import {assert, config, deleteFromList, freshApp, near, openLayout} from '../app.mjs';

const open = (page, section) =>
    page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith(${JSON.stringify(`▸ ${section}`)}))?.click()`);

// a section's rows (it open): where each one's download, name and delete are, and what its download says; the two
// buttons are told apart by what they do, not by where they are
const rows = (page, section) => page.ev(`(() => {
    const header = [...document.querySelectorAll('button.toggle')].find(b => b.textContent.startsWith(${JSON.stringify(`▾ ${section}`)}));
    const box = e => { const r = e.getBoundingClientRect(); return {left: r.left, right: r.right}; };
    return [...header.parentElement.parentElement.children].slice(1).filter(r => r.children.length === 4).map(r => {
        const name = r.children[1];
        const remove = r.querySelector('button[title^="Delete "]');
        const download = [...r.querySelectorAll('button')].find(b => b !== name && b !== remove);
        return {name: name.textContent, remove: remove && box(remove), label: box(name),
            download: box(download), enabled: !download.disabled, title: download.title};
    });
})()`);

// a row's download button, and whether it can be clicked
const download = name => `[...document.querySelectorAll('button[title="Preview ${name}"]')].map(b => b.parentElement.firstElementChild)[0]`;
const enabled = name => `${download(name)}?.disabled === false`;

// what the page downloads, kept instead of saved: the file's name, size, first bytes, a .glb's node names and how high
// the mesh of each of its named nodes reaches (mm, its own z), and an STL's top (mm)
const catchDownloads = page => page.ev(`(() => {
    window.e2eSaved = [];
    HTMLAnchorElement.prototype.click = function () {
        if (!this.download) return;
        const name = this.download;
        fetch(this.href).then(r => r.arrayBuffer()).then(data => {
            const text = new TextDecoder().decode(data.slice(0, 20));
            const view = new DataView(data);
            const glb = text.startsWith('glTF') && JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, view.getUint32(12, true))));
            const heights = glb && Object.fromEntries(glb.nodes.filter(n => n.mesh !== undefined)
                .map(n => [n.name, glb.accessors[glb.meshes[n.mesh].primitives[0].attributes.POSITION].max[2]]));
            // a binary STL: an 80 byte header, the count, then 50 bytes a triangle, its normal and its three corners
            let top = null;
            if (name.endsWith('.stl')) for (let t = 0; t < view.getUint32(80, true); t++)
                for (let k = 0; k < 3; k++) top = Math.max(top ?? -Infinity, view.getFloat32(84 + 50 * t + 12 * (k + 1) + 8, true));
            window.e2eSaved.push({name, size: data.byteLength, text, nodes: glb ? glb.nodes.map(n => n.name) : null, heights, top});
        });
    };
})()`);

const saved = page => page.ev(`window.e2eSaved`);

// clicks a row's download with the pointer, as a person does
const clickDownload = async (page, name) => {
    await page.ev(`${download(name)}.scrollIntoView({block: 'center'})`);
    await page.click(await page.center(download(name), `the download of ${name}`));
};

// right_middle 1 mm lower: its body, combo, extruded 4 mm instead of 5
const LOWER_MIDDLE = ['  right_middle:\n    - what: outline\n      name: combo\n      extrude: 5', '  right_middle:\n    - what: outline\n      name: combo\n      extrude: 4'];
const lowerMiddle = async page => {
    const original = await page.ev(config);
    assert(original.includes(LOWER_MIDDLE[0]), 'the example should have right_middle extruded 5 mm');
    await page.ev(`window.monaco.editor.getModels()[0].setValue(${JSON.stringify(original.replace(...LOWER_MIDDLE))})`);
    await new Promise(r => setTimeout(r, 400));
};
// what a row's download says in every frame from now on (disabled or not, its title, the text beside the name), until
// framesOf is read
const recordFrames = (page, name) => page.ev(`(() => {
    window.e2eFrames = [];
    const frame = () => {
        const button = ${download(name)};
        const said = button && [button.disabled, button.title, button.parentElement.children[2].textContent].join(' | ');
        if (said && said !== window.e2eFrames[window.e2eFrames.length - 1]) window.e2eFrames.push(said);
        window.e2eRecording = requestAnimationFrame(frame);
    };
    frame();
})()`);
const framesOf = page => page.ev(`(cancelAnimationFrame(window.e2eRecording), window.e2eFrames)`);
// the layout editor is on show, no case or assembly
const inLayout = `document.querySelectorAll('svg title').length > 60 && !document.body.textContent.includes('Case (')`;
const near01 = (value, expected, what) => assert(Math.abs(value - expected) < 0.01, `${what} should be ${expected} mm high: ${value}`);

export const tests = [
    {
        name: 'downloads: every row has its download at the left, its name, its delete at the right, lined up down the list',
        async run(page, {url}) {
            await freshApp(page, url);
            // a pcb ergogen cannot make: its row can be deleted, and has nothing to download
            const original = await page.ev(config);
            const at = original.indexOf('\ncases:');
            await page.ev(`window.monaco.editor.getModels()[0].setValue(${JSON.stringify(original.slice(0, at)
                + '\n  e2e_broken:\n    outlines:\n      edge:\n        outline: no_such_outline' + original.slice(at))})`);
            for (const section of ['Config & points', 'PCBs', 'Cases', 'Assemblies']) await open(page, section);
            await page.until(`!!document.querySelector('[data-failed="e2e_broken"]')`, 120, 'the broken pcb in the list');

            const sections = {};
            for (const section of ['Config & points', 'PCBs', 'Cases', 'Assemblies']) sections[section] = await rows(page, section);
            const all = Object.values(sections).flat();
            assert(all.length >= 4 + 4 + 15 + 7, `every row should have its four columns: ${all.length} did`);
            for (const row of all) {
                assert(row.download.right <= row.label.left, `${row.name}: its download should be at the left of its name`);
                assert(!row.remove || row.label.right <= row.remove.left, `${row.name}: its delete should be at the right of its name`);
                near(row.download.left, all[0].download.left, 0.5, `${row.name}: its download should line up with the others`);
                near(row.label.left, all[0].label.left, 0.5, `${row.name}: its name should line up with the others`);
                if (row.remove) near(row.remove.right, sections.PCBs[0].remove.right, 0.5, `${row.name}: its delete should line up with the others`);
            }
            // what can be deleted has a delete, what cannot has none
            assert(sections['Config & points'].every(r => !r.remove), 'the config and points cannot be deleted');
            for (const section of ['PCBs', 'Cases', 'Assemblies']) assert(sections[section].every(r => r.remove), `every row of ${section} should have a delete`);

            // what there is to download is green, a case or an assembly not made yet too (its download makes it), what
            // cannot be made greyed with why
            const why = (row, words) => assert(!row.enabled && words.test(row.title), `${row.name}: its download should be greyed, saying why: "${row.title}"`);
            assert(sections['Config & points'].every(r => r.enabled) && sections.PCBs.filter(r => !r.name.includes('e2e_broken')).every(r => r.enabled),
                'the config, points and boards should download');
            why(sections.PCBs.find(r => r.name.includes('e2e_broken')), /e2e_broken could not be made/);
            for (const row of [...sections.Cases, ...sections.Assemblies])
                assert(row.enabled && /is made when clicked/.test(row.title), `${row.name}: not made yet, it should download, saying it is made then: "${row.title}"`);
            await deleteFromList(page, 'PCBs', 'e2e_broken');
            await page.until(`!document.querySelector('[data-failed="e2e_broken"]')`, 120, 'e2e_broken gone');
        },
    },
    {
        name: 'downloads: a case not on show is made when its download is clicked, of the config as it is',
        async run(page, {url}) {
            await freshApp(page, url);
            await catchDownloads(page);
            await open(page, 'Cases');
            await clickDownload(page, 'right_middle.stl');
            await page.until(`window.e2eSaved.length === 1`, 120, 'the STL, made');
            const [first] = await saved(page);
            assert(first.name === 'right_middle.stl', `it should be right_middle's STL: ${first.name}`);
            near01(first.top, 5, 'right_middle');
            assert(await page.ev(inLayout), 'the layout editor should stay on show');

            // the config changed: the next download is made of it, right after the edit, the button busy meanwhile
            await lowerMiddle(page);
            await recordFrames(page, 'right_middle.stl');
            await clickDownload(page, 'right_middle.stl');
            await page.until(`window.e2eSaved.length === 2`, 120, 'the STL, made again');
            near01((await saved(page))[1].top, 4, 'right_middle, 1 mm lower in the config,');
            await new Promise(r => setTimeout(r, 300));
            const frames = await framesOf(page);
            assert(frames.some(f => f.startsWith('true | Making the cases for right_middle.stl…')),
                `while it was made, its download should have been off, saying so: ${frames.join(' / ')}`);
            assert(frames[frames.length - 1].startsWith('false | Download right_middle.stl'), `after, it should download again: ${frames[frames.length - 1]}`);
            assert(await page.ev(inLayout), 'the layout editor should still be on show');
        },
    },
    {
        name: 'downloads: an assembly never opened downloads, its row saying what is being made until the file is saved',
        async run(page, {url}) {
            await freshApp(page, url);
            await catchDownloads(page);
            await open(page, 'Assemblies');
            await recordFrames(page, 'ergocai_left');
            await clickDownload(page, 'ergocai_left');
            await page.until(`window.e2eSaved.length === 1`, 240, 'the .glb, made');
            await new Promise(r => setTimeout(r, 300));
            const frames = await framesOf(page);
            const [glb] = await saved(page);
            assert(glb.name === 'ergocai_left.glb' && glb.text.startsWith('glTF'), `it should be a glTF file named for the assembly: ${glb.name}`);
            for (const node of ['ergocai_left', 'board', 'left_bottom', 'left_top', 'e-paper']) assert(glb.nodes.includes(node), `it should have ${node}: ${glb.nodes.slice(0, 12).join(', ')}…`);
            // the cases made, its models loaded (how many beside its name), the file exported: its download off meanwhile
            for (const [step, said] of [['the cases', /^true \| Making the cases for ergocai_left\.glb…/],
                ['the models', /^true \| Loading the 3D models of ergocai_left: \d+ of \d+ \| \d+\/\d+$/], ['the export', /^true \| Exporting ergocai_left\.glb…/]])
                assert(frames.some(f => said.test(f)), `while ${step} were made, its row should have said so: ${frames.join(' / ')}`);
            assert(frames[frames.length - 1].startsWith('false | Download ergocai_left.glb'), `after, it should download again: ${frames[frames.length - 1]}`);
            assert(await page.ev(inLayout), 'the layout editor should stay on show');
        },
    },
    {
        name: 'downloads: once its 3D view is left, an assembly and its cases still download, made of the config as it is then',
        async run(page, {url}) {
            await freshApp(page, url);
            await catchDownloads(page);
            await open(page, 'Cases');
            await open(page, 'Assemblies');
            await page.ev(`document.querySelector('button[title="Preview ergocai_right"]').click()`);
            await page.until(enabled('ergocai_right'), 240, "ergocai_right's .glb, once its models are in");
            assert(/^Download ergocai_right\.glb/.test(await page.ev(`${download('ergocai_right')}.title`)), 'it should say what it downloads');
            assert(!(await page.ev(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('.glb'))`)), 'the 3D view should have no download of its own');

            // back in the layout editor, the config changed there
            await openLayout(page);
            await page.until(inLayout, 30, 'the layout editor');
            await lowerMiddle(page);
            assert(await page.ev(enabled('ergocai_right')), `ergocai_right, no longer on show, should still download: "${await page.ev(`${download('ergocai_right')}.title`)}"`);
            await clickDownload(page, 'ergocai_right');
            await page.until(`window.e2eSaved.length === 1`, 240, 'the .glb, made');
            const [glb] = await saved(page);
            assert(glb.name === 'ergocai_right.glb' && glb.text.startsWith('glTF'), `it should be a glTF file named for the assembly: ${glb.name}, "${glb.text.slice(0, 4)}"`);
            for (const node of ['ergocai_right', 'board', 'right_bottom', 'right_middle', 'right_top', 'joystick']) assert(glb.nodes.includes(node), `it should have ${node}: ${glb.nodes.slice(0, 12).join(', ')}…`);
            near01(glb.heights.right_middle, 4, 'right_middle in the .glb, 1 mm lower in the config,');
            await clickDownload(page, 'right_middle.stl');
            await page.until(`window.e2eSaved.length === 2`, 120, 'the STL');
            near01((await saved(page))[1].top, 4, 'right_middle');
            assert(await page.ev(inLayout), 'the layout editor should stay on show');
        },
    },
    {
        name: 'downloads: an assembly\'s .glb comes from its row in the list, with the case parts shown',
        async run(page, {url}) {
            await freshApp(page, url);
            await catchDownloads(page);
            await open(page, 'Assemblies');
            await page.ev(`document.querySelector('button[title="Preview ergocai_right"]').click()`);
            await page.until(enabled('ergocai_right'), 240, "ergocai_right's .glb, once its models are in");
            await clickDownload(page, 'ergocai_right');
            await page.until(`window.e2eSaved.length === 1`, 60, 'the .glb');
            const [glb] = await saved(page);
            assert(glb.name === 'ergocai_right.glb' && glb.text.startsWith('glTF'), `it should be a glTF file named for the assembly: ${glb.name}, "${glb.text.slice(0, 4)}"`);
            for (const node of ['ergocai_right', 'board', 'right_bottom', 'right_top']) assert(glb.nodes.includes(node), `it should have ${node}: ${glb.nodes.slice(0, 12).join(', ')}…`);

            // a case part switched off in the view stays out of the file
            await page.ev(`[...document.querySelectorAll('label')].find(l => l.textContent.trim() === 'right_top').querySelector('input').click()`);
            await page.until(enabled('ergocai_right'), 30, 'the .glb again');
            await clickDownload(page, 'ergocai_right');
            await page.until(`window.e2eSaved.length === 2`, 60, 'the second .glb');
            const second = (await saved(page))[1];
            assert(!second.nodes.includes('right_top') && second.nodes.includes('right_bottom'), 'right_top, switched off, should not be in it');

            // a file in the list downloads as it is: the board
            await open(page, 'PCBs');
            await clickDownload(page, 'ergo_cai_right.kicad_pcb');
            await page.until(`window.e2eSaved.length === 3`, 10, 'the board');
            const pcb = (await saved(page))[2];
            assert(pcb.name === 'ergo_cai_right.kicad_pcb' && pcb.text.startsWith('(kicad_pcb'), `it should be the board: ${pcb.name}, "${pcb.text}"`);
        },
    },
    {
        name: 'downloads: the list and the forms it opens follow the language menu, in Chinese and back in English',
        async run(page, {url}) {
            await freshApp(page, url);
            const headers = `[...document.querySelectorAll('button.toggle')].map(b => b.firstElementChild.textContent)`;
            const dialog = `(() => { const d = document.querySelector('[role="dialog"]'); return d && {
                title: d.querySelector('.head span').textContent, close: d.querySelector('.head button').title,
                labels: [...d.querySelectorAll('.field > :first-child')].map(e => e.textContent),
                buttons: [...d.querySelectorAll('.buttons button')].map(b => b.textContent)} })()`;
            await page.choose(`document.querySelector('select[aria-label="Language"]')`, 'zh-CN');
            await page.until(`${headers}.join() === '▸ 单位,▸ 配置和点位,▸ PCB,▸ 外壳,▸ 装配'`, 10, 'the sections in Chinese');
            assert(await page.ev(`document.querySelector('h3').firstChild.textContent`) === '项目', 'the list\'s title');
            const adds = await page.ev(`[...document.querySelectorAll('button.new')].map(b => b.title).join()`);
            assert(adds === '新建单位,新建 PCB,新建外壳,新建装配', `what each + adds: ${adds}`);

            await page.ev(`[...document.querySelectorAll('button.toggle')].find(b => b.textContent.startsWith('▸ 单位')).click()`);
            await page.until(`/^\\d+ 处使用$/.test(document.querySelector('.unit .uses')?.textContent)`, 10, 'how often a unit is used');
            await open(page, 'PCB');
            const row = await page.ev(`(() => { const r = document.querySelector('button[title="预览 ergo_cai_right.kicad_pcb"]').parentElement;
                return [...r.querySelectorAll('button')].map(b => b.title) })()`);
            assert(row.join() === '下载 ergo_cai_right.kicad_pcb,预览 ergo_cai_right.kicad_pcb,删除 ergo_cai_right', `a row's buttons: ${row}`);

            await page.ev(`document.querySelector('button[title="新建 PCB"]').click()`);
            await page.until(`${dialog}?.title === '新建 PCB'`, 10, 'the new PCB form');
            const form = await page.ev(dialog);
            assert(form.close === '关闭' && form.buttons.join() === '取消,添加' && form.labels.join() === '名称,创建方式,PCB,镜像', `the form: ${JSON.stringify(form)}`);
            await page.ev(`[...document.querySelectorAll('[role="dialog"] .buttons button')].find(b => b.textContent === '取消').click()`);
            await page.until(`!document.querySelector('[role="dialog"]')`, 10, 'the form closed');
            await page.ev(`document.querySelector('button[title="删除 ergo_cai_right"]').click()`);
            await page.until(`${dialog}?.title === '删除 PCB ergo_cai_right？'`, 10, 'the delete, asked');
            assert((await page.ev(dialog)).buttons.join() === '取消,删除', 'its buttons');
            assert(await page.ev(`document.querySelector('[role="dialog"]').innerText.includes('一起删掉的还有：')`), 'what goes with it');
            await page.ev(`[...document.querySelectorAll('[role="dialog"] .buttons button')].find(b => b.textContent === '取消').click()`);
            await page.until(`!document.querySelector('[role="dialog"]')`, 10, 'the delete, not done');

            await page.choose(`document.querySelector('select[aria-label="语言"]')`, 'en');
            await page.until(`${headers}.join() === '▾ Units,▸ Config & points,▾ PCBs,▸ Cases,▸ Assemblies'`, 10, 'the sections back in English');
            assert(await page.ev(`!!document.querySelector('button[title="Preview ergo_cai_right.kicad_pcb"]')`), 'a row, in English');
        },
    },
];
