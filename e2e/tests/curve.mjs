// The curved examples have a group of their own in the example menu; on a curved zone the Hand panel fits each
// finger's column's curve too: its angle between rows and its lift
import {assert, config, freshApp, near, openLayout, parsed, pickExample} from '../app.mjs';

const enter = async (page, name, value) => {
    await page.ev(`document.querySelector('input[name="${name}"]').select()`);
    await page.type(String(value));
    await page.key('Enter', 'Enter', 13);
};
// what the panel recommends for a setting, '' when it has nothing for it
const next = (page, key) => page.ev(`document.querySelector('tr[data-item="${key}"]')?.cells[3].textContent ?? ''`);
const tenth = v => String(Number((Math.round(v * 10) / 10).toFixed(1)));

// ergogen's points of the config in the editor
const points = `(async () => {
    const c = jsyaml.load(${config});
    return (await window.ergogen.process({points: c.points, units: c.units, variables: c.variables}, true, () => {}, {tolerant: true})).points;
})()`;
// the angle between the plates of two keys, as ergogen folds them (the z axes of their folds)
const between = (page, a, b) => page.ev(`(async () => {
    const r = await ${points};
    const [p, q] = [r[${JSON.stringify(a)}].meta.fold, r[${JSON.stringify(b)}].meta.fold];
    return Math.acos(Math.min(1, p[8] * q[8] + p[9] * q[9] + p[10] * q[10])) * 180 / Math.PI;
})()`);

