// Keys and columns in the layout editor
import {assert, config, freshApp, keyCenters, near, openLayout, parsed, pickExample, reachableTitled} from '../app.mjs';
import {wait} from '../cdp.mjs';

const stagger = async (page, col) => (await parsed(page)).points.zones.matrix.columns[col].key?.stagger;

// the layout's svg, and three wheel notches in at its middle
const layoutSvg = `[...document.querySelectorAll('svg')].find(s => s.querySelectorAll('title').length > 60)`;
const zoomIn = page => page.ev(`(() => { const s = ${layoutSvg}; const r = s.getBoundingClientRect();
    for (let i = 0; i < 3; i++) s.dispatchEvent(new WheelEvent('wheel', {deltaY: -100, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, cancelable: true})); })()`);

// the largest distance any key moved between two snapshots
const furthest = (a, b, keys = Object.keys(b)) =>
    Math.max(...keys.filter(k => a[k] && b[k]).map(k => Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1])));

// the config editor's pane, left of the strip after it, and the pin on Generate's right ("Pin the config editor…",
// once pressed "Unpin the config editor…")
const editorPane = `document.querySelector('.gutter-horizontal').previousElementSibling`;
const pin = `${editorPane}.querySelector('button[aria-pressed][title*="in the config editor"]')`;

// where the header and what the three panes show (the editor or its strip, the preview, the project list) start, and
// how tall they are: showing, hiding or pinning the editor changes neither
const AREAS = ['the header', "the editor's pane", 'the preview', 'the project list'];
const areas = `(() => {
    const split = document.querySelector('.gutter-horizontal').parentElement;
    const [editor, , rest] = split.children;
    const [preview, , project] = rest.firstElementChild.children;
    const shown = [...editor.children].find(c => c.getClientRects().length);
    return [split.parentElement.previousElementSibling, shown, preview.firstElementChild, project.firstElementChild]
        .map(e => { const r = e.getBoundingClientRect(); return [r.top, r.height]; });
})()`;
const sameAreas = (now, before, when) => now.forEach(([top, height], i) => {
    near(top, before[i][0], 0.5, `${when}: the top of ${AREAS[i]}`);
    near(height, before[i][1], 0.5, `${when}: the height of ${AREAS[i]}`);
});

// a box of the panel, by its label (the first one, or the index-th of those with that label)
const box = (name, index = 0) => `[...document.querySelectorAll('label.field')].filter(l => l.querySelector('.label')?.textContent === '${name}')[${index}]?.querySelector('input')`;

// Each pcb's keys where KicadGen wires them into its matrix: the points its footprints are on (ergogen's pcbPoints, the
// mirrored ones for a mirrored pcb), each at its row_net / column_net, else at its row's / column's name. Like KicadGen,
// fails on a (row, column) that two keys share.
const matrix = async page => {
    const pcbs = await page.ev(`(async () => {
        const c = jsyaml.load(${config});
        const r = await window.ergogen.process({points: c.points, units: c.units, variables: c.variables, outlines: c.outlines, pcbs: c.pcbs},
            true, () => {}, {tolerant: true, skip: ['cases']});
        return Object.fromEntries(Object.entries(r.canonical.pcbs).map(([name, pcb]) => {
            const half = Object.fromEntries(Object.entries(r.points).filter(([key]) => key.startsWith('mirror_') === !!pcb.mirror));
            return [name, Object.fromEntries(Object.entries(window.ergogen.pcbPoints(half, r.pcbs[name]))
                .map(([key, p]) => [key, (p.meta.row_net ?? p.meta.row_name) + ' / ' + (p.meta.column_net ?? p.meta.column_name)]))];
        }));
    })()`);
    for (const [pcb, keys] of Object.entries(pcbs)) {
        const at = {};
        for (const [key, place] of Object.entries(keys)) {
            assert(!at[place], `on ${pcb}, ${key} and ${at[place]} are both at ${place}`);
            at[place] = key;
        }
    }
    return pcbs;
};

// RowStaggerSplit in the layout editor
const rowStagger = async (page, url) => {
    await freshApp(page, url);
    await pickExample(page, 'RowStaggerSplit');
    await page.until(`[...document.querySelectorAll('svg title')].some(t => t.textContent === 'right_c7_num')`, 60, "RowStaggerSplit's keys");
};

