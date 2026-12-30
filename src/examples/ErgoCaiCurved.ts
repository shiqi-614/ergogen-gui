import {ConfigExample} from "./index";

// ErgoCai Curved with the flat ErgoCai's controller: ErgoCai's own card, long and slim, the nRF52840, the charger
// and the USB-C on it, soldered by its 2x25 1.27 mm header on a carrier board along the back wall, the USB-C to the
// wall; each half's carrier links to the matrix, to the battery board (the same in both halves) and to the e-ink, the
// right half's also to the joystick or the trackball, every link by through-hole JST PA sockets and 22 AWG wire
const ErgoCaiCurved: ConfigExample = {
    label: "ErgoCai Curved",
    author: "jinsongc",
    value: `
# ErgoCai, curved: the ErgoCai layout bent into a Dactyl-type bowl (points.zones.*.curve), its case made of the
# keys' plates, the web between them and walls down to the floor (cases: what: shell), a bottom plate under it
# (what: floor), and a single-key board under every switch, each against a rim under its plate (cases: what: pcb,
# fold: true); the assemblies fold the pcb's boards with their keys (pcb: fold).
# The controller is ErgoCai's own card (ErgoCai.modules mcu/ErgoCai_card_2x25, the flat ErgoCai's): 50 x 15.2 mm,
# 1.0 mm, 4 layers, its parts on top: the nRF52840 (its 3.3 V from its own REG0 out of VSYS, no LDO), its two
# crystals and its chip antenna at one end (no copper under it, on the carrier neither), the battery charger
# (BQ24072), and in the middle of one long edge a USB 2.0 USB-C (TYPE-C-31-M-12), its shell 3 mm past the edge; on
# a 33.5 mm tab in the middle of the other long edge its 2x25 1.27 mm male header (XKB X1321WV-2x25J-C30D23:
# 41 GPIOs, SWD, RESET, the cell in, the charger's OUT out, VSYS in, 3V3 out), soldered into the carrier and into the
# card, the header's 1 mm plastic between them: the card 1-2.0 mm over the carrier, its USB-C's top 5.31. Nothing
# holds it but the header's solder.
# Each half has its own carrier (the two differ; every link to the rest is a JST PA socket), 71.66 x 23 mm and a foot,
# 2 layers, hand-soldered (all its parts through-hole), its parts on one side: in the inner back corner under
# col0-col2, the header in the middle, the card along the wall over the carrier's back part, the USB's mouth in col1's
# wall (the battery board's switch in col4's, outside); in a row along the front edge, in front of the header, a
# side-entry, through-hole JST PA socket (2.0 mm, its plug latched, its mouth to the front) for the columns (7 pins),
# one for the rows (6 pins) and on the right half one for the joystick's or the trackball's pogo seat (6 pins); at the
# end nearer the battery board (ctrlEnd longer there), set back, a PA socket (4 pins: the cell, the charger's OUT,
# VSYS, GND) for its lead, its mouth to the front too; at the other end 6 holes for SWD and RESET; and on a foot in
# front of the inner end, under the e-ink's plate, the e-ink's PA socket (10 pins, the screen connector's order).
# Nothing on a carrier's back but the through holes' pins.
# The e-ink (both halves) and the joystick or the trackball (the right half) are each on a level plate of their own
# (points: epaper, stick), part of the shell as the keys' plates are: the e-ink under its plate, screwed up against
# it, the way round the flat ErgoCai has it (its LED and its connector's end to the front, towards the user), only
# its panel and its LED showing, through the plate's window and its LED's hole, its cable plugged in before the
# module goes in and back under the plate to the carrier's foot; the joystick in its retainer snapped into its
# plate's opening, as into the flat ErgoCai's top layer, or in its place the trackball's pogo module, its ball cup in
# the same opening (assemblies: curved_right_trackball), the case close round it: the plate 3 mm past the opening all
# round, the walls at its front and its sides straight down from its edge; either on the same pogo seat (a fourth
# island of the right half's pcb, its PA socket on its back) 13 mm under the plate's top, as the flat ErgoCai's
# keyboard board is under its top layer's, screwed down through two of the joystick mount's holes onto posts on the
# floor (M2 screws into heat-set inserts in them), their heads under the retainer's (or the cup's) base: the module
# comes out of the opening and the other goes in, the seat stays, its PA's plug in, 77 mm from the carrier's
# (straight, where the wires leave the two plugs); the seat comes off with the floor and the carrier.
# The carriers are another island of the same pcb, laid out below the keys and moved flat into the case (fold: [x, y,
# z] on its parts): on standoffs on the floor, the card's USB through the back wall. The same card in both halves, the
# USB at the mirrored place: the carrier moved, not mirrored (resist), so the right half's card has its antenna under
# col0, the left half's under col2.
# The battery board (the switch, the cell's JST-PH and a 4-pin PA for its lead) is a third island, the same board in
# both halves: 29.6 x 16 mm and a tongue for the switch, on the floor by the back wall behind col4-col5, beside the
# carrier's outer end, the switch's lever through col4's wall, the cell's PH in the middle of the front edge, its mouth
# to the front, and a place for the lead's PA at each front corner, its mouth to the front too: a half fits the one
# towards its carrier, the right half the -x one, the left half the +x one (the board is moved, not mirrored); the two
# are in parallel, so fitting both does no harm. Its lead, PA to PA, a U in front of the two boards, to the carrier's
# nearer end. Every wire is 22 AWG, crimped (SPHD-001T-P0.5 contacts in PAP housings). The matrix is wired by hand,
# one wire for each row and column (6 + 7 on a half): from a pin of the carrier's rows' or columns' PA, pressed into an
# IDC contact on each key board it passes, cut after the last; nothing soldered to a wire.
# The floor comes off with the carrier, the card and the battery board on it, on their leads: unplug them, and unscrew
# the carrier from its three standoffs to take the floor away.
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
  # corner: the card's header (where the carrier's parts are laid out from, the card to +y from it) at x 21.1, y 76.55
  # of the case, the board ctrlF in front of it and ctrlB behind it (x -10.78-60.88, y 64.5-87.5), its back -x corner
  # 0.82 mm off the inner wall. The card (x -3.9-46.1) along col0-col2's walls, its back edge at y 90, its USB-C in
  # the middle of that edge at x 21.1, its shell 3.05 mm past the card's edge, its mouth at y 93.05, 1.1 mm in front
  # of col1's wall (inside at y 94.15): the USB's slot 13.5 mm wide (x 14.35-27.85) through that wall and col2's
  # (which overlaps it from x 24), so the plug goes 3.2 mm into the slot (the flat ErgoCai's goes as far into its
  # funnel). Further in the card cannot go: the carrier's -x end, 6.9 mm past the card's for the SWD holes, is at the
  # inner wall. The left half's carrier: its header at the mirrored place, the board the same way round (x -243 to
  # -171.34). Its top ctrlTop over the floor: 3 mm standoffs (its back has no parts, only the PA sockets' pins, 1.8 mm,
  # the header's, 1.4, and the SWD holes' under it). ctrlEnd more at the end nearer the battery board (the right
  # half's +x end; the left half's -x end) for the lead's PA, set back (see pcbs); ctrlF in front of the header for the
  # PA sockets, in a row in front of it (the card is 1 mm over the board: nothing taller goes under it)
  ctrlW: 63.76
  ctrlF: 12.05
  ctrlB: 10.95
  ctrlEnd: 7.9
  ctrlX: -40
  ctrlY: -163.5
  ctrlDx: 61.1
  ctrlDy: 166.55
  ctrlTop: 4.6
  ctrlLift: ctrlTop - boardTop
  # the foot in front of the carrier's inner end, for the e-ink's PA: under the e-ink's plate, ctrlFootW wide (x -38.3
  # to -3 of the case), ctrlFootD in front of the carrier's front edge (y 54.43-64.5: 0.5 mm in front of the plate's
  # back wall, which goes down to the floor at y 65 from x -17 in; the inner wall's foot, x -13 to -14 there, is behind
  # y 67), its middle ctrlFootX from the header's (the left half's at the mirrored place, +ctrlFootX)
  ctrlFootX: -41.75
  ctrlFootW: 35.3
  ctrlFootD: 10.07
  # the card's USB-C's top over the carrier's top (ErgoCai_nRF52840_Card_2x25: the card 1-2.0 mm over the board, the
  # USB-C on its top)
  usbTop: 5.31
  # the battery board, pwrW x pwrD mm (the cell's PH and the lead's two PA abreast at the front edge take 29.6: each
  # PA's pegs' holes 0.52 mm from the side edge, its courtyard 0.25 mm from the PH's; the charger is on the card) and
  # in the middle of its back edge a tongue pwrTabW x pwrTab for the switch: laid out round pwrX, pwrY from
  # matrix_col0_row0 (below the carrier's island), not turned, and moved by pwrDx, pwrDy to behind col4-col5, 3.42 mm
  # past the carrier's +x end (the lead goes round in front of both): its middle at x 79.1, y 85.5 of the case (x
  # 64.3-93.9, y 77.5-93.5), its back edge 0.63 mm in front of col5's wall (inside at y 94.15 from x 88), the tongue to
  # y 94.6, 2.05 mm in front of col4's (inside at y 96.65), so that the switch on it is in the middle of col4's wall,
  # its lever through the wall's slot, the room it needs 0.8 mm past the wall's face (col4's wall is 2.5 mm behind
  # col5's: the tongue takes the switch that much further back); square to the wall, its top at ctrlTop as the
  # carrier's
  pwrX: -75
  pwrY: -194.5
  pwrDx: 154.1
  pwrDy: 206.5
  pwrW: 29.6
  pwrD: 16
  pwrTab: 1.1
  pwrTabW: 12
  # the e-ink (ErgoCai.modules e-paper/2.13inch, with a JST PA socket for its cable: 30 x 68.8, the socket on its
  # back at the end its LED is at, its mouth to that end) under a level plate of its own inside col0 (points:
  # epaper), epW x epD and epZ over the floor at its top, the way round the flat ErgoCai has it (not turned): its LED
  # and its connector's end to the front, towards the user; the module 1.8 mm to the back of the plate's middle (2 mm
  # of plate round it, 5.6 in front of it), its board's front against the plate's underside, held by four M2 x 4
  # self-tapping screws up through its holes into the plate, its panel's glass and its LED in pockets in the
  # underside, the panel's viewing area and the LED showing through the plate (outlines: epaper_*)
  epW: 34
  epD: 76.4
  epZ: 32
  # the joystick (ErgoCai.modules joystick/Alpsalpine-pogo in its retainer, the flat ErgoCai's): on a level plate of
  # its own on the right half beside the thumbs (points: stick), stickW x stickD and stickZ over the floor at its top,
  # plateT thick as the flat ErgoCai's top layer, whose opening the retainer snaps into; the pogo seat (a board: the
  # pogo mount's pads on its front, the PA socket on its back) 13 under the plate's top, as the flat ErgoCai's
  # keyboard board is under its top layer's, and stickZ as high as that puts the PA, which hangs 6.5 under the seat,
  # 0.5 over the floor; the retainer (or the trackball's cup) on it, its cover flush with the plate's top, its spigots
  # in two of the mount's four holes, its hooks under the plate; the seat screwed down through the other two onto
  # posts on the floor, so the module comes out without it. The plate no bigger than it has to be: 3 mm
  # past the opening (32.2 x 29.2, outlines: stick_opening, in the plate's middle) all round; at the sides and the
  # front its walls go straight down from its edge (points: stick, shell), 2.45 mm off the retainer's hooks under it;
  # at the back, inside the case, the web goes from it to the keys behind it and closes, the plate near enough to them
  # (points: stick)
  stickW: 38.2
  stickD: 35.2
  stickZ: 21.6
  stickLift: stickZ - 13 - boardTop
  # the pogo seat's posts (outlines: stick_posts, cases: right_floor) under the joystick mount's four holes (the
  # module's corner holes, +-stickHoleX, +-stickHoleY), stickPost round as the retainer's spacers, 4.14 mm off the
  # plate's walls: under (-stickHoleX, stickHoleY) and (stickHoleX, -stickHoleY) M2 x 3 heat-set inserts (3.2 round)
  # for the seat's screws, M2 pan heads down through the mount's holes, under the retainer's (or the cup's) base, in
  # the pockets of its spacers there (retainer.js --seat-holes); the other two plain, under its spigots
  stickHoleX: 12.35
  stickHoleY: 10.85
  stickPost: 5.2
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
        # socket (col3 row2) 6 mm over the floor, the right half's carrier 5.4 mm under the boards at the least (at its
        # +x front corner, under col3's row1). The tent is 6: the case's top is where the tent lifts the inner columns' back rows,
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
    # col0's plates into their boards' room), its back edge at y 62, its back wall clear of the carrier's inner end
    # (0.5 mm behind the carrier's foot, which is under the plate),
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
    # the joystick's plate, level, the right half's only: beside the thumbs' col3, in front of col2-col4, turned with
    # the thumbs (its long side along the thumbs' col3), 6 mm further back than where the flat ErgoCai has its joystick
    # (along the thumbs' col3, towards col2's and col3's row3); in plan 6.15 mm off the thumbs' col3's plate, 6.4 off
    # col2's row3, 7.6 off col3's row3, 8.4 off col4's row4 (the flat layout's). A narrow window (a scan of the shift
    # at stickZ 19.5): 2 mm further back the web behind it reached col2's row3's board, 3 mm towards col4 col4's row4's.
    # At this stickZ the web is 2.8 mm off col2's row3's board, and the thumbs' col3's keycap, pressed, 0.03 mm off the
    # case (0.16 at rest; 0.08 at stickZ 19.5), 1 mm towards col4 0.07, 2 mm 0.1. The shift is the plate's middle's,
    # the opening's ([-10, -34.25]: x along the plate's depth, before the turn)
    stick:
      anchor:
        ref: thumbs_col3_row5
        shift: [-10, -34.25]
        rotate: -90
      curve:
        z: stickZ
      key:
        name: stick
        width: stickW
        height: stickD
        tags: [module]
        asym: source
        # the walls along its edges (round its front and its sides) straight down from them, not 4 mm out first as
        # the keys' (cases: right_shell's out): under it past the opening only the retainer's (or the cup's) hooks,
        # 0.55 mm
        shell: {out: 0}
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
  # the right half's carrier, as laid out (see units ctrl*): ctrlF in front of the card's header, ctrlB behind it
  # (resist: the left half's the same way round), ctrlEnd more at its +x end (the battery board's lead's PA), and the
  # foot in front of its -x end (the e-ink's PA); the card's back edge 2.5 mm past the board's, its USB-C's mouth 5.55
  controller:
    - what: rectangle
      where: &carrier {ref: matrix_col0_row0, shift: [ctrlX, ctrlY]}
      adjust: {shift: [ctrlEnd / 2, (ctrlB - ctrlF) / 2], resist: true}
      size: [ctrlW + ctrlEnd, ctrlF + ctrlB]
    - what: rectangle
      where: *carrier
      adjust: {shift: [ctrlFootX, -ctrlF - ctrlFootD / 2 + 0.5], resist: true}
      size: [ctrlFootW, ctrlFootD + 1]
  # the left half's carrier (pcbs: curved_left): ctrlEnd more at its -x end, and the foot in front of its +x end, on
  # the side towards the left half's e-ink, as the right half's is on the side towards its own; here on the right
  # half's points, on the left half's in curved_left
  controller_left:
    - what: rectangle
      where: *carrier
      adjust: {shift: [-ctrlEnd / 2, (ctrlB - ctrlF) / 2], resist: true}
      size: [ctrlW + ctrlEnd, ctrlF + ctrlB]
    - what: rectangle
      where: *carrier
      adjust: {shift: [-ctrlFootX, -ctrlF - ctrlFootD / 2 + 0.5], resist: true}
      size: [ctrlFootW, ctrlFootD + 1]
  # the e-ink's plate (cases: right_shell), from the module's board (the module 1.8 mm to the back of the plate's
  # middle, its LED's end to the front: a point at y on the board, KiCad's y, the LED's end +, is 1.8 - y from the
  # plate's middle): through the plate the window, the panel's viewing area (GDEY0213B74: 24.5 x 49.35, its middle at
  # y 2.625, 2.3 mm off the glass's LED end: 0.4 mm of black border shows round the active area), and the LED's hole,
  # 3 mm round (WS2812B-Mini-V6, at y 32, its lens 2.85 round); from below, the pocket for the panel's glass (29.2 x
  # 59.2) and 0.3 round it, with a tongue for the FPC from the glass's end to the board's notch (to y -31.4, x +-8.13:
  # its 14.4, off-centre, either way round, as the mirrored half has it), the LED's pocket (its pads to x +-2.39 and
  # 0.3 round them, to y 34.05, run into the panel's), and the four holes, 1.6 round, for M2 self-tapping screws up
  # through the module's holes (at +-11.65, +-32)
  epaper_window:
    - what: rectangle
      where: {ref: epaper, shift: [0, -0.825]}
      size: [24.5, 49.35]
    - what: circle
      where: {ref: epaper, shift: [0, -30.2]}
      radius: 1.5
  epaper_pocket:
    - what: rectangle
      where: {ref: epaper, shift: [0, 1.8]}
      size: [29.8, 59.8]
    - what: rectangle
      where: {ref: epaper, shift: [0, 32]}
      size: [16.26, 2.4]
  epaper_led_pocket:
    - what: rectangle
      where: {ref: epaper, shift: [0, -30.125]}
      size: [5.4, 4.25]
  epaper_screws:
    - what: circle
      where: {ref: epaper, shift: [11.65, 33.8]}
      radius: 0.8
    - what: circle
      where: {ref: epaper, shift: [-11.65, 33.8]}
      radius: 0.8
    - what: circle
      where: {ref: epaper, shift: [11.65, -30.2]}
      radius: 0.8
    - what: circle
      where: {ref: epaper, shift: [-11.65, -30.2]}
      radius: 0.8
  # the joystick's pogo seat, a fourth island of the right half's pcb, laid out where it goes (under the joystick's
  # plate, so only lifted: pcbs stick_*): the pogo mount, its courtyard (29.2 x 26.2) and 0.5 round it, the PA socket
  # on its back inside it; 3.99 mm off the plate's walls
  stick_board:
    - what: rectangle
      where: {ref: stick}
      size: [29.2 + 1, 26.2 + 1]
      corner: 1
  # the joystick's plate (cases: right_shell): the opening the retainer snaps into, the pogo mount's courtyard (29.2 x
  # 26.2) and 1.5 round it as the flat ErgoCai's top layer's (retainer.js takes it so)
  stick_opening:
    - what: rectangle
      where: {ref: stick}
      size: [29.2 + 3, 26.2 + 3]
      corner: 1.5
  # the pogo seat's four posts on the floor (cases: right_floor; units stickHole*, stickPost) and the two heat-set
  # inserts' holes, for the seat's screws
  stick_posts:
    - what: circle
      where: {ref: stick, shift: [stickHoleX, stickHoleY]}
      radius: stickPost / 2
    - what: circle
      where: {ref: stick, shift: [-stickHoleX, stickHoleY]}
      radius: stickPost / 2
    - what: circle
      where: {ref: stick, shift: [stickHoleX, -stickHoleY]}
      radius: stickPost / 2
    - what: circle
      where: {ref: stick, shift: [-stickHoleX, -stickHoleY]}
      radius: stickPost / 2
  stick_inserts:
    - what: circle
      where: {ref: stick, shift: [-stickHoleX, stickHoleY]}
      radius: 1.6
    - what: circle
      where: {ref: stick, shift: [stickHoleX, -stickHoleY]}
      radius: 1.6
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
      # left (seen from the front), its wire along x, the column's at the right, its wire along y (each line comes from
      # the carrier's socket and is cut after its last board: no lead pads). Their pads are on the key's row and column
      # (nets:, the matrix's names as KicadGen's schematic has them), the switch's and the diode's from the schematic
      idc_row:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/IDC_AVX_9176-400.kicad_mod"
        where: [[-module]]
        adjust: {shift: [-6.5, -5.5], resist: true}
        side: back
        nets: {1: "{{row_net}}"}
      idc_col:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/IDC_AVX_9176-400.kicad_mod"
        where: [[-module]]
        adjust: {shift: [6.5, -5.5], rotate: 90, resist: true}
        side: back
        nets: {1: "{{column_net}}"}
      stab:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/STAB_MX_2u.kicad_mod"
        where: long
      # the carrier (shifts from the card's header, +y: towards the back wall) has its parts on one side only, its
      # front (up): the card on its header (see modules: card), the JST PA sockets (2.0 mm, one row, through hole, side
      # entry, 6.5 mm high, the plug latched), the SWD holes; its back has nothing but the through holes' pins (the
      # PA's 1.8 mm, the header's 1.4 under it). The card, 1 mm over the board, covers its back part (from y -1.75, its
      # shoulders from y 3.45, x -25 to 25), so the PAs are in front of the card's header: the columns' (S07B, 7 pins),
      # the rows' (S06B, 6) and on the right half the joystick's or the trackball's pogo seat's (S06B, 6: the pogo
      # pins' order, VCC (a GPIO), ADC2, ADC1, CS, B1, GND) in a row along the front edge (y -12.05), their mouths to
      # the front and 1.9 mm past it, their courtyards 0.5 mm in front of the card (further along x the row cannot go:
      # past x 26.4 col3_row1's board is 10-12 mm over the floor, and a plug, 7 mm high on the carrier, would be into
      # its hotswap socket); the lead's PA (S04B, 4 pins: GND, VSYS, OUT, VBAT, the battery board's order backwards:
      # both sockets' mouths face the front and, seen from in front, each one's pin 1 is on the left of its mouth, so a
      # cable that makes a U in front of the two boards, its wires side by side, joins pin k to pin 5 - k) at the
      # carrier's end nearer the battery board (the right half's +x end, the left half's -x end: the carrier is moved,
      # not mirrored, and 7.9 mm longer at that end), its mouth to the front, set back 11.25 mm from the front edge, so
      # that its plug is 2.58 mm clear of col3_row1's board; at the other end 6 holes in a column for SWD and RESET
      # (3V3, SWDIO, SWDCK, RESET, GND, GND from the back). A foot (ctrlFoot*) in front of the carrier's inner end
      # reaches under the e-ink's plate, in front of the plate's back wall, with the e-ink's PA (S10B, 10 pins, the
      # screen connector's order, 1-10 as the flat ErgoCai's SCR_J1 (screen/screen-socket-pa) has them: GND, 3V3,
      # DIN, CLK, CS, DC, RST, BUSY, LED, GND; the
      # module's own PA has them 10 to 1, so a flat cable joins pin k to the module's 11 - k), its mouth to the front,
      # its cable straight on under the plate to the module (on the carrier's front edge there is no room for it: the
      # right half's row of PAs takes 49 of the 58 mm the edge has). Three M2 holes on standoffs, each
      # clear of the plugs' room in front of the mouths (the M2 screws' heads 1.6 mm high, the wires over them): on the
      # foot beside the e-ink's PA, in front of the card's shoulder at the lead's end (beside the header), and in front
      # of the lead's PA. The pins' GPIOs (the card's header, ErgoCai.modules mcu/ErgoCai_card_2x25): on both halves the
      # rows IO7-IO12, the columns IO34-IO40, the e-ink IO13-IO19 (none low_freq: its SPI), the right half's pogo seat
      # IO20-IO22 and IO26-IO27 (P0.28 and P0.30: AIN4, AIN6). The PAs' and the SWD holes' pads take their nets here
      # (nets:); which header pin of its range each line takes is chosen when the carrier is routed, as kbplacer does
      # for the flat boards, so that the lines cross least. The routed carriers have, by IO:
      # - right: row0 IO10, row1 IO8, row2 IO9, row3 IO7, row4 IO12, row5 IO11; col0 IO35, col1 IO37, col2 IO39,
      #   col3 IO40, col4 IO38, col5 IO36, col6 IO34; DIN IO13, CLK IO14, CS IO16, DC IO18, RST IO19, BUSY IO17,
      #   LED IO15; the pogo seat's VCC IO20, CS IO22, B1 IO21, JT2 IO26 (AIN4), JT1 IO27 (AIN6)
      # - left: row0 IO9, row1 IO12, row2 IO8, row3 IO11, row4 IO10, row5 IO7; col0 IO34, col1 IO36, col2 IO38,
      #   col3 IO40, col4 IO39, col5 IO37, col6 IO35; DIN IO17, CLK IO15, CS IO13, DC IO14, RST IO16, BUSY IO18,
      #   LED IO19
      pa_cols:
        what: &pa7
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PA_S07B-PASK-2_1x07_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [-26.4, -5.75], resist: true}]
        fold: &ctrl_fold [ctrlDx, ctrlDy, ctrlLift]
        asym: source
        nets: {1: col0, 2: col1, 3: col2, 4: col3, 5: col4, 6: col5, 7: col6}
      pa_rows:
        what: &pa6
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PA_S06B-PASK-2_1x06_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [-8.4, -5.75], resist: true}]
        fold: *ctrl_fold
        asym: source
        nets: {1: row0, 2: row1, 3: row3, 4: row2, 5: row5, 6: row4}
      pa_stick:
        what: *pa6
        where: [*carrier, {shift: [7.6, -5.75], resist: true}]
        fold: *ctrl_fold
        asym: source
        nets: &stick_nets {1: GPIO_JT_VCC, 2: ADC_JT2, 3: ADC_JT1, 4: GPIO_JT_CS, 5: GPIO_JT_B1, 6: GND}
      pa_power:
        what: &pa4
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PA_S04B-PASK-2_1x04_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [31.2, 7.4], resist: true}]
        fold: *ctrl_fold
        asym: source
        nets: &power_nets {1: GND, 2: VDDH, 3: OUT, 4: VBAT}
      swd:
        what: &swd6
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Connector_THT_1x6_2.54.kicad_mod"
        where: [*carrier, {shift: [-30.2, 1.5], resist: true}]
        fold: *ctrl_fold
        asym: source
        nets: &swd_nets {1: 3.3V, 2: SWD, 3: SWC, 4: RESET, 5: GND, 6: GND}
      pa_epaper:
        what: &pa10
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/JST_PA_S10B-PASK-2_1x10_P2.00mm_Horizontal.kicad_mod"
        where: [*carrier, {shift: [-56.82, -16.05], resist: true}]
        fold: *ctrl_fold
        asym: source
        nets: &epaper_nets {1: GND, 2: 3.3V, 3: SCR_DIN, 4: SCR_CLK, 5: SCR_CS, 6: SCR_DC, 7: SCR_RST, 8: SCR_BUSY, 9: SCR_LED,
          10: GND}
      # the three M2 holes (above): on the foot, in front of the lead's PA, in front of the card's shoulder
      mounts1:
        what: &m2_hole
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/MountingHole_2.2mm_M2_DIN965.kicad_mod"
        where: [*carrier, {shift: [-32.5, -17.5], resist: true}]
        fold: *ctrl_fold
        asym: source
      mounts2:
        what: *m2_hole
        where: [*carrier, {shift: [36, -8], resist: true}]
        fold: *ctrl_fold
        asym: source
      mounts3:
        what: *m2_hole
        where: [*carrier, {shift: [21, 0.75], resist: true}]
        fold: *ctrl_fold
        asym: source
      # the left half's (asym: clone), the right half's at the mirrored places (x to -x): the columns' PA on +x, the
      # rows' in the middle, no pogo seat's; the lead's PA at the -x end, SWD at +x, the foot (and on it the e-ink's
      # PA) in front of the +x end; the same pins
      pa_cols_left:
        what: *pa7
        where: [*carrier, {shift: [14.4, -5.75], resist: true}]
        fold: *ctrl_fold
        asym: clone
        nets: {1: col6, 2: col5, 3: col4, 4: col3, 5: col2, 6: col1, 7: col0}
      pa_rows_left:
        what: *pa6
        where: [*carrier, {shift: [-1.6, -5.75], resist: true}]
        fold: *ctrl_fold
        asym: clone
        nets: {1: row4, 2: row2, 3: row5, 4: row0, 5: row3, 6: row1}
      pa_power_left:
        what: *pa4
        where: [*carrier, {shift: [-37.2, 7.4], resist: true}]
        fold: *ctrl_fold
        asym: clone
        nets: *power_nets
      swd_left:
        what: *swd6
        where: [*carrier, {shift: [30.2, 1.5], resist: true}]
        fold: *ctrl_fold
        asym: clone
        nets: *swd_nets
      pa_epaper_left:
        what: *pa10
        where: [*carrier, {shift: [38.82, -16.05], resist: true}]
        fold: *ctrl_fold
        asym: clone
        nets: *epaper_nets
      mounts1_left:
        what: *m2_hole
        where: [*carrier, {shift: [32.5, -17.5], resist: true}]
        fold: *ctrl_fold
        asym: clone
      mounts2_left:
        what: *m2_hole
        where: [*carrier, {shift: [-36, -8], resist: true}]
        fold: *ctrl_fold
        asym: clone
      mounts3_left:
        what: *m2_hole
        where: [*carrier, {shift: [-21, 0.75], resist: true}]
        fold: *ctrl_fold
        asym: clone
      # the joystick's pogo seat (stick_board, the right half's only), laid out under the joystick's plate and lifted to
      # 13 under its top, onto its posts on the floor: the pogo mount (modules: stick_mount) in the middle; on
      # its back, under the mount, the 6-pin PA for its cable to the carrier's pa_stick: its mouth to the plate's back,
      # the carrier's way, its pins along y -7, x -5 to 5, their ends 1.8 mm out of the seat's top under the retainer's
      # (or the cup's) base, whose plate is open over them (retainer.js's WINDOW); 6.5 mm under the seat, 0.5 over the
      # floor, its body 2.76 mm off the posts. No holes of its own: the seat's screws go down two of the mount's
      stick_pa:
        what: *pa6
        side: back
        where: [{ref: stick}, {shift: [-5, -7]}]
        fold: &stick_fold [0, 0, stickLift]
        asym: source
        nets: *stick_nets
      # the battery board: the 4-pin PA for its lead to the carrier (VBAT, OUT, VSYS, GND; the carrier's the other way)
      # twice, at the two front corners, its mouth to the front as the carrier's is, 2.13 mm past the edge (its pegs'
      # holes 0.52 mm from the side edge, its courtyard 0.25 mm from the cell's PH's). The board is the same in both
      # halves, moved, not mirrored: the right half fits the -x one (pa_battery_l), the nearer to the right carrier's
      # +x end, the left half the +x one (pa_battery_r), the nearer to the left carrier's -x end, by hand like the
      # board's other parts (all through-hole). The two are in parallel on the board, the other's holes left
      # empty; both fitted do no harm. Both are drawn on both halves (the board as it is made, the checks with both
      # fitted). Two M2 holes on standoffs behind them, on each side of the switch (their standoffs 6 mm round clear of
      # its legs and of the PA sockets' pins)
      pa_battery_r:
        what: *pa4
        where: [*pwr, {shift: [pwrW / 2 - 8.6, -pwrD / 2 + 6.07], resist: true}]
        fold: &pwr_fold [pwrDx, pwrDy, ctrlLift]
        nets: &battery_nets {1: VBAT, 2: OUT, 3: VDDH, 4: GND}
      pa_battery_l:
        what: *pa4
        where: [*pwr, {shift: [-pwrW / 2 + 2.6, -pwrD / 2 + 6.07], resist: true}]
        fold: *pwr_fold
        nets: *battery_nets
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
      # ErgoCai's nRF52840 card (ErgoCai.modules mcu/ErgoCai_card_2x25, the flat ErgoCai's), soldered on the
      # carrier's front by its 2x25 1.27 mm male header (MCU_U1, its 50 holes on their nets) and the card on it (MCU_CARD1,
      # no pads), the header's 1 mm plastic between them: the card 1-2.0 mm over the board, its USB-C's top at usbTop.
      # The module has both turned half a turn; turned -90 here, they lie along x (the card's USB-C edge to +y, the back
      # wall), pin 1 on +x: the card 50 x 15.2 (y -1.75 to 13.45, x -25 to 25; the header's tab 33.5 wide to y 3.45, the
      # USB-C at x -4.47-4.47, its shell from y 9.2, the mouth at y 16.5), nothing on the board under it but the header;
      # no copper under its chip antenna, at its -x end (x -28..-16.5, y 4.95 on: its footprint keeps it out); its USB-C's
      # shell on Eco1.User (the back wall's slot, see cases). The same module in both halves, moved, not mirrored
      card:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/ErgoCai_card_2x25/ErgoCai_card_2x25.kicad_pcb"
        where: [*carrier, {rotate: -90, resist: true}]
        fold: *ctrl_fold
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
      # six pins on JOYSTICK_P1 at x -11, towards the thumbs, the retainer's (or the cup's) spigots in two of the four
      # holes, (-stickHoleX, -stickHoleY) and (stickHoleX, stickHoleY), the seat's screws down the other two
      stick_mount:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "joystick/joystick-mount-pogo/joystick-mount-pogo.kicad_pcb"
        where: {ref: stick}
        fold: *stick_fold
        asym: source
  # the left half: the right half's parts on the mirrored points, its own carrier (asym: clone above) on its own
  # outline (the extra 7.9 mm at its +x end, a tab for the e-ink's socket only), no pogo seat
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
      # walls closer to each other than a wall's thickness (2.5), seen from above, joined from the floor up, as high as
      # they stand side by side: beside the joystick plate's +x wall (straight down from its edge: points: stick, shell)
      # the wall of the web to col4 comes down in front of it and left a slit, from 1 mm wide to nothing over 5 mm, from
      # the floor up to the plate's top, too narrow to print or to clean; with it each corner the case's outline turns
      # in at, seen from above, rounded to 1.25
      close: 1.25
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
    # the card's USB and the power switch through the back wall: the room the plug and the lever need and 1 mm round
    # it, each a slot from the floor up, open at the bottom, so that the floor comes off with the carrier, the card and
    # the power board on it; the USB's in col1's wall (and in col2's, where the two overlap): the USB-C's shell
    # (Eco1.User in the card's footprint, 8.94 wide, its mouth 1.1 mm in front of col1's wall) and 2.28 round it (13.5
    # wide: a plug's overmould, 12.35 at most, and 0.57 each side), up to 3 mm over the USB-C's top (usbTop over the
    # carrier's), twice: as it is, and 6 mm further out, so that it goes through both walls (from x 24 col2's wall
    # overlaps col1's, the two 4.7 mm deep: the slot reaches 8.28 mm past the USB's mouth); the switch's in col4's (its
    # footprint's Dwgs.User, up to 5.4 mm over the power board)
    - what: pcb
      name: /^curved_right\\.modules\\.card\\.MCU_CARD1$/
      layers: [Eco1.User]
      expand: 2.28
      fold: true
      extrude: ctrlTop + usbTop + 3 + 0.1
      shift: [0, 0, -ctrlLift - 0.1]
      operation: subtract
    - what: pcb
      name: /^curved_right\\.modules\\.card\\.MCU_CARD1$/
      layers: [Eco1.User]
      expand: 2.28
      fold: true
      extrude: ctrlTop + usbTop + 3 + 0.1
      shift: [0, 6, -ctrlLift - 0.1]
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
    # the e-ink's plate (outlines: epaper_*): the window and the LED's hole through it; from below the panel's pocket
    # 1.6 deep (the glass 1.0 and 0.1, on tape up to 0.2, and 0.3 over it: the window's edge 1.4 thick), the LED's
    # 2.3 (the LED 1.9 high, 0.4 over it: 0.7 of plate round its hole), the screws' holes 2.6 (an M2 x 4 bites 2.4
    # through the module's 1.6 mm board; 0.4 of plate over them, so that none shows on top)
    - what: outline
      name: epaper_window
      fold: epaper
      extrude: plateT + 0.2
      shift: [0, 0, -plateT - 0.1]
      operation: subtract
    - what: outline
      name: epaper_pocket
      fold: epaper
      extrude: 1.6 + 0.1
      shift: [0, 0, -plateT - 0.1]
      operation: subtract
    - what: outline
      name: epaper_led_pocket
      fold: epaper
      extrude: 2.3 + 0.1
      shift: [0, 0, -plateT - 0.1]
      operation: subtract
    - what: outline
      name: epaper_screws
      fold: epaper
      extrude: 2.6 + 0.1
      shift: [0, 0, -plateT - 0.1]
      operation: subtract
    # the joystick's plate (the right half's only: asym: source): the opening the retainer snaps into, through the
    # plate, whose bottom is the ledge its hooks catch under (the pogo seat under it on the floor's posts: right_floor;
    # the retainer's cover flush with the plate's top)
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
    # the pogo seat's four posts (outlines: stick_posts) on the floor's top, the right half's only (fold: stick puts z 0
    # at the joystick's plate's top, stickZ over the floor's), up to the seat's back (13 + 1.6 under the plate's top,
    # 7.0 over the floor's); the two under the seat's screws each with a hole 3.2 round and 4 deep from its
    # top for an M2 x 3 heat-set insert, flush with the top, and under it 1 mm for the screw's tip: an M2 x 4 or x 5
    # pan head down through the seat
    - what: outline
      name: stick_posts
      fold: stick
      asym: source
      extrude: stickZ - 13 - 1.6 + 0.1
      shift: [0, 0, -stickZ - 0.1]
    - what: outline
      name: stick_inserts
      fold: stick
      asym: source
      extrude: 4 + 0.1
      shift: [0, 0, -13 - 1.6 - 4]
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
    # the e-ink module (ErgoCai.modules e-paper/2.13inch, exported from KiCad with its models) under its plate, its
    # board (1.6 thick) up against it, the way round the flat ErgoCai has it (its LED and its connector's end to the
    # front); the joystick module (joystick/Alpsalpine-pogo) and its retainer as the flat ErgoCai has them, 13 mm under
    # the plate's top the pogo seat's top as the flat ErgoCai's keyboard board's is: the module's board 3.8 over it, the
    # retainer at the board's top; both turned half a turn on the mount (the pins to its pads at x -11, towards the
    # thumbs). The seat's screws, the posts' inserts and its PA's plug and lead are not drawn
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        where: {ref: epaper, shift: [0, 1.8]}
        z: epZ - plateT - 1.6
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
        z: epZ - plateT - 1.6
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
        z: epZ - plateT - 1.6
`
};

export default ErgoCaiCurved;
