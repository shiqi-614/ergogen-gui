// The project list's rows: download at the left, the name, delete at the right, lined up; a download that cannot be
// had yet greyed, saying why; an assembly's .glb downloaded from its row
import {assert, config, deleteFromList, freshApp, near} from '../app.mjs';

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

// what the page downloads, kept instead of saved: the file's name, size, first bytes, and a .glb's node names
const catchDownloads = page => page.ev(`(() => {
    window.e2eSaved = [];
    HTMLAnchorElement.prototype.click = function () {
        if (!this.download) return;
        const name = this.download;
        fetch(this.href).then(r => r.arrayBuffer()).then(data => {
            const text = new TextDecoder().decode(data.slice(0, 20));
            const glb = text.startsWith('glTF') && JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, new DataView(data).getUint32(12, true))));
            window.e2eSaved.push({name, size: data.byteLength, text, nodes: glb ? glb.nodes.map(n => n.name) : null});
        });
    };
})()`);

const saved = page => page.ev(`window.e2eSaved`);

// clicks a row's download with the pointer, as a person does
const clickDownload = async (page, name) => {
    await page.ev(`${download(name)}.scrollIntoView({block: 'center'})`);
    await page.click(await page.center(download(name), `the download of ${name}`));
};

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

            // what there is to download is green, the rest greyed with why
            const why = (row, words) => assert(!row.enabled && words.test(row.title), `${row.name}: its download should be greyed, saying why: "${row.title}"`);
            assert(sections['Config & points'].every(r => r.enabled) && sections.PCBs.filter(r => !r.name.includes('e2e_broken')).every(r => r.enabled),
                'the config, points and boards should download');
            why(sections.PCBs.find(r => r.name.includes('e2e_broken')), /e2e_broken could not be made/);
            sections.Cases.forEach(r => why(r, /is not made yet: open it to make it/));
            sections.Assemblies.forEach(r => why(r, /is not made yet: open it to make it/));
            await deleteFromList(page, 'PCBs', 'e2e_broken');
            await page.until(`!document.querySelector('[data-failed="e2e_broken"]')`, 120, 'e2e_broken gone');
        },
    },
    {
        name: 'downloads: a greyed download cannot be clicked; once made, a case downloads, and an assembly once its 3D view is open',
        async run(page, {url}) {
            await freshApp(page, url);
            await catchDownloads(page);
            await open(page, 'Cases');
            await open(page, 'Assemblies');
            await clickDownload(page, 'right_middle.stl');
            await new Promise(r => setTimeout(r, 1000));
            assert(!(await saved(page)).length, 'a case not made yet should download nothing');

            // the case on show: all the cases are made
            await page.ev(`document.querySelector('button[title="Preview right_middle.stl"]').click()`);
            await page.until(`${enabled('right_middle.stl')} && ${enabled('left_top.stl')}`, 120, 'the cases to download');
            await clickDownload(page, 'right_middle.stl');
            await page.until(`window.e2eSaved.length === 1`, 10, 'the STL');
            const [stl] = await saved(page);
            assert(stl.name === 'right_middle.stl' && stl.size > 1000, `it should be right_middle's STL: ${JSON.stringify(stl)}`);

            // an assembly made with them, not on show: greyed until it is
            const assembly = download('ergocai_right');
            assert(await page.ev(`${assembly}.disabled && ${assembly}.title === 'Open ergocai_right to download it: its .glb is made from its 3D view'`),
                `ergocai_right should say to open it: "${await page.ev(`${assembly}.title`)}"`);
            await page.ev(`document.querySelector('button[title="Preview ergocai_right"]').click()`);
            await page.until(`document.body.textContent.includes('Case (ergocai_right)')`, 120, 'the assembly in 3D');
            await page.until(enabled('ergocai_right'), 240, "ergocai_right's .glb, once its models are in");
            assert(/^Download ergocai_right\.glb/.test(await page.ev(`${assembly}.title`)), 'it should say what it downloads');
            assert(await page.ev(`${download('ergocai_left')}.disabled`), 'ergocai_left, not on show, should stay greyed');
            assert(!(await page.ev(`[...document.querySelectorAll('button')].some(b => b.textContent.includes('.glb'))`)), 'the 3D view should have no download of its own');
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
];
