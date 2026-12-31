import {ConfigExample} from "./index";

const RowStaggerSplit : ConfigExample = {
    label: "RowStaggerSplit",
    author: "jinsongc",
    value: `
# RowStaggerSplit: a split keyboard with the rows of an ordinary (ANSI 60%) keyboard, staggered row by row
# (0.5u, 0.25u, 0.5u from the number row down) and keys of their own widths (Tab 1.5u, Caps 1.75u, Shift 2.25u,
# ...). One zone per half: its columns are the matrix columns (1 Q A Z, 2 W S X, ... slanting down to the right),
# its rows the keyboard's, from the bottom up. The stagger is a shift of the whole row (zones.<half>.rows.<row>.shift);
# a key wider than 1u sets its width and its own shift: (w - 1) / 2 from the 1u grid where it starts the row (left
# edge flush), the row's stagger plus that where it ends the row. The right half is not the left one mirrored (that
# would stagger its rows the other way), so it is a zone of its own, on a pcb of its own. The right half has a B of
# its own too, left of N, for whoever presses B with the right hand. Each half has a strip on its inner side with the
# screen module (the e-paper module or an OLED one) in its lower part, over a wired 18650 lying on the bottom plate in
# a cut-out of the board, its leads to a JST PH socket on the board's front (a pouch cell's plug fits it too), the
# module on four standoffs on the top plate, their M2 screws coming up through the middle layer, its cable down to a
# JST PA socket on the board's front under that stack, as on ErgoCai. The
# controller is ErgoCai's nRF52840 card, as on ErgoCai (the nRF52840, the charger and the USB-C on it), on the
# board's front above that stack, along the top
# edge, its parts up, soldered on by its 2x20 2.00 mm header, its USB-C up through the top wall; the power switch,
# between the charger's output and the nRF52840's VDDH, at the top edge above the number row (over 3 on the left
# half, over 0 on the right). The case is ErgoCai's five layers.
units:
  kx: U                    # 19.05 mm, an ordinary keyboard's key pitch
  ky: U
  topStagger: 0.5kx        # each row's shift from the number row
  homeStagger: 0.75kx
  bottomStagger: 1.25kx
  # the strip on each half's inner side, as narrow as it can be: the e-paper's 30.1 mm and 2 mm either side; each
  # half's is wider on the keys' side (rightStrip, leftStrip), its stack strip / 2 from the board's inner edge
  strip: 34
  # the right half's strip, 8.5 mm wider on the keys' side: its B and Space reach into it, and a key under the e-paper
  # (from the board's middle down) could not be pressed; the e-paper stays strip / 2 from the inner edge, so 1.4 mm
  # clear of Space's keycap and 6.2 mm of B's
  rightStrip: strip + 8.5
  # ErgoCai's nRF52840 card on each half's front (modules.mcu, ErgoCai.modules mcu/ErgoCai_card_2x20, as on
  # ErgoCai), its parts up, soldered on by its 2x20 2.00 mm header: across the inner strip's top, above the stack, its
  # USB-C up through the top wall; the module turned a quarter turn (rotate -90, as ErgoCai's right half), so its
  # antenna end is toward the left. The card is 50 mm long and the strip 39.71 (42.5) wide, so it reaches past the
  # strip: on the left half over the 6 key, on the right half over the Y column. Its origin is m2Y over the number
  # row's keys' centres: as low as the left half's card goes, its opening in the switch plate (its outline grown by
  # 0.5) 1 mm clear of the 6 key's plate cut-out under it (outlines left_card_wall); that is still lower than the
  # number row's socket pads, as kbplacer needs a controller beside the keys to be (one past their corner gets no
  # matrix lines: McuRowColRouter.get_strategy)
  m2Y: 5.05
  # the left half's card's origin from the 6 key's centre: the card's end (25 from its origin) 1.5 mm (the opening's
  # 0.5 and 1 mm of wall) past the clip notch of that key's plate cut-out (2 mm from the key's centre), so the card
  # reaches over the key's cut-out without cutting into the notch
  m2X: 28.5
  # the right half's card's origin from the board's inner edge: its antenna end 0.5 mm inside the board
  m2XR: 25.5
  # the left half's strip, wider on the keys' side, so that the card's other end is 0.5 mm inside the board's inner
  # edge too (39.71 mm); the stack stays strip / 2 from the inner edge, as on the right half
  leftStrip: m2X + m2XR - 0.75kx
  # how far the right half sits from where it would be on a one-piece keyboard: the 1.25kx the left half's B reaches
  # past the start of the right half's Space, the two strips, and 1kx (1.5kx since the right half's strip begins
  # beside Y, 0.5kx in from Space) between the boards
  splitGap: 2.25kx + leftStrip + rightStrip
  # how far above the number row's keys the board's top edge is: the card's USB-C's mouth (16.5 from the module's
  # origin) 2.55 mm past it, as on ErgoCai; only the card's tongue under its USB-C and the USB-C reach past the
  # board, over the frame round it, in the switch plate's opening for the card
  top: m2Y + 16.5 - 2.55
  # The card's SWD holes (modules.swd, ErgoCai.modules mcu/SWD_1x4_P2.54mm: MCU_J1, 1x4 2.54 mm; GND, 3.3V, SWD, SWC
  # from the top) upright under the card by the board's inner edge, swdIn from it (their pads 0.75 mm from it), swdY
  # under the card module's origin: a header in them (its body 2.54 mm square, 8.5 mm tall) 1 mm clear of the card's
  # edge, its last pin (SWC) 1.4 mm clear of the head of the OLED standoff's screw by that edge (SCR_H1 on the left
  # half, SCR_H3 on the right, 5.35 mm from the edge), whose height the pins' tips reach. The switch and middle plates
  # open 2 mm round the header; the top plate covers it
  swdIn: 1.6
  swdY: -8
  lip: 2.5                 # the board's edge this far past a key that has no key beyond it, clear of its diode's pads
  # the inner strip's stack (the screen module, the 18650 under it, the cell's connector past its top end) right under
  # the card: its middle (the screen module's) stackGap under the card's origin, so the connector's courtyard (phY +
  # 1.88 over the middle) is 0.28 under the card's header's (1.8 under the card's origin); paper is that middle's
  # height over the bottom row
  stackGap: 46.06
  paper: 3ky + m2Y - stackGap
  # The cell lies on the bottom plate in a cut-out of the board, open to the inner edge, as on ErgoCai (outlines
  # left_battery_pocket, right_battery_pocket; ErgoCai's numbers): a wired 18650 (pcbs footprints.battery, ErgoCaiLib
  # Battery_18650_Wired) at most cellD across and cellL long. At the board's top, 5 mm over the bottom plate (the
  # gap), the cell is pocketHalf wide each side of its axis, 0.5 mm clear (h over its bottom, a cell d across is
  # sqrt(h * (d - h)) wide each side of its axis); 0.25 mm clear at its ends. The values here are written short
  # enough to show whole in the Units list in a 1280 px wide window
  cellD: 18.8
  cellL: 69.5
  pocketHalf: sqrt(5 * (cellD - 5)) + 0.5
  pocketLen: cellL + 0.5
  # The top plate's opening, narrower than the cell: at the plate's underside, 15 mm over the cell's bottom, the cell
  # is 2 * sqrt(15 * (cellD - 15)) wide, cellTop less 0.45 mm each side, so the plate's edges hold the cell down, and
  # the screen module's standoffs stand on solid plate
  cellTop: sqrt(60 * (cellD - 15)) + 0.9
  # The cell's connector (modules.battery-ph, a side-entry JST PH socket, S2B-PH-K, its entry toward the cell) on the
  # cell's axis past its +y end, its pins phY over the stack's middle, as near the card's header as it goes; leadRoom
  # between the cut-out's +y end (cellEnd over the stack's middle) and the socket's courtyard (6.79 mm in front of
  # its pins), as on ErgoCai, for the plug, which stands about 2 mm out of the socket, and the leads' bend (in the
  # switch and middle plates' opening over the cell's end, outlines left_cell_end and right_cell_end; the top plate
  # covers them). So the cell's middle is cellY over the stack's, 2.79 mm under it: the screen module and its
  # standoffs stay where they were with the holder, over the cell. The socket is 0.4 mm lower than with the card's
  # 2x25 header (phY 42.5), as the 2x20's courtyard reaches 0.37 mm lower; the cell stays where it was, 1.76 mm of
  # plate from the screen socket's opening under it, and the room for the leads is 0.4 mm less than ErgoCai's
  # (leadRoom 3.5 there)
  phY: 42.1
  leadRoom: 3.1
  cellEnd: phY - 6.79 - leadRoom
  cellY: cellEnd - pocketLen / 2
  # The screen module's cable's socket (modules.screen_socket, ErgoCai.modules screen/screen-socket-pa: SCR_J1, a JST
  # B10B-PASK, top entry, through hole, the module's origin at its middle) on the board's front under the stack, on
  # its axis, its row of pins across it scrY under the stack's middle: the switch and middle plates' opening for it
  # (its courtyard, 0.5 mm round it) is 1.76 mm of plate clear of the cell's (1.5 mm further down than it was beside
  # the holder, as the cell lies 2.79 mm lower: cellY), 3.2 mm of the holes for the heads of the screws of the OLED
  # standoffs by the stack's -y end in the middle plate (SCR_H2, SCR_H4), 10.2 mm or more of the keys' cut-outs, and
  # inside the board's bottom edge; its pads 2.35 mm from that edge. In the top plate the cell's opening goes on to
  # its pins (outlines left_battery_top). The cable goes up from it through the top plate and on under the module to
  # its socket, between its standoffs: 10 wires, flat, without a twist (the socket's pin k to the module's pin 11 -
  # k), as on ErgoCai
  scrY: 44
  # The screen module on four M2 x scrPost standoffs on the top plate (its top at 21): its board's bottom at scrZ
  # (assemblies, at_module: screen). Its lowest part, its JST PA socket with the cable's plug in (the e-paper's EP_J1,
  # at its end over the 18650's -y end), is then 1.0 mm over a cellD cell lying on the bottom plate (its top at
  # 21.8), as on ErgoCai; in the holder on the board the cell's top was at 27, and the standoffs 13 mm
  scrPost: 8
  scrZ: 21 + scrPost
  # The reset button (modules.reset, ErgoCai.modules reset/reset: RESRT_SW1, on the back) under the card past its
  # header's pin-1 end (RESET is the header's pin 5), away from the card's antenna end: its middle resetX along the
  # card and resetY over the card module's origin, 4.25 mm past pin 1 and 8.4 mm over it, as on ErgoCai: its pads 3 mm
  # clear of the header's and 2.35 mm of the top edge; its plunger over the hole in the bottom plate
  resetX: 19.5
  resetY: 8.3
  # the case's screws (top and bottom plates) and the studs between (gap, switchplate, middle), as on ErgoCai
  screwSize: 1.05
  studSize: 1.75
  # the funnel through the case wall in front of each half's power switch, as on ErgoCai: its half width where it
  # starts (that of the room the lever needs, the 11.2 mm Dwgs.User box of BAT_SW1, which the switch plate cuts), its
  # half width at the far end, how far out that is, and how far out from the board's edge it starts: the gap layer is
  # a frame round the board, which that strip holds together. The card's USB-C has one of the same shape, User.2 in
  # the card's footprint
  funnelNarrow: 5.6
  funnelWide: 25
  funnelDepth: 10
  funnelLip: 2
points:
  key:
    spread: kx
    padding: ky
    width: kx - 1
    height: ky - 1
  zones:
    left:
      columns:
        # grave accent, Tab, Caps, Shift, Ctrl: left edge flush
        c0:
          rows:
            top: {width: 1.5kx - 1, shift: [0.25kx, 0]}
            home: {width: 1.75kx - 1, shift: [0.375kx, 0]}
            bottom: {width: 2.25kx - 1, shift: [0.625kx, 0]}
            mods: {width: 1.25kx - 1, shift: [0.125kx, 0]}
        # 1 Q A Z, Win
        c1:
          rows.mods: {width: 1.25kx - 1, shift: [0.375kx, 0]}
        # 2 W S X, Alt
        c2:
          rows.mods: {width: 1.25kx - 1, shift: [0.625kx, 0]}
        # 3 E D C
        c3:
          rows.mods.skip: true
        # 4 R F V, Space 2.25u: as far in from F as the right half's Space is from J (0.875kx), under the left thumb;
        # its right edge is B's, and the 1.25kx between it and Alt is left empty
        c4:
          rows.mods: {width: 2.25kx - 1, shift: [1.625kx, 0]}
        # 5 T G B
        c5:
          rows.mods.skip: true
        # 6, wired into the free mods/c5 spot of the matrix so that no column has a single key
        c6:
          rows:
            num: {row_net: mods, column_net: c5}
            mods.skip: true
            bottom.skip: true
            home.skip: true
            top.skip: true
      rows:
        mods:
        bottom.shift: [bottomStagger, 0]
        home.shift: [homeStagger, 0]
        top.shift: [topStagger, 0]
        num:
    right:
      # its first column is the one of its B; Y H N comes next, under where 6 is on the left half
      anchor:
        shift: [5kx + splitGap, 0]
      columns:
        # B, left of N: wired into the free num/c0 spot of the matrix (Y H N's column), so that no column has a
        # single key
        b:
          rows:
            bottom: {row_net: num, column_net: c0}
            mods.skip: true
            home.skip: true
            top.skip: true
            num.skip: true
        # Y H N, Space 2.75u
        c0:
          rows:
            num.skip: true
            mods: {width: 2.75kx - 1, shift: [0.875kx, 0]}
        # 7 U J M
        c1:
          rows.mods.skip: true
        # 8 I K ,
        c2:
          rows.mods.skip: true
        # 9 O L ., Fn
        c3:
          rows.mods: {width: 1.25kx - 1, shift: [-0.125kx, 0]}
        # 0 P ; /, Alt
        c4:
          rows.mods: {width: 1.25kx - 1, shift: [0.125kx, 0]}
        # - [ ' Shift 2.75u, Win
        c5:
          rows:
            bottom: {width: 2.75kx - 1, shift: [bottomStagger + 0.875kx, 0]}
            mods: {width: 1.25kx - 1, shift: [0.375kx, 0]}
        # = ] Enter 2.25u, Menu
        c6:
          rows:
            home: {width: 2.25kx - 1, shift: [homeStagger + 0.625kx, 0]}
            bottom.skip: true
            mods: {width: 1.25kx - 1, shift: [0.625kx, 0]}
        # Backspace 2u, backslash 1.5u, Ctrl
        c7:
          rows:
            num: {width: 2kx - 1, shift: [0.5kx, 0]}
            top: {width: 1.5kx - 1, shift: [topStagger + 0.25kx, 0]}
            home.skip: true
            bottom.skip: true
            mods: {width: 1.25kx - 1, shift: [0.875kx, 0]}
      rows:
        mods:
        bottom.shift: [bottomStagger, 0]
        home.shift: [homeStagger, 0]
        top.shift: [topStagger, 0]
        num:

outlines:
  # each half's board, a rectangle: the keys, the strip above the number row (the card, the power switch) and the
  # strip on the inner side (the screen, the 18650); on the outer side the board ends lip past the keys
  left_board:
    - what: polygon
      operation: stack
      points:
        - ref: left_c0_num
          shift: [-0.5kx - lip, top]
        # B is the inner side's last key, its right edge 0.5kx from its centre
        - ref: left_c5_bottom
          shift: [0.5kx + leftStrip, 3ky + top]
        - ref: left_c5_bottom
          shift: [0.5kx + leftStrip, -1.5ky - lip]
        - ref: left_c0_mods
          shift: [-0.625kx - lip, -0.5ky - lip]
  right_board:
    - what: polygon
      operation: stack
      points:
        # the strip (rightStrip wide) is beside Y, the inner side's first key in the rows by the e-paper (its left edge
        # 0.5kx from its centre); Space and B reach into it, beside the e-paper
        - ref: right_c0_top
          shift: [-0.5kx - rightStrip, ky + top]
        - ref: right_c7_num
          shift: [1kx + lip, top]
        - ref: right_c7_mods
          shift: [0.625kx + lip, -0.5ky - lip]
        - ref: right_c0_top
          shift: [-0.5kx - rightStrip, -3.5ky - lip]
  # Each half's board itself: the board less the cell's cut-out, from pocketHalf past the cell's axis on the keys' side
  # out past the inner edge, pocketLen long round the cell's middle (units cellY). The case parts go round the whole
  # board, so the cell lies in the gap's frame on the bottom plate
  left_battery_pocket:
    - what: rectangle
      where: {ref: left_c5_bottom, shift: [0.5kx + leftStrip - strip / 2 - pocketHalf + 15, paper + cellY]}
      size: [30, pocketLen]
  left_pcb_board:
    - name: left_board
    - operation: subtract
      name: left_battery_pocket
  right_battery_pocket:
    - what: rectangle
      where: {ref: right_c0_top, shift: [-0.5kx - rightStrip + strip / 2 + pocketHalf - 15, paper - 2ky + cellY]}
      size: [30, pocketLen]
  right_pcb_board:
    - name: right_board
    - operation: subtract
      name: right_battery_pocket
  # the cell's opening in the top plate (cellTop), from the screen module's cable's socket's pins (scrY under the
  # stack's middle), past the cell's -y end, up to its +y end: one rectangle for the cell and the cable. The plate
  # covers the cell's connector, the plug and the SWD holes
  left_battery_top:
    - what: rectangle
      where: {ref: left_c5_bottom, shift: [0.5kx + leftStrip - strip / 2, paper + (cellY + pocketLen / 2 - scrY) / 2]}
      size: [cellTop, cellY + pocketLen / 2 + scrY]
  right_battery_top:
    - what: rectangle
      where:
        ref: right_c0_top
        shift: [-0.5kx - rightStrip + strip / 2, paper - 2ky + (cellY + pocketLen / 2 - scrY) / 2]
      size: [cellTop, cellY + pocketLen / 2 + scrY]
  # the switch and middle plates' opening over the cell's +y end for its connector, the plug and its leads: from 1 mm
  # into the cell's opening up to 0.5 mm past the connector's courtyard (1.88 mm behind its pins), 8 mm wide (the
  # courtyard's 6.96 and 0.5 round it)
  left_cell_end:
    - what: rectangle
      where:
        ref: left_c5_bottom
        shift: [0.5kx + leftStrip - strip / 2, paper + (cellY + pocketLen / 2 - 1 + phY + 2.38) / 2]
      size: [8, phY + 2.38 - cellY - pocketLen / 2 + 1]
  right_cell_end:
    - what: rectangle
      where:
        ref: right_c0_top
        shift: [-0.5kx - rightStrip + strip / 2, paper - 2ky + (cellY + pocketLen / 2 - 1 + phY + 2.38) / 2]
      size: [8, phY + 2.38 - cellY - pocketLen / 2 + 1]
  # the funnels in front of the two power switches (over the number row's 3 and 0), starting funnelLip out from the
  # boards' top edge; each half's case cuts both, the other half's is outside it. The cards' USB-Cs have theirs in the
  # card's footprint (User.2), which each half's case cuts where its card is.
  funnels:
    - what: polygon
      points:
        - ref: left_c3_num
          shift: [funnelWide, top + funnelLip + funnelDepth]
        - ref: left_c3_num
          shift: [funnelNarrow, top + funnelLip]
        - ref: left_c3_num
          shift: [-funnelNarrow, top + funnelLip]
        - ref: left_c3_num
          shift: [-funnelWide, top + funnelLip + funnelDepth]
    - what: polygon
      points:
        - ref: right_c4_num
          shift: [funnelWide, top + funnelLip + funnelDepth]
        - ref: right_c4_num
          shift: [funnelNarrow, top + funnelLip]
        - ref: right_c4_num
          shift: [-funnelNarrow, top + funnelLip]
        - ref: right_c4_num
          shift: [-funnelWide, top + funnelLip + funnelDepth]

  # The case of each half, ErgoCai's five layers (cases, assemblies): the board grown by 8 mm, the gap a frame round
  # the board. Where its parts are screwed together: on that frame, 3 mm out from the board's corners and from the
  # middle of its top edge (23.8 mm from the power switch, toward the card) and of its bottom edge.
  _left_mounts:
    $params: [__what__, __radius__]
    top_outer:
      what: __what__
      radius: __radius__
      where:
        ref: left_c0_num
        shift: [-0.5kx - lip - 3, top + 3]
    top_middle:
      what: __what__
      radius: __radius__
      where:
        ref: left_c4_num
        shift: [4.775, top + 3]
    top_inner:
      what: __what__
      radius: __radius__
      where:
        ref: left_c5_bottom
        shift: [0.5kx + leftStrip + 3, 3ky + top + 3]
    bottom_inner:
      what: __what__
      radius: __radius__
      where:
        ref: left_c5_bottom
        shift: [0.5kx + leftStrip + 3, -1.5ky - lip - 3]
    bottom_middle:
      what: __what__
      radius: __radius__
      where:
        ref: left_c3_bottom
        shift: [0, -1.5ky - lip - 3]
    bottom_outer:
      what: __what__
      radius: __radius__
      where:
        ref: left_c0_mods
        shift: [-0.625kx - lip - 3, -0.5ky - lip - 3]
  _right_mounts:
    $params: [__what__, __radius__]
    top_inner:
      what: __what__
      radius: __radius__
      where:
        ref: right_c0_top
        shift: [-0.5kx - rightStrip - 3, ky + top + 3]
    top_middle:
      what: __what__
      radius: __radius__
      where:
        ref: right_c3_num
        shift: [-4.775, top + 3]
    top_outer:
      what: __what__
      radius: __radius__
      where:
        ref: right_c7_num
        shift: [1kx + lip + 3, top + 3]
    bottom_outer:
      what: __what__
      radius: __radius__
      where:
        ref: right_c7_mods
        shift: [0.625kx + lip + 3, -0.5ky - lip - 3]
    bottom_middle:
      what: __what__
      radius: __radius__
      where:
        ref: right_c2_bottom
        shift: [0, -1.5ky - lip - 3]
    bottom_inner:
      what: __what__
      radius: __radius__
      where:
        ref: right_c0_top
        shift: [-0.5kx - rightStrip - 3, -3.5ky - lip - 3]
  left_studs:
    $extends: outlines._left_mounts
    $args: [hexagon, studSize]
  left_screws:
    $extends: outlines._left_mounts
    $args: [circle, screwSize]
  right_studs:
    $extends: outlines._right_mounts
    $args: [hexagon, studSize]
  right_screws:
    $extends: outlines._right_mounts
    $args: [circle, screwSize]
  left_case:
    - name: left_board
      expand: 8
  right_case:
    - name: right_board
      expand: 8
  # the gap, switchplate and middle: the case less the studs
  left_combo:
    - name: left_case
    - operation: subtract
      name: left_studs
  right_combo:
    - name: right_case
    - operation: subtract
      name: right_studs
  # The keycaps' room in the top and the middle: each key's cell, as wide as the key, grown by 0.5 mm. ErgoCai cuts its
  # keys' Dwgs.User keycap outline grown by 0.5, but ErgoCaiLib has that outline for 1u, 1.5u and 2u keys only, and
  # the 1.25u, 1.75u, 2.25u and 2.75u keys here take the nearest one, so it is drawn from the points.
  left_caps:
    - what: rectangle
      where: /^left_/
      size: [kx + 1, ky + 1]
    - what: rectangle
      where: [left_c0_mods, left_c1_mods, left_c2_mods]
      size: [1.25kx + 1, ky + 1]
    - what: rectangle
      where: [left_c0_top]
      size: [1.5kx + 1, ky + 1]
    - what: rectangle
      where: [left_c0_home]
      size: [1.75kx + 1, ky + 1]
    - what: rectangle
      where: [left_c0_bottom, left_c4_mods]
      size: [2.25kx + 1, ky + 1]
  right_caps:
    - what: rectangle
      where: /^right_/
      size: [kx + 1, ky + 1]
    - what: rectangle
      where: [right_c3_mods, right_c4_mods, right_c5_mods, right_c6_mods, right_c7_mods]
      size: [1.25kx + 1, ky + 1]
    - what: rectangle
      where: [right_c7_top]
      size: [1.5kx + 1, ky + 1]
    - what: rectangle
      where: [right_c7_num]
      size: [2kx + 1, ky + 1]
    - what: rectangle
      where: [right_c6_home]
      size: [2.25kx + 1, ky + 1]
    - what: rectangle
      where: [right_c0_mods, right_c5_bottom]
      size: [2.75kx + 1, ky + 1]
  # The left half's card's antenna end is beside the 6 key's plate cut-out and under its keycap room (units m2X, m2Y),
  # so two pieces of the switch plate are given back there (cases.left_switchplate), each in the 6 key's frame (x to
  # the right, y to the back from its centre) and drawn 0.2 mm (the shelf 0.5 at its left end) into the plate round
  # it, so that it joins the plate. The wall between the cut-out and the card's opening (y 8): the cut-out is the box
  # round what the switch draws on Eco2.User, its latches' notches (x -2 to 2) out to y 7.6 too, so from the notch to
  # the cut-out's side (x 2 to 7) the plate comes back down to y 7, the cut-out's own edge, for the 1 mm of wall
  left_card_wall:
    - what: rectangle
      where: {ref: left_c6_num, shift: [4.6, 7.4]}
      size: [5.2, 0.8]
  # and a shelf over the card's end in the keycap room (left_caps: 0.5kx + 0.5 from the key's centre), from the
  # opening's edges (x 3, y 8) to the room's, in the plate's top 1 mm: 0.4 mm over the card's crystal (X2, the card's
  # tallest part there, 0.6 mm over its top, the card 2 mm over the board on its 2x20 header), so that the slit round
  # the keycap has plate under it there too; and down the room's right side, where the card's tongue reaches into it
  # (its opening from x 8.25 and y 2.8, the tongue's end and front edge 0.5 out), 1 mm over the tongue and 0.22 mm
  # short of the header's last pins (x 10.25 to 10.75, their tips 0.2 mm under the plate's top)
  left_card_cover:
    - what: rectangle
      where: {ref: left_c6_num, shift: [(2.5 + 0.5kx + 0.5) / 2, (7.8 + 0.5ky + 0.5) / 2]}
      size: [0.5kx + 0.5 - 2.5, 0.5ky + 0.5 - 7.8]
    - what: rectangle
      where: {ref: left_c6_num, shift: [(8.05 + 0.5kx + 0.5) / 2, (2.6 + 8) / 2]}
      size: [0.5kx + 0.5 - 8.05, 8 - 2.6]

# Two pcbs, neither mirrored from the other: each has its half's keys (where: the zone's name) and parts of its own.
# keys2 / keys3 / stab are the wider keys: the last "key" footprint on a key is the one it gets (as on ErgoCai).
# ErgoCaiLib has switches of 1u, 1.5u and 2u only, so 1.25u and 1.75u keys take the 1.5u one and 2.25u / 2.75u keys
# the 2u one (the same switch and pads; only the keycap outline on Dwgs.User is off, which is why the case draws its
# keycap openings from the points).
pcbs:
  row_stagger_left:
    outlines:
      main:
        outline: left_pcb_board
    footprints:
      keys1:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1u.kicad_mod"
        where: /^left_/
      keys2:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1.5u.kicad_mod"
        where: [left_c0_top, left_c0_home, left_c0_mods, left_c1_mods, left_c2_mods]
      keys3:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_2u.kicad_mod"
        where: [left_c0_bottom, left_c4_mods]
      diodes:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Diode-Dual.kicad_mod"
        where: /^left_/
        adjust:
          shift: [0, -8.4]
          rotate: 180
        side: back
      stab:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/STAB_MX_2u.kicad_mod"
        where: [left_c0_bottom, left_c4_mods]
      # the wired 18650, lying in the board's cut-out (outlines.left_battery_pocket) on the bottom plate, as on ErgoCai:
      # no pads, its outline on F.CrtYd, for the case's openings and the 3D view; its leads at its +y end, to
      # modules.battery-ph (units cellY)
      battery:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Battery_18650_Wired.kicad_mod"
        where: [left_c5_bottom]
        adjust:
          shift: [0.5kx + leftStrip - strip / 2, paper + cellY]
    modules:
      # ErgoCai's nRF52840 card soldered on the front by its header (the module's footprints are on F.Cu already, the
      # card's parts up), across the inner strip's top, above the stack, its USB-C up through the top wall 8.5 mm
      # left of the 18650's axis, its antenna end over the 6 key, its other end 0.5 mm inside the board's inner edge
      # (units m2*, leftStrip)
      mcu:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/ErgoCai_card_2x20/ErgoCai_card_2x20.kicad_pcb"
        where:
          ref: left_c6_num
          shift: [m2X, m2Y]
          rotate: -90
      # the card's SWD holes by the board's inner edge, under the card's end away from the antenna (units swd*)
      swd:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/SWD_1x4_P2.54mm/SWD_1x4_P2.54mm.kicad_pcb"
        where:
          ref: left_c5_bottom
          shift: [0.5kx + leftStrip - swdIn, 3ky + m2Y + swdY]
      # The stack in the inner strip, as on ErgoCai, right under the card, strip / 2 from the board's inner edge (units
      # stackGap, paper): the cell (footprints.battery) and its connector, a JST PH socket (side entry, S2B-PH-K; pin
      # 1 VBAT, pin 2 GND) on the cell's axis past its +y end, its entry toward the cell, so that the cell's plug goes
      # in from the battery opening, which goes on over the connector in the switch and middle plates (outlines
      # left_cell_end; the top plate covers it); a pouch cell's plug fits it too (units phY)
      battery-ph:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/JST_PH_P2.00mm/JST_PH_P2.00mm.kicad_pcb"
        where:
          ref: left_c5_bottom
          shift: [0.5kx + leftStrip - strip / 2, paper + phY]
      # at the top edge over the number row's 3, where the card's USB-C was: it switches the card's charger output
      # (OUT) to the nRF52840's VDDH
      power_switch:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/power_switch_right/power_switch_right.kicad_pcb"
        where:
          ref: left_c3_num
          shift: [0, top - 2.55]
      # under the card past its header's pin-1 end, by the board's inner edge (units resetX, resetY)
      reset:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "reset/reset/reset.kicad_pcb"
        where:
          ref: left_c6_num
          shift: [m2X + resetX, m2Y + resetY]
          rotate: 180
      # the screen module's marks (ErgoCai.modules screen/screen-mount) over the 18650, in the middle of the inner
      # strip, under the card: the e-paper module (e-paper/2.13inch, 30 x 68.8) or an OLED one (oled/2.23inch or
      # oled/0.96inch, 28 x 72) on four standoffs on the top plate where the marks for it are (SCR_H5-8 the
      # e-paper's, SCR_H1-4 the OLEDs'), its cable down to the socket under the stack (screen_socket); the firmware
      # finds which module is there by the e-paper's BUSY line (zmk-ergo-cai screen_detect)
      screen:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "screen/screen-mount/screen-mount.kicad_pcb"
        where:
          ref: left_c5_bottom
          shift: [0.5kx + leftStrip - strip / 2, paper]
      # the screen module's cable's socket on the front under the stack, on its axis (unit scrY)
      screen_socket:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "screen/screen-socket-pa/screen-socket-pa.kicad_pcb"
        where:
          ref: left_c5_bottom
          shift: [0.5kx + leftStrip - strip / 2, paper - scrY]
  row_stagger_right:
    outlines:
      main:
        outline: right_pcb_board
    footprints:
      keys1:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1u.kicad_mod"
        where: /^right_/
      keys2:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1.5u.kicad_mod"
        where: [right_c7_top, right_c3_mods, right_c4_mods, right_c5_mods, right_c6_mods, right_c7_mods]
      keys3:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_2u.kicad_mod"
        where: [right_c7_num, right_c6_home, right_c5_bottom, right_c0_mods]
      diodes:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Diode-Dual.kicad_mod"
        where: /^right_/
        adjust:
          shift: [0, -8.4]
          rotate: 180
        side: back
      stab:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/STAB_MX_2u.kicad_mod"
        where: [right_c7_num, right_c6_home, right_c5_bottom, right_c0_mods]
      battery:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Battery_18650_Wired.kicad_mod"
        where: [right_c0_top]
        adjust:
          shift: [-0.5kx - rightStrip + strip / 2, paper - 2ky + cellY]
    modules:
      # the left half's parts the other way round: the stack in the inner strip beside Y, the card above it, the power
      # switch at the top edge over the number row's 0; the card turned as the left half's, its antenna end 0.5 mm
      # inside the board's inner edge, its other end over the Y column, its USB-C 8.5 mm right of the 18650's axis
      # (where the left half's is in the mirror: the USB-C is in the middle of the card's back edge)
      mcu:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/ErgoCai_card_2x20/ErgoCai_card_2x20.kicad_pcb"
        where:
          ref: right_c0_top
          shift: [-0.5kx - rightStrip + m2XR, ky + m2Y]
          rotate: -90
      # the card's SWD holes by the board's inner edge, as on the left half: here under the card's antenna end, their
      # pads 8.3 mm from its keepout (units swd*)
      swd:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/SWD_1x4_P2.54mm/SWD_1x4_P2.54mm.kicad_pcb"
        where:
          ref: right_c0_top
          shift: [-0.5kx - rightStrip + swdIn, ky + m2Y + swdY]
      # the cell's connector, as on the left half
      battery-ph:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/JST_PH_P2.00mm/JST_PH_P2.00mm.kicad_pcb"
        where:
          ref: right_c0_top
          shift: [-0.5kx - rightStrip + strip / 2, paper - 2ky + phY]
      power_switch:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/power_switch_right/power_switch_right.kicad_pcb"
        # at the top edge over the number row's 0, where the card's USB-C was
        where:
          ref: right_c4_num
          shift: [0, top - 2.55]
      reset:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "reset/reset/reset.kicad_pcb"
        where:
          ref: right_c0_top
          # under the card past its header's pin-1 end, as on the left half: here toward the Y column
          shift: [-0.5kx - rightStrip + m2XR + resetX, ky + m2Y + resetY]
      screen:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "screen/screen-mount/screen-mount.kicad_pcb"
        where:
          ref: right_c0_top
          shift: [-0.5kx - rightStrip + strip / 2, paper - 2ky]
      screen_socket:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "screen/screen-socket-pa/screen-socket-pa.kicad_pcb"
        where:
          ref: right_c0_top
          shift: [-0.5kx - rightStrip + strip / 2, paper - 2ky - scrY]

# Each half's case, ErgoCai's from the bottom up: bottom 3 mm, gap 5 (the frame the board lies in, its top level with
# the board's), switchplate 5, middle 5, top 3. The studs go through gap, switchplate and middle, the screws through
# top and bottom. A case cuts by the footprints of one pcb ("<pcb>.footprints.<name>"), so the halves don't need to be
# apart for their cut-outs to stay out of each other.
cases:
  left_top:
    - what: outline
      name: left_case
      extrude: 3
    - what: outline
      name: left_screws
      extrude: 3
      operation: subtract
    - what: outline
      name: left_caps
      extrude: 3
      operation: subtract
    - what: pcb
      name: /row_stagger_left.footprints.stab/
      extrude: 3
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
    # the cell's opening, narrower than the cell (units cellTop): the plate's edges hold it down; on past its -y end to
    # the screen module's cable's socket's pins. The plate covers the cell's connector and the SWD holes
    - what: outline
      name: left_battery_top
      extrude: 3
      operation: subtract
    # the screen module's cable's socket's courtyard, 0.5 mm round it: for the plug to go in and its wires up to the
    # module, as in the switch and middle plates
    - what: pcb
      name: /row_stagger_left.modules.screen_socket.SCR_J1/
      extrude: 3
      operation: subtract
      expand: 0.5
    # the M2 screws of the screen module's four standoffs, which stand on this plate: the holes where the screen
    # socket's SCR_H marks are (ErgoCaiLib MountingMark_M2, 2.2 mm on Dwgs.User), the e-paper's (SCR_H5-8) and the
    # OLEDs' (SCR_H1-4) both, two holes 2 mm apart along the cell at each corner
    - what: pcb
      name: /row_stagger_left.modules.screen.SCR_H/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
  left_middle:
    - what: outline
      name: left_combo
      extrude: 5
    - what: outline
      name: left_caps
      extrude: 5
      operation: subtract
    - what: pcb
      name: /row_stagger_left.footprints.stab/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
    - what: pcb
      name: /row_stagger_left.footprints.battery/
      extrude: 5
      operation: subtract
      expand: 0.5
    # the cell's connector, the plug and its leads in front of it, under the top plate
    - what: outline
      name: left_cell_end
      extrude: 5
      operation: subtract
    - what: outline
      name: funnels
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_left.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    # the card's SWD holes: room for a header in them (8.5 mm tall), 2 mm round its body (F.Fab: the footprint draws no
    # courtyard, which a part that names no layers cuts by)
    - what: pcb
      name: /row_stagger_left.modules.swd/
      extrude: 5
      operation: subtract
      expand: 2
      layers: [F.Fab]
    # the card's USB-C, its top 1.31 mm into the plate (Eco1.User in the card's footprint, its shell, 0.5 round it),
    # on into its funnel (User.2, above); the card's other parts end 0.7 mm under the plate (its antenna)
    - what: pcb
      name: /row_stagger_left.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Eco1.User]
    # over the header's pins, whose tips are 0.2 mm under the plate (1.8 mm over the card): a pocket 1.5 mm deep in
    # the plate's underside, User.3 in the card's footprint (the header's pads), 0.5 round it. Through the plate it
    # would cut off the plate's piece between the USB-C's opening and the SWD holes'
    - what: pcb
      name: /row_stagger_left.modules.mcu.MCU_CARD1/
      extrude: 1.5
      operation: subtract
      expand: 0.5
      layers: [User.3]
    # The way of the M2 screws up into the screen module's standoffs on the top plate: this layer only lets them
    # through, it holds nothing. Grown by 1.5, each pair of holes cuts 0.85 mm into the cell's opening, so no wall is
    # left between them and it (the holder's opening had a waist, where grown by 1 they left a wall 0.05 mm thick, a
    # wall no printer makes, and by 1.1 a loose sliver). ErgoCai widens its middle's battery opening by 5 mm toward
    # the keys instead: there the keys' openings start 4.5 mm past the battery's, so the holes on that side cut that
    # strip into pieces, and it is taken out. Here the holes leave the keycaps' opening 1.5 mm of wall or more, so it
    # stays.
    - what: pcb
      name: /row_stagger_left.modules.screen.SCR_H/
      extrude: 5
      operation: subtract
      expand: 1.5
      layers: [Dwgs.User]
    # the screen module's cable's socket with the plug in (its courtyard, 0.5 mm round it)
    - what: pcb
      name: /row_stagger_left.modules.screen_socket.SCR_J1/
      extrude: 5
      operation: subtract
      expand: 0.5
  left_switchplate:
    - what: outline
      name: left_combo
      extrude: 5
    # the switches' plate cut-out (Eco2.User); the 2u footprints' keycap-size hole (Dwgs.User), as on ErgoCai
    - what: pcb
      name: /row_stagger_left.footprints.keys[12]/
      extrude: 5
      operation: subtract
      layers: [Eco2.User]
    - what: pcb
      name: /row_stagger_left.footprints.keys3/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    - what: pcb
      name: /row_stagger_left.footprints.stab/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    - what: pcb
      name: /row_stagger_left.footprints.battery/
      extrude: 5
      operation: subtract
      expand: 0.5
    # the cell's connector, the plug and its leads in front of it
    - what: outline
      name: left_cell_end
      extrude: 5
      operation: subtract
    - what: outline
      name: funnels
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_left.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    # the card's SWD holes: room for a header in them (8.5 mm tall), 2 mm round its body (F.Fab: the footprint draws no
    # courtyard, which a part that names no layers cuts by)
    - what: pcb
      name: /row_stagger_left.modules.swd/
      extrude: 5
      operation: subtract
      expand: 2
      layers: [F.Fab]
    # the card on its header (Dwgs.User in the card's footprint: the card's outline and its USB-C's shell, closed
    # shapes, 0.5 round them), on into its funnel (User.2, above)
    - what: pcb
      name: /row_stagger_left.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
      cut: outline
    # the power switch, with the room the lever needs: drawn on Dwgs.User in its footprint, over the whole part
    - what: pcb
      name: /row_stagger_left.modules.power_switch.BAT_SW1/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    # the screen module's cable's socket (its courtyard, 0.5 mm round it)
    - what: pcb
      name: /row_stagger_left.modules.screen_socket.SCR_J1/
      extrude: 5
      operation: subtract
      expand: 0.5
    # given back after the cuts, by the 6 key: the wall to the card's opening, 1 mm (outlines left_card_wall), and the
    # shelf over the card's end in the keycap room, the plate's top 1 mm (outlines left_card_cover)
    - what: outline
      name: left_card_wall
      extrude: 5
    - what: outline
      name: left_card_cover
      extrude: 1
      shift: [0, 0, 4]
  left_gap:
    - what: outline
      name: left_case
      extrude: 5
    - what: outline
      name: left_board
      extrude: 5
      operation: subtract
    - what: outline
      name: funnels
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_left.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    - what: outline
      name: left_studs
      extrude: 5
      operation: subtract
  left_bottom:
    - what: outline
      name: left_case
      extrude: 3
    - what: outline
      name: left_screws
      extrude: 3
      operation: subtract
    - what: outline
      name: funnels
      extrude: 3
      operation: subtract
    # the reset button's hole, under its plunger: drawn on Dwgs.User in its footprint, on the board's back
    - what: pcb
      name: /row_stagger_left.modules.reset.RESRT_SW1/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
      side: back
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_left.modules.mcu.MCU_CARD1/
      extrude: 3
      operation: subtract
      layers: [User.2]
      cut: outline
  right_top:
    - what: outline
      name: right_case
      extrude: 3
    - what: outline
      name: right_screws
      extrude: 3
      operation: subtract
    - what: outline
      name: right_caps
      extrude: 3
      operation: subtract
    - what: pcb
      name: /row_stagger_right.footprints.stab/
      extrude: 3
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
    # the cell's opening, narrower than the cell (units cellTop): the plate's edges hold it down; on past its -y end to
    # the screen module's cable's socket's pins. The plate covers the cell's connector and the SWD holes
    - what: outline
      name: right_battery_top
      extrude: 3
      operation: subtract
    # the screen module's cable's socket's courtyard, 0.5 mm round it: for the plug to go in and its wires up to the
    # module, as in the switch and middle plates
    - what: pcb
      name: /row_stagger_right.modules.screen_socket.SCR_J1/
      extrude: 3
      operation: subtract
      expand: 0.5
    - what: pcb
      name: /row_stagger_right.modules.screen.SCR_H/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
  right_middle:
    - what: outline
      name: right_combo
      extrude: 5
    - what: outline
      name: right_caps
      extrude: 5
      operation: subtract
    - what: pcb
      name: /row_stagger_right.footprints.stab/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
    - what: pcb
      name: /row_stagger_right.footprints.battery/
      extrude: 5
      operation: subtract
      expand: 0.5
    # the cell's connector, the plug and its leads in front of it, under the top plate
    - what: outline
      name: right_cell_end
      extrude: 5
      operation: subtract
    - what: outline
      name: funnels
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_right.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    # the card's SWD holes: room for a header in them (8.5 mm tall), 2 mm round its body (F.Fab: the footprint draws no
    # courtyard, which a part that names no layers cuts by)
    - what: pcb
      name: /row_stagger_right.modules.swd/
      extrude: 5
      operation: subtract
      expand: 2
      layers: [F.Fab]
    # the card's USB-C, its top 1.31 mm into the plate (Eco1.User in the card's footprint, its shell, 0.5 round it),
    # on into its funnel (User.2, above); the card's other parts end 0.7 mm under the plate (its antenna)
    - what: pcb
      name: /row_stagger_right.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Eco1.User]
    # over the header's pins, a pocket in the plate's underside, as on the left half
    - what: pcb
      name: /row_stagger_right.modules.mcu.MCU_CARD1/
      extrude: 1.5
      operation: subtract
      expand: 0.5
      layers: [User.3]
    # the M2 screws' way up into the standoffs, as on the left half
    - what: pcb
      name: /row_stagger_right.modules.screen.SCR_H/
      extrude: 5
      operation: subtract
      expand: 1.5
      layers: [Dwgs.User]
    # the screen module's cable's socket with the plug in (its courtyard, 0.5 mm round it)
    - what: pcb
      name: /row_stagger_right.modules.screen_socket.SCR_J1/
      extrude: 5
      operation: subtract
      expand: 0.5
  right_switchplate:
    - what: outline
      name: right_combo
      extrude: 5
    - what: pcb
      name: /row_stagger_right.footprints.keys[12]/
      extrude: 5
      operation: subtract
      layers: [Eco2.User]
    - what: pcb
      name: /row_stagger_right.footprints.keys3/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    - what: pcb
      name: /row_stagger_right.footprints.stab/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    - what: pcb
      name: /row_stagger_right.footprints.battery/
      extrude: 5
      operation: subtract
      expand: 0.5
    # the cell's connector, the plug and its leads in front of it
    - what: outline
      name: right_cell_end
      extrude: 5
      operation: subtract
    - what: outline
      name: funnels
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_right.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    # the card's SWD holes: room for a header in them (8.5 mm tall), 2 mm round its body (F.Fab: the footprint draws no
    # courtyard, which a part that names no layers cuts by)
    - what: pcb
      name: /row_stagger_right.modules.swd/
      extrude: 5
      operation: subtract
      expand: 2
      layers: [F.Fab]
    # the card on its header (Dwgs.User in the card's footprint: the card's outline and its USB-C's shell, closed
    # shapes, 0.5 round them), on into its funnel (User.2, above)
    - what: pcb
      name: /row_stagger_right.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
      cut: outline
    - what: pcb
      name: /row_stagger_right.modules.power_switch.BAT_SW1/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    # the screen module's cable's socket (its courtyard, 0.5 mm round it)
    - what: pcb
      name: /row_stagger_right.modules.screen_socket.SCR_J1/
      extrude: 5
      operation: subtract
      expand: 0.5
  right_gap:
    - what: outline
      name: right_case
      extrude: 5
    - what: outline
      name: right_board
      extrude: 5
      operation: subtract
    - what: outline
      name: funnels
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_right.modules.mcu.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    - what: outline
      name: right_studs
      extrude: 5
      operation: subtract
  right_bottom:
    - what: outline
      name: right_case
      extrude: 3
    - what: outline
      name: right_screws
      extrude: 3
      operation: subtract
    - what: outline
      name: funnels
      extrude: 3
      operation: subtract
    - what: pcb
      name: /row_stagger_right.modules.reset.RESRT_SW1/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
      side: back
    # the funnel in front of the card's USB-C: User.2 in the card's footprint
    - what: pcb
      name: /row_stagger_right.modules.mcu.MCU_CARD1/
      extrude: 3
      operation: subtract
      layers: [User.2]
      cut: outline

# How each half's case parts stack up round its board, from the bottom up: each part sits on the one below it, and
# the board's top is level with the top of the gap, the frame it lies in.
assemblies:
  row_stagger_left:
    stack: [left_bottom, left_gap, left_switchplate, left_middle, left_top]
    pcb:
      name: row_stagger_left
      top: left_gap
    parts:
      # the e-paper module (ErgoCai.modules e-paper/2.13inch) over the 18650 cell, on four standoffs where the screen
      # module's SCR_H5-8 marks are: its board's bottom at scrZ, on scrPost standoffs on the top plate (its top at 21)
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
  row_stagger_right:
    stack: [right_bottom, right_gap, right_switchplate, right_middle, right_top]
    pcb:
      name: row_stagger_right
      top: right_gap
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
  # each half with the 2.23 inch OLED module (ErgoCai.modules oled/2.23inch; oled/0.96inch's model is the small one)
  # in the e-paper's place, on the standoffs where the screen module's SCR_H1-4 marks are, its board's bottom at scrZ
  row_stagger_left_oled:
    stack: [left_bottom, left_gap, left_switchplate, left_middle, left_top]
    pcb:
      name: row_stagger_left
      top: left_gap
    parts:
      - &oled
        name: oled
        model: "github:shiqi-614/ErgoCai.modules/oled/2.23inch/2.23inch.glb"
        at_module: screen
        z: scrZ
  row_stagger_right_oled:
    stack: [right_bottom, right_gap, right_switchplate, right_middle, right_top]
    pcb:
      name: row_stagger_right
      top: right_gap
    parts:
      - *oled
`
};

export default RowStaggerSplit;
