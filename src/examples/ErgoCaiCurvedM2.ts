import {ConfigExample} from "./index";

// ErgoCai Curved with its controller as an M.2 card: ErgoCai's own card, long and slim, M.2's key E gold fingers in the
// middle of one long edge and the USB-C in the middle of the other, the nRF52840 and the charger on it, in a socket on
// a carrier board along the back wall, the socket's opening facing the USB; the card comes out with two screws (a nylon
// one at its antenna's end), the carrier stays; each half's carrier links to the matrix, the battery board (the same in
// both halves) and, on the right, the e-ink and the joystick by JST PH and FFC sockets
const ErgoCaiCurvedM2: ConfigExample = {
    label: "ErgoCai Curved M.2",
    author: "jinsongc",
    value: `
# ErgoCai, curved: the ErgoCai layout bent into a Dactyl-type bowl (points.zones.*.curve), its case made of the
# keys' plates, the web between them and walls down to the floor (cases: what: shell), a bottom plate under it
# (what: floor), and a single-key board under every switch, each against a rim under its plate (cases: what: pcb,
# fold: true); the assemblies fold the pcb's boards with their keys (pcb: fold).
# The controller is ErgoCai's own card in an M.2 socket on a carrier board, as an SSD is in its slot: the USB and the
# nRF52840 on the card, long and slim, a notch at each end to hold it, the socket's opening facing the USB, which is on
# a long edge, so that the boards are narrow. The card is 50 x 15.2 mm,
# 0.8 mm, 4 layers: in the middle of one long edge key E's gold fingers on a 22 mm tab, as M.2's (75 positions;
# ErgoCai's pinout: 41 GPIOs, SWD, RESET, the cell in, the charger's OUT out, VSYS in, 3V3 out; GND, RESET and SWD
# where MicroMod has them) in TE's 2199230-4 socket (4.2 mm high), in the middle of the other the USB-C on a tongue as
# wide as the receptacle, and a half-round notch in each short end, each held by an M2.5 screw: the card 2.5 mm over
# the carrier, its top 3.3. On its top: the nRF52840 (aQFN73; its 3.3 V from its own REG0 out of VSYS, no LDO) beside
# the fingers, its two crystals and its chip antenna at one end (no copper under it, on the carrier neither), the
# battery charger (BQ24072) at the other. At the antenna's end the notch is on an all-plastic fixing (no metal there,
# so that the card need not be longer to keep its screw away from the antenna): a nylon spacer, an M2.5 nylon screw,
# a nylon nut under the carrier in a hex pocket of a post on the floor; at the other end on a steel standoff soldered on
# the carrier (the nut on the board below), an M2.5 steel screw.
# Each half has its own carrier (the two differ; they link to the rest by JST PH or flat flex cable), 66.76 x 18.17 mm,
# 2 layers, assembled on one side: along the back wall under col2-col4, the socket in the middle of its front part, its
# opening to the wall, the card along the wall over the carrier's back part, the USB's mouth in col3's wall; in front of
# the card's shoulders, on each side of the socket, a side-entry JST PH socket for the rows (6 pins) and one for the
# columns (7 pins), their mouths at the front edge; at the end nearer the battery board (ctrlEnd longer there) a PH
# socket (4 pins: the cell, the charger's OUT, VSYS, GND) for its lead, its mouth to that end; at the other end 6 holes
# for SWD and RESET. The right half's carrier adds, on a tab in front of the socket, the e-ink's 10-pin FFC socket (the
# flat ErgoCai's pinout) and a 6-pin one for the joystick's or the trackball's pogo seat. Nothing on a carrier's back
# but the through holes' pins.
# The carriers are another island of the same pcb, laid out below the keys and moved flat into the case (fold: [x, y,
# z] on its parts): on standoffs on the floor, the card's USB through the back wall. The same card in both halves, the
# USB at the mirrored place: the carrier moved, not mirrored (resist), so the right half's card has its antenna under
# col2, the left half's under col4.
# The battery board (the switch, the cell's JST-PH and a 4-pin PH for its lead) is a third island, the same board in
# both halves: 24 x 16 mm on the floor by the back wall behind the inner columns, the switch's lever through the wall,
# the cell's PH in the middle of the front edge, its mouth to the front, and a place for the lead's PH at each side, its
# mouth out: a half fits the one towards its carrier, the right half the +x one, the left half the -x one (the board is
# moved, not mirrored); the two are in parallel, so fitting both does no harm. Its lead, PH to PH, to the carrier's
# nearer end. The matrix is wired by hand: each key board's row and column pads to the next board's, and every row and
# column (6 + 7 on a half) on from its last board into a pin of the carrier's rows' or columns' PH (crimped PH contacts
# in a PHR housing).
# The card comes out with its two screws (the nylon screw's nut stays in its pocket). The floor comes off with the
# carrier, the card and the battery board on it, on their leads; take the card out and unscrew the carrier from its
# two standoffs (both under the card) to take the floor away.
units:
  kx: u
  ky: u
  # MX: a plate's top 5 mm over its board's top; single-key boards 1.6 mm thick, 17 mm square (the switch's 14 mm
  # courtyard and 1.5 mm round it) with two tabs where copper is near the edge (see outlines: keys), each hanging on
  # its switch (the hotswap socket on the board's back holds the switch's pins; a Plum Twist type board twists onto
  # its pegs), its top against a rim under the plate
  plateT: 3
  boardTop: -5
  boardGrow: 1.5
  # the carrier, ctrlW x ctrlF + ctrlB: laid out round ctrlX, ctrlY from matrix_col0_row0 (below the keys' boards,
  # clear of the thumbs and of the left half's islands), not turned, and moved by ctrlDx, ctrlDy to
  # along the back wall: the card's socket (where the carrier's parts are laid out from, the card to +y from it) at x
  # 60, y 82.55 of the case, the board ctrlF in front of it and ctrlB behind it (x 28.12-91.88, y 75.33-93.5). The
  # card (x 35-85) along col2-col4's walls, its back edge at y 96 (col2's and col4's walls inside at y 96.65 and 96.6),
  # its USB on a tongue to y 98.5 in col3's deeper wall (inside at y 99.15 from x 49.5 to 66.5): its slot 13.2 mm wide
  # in that wall, the USB's mouth 1.62 mm inside the wall's face; col1's wall, inside at y
  # 94.15 to x 29.3, 0.65 mm behind the board's back edge. The left half's is the same board, its socket at the
  # mirrored place, the board the same way round (x -273.98 to -210.22). Its top ctrlTop over the floor: 3 mm standoffs
  # (its back has no parts, only the PH sockets' and the SWD holes' pins under it). ctrlEnd more at the end
  # nearer the battery board (the right half's -x end: x 25.12; the left half's +x end: x -207.22) for the lead's PH,
  # and on the right half's a tab ctrlTabW wide, ctrlTab in front of the board, for the two FFC sockets
  ctrlW: 63.76
  ctrlF: 7.22
  ctrlB: 10.95
  ctrlEnd: 3
  ctrlTab: 6.25
  ctrlTabW: 21.6
  ctrlX: -40
  ctrlY: -163.5
  ctrlDx: 100
  ctrlDy: 172.55
  ctrlTop: 4.6
  ctrlLift: ctrlTop - boardTop
  # the card's top over the carrier's
  cardTop: 3.3
  # the battery board, pwrW x pwrD mm (the cell's PH and the lead's two abreast at the front edge take 24; the charger
  # is on the card): laid out round pwrX, pwrY from matrix_col0_row0 (below the carrier's island), not turned, and moved
  # by pwrDx, pwrDy to behind col0-col1, where ErgoCai has its switch (the top edge of col0 and col1): the back wall's
  # longest straight run with one wall in it (x -10 to 23, its inside at y 94.15; behind the outer columns the wall
  # steps, and where it steps two columns' walls overlap), its middle at x 2, y 84.1 of the case (x -10-14, y 76.1-92.1:
  # the inner wall 0.8 mm off its back -x corner), square to the wall, its top at ctrlTop as the carrier's, the switch's
  # lever through the wall's slot, the room it needs 0.8 mm past the wall's face
  pwrX: -75
  pwrY: -194.5
  pwrDx: 77
  pwrDy: 205.1
  pwrW: 24
  pwrD: 16
points:
  zones:
    matrix:
      curve:
        home: row2
        column: 15
        row: 4
        center: col3
        cap: 12
        # the center column's home point (col3 row2 before col3's lift of -3) 18.5 mm over the floor: the lowest board's
        # socket (col3 row2) 6 mm over the floor, the right half's carrier 6.1 mm under the boards at the least (on its
        # tab, under col3's row1). The tent is 6: the case's top is where the tent lifts the inner columns' back rows,
        # 52.7 mm over the floor (66.7 at tent 12, z 26); at tent 4, z 16, the top is the thumbs' (51.9)
        z: 18.5
        tent: 6
      columns:
        col0:
          key:
            stagger: -2.5
          curve.lift: 2
          rows.row4.skip: true
          rows.row2.skip: true
          rows.row1:
            width: 1.5kx
            rotate: 90
            shift: [0, -0.255kx]
            tags: [wide]
          rows.row3:
            width: 1.5kx
            rotate: 90
            shift: [0, 0.24kx]
            tags: [wide]
        col1:
          key:
            stagger: 0
          rows.row4.skip: true
        col2:
          key:
            stagger: 2.5
          rows.row4.asym: clone
        col3:
          key:
            stagger: 2.5
          curve.lift: -3
          rows.row4.asym: clone
        col4:
          key:
            stagger: -2.5
          curve.lift: -1
        col5:
          key:
            stagger: -2.5
          curve.lift: 3
        col6:
          key:
            width: 1.5kx
            shift: [0.255kx, 0]
            tags: [wide]
          curve.lift: 5
          rows:
            row4:
              width: 1kx
              shift: [0, 0]
              tags: []
      rows:
        row4:
        row3:
        row2:
        row1:
        row0:
    thumbs:
      anchor:
        ref: matrix_col1_row4
        # 0.3u further down than ErgoCai's: the curved matrix's front wall stands over the 2u keys' far ends there
        shift: [-2.37kx, -2.5kx]
        rotate: 25
      curve:
        home: row5
        row: 12
        center: col2
        cap: 12
        # the center column's home point 14.5 mm over the floor: the lowest board's socket (col3) 3.6 mm over it
        z: 14.5
        tent: 24
        tilt: 6
      # the thumb keys on the matrix's columns, as ErgoCai's (row5 their row): 13 lines a half, 6 rows and 7 columns
      columns:
        col0:
          key.column_net: col5
          rows:
            row5:
              shift: [0kx, 1kx]
        col1:
          key.column_net: col6
          rows:
            row5:
              shift: [-1kx, -0kx]
        col2:
          key.column_net: col4
          rows:
            row5:
              width: 2kx
              rotate: 90
              shift: [-1kx, 0.5kx]
              tags: [long]
        col3:
          key.column_net: col3
          rows:
            row5:
              width: 2kx
              rotate: 90
              shift: [-0.9kx, 0.5kx]
              tags: [long]
      rows:
        row5:
  mirror:
    ref: thumbs_col0_row5
    distance: -6kx

outlines:
  # the boards: a square under every key of a half (a mirrored pcb takes the other half's), as big as the rim it sits
  # against (the switch's 14 mm and boardGrow round it); in the assemblies each is folded with its key
  keys:
    - what: rectangle
      where: /^(matrix|thumbs)_/
      size: [14 + 2 * boardGrow, 14 + 2 * boardGrow]
    # and two tabs, so that all copper is 0.5 mm in from the edge (KiCad's rule; on the plain square the hotswap
    # socket's pad 1 was 0.16 mm over the left edge and the diode's pads 0.25 mm from the front one): 0.7 mm out on
    # the left round pad 1 (its left end at x -8.66, y 1.32 to 3.73) and 0.3 mm out at the front under the diode
    # (its pads' front at y -8.25, x -4.79 to 4.85), each 0.1 mm into the square. Not a bigger square: at 18.5 mm the
    # back rows' boards (col2, col4, col5 row0) run 0.05 mm into the back wall. In the switch's own frame (resist: the
    # left half's boards are the same boards, their footprints not mirrored)
    - what: rectangle
      where: /^(matrix|thumbs)_/
      adjust: {shift: [-8.8, 2.55], resist: true}
      size: [0.8, 3.5]
    - what: rectangle
      where: /^(matrix|thumbs)_/
      adjust: {shift: [0.05, -8.6], resist: true}
      size: [10.7, 0.4]
  # the right half's carrier, as laid out (see units ctrl*): ctrlF in front of the card's socket, ctrlB behind it
  # (resist: the left half's the same way round), ctrlEnd more at its -x end (the battery board's lead's PH), and a
  # tab in front of the socket for the e-ink's and the pogo seat's FFC sockets; the card's back edge 2.5 mm past the
  # board's, its USB's tongue 5 mm
  controller:
    - what: rectangle
      where: &carrier {ref: matrix_col0_row0, shift: [ctrlX, ctrlY]}
      adjust: {shift: [-ctrlEnd / 2, (ctrlB - ctrlF) / 2], resist: true}
      size: [ctrlW + ctrlEnd, ctrlF + ctrlB]
    - what: rectangle
      where: *carrier
      adjust: {shift: [0, -ctrlF - ctrlTab / 2 + 0.5], resist: true}
      size: [ctrlTabW, ctrlTab + 1]
  # the left half's carrier (pcbs: curved_left): ctrlEnd more at its +x end, no tab (no e-ink, no joystick on the
  # left); here on the right half's points, on the left half's in curved_left
  controller_left:
    - what: rectangle
      where: *carrier
      adjust: {shift: [ctrlEnd / 2, (ctrlB - ctrlF) / 2], resist: true}
      size: [ctrlW + ctrlEnd, ctrlF + ctrlB]
  # the battery board (see units pwr*)
  power_board:
    - what: rectangle
      where: &pwr {ref: matrix_col0_row0, shift: [pwrX, pwrY]}
      size: [pwrW, pwrD]
  # the pouch cell (603450: 34 x 50 x 6 mm) where it is in the case (not moved: its own case, see cases), under
  # col0-col1 (x -15-19, y 5-55): 16 mm free over it (no place has the 22 mm an 18650's holder takes); its JST-PH lead
  # to the battery board's socket about 3 cm (27.5 mm straight from the middle of its back edge, 31.8 from its nearer
  # back corner; the same in both halves, the socket in the middle of the board)
  pouch:
    - what: rectangle
      where: {ref: matrix_col0_row0, shift: [2, 30 - 73.5]}
      size: [34, 50]

pcbs:
  curved_right:
    outlines:
      main:
        outline: keys
      controller:
        outline: controller
      power_board:
        outline: power_board
    footprints:
      keys1:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1u.kicad_mod"
        where: [[-wide, -long]]
      keys2:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1.5u.kicad_mod"
        where: wide
      keys3:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_2u.kicad_mod"
        where: long
      # on the board's back, below the switch: inside a 17 mm board
      diodes:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Diode-Dual.kicad_mod"
        where: true
        adjust:
          shift: [0, -7.3]
          rotate: 180
        side: back
      stab:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/STAB_MX_2u.kicad_mod"
        where: long
      # the carrier (shifts from the card's socket, +y: towards the back wall) is assembled by machine on one side
      # only, its front (up): the card's socket, the steel standoff, the JST PH and FFC sockets; its back has nothing but
      # the through holes' pins (the PH's 1.84 mm under it). The card covers its back part (from y -1.75, its shoulders
      # from y 3.45; the socket from y -6.3), so the sockets are in front of the card's shoulders, on each side of the
      # socket, side entry, their mouths at the front edge (y -7.22): the rows' PH (6 pins) on the side of the PH for
      # the battery board's lead, the columns' (7 pins) on the other; the lead's PH (4 pins: GND, VSYS, OUT, VBAT, the
      # battery board's order backwards: both sockets face up and, seen from outside, each one's pin 1 is on the left of
      # its mouth, so a cable laid flat, its wires side by side, joins pin k to pin 5 - k) at the carrier's end nearer
      # the battery board (the right half's -x end, the left half's +x end: the carrier is moved, not mirrored, and 3 mm
      # longer at that end), its mouth to that end; at the other end 6 holes in a column for SWD
      # and RESET (3V3, SWDIO, SWDCK, RESET, GND, GND from the back). The right half's carrier adds a tab in front of
      # the socket (x -10.8..10.8, to y -13.47) with two FFC sockets (JUSHUO AFD01, 0.5 mm, their cables in from the
      # front): the e-ink's 10 pins (+x, the flat ErgoCai's pinout: GND, 3V3, DIN, CLK, CS, DC, RST, BUSY, GPIO_DIN, GND)
      # and the joystick's or the trackball's pogo seat's 6 (-x, the pogo pins' order: VCC (a GPIO), ADC2, ADC1, CS, B1,
      # GND). The pins' GPIOs (see the card's fingers, pin 1 on +x): the columns IO3-IO9 and the rows IO34-IO39 on the
      # right half (IO34-IO40 and IO3-IO8 on the left), the e-ink IO13-IO19, the pogo seat IO20-IO22 and IO26-IO27 (P0.28
      # and P0.30: AIN4, AIN6)
      ph_rows:
        what: &ph6
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PH_S6B-PH-K_1x06_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [-23.9, -0.86], resist: true}]
        fold: &ctrl_fold [ctrlDx, ctrlDy, ctrlLift]
        asym: source
      ph_cols:
        what: &ph7
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PH_S7B-PH-K_1x07_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [13.9, -0.86], resist: true}]
        fold: *ctrl_fold
        asym: source
      ph_power:
        what: &ph4
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PH_S4B-PH-K_1x04_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [-28.52, 1], rotate: -90, resist: true}]
        fold: *ctrl_fold
        asym: source
      swd:
        what: &swd6
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Connector_THT_1x6_2.54.kicad_mod"
        where: [*carrier, {shift: [30.2, 1.5], resist: true}]
        fold: *ctrl_fold
        asym: source
      ffc_epaper:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/FPC-SMD_10P-P0.50_JS_AFD01-S10FCA-00.kicad_mod"
        where: [*carrier, {shift: [5, -8.9], rotate: 180, resist: true}]
        fold: *ctrl_fold
        asym: source
      ffc_stick:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/FPC-SMD_6P-P0.50_JS_AFD01-S06FCA-00.kicad_mod"
        where: [*carrier, {shift: [-6, -8.9], rotate: 180, resist: true}]
        fold: *ctrl_fold
        asym: source
      # the left half's (asym: clone): the rows' PH on +x, the columns' on -x, the lead's at the +x end, SWD at -x
      ph_rows_left:
        what: *ph6
        where: [*carrier, {shift: [13.9, -0.86], resist: true}]
        fold: *ctrl_fold
        asym: clone
      ph_cols_left:
        what: *ph7
        where: [*carrier, {shift: [-25.9, -0.86], resist: true}]
        fold: *ctrl_fold
        asym: clone
      ph_power_left:
        what: *ph4
        where: [*carrier, {shift: [28.52, -5], rotate: 90, resist: true}]
        fold: *ctrl_fold
        asym: clone
      swd_left:
        what: *swd6
        where: [*carrier, {shift: [-30.2, 1.5], resist: true}]
        fold: *ctrl_fold
        asym: clone
      # two M2 holes on standoffs under the card, between the socket and the card's ends (the card's back has no
      # parts; a pan head 1.6 high under its 2.5 mm): take the card out before unscrewing the carrier
      mounts1:
        what: &m2_hole
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/MountingHole_2.2mm_M2_DIN965.kicad_mod"
        where: [*carrier, {shift: [-9, 7.5], resist: true}]
        fold: *ctrl_fold
      mounts2:
        what: *m2_hole
        where: [*carrier, {shift: [9, 7.5], resist: true}]
        fold: *ctrl_fold
      # the card's socket (TE's 2199230-4, MicroMod's: 4.2 mm high) and ErgoCai's card in it, turned to lie along +y
      # (the socket's opening to the back wall), pin 1 on +x: the card 50 x 15.2 (y -1.75 to 13.45, x -25 to 25; its
      # fingers' tab 22 wide to y 3.45, and in the middle of its back edge a tongue 10.7 wide to y 15.95, the USB-C on
      # it, the mouth at y 17.18), 2.5 mm over the board, nothing on the board under it but the socket, the standoff,
      # the nylon spacer and the M2 screws' heads; no copper under its chip antenna, at its -x end (x -26..-18.5, y
      # 6.95 on: its footprint keeps it out); its USB-C's plug room on Dwgs.User (the back wall's slot, see cases)
      m2:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/M.2_E_TE_2199230-4.kicad_mod"
        where: [*carrier, {rotate: 90, resist: true}]
        fold: *ctrl_fold
      card:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/M.2_ErgoCai_nRF52840_LongEdge.kicad_mod"
        where: [*carrier, {rotate: 90, resist: true}]
        fold: *ctrl_fold
      # the notch in each of the card's short ends (3.3 mm behind the shoulder, 1.7 mm in front of the end's middle):
      # at the antenna's end (-x) on the nylon spacer (2.5 mm), the M2.5 x 8 nylon screw down into its nylon nut under
      # the carrier, the nut in the pocket of its post on the floor (see cases: right_floor); at the other end on
      # Wurth's 9774025151R (steel, reflowed with the rest: the nut on the board below), an M2.5 x 3 steel screw
      card_nylon:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Spacer_M2.5_Nylon_2.5mm.kicad_mod"
        where: [*carrier, {shift: [-25, 6.75], resist: true}]
        fold: *ctrl_fold
      card_standoff2:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Standoff_M2.5_Wurth_9774025151R.kicad_mod"
        where: [*carrier, {shift: [25, 6.75], resist: true}]
        fold: *ctrl_fold
      # the battery board: the 4-pin PH for its lead to the carrier (VBAT, OUT, VSYS, GND; the carrier's the other way)
      # twice, at the two ends of the front edge, side on, each one's mouth at its side edge. The board is
      # the same in both halves, moved, not mirrored: the right half fits the +x one (ph_battery_r), its mouth towards
      # the right carrier's -x end, the left half the -x one (ph_battery_l), towards the left carrier's +x end, by hand
      # like the board's other parts (all through-hole). The two are in parallel on the board, the other's holes left
      # empty; both fitted do no harm. Both are drawn on both halves (the board as it is made, the checks with both
      # fitted). Two M2 holes on standoffs behind them, on each side of the switch (their standoffs 6 mm round clear of
      # its legs and of the PH sockets' pins)
      ph_battery_r:
        what: *ph4
        where: [*pwr, {shift: [pwrW / 2 - 6.36, -pwrD / 2 + 2.06], rotate: 90, resist: true}]
        fold: &pwr_fold [pwrDx, pwrDy, ctrlLift]
      ph_battery_l:
        what: *ph4
        where: [*pwr, {shift: [-pwrW / 2 + 6.36, -pwrD / 2 + 8.06], rotate: -90, resist: true}]
        fold: *pwr_fold
      mounts4:
        what: *m2_hole
        where: [*pwr, {shift: [-8.7, pwrD / 2 - 3], resist: true}]
        fold: *pwr_fold
      mounts5:
        what: *m2_hole
        where: [*pwr, {shift: [8.7, pwrD / 2 - 3], resist: true}]
        fold: *pwr_fold
    # the battery board's parts, ErgoCai's modules (see units pwr*): the switch in the middle of the back edge (between
    # the charger's OUT and VSYS; the charger is on the card), the cell's JST-PH in the middle of the front edge, its
    # mouth at the front edge
    modules:
      jst-ph:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/JST_PH_P2.00mm/JST_PH_P2.00mm.kicad_pcb"
        where: [*pwr, {shift: [0, -pwrD / 2 + 6.36], resist: true}]
        fold: *pwr_fold
      # 2.5 mm in from the board's back edge
      power_switch:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/power_switch_right/power_switch_right.kicad_pcb"
        where: [*pwr, {shift: [0, pwrD / 2 - 2.5], resist: true}]
        fold: *pwr_fold
  # the left half: the right half's parts on the mirrored points, its own carrier (asym: clone above) on its own
  # outline (the extra 3 mm at its +x end, no tab)
  curved_left:
    mirror:
      from: curved_right
    outlines:
      main:
        outline: keys
      controller:
        outline: controller_left
      power_board:
        outline: power_board

cases:
  right_shell:
    - what: shell
      name: /^(matrix|thumbs)_/
      plate: plateT
      web: 10
      wall: 2.5
      out: 4
      drop: 10
    # every board's rim under the plate: the board's square, less 1 mm in from its edge (this half's pcb: a mirrored
    # case takes the mirrored pcb's)
    - what: pcb
      name: /^curved_right\\.footprints\\.keys/
      layers: [F.CrtYd]
      expand: boardGrow
      fold: true
      extrude: -boardTop - plateT + 0.01
      shift: [0, 0, boardTop]
    - what: pcb
      name: /^curved_right\\.footprints\\.keys/
      layers: [F.CrtYd]
      expand: boardGrow - 1
      fold: true
      extrude: -boardTop - plateT + 0.1
      shift: [0, 0, boardTop - 0.1]
      operation: subtract
    # the switches' holes: the 14 mm square through the plate, and from below, up to 1.5 mm under the plate's top,
    # the notches their latches catch in (the footprints' Eco2.User)
    - what: pcb
      name: /^curved_right\\.footprints\\.keys/
      layers: [F.CrtYd]
      fold: true
      extrude: 10
      shift: [0, 0, -5]
      operation: subtract
    - what: pcb
      name: /^curved_right\\.footprints\\.keys/
      layers: [Eco2.User]
      cut: outline
      fold: true
      extrude: 10
      shift: [0, 0, -11.5]
      operation: subtract
    # the stabilizers' openings, through
    - what: pcb
      name: /^curved_right\\.footprints\\.stab/
      layers: [Eco2.User]
      cut: outline
      fold: true
      extrude: 10
      shift: [0, 0, -5]
      operation: subtract
    # and under a 2u key, from below up to 1.5 mm under the top, the whole key's room (the stabilizer footprint's
    # Dwgs.User): the plate there 1.5 mm thick, as the stabilizers' clips and the switch's latches take, and room for
    # the housings and the wire (which runs where the rim would be: a 2u key's board has none)
    - what: pcb
      name: /^curved_right\\.footprints\\.stab/
      layers: [Dwgs.User]
      fold: true
      extrude: 10
      shift: [0, 0, -11.5]
      operation: subtract
    # the card's USB and the power switch through the back wall: the room the plug and the lever need (their
    # footprints' Dwgs.User: the card's has its USB's plug only) and 1 mm round it, each a slot from the floor up to
    # 5.4 mm over the board it is on (the card's USB on the card, cardTop over the carrier's top), open at the
    # bottom, so that the floor comes off with the carrier, the card and the power board on it; the USB's in col3's
    # wall
    - what: pcb
      name: /^curved_right\\.footprints\\.card$/
      layers: [Dwgs.User]
      expand: 1
      fold: true
      extrude: ctrlTop + cardTop + 5.4 + 0.1
      shift: [0, 0, -ctrlLift - 0.1]
      operation: subtract
    - what: pcb
      name: /^curved_right\\.modules\\.power_switch\\.BAT_SW1/
      layers: [Dwgs.User]
      expand: 1
      fold: true
      extrude: ctrlTop + 5.4 + 0.1
      shift: [0, 0, -ctrlLift - 0.1]
      operation: subtract
  left_shell:
    mirror:
      from: right_shell
  right_floor:
    - what: floor
      name: right_shell
      thickness: 3
    # the standoffs of the carrier and of the power board, 6 mm round, up to its bottom, each with a 1.6 mm hole for an
    # M2 self-tapping screw down through the board's M2 hole
    - what: pcb
      name: /^curved_right\\.footprints\\.mounts/
      layers: [F.CrtYd]
      expand: 0.85
      fold: true
      extrude: ctrlTop - 1.6 + 0.1
      shift: [0, 0, -ctrlLift - 0.1]
    - what: pcb
      name: /^curved_right\\.footprints\\.mounts/
      layers: [F.CrtYd]
      expand: -1.35
      fold: true
      extrude: ctrlTop - 1.6 + 0.1
      shift: [0, 0, -ctrlLift + 0.5]
      operation: subtract
    # the nylon fixing's post under the card's antenna end, 8 mm round (its footprint's B.CrtYd), up to the carrier's
    # bottom; in its top the M2.5 nylon nut's hex pocket (Eco1.User, 5.3 across flats, 2.3 deep: put the nut in before
    # the carrier goes on), and a 3.2 mm hole on down through the post and the floor (Eco2.User) for the screw's end
    - what: pcb
      name: /^curved_right\\.footprints\\.card_nylon$/
      layers: [B.CrtYd]
      fold: true
      extrude: ctrlTop - 1.6 + 0.1
      shift: [0, 0, -ctrlLift - 0.1]
    - what: pcb
      name: /^curved_right\\.footprints\\.card_nylon$/
      layers: [Eco1.User]
      cut: outline
      fold: true
      extrude: 2.3 + 0.1
      shift: [0, 0, -ctrlLift + ctrlTop - 1.6 - 2.3]
      operation: subtract
    - what: pcb
      name: /^curved_right\\.footprints\\.card_nylon$/
      layers: [Eco2.User]
      fold: true
      extrude: ctrlTop - 1.6 + 3 + 0.2
      shift: [0, 0, -ctrlLift - 3 - 0.1]
      operation: subtract
  left_floor:
    mirror:
      from: right_floor
  # the pouch cell, on 1 mm of foam tape on the floor (the assemblies' z), in the case as it is
  right_pouch:
    - what: outline
      name: pouch
      extrude: 6
  left_pouch:
    mirror:
      from: right_pouch

assemblies:
  curved_right:
    stack:
      - name: right_floor
        z: 0
      - name: right_shell
        z: 0
      - name: right_pouch
        z: 1
    pcb:
      name: curved_right
      fold: boardTop
  curved_left:
    stack:
      - name: left_floor
        z: 0
      - name: left_shell
        z: 0
      - name: left_pouch
        z: 1
    pcb:
      name: curved_left
      fold: boardTop
`
};

export default ErgoCaiCurvedM2;
