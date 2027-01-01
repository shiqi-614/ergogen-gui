// A name the config can't take is refused where it is typed, with a note that says what a name can be
import {assert, config, freshApp, openLayout, openPcb, keyCenters, pressNew} from '../app.mjs';

const BAD = '1st';
const dialogBox = placeholder => `document.querySelector('[role="dialog"] input[placeholder="${placeholder}"]')`;
const dialogNote = `document.querySelector('[role="dialog"] .note')?.textContent ?? null`;

// types a name that can't be one into a dialog's box, presses its button: the note it shows, and whether the config
// stayed as it was
const refused = async (page, placeholder, button) => {
    const before = await page.ev(config);
    await page.until(`!!${dialogBox(placeholder)}`, 30, `the ${placeholder} box`);
    await page.ev(`${dialogBox(placeholder)}.focus()`);
    await page.type(BAD);
    await page.ev(`[...document.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === ${JSON.stringify(button)}).click()`);
    await page.until(`!!(${dialogNote})`, 10, `the note of the ${placeholder} dialog`);
    const note = await page.ev(dialogNote);
    assert(await page.ev(config) === before, `a ${placeholder} of ${BAD} should change nothing`);
    await page.ev(`[...document.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Cancel').click()`);
    await page.until(`!document.querySelector('[role="dialog"]')`, 10, 'the dialog to close');
    return note;
};

export const tests = [
    {
        name: "names: a new pcb, case or assembly named so the config can't take it is refused with a note",
        async run(page, {url}) {
            await freshApp(page, url);
            const rule = 'Name it with letters, digits, _ or -, starting with a letter';
            for (const [section, placeholder] of [['PCB', 'pcb name'], ['case', 'case name'], ['assembly', 'assembly name']]) {
                await pressNew(page, section);
                const note = await refused(page, placeholder, 'Add');
                assert(note === rule, `a new ${section}: ${note}`);
            }
        },
    },
    {
        name: "names: a new outline or zone named so the config can't take it is refused with a note",
        async run(page, {url}) {
            await freshApp(page, url);
            await openLayout(page);
            await page.until(`!!document.querySelector('button[title="A new outline"]')`, 60, 'the + of the outline menu');
            await page.ev(`document.querySelector('button[title="A new outline"]').click()`);
            await page.choose(`document.querySelector('[role="dialog"] select[title="how it starts"]')`, 'hull');
            const outline = await refused(page, 'outline name', 'Add');
            assert(outline === 'Name it with letters, digits, _ or -, starting with a letter', `a new outline: ${outline}`);
            await page.click((await keyCenters(page)).matrix_col3_row2);
            await page.press('Zone');
            await page.press('+ Zone');
            await page.until(`!!document.querySelector('[role="dialog"] input')`, 10, 'the new zone dialog');
            const before = await page.ev(config);
            await page.ev(`document.querySelector('[role="dialog"] input').select()`);
            await page.type(BAD);
            await page.ev(`[...document.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Add').click()`);
            await page.until(`!!(${dialogNote})`, 10, 'the note of the new zone dialog');
            assert(await page.ev(dialogNote) === 'Name the zone with letters, digits, _ or -', `a new zone: ${await page.ev(dialogNote)}`);
            assert(await page.ev(config) === before, 'the config should stay as it was');
            await page.ev(`[...document.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === 'Cancel').click()`);
        },
    },
    {
        name: "names: a new module named so the config can't take it is refused with a note",
        async run(page, {url}) {
            await freshApp(page, url);
            await openPcb(page, 'ergo_cai_right');
            await page.press('Edit parts');
            await page.press('Modules');
            await page.press('+ Module');
            const before = await page.ev(config);
            await page.ev(`document.querySelector('input[placeholder="module name"]').focus()`);
            await page.type(BAD);
            await page.press('Place');
            const rule = 'Name it with letters, digits, _ or -, starting with a letter';
            await page.until(`[...document.querySelectorAll('div')].some(d => d.textContent === ${JSON.stringify(rule)})`, 10, 'the note');
            assert(await page.ev(config) === before, 'the config should stay as it was');
        },
    },
];
