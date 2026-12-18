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
            assert(JSON.stringify(curved?.options) === '["ErgoCai Curved M.2"]', `the Curved (3D) group: ${JSON.stringify(groups)}`);
            assert(groups.filter(g => g.options.includes('ErgoCai Curved M.2')).length === 1, 'ErgoCai Curved M.2 in no other group');
        },
    },
    {
        name: "curve: in ErgoCai Curved M.2 both halves' carriers lie along the back wall: the M.2 socket, ErgoCai's card over it with its gold fingers on one long edge and its USB-C on the other, towards the wall, a nylon spacer and a steel standoff at the card's short ends, JST PH sockets for the rows, the columns and the battery lead in front of its shoulders and at one end, six SWD holes at the other, and on the right half's tab two FFC sockets; the battery board the same in both halves: the cell's PH in the middle of its front edge, a PH for the lead at each end, its mouth out, the switch in the middle of its back edge",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'ErgoCai Curved M.2');
            await page.until(`${config}.includes('M.2_ErgoCai_nRF52840_LongEdge')`, 30, 'ErgoCai Curved M.2 in the editor');
            const halves = await page.ev(`(async () => {
                const c = jsyaml.load(${config});
                const input = Object.fromEntries(['points', 'units', 'variables', 'outlines', 'pcbs'].map(k => [k, c[k]]));
                const r = await window.ergogen.process({...input, is_preview: true}, true, () => {}, {tolerant: true});
                return Object.fromEntries(['curved_right', 'curved_left'].map(name => {
                    const pcb = r.pcbs[name], at = n => pcb.footprints[n] && [pcb.footprints[n].point.x, pcb.footprints[n].point.y, pcb.footprints[n].point.r];
                    const mod = (m, n) => { const p = pcb.modules?.[m]?.footprints?.[n]?.point; return p && [p.x, p.y, p.r]; };
                    const used = [...pcb.preview.kicad_pcb.matchAll(/\\(footprint "ErgoCai\\.pretty:([^"]+)"/g)].map(m => m[1]);
                    const parts = ['m2', 'card', 'card_nylon', 'card_standoff2', 'mounts1', 'mounts2', 'usb', 'ldo', 'ph_rows', 'ph_cols', 'ph_power', 'swd',
                        'ffc_epaper', 'ffc_stick', 'ph_rows_left', 'ph_cols_left', 'ph_power_left', 'swd_left', 'ph_battery_r', 'ph_battery_l', 'mounts4', 'mounts5'];
                    return [name, {...Object.fromEntries(parts.map(n => [n, at(n)])), cell: mod('jst-ph', 'BAT_JST_PH1'), sw: mod('power_switch', 'BAT_SW1'), used}];
                }));
            })()`);
            const PH = n => `JST_PH_S${n}B-PH-K_1x0${n}_P2.00mm_Horizontal`;
            const FFC = ['FPC-SMD_10P-P0.50_JS_AFD01-S10FCA-00', 'FPC-SMD_6P-P0.50_JS_AFD01-S06FCA-00'];
            const count = (h, fp) => h.used.filter(f => f === fp).length;
            // from the socket's posts (+y: towards the back wall), [across, along, turned]; the carrier is the same
            // board in both halves, moved and not mirrored: the card's antenna (and so the nylon spacer) at -x in both,
            // the rows', the columns' and the lead's PH and the SWD holes swapped end for end
            const places = {
                curved_right: {ph_rows: [-23.9, -0.86, 0], ph_cols: [13.9, -0.86, 0], ph_power: [-28.52, 1, -90], swd: [30.2, 1.5, 0],
                    ffc_epaper: [5, -8.9, 180], ffc_stick: [-6, -8.9, 180]},
                curved_left: {ph_rows_left: [13.9, -0.86, 0], ph_cols_left: [-25.9, -0.86, 0], ph_power_left: [28.52, -5, 90], swd_left: [-30.2, 1.5, 0]},
            };
            for (const [name, h] of Object.entries(halves)) {
                for (const fp of ['M.2_E_TE_2199230-4', 'M.2_ErgoCai_nRF52840_LongEdge', 'Standoff_M2.5_Wurth_9774025151R', 'Spacer_M2.5_Nylon_2.5mm',
                    PH(6), PH(7), PH(4), 'Connector_THT_1x6_2.54']) {
                    assert(h.used.includes(fp), `${name}: ${fp} on the board (${h.used.join(', ')})`);
                }
                for (const fp of ['MicroMod_SparkFun_nRF52840_2222', 'M.2_ErgoCai_nRF52840_2242', 'M.2_ErgoCai_nRF52840_2242_EndUSB', 'Connector_THT_3x9_2.54',
                    'Connector_THT_7x4_2.54', 'Connector_THT_1x4_2.54']) assert(!h.used.includes(fp), `${name}: no ${fp}`);
                assert(count(h, 'Standoff_M2.5_Wurth_9774025151R') === 1 && count(h, 'Spacer_M2.5_Nylon_2.5mm') === 1, `${name}: one steel standoff and one nylon spacer`);
                assert(count(h, PH(4)) === 3 && count(h, PH(6)) === 1 && count(h, PH(7)) === 1, `${name}: the lead's PH on the carrier and two on the battery board, one PH for the rows, one for the columns`);
                for (const fp of FFC) assert(count(h, fp) === (name === 'curved_right' ? 1 : 0), `${name}: ${name === 'curved_right' ? 'one' : 'no'} ${fp}`);
                assert(!h.usb && !h.ldo, `${name}: no USB or LDO on the carrier, the card has them`);
                assert(JSON.stringify(h.card) === JSON.stringify(h.m2), `${name}: the card at the socket, ${JSON.stringify(h)}`);
                // the socket turned 90 on both halves: the card's USB-C edge towards the back wall (+y)
                assert(h.m2[2] === 90, `${name}: the socket turned towards the back wall, ${JSON.stringify(h.m2)}`);
                const off = (p, [dx, dy, r], what) => {
                    assert(p, `${name}: ${what} on the board`);
                    near(p[0] - h.m2[0], dx, 1e-6, `${name}: ${what} across, ${JSON.stringify(p)}`);
                    near(p[1] - h.m2[1], dy, 1e-6, `${name}: ${what} along, ${JSON.stringify(p)}`);
                    assert(p[2] === r, `${name}: ${what} turned ${r}, ${JSON.stringify(p)}`);
                };
                off(h.card_nylon, [-25, 6.75, 0], 'the nylon spacer (the antenna\'s end)');
                off(h.card_standoff2, [25, 6.75, 0], 'the steel standoff');
                off(h.mounts1, [-9, 7.5, 0], 'the -x M2 under the card');
                off(h.mounts2, [9, 7.5, 0], 'the +x M2 under the card');
                for (const [part, place] of Object.entries(places[name])) off(h[part], place, part);
                // and nothing of the other half's
                const other = places[name === 'curved_right' ? 'curved_left' : 'curved_right'];
                for (const part of Object.keys(other)) assert(!h[part], `${name}: no ${part}`);
                // the battery board, the same in both halves (moved, not mirrored), from the middle of its
                // two M2 holes, [across, along, turned]: the lead's PH4 at each end, side on, its mouth out (+90: to +x;
                // -90: to -x), both on both halves; the cell's PH2 (its pin 1, 1 mm to -x of its module's origin) in the
                // middle of the front edge; the switch in the middle of the back edge
                assert(h.mounts4 && h.mounts5, `${name}: the battery board's M2 holes`);
                const mid = [(h.mounts4[0] + h.mounts5[0]) / 2, (h.mounts4[1] + h.mounts5[1]) / 2];
                const battery = {ph_battery_r: [5.64, -10.94, 90], ph_battery_l: [-5.64, -4.94, -90], mounts4: [-8.7, 0, 0], mounts5: [8.7, 0, 0], cell: [-1, -6.64, 0], sw: [0, 0.5, 180]};
                for (const [part, [dx, dy, r]] of Object.entries(battery)) {
                    const p = h[part];
                    assert(p, `${name}: the battery board's ${part}`);
                    near(p[0] - mid[0], dx, 1e-6, `${name}: the battery board's ${part} across, ${JSON.stringify(p)}`);
                    near(p[1] - mid[1], dy, 1e-6, `${name}: the battery board's ${part} along, ${JSON.stringify(p)}`);
                    assert(p[2] === r, `${name}: the battery board's ${part} turned ${r}, ${JSON.stringify(p)}`);
                }
            }
        },
    },
    {
        name: "curve: on a curved zone the Hand panel fits each finger's column's curve.column and curve.lift to the knuckles' height, and writes them in",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'ErgoCai Curved M.2');
            await page.until(`${config}.includes('curved_right')`, 30, 'ErgoCai Curved M.2 in the editor');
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
