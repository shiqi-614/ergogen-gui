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
        name: "curve: in ErgoCai Curved both halves' carriers lie along the back wall: ErgoCai's card on its 2x20 2.00 mm header, soldered into the carrier, its USB-C towards the wall; through-hole JST PA sockets along the front edge, their mouths to the front: the columns', the rows' and on the right half the joystick's; six SWD holes at one end, the e-ink's PA10 on a foot under the e-ink's plate, three M2 holes, and no M.2 socket, standoff, spacer or FFC socket; past the other end, on a bridge, the carrier's battery end, the same in both halves and moved into the case with the card: the cell's PH in the middle of its front edge, the switch on a tongue in the middle of its back edge, two M2 holes, and no PA for a battery lead; the card's USB in the back wall behind col1, the switch behind col4",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'ErgoCai Curved');
            await page.until(`${config}.includes('ErgoCai_card_2x20')`, 30, 'ErgoCai Curved in the editor');
            const halves = await page.ev(`(async () => {
                const c = jsyaml.load(${config});
                const input = Object.fromEntries(['points', 'units', 'variables', 'outlines', 'pcbs'].map(k => [k, c[k]]));
                const r = await window.ergogen.process({...input, is_preview: true}, true, () => {}, {tolerant: true});
                return Object.fromEntries(['curved_right', 'curved_left'].map(name => {
                    const pcb = r.pcbs[name], at = n => pcb.footprints[n] && [pcb.footprints[n].point.x, pcb.footprints[n].point.y, pcb.footprints[n].point.r];
                    const mod = (m, n) => { const p = pcb.modules?.[m]?.footprints?.[n]?.point; return p && [p.x, p.y, p.r]; };
                    const kicad = pcb.preview.kicad_pcb;
                    const used = [...kicad.matchAll(/\\(footprint "ErgoCai\\.pretty:([^"]+)"/g)].map(m => m[1]);
                    const parts = ['m2', 'card', 'card_nylon', 'card_standoff2', 'usb', 'ldo', 'pa_rows', 'pa_cols', 'pa_stick', 'pa_power', 'swd',
                        'mounts1', 'mounts2', 'mounts3', 'pa_rows_left', 'pa_cols_left', 'pa_power_left', 'swd_left', 'mounts1_left',
                        'mounts2_left', 'mounts3_left', 'ffc_epaper', 'ffc_stick', 'ffc_epaper_left', 'pa_battery_r', 'pa_battery_l', 'mounts4', 'mounts5'];
                    // where a part is in the case: its place moved by its island's fold (the carrier is laid out below the keys
                    // and moved flat into the case)
                    const inCase = (p, dx = 0) => p && p.x + dx + (p.meta.fold ? p.meta.fold[12] : 0);
                    // the card's USB-C: the middle of the card's Eco1.User rectangle (the shell's outline), turned with the card
                    const card = kicad.slice(kicad.lastIndexOf('(footprint', kicad.indexOf('"MCU_CARD1"')));
                    const [, , cr] = card.match(/\\(at ([-\\d.]+) ([-\\d.]+) ([-\\d.]+)\\)/).slice(1).map(Number);
                    const shell = card.match(/\\(fp_rect \\(start ([-\\d.]+) ([-\\d.]+)\\) \\(end ([-\\d.]+) ([-\\d.]+)\\) \\(stroke \\(width [-\\d.]+\\) \\(type \\w+\\)\\) \\(fill \\w+\\) \\(layer "Eco1\\.User"\\)/)?.slice(1).map(Number);
                    const usbDx = shell && ((shell[0] + shell[2]) / 2) * Math.cos(cr * Math.PI / 180) + ((shell[1] + shell[3]) / 2) * Math.sin(cr * Math.PI / 180);
                    const col = c => r.points[(name === 'curved_left' ? 'mirror_' : '') + 'matrix_col' + c + '_row0'].x;
                    const fold = p => p && JSON.stringify(p.meta.fold);
                    const folds = {header: fold(pcb.modules.card.footprints.MCU_U1.point), mounts4: fold(pcb.footprints.mounts4?.point),
                        mounts5: fold(pcb.footprints.mounts5?.point), cell: fold(pcb.modules['jst-ph']?.footprints?.BAT_JST_PH1?.point),
                        sw: fold(pcb.modules.power_switch?.footprints?.BAT_SW1?.point)};
                    return [name, {...Object.fromEntries(parts.map(n => [n, at(n)])), header: mod('card', 'MCU_U1'), board: mod('card', 'MCU_CARD1'), folds,
                        cell: mod('jst-ph', 'BAT_JST_PH1'), sw: mod('power_switch', 'BAT_SW1'), used,
                        screen_socket: mod('screen_socket', 'SCR_J1'), screen_socket_left: mod('screen_socket_left', 'SCR_J1'),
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
                curved_right: {pa_cols: [-26.4, -6.15, 0], pa_rows: [-8.4, -6.15, 0], pa_stick: [7.6, -6.15, 0], swd: [-30.2, 1.5, 0],
                    screen_socket: [-56.82, -16.05, 0], mounts1: [-32.5, -17.5, 0], mounts2: [36, -8, 0], mounts3: [23.6, 0.75, 0]},
                curved_left: {pa_cols_left: [14.4, -6.15, 0], pa_rows_left: [-1.6, -6.15, 0], swd_left: [30.2, 1.5, 0],
                    screen_socket_left: [38.82, -16.05, 0], mounts1_left: [32.5, -17.5, 0], mounts2_left: [-36, -8, 0], mounts3_left: [-21.6, 0.75, 0]},
            };
            for (const [name, h] of Object.entries(halves)) {
                for (const fp of ['ErgoCai_nRF52840_Card_2x20', 'PinHeader_2x20_P2.00_ErgoCai_Card', PA(6), PA(7), PA(10), 'Connector_THT_1x6_2.54']) {
                    assert(h.used.includes(fp), `${name}: ${fp} on the board (${h.used.join(', ')})`);
                }
                for (const fp of ['M.2_E_TE_2199230-4', 'M.2_ErgoCai_nRF52840_LongEdge', 'Standoff_M2.5_Wurth_9774025151R', 'Spacer_M2.5_Nylon_2.5mm', ...FFC,
                    'MicroMod_SparkFun_nRF52840_2222', 'M.2_ErgoCai_nRF52840_2242', 'M.2_ErgoCai_nRF52840_2242_EndUSB', 'Connector_THT_3x9_2.54',
                    'Connector_THT_7x4_2.54', 'Connector_THT_1x4_2.54', PH(4), PH(6), PH(7), GH(6), GH(7), PA(4),
                    // nothing soldered to a wire: the key boards' lead pads gone too
                    'SolderWirePad_1x01_SMD_3x1.7mm']) assert(!h.used.includes(fp), `${name}: no ${fp}`);
                for (const part of ['m2', 'card', 'card_nylon', 'card_standoff2', 'ffc_epaper', 'ffc_stick', 'ffc_epaper_left', 'pa_power', 'pa_power_left',
                    'pa_battery_r', 'pa_battery_l']) assert(!h[part], `${name}: no ${part}`);
                assert(count(h, 'ErgoCai_nRF52840_Card_2x20') === 1 && count(h, 'PinHeader_2x20_P2.00_ErgoCai_Card') === 1, `${name}: one card on one header`);
                // one PA for the rows, one for the columns, the e-ink's PA10; the joystick's PA6 on the right half's carrier
                // and on its pogo seat
                const pa6 = name === 'curved_right' ? 3 : 1;
                assert(count(h, PA(6)) === pa6 && count(h, PA(7)) === 1 && count(h, PA(10)) === 1,
                    `${name}: ${pa6} PA6, a PA7 and a PA10, ${JSON.stringify([6, 7, 10].map(n => count(h, PA(n))))}`);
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
                // the carrier's battery end, the same in both halves (moved, not mirrored), from the middle of its two M2
                // holes, [across, along, turned]: the cell's PH2 (its pin 1, 1 mm to -x of its module's origin) in the middle
                // of the front edge; the switch on the tongue in the middle of the back edge; all of it moved into the case
                // with the card (the carrier's fold)
                assert(h.mounts4 && h.mounts5, `${name}: the battery end's M2 holes`);
                const mid = [(h.mounts4[0] + h.mounts5[0]) / 2, (h.mounts4[1] + h.mounts5[1]) / 2];
                const battery = {mounts4: [-8.7, 0, 0], mounts5: [8.7, 0, 0], cell: [-1, -6.64, 0], sw: [0, 1.6, 180]};
                for (const [part, [dx, dy, r]] of Object.entries(battery)) {
                    const p = h[part];
                    assert(p, `${name}: the battery end's ${part}`);
                    near(p[0] - mid[0], dx, 1e-6, `${name}: the battery end's ${part} across, ${JSON.stringify(p)}`);
                    near(p[1] - mid[1], dy, 1e-6, `${name}: the battery end's ${part} along, ${JSON.stringify(p)}`);
                    assert(p[2] === r, `${name}: the battery end's ${part} turned ${r}, ${JSON.stringify(p)}`);
                    assert(h.folds[part] && h.folds[part] === h.folds.header, `${name}: the battery end's ${part} moved with the card, ${JSON.stringify(h.folds)}`);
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
        name: "curve: in ErgoCai Curved the e-ink is on a level plate of its own on both halves and the joystick on the right half's only: the plates' points, the joystick's plate 3 mm past its opening all round, its walls straight down from its edge (key.shell: out 0), the case's walls joined where they come closer than a wall's thickness (the shell's close half its wall), the opening in the plate's middle and the right half's pogo seat under the joystick's plate, 0.5 mm round the joystick mount's courtyard, lifted to 13 under the plate's top, as the flat ErgoCai's keyboard board (the mount's pads in the opening's middle, a 6-pin JST PA on its back under the mount, its pins in the retainer's base's window, its mouth to the plate's back, no holes of its own), on four posts on the floor under the mount's holes, the two under the seat's screws with a hole for a heat-set insert, and the 3D view's parts: the e-ink on both halves, the way round the flat ErgoCai has it (not turned: its LED and its cable's end to the front), under its plate, the plate's window over its panel and the LED's hole in front of it, no cable slot, the joystick and its retainer on the right, and on curved_right_trackball the trackball module, its cup on it, in their place (the flat ErgoCai's, both)",
        async run(page, {url}) {
            await freshApp(page, url);
            await pickExample(page, 'ErgoCai Curved');
            await page.until(`${config}.includes('curved_right')`, 30, 'ErgoCai Curved in the editor');
            const u = (await parsed(page)).units;
            const got = await page.ev(`(async () => {
                const c = jsyaml.load(${config});
                const input = Object.fromEntries(['points', 'units', 'variables', 'outlines', 'pcbs'].map(k => [k, c[k]]));
                const r = await window.ergogen.process({...input, is_preview: true}, true, () => {}, {tolerant: true});
                const pt = p => p && {x: p.x, y: p.y, r: p.r, w: p.meta.width, h: p.meta.height, fold: p.meta.fold && [...p.meta.fold], shell: p.meta.shell};
                const pcb = name => {
                    const b = r.pcbs[name], fp = n => b.footprints[n] && pt(b.footprints[n].point);
                    const mod = n => pt(b.modules?.stick_mount?.footprints?.[n]?.point);
                    const mounts = Object.keys(b.footprints).filter(n => n.startsWith('stick_mounts'));
                    return {stick_pa: fp('stick_pa'), side: b.footprints.stick_pa?.config?.side, mounts, ...Object.fromEntries(mounts.map(n => [n, fp(n)])),
                        h1: mod('JOYSTICK_H1'), p1: mod('JOYSTICK_P1'), used: [...b.preview.kicad_pcb.matchAll(/\\(footprint "ErgoCai\\.pretty:([^"]+)"/g)].map(m => m[1])};
                };
                return {points: Object.fromEntries(['epaper', 'mirror_epaper', 'stick', 'mirror_stick'].map(n => [n, pt(r.points[n])])),
                    right: pcb('curved_right'), left: pcb('curved_left'), slot: !!c.outlines.epaper_slot,
                    opening: c.outlines.stick_opening?.map(o => o.where), seat: c.outlines.stick_board,
                    posts: ['stick_posts', 'stick_inserts'].map(n => c.outlines[n]?.map(o => [o.where.shift, o.radius])),
                    floor: c.cases.right_floor.filter(p => /^stick_/.test(p.name)).map(p => [p.name, p.fold, p.extrude, p.shift, p.operation]),
                    cartridge: ['curved_right', 'curved_right_trackball'].flatMap(a => c.assemblies[a].parts.filter(p => p.name !== 'e-paper').map(p => [a + ' ' + p.name, p.where])),
                    window: c.outlines.epaper_window?.map(o => o.where.shift),
                    shell: (({wall, close}) => ({wall, close}))(c.cases.right_shell.find(p => p.what === 'shell')),
                    models: Object.fromEntries(['curved_right', 'curved_right_trackball'].map(a => [a, c.assemblies[a].parts.map(p => [p.name, p.model.split('/').pop(), p.z])]))};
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
            // the joystick's plate no bigger than it has to be: 3 mm past its opening (32.2 x 29.2) all round, the opening
            // in its middle (behind it the web still closes: the plate near enough to the keys there); its walls straight
            // down from its edge, not out first as the keys'
            near(u.stickW - 32.2, 2 * 3, 1e-9, `the joystick's plate 3 mm past the opening at the sides, stickW ${u.stickW}`);
            near(u.stickD - 29.2, 2 * 3, 1e-9, `the joystick's plate 3 mm past the opening at the front and the back, stickD ${u.stickD}`);
            assert(JSON.stringify(points.stick.shell) === JSON.stringify({out: 0}), `the joystick's plate's walls straight down, ${JSON.stringify(points.stick.shell)}`);
            // beside them the case's walls joined where they come closer than a wall's thickness, seen from above (the wall
            // of the web to col4 comes down in front of the plate's +x wall): the shell's close half its wall
            assert(got.shell.close * 2 === got.shell.wall, `the right shell's close half its wall, ${JSON.stringify(got.shell)}`);
            const middle = JSON.stringify([{ref: 'stick'}]);
            assert(JSON.stringify(got.opening) === middle, `the opening in the plate's middle, ${JSON.stringify(got.opening)}`);
            for (const [what, where] of got.cartridge) assert(JSON.stringify([where]) === middle, `${what} in the opening's middle, ${JSON.stringify(where)}`);
            // the pogo seat: the joystick mount's courtyard (29.2 x 26.2) and 0.5 round it, in the opening's middle, 4 mm in
            // from the plate's walls (straight down from its edge) at the front and the sides
            const num = v => typeof v === 'number' ? v : Function(`return (${v})`)();
            const [seat] = got.seat, [sw, sd] = seat.size.map(num);
            assert(got.seat.length === 1 && seat.what === 'rectangle' && JSON.stringify(seat.where) === JSON.stringify({ref: 'stick'}), `the pogo seat a rectangle in the opening's middle, ${JSON.stringify(got.seat)}`);
            near(sw, 29.2 + 1, 1e-9, `the pogo seat 0.5 mm past the mount's courtyard at the sides, ${JSON.stringify(seat)}`);
            near(sd, 26.2 + 1, 1e-9, `the pogo seat 0.5 mm past the mount's courtyard at the front and the back, ${JSON.stringify(seat)}`);
            near(u.stickW / 2 - sw / 2, 4, 1e-9, `the pogo seat 4 mm in from the plate's sides, ${JSON.stringify(seat)}`);
            near(u.stickD / 2 - sd / 2, 4, 1e-9, `the pogo seat 4 mm in from the plate's front, ${JSON.stringify(seat)}`);
            // laid out under the joystick's plate, turned with it, and only lifted, to 13 under the plate's top (stickZ 21.6:
            // as high as the PA under the seat needs): the joystick mount in the opening's middle, the PA on the back, not
            // turned (its mouth to the plate's back, the carrier's side), pin 1 at x -5, the pins along y -7, inside the
            // window of the retainer's base (retainer.js's WINDOW, x -6..6, y -8.28..-5.72 in the module's frame, turned half
            // a turn on the mount: the same, the window symmetric in x); no holes of its own
            const {right, left} = got, s = points.stick, th = s.r * Math.PI / 180;
            const at = ([dx, dy]) => [s.x + dx * Math.cos(th) - dy * Math.sin(th), s.y + dx * Math.sin(th) + dy * Math.cos(th)];
            assert(u.stickZ === 21.6 && u.stickUp === undefined, `stickZ 21.6, no stickUp, ${[u.stickZ, u.stickUp]}`);
            const lift = u.stickZ - 13 - u.boardTop;
            assert(right.side === 'back', `curved_right: stick_pa on the seat's back, ${right.side}`);
            assert(JSON.stringify(right.mounts) === '[]', `curved_right: no M2 holes of the seat's own, ${JSON.stringify(right.mounts)}`);
            for (const x of [-5, 5]) assert(x - 0.6 > -6 && x + 0.6 < 6 && -7 - 0.6 > -8.28 && -7 + 0.6 < -5.72, `the PA's pin at (${x}, -7) inside the base's window`);
            for (const [part, shift, turn] of [['h1', [0, 0], 0], ['stick_pa', [-5, -7], 0]]) {
                const p = right[part], [x, y] = at(shift);
                assert(p, `curved_right: the pogo seat's ${part}`);
                near(p.x, x, 1e-6, `curved_right: ${part}'s x, ${JSON.stringify(p)}`);
                near(p.y, y, 1e-6, `curved_right: ${part}'s y, ${JSON.stringify(p)}`);
                near((((p.r - s.r - turn) % 360) + 540) % 360 - 180, 0, 1e-6, `curved_right: ${part} turned ${turn} with the plate, ${JSON.stringify(p)}`);
                level(p, lift, `curved_right's ${part}`);
            }
            // the floor's posts under the joystick mount's four holes (the module's corner holes, the joystick mount's
            // Pogo_ModuleMount_1x6_P2.54mm's), as thick as the retainer's spacers, from the floor's top up to the seat's back;
            // under (-stickHoleX, stickHoleY) and (stickHoleX, -stickHoleY), where the seat's screws go down (retainer.js's
            // SEATED, (12.35, 10.85) and (-12.35, -10.85) in the module's frame, turned half a turn), the heat-set inserts'
            // holes (3.2 round), 4 deep from their tops; under the other two, the base's spigots, none
            assert(u.stickHoleX === 12.35 && u.stickHoleY === 10.85 && u.stickPost === 5.2, `the posts under the mount's holes, 5.2 round, ${[u.stickHoleX, u.stickHoleY, u.stickPost]}`);
            const corners = [['stickHoleX', 'stickHoleY'], ['-stickHoleX', 'stickHoleY'], ['stickHoleX', '-stickHoleY'], ['-stickHoleX', '-stickHoleY']];
            const screws = [['-stickHoleX', 'stickHoleY'], ['stickHoleX', '-stickHoleY']];
            assert(JSON.stringify(got.posts) === JSON.stringify([corners.map(c => [c, 'stickPost / 2']), screws.map(c => [c, 1.6])]), `the posts at the mount's holes and the inserts' holes under the seat's screws, ${JSON.stringify(got.posts)}`);
            assert(JSON.stringify(got.floor) === JSON.stringify([['stick_posts', 'stick', 'stickZ - 13 - 1.6 + 0.1', [0, 0, '-stickZ - 0.1'], null], ['stick_inserts', 'stick', '4 + 0.1', [0, 0, '-13 - 1.6 - 4'], 'subtract']]),
                `the right floor's posts up to the seat's back, the inserts' holes from their tops, ${JSON.stringify(got.floor)}`);
            // the joystick mount's pogo pads on its own place in the mount, x -11, turned half a turn
            const [px, py] = at([-11, 0]);
            assert(right.p1, 'curved_right: the joystick mount\'s pogo pads');
            near(right.p1.x, px, 1e-6, `curved_right: the pogo pads' x, ${JSON.stringify(right.p1)}`);
            near(right.p1.y, py, 1e-6, `curved_right: the pogo pads' y, ${JSON.stringify(right.p1)}`);
            for (const part of ['h1', 'p1', 'stick_pa']) assert(!left[part], `curved_left: no ${part}`);
            // the assemblies: the joystick module on its retainer, or the trackball module with its cup on it (the flat
            // ErgoCai's, both), the seat's top 13 under the plate's top
            const seated = 'stickZ - 13 + 3.8';
            assert(JSON.stringify(got.models) === JSON.stringify({
                curved_right: [['e-paper', '2.13inch.glb', 'epZ - plateT - 1.6'], ['joystick', 'Alpsalpine-pogo.glb', seated], ['retainer', 'retainer.glb', seated + ' + 1.6']],
                curved_right_trackball: [['e-paper', '2.13inch.glb', 'epZ - plateT - 1.6'], ['trackball', 'PMW3610-pogo.glb', seated]]}), `the assemblies' models, ${JSON.stringify(got.models)}`);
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
