// The whole GUI follows the language menu: the layout editor and its panels, the board's parts editor, the 3D view,
// a case's and an assembly's parts, and a part of the page that failed, in Chinese and back in English
import {assert, freshApp, keyCenters, openLayout, openPcb} from '../app.mjs';

const toChinese = page => page.choose(`document.querySelector('select[aria-label="Language"]')`, 'zh-CN');
const toEnglish = page => page.choose(`document.querySelector('select[aria-label="语言"]')`, 'en');
const texts = selector => `[...document.querySelectorAll(${JSON.stringify(selector)})].map(e => e.textContent)`;
const has = (selector, text) => `${texts(selector)}.includes(${JSON.stringify(text)})`;
const dialog = `(() => { const d = document.querySelector('[role="dialog"]'); return d && {
    title: d.querySelector('.head span').textContent, options: [...d.querySelectorAll('option')].map(o => o.textContent),
    buttons: [...d.querySelectorAll('.buttons button')].map(b => b.textContent)} })()`;
// the outline menu, by its title in either language
const outlineMenu = lang => `document.querySelector('select[title="${lang === 'en' ? 'The outline to edit' : '要编辑的轮廓'}"]')`;

export const tests = [
    {
        name: 'language: the layout editor, its key and outline panels and the page around them, in Chinese and back in English',
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            await toChinese(page);
            await page.until(has('a', '文档'), 10, 'the header in Chinese');
            assert(await page.ev(has('button', '全图')), 'the toolbar: Fit');
            assert(await page.ev(`${outlineMenu('zh')}.options[0].textContent`) === '轮廓：无', 'the outline menu');
            assert(await page.ev(`!!document.querySelector('button[aria-label="怎么编辑布局"]')`), 'the help button');
            const help = await page.ev(texts('#layout-help b'));
            assert(help.join() === '键,视图,手型,轮廓(在“轮廓”菜单里选一个)', `the help's headings: ${help}`);

            // an outline's panel
            await page.choose(outlineMenu('zh'), 'board');
            await page.until(has('button', '+ 多边形'), 30, "the outline's panel");
            assert(await page.ev(has('button', '+ 矩形')) && await page.ev(has('button', '+ 圆')), 'its other parts');
            assert(await page.ev(`document.body.innerText.includes('外扩和圆角作用于')`), 'what expand and fillet do');
            await page.choose(outlineMenu('zh'), '');

            // a key's panel: its tabs, and a column's buttons
            await page.click((await keyCenters(page)).matrix_col3_row2);
            await page.until(`${texts('[role="tab"]')}.join() === '键,列,行,zone,网络'`, 10, "the key panel's tabs in Chinese");
            await page.press('列');
            await page.until(has('button', '+ 右边'), 10, "the column's buttons");
            assert(await page.ev(`!!document.querySelector('button[title="删除列 col3"]')`), "the column's delete");

            // the new outline dialog
            await page.ev(`document.querySelector('button[title="新建轮廓"]').click()`);
            await page.until(`${dialog}?.title === '新建轮廓'`, 10, 'the new outline dialog');
            const form = await page.ev(dialog);
            assert(form.options.includes('画出它的点') && form.options.includes('围住所有键'), `its templates: ${form.options}`);
            // its first template is drawn: its button says so
            assert(form.buttons.join() === '取消,开始画', `its buttons: ${form.buttons}`);
            await page.ev(`[...document.querySelectorAll('[role="dialog"] .buttons button')].find(b => b.textContent === '取消').click()`);
            await page.until(`!document.querySelector('[role="dialog"]')`, 10, 'the dialog closed');

            await toEnglish(page);
            await page.until(has('a', 'Docs') + ` && ${has('button', 'Fit')} && ${has('button', '+ Right')}`, 10, 'the page back in English');
        },
    },
    {
        name: "language: the board's parts editor, its 3D view and a case's and an assembly's parts, in Chinese and back in English",
        async run(page, {url}) {
            await freshApp(page, url);
            await openPcb(page, 'ergo_cai_right');
            await toChinese(page);
            await page.press('编辑部件', 10);
            await page.until(`[...document.querySelectorAll('strong, span')].some(e => e.textContent === 'ergo_cai_right 的部件')`, 10, 'the parts card in Chinese');
            assert((await page.ev(texts('[role="tab"]'))).join() === '模块,封装,板边', 'its tabs');
            assert(await page.ev(has('button', '完成')) && await page.ev(has('button', '+ 模块')), 'its buttons');
            await page.press('板边');
            await page.until(`document.body.innerText.includes('的板边是勾选的轮廓叠在一起')`, 10, 'the board edge, in Chinese');
            await page.press('完成');
            assert(await page.ev(`!!document.querySelector('[role="group"][aria-label="板子视图"]')`), 'the 2D / 3D switch');

            // a case's parts
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ 外壳'))?.click()`);
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'right_top.stl')?.click()`);
            await page.until(`[...document.querySelectorAll('strong')].some(s => /^right_top：\\d+ 个部件，按顺序$/.test(s.textContent))
                && ![...document.querySelectorAll('.line .count')].some(c => c.textContent === '')`, 120, "the case's parts, in Chinese");
            assert(await page.ev(has('button', '+ 封装')), 'its + Footprints');

            // an assembly: its case card, its other parts
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ 装配'))?.click()`);
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'ergocai_right')?.click()`);
            await page.until(`document.body.textContent.includes('外壳(ergocai_right)')`, 120, 'the assembly, in Chinese');
            assert(await page.ev(has('button', '检查碰撞')), 'Check collisions');
            assert((await page.ev(texts('[role="tab"]'))).join() === '外壳,部件', "the card's tabs");
            await page.press('部件');
            await page.until(`document.body.innerText.includes('个部件：板子上的其他 3D 模型')`, 10, "the assembly's parts");

            await toEnglish(page);
            await page.until(`document.body.textContent.includes('Case (ergocai_right)')`, 10, 'the assembly back in English');
        },
    },
    {
        name: 'language: a part of the page that failed says so in Chinese, keeping its English name for the tests',
        async run(page, {url}) {
            await freshApp(page, url);
            await toChinese(page);
            await page.ev(`window.__breakArea = "the case's parts"`);
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ 外壳'))?.click()`);
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent === 'right_top.stl')?.click()`);
            await page.until(`[...document.querySelectorAll('[data-error-boundary]')].some(b => b.dataset.errorBoundary === "the case's parts"
                && b.querySelector('strong').textContent === '外壳的部件显示不了')`, 60, 'the panel to show its error in Chinese');
            await page.ev(`window.__breakArea = undefined`);
            await page.press('重试');
            await page.until(`!document.querySelector('[data-error-boundary]') && document.querySelectorAll('.line').length > 0`, 30, 'the panel back');
            await toEnglish(page);
            await page.until(`[...document.querySelectorAll('strong')].some(s => s.textContent.startsWith('right_top: ') && s.textContent.includes('in order'))`, 10, 'the panel in English');
            // a dev build of React also reports the error the boundary caught
            page.errors = page.errors.filter(e => !e.includes('broken on purpose'));
        },
    },
];
