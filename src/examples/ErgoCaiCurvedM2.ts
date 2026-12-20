import {ConfigExample} from "./index";

// ErgoCai Curved with its controller as an M.2 card: ErgoCai's own card, long and slim, M.2's key E gold fingers in the
// middle of one long edge and the USB-C in the middle of the other, the nRF52840 and the charger on it, in a socket on
// a carrier board along the back wall, the socket's opening facing the USB; the card comes out with two screws (a nylon
// one at its antenna's end), the carrier stays; each half's carrier links to the matrix by JST GH sockets, to the
// battery board (the same in both halves) by a JST PH and to the e-ink (both halves) by an FFC socket, the right half's
// also to the joystick or the trackball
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
# where MicroMod has them) in TE's 2199230-4 socket (4.2 mm high), 5.5 mm off the middle of the other a USB 2.0 USB-C
# (16 pins, mid-mount: its shell sunk 0.8 mm into a slot in the card, most of it inside the card's 15.2 mm) on a short
# tongue as wide as the receptacle's legs, and a
# half-round notch in each short end, each held by an M2.5 screw: the card 2.5 mm over the carrier, its top 3.3. On its
# top: the nRF52840 (aQFN73; its 3.3 V from its own REG0 out of VSYS, no LDO) beside the fingers, its two crystals and
# its chip antenna at one end (no copper under it, on the carrier neither), the battery charger (BQ24072) at the other.
# At the antenna's end the notch is on an all-plastic fixing (no metal there, so that the card need not be longer to
# keep its screw away from the antenna): a nylon spacer, an M2.5 nylon screw, a nylon nut under the carrier in a hex
# pocket of a post on the floor; at the other end on a steel standoff soldered on the carrier (the nut on the board
# below), an M2.5 steel screw.
# Each half has its own carrier (the two differ; they link to the rest by JST GH, JST PH or flat flex cable),
# 66.76 x 18.17 mm, 2 layers, assembled on one side: in the inner back corner under col0-col2, the socket in the middle
# of its front part, its opening to the wall, the card along the wall over the carrier's back part, the USB's mouth in
# col1's wall (the battery board's switch in col4's, outside); in front of the card's shoulders, on each side of the
# socket, a side-entry JST GH socket (1.25 mm, its plug latched) for the rows (6 pins) and one for the columns (7 pins),
# their mouths facing the front edge; at the end nearer the battery board (ctrlEnd longer there) a PH
# socket (4 pins: the cell, the charger's OUT, VSYS, GND) for its lead, its mouth to that end; at the other end 6 holes
# for SWD and RESET. Each carrier adds, on a tab in front of the socket, the e-ink's 10-pin FFC socket (the flat
# ErgoCai's pinout), the right half's also a 6-pin one for the joystick's or the trackball's pogo seat. Nothing on a
# carrier's back but the through holes' pins.
# The e-ink (both halves) and the joystick or the trackball (the right half) are each on a level plate of their own
# (points: epaper, stick), part of the shell as the keys' plates are: the e-ink on four M2 standoffs over its plate,
# the way round the flat ErgoCai has it (its LED and its FFC's end to the front, towards the user), its FFC down by a
# slot in the plate in front of it and back under the plate to the carrier's socket (about 131 mm on both halves: a 150 mm FFC); the
# joystick in its retainer snapped into its plate's opening, as into the flat ErgoCai's top layer, or in its place the
# trackball's pogo module, its ball cup in the same opening (assemblies: curved_right_trackball), on the same pogo seat
# (a fourth island of the right half's pcb) 13 mm under the plate's top on two posts down from the plate, its FFC to
# the carrier about 90 mm (a 100 mm FFC).
# The carriers are another island of the same pcb, laid out below the keys and moved flat into the case (fold: [x, y,
# z] on its parts): on standoffs on the floor, the card's USB through the back wall. The same card in both halves, the
# USB at the mirrored place: the carrier moved, not mirrored (resist), so the right half's card has its antenna under
# col0, the left half's under col2.
# The battery board (the switch, the cell's JST-PH and a 4-pin PH for its lead) is a third island, the same board in
# both halves: 24 x 16 mm and a tongue for the switch, on the floor by the back wall behind col4-col5, beside the
# carrier's outer end, the switch's lever through col4's wall, the cell's PH in the middle of the front edge, its mouth
# to the front, and a place for the lead's PH at each side, its mouth out: a half fits the one towards its carrier, the
# right half the -x one, the left half the +x one (the board is moved, not mirrored); the two are in parallel, so
# fitting both does no harm. Its lead, PH to PH, to the carrier's
# nearer end. The matrix is wired by hand, one wire for each row and column (6 + 7 on a half): pressed into an IDC
# contact on each key board it passes, and from a pad on its board nearest the carrier's socket a lead into a pin of
# the carrier's rows' or columns' GH (crimped GH contacts in a GHR housing).
# The card comes out with its two screws (the nylon screw's nut stays in its pocket). The floor comes off with the
# carrier, the card and the battery board on it, on their leads; take the card out and unscrew the carrier from its
# two standoffs (both under the card) to take the floor away.
units:
  kx: u
  ky: u
  # MX: a plate's top 5 mm over its board's top; single-key boards 1.6 mm thick, 17 mm square (the switch's 14 mm
  # courtyard and 1.5 mm round it) with a tab where copper is near the edge (see outlines: keys), each hanging on
  # its switch (the hotswap socket on the board's back holds the switch's pins; a Plum Twist type board twists onto
  # its pegs), its top against a rim under the plate
  plateT: 3
  boardTop: -5
  boardGrow: 1.5
  # the carrier, ctrlW x ctrlF + ctrlB: laid out round ctrlX, ctrlY from matrix_col0_row0 (below the keys' boards,
  # clear of the thumbs and of the left half's islands), not turned, and moved by ctrlDx, ctrlDy to the inner back
  # corner: the card's socket (where the carrier's parts are laid out from, the card to +y from it) at x 21.1, y 76.55
  # of the case, the board ctrlF in front of it and ctrlB behind it (x -10.78-55.98, y 69.33-87.5), its back -x corner
  # 0.82 mm off the inner wall. The card (x -3.9-46.1) along col0-col2's walls, its back edge at y 90, its USB at x
  # 26.6 on a tongue to y 92.36, its mouth at y 93.05, 1.1 mm in front of col1's wall (inside at y 94.15): the USB's
  # slot 13.5 mm wide through that wall and col2's (which overlaps it from x 24), so the plug goes 3.2 mm into the
  # slot (the flat ErgoCai M.2's goes as far into its funnel). Further in, the card's USB cannot go: the card's middle
  # is 25 mm from its ends, and the carrier's -x end, 6.9 mm past the card's for the SWD holes, is at the inner wall. The left half's carrier: its socket at the mirrored place, the board the
  # same way round (x -238.1 to -171.34). Its top ctrlTop over the floor: 3 mm standoffs (its back has no parts, only
  # the lead's PH's and the SWD holes' pins under it). ctrlEnd more at the end nearer the battery board (the right
  # half's +x end; the left half's -x end) for the lead's PH, and on the right half's a tab ctrlTabW wide, ctrlTab in
  # front of the board, for the two FFC sockets
  ctrlW: 63.76
  ctrlF: 7.22
  ctrlB: 10.95
  ctrlEnd: 3
  ctrlTab: 6.25
  ctrlTabW: 21.6
  ctrlX: -40
  ctrlY: -163.5
  ctrlDx: 61.1
  ctrlDy: 166.55
  ctrlTop: 4.6
  ctrlLift: ctrlTop - boardTop
  # the card's top over the carrier's
  cardTop: 3.3
  # the battery board, pwrW x pwrD mm (the cell's PH and the lead's two abreast at the front edge take 24; the charger
  # is on the card) and in the middle of its back edge a tongue pwrTabW x pwrTab for the switch: laid out round pwrX,
  # pwrY from matrix_col0_row0 (below the carrier's island), not turned, and moved by pwrDx, pwrDy to behind col4-col5,
  # 11.12 mm past the carrier's +x end (the lead's plugs between them): its middle at x 79.1, y 85.5 of the case (x
  # 67.1-91.1, y 77.5-93.5), its back edge 0.63 mm in front of col5's wall (inside at y 94.15 from x 88), the tongue to
  # y 94.6, 2.05 mm in front of col4's (inside at y 96.65), so that the switch on it is in the middle of col4's wall,
  # its lever through the wall's slot, the room it needs 0.8 mm past the wall's face (col4's wall is 2.5 mm behind
  # col5's: the tongue takes the switch that much further back); square to the wall, its top at ctrlTop as the
  # carrier's
  pwrX: -75
  pwrY: -194.5
  pwrDx: 154.1
  pwrDy: 206.5
  pwrW: 24
  pwrD: 16
  pwrTab: 1.1
  pwrTabW: 12
  # the e-ink (ErgoCai.modules e-paper/2.13inch: 30 x 68.8, its FFC socket on its back at the end its LED is at) on a
  # level plate of its own inside col0 (points: epaper), epW x epD and epZ over the floor at its top, the module on four
  # epPost M2 standoffs on it, the way round the flat ErgoCai has it (not turned): its LED and its FFC's end to the
  # front, towards the user; the module 1.8 mm to the back of the plate's middle: 2 mm of plate round it, and in front
  # of it the FFC's slot
  epW: 34
  epD: 76.4
  epZ: 32
  epPost: 5
  # the joystick (ErgoCai.modules joystick/Alpsalpine-pogo in its retainer, the flat ErgoCai's): on a level plate of
  # its own on the right half beside the thumbs (points: stick), stickW x stickD and stickZ over the floor at its top,
  # plateT thick as the flat ErgoCai's top layer, whose opening the retainer snaps into; the pogo seat (a small board:
  # the pogo mount's pads, the FFC socket) 13 mm under the plate's top as the flat ErgoCai's keyboard board is under its
  # top layer's, on two posts down from the plate
  stickW: 38.2
  stickD: 45
  stickZ: 19.5
  stickLift: stickZ - 13 - boardTop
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
      # the thumb keys on their own columns' nets, col0-col3, the matrix's columns nearest to them (row5 their row):
      # 13 lines a half, 6 rows and 7 columns
      columns:
        col0:
          rows:
            row5:
              shift: [0kx, 1kx]
        col1:
          rows:
            row5:
              shift: [-1kx, -0kx]
        col2:
          rows:
            row5:
              width: 2kx
              rotate: 90
              shift: [-1kx, 0.5kx]
              tags: [long]
        col3:
          rows:
            row5:
              width: 2kx
              rotate: 90
              shift: [-0.9kx, 0.5kx]
              tags: [long]
      rows:
        row5:
    # the e-ink's plate, level (a zone of one key that only goes up epZ): where the flat ErgoCai has its e-ink, inside
    # col0, 8 mm off col0's plates (nearer, the web from col0's raised inner edges down to this plate hangs under
    # col0's plates into their boards' room), its back edge at y 62, its back wall clear of the carrier's inner end,
    # its front corner by the thumbs' col2 (in plan 0.05 mm off its plate, 3 mm over it there); the left half's at the
    # mirrored place
    epaper:
      anchor:
        ref: matrix_col0_row0
        shift: [-34, -49.7]
      curve:
        z: epZ
      key:
        name: epaper
        width: epW
        height: epD
        tags: [module]
    # the joystick's plate, level, the right half's only: where the flat ErgoCai has its joystick, beside the thumbs'
    # col3, in front of col2-col4, turned with the thumbs (its long side along the thumbs' col3); in plan 6.15 mm off
    # the thumbs' col3's plate, 7.5 off col2's row3, 8.4 off col4's row4, 8.6 off col3's row3. A narrow window (a scan of
    # stickZ and the shift): stickZ 19-20 and the shift's y -34 to -34.5 keep the web out of the keys' room; 1.5 mm
    # higher or 0.75 mm towards the thumbs it leans over the thumbs' col3's keycap, 0.75 mm towards col4 it reaches
    # col4's row4's board, 4 mm towards col2 its row3's
    stick:
      anchor:
        ref: thumbs_col3_row5
        shift: [-16, -34.25]
        rotate: -90
      curve:
        z: stickZ
      key:
        name: stick
        width: stickW
        height: stickD
        tags: [module]
        asym: source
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
    # and a tab, so that all copper is 0.5 mm in from the edge (KiCad's rule; on the plain square the hotswap socket's
    # pad 1 was 0.16 mm over the left edge): 0.7 mm out on the left round pad 1 (its left end at x -8.66, y 1.32 to
    # 3.73), 0.1 mm into the square. Not a bigger square: at 18.5 mm the back rows' boards (col2, col4, col5 row0) run
    # 0.05 mm into the back wall. In the switch's own frame (resist: the left half's boards are the same boards, their
    # footprints not mirrored)
    - what: rectangle
      where: /^(matrix|thumbs)_/
      adjust: {shift: [-8.8, 2.55], resist: true}
      size: [0.8, 3.5]
  # the right half's carrier, as laid out (see units ctrl*): ctrlF in front of the card's socket, ctrlB behind it
  # (resist: the left half's the same way round), ctrlEnd more at its +x end (the battery board's lead's PH), and a
  # tab in front of the socket for the e-ink's and the pogo seat's FFC sockets; the card's back edge 2.5 mm past the
  # board's, its USB's tongue 8.06 mm
  controller:
    - what: rectangle
      where: &carrier {ref: matrix_col0_row0, shift: [ctrlX, ctrlY]}
      adjust: {shift: [ctrlEnd / 2, (ctrlB - ctrlF) / 2], resist: true}
      size: [ctrlW + ctrlEnd, ctrlF + ctrlB]
    - what: rectangle
      where: *carrier
      adjust: {shift: [0, -ctrlF - ctrlTab / 2 + 0.5], resist: true}
      size: [ctrlTabW, ctrlTab + 1]
  # the left half's carrier (pcbs: curved_left): ctrlEnd more at its -x end, and a tab for the e-ink's FFC socket only
  # (no joystick on the left), from x -0.8 to 10.8: on the side towards the left half's e-ink, as the right half's
  # e-ink socket is on the side towards its own; here on the right half's points, on the left half's in curved_left
  controller_left:
    - what: rectangle
      where: *carrier
      adjust: {shift: [-ctrlEnd / 2, (ctrlB - ctrlF) / 2], resist: true}
      size: [ctrlW + ctrlEnd, ctrlF + ctrlB]
    - what: rectangle
      where: *carrier
      adjust: {shift: [5, -ctrlF - ctrlTab / 2 + 0.5], resist: true}
      size: [11.6, ctrlTab + 1]
  # the e-ink's four M2 holes through its plate (the module's at +-11.65, +-32 from its middle, the module 1.8 mm to
  # the back of the plate's middle) and the slot its FFC goes down by, just past the module's front end (where the flat
  # ErgoCai's board has it: 35.4 to 38 from the module's middle, 10.6 wide, and 0.5 round it)
  epaper_holes:
    - what: circle
      where: {ref: epaper, shift: [11.65, 33.8]}
      radius: 1.1
    - what: circle
      where: {ref: epaper, shift: [-11.65, 33.8]}
      radius: 1.1
    - what: circle
      where: {ref: epaper, shift: [11.65, -30.2]}
      radius: 1.1
    - what: circle
      where: {ref: epaper, shift: [-11.65, -30.2]}
      radius: 1.1
  epaper_slot:
    - what: rectangle
      where: {ref: epaper, shift: [0, -34.9]}
      size: [11.6, 3.6]
  # the joystick's pogo seat, a fourth island of the right half's pcb, laid out where it goes (under the joystick's
  # plate, so only lifted: pcbs stick_*): the pogo mount (its courtyard 29.2 x 26.2), the FFC socket and the two posts'
  # holes beside it
  stick_board:
    - what: rectangle
      where: {ref: stick}
      size: [32, 46]
  # the joystick's plate (cases: right_shell): the opening the retainer snaps into, the pogo mount's courtyard (29.2 x
  # 26.2) and 1.5 round it as the flat ErgoCai's top layer's (retainer.js takes it so), and the pogo seat's two posts
  # (6 mm round, as the floor's standoffs) and their screws' holes (1.6 mm, for M2 self-tapping screws) at its holes
  stick_opening:
    - what: rectangle
      where: {ref: stick}
      size: [29.2 + 3, 26.2 + 3]
      corner: 1.5
  stick_posts:
    - what: circle
      where: {ref: stick, shift: &stick_post1 [-8, 19.5]}
      radius: 3
    - what: circle
      where: {ref: stick, shift: &stick_post2 [8, -19.5]}
      radius: 3
  stick_screws:
    - what: circle
      where: {ref: stick, shift: *stick_post1}
      radius: 0.8
    - what: circle
      where: {ref: stick, shift: *stick_post2}
      radius: 0.8
  # the battery board and its tongue for the switch (see units pwr*)
  power_board:
    - what: rectangle
      where: &pwr {ref: matrix_col0_row0, shift: [pwrX, pwrY]}
      size: [pwrW, pwrD]
    - what: rectangle
      where: *pwr
      adjust: {shift: [0, pwrD / 2 + pwrTab / 2 - 0.5], resist: true}
      size: [pwrTabW, pwrTab + 1]
  # the pouch cell (603450: 34 x 50 x 6 mm) where it is in the case (not moved: its own case, see cases), under
  # col5-col6 (x 86-120, y 5-55), near the battery board: 4.2 mm free over it, under col5's row2 board (anywhere
  # under col5 about as much; under col4 there is no room for it, and no place has the 22 mm an 18650's holder takes);
  # its JST-PH lead to the battery board's socket about 3 cm (29.9 mm straight from its nearer back corner, 38.1 from
  # the middle of its back edge; the same in both halves, the socket in the middle of the board)
  pouch:
    - what: rectangle
      where: {ref: matrix_col0_row0, shift: [103, 30 - 73.5]}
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
      stick_board:
        outline: stick_board
    footprints:
      keys1:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1u.kicad_mod"
        where: [[-wide, -long, -module]]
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
      # on the board's back, below the switch: inside a 17 mm board; SOD-123 only, its pads 0.6 mm from the front
      # edge (the contacts below take the room a through-hole diode's pads would need)
      diodes:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/D_SOD-123.kicad_mod"
        where: [[-module]]
        adjust:
          shift: [0, -7.3]
          rotate: 180
        side: back
      # on the board's back too, in the switch's frame (resist: the left half's boards are the same boards): the IDC
      # contacts (AVX 9176-400, its 22 AWG part) the row's and the column's wires are pressed into, the row's at the
      # left (seen from the front), its wire along x, the column's at the right, its wire along y; and the pads for a
      # lead to the carrier, soldered on the line's board nearest the carrier's socket: A for the column, along x, and
      # B for the row, along y. Their pads are on no net: KicadGen and the preview give nets to the switch and the
      # diode only
      idc_row:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/IDC_AVX_9176-400.kicad_mod"
        where: [[-module]]
        adjust: {shift: [-6.5, -5.5], resist: true}
        side: back
      idc_col:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/IDC_AVX_9176-400.kicad_mod"
        where: [[-module]]
        adjust: {shift: [6.5, -5.5], rotate: 90, resist: true}
        side: back
      lead_pad_col:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SolderWirePad_1x01_SMD_3x1.7mm.kicad_mod"
        where: [[-module]]
        adjust: {shift: [-6.25, -2.25], resist: true}
        side: back
      lead_pad_row:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SolderWirePad_1x01_SMD_3x1.7mm.kicad_mod"
        where: [[-module]]
        adjust: {shift: [-3.5, -2.75], rotate: 90, resist: true}
        side: back
      stab:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/STAB_MX_2u.kicad_mod"
        where: long
      # the carrier (shifts from the card's socket, +y: towards the back wall) is assembled by machine on one side
      # only, its front (up): the card's socket, the steel standoff, the JST GH, JST PH and FFC sockets; its back has
      # nothing but the through holes' pins (the PH's 1.84 mm under it). The card covers its back part (from y -1.75,
      # its shoulders from y 3.45; the socket from y -6.3), so the sockets are in front of the card's shoulders, on each
      # side of the socket, side entry, their mouths facing the front edge (y -7.22): the rows' GH (6 pins) on the side
      # of the PH for the battery board's lead, the columns' (7 pins) on the other, each GH's mouth 0.8 mm behind the
      # edge (its mounting pads, 0.25 mm in front of its mouth, 0.55 mm from the edge; copper to the board's edge 0.5 mm
      # at least), its pins' middle where the PH that was there had its pins' middle; the lead's PH (4 pins: GND, VSYS,
      # OUT, VBAT, the
      # battery board's order backwards: both sockets face up and, seen from outside, each one's pin 1 is on the left of
      # its mouth, so a cable laid flat, its wires side by side, joins pin k to pin 5 - k) at the carrier's end nearer
      # the battery board (the right half's +x end, the left half's -x end: the carrier is moved, not mirrored, and 3 mm
      # longer at that end), its mouth to that end; at the other end 6 holes in a column for SWD
      # and RESET (3V3, SWDIO, SWDCK, RESET, GND, GND from the back). The right half's carrier adds a tab in front of
      # the socket (x -10.8..10.8, to y -13.47) with two FFC sockets (JUSHUO AFD01, 0.5 mm, their cables in from the
      # front), each on the side towards its module, so that the cables do not cross: the e-ink's 10 pins (-x, the flat
      # ErgoCai's pinout: GND, 3V3, DIN, CLK, CS, DC, RST, BUSY, GPIO_DIN, GND) and the joystick's or the trackball's
      # pogo seat's 6 (+x, the pogo pins' order: VCC (a GPIO), ADC2, ADC1, CS, B1, GND). The pins' GPIOs (see the card's
      # fingers, pin 1 on +x): the rows IO3-IO8 and the columns IO34-IO40 on the right half (the columns IO3-IO9 and the
      # rows IO34-IO39 on the left), the e-ink IO13-IO19, the pogo seat IO20-IO22 and IO26-IO27 (P0.28 and P0.30: AIN4,
      # AIN6)
      gh_rows:
        what: &gh6
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_GH_SM06B-GHS-TB_1x06-1MP_P1.25mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [18.9, -3.97], resist: true}]
        fold: &ctrl_fold [ctrlDx, ctrlDy, ctrlLift]
        asym: source
      gh_cols:
        what: &gh7
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_GH_SM07B-GHS-TB_1x07-1MP_P1.25mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [-19.9, -3.97], resist: true}]
        fold: *ctrl_fold
        asym: source
      ph_power:
        what: &ph4
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PH_S4B-PH-K_1x04_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [28.52, -5], rotate: 90, resist: true}]
        fold: *ctrl_fold
        asym: source
      swd:
        what: &swd6
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Connector_THT_1x6_2.54.kicad_mod"
        where: [*carrier, {shift: [-30.2, 1.5], resist: true}]
        fold: *ctrl_fold
        asym: source
      ffc_epaper:
        what: &ffc10
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/FPC-SMD_10P-P0.50_JS_AFD01-S10FCA-00.kicad_mod"
        where: [*carrier, {shift: [-5, -8.9], rotate: 180, resist: true}]
        fold: *ctrl_fold
        asym: source
      ffc_stick:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/FPC-SMD_6P-P0.50_JS_AFD01-S06FCA-00.kicad_mod"
        where: [*carrier, {shift: [6, -8.9], rotate: 180, resist: true}]
        fold: *ctrl_fold
        asym: source
      # the left half's (asym: clone): the rows' GH on -x, the columns' on +x, the lead's PH at the -x end, SWD at +x
      gh_rows_left:
        what: *gh6
        where: [*carrier, {shift: [-18.9, -3.97], resist: true}]
        fold: *ctrl_fold
        asym: clone
      gh_cols_left:
        what: *gh7
        where: [*carrier, {shift: [19.9, -3.97], resist: true}]
        fold: *ctrl_fold
        asym: clone
      ph_power_left:
        what: *ph4
        where: [*carrier, {shift: [-28.52, 1], rotate: -90, resist: true}]
        fold: *ctrl_fold
        asym: clone
      swd_left:
        what: *swd6
        where: [*carrier, {shift: [30.2, 1.5], resist: true}]
        fold: *ctrl_fold
        asym: clone
      # and on its tab the e-ink's FFC socket, on the side towards the left half's e-ink (+x; the same pins: IO13-IO19
      # are free on the left half too)
      ffc_epaper_left:
        what: *ffc10
        where: [*carrier, {shift: [5, -8.9], rotate: 180, resist: true}]
        fold: *ctrl_fold
        asym: clone
      # the joystick's pogo seat (stick_board, the right half's only), laid out under the joystick's plate and lifted to
      # 13 mm under its top: the pogo mount (modules: stick_mount) in the middle, the 6-pin FFC socket for its cable to
      # the carrier's ffc_stick at the back edge (its cable in from the back, the carrier's way), and two M2 holes on
      # opposite corners for the posts that hang it from the plate (two M2 self-tapping screws up through it), outside
      # the room under the plate's opening that the retainer's hooks need (the courtyard and 2.5 round it, as the flat
      # ErgoCai's middle layer opens it)
      stick_ffc:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/FPC-SMD_6P-P0.50_JS_AFD01-S06FCA-00.kicad_mod"
        where: [{ref: stick}, {shift: [7, 17.5]}]
        fold: &stick_fold [0, 0, stickLift]
        asym: source
      stick_mounts1:
        what: &m2_hole
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/MountingHole_2.2mm_M2_DIN965.kicad_mod"
        where: [{ref: stick}, {shift: *stick_post1}]
        fold: *stick_fold
        asym: source
      stick_mounts2:
        what: *m2_hole
        where: [{ref: stick}, {shift: *stick_post2}]
        fold: *stick_fold
        asym: source
      # two M2 holes on standoffs under the card, between the socket and the card's ends (the card's back has no
      # parts; a pan head 1.6 high under its 2.5 mm): take the card out before unscrewing the carrier
      mounts1:
        what: *m2_hole
        where: [*carrier, {shift: [-9, 7.5], resist: true}]
        fold: *ctrl_fold
      mounts2:
        what: *m2_hole
        where: [*carrier, {shift: [9, 7.5], resist: true}]
        fold: *ctrl_fold
      # the card's socket (TE's 2199230-4, MicroMod's: 4.2 mm high) and ErgoCai's card in it, turned to lie along +y
      # (the socket's opening to the back wall), pin 1 on +x: the card 50 x 15.2 (y -1.75 to 13.45, x -25 to 25; its
      # fingers' tab 22 wide to y 3.45, and at x 5.5 on its back edge a tongue 13 wide to y 15.81, the USB-C sunk in a
      # slot from y 9.8, the mouth at y 16.5), 2.5 mm over the board, nothing on the board under it but the socket, the standoff,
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
      # the same in both halves, moved, not mirrored: the right half fits the -x one (ph_battery_l), its mouth towards
      # the right carrier's +x end, the left half the +x one (ph_battery_r), towards the left carrier's -x end, by hand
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
    # the battery board's parts, ErgoCai's modules (see units pwr*): the switch on the tongue in the middle of the back
    # edge (between the charger's OUT and VSYS; the charger is on the card), the cell's JST-PH in the middle of the
    # front edge, its mouth at the front edge
    modules:
      jst-ph:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/JST_PH_P2.00mm/JST_PH_P2.00mm.kicad_pcb"
        where: [*pwr, {shift: [0, -pwrD / 2 + 6.36], resist: true}]
        fold: *pwr_fold
      # 2.5 mm in from the tongue's back edge
      power_switch:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/power_switch_right/power_switch_right.kicad_pcb"
        where: [*pwr, {shift: [0, pwrD / 2 + pwrTab - 2.5], resist: true}]
        fold: *pwr_fold
      # the pogo seat's pads and the module's locating holes (the flat ErgoCai's joystick mount): the joystick module's
      # six pins on JOYSTICK_P1 at x -11, towards the thumbs, the retainer's spigots in the four holes
      stick_mount:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "joystick/joystick-mount-pogo/joystick-mount-pogo.kicad_pcb"
        where: {ref: stick}
        fold: *stick_fold
        asym: source
  # the left half: the right half's parts on the mirrored points, its own carrier (asym: clone above) on its own
  # outline (the extra 3 mm at its +x end, a tab for the e-ink's socket only), no pogo seat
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
    # the keys' plates and the e-ink's and the joystick's (the left half has no joystick: its shell has no stick)
    - what: shell
      name: /^((matrix|thumbs)_|epaper$|stick$)/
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
    # bottom, so that the floor comes off with the carrier, the card and the power board on it; the USB's in col1's
    # wall (and in col2's, where the two overlap), the switch's in col4's
    - what: pcb
      name: /^curved_right\\.footprints\\.card$/
      layers: [Dwgs.User]
      expand: 1
      fold: true
      extrude: ctrlTop + cardTop + 5.4 + 0.1
      shift: [0, 0, -ctrlLift - 0.1]
      operation: subtract
    # and the same 2 mm further out: from x 24 col2's wall overlaps col1's, the two 4.7 mm deep (the plug's room and
    # 1 mm round it reach 6.25 mm past the USB's mouth, which is 1.1 mm in front of col1's wall)
    - what: pcb
      name: /^curved_right\\.footprints\\.card$/
      layers: [Dwgs.User]
      expand: 1
      fold: true
      extrude: ctrlTop + cardTop + 5.4 + 0.1
      shift: [0, 2, -ctrlLift - 0.1]
      operation: subtract
    - what: pcb
      name: /^curved_right\\.modules\\.power_switch\\.BAT_SW1/
      layers: [Dwgs.User]
      expand: 1
      fold: true
      extrude: ctrlTop + 5.4 + 0.1
      shift: [0, 0, -ctrlLift - 0.1]
      operation: subtract
    # and the switch's 1 mm further out: col3's wall overlaps col4's to x 73
    - what: pcb
      name: /^curved_right\\.modules\\.power_switch\\.BAT_SW1/
      layers: [Dwgs.User]
      expand: 1
      fold: true
      extrude: ctrlTop + 5.4 + 0.1
      shift: [0, 1, -ctrlLift - 0.1]
      operation: subtract
    # the e-ink's plate: its four M2 holes (the screws up from under the plate into the standoffs) and its FFC's slot
    - what: outline
      name: epaper_holes
      fold: epaper
      extrude: plateT + 0.2
      shift: [0, 0, -plateT - 0.1]
      operation: subtract
    - what: outline
      name: epaper_slot
      fold: epaper
      extrude: plateT + 0.2
      shift: [0, 0, -plateT - 0.1]
      operation: subtract
    # the joystick's plate (the right half's only: asym: source): the pogo seat's two posts, from the seat's top (13
    # under the plate's top) up into the plate, each with a hole 6.5 deep for an M2 self-tapping screw up through the
    # seat; the opening the retainer snaps into, through the plate, whose bottom is the ledge its hooks catch under
    - what: outline
      name: stick_posts
      fold: stick
      asym: source
      extrude: 13 - plateT + 0.1
      shift: [0, 0, -13]
    - what: outline
      name: stick_screws
      fold: stick
      asym: source
      extrude: 6.5 + 0.1
      shift: [0, 0, -13 - 0.1]
      operation: subtract
    - what: outline
      name: stick_opening
      fold: stick
      asym: source
      extrude: plateT + 0.2
      shift: [0, 0, -plateT - 0.1]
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
    # the e-ink module (ErgoCai.modules e-paper/2.13inch, exported from KiCad with its models) on its standoffs, its
    # board's bottom epPost over its plate, the way round the flat ErgoCai has it (its LED and its FFC's end to the
    # front); the joystick module (joystick/Alpsalpine-pogo) and its retainer as the flat ErgoCai has them, 13 mm under
    # the plate's top the pogo seat's top as the flat ErgoCai's keyboard board's is: the module's board 3.8 over it, the
    # retainer at the board's top; both turned half a turn on the mount (the pins to its pads at x -11, towards the
    # thumbs)
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        where: {ref: epaper, shift: [0, 1.8]}
        z: epZ + epPost
      - name: joystick
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/Alpsalpine-pogo.glb"
        where: {ref: stick}
        rotate: 180
        z: stickZ - 13 + 3.8
      - name: retainer
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/retainer/retainer.glb"
        where: {ref: stick}
        rotate: 180
        z: stickZ - 13 + 3.8 + 1.6
  # the right half with the trackball in the joystick's place (the flat ErgoCai's ergocai_right_trackball): the same
  # case, pcb and pogo seat, the trackball module (ErgoCai.modules trackball/PMW3610-pogo, its ball cup and 20 mm ball)
  # in the joystick's plate's opening, turned half a turn as the joystick is, its board on the cup's base 3.8 mm over
  # the seat; the firmware tells the two apart by the pogo pins (pogo_detect)
  curved_right_trackball:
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
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        where: {ref: epaper, shift: [0, 1.8]}
        z: epZ + epPost
      - name: trackball
        model: "github:shiqi-614/ErgoCai.modules/trackball/PMW3610-pogo/PMW3610-pogo.glb"
        where: {ref: stick}
        rotate: 180
        z: stickZ - 13 + 3.8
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
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        where: {ref: mirror_epaper, shift: [0, 1.8]}
        z: epZ + epPost
`
};

export default ErgoCaiCurvedM2;
