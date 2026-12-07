// Fit to your hand: measurements in, recommended values out, each written back (or not) where the config has it
import {assert, config, freshApp, near, openLayout, parsed, pickExample} from '../app.mjs';

// a hand other than the panel's defaults
const HAND = {
    'tip.index': 182, 'tip.middle': 194, 'tip.ring': 186, 'tip.pinky': 164,
    'finger.index': 74, 'finger.middle': 83, 'finger.ring': 77, 'finger.pinky': 61,
    palm: 86, span: 63, 'thumb.index': 71, 'thumb.pinky': 108,
};

const enter = async (page, name, value) => {
    await page.ev(`document.querySelector('input[name="${name}"]').select()`);
    await page.type(String(value));
    await page.key('Enter', 'Enter', 13);
};

// the recommended values, by their setting
const items = page => page.ev(`Object.fromEntries([...document.querySelectorAll('tr[data-item]')]
    .map(tr => [tr.dataset.item, {now: tr.cells[2].textContent, next: tr.cells[3].textContent, on: tr.querySelector('input').checked}]))`);

// where the fingertips rest (the hand's dots) and the keys' middles, in the board's millimetres
const tips = page => page.ev(`Object.fromEntries([...document.querySelectorAll('circle[data-tip]')]
    .map(c => [c.dataset.tip, [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))]]))`);
const keys = page => page.ev(`Object.fromEntries([...document.querySelectorAll('svg title')].map(t => {
    const m = /translate\\(([-\\d.e]+) ([-\\d.e]+)\\)/.exec(t.parentElement.parentElement.getAttribute('transform') ?? '');
    return m && [t.textContent, [Number(m[1]), Number(m[2])]];
}).filter(Boolean))`);
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const nothingLeft = `[...document.querySelectorAll('div')].some(d => d.textContent === 'The layout fits this hand: nothing to change.')`;

// the picture's measurement: which one, and the length of its line in the drawing (its millimetres)
const pictured = page => page.ev(`(() => {
    const figure = document.querySelector('[data-measure]'), line = figure?.querySelector('line[marker-end]');
    const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(a => Number(line?.getAttribute(a)));
    return figure && {measure: figure.dataset.measure, length: Math.hypot(x2 - x1, y2 - y1), caption: figure.querySelector('strong').textContent};
})()`);
const cardTitle = `document.querySelector('[data-measure]')?.closest('.body')?.parentElement.querySelector('strong')?.textContent`;

// what a run of the editor makes after an edit: a fresh set of keys once the config changes
const redrawn = async (page, before) => {
    await page.until(`${config} !== ${JSON.stringify(before)}`, 30, 'the config to change');
    await new Promise(r => setTimeout(r, 2000));
};