export const tests = [
    {
        name: "curve: the example menu has the curved keyboards in a group of their own",
        async run(page, {url}) {
            await freshApp(page, url);
            await page.click(await page.center(`document.querySelector('.example-menu__control')`, 'the example menu'));
            await page.until(`document.querySelectorAll('.example-menu__group').length > 0`, 10, 'the menu open');
            const groups = await page.ev(`[...document.querySelectorAll('.example-menu__group')].map(g => ({
                heading: g.querySelector('.example-menu__group-heading')?.textContent,
                options: [...g.querySelectorAll('.example-menu__option')].map(o => o.textContent),
            }))`);
            const curved = groups.find(g => g.heading === 'Curved (3D)');
            assert(JSON.stringify(curved?.options) === '["ErgoCai Curved"]', `the Curved (3D) group: ${JSON.stringify(groups)}`);
            assert(groups.filter(g => g.options.includes('ErgoCai Curved')).length === 1, 'ErgoCai Curved in no other group');
        },
    },
    {
        name: "curve: in ErgoCai Curved both halves' carriers lie along the back wall: ErgoCai's card on its 2x25 1.27 mm header, soldered into the carrier, its USB-C towards the wall; through-hole JST PA sockets along the front edge, their mouths to the front: the columns', the rows' and on the right half the joystick's; a JST PA for the battery lead at one end, set back, six SWD holes at the other, the e-ink's PA10 on a foot under the e-ink's plate, three M2 holes, and no M.2 socket, standoff, spacer or FFC socket; the battery board the same in both halves: the cell's PH in the middle of its front edge, a PA for the lead at each front corner, its mouth to the front, the switch on a tongue in the middle of its back edge; the card's USB in the back wall behind col1, the switch behind col4",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'ErgoCai Curved');
            await page.until(`${config}.includes('ErgoCai_card_2x25')`, 30, 'ErgoCai Curved in the editor');
            const halves = await page.ev(`(async () => {
                const c = jsyaml.load(${config});
                const input = Object.fromEntries(['points', 'units', 'variables', 'outlines', 'pcbs'].map(k => [k, c[k]]));
                const r = await window.ergogen.process({...input, is_preview: true}, true, () => {}, {tolerant: true});
                return Object.fromEntries(['curved_right', 'curved_left'].map(name => {
                    const pcb = r.pcbs[name], at = n => pcb.footprints[n] && [pcb.footprints[n].point.x, pcb.footprints[n].point.y, pcb.footprints[n].point.r];
                    const mod = (m, n) => { const p = pcb.modules?.[m]?.footprints?.[n]?.point; return p && [p.x, p.y, p.r]; };
                    const kicad = pcb.preview.kicad_pcb;
                    const used = [...kicad.matchAll(/\\(footprint "ErgoCai\\.pretty:([^"]+)"/g)].map(m => m[1]);
                    const parts = ['m2', 'card', 'card_nylon', 'card_standoff2', 'usb', 'ldo', 'pa_rows', 'pa_cols', 'pa_stick', 'pa_power', 'swd', 'pa_epaper',
                        'mounts1', 'mounts2', 'mounts3', 'pa_rows_left', 'pa_cols_left', 'pa_power_left', 'swd_left', 'pa_epaper_left', 'mounts1_left',
                        'mounts2_left', 'mounts3_left', 'ffc_epaper', 'ffc_stick', 'ffc_epaper_left', 'pa_battery_r', 'pa_battery_l', 'mounts4', 'mounts5'];
                    // where a part is in the case: its place moved by its island's fold (the carrier and the battery board are
                    // laid out below the keys and moved flat into the case)
                    const inCase = (p, dx = 0) => p && p.x + dx + (p.meta.fold ? p.meta.fold[12] : 0);
                    // the card's USB-C: the middle of the card's Eco1.User rectangle (the shell's outline), turned with the card
                    const card = kicad.slice(kicad.lastIndexOf('(footprint', kicad.indexOf('"MCU_CARD1"')));
                    const [, , cr] = card.match(/\\(at ([-\\d.]+) ([-\\d.]+) ([-\\d.]+)\\)/).slice(1).map(Number);
                    const shell = card.match(/\\(fp_rect \\(start ([-\\d.]+) ([-\\d.]+)\\) \\(end ([-\\d.]+) ([-\\d.]+)\\) \\(stroke \\(width [-\\d.]+\\) \\(type \\w+\\)\\) \\(fill \\w+\\) \\(layer "Eco1\\.User"\\)/)?.slice(1).map(Number);
                    const usbDx = shell && ((shell[0] + shell[2]) / 2) * Math.cos(cr * Math.PI / 180) + ((shell[1] + shell[3]) / 2) * Math.sin(cr * Math.PI / 180);
                    const col = c => r.points[(name === 'curved_left' ? 'mirror_' : '') + 'matrix_col' + c + '_row0'].x;
                    return [name, {...Object.fromEntries(parts.map(n => [n, at(n)])), header: mod('card', 'MCU_U1'), board: mod('card', 'MCU_CARD1'),
                        cell: mod('jst-ph', 'BAT_JST_PH1'), sw: mod('power_switch', 'BAT_SW1'), used,
                        usbX: shell && inCase(pcb.modules.card.footprints.MCU_CARD1.point, usbDx), swX: inCase(pcb.modules?.power_switch?.footprints?.BAT_SW1?.point),
                        col1: col(1), col4: col(4)}];
                }));
            })()`);
            const PH = n => `JST_PH_S${n}B-PH-K_1x0${n}_P2.00mm_Horizontal`;
            const GH = n => `JST_GH_SM0${n}B-GHS-TB_1x0${n}-1MP_P1.25mm_Horizontal`;
            const PA = n => `JST_PA_S${String(n).padStart(2, '0')}B-PASK-2_1x${String(n).padStart(2, '0')}_P2.00mm_Horizontal`;
            const FFC = ['FPC-SMD_10P-P0.50_JS_AFD01-S10FCA-00', 'FPC-SMD_6P-P0.50_JS_AFD01-S06FCA-00'];
            const count = (h, fp) => h.used.filter(f => f === fp).length;
            // from the card's header (the card module's origin), [across, along, turned]; the carrier is the same board in
            // both halves, moved and not mirrored: the card the same way round in both, the PA sockets, the SWD holes, the
            // foot and the M2 holes swapped end for end (a PA's pin 1 at its -x end)
            const places = {
                curved_right: {pa_cols: [-26.4, -5.75, 0], pa_rows: [-8.4, -5.75, 0], pa_stick: [7.6, -5.75, 0], pa_power: [31.2, 7.4, 0], swd: [-30.2, 1.5, 0],
                    pa_epaper: [-56.82, -16.05, 0], mounts1: [-32.5, -17.5, 0], mounts2: [36, -8, 0], mounts3: [21, 0.75, 0]},
                curved_left: {pa_cols_left: [14.4, -5.75, 0], pa_rows_left: [-1.6, -5.75, 0], pa_power_left: [-37.2, 7.4, 0], swd_left: [30.2, 1.5, 0],
                    pa_epaper_left: [38.82, -16.05, 0], mounts1_left: [32.5, -17.5, 0], mounts2_left: [-36, -8, 0], mounts3_left: [-21, 0.75, 0]},
            };
            for (const [name, h] of Object.entries(halves)) {
                for (const fp of ['ErgoCai_nRF52840_Card_2x25', 'PinHeader_2x25_P1.27_ErgoCai_Card', PA(4), PA(6), PA(7), PA(10), 'Connector_THT_1x6_2.54']) {
                    assert(h.used.includes(fp), `${name}: ${fp} on the board (${h.used.join(', ')})`);
                }
                for (const fp of ['M.2_E_TE_2199230-4', 'M.2_ErgoCai_nRF52840_LongEdge', 'Standoff_M2.5_Wurth_9774025151R', 'Spacer_M2.5_Nylon_2.5mm', ...FFC,
                    'MicroMod_SparkFun_nRF52840_2222', 'M.2_ErgoCai_nRF52840_2242', 'M.2_ErgoCai_nRF52840_2242_EndUSB', 'Connector_THT_3x9_2.54',
                    'Connector_THT_7x4_2.54', 'Connector_THT_1x4_2.54', PH(4), PH(6), PH(7), GH(6), GH(7),
                    // nothing soldered to a wire: the key boards' lead pads gone too
                    'SolderWirePad_1x01_SMD_3x1.7mm']) assert(!h.used.includes(fp), `${name}: no ${fp}`);
                for (const part of ['m2', 'card', 'card_nylon', 'card_standoff2', 'ffc_epaper', 'ffc_stick', 'ffc_epaper_left']) assert(!h[part], `${name}: no ${part}`);
                assert(count(h, 'ErgoCai_nRF52840_Card_2x25') === 1 && count(h, 'PinHeader_2x25_P1.27_ErgoCai_Card') === 1, `${name}: one card on one header`);
                // the lead's PA on the carrier and two on the battery board, one PA for the rows, one for the columns, the
                // e-ink's PA10; the joystick's PA6 on the right half's carrier and on its pogo seat
                const pa6 = name === 'curved_right' ? 3 : 1;
                assert(count(h, PA(4)) === 3 && count(h, PA(6)) === pa6 && count(h, PA(7)) === 1 && count(h, PA(10)) === 1,
                    `${name}: three PA4, ${pa6} PA6, a PA7 and a PA10, ${JSON.stringify([4, 6, 7, 10].map(n => count(h, PA(n))))}`);
                assert(!h.usb && !h.ldo, `${name}: no USB or LDO on the carrier, the card has them`);
                // the card over its header, both turned 90 on both halves: the card's USB-C edge towards the back wall (+y)
                assert(h.header && JSON.stringify(h.board) === JSON.stringify(h.header), `${name}: the card over its header, ${JSON.stringify([h.board, h.header])}`);
                assert(h.header[2] === 90, `${name}: the card turned towards the back wall, ${JSON.stringify(h.header)}`);
                const off = (p, [dx, dy, r], what) => {
                    assert(p, `${name}: ${what} on the board`);
                    near(p[0] - h.header[0], dx, 1e-6, `${name}: ${what} across, ${JSON.stringify(p)}`);
                    near(p[1] - h.header[1], dy, 1e-6, `${name}: ${what} along, ${JSON.stringify(p)}`);
                    assert(p[2] === r, `${name}: ${what} turned ${r}, ${JSON.stringify(p)}`);
                };
                for (const [part, place] of Object.entries(places[name])) off(h[part], place, part);
                // and nothing of the other half's
                const other = places[name === 'curved_right' ? 'curved_left' : 'curved_right'];
                for (const part of Object.keys(other)) assert(!h[part], `${name}: no ${part}`);
                // the battery board, the same in both halves (moved, not mirrored), from the middle of its
                // two M2 holes, [across, along, turned]: the lead's PA4 at each front corner, not turned, its mouth to the
                // front, both on both halves; the cell's PH2 (its pin 1, 1 mm to -x of its module's origin) in the
                // middle of the front edge; the switch on the tongue in the middle of the back edge
                assert(h.mounts4 && h.mounts5, `${name}: the battery board's M2 holes`);
                const mid = [(h.mounts4[0] + h.mounts5[0]) / 2, (h.mounts4[1] + h.mounts5[1]) / 2];
                const battery = {pa_battery_r: [6.2, -6.93, 0], pa_battery_l: [-12.2, -6.93, 0], mounts4: [-8.7, 0, 0], mounts5: [8.7, 0, 0], cell: [-1, -6.64, 0], sw: [0, 1.6, 180]};
                for (const [part, [dx, dy, r]] of Object.entries(battery)) {
                    const p = h[part];
                    assert(p, `${name}: the battery board's ${part}`);
                    near(p[0] - mid[0], dx, 1e-6, `${name}: the battery board's ${part} across, ${JSON.stringify(p)}`);
                    near(p[1] - mid[1], dy, 1e-6, `${name}: the battery board's ${part} along, ${JSON.stringify(p)}`);
                    assert(p[2] === r, `${name}: the battery board's ${part} turned ${r}, ${JSON.stringify(p)}`);
                }
                // the USB and the switch: the card's USB-C behind col1, by the inner wall; the switch behind col4, outside
                // (each within half a key's pitch of its column)
                assert(typeof h.usbX === 'number', `${name}: the card's USB-C outline (Eco1.User) found`);
                assert(Math.abs(h.usbX - h.col1) < 9.5, `${name}: the card's USB behind col1, at x ${h.usbX} (col1 at ${h.col1})`);
                assert(Math.abs(h.swX - h.col4) < 9.5, `${name}: the switch behind col4, at x ${h.swX} (col4 at ${h.col4})`);
            }
        },
    },
    {
        name: "curve: in ErgoCai Curved the e-ink is on a level plate of its own on both halves and the joystick on the right half's only: the plates' points, the right half's pogo seat under the joystick's plate (the joystick mount's pads, a 6-pin JST PA, its mouth to the plate's back, two M2 holes) lifted to 13 mm under the plate's top, and the 3D view's parts: the e-ink on both halves, the way round the flat ErgoCai has it (not turned: its LED and its cable's end to the front), under its plate, the plate's window over its panel and the LED's hole in front of it, no cable slot, the joystick and its retainer on the right, and on curved_right_trackball the trackball in their place",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'ErgoCai Curved');
            await page.until(`${config}.includes('curved_right')`, 30, 'ErgoCai Curved in the editor');
            const u = (await parsed(page)).units;
            const got = await page.ev(`(async () => {
                const c = jsyaml.load(${config});
                const input = Object.fromEntries(['points', 'units', 'variables', 'outlines', 'pcbs'].map(k => [k, c[k]]));
                const r = await window.ergogen.process({...input, is_preview: true}, true, () => {}, {tolerant: true});
                const pt = p => p && {x: p.x, y: p.y, r: p.r, w: p.meta.width, h: p.meta.height, fold: p.meta.fold && [...p.meta.fold]};
                const pcb = name => {
                    const b = r.pcbs[name], fp = n => b.footprints[n] && pt(b.footprints[n].point);
                    const mod = n => pt(b.modules?.stick_mount?.footprints?.[n]?.point);
                    return {stick_pa: fp('stick_pa'), stick_mounts1: fp('stick_mounts1'), stick_mounts2: fp('stick_mounts2'), h1: mod('JOYSTICK_H1'), p1: mod('JOYSTICK_P1'),
                        used: [...b.preview.kicad_pcb.matchAll(/\\(footprint "ErgoCai\\.pretty:([^"]+)"/g)].map(m => m[1])};
                };
                return {points: Object.fromEntries(['epaper', 'mirror_epaper', 'stick', 'mirror_stick'].map(n => [n, pt(r.points[n])])),
                    right: pcb('curved_right'), left: pcb('curved_left'), slot: !!c.outlines.epaper_slot,
                    window: c.outlines.epaper_window?.map(o => o.where.shift)};
            })()`);
            const level = (p, z, what) => {
                assert(p?.fold, `${what}: a point with a fold, ${JSON.stringify(p)}`);
                // a level plate: the fold only lifts it
                [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, z, 1].forEach((v, i) => near(p.fold[i], v, 1e-9, `${what}'s fold [${i}], ${JSON.stringify(p.fold)}`));
            };
            const {points} = got;
            for (const n of ['epaper', 'mirror_epaper']) {
                level(points[n], u.epZ, n);
                assert(points[n].w === u.epW && points[n].h === u.epD, `${n}: epW x epD, ${JSON.stringify(points[n])}`);
            }
            level(points.stick, u.stickZ, 'stick');
            assert(points.stick.w === u.stickW && points.stick.h === u.stickD, `stick: stickW x stickD, ${JSON.stringify(points.stick)}`);
            assert(!points.mirror_stick, 'no joystick plate on the left half');
            // the pogo seat: laid out under the joystick's plate, turned with it, and only lifted, to 13 mm under the plate's top;
            // the PA turned half a turn more, its mouth to the plate's back (the carrier's side)
            const {right, left} = got, s = points.stick, th = s.r * Math.PI / 180;
            const at = ([dx, dy]) => [s.x + dx * Math.cos(th) - dy * Math.sin(th), s.y + dx * Math.sin(th) + dy * Math.cos(th)];
            const lift = u.stickZ - 13 - u.boardTop;
            for (const [part, shift, turn] of [['h1', [0, 0], 0], ['stick_pa', [7.5, 17.2], 180], ['stick_mounts1', [-8, 19.5], 0], ['stick_mounts2', [8, -19.5], 0]]) {
                const p = right[part], [x, y] = at(shift);
                assert(p, `curved_right: the pogo seat's ${part}`);
                near(p.x, x, 1e-6, `curved_right: ${part}'s x, ${JSON.stringify(p)}`);
                near(p.y, y, 1e-6, `curved_right: ${part}'s y, ${JSON.stringify(p)}`);
                near(p.r - s.r, turn, 1e-6, `curved_right: ${part} turned ${turn} with the plate, ${JSON.stringify(p)}`);
                level(p, lift, `curved_right's ${part}`);
            }
            // the joystick mount's pogo pads on its own place in the mount, x -11, turned half a turn
            const [px, py] = at([-11, 0]);
            assert(right.p1, 'curved_right: the joystick mount\'s pogo pads');
            near(right.p1.x, px, 1e-6, `curved_right: the pogo pads' x, ${JSON.stringify(right.p1)}`);
            near(right.p1.y, py, 1e-6, `curved_right: the pogo pads' y, ${JSON.stringify(right.p1)}`);
            for (const part of ['h1', 'p1', 'stick_pa', 'stick_mounts1', 'stick_mounts2']) assert(!left[part], `curved_left: no ${part}`);
            // the e-ink under its plate: the plate's window over the panel and, in front of it (the module's end with its LED
            // and its cable), the LED's hole; no cable slot
            assert(!got.slot && got.window?.length === 2 && got.window[1][1] < got.window[0][1], `the e-ink's window and LED hole, no slot, ${JSON.stringify([got.slot, got.window])}`);
            // the 3D view: the e-ink on both halves, not turned; the joystick and its retainer on the right, turned half a
            // turn on the mount, or the trackball in their place
            await page.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.startsWith('▸ Assemblies'))?.click()`);
            for (const [name, want, turns] of [['curved_right', ['e-paper', 'joystick', 'retainer'], ['', '180', '180']], ['curved_left', ['e-paper'], ['']],
                ['curved_right_trackball', ['e-paper', 'trackball'], ['', '180']]]) {
                await page.until(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(name)}); b?.click(); return !!b })()`, 30, `${name} in the list`);
                await page.until(`[...document.querySelectorAll('[role="tab"]')].some(t => t.textContent === 'Parts') && document.body.textContent.includes('Case (${name})')`, 120, `${name}'s 3D view`);
                await page.ev(`[...document.querySelectorAll('[role="tab"]')].find(t => t.textContent === 'Parts').click()`);
                await page.until(`document.body.textContent.includes('${want.length} part${want.length === 1 ? '' : 's'}: other 3D models')`, 30, `${name}'s parts panel`);
                const names = await page.ev(`[...document.querySelectorAll('.part input.name')].map(i => i.value)`);
                assert(JSON.stringify(names) === JSON.stringify(want), `${name}'s parts: ${JSON.stringify(names)}`);
                const rotates = await page.ev(`[...document.querySelectorAll('.part input.rotate')].map(i => i.value)`);
                assert(JSON.stringify(rotates) === JSON.stringify(turns), `${name}'s parts' turns: ${JSON.stringify(rotates)}`);
                await page.ev(`[...document.querySelectorAll('[role="tab"]')].find(t => t.textContent === 'Case')?.click()`);
            }
        },
    },
    {
        name: "curve: on a curved zone the Hand panel fits each finger's column's curve.column and curve.lift to the knuckles' height, and writes them in",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'ErgoCai Curved');
            await page.until(`${config}.includes('curved_right')`, 30, 'ErgoCai Curved in the editor');
            await openLayout(page);
            await page.press('Hand');
            await page.press('Recommend');
            await page.until(`!!document.querySelector('tr[data-item="matrix.col3.curve.column"]')`, 60, "the centre column's curve");
            assert(await page.ev(`document.body.textContent.includes('2D, and the curve of a curved zone')`), 'the subtitle says the zone is curved');
            const line = await page.ev(`(() => { const l = document.querySelector('[data-measure="knuckle"] line[marker-end]'); return Math.abs(l.getAttribute('y2') - l.getAttribute('y1')); })()`);
            near(line, 35, 0.01, "the knuckles' height in its picture");

            // the defaults: the middle finger (78) on col3, which the curve is centred on (its lift -3), the pinky (57) on col5
            const pitch = await page.ev(`(async () => (await ${points}).matrix_col3_row2.meta.padding)()`);
            const angle = finger => 2 * Math.asin(pitch / (2 * finger)) * 180 / Math.PI;
            assert(await next(page, 'matrix.col3.curve.column') === `${tenth(angle(78))}°`, `col3's angle: ${await next(page, 'matrix.col3.curve.column')}`);
            assert(await next(page, 'matrix.col5.curve.column') === `${tenth(angle(57))}°`, `col5's angle: ${await next(page, 'matrix.col5.curve.column')}`);
            assert(await next(page, 'matrix.col5.curve.lift') === tenth(-3 + 35 * (78 - 57) / 78), `col5's lift: ${await next(page, 'matrix.col5.curve.lift')}`);
            assert(await next(page, 'matrix.col3.curve.lift') === '', "the centre column keeps its lift");

            // higher knuckles lift the shorter fingers' columns more
            await enter(page, 'knuckle', 50);
            const lift5 = tenth(-3 + 50 * (78 - 57) / 78);
            await page.until(`document.querySelector('tr[data-item="matrix.col5.curve.lift"]')?.cells[3].textContent === ${JSON.stringify(lift5)}`, 30, "col5's lift for knuckles 50 mm up");

            // the curves alone written in: the other rows unticked until none is left ticked (a click that comes
            // while the panel is still taking in the new fit doesn't count, the next round takes it again)
            await page.until(`(() => {
                const ticked = [...document.querySelectorAll('tr[data-item]')].filter(tr => !tr.dataset.item.includes('.curve.')).map(tr => tr.querySelector('input')).filter(i => i.checked);
                ticked.forEach(i => i.click());
                return !ticked.length;
            })()`, 10, 'only the curves ticked');
            const before = (await parsed(page)).points.zones.matrix;
            await page.press(`Apply ${await page.ev(`document.querySelectorAll('tr[data-item*=".curve."]').length`)}`);
            await page.until(`jsyaml.load(${config}).points.zones.matrix.columns.col3['curve.column'] === ${tenth(angle(78))}`, 30, 'the curves in the config');
            const zone = (await parsed(page)).points.zones.matrix;
            near(zone.columns.col5['curve.lift'], Number(lift5), 1e-9, "col5's lift");
            for (const [col, was] of Object.entries(before.columns)) {
                assert(JSON.stringify(zone.columns[col].key) === JSON.stringify(was.key), `${col}'s key stays as it was`);
            }
            for (const k of ['row', 'tent', 'z', 'column', 'center']) assert(zone.curve[k] === before.curve[k], `the zone's curve.${k} stays`);
            // ergogen folds the plates by them, and nothing of the curves is left to fit
            near(await between(page, 'matrix_col3_row1', 'matrix_col3_row2'), Number(tenth(angle(78))), 1e-6, "col3's plates' angle");
            await page.until(`!document.querySelector('tr[data-item*=".curve."]')`, 30, 'no curve left to fit');
        },
    },
];