// the keys the Nets tab lights, each as <name>:<row_net, column_net or both>, sorted; and what they should be
const netMarks = `[...document.querySelectorAll('svg rect')].flatMap(r => ['row_net', 'column_net', 'both']
    .filter(c => r.classList.contains(c)).map(c => r.querySelector('title').textContent + ':' + c)).sort().join(' ')`;
const marked = groups => Object.entries(groups).flatMap(([mark, keys]) => keys.map(k => `${k}:${mark}`)).sort().join(' ');

// types into a box of the panel, over what it has, and presses Enter
const enter = async (page, name, text, index = 0) => {
    await page.ev(`${box(name, index)}.select()`);
    await page.type(text);
    await page.key('Enter', 'Enter', 13);
};

export const tests = [
    {
        name: 'layout: dragging a column moves only that column',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const [col3, col4] = [await stagger(page, 'col3'), await stagger(page, 'col4')];
            const before = await keyCenters(page);
            const key = before.matrix_col3_row2;
            await page.drag(key, [key[0], key[1] - 40]);
            await page.until(`jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.columns.col3.key.stagger !== ${col3}`, 30, 'col3 stagger to change');
            const [col3After, col4After] = [await stagger(page, 'col3'), await stagger(page, 'col4')];
            assert(col3After > col3, `col3 should move up: stagger ${col3} -> ${col3After}`);
            near(col4After, col4 - (col3After - col3), 0.01, 'col4 should take the opposite change');
            await new Promise(r => setTimeout(r, 1500));
            const after = await keyCenters(page);
            assert(furthest(before, after, ['matrix_col5_row2', 'matrix_col6_row2', 'mirror_matrix_col5_row2']) < 1, 'the columns after col4 should stay put');
            assert(furthest(before, after, ['matrix_col3_row2']) > 20, 'col3 should have moved');
        },
    },
    {
        name: 'layout: turning a column (splay) previews what ergogen makes',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const key = (await keyCenters(page)).matrix_col3_row2;
            await page.click(key);
            const handles = await page.ev(`[...document.querySelectorAll('circle')].filter(c => c.getAttribute('r') === '2.2').map(c => { const r = c.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })`);
            assert(handles.length === 2, `a rotate handle on each half, found ${handles.length}`);
            const handle = handles.sort((a, b) => Math.abs(a[0] - key[0]) - Math.abs(b[0] - key[0]))[0];
            await page.mouse('mousePressed', handle[0], handle[1]);
            for (let i = 1; i <= 10; i++) await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: handle[0] - 4 * i, y: handle[1] + i / 2, button: 'left', buttons: 1});
            await new Promise(r => setTimeout(r, 300));
            const during = await keyCenters(page);
            await page.mouse('mouseReleased', handle[0] - 40, handle[1] + 5);
            await page.until(`jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.columns.col3.key.splay !== undefined`, 30, 'col3 to get a splay');
            await new Promise(r => setTimeout(r, 2000));
            const after = await keyCenters(page);
            assert(furthest(during, after) < 1.5, `the preview should match ergogen, off by up to ${furthest(during, after).toFixed(1)} px`);
        },
    },
    {
        name: 'layout: Alt-dragging the thumbs moves them, and the mirror with them',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const shiftBefore = (await parsed(page)).points.zones.thumbs.anchor.shift;
            const thumb = (await keyCenters(page)).thumbs_col1_row5;
            await page.mouse('mousePressed', thumb[0], thumb[1], 1);
            for (let i = 1; i <= 10; i++) await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: thumb[0] + 3 * i, y: thumb[1] - 2 * i, modifiers: 1, button: 'left', buttons: 1});
            await new Promise(r => setTimeout(r, 300));
            const during = await keyCenters(page);
            await page.mouse('mouseReleased', thumb[0] + 30, thumb[1] - 20, 1);
            await page.until(`JSON.stringify(jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.thumbs.anchor.shift) !== ${JSON.stringify(JSON.stringify(shiftBefore))}`, 30, 'the thumbs anchor to move');
            const shiftAfter = (await parsed(page)).points.zones.thumbs.anchor.shift;
            assert(shiftAfter.every(v => /kx$/.test(String(v))), `the shift should stay in kx: ${shiftAfter}`);
            await new Promise(r => setTimeout(r, 2000));
            const after = await keyCenters(page);
            assert(furthest(during, after) < 1.5, `the preview (mirror included) should match ergogen, off by up to ${furthest(during, after).toFixed(1)} px`);
        },
    },
    {
        name: 'layout: a column and a row are added beside a key, and deleted again',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            await page.click((await keyCenters(page)).matrix_col3_row2);
            await page.press('Column');
            await page.press('+ Right');
            await page.until(`'col7' in jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.columns`, 30, 'a new column');
            const columns = Object.keys((await parsed(page)).points.zones.matrix.columns);
            assert(columns.indexOf('col7') === columns.indexOf('col3') + 1, `col7 should follow col3: ${columns}`);
            await page.until(`[...document.querySelectorAll('svg title')].some(t => t.textContent === 'matrix_col7_row2')`, 60, 'its keys');
            const keys = await keyCenters(page);
            assert(keys.matrix_col7_row2[0] > keys.matrix_col3_row2[0] && keys.matrix_col7_row2[0] < keys.matrix_col4_row2[0], 'the new column should sit between col3 and col4');
            // it is picked: deleted with its ×
            await page.ev(`document.querySelector('button[title="Delete column col7"]').click()`);
            await page.until(`!('col7' in jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.columns)`, 30, 'the column to go');

            await page.click((await keyCenters(page)).matrix_col3_row2);
            await page.press('Row');
            await page.press('+ Above');
            await page.until(`'row5' in jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.rows`, 30, 'a new row');
            const rows = Object.keys((await parsed(page)).points.zones.matrix.rows);
            assert(rows.indexOf('row5') === rows.indexOf('row2') + 1, `row5 should come after row2 (above it): ${rows}`);
            await page.until(`[...document.querySelectorAll('svg title')].some(t => t.textContent === 'matrix_col3_row5')`, 60, 'its keys');
            const withRow = await keyCenters(page);
            assert(withRow.matrix_col3_row5[1] < withRow.matrix_col3_row2[1] && withRow.matrix_col3_row5[1] > withRow.matrix_col3_row1[1], 'the new row should sit between row2 and row1');
            await page.ev(`document.querySelector('button[title="Delete row row5"]').click()`);
            await page.until(`!('row5' in jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.rows)`, 30, 'the row to go');
            const left = await parsed(page);
            assert(Object.keys(left.points.zones.matrix.columns).length === 7 && Object.keys(left.points.zones.matrix.rows).length === 5, 'the other columns and rows should stay');
        },
    },
    {
        name: "layout: a key's own width and shift are set, and it is hidden and brought back",
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const col = `jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.columns.col3`;
            const keyWidth = `(() => { const t = [...document.querySelectorAll('svg title')].find(t => t.textContent === 'matrix_col3_row2'); return t && t.parentElement.getBoundingClientRect().width })()`;
            const before = await page.ev(keyWidth);
            await page.click((await keyCenters(page)).matrix_col3_row2);
            await page.press('Key');
            const box = name => `[...document.querySelectorAll('label.field')].find(l => l.querySelector('.label').textContent === '${name}').querySelector('input')`;
            await page.ev(`${box('Width')}.focus()`);
            await page.type('1.5kx');
            await page.key('Enter', 'Enter', 13);
            await page.until(`${col}['rows.row2.width'] === '1.5kx'`, 30, 'the width to be written');
            await page.until(`${keyWidth} > ${before} * 1.3`, 60, 'the key to widen');
            await page.ev(`${box('Shift Y')}.focus()`);
            await page.type('2');
            await page.key('Enter', 'Enter', 13);
            await page.until(`JSON.stringify(${col}['rows.row2.shift']) === '[0,2]'`, 30, 'the shift to be written');

            await page.press('Hide key');
            await page.until(`${col}['rows.row2.skip'] === true`, 30, 'skip to be written');
            await page.until(`![...document.querySelectorAll('svg title')].some(t => t.textContent === 'matrix_col3_row2')`, 60, 'the key to go');
            await page.press('Column');
            await page.press('row2 ↺');
            await page.until(`${col}['rows.row2.skip'] === false`, 30, 'skip: false');
            await page.until(`[...document.querySelectorAll('svg title')].some(t => t.textContent === 'matrix_col3_row2')`, 60, 'the key to come back');
        },
    },
    {
        name: 'layout: on the Key tab a dragged key moves alone, by its own shift',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const col = `jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points.zones.matrix.columns.col3`;
            await page.click((await keyCenters(page)).matrix_col3_row2);
            await page.press('Key');
            const before = await keyCenters(page);
            // on the mirrored half, 10 mm (a pixel is less than a mm here) to the left: the source key's shift x grows
            const key = before.mirror_matrix_col3_row2;
            await page.drag(key, [key[0] - 30, key[1]]);
            await page.until(`Array.isArray(${col}['rows.row2.shift'])`, 30, 'the shift to be written');
            const [x, y] = await page.ev(`${col}['rows.row2.shift']`);
            assert(x > 3 && Math.abs(y) < 0.5, `the shift should be [x > 3, 0], is [${x}, ${y}]`);
            await page.until(`(() => { const t = [...document.querySelectorAll('svg title')].find(t => t.textContent === 'matrix_col3_row2'); return t && t.parentElement.getBoundingClientRect().left > ${before.matrix_col3_row2[0] - 9} + 0 })()`, 60, 'the redraw');
            await new Promise(r => setTimeout(r, 1500));
            const after = await keyCenters(page);
            assert(furthest(before, after, ['matrix_col3_row1', 'matrix_col3_row3', 'matrix_col4_row2']) < 1, 'the other keys should stay put');
            assert(after.matrix_col3_row2[0] - before.matrix_col3_row2[0] > 15, 'the source key should move right, the mirror image of the drag');
            assert(before.mirror_matrix_col3_row2[0] - after.mirror_matrix_col3_row2[0] > 15, 'the dragged key should move left');
        },
    },
    {
        name: "layout: a zone's anchor and turn, a new zone, and the mirror are set on the Zone tab",
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const points = `jsyaml.load(window.monaco.editor.getModels()[0].getValue()).points`;
            const box = name => `[...document.querySelectorAll('label.field')].find(l => l.querySelector('.label')?.textContent === '${name}').querySelector('input, select')`;
            const before = await keyCenters(page);
            await page.click(before.thumbs_col0_row5);
            await page.press('Zone');
            // the thumbs turn 5° more about their anchor
            await page.ev(`${box('Turn')}.select()`);
            await page.type('30');
            await page.key('Enter', 'Enter', 13);
            await page.until(`${points}.zones.thumbs.anchor.rotate === 30`, 30, 'the anchor rotate');
            await page.until(`(() => { const t = [...document.querySelectorAll('svg title')].find(t => t.textContent === 'thumbs_col3_row5'); return !!t })()`, 30, 'the thumbs');
            await new Promise(r => setTimeout(r, 1500));
            const turned = await keyCenters(page);
            assert(Math.hypot(turned.thumbs_col3_row5[0] - before.thumbs_col3_row5[0], turned.thumbs_col3_row5[1] - before.thumbs_col3_row5[1]) > 3, 'the thumbs should turn');
            assert(Math.hypot(turned.matrix_col3_row2[0] - before.matrix_col3_row2[0], turned.matrix_col3_row2[1] - before.matrix_col3_row2[1]) < 1, 'the matrix should stay');
            await page.choose(box('From key'), 'matrix_col2_row3');
            await page.until(`${points}.zones.thumbs.anchor.ref === 'matrix_col2_row3'`, 30, 'the anchor key');

            // a new zone of one key, starting from the picked key, and deleted again
            await page.press('+ Zone');
            await page.press('Add');
            await page.until(`'zone2' in ${points}.zones`, 30, 'the new zone');
            await page.until(`[...document.querySelectorAll('svg title')].some(t => t.textContent === 'zone2_col0_row0')`, 60, 'its key');
            await page.press('Zone');
            await page.ev(`document.querySelector('button[title="Delete zone zone2"]').click()`);
            await page.until(`!('zone2' in ${points}.zones)`, 30, 'the zone to go');

            // the mirror: the halves 1 kx further apart, then off and on again
            await page.click((await keyCenters(page)).matrix_col3_row2);
            await page.press('Zone');
            const mirrored = (await keyCenters(page)).mirror_matrix_col3_row2;
            await page.ev(`${box('Distance')}.select()`);
            await page.type('-1kx');
            await page.key('Enter', 'Enter', 13);
            await page.until(`${points}.mirror.distance === '-1kx'`, 30, 'the distance');
            await page.until(`(() => { const t = [...document.querySelectorAll('svg title')].find(t => t.textContent === 'mirror_matrix_col3_row2'); return t && t.parentElement.getBoundingClientRect().left > ${mirrored[0]} })()`, 60, 'the mirrored half to move out');
            await page.ev(`document.querySelector('label.check input').click()`);
            await page.until(`${points}.mirror === undefined`, 30, 'the mirror to go');
            await page.until(`![...document.querySelectorAll('svg title')].some(t => t.textContent.startsWith('mirror_'))`, 60, 'the mirrored keys to go');
            await page.ev(`document.querySelector('label.check input').click()`);
            await page.until(`${points}.mirror?.ref === 'matrix_col3_row2'`, 30, 'the mirror back');
            await page.ev(`${box('Distance')}.select()`);
            await page.type('-2kx');
            await page.key('Enter', 'Enter', 13);
            await page.until(`${points}.mirror.distance === '-2kx'`, 30, 'the distance back');
        },
    },
    {
        name: 'layout: the wheel zooms, and a double click goes back to the whole board',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const box = `${layoutSvg}.getAttribute('viewBox')`;
            const fitted = await page.ev(box);
            await zoomIn(page);
            await page.until(`${box} !== ${JSON.stringify(fitted)}`, 10, 'the view to zoom');
            await page.ev(`${layoutSvg}.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}))`);
            await page.until(`${box} === ${JSON.stringify(fitted)}`, 10, 'the double click to show the whole board again');
        },
    },
    {
        name: 'layout: Fit shows the whole board again, and ? tells how to edit while the pointer is on it',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const box = `${layoutSvg}.getAttribute('viewBox')`;
            const fitted = await page.ev(box);
            await zoomIn(page);
            await page.until(`${box} !== ${JSON.stringify(fitted)}`, 10, 'the view to zoom');
            await page.click(await page.center(`document.querySelector('button[title^="Fit the whole board"]')`, 'the Fit button'));
            await page.until(`${box} === ${JSON.stringify(fitted)}`, 10, 'Fit to show the whole board again');

            const shown = `getComputedStyle(document.getElementById('layout-help')).display !== 'none'`;
            assert(!(await page.ev(shown)), 'the help should start hidden');
            const help = await page.center(`document.querySelector('button[aria-label="How to edit the layout"]')`, 'the ? button');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: help[0], y: help[1]});
            await page.until(shown, 5, 'the help, with the pointer on ?');
            const text = await page.ev(`document.getElementById('layout-help').innerText`);
            for (const words of ['Alt + drag a key', 'Wheel: zooms', 'Double-click the background', 'Delete or Backspace']) {
                assert(text.includes(words), `the help should say "${words}"`);
            }
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: help[0] + 300, y: help[1] + 300});
            await page.until(`!(${shown})`, 5, 'the help gone, with the pointer off ?');
        },
    },
    {
        name: 'layout: the config editor starts hidden to a strip, shows with its text, and hides once the pointer leaves it',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const shown = `!!document.querySelector('.monaco-editor')?.offsetParent`;
            assert(!(await page.ev(shown)), 'the editor should start hidden');
            const width = `([...document.querySelectorAll('svg')].find(s => s.querySelectorAll('title').length > 60)?.getBoundingClientRect().width ?? 0)`;
            const hidden = await page.ev(width);
            await page.ev(`document.querySelector('button[title="Show the config editor"]').click()`);
            await page.until(`${shown} && ${width} < ${hidden} - 100`, 10, 'the editor shown, the layout narrower');
            assert((await page.ev(`window.monaco.editor.getModels()[0].getValue()`)).includes('points:'), 'the config should be there');
            // the pointer on the editor keeps it; once it has left (past the strip between them) the editor hides
            const editor = await page.center(`document.querySelector('.monaco-editor')`, 'the editor');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: editor[0], y: editor[1]});
            await wait(600);
            assert(await page.ev(shown), 'the editor should stay while the pointer is on it');
            const gutter = await page.center(`document.querySelector('.gutter-horizontal')`, 'the strip after the editor');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: gutter[0], y: gutter[1]});
            await wait(600);
            assert(await page.ev(shown), 'the editor should stay while the pointer is on the strip after it');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: gutter[0] + 200, y: gutter[1]});
            await page.until(`!(${shown}) && Math.abs(${width} - ${hidden}) < 5`, 10, 'the editor hidden again, the layout back at its width');
        },
    },
    {
        name: 'layout: the pinned config editor stays when the pointer leaves it, and hides again once unpinned',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const shown = `!!document.querySelector('.monaco-editor')?.offsetParent`;
            const hidden = await page.ev(areas);
            await page.ev(`document.querySelector('button[title="Show the config editor"]').click()`);
            await page.until(shown, 10, 'the editor shown');
            sameAreas(await page.ev(areas), hidden, 'the editor shown');
            assert(await page.ev(`${pin}?.getAttribute('aria-pressed') === 'false'`), 'the editor should have a pin, up');
            assert(await page.ev(`(() => { const p = ${pin}.getBoundingClientRect(), g = ${pin}.previousElementSibling;
                const r = g?.getBoundingClientRect();
                return g?.textContent === 'Generate' && p.top === r.top && p.height === r.height && p.left > r.right; })()`),
                "the pin should be where the download button was: on Generate's right, as tall as it");
            await page.click(await page.center(pin, 'the pin'));
            assert(await page.ev(`${pin}.getAttribute('aria-pressed') === 'true'`), 'the pin should be down once pressed');
            assert(await page.ev(`getComputedStyle(${pin}).backgroundColor`) === 'rgb(255, 159, 28)', 'the pin, down, should be in the accent colour');
            // pinned: the pointer off the editor, over the strip after it and on to the layout, leaves it shown
            const gutter = await page.center(`document.querySelector('.gutter-horizontal')`, 'the strip after the editor');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: gutter[0], y: gutter[1]});
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: gutter[0] + 200, y: gutter[1]});
            await wait(1000);
            assert(await page.ev(shown), 'the pinned editor should stay once the pointer has left it');
            sameAreas(await page.ev(areas), hidden, 'the pinned editor, the pointer off it');
            // unpinned: it stays while the pointer is on it, and hides once the pointer has left it
            await page.click(await page.center(pin, 'the pin'));
            assert(await page.ev(`${pin}.getAttribute('aria-pressed') === 'false'`), 'the pin should be up again once pressed again');
            assert(await page.ev(`getComputedStyle(${pin}).backgroundColor`) !== 'rgb(255, 159, 28)', 'the pin, up, should not be in the accent colour');
            await wait(600);
            assert(await page.ev(shown), 'the unpinned editor should stay while the pointer is on it');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: gutter[0] + 200, y: gutter[1]});
            await page.until(`!(${shown})`, 10, 'the unpinned editor hidden once the pointer has left it');
            sameAreas(await page.ev(areas), hidden, 'the editor hidden again');
        },
    },
    {
        name: 'layout: the config is downloaded from the project list, not from the editor',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            await page.ev(`document.querySelector('button[title="Show the config editor"]').click()`);
            await page.until(`!!document.querySelector('.monaco-editor')?.offsetParent`, 10, 'the editor shown');
            assert(!(await page.ev(`!!${editorPane}.querySelector('[title^="Download"]')`)), 'the editor should have no download button');
            // Config & points (open since openLayout) has the config as typed, downloaded like every other file: made
            // when its button is clicked, and caught here instead of saved
            assert(await page.ev(`new Promise(done => {
                HTMLAnchorElement.prototype.click = function () {
                    fetch(this.href).then(r => r.text()).then(text => done(this.download === 'ErgoCai_raw.yaml' && text === ${config}));
                };
                setTimeout(() => done(false), 10000);
                document.querySelector('button[title="Download ErgoCai_raw.yaml"]').click();
            })`), "ErgoCai_raw.yaml (the example's label) in Config & points should be the config in the editor");
        },
    },
    {
        name: "layout: a key's column_net is changed on the Nets tab where the key writes it, or added to its {…}, and no two keys share a (row, column)",
        async run(page, {url}) {
            await rowStagger(page, url);
            const before = await page.ev(config);
            // the 6, wired into the free spot mods / c5, goes to the free mods / c3 (the Space row's key of c3 is skipped)
            await page.click(await reachableTitled(page, 'left_c6_num'));
            await page.press('Nets');
            await page.until(`${box('row_net')}?.value === 'mods' && ${box('column_net')}.value === 'c5'`, 10, 'its nets in their boxes');
            await enter(page, 'column_net', 'c3');
            await page.until(`${config}.includes('num: {row_net: mods, column_net: c3}')`, 30, 'the column_net changed where it is');
            assert(await page.ev(config) === before.replace('num: {row_net: mods, column_net: c5}', 'num: {row_net: mods, column_net: c3}'),
                'nothing else in the config should change');
            // the right half's Space sets no net: its boxes show its row's and column's names; it goes to the free mods / c1
            await page.click(await reachableTitled(page, 'right_c0_mods'));
            await page.until(`${box('column_net')}?.value === '' && ${box('column_net')}.placeholder === 'c0' && ${box('row_net')}.placeholder === 'mods'`,
                10, "Space's nets, its row's and column's names");
            await enter(page, 'column_net', 'c1');
            await page.until(`${config}.includes('mods: {width: 2.75kx - 1, shift: [0.875kx, 0], column_net: c1}')`, 30, "Space's column_net, added to its {…}");
            const {row_stagger_left: left, row_stagger_right: right} = await matrix(page);
            assert(left.left_c6_num === 'mods / c3' && right.right_c0_mods === 'mods / c1',
                `KicadGen should get mods / c3 and mods / c1: ${left.left_c6_num}, ${right.right_c0_mods}`);
        },
    },
    {
        name: "layout: a row's row_net and a column's column_net are written once, at the zone's row and at the column, and no keys move",
        async run(page, {url}) {
            await rowStagger(page, url);
            const centers = names => page.ev(`Object.fromEntries(${JSON.stringify(names)}.map(n => {
                const r = [...document.querySelectorAll('svg title')].find(t => t.textContent === n).parentElement.getBoundingClientRect();
                return [n, [r.left + r.width / 2, r.top + r.height / 2]]; }))`);
            const keys = ['left_c1_mods', 'left_c1_bottom', 'left_c1_home', 'left_c1_top', 'left_c1_num'];
            const before = await centers(keys);
            // home is written dotted (home.shift: …): its row_net goes with it, so it stays the third row
            // the Nets tab's second row_net and column_net are the row's and the column's
            await page.click(await reachableTitled(page, 'left_c1_home'));
            await page.press('Nets');
            await page.until(`${box('row_net', 1)}?.placeholder === 'home'`, 10, "the row's net, its name");
            await enter(page, 'row_net', 'h', 1);
            await page.until(`${config}.includes('        home.row_net: h\\n        home.shift: [homeStagger, 0]\\n')`, 30, "home's row_net");
            // mods is written with nothing under it
            await page.click(await reachableTitled(page, 'left_c1_mods'));
            await enter(page, 'row_net', 'm', 1);
            await page.until(`${config}.includes('        mods:\\n          row_net: m\\n        bottom.shift')`, 30, "mods' row_net");
            // the right half's column of 7 U J M
            await page.click(await reachableTitled(page, 'right_c1_home'));
            await page.until(`${box('column_net', 1)}?.placeholder === 'c1'`, 10, "the column's net, its name");
            await enter(page, 'column_net', 'c8', 1);
            await page.until(`${config}.includes('        c1:\\n          key.column_net: c8\\n          rows.mods.skip: true\\n')`, 30, "c1's column_net");
            await new Promise(r => setTimeout(r, 1500));
            const after = await centers(keys);
            assert(keys.every(k => Math.hypot(after[k][0] - before[k][0], after[k][1] - before[k][1]) < 1), 'the keys should stay where they were');
            const {row_stagger_left: left, row_stagger_right: right} = await matrix(page);
            // the 6 sets its own row_net, which a row's does not change
            assert(left.left_c1_home === 'h / c1' && left.left_c4_mods === 'm / c4' && left.left_c6_num === 'mods / c5',
                `left: ${left.left_c1_home}, ${left.left_c4_mods}, ${left.left_c6_num}`);
            assert(['num', 'top', 'home', 'bottom'].every(row => right[`right_c1_${row}`] === `${row} / c8`), `right: ${JSON.stringify(right)}`);
        },
    },
    {
        name: "layout: the Nets tab lights the keys of the picked key's board on its row_net and on its column_net, and in red one on both",
        async run(page, {url}) {
            // ErgoCai's first thumb key is on the matrix's col5 (its column_net); the mirrored half is another board
            await freshApp(page, url);
            await openLayout(page);
            await page.click(await reachableTitled(page, 'thumbs_col0_row5'));
            await page.press('Nets');
            await page.until(`${netMarks} === ${JSON.stringify(marked({
                row_net: ['thumbs_col1_row5', 'thumbs_col2_row5', 'thumbs_col3_row5'],
                column_net: [0, 1, 2, 3, 4].map(i => `matrix_col5_row${i}`)}))}`, 30, "the thumbs' row and the matrix's col5 lit");
            // in the colours of the swatches after its boxes
            for (const net of ['row_net', 'column_net']) {
                const [key, swatch] = await page.ev(`[getComputedStyle(document.querySelector('svg rect.${net}')).stroke,
                    getComputedStyle(${box(net)}.closest('label.field').querySelector('.unit > span')).borderTopColor]`);
                assert(key === swatch, `the keys on its ${net} should be drawn in its swatch's colour: ${key}, ${swatch}`);
            }

            // RowStaggerSplit's halves are two boards with the same rows and columns: the right half's Win, at mods / c5
            // like the 6, is not lit
            await pickExample(page, 'RowStaggerSplit');
            await page.until(`[...document.querySelectorAll('svg title')].some(t => t.textContent === 'right_c7_num')`, 60, "RowStaggerSplit's keys");
            await page.click(await reachableTitled(page, 'left_c6_num'));
            await page.press('Nets');
            const mods = ['left_c0_mods', 'left_c1_mods', 'left_c2_mods', 'left_c4_mods'];
            const column = col => ['num', 'top', 'home', 'bottom'].map(row => `left_${col}_${row}`);
            await page.until(`${netMarks} === ${JSON.stringify(marked({row_net: mods, column_net: column('c5')}))}`, 60, "the left half's mods and c5 lit");
            // at mods / c4 is the Space: red, and named
            await enter(page, 'column_net', 'c4');
            await page.until(`${netMarks} === ${JSON.stringify(marked({row_net: mods.slice(0, 3), column_net: column('c4'), both: ['left_c4_mods']}))}`,
                30, 'the Space red, the rest of c4 lit');
            const said = await page.ev(`[...document.querySelectorAll('div')].find(d => d.textContent.startsWith('Also at mods / c4'))?.textContent ?? ''`);
            assert(said.includes('left_c4_mods'), `the panel should name the Space: "${said}"`);
            await enter(page, 'column_net', 'c5');
            await page.until(`${netMarks} === ${JSON.stringify(marked({row_net: mods, column_net: column('c5')}))}`, 30, 'no key red back at c5');
        },
    },
    {
        name: 'layout: a stagger typed on the Column tab moves its column, and the next one takes the opposite change so the rest stay put',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const [col3, col4] = [await stagger(page, 'col3'), await stagger(page, 'col4')];
            const before = await keyCenters(page);
            await page.click(before.matrix_col3_row2);
            await page.press('Column');
            await page.until(`${box('Stagger')}?.value === ${JSON.stringify(String(col3))}`, 30, "col3's stagger in its box");
            await page.ev(`${box('Stagger')}.select()`);
            await page.type(String(col3 + 5));
            await page.key('Enter', 'Enter', 13);
            await page.until(`jsyaml.load(${config}).points.zones.matrix.columns.col3.key.stagger === ${col3 + 5}`, 30, 'col3 stagger to be written');
            near(await stagger(page, 'col4'), col4 - 5, 0.01, 'col4 should take the opposite change');
            await wait(1500);
            const after = await keyCenters(page);
            assert(furthest(before, after, ['matrix_col5_row2', 'matrix_col6_row2', 'mirror_matrix_col5_row2']) < 1, 'the columns after col4 should stay put');
            assert(furthest(before, after, ['matrix_col3_row2']) > 10, 'col3 should have moved');
        },
    },
    {
        name: 'layout: the strip after the hidden config editor dragged out shows it at that width, and it stays while the pointer is on the strip',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const shown = `!!document.querySelector('.monaco-editor')?.offsetParent`;
            const paneWidth = `${editorPane}.getBoundingClientRect().width`;
            assert(!(await page.ev(shown)), 'the editor should start hidden');
            const strip = await page.ev(paneWidth);
            const gutter = await page.center(`document.querySelector('.gutter-horizontal')`, 'the strip after the editor');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: gutter[0], y: gutter[1]});
            await page.drag(gutter, [gutter[0] + 400, gutter[1]]);
            await page.until(shown, 10, 'the editor shown by the drag');
            const width = await page.ev(paneWidth);
            near(width, strip + 400, 30, 'the editor as wide as dragged');
            await wait(600);
            assert(await page.ev(shown), 'the editor should stay while the pointer is on the strip');
            const moved = await page.center(`document.querySelector('.gutter-horizontal')`, 'the strip, moved');
            await page.cdp.send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: moved[0] + 200, y: moved[1]});
            await page.until(`!(${shown})`, 10, 'the editor hidden once the pointer has left');
            await page.ev(`document.querySelector('button[title="Show the config editor"]').click()`);
            await page.until(shown, 10, 'the editor shown again');
            near(await page.ev(paneWidth), width, 2, 'the editor back at the width it was dragged to');
        },
    },
];