export const tests = [
    {
        name: 'hand: a picture shows how to take each measurement, drawn to its size; the panel speaks Chinese',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            await page.press('Hand');
            await page.until(`!!document.querySelector('[data-measure="tip.index"] svg')`, 30, 'the picture of the first measurement');
            // the picture follows the box gone into, its line as long as the box says
            await enter(page, 'palm', 90);
            for (const name of Object.keys(HAND)) {
                await page.ev(`document.querySelector('input[name="${name}"]').focus()`);
                await page.until(`document.querySelector('[data-measure]').dataset.measure === '${name}'`, 5, `the picture of ${name}`);
                const value = await page.ev(`Number(document.querySelector('input[name="${name}"]').value)`);
                near((await pictured(page)).length, value, 0.01, `the line of ${name}`);
            }
            assert(await page.ev(`document.querySelector('.measuring input')?.name`) === 'thumb.pinky', 'the box pictured is lit');

            await page.choose(`document.querySelector('select[aria-label="Language"]')`, 'zh-CN');
            await page.until(`${cardTitle} === '按你的手调整'`, 10, 'the title in Chinese');
            assert(await page.ev(`document.documentElement.lang`) === 'zh-CN', 'the page says it is in Chinese');
            assert((await pictured(page)).caption === '拇指尖到小指尖', `the picture's words: ${(await pictured(page)).caption}`);
            assert(await page.ev(`[...document.querySelectorAll('button[aria-pressed]')].some(b => b.textContent === '手型')`), 'the toolbar button');
            // what the fit says comes in Chinese too: a finger as long as from the wrist to its tip
            await enter(page, 'finger.ring', 200);
            await page.until(`[...document.querySelectorAll('div')].some(d => d.textContent === '无名指的长度不能大于等于手腕到指尖的距离')`, 10, 'the hand\'s problem, in Chinese');
            await enter(page, 'finger.ring', 73);
            await page.press('推荐值');
            await page.until(`[...document.querySelectorAll('div')].some(d => d.textContent.startsWith('拇指扫过的弧'))`, 60, "the thumbs' note, in Chinese");
            assert(await page.ev(`[...document.querySelectorAll('button')].some(b => /^写回 \\d+ 项$/.test(b.textContent))`), 'Apply, in Chinese');
            assert((await pictured(page)).measure === 'reach', 'reach has its picture too');

            // the language is kept
            await page.goto(url);
            await page.until(`!!window.monaco?.editor.getModels()[0]`, 60, 'the config editor');
            await openLayout(page);
            await page.press('手型');
            await page.until(`${cardTitle} === '按你的手调整'`, 30, 'the title, still in Chinese');
            await page.choose(`document.querySelector('select[aria-label="语言"]')`, 'en');
            await page.until(`${cardTitle} === 'Fit to your hand'`, 10, 'the title, back in English');
        },
    },
    {
        name: 'hand: measurements give recommended values, each adopted or not, written where the config has them',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            const original = await page.ev(config);
            await page.press('Hand');
            await page.until(`!!document.querySelector('input[name="tip.index"]')`, 30, 'the hand panel');
            for (const [name, value] of Object.entries(HAND)) await enter(page, name, value);
            const stored = await page.ev(`JSON.parse(localStorage.getItem('LOCAL_STORAGE_HAND'))`);
            assert(stored.tip.middle === 194 && stored.thumb.pinky === 108 && stored.span === 63, `the hand is kept: ${JSON.stringify(stored)}`);

            await page.press('Recommended');
            await page.until(`document.querySelectorAll('tr[data-item]').length > 0`, 60, 'the recommended values');
            // the fit is worked out for this hand: a reach of 90 % gives smaller staggers than 100 %
            const full = await items(page);
            for (const key of ['matrix.col3.stagger', 'matrix.col5.stagger', 'thumbs.anchor.shift', 'thumbs.anchor.rotate']) {
                assert(full[key]?.on, `${key} should be recommended and ticked: ${JSON.stringify(full)}`);
            }
            await enter(page, 'reach', 90);
            await page.until(`(() => { const tr = document.querySelector('tr[data-item="matrix.col3.stagger"]'); return tr && tr.cells[3].textContent !== ${JSON.stringify(full['matrix.col3.stagger'].next)} })()`, 30, 'the fit for 90 %');
            const fitted = await items(page);
            assert(Number(fitted['matrix.col3.stagger'].next) < Number(full['matrix.col3.stagger'].next),
                `less reach, less stagger: ${full['matrix.col3.stagger'].next} -> ${fitted['matrix.col3.stagger'].next}`);
            await page.until(`document.querySelectorAll('rect[data-fitted]').length > 50`, 30, 'the fitted keys, dashed');

            // all but the thumbs' turn
            await page.ev(`document.querySelector('tr[data-item="thumbs.anchor.rotate"] input').click()`);
            await page.until(`[...document.querySelectorAll('button')].some(b => b.textContent === 'Apply ${Object.keys(fitted).length - 1}')`, 10, 'one value less to apply');
            await page.press(`Apply ${Object.keys(fitted).length - 1}`);
            await redrawn(page, original);
            const text = await page.ev(config);
            const points = (await parsed(page)).points;
            near(points.zones.matrix.columns.col3.key.stagger, Number(fitted['matrix.col3.stagger'].next), 1e-9, 'col3 stagger, written in its key');
            near(points.zones.matrix.columns.col5.key.stagger, Number(fitted['matrix.col5.stagger'].next), 1e-9, 'col5 stagger');
            assert(points.zones.thumbs.anchor.rotate === 25, `the thumbs keep their turn: ${points.zones.thumbs.anchor.rotate}`);
            assert(`[${points.zones.thumbs.anchor.shift.join(', ')}]` === fitted['thumbs.anchor.shift'].next, `the thumbs' shift: ${points.zones.thumbs.anchor.shift}`);
            assert(points.zones.thumbs.anchor.shift.every(v => /kx$/.test(v)), "the shift stays in kx");
            // written as the config writes them: in each column's key map, the rest of the config as it was
            assert(!/key\.(stagger|spread|splay)/.test(text), 'no dotted key.<setting> added');
            assert(/col3:\s*\n\s+key:\s*\n\s+\w+: [-\d.]+\s*\n/.test(text), 'col3 keeps its key map');
            assert(text.slice(text.indexOf('\noutlines:')) === original.slice(original.indexOf('\noutlines:')), 'everything after the points is as it was');
            // a line more for each setting a column didn't have, none for those it had
            const columns = (await page.ev(`jsyaml.load(${JSON.stringify(original)})`)).points.zones.matrix.columns;
            const added = Object.keys(fitted).filter(k => k.startsWith('matrix.')).filter(k => {
                const [, col, setting] = k.split('.');
                return columns[col].key?.[setting] === undefined;
            });
            near(text.split('\n').length - original.split('\n').length, added.length, 0, `lines added for ${added}`);

            // the fingers' home keys are under their tips
            const [rest, at] = [await tips(page), await keys(page)];
            for (const [finger, key] of [['index', 'matrix_col2_row2'], ['middle', 'matrix_col3_row2'], ['ring', 'matrix_col4_row2'], ['pinky', 'matrix_col5_row2']]) {
                assert(apart(rest[finger], at[key]) < 0.3, `${key} should be under the ${finger} tip, ${apart(rest[finger], at[key]).toFixed(2)} mm off`);
            }

            // what is left is the thumbs' turn, and the shift that goes with it; after it nothing is
            await page.until(`!!document.querySelector('tr[data-item="thumbs.anchor.rotate"]')`, 30, 'the refit');
            const left = await items(page);
            assert(Object.keys(left).every(k => k.startsWith('thumbs.')), `only the thumbs are left: ${Object.keys(left)}`);
            const beforeThumbs = await page.ev(config);
            await page.press(`Apply ${Object.keys(left).length}`);
            await redrawn(page, beforeThumbs);
            near((await parsed(page)).points.zones.thumbs.anchor.rotate, Number(left['thumbs.anchor.rotate'].next.replace('°', '')), 1e-9, 'the thumbs turn');
            await page.until(nothingLeft, 30, 'nothing left to fit');
            const thumbTip = (await tips(page)).thumb;
            const nearest = Object.entries(await keys(page)).filter(([k]) => k.startsWith('thumbs_'))
                .map(([k, v]) => [k, apart(v, thumbTip)]).sort((a, b) => a[1] - b[1])[0];
            assert(nearest[1] < 0.3, `a thumb key should be under the thumb tip: ${nearest}`);
        },
    },
    {
        name: "hand: the first column moves with its zone's anchor; columns that can't be written stay as they are",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'Absolem (simplified)');
            await page.until(`[...document.querySelectorAll('svg title')].some(t => t.textContent === 'thumbfan_far_thumb')`, 60, "Absolem's keys");
            const original = await page.ev(config);
            await page.press('Hand');
            await page.press('Recommended');
            // the pinky's column is the zone's first: ergogen moves it across with the zone's anchor, not its spread
            await page.until(`!!document.querySelector('tr[data-item="matrix.anchor.shift"]')`, 60, "the matrix zone's shift");
            const fitted = await items(page);
            assert(Object.values(fitted).every(item => item.on), `every value can be written: ${JSON.stringify(fitted)}`);
            await page.press(`Apply ${Object.keys(fitted).length}`);
            await redrawn(page, original);
            const {anchor} = (await parsed(page)).points.zones.matrix;
            assert(`[${anchor.shift.join(', ')}]` === fitted['matrix.anchor.shift'].next && anchor.rotate === 5, `the matrix anchor: ${JSON.stringify(anchor)}`);
            const [rest, at] = [await tips(page), await keys(page)];
            for (const finger of ['index', 'middle', 'ring', 'pinky']) {
                assert(apart(rest[finger], at[`matrix_${finger}_home`]) < 0.3, `the ${finger} home key should be under its tip, ${apart(rest[finger], at[`matrix_${finger}_home`]).toFixed(2)} mm off`);
            }
            await page.until(nothingLeft, 30, 'nothing left to fit');

            // Sweep-like writes its columns dotted (ring.key.stagger: …), which the fit can't write: they and the
            // columns before them stay as they are, the thumbs are still fitted
            const before = await page.ev(config);
            await pickExample(page, 'Sweep-like (minimal)');
            await redrawn(page, before);
            // a new example opens the editor afresh
            await page.press('Hand');
            await page.press('Recommended');
            await page.until(`document.querySelectorAll('tr[data-item].problem').length > 0`, 60, "the values Sweep-like can't take");
            const left = await items(page);
            assert(Object.entries(left).every(([key, item]) => key.startsWith('thumb.') === item.on), `only the thumbs' values can be adopted: ${JSON.stringify(left)}`);
            assert(await page.ev(`[...document.querySelectorAll('div')].some(d => / are left as they are: /.test(d.textContent))`), 'a note says which columns stay');
        },
    },
];
