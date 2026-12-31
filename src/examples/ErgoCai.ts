import {ConfigExample} from "./index";

// ErgoCai with ErgoCai's nRF52840 card (the nRF52840, the BQ24072 charger and the USB-C on it) on the board's front
// along the top edge, its parts up, soldered on by its 2x20 2.00 mm header, in place of the E73 module the first
// ErgoCai had (that example is gone: every ErgoCai board takes the card now): the board has no charger and no USB
// receptacle of its own, and the case an opening in the top wall in front of the card's USB-C, the switch plate an
// opening for the card and the middle plate one over its USB-C
const ErgoCai : ConfigExample = {
    label: "ErgoCai",
    author: "jinsongc",
    value: `
units:
  kx: u
  ky: u
  screwSize: 1.05
  studSize: 1.75
  # The inner top corner's stud (outlines._shell_mounts matrix_top_left) beside the board's inner edge, which goes
  # straight up to the top edge (outlines.board): in the 8 mm wall, 1.6 mm of the gap frame between its hexagon and the
  # board (1.64 at thumb_lower) and 2.9 mm out to the case's face. Its tent seat goes with it (outlines _tent_top_*,
  # tent_legs, _tent_pegs; assemblies tent-seat-top; unit tentReachTop). The outer top corner's (matrix_top_right)
  # the same way beside the outer edge, which goes straight up to the top edge too, from matrix_col6_row0
  topLeftStudX: -1.75kx - 1.6 - studSize
  topRightStudX: 0.8kx + 1.6 + studSize
  # the funnels through the case wall in front of the power switch (switch_funnel) and the card's USB-C (User.2 in the
  # card's footprint, drawn with these numbers: each half's case opens the one in front of its own card; the USB-C is
  # in the middle of the card's back edge, so the two halves' are each other's mirror image): half width
  # where they start, half width at the far end, and how far out the far end is. The start is as wide as the
  # switchplate's cut-outs for the two parts (the Dwgs.User rectangles in their footprints, 11.2 mm), so the
  # sides of those openings run straight on into the funnels.
  funnelNarrow: 5.6
  funnelWide: 25
  funnelDepth: 10
  # How far out from the board edge the funnels start, in every case part. The gap part is only a frame around
  # the board, and this strip of it between the board and the funnels holds the frame together.
  funnelLip: 2
  # The tenting legs (outlines _tent_*, cases *_tent_*, assemblies *_tent_*): under each half's two inner screws a
  # printed seat with two 3 mm acrylic legs on one pin, one for each angle, tentLow and tentHigh degrees. A ball
  # plunger behind each leg holds it folded flat toward the half's middle, or standing (ErgoCai.modules tent/tent.js,
  # whose numbers these repeat). By its outer edge the half stands on two bought silicone bumpers.
  tentLow: 10
  tentHigh: 15
  # The seats' height under the plate; the pin's place from a seat's screw, along the legs and under the plate; the
  # legs' width, a round end of half that round the pin, and their pin's hole; each leg's slot, beside the screw
  # (toward -y on the seat at matrix_top_left, +y on the mirrored one at thumb_lower)
  tentSeat: 8.6
  tentPivotX: 6.5
  tentPivotZ: 3.4
  tentLegW: 6
  tentLegT: 3
  tentPin: 2.2
  tentSlotLow: 6.5
  tentSlotHigh: 11.5
  # The peg printed on each seat's top, tentPeg across, in line with the screw and midway between the slots: in its
  # hole in the bottom plate (outlines._tent_pegs) it keeps the seat from turning on its one screw
  tentPeg: 4
  # The detent: the plunger's 1.5 mm ball (radius tentBall) rests on the edges of a notch in the leg's round end, the
  # folded one where the end points at the plunger and the standing one a quarter turn on. A notch is tentNotch* wide
  # each side of its middle where it meets the round end, and round, 0.05 mm wider still, so that its bottom is clear
  # of the ball; its middle is tentNotch*At from the pin. The standing one is wider, the ball up to 0.35 mm into it
  # against 0.2 mm folded: folding the leg takes more than unfolding it. Each is tentRest degrees past where the leg
  # stops, so that the ball keeps the leg there: folded, up against the plate; standing, back on its slot's end.
  tentBall: 0.75
  tentNotchFold: 0.47
  tentNotchOpen: 0.6
  tentNotchFoldAt: sqrt(tentLegW * tentLegW / 4 - tentNotchFold * tentNotchFold) + sqrt(0.1 * tentNotchFold + 0.0025)
  tentNotchOpenAt: sqrt(tentLegW * tentLegW / 4 - tentNotchOpen * tentNotchOpen) + sqrt(0.1 * tentNotchOpen + 0.0025)
  tentRest: 1
  # The bumpers (assemblies *_tent_*: tent-bumper-*), domes tentBumperD across and tentBumper high, flush with the
  # straight outer edge; the half tilts on the line through their middles
  tentBumperD: 8
  tentBumper: 2.5
  tentBumperDome: (tentBumperD * tentBumperD / 4 + tentBumper * tentBumper) / (2 * tentBumper)
  # How far each seat's pin is from that line (x 138.04 on the right half): matrix_top_left's at x -30.1;
  # thumb_lower's at -26.87 less its slot times sin 25 degrees, the seat being turned with the thumbs. From ergogen's
  # points: move them with the screws.
  tentReachTop: 168.14
  tentReachThumb: 164.91
  # A leg's length, from the pin to its foot's middle: how deep the table is under the plate there, tilted by the
  # angle and touching the bumpers' domes, less the pin's depth. Its foot is cut along the table: its -y edge (the
  # raised side's, standing) longer by the bevel, the table's slope across the leg's width (on the thumb seat, turned
  # 25 degrees, times cos 25 degrees). There the table slopes across the leg's thickness too, and the foot's edge
  # nearer the bumpers is the one on it.
  tentTopLow: tentBumper + tentBumperDome * (1 / cos(tentLow deg) - 1) + tentReachTop * tan(tentLow deg) - tentPivotZ
  tentTopHigh: tentBumper + tentBumperDome * (1 / cos(tentHigh deg) - 1) + tentReachTop * tan(tentHigh deg) - tentPivotZ
  tentThumbLow: tentBumper + tentBumperDome * (1 / cos(tentLow deg) - 1) + (tentReachThumb + (tentSlotLow - tentLegT / 2) * sin(25 deg)) * tan(tentLow deg) - tentPivotZ
  tentThumbHigh: tentBumper + tentBumperDome * (1 / cos(tentHigh deg) - 1) + (tentReachThumb + (tentSlotHigh - tentLegT / 2) * sin(25 deg)) * tan(tentHigh deg) - tentPivotZ
  tentBevelTopLow: tentLegW * tan(tentLow deg)
  tentBevelTopHigh: tentLegW * tan(tentHigh deg)
  tentBevelThumbLow: tentLegW * tan(tentLow deg) * cos(25 deg)
  tentBevelThumbHigh: tentLegW * tan(tentHigh deg) * cos(25 deg)
  # For the case that shows the legs folded: a leg laid flat is turned about its own middle, so the thumb seat's,
  # turned 25 degrees, are shifted back by the distance from their pin to that middle (from the round end to the
  # foot's long corner)
  tentMidThumbLow: (tentThumbLow + tentBevelThumbLow / 2 - tentLegW / 2) / 2
  tentMidThumbHigh: (tentThumbHigh + tentBevelThumbHigh / 2 - tentLegW / 2) / 2
  # The side tenting feet (outlines _tent_side_*, cases *_switchplate_tent_side, assemblies *_tent_side*), another
  # way to tent a half than the folding legs: two feet on its thumb side, the top foot on the straight inner wall and
  # the thumb foot on the thumbs' outer wall, so that the thumb keys stand over a foot too. Each is a printed block
  # screwed to its wall and a printed leg on a one-way ratchet on it, sawtooth teeth pressed together by a spring on the
  # leg's axle (a sleeve that an M3 screw clamps onto an insert in the block): the leg turns one way only, clicking,
  # and the table's push holds it the other. A half's two feet have the same block and the same leg (the left half's
  # mirrored). Stowed, a leg lies along the wall; turned on round, over the top, it stands on the table with the half
  # tilted tentLow or about 15 degrees (14.8) on the bumpers by its outer edge (ErgoCai.modules tent-side/side.js,
  # which solves the leg, the second tilt and the thumb foot's place, and whose numbers these repeat). Each foot's
  # pivot is on the case's face, tentSideFace out from the board's edge (outlines.expand), this far along its wall
  # from where the wall starts in ErgoCai: the straight wall's point at 1ky + 3 (ErgoCai's top left corner; here the
  # wall goes on up to topY), and the thumbs' corner by thumbs_col1_row5
  tentSideFace: 8
  tentSideTop: 24.3
  tentSideThumb: 19.29
  # The block's two M2 countersunk screws are on its pivot's line, this far from it on one side: toward the wall's
  # corner on the top foot, away from it on the thumb foot, whose block is turned over (side.js BLOCK.screws). They go
  # into M2 nuts in T-slots of the switchplate, put in before the middle layer goes on: the screw's slot, from the
  # case's face in; across it the nut's pocket, 0.3 mm wider than the nut's 4 mm across its flats and 0.3 mm more than
  # its 1.6 mm thickness. In the 5 mm plate the nut's corners point up and down, so it cannot turn; the gap layer and
  # the middle layer keep it in. The top foot's are in the switchplate's solid corner by the straight wall's top, at
  # least 3.4 mm of acrylic round them; the thumb foot's in front of the thumbs' switch holes, at least 4.4 mm.
  tentSideNear: 11
  tentSideFar: 18.8
  tentSideSlot: 2.3
  tentSideSlotDepth: 6.5
  tentSideNut: 4.3
  tentSideNutIn: 3.0
  tentSideNutOut: 4.9
  # On the pivot's other side, tentSideTab from it (the same way round as the screws), the switchplate has a tab
  # tentSideTabW wide and tentSideTabOut out of the case's face; a pocket in the block's back fits over it, 0.1 mm
  # round it and 0.2 over and under it. Should the screws' clamp let the block slip on the wall, the tab stops it
  # turning past about 1 degree (side.js TAB).
  tentSideTab: -5.5
  tentSideTabW: 3
  tentSideTabOut: 1.5
  # The battery stack on the board's inner side, its middle at [-24, stackY] from matrix_col0_row0: a wired 18650
  # (pcbs footprints.battery, ErgoCaiLib Battery_18650_Wired) and over it the screen module (the e-paper or an OLED)
  # where the marks for it are (modules.screen, ErgoCai.modules screen/screen-mount), its cable's socket beyond the
  # cell's -y end (modules.screen_socket).
  # stackDown 0: where the old holder was; the strip above the cell's end holds its connector and the card's end, the
  # rest of the card being over the keys
  stackDown: 0
  stackY: -31.5 - stackDown
  # The cell lies on the bottom plate in a cut-out of the board (outlines.battery_pocket), open to the inner edge.
  # The case is made for a cell at most cellD across and cellL long. At the board's top, 5 mm over the bottom
  # plate (the gap), the cell is pocketHalf wide each side of its axis, 0.5 mm clear; 0.25 mm clear at its ends
  cellD: 18.8
  cellL: 69.5
  pocketHalf: sqrt(cellD * cellD / 4 - (cellD / 2 - 5) * (cellD / 2 - 5)) + 0.5
  pocketLen: cellL + 0.5
  # The top plate's opening, narrower than the cell: at the plate's underside, 15 mm over the cell's bottom, the cell
  # is cellTop wide less 0.45 mm each side, so the plate's edges hold the cell down, and the screen module's
  # standoffs stand on solid plate
  cellTop: 2 * sqrt(cellD * cellD / 4 - (15 - cellD / 2) * (15 - cellD / 2)) + 0.9
  # The screen module stands on four M2 x scrPost standoffs on the top plate (its top at 21), screwed to it from
  # under through the middle layer: its board's bottom at scrZ (assemblies, at_module: screen). Its lowest part, its
  # JST PA socket with the cable's plug in (the e-paper's EP_J1: 6.2 mm under its board, at its end over the cell's -y
  # end), is then 1.0 mm over a cellD cell lying on the bottom plate (its top at 21.8)
  scrPost: 8
  scrZ: 21 + scrPost
  # The screen module's cable's socket (modules.screen_socket, ErgoCai.modules screen/screen-socket-pa: SCR_J1, a JST
  # B10B-PASK, top entry, through hole, the module's origin at its middle), on the front beyond the cell's -y end, its
  # row of pins across the cell's axis on a line scrY under the cell's middle: so the plates' opening for it (its
  # courtyard, 0.5 mm round it) is 1.85 mm of plate clear of the thumb keys' opening in the top and middle plates, 2.35
  # mm of a thumb key's cut-out in the switch plate, and 1.8 mm of the holes for the heads of the OLED standoffs' screws
  # by the cell's -y end in the middle plate (SCR_H2, SCR_H4), which nearer the cell would narrow (0.8 mm 1 mm nearer).
  # 3 mm further from the cell, beside the reset button that was there until 2026-12-25, the opening ran into the thumb
  # keys' in all three plates. Its middle scrX toward the keys from the cell's axis, its pads 0.65 mm inside the inner
  # edge and its housing 0.75 mm past it, over the case's wall. The left half's is as far toward its keys: the module's
  # place mirrors with the half (its parts don't, and need not: the socket is the same either way round). The cable goes
  # up from it through the top plate and on under the module to its socket, between its standoffs; 10 wires, flat,
  # without a twist (the socket's pin k to the module's pin 11 - k)
  scrX: 1
  scrY: 42.1
  # That opening goes on past the cell's -y end to the screen module's cable's socket, as far as its pins
  # (outlines.battery_top), where the plates' opening for the socket and the cable's way up from it is
  # (cases: /modules.screen_socket.SCR_J1/)
  cableReach: scrY
  # ErgoCai's nRF52840 card on the board's front (modules.mcu, ErgoCai.modules mcu/ErgoCai_card_2x20), along the top
  # edge from over the cell's axis across the first column: its parts up, its 2x20 2.00 mm male header (Hong Cheng
  # HC-PZ200-8.7L-2x20PZ) soldered into the board and into the card, the header's 2 mm plastic between them (the card
  # 10.0-11.0 over the case's bottom, its USB-C's top at 14.31, the pins' tips 1.8 mm over the card, at 12.8), the
  # header's holes over the first row's hot-swap sockets, its USB-C's mouth up through the top wall; the module turned a
  # quarter turn (m2R), its origin at [m2X, m2Y] from matrix_col0_row0. The left half's (mcu-left, the module not
  # mirrored) at [m2XL, m2YL], turned m2RL, so that its USB-C points up too. Both where the M.2 card's module was (its
  # card on the back, its parts down), so that the top edge stays where it was, the USB-C's mouth as far past it; this
  # card is that one turned over, end for end, so its antenna is at the other end; its USB-C is in the middle of its
  # back edge (the M.2 card's is 5.5 mm toward one end), so 5.5 mm further along the top edge than the M.2 card's,
  # toward the outer edge on the right half and toward the inner one on the left, its funnel with it: each half's
  # mirrors the other's. m2X: the right half's card's antenna end toward the cell, its keep-out (28 from the module's
  # origin) 3.25 mm inside the board's inner edge; the left half's antenna end toward the outer edge. m2Y: the M.2
  # socket's courtyard was 0.05 mm clear of the first row's hot-swap sockets' courtyards (6.8 over matrix_col0_row0);
  # the header's on the back (1.475 under the module's origin) is 4.9 mm clear of them
  m2X: -2
  m2Y: 13.2
  m2R: -90
  m2XL: -2
  m2YL: 13.2
  m2RL: 90
  # The board's top edge from its inner edge to its outer one (outlines.board): one straight line topY over
  # matrix_col0_row0, the card's USB-C's mouth (16.5 from the module's origin) 2.55 mm past it, as the E73 board's
  # USB receptacle's was, and the switch at it too; so 0.5 mm past the card's back edge (13.45 from the module's
  # origin): only the card's tongue under its USB-C and the USB-C reach past the board, over the frame round it, in
  # the switch plate's opening for the card (cases: right_switchplate); the corners' studs beside the inner and outer
  # edges (topLeftStudX, topRightStudX)
  topY: m2Y + 16.5 - 2.55
  # The power switch in the middle of the top edge, over the fourth column, where the E73 board's USB receptacle was
  # (modules.power_switch; its funnel in switch_funnel)
  swX: 3kx
  # the case's wall over that line (outlines.expand): funnelLip and 4 mm more, so that the funnels in front of the
  # switch and the card's USB-C are 4 mm deep at the case's face, as ErgoCai's first case had them (its parts on 2 mm
  # tabs of the board in its 8 mm wall)
  topWall: funnelLip + 4
  # The cell's connector (modules.battery-ph, a side-entry PH socket, its entry toward the cell) over the cell's +y
  # end: leadRoom between the cut-out's +y end and the socket's courtyard (6.79 mm in front of its pins), for the
  # plug, which stands about 2 mm out of the socket, and the leads' bend (in the switch and middle plates' opening
  # over the cell's end, outlines.cell_end; the top plate covers them). phX: 0.9 mm past the cell's axis toward the
  # inner edge, so that its courtyard is 0.28 mm clear of the card's header's (the 2x20's reaches 3 mm further along
  # the card than the 2x25's did, beside which it was on the axis). The left half's is not here: that half's card is
  # turned end for end, and its header's pin-1 end, 2 mm further out still, leaves the socket no room here
  # (modules.battery-ph-left)
  leadRoom: 3.5
  phX: -24 - 0.9
  phY: pocketLen / 2 + leadRoom + 6.79
  # The card's SWD holes (modules.swd, ErgoCai.modules mcu/SWD_1x4_P2.54mm: MCU_J1, 1x4 2.54 mm; GND, 3.3V, SWD, SWC
  # from the top) by the cell's connector on its inner side, upright, their middle level with the middle of the
  # connector's body (2.45 under its pins), the header's body 0.55 mm from the connector's: moved with it 0.9 mm toward
  # the inner edge (phX), the switchplate's opening for them (outlines.cell_end, 2.05 mm round their pads) leaves 2.5 mm
  # of acrylic round the top side foot's T-slots (3.4 before). The left half's are the right half's mirrored, in front
  # of that half's socket's entry. swdTop: the top of the opening over the cell's end for the connector, the plug and
  # the SWD holes, 2.05 mm over the top hole's pad
  swdX: phX - 5.3
  swdY: stackY + phY - 2.45
  swdTop: swdY + 3.81 + 2.05
points:
  zones:
    matrix:
      columns: 
        col0: 
          key:
            stagger: -2.5
          rows.row4.skip: true
          rows.row2.skip: true
          rows.row1:
            width: 1.5kx
            rotate: 90
            shift: [0, -0.255kx]
          rows.row3:
            width: 1.5kx
            rotate: 90
            shift: [0, 0.24kx]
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
          rows.row4.asym: clone 
        col4:
          key:  
            stagger: -2.5
        col5:
          key:
            stagger: -2.5
        col6:
          key:
            width: 1.5kx
            shift: [0.255kx, 0]
          rows:
            row4:
              width: 1kx
              shift: [0, 0]
      rows:
        row4:
        row3:
        row2:
        row1:
        row0:
    thumbs:
      anchor:
        ref: matrix_col1_row4
        shift: [-2.37kx, -2.2kx]
        rotate: 25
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
        col3:
          key.column_net: col3
          rows:  
            row5:  
              width: 2kx 
              rotate: 90 
              shift: [-0.9kx, 0.5kx] 
      rows:
        row5:

  mirror: &mirror
    ref: thumbs_col0_row5
    distance: -2kx

outlines:
  # One funnel shape (units funnelNarrow, funnelWide, funnelDepth), starting funnelLip out from the board edge in
  # front of each part: a recess in the top wall (unit topWall), 4 mm deep at the face, through every case part but
  # the top plate, as in ErgoCai's first case. The power switch's is this outline; the card's USB-C's, the same shape,
  # is User.2 in the card's footprint, so that each half's case takes its own (the cases' pcb parts)
  switch_funnel:
    # the power switch, over the fourth column (swX), at the top edge (topY)
    - what: polygon
      operation: add
      points:
        - ref: matrix_col0_row0
          shift: [swX + funnelWide, topY + funnelLip + funnelDepth]
        - ref: matrix_col0_row0
          shift: [swX + funnelNarrow, topY + funnelLip]
        - ref: matrix_col0_row0
          shift: [swX - funnelNarrow, topY + funnelLip]
        - ref: matrix_col0_row0
          shift: [swX - funnelWide, topY + funnelLip + funnelDepth]

  board:
    - what: polygon
      operation: stack
      points:
        # the top edge at topY, one straight line from the outer top corner to the inner one (unit topY)
        - ref: matrix_col6_row0
          shift: [0.8kx, topY]
        - ref: matrix_col1_row0
          shift: [-2.75kx, topY]
        - ref: matrix_col1_row0
          shift: [-2.75kx, -4.53ky]
        - ref: thumbs_col0_row5
          shift: [-0.65kx, 0.65ky]
        - ref: thumbs_col1_row5
          shift: [-0.65kx, -0.65ky]
        - ref: matrix_col6_row0
          shift: [-2.8kx, -4.7ky]
        - ref: matrix_col6_row0
          shift: [0.8kx , -4.7ky]
      fillet: 0.9
  # The keyboard board itself: the board less the battery's cut-out, from pocketHalf past the cell's axis out past
  # the inner edge. The case parts go round the whole board, so the cell lies in the gap's frame on the bottom plate.
  battery_pocket:
    - what: rectangle
      where: {ref: matrix_col0_row0, shift: [-24 + pocketHalf - 15, stackY]}
      size: [30, pocketLen]
  pcb_board:
    - name: board
    - operation: subtract
      name: battery_pocket
  # the cell's opening in the top plate (cellTop), from cableReach under the cell's middle, past its -y end to the
  # screen module's cable's socket, up to its +y end: one rectangle for the cell and the cable. The plate covers the
  # cell's connector, the plug and the SWD holes
  battery_top:
    - what: rectangle
      where: {ref: matrix_col0_row0, shift: [-24, stackY + (pocketLen / 2 - cableReach) / 2]}
      size: [cellTop, pocketLen / 2 + cableReach]
  # the switch and middle plates' opening over the cell's +y end for its connector, the plug and its leads, and the
  # SWD holes' header (units swdX, swdTop): from 1 mm into the cell's opening up to swdTop, from 2.05 mm in from the
  # SWD holes to the top plate's opening's outer edge
  cell_end:
    - what: rectangle
      where:
        ref: matrix_col0_row0
        shift: [(swdX - 2.05 - 24 + cellTop / 2) / 2, (stackY + pocketLen / 2 - 1 + swdTop) / 2]
      size: [-24 + cellTop / 2 - swdX + 2.05, swdTop - stackY - pocketLen / 2 + 1]

  # where the case parts are screwed together
  _shell_mounts:
    $params: [__what__, __radius__]
    matrix_top_right:
      what: __what__
      radius: __radius__
      where:
        ref: [matrix_col6_row0]
        shift: [topRightStudX, 1.25ky]
    matrix_top_left:
      what: __what__
      radius: __radius__
      where:
        ref: [matrix_col0_row0]
        shift: [topLeftStudX, 1.25ky]
    matrix_bottom_right:
      what: __what__
      radius: __radius__
      where:
        ref: [matrix_col6_row4]
        shift: [1.2kx, -0.84ky]
    matrix_bottom_left:
      what: __what__
      radius: __radius__
      where:
        ref: [matrix_col6_row4]
        shift: [-2.48kx, -0.9ky]
    thumb_upper:
      what: __what__
      radius: __radius__
      where:
        ref: [thumbs_col0_row5]
        shift: [-0.8kx, 0.75ky]
    thumb_lower:
      what: __what__
      radius: __radius__
      where:
        ref: [thumbs_col1_row5]
        shift: [-0.75kx, -0.77ky]
  stud_mounting:
    $extends: outlines._shell_mounts
    $args: [hexagon, studSize]
  screw_mounting:
    $extends: outlines._shell_mounts
    $args: [circle, screwSize]

  # The case's outline: the board 8 mm out, but only topWall over the top edge at topY. A part's expand applies to the
  # whole outline so far, so the two are apart: expand_body, the board less its strip above 1ky + 3 from the inner
  # edge to the outer one, 8 mm out, added to the whole board topWall out. The two top corners, where the two would
  # meet in a step, each one round corner as the case's others are (8 mm round the board's 0.9 mm), over the corner's
  # stud: a rectangle from the side wall's face 18 mm in and from 10 mm under 1ky + 3 up to the top wall's face, its
  # other corners' rounding inside the walls, so that the side walls stay straight
  expand_body:
    - name: board
    - operation: subtract
      what: polygon
      points:
        - {ref: matrix_col1_row0, shift: [-2.75kx - 1, 1ky + 3]}
        - {ref: matrix_col1_row0, shift: [-2.75kx - 1, topY + 2]}
        - {ref: matrix_col6_row0, shift: [0.8kx + 1, topY + 2]}
        - {ref: matrix_col6_row0, shift: [0.8kx + 1, 1ky + 3]}
      expand: 8
  expand:
    - name: board
      expand: topWall
    - operation: add
      name: expand_body
    - operation: add
      what: rectangle
      where:
        ref: matrix_col0_row0
        shift: [-1.75kx + 1, (1ky + 3 - 10 + topY + topWall) / 2]
      size: [18, topY + topWall - 1ky - 3 + 10]
      corner: 8.9
    - operation: add
      what: rectangle
      where:
        ref: matrix_col6_row0
        shift: [0.8kx - 1, (1ky + 3 - 10 + topY + topWall) / 2]
      size: [18, topY + topWall - 1ky - 3 + 10]
      corner: 8.9

  combo:
    - name: expand
    - operation: subtract
      name: stud_mounting

  # A tenting leg laid flat, its pin's hole where the pin is: __ref__ shifted [__sx__, __sy__] is its seat's screw (as
  # in _shell_mounts), __slot__ the leg's slot (+-y from the screw), __turn__ undoes the screw's point's turn so that
  # the leg lies along x, as it folds; __length__ from the pin to the foot's middle, __bevel__ how much longer its
  # -y edge is than its +y one (units tent*). The notches for the plunger's ball (units tentNotch*, tentRest): fold
  # where the round end points at the plunger, folded; open where the -y edge starts, which is on the plunger's side
  # standing.
  _tent_leg:
    $params: [__ref__, __sx__, __sy__, __slot__, __turn__, __length__, __bevel__]
    body:
      what: polygon
      where: {ref: __ref__, shift: [__sx__, __sy__]}
      adjust: {shift: [tentPivotX, __slot__], rotate: __turn__}
      points:
        - shift: [0, -tentLegW / 2]
        - shift: [__length__ + __bevel__ / 2, 0]
        - shift: [-(__bevel__), tentLegW]
        - shift: [-(__length__ - __bevel__ / 2), 0]
    end:
      what: circle
      where: {ref: __ref__, shift: [__sx__, __sy__]}
      adjust: {shift: [tentPivotX, __slot__], rotate: __turn__}
      radius: tentLegW / 2
    pin:
      what: circle
      operation: subtract
      where: {ref: __ref__, shift: [__sx__, __sy__]}
      adjust: {shift: [tentPivotX, __slot__], rotate: __turn__}
      radius: tentPin / 2
    fold:
      what: circle
      operation: subtract
      where: {ref: __ref__, shift: [__sx__, __sy__]}
      adjust: [{shift: [tentPivotX, __slot__], rotate: __turn__}, {orient: 180 - tentRest, shift: [tentNotchFoldAt, 0]}]
      radius: tentNotchFold + 0.05
    open:
      what: circle
      operation: subtract
      where: {ref: __ref__, shift: [__sx__, __sy__]}
      adjust: [{shift: [tentPivotX, __slot__], rotate: __turn__}, {orient: 270 + tentRest, shift: [tentNotchOpenAt, 0]}]
      radius: tentNotchOpen + 0.05
  # the right half's legs on their seats: matrix_top_left's, and thumb_lower's, turned 25 degrees with the thumbs
  _tent_top_low:
    $extends: outlines._tent_leg
    $args: [matrix_col0_row0, topLeftStudX, 1.25ky, -tentSlotLow, 0, tentTopLow, tentBevelTopLow]
  _tent_top_high:
    $extends: outlines._tent_leg
    $args: [matrix_col0_row0, topLeftStudX, 1.25ky, -tentSlotHigh, 0, tentTopHigh, tentBevelTopHigh]
  _tent_thumb_low:
    $extends: outlines._tent_leg
    $args: [thumbs_col1_row5, -0.75kx, -0.77ky, tentSlotLow, -25, tentThumbLow, tentBevelThumbLow]
  _tent_thumb_high:
    $extends: outlines._tent_leg
    $args: [thumbs_col1_row5, -0.75kx, -0.77ky, tentSlotHigh, -25, tentThumbHigh, tentBevelThumbHigh]
  # The legs to cut from the case's 3 mm acrylic, side by side, the pins' holes on a line: two of each for a keyboard
  # (the left half's are the same, turned over). From the top: matrix_top_left's low and high, thumb_lower's low and
  # high
  tent_legs:
    - what: outline
      name: _tent_top_low
      origin: [{ref: matrix_col0_row0, shift: [topLeftStudX, 1.25ky]}, {shift: [tentPivotX, -tentSlotLow]}]
    - what: outline
      name: _tent_top_high
      origin: [{ref: matrix_col0_row0, shift: [topLeftStudX, 1.25ky]}, {shift: [tentPivotX, -tentSlotHigh]}]
      where: {shift: [0, -10]}
    - what: outline
      name: _tent_thumb_low
      origin: [{ref: thumbs_col1_row5, shift: [-0.75kx, -0.77ky]}, {shift: [tentPivotX, tentSlotLow], rotate: -25}]
      where: {shift: [0, -20]}
    - what: outline
      name: _tent_thumb_high
      origin: [{ref: thumbs_col1_row5, shift: [-0.75kx, -0.77ky]}, {shift: [tentPivotX, tentSlotHigh], rotate: -25}]
      where: {shift: [0, -30]}
  # The holes in the bottom plate for the seats' pegs (unit tentPeg), 0.1 mm wider each side: matrix_top_left's, and
  # thumb_lower's, on its seat turned 25 degrees with the thumbs
  _tent_pegs:
    top:
      what: circle
      where: {ref: matrix_col0_row0, shift: [topLeftStudX, 1.25ky]}
      adjust: {shift: [0, -(tentSlotLow + tentSlotHigh) / 2]}
      radius: tentPeg / 2 + 0.1
    thumb:
      what: circle
      where: {ref: thumbs_col1_row5, shift: [-0.75kx, -0.77ky]}
      adjust: {shift: [0, (tentSlotLow + tentSlotHigh) / 2]}
      radius: tentPeg / 2 + 0.1
  # A side foot's two T-slots in the switchplate for its block's screws (units tentSide*): each the screw's slot, from
  # 1 mm outside the case's face in, and the nut's pocket across it, their corners round so that the acrylic does not
  # crack from them. The foot's wall is the board's edge from __from__ shifted [__fx__, __fy__] toward __to__ shifted
  # [__tx__, __ty__] (two points of outlines.board's edge); its pivot is __u__ along it, on the case's face, and its
  # screws tentSideNear and tentSideFar from it, back toward the wall's corner (__s__ -1) or further along (__s__ 1,
  # the block turned over)
  _tent_side_slots:
    $params: [__from__, __fx__, __fy__, __to__, __tx__, __ty__, __u__, __s__]
    slot_near:
      what: rectangle
      where: &tent_side_slots_pivot
        - {ref: __from__, shift: [__fx__, __fy__]}
        - {orient: {ref: __to__, shift: [__tx__, __ty__]}}
        - {shift: [tentSideFace, __u__]}
      adjust: {shift: [-(tentSideSlotDepth - 1) / 2, __s__ * tentSideNear]}
      size: [tentSideSlotDepth + 1, tentSideSlot]
      corner: 0.3
    nut_near:
      what: rectangle
      where: *tent_side_slots_pivot
      adjust: {shift: [-(tentSideNutIn + tentSideNutOut) / 2, __s__ * tentSideNear]}
      size: [tentSideNutOut - tentSideNutIn, tentSideNut]
      corner: 0.3
    slot_far:
      what: rectangle
      where: *tent_side_slots_pivot
      adjust: {shift: [-(tentSideSlotDepth - 1) / 2, __s__ * tentSideFar]}
      size: [tentSideSlotDepth + 1, tentSideSlot]
      corner: 0.3
    nut_far:
      what: rectangle
      where: *tent_side_slots_pivot
      adjust: {shift: [-(tentSideNutIn + tentSideNutOut) / 2, __s__ * tentSideFar]}
      size: [tentSideNutOut - tentSideNutIn, tentSideNut]
      corner: 0.3
  _tent_side_slots_top:
    $extends: outlines._tent_side_slots
    $args: &tent_side_top_args [matrix_col1_row0, -2.75kx, 1ky + 3, matrix_col1_row0, -2.75kx, -4.53ky, tentSideTop, -1]
  _tent_side_slots_thumb:
    $extends: outlines._tent_side_slots
    $args: &tent_side_thumb_args [thumbs_col1_row5, -0.65kx, -0.65ky, matrix_col6_row0, -2.8kx, -4.7ky, tentSideThumb, 1]
  # the right half's four, for its switchplate (cases *_switchplate_tent_side)
  _tent_side_nuts:
    - what: outline
      name: _tent_side_slots_top
    - what: outline
      name: _tent_side_slots_thumb
  # A side foot's tab of the switchplate, which its block's back fits over (units tentSideTab*): tentSideTab from the
  # pivot, as the screws (the template's parameters as _tent_side_slots'), from 1 mm inside the case's face (to join
  # the switchplate) out; and the right half's two
  _tent_side_tab:
    $params: [__from__, __fx__, __fy__, __to__, __tx__, __ty__, __u__, __s__]
    tab:
      what: rectangle
      where: *tent_side_slots_pivot
      adjust: {shift: [(tentSideTabOut - 1) / 2, __s__ * tentSideTab]}
      size: [tentSideTabOut + 1, tentSideTabW]
  _tent_side_tab_top:
    $extends: outlines._tent_side_tab
    $args: *tent_side_top_args
  _tent_side_tab_thumb:
    $extends: outlines._tent_side_tab
    $args: *tent_side_thumb_args
  _tent_side_tabs:
    - what: outline
      name: _tent_side_tab_top
    - what: outline
      name: _tent_side_tab_thumb

  
  
pcbs:
  ergo_cai_right: 
    outlines:
      main:
        outline: pcb_board
    footprints:
      keys1:
        what: 
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1u.kicad_mod"
        where: true
      keys2:
        what: 
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_1.5u.kicad_mod"
        where: [matrix_col0_row1, matrix_col0_row3, matrix_col6_row0, matrix_col6_row1, matrix_col6_row2, matrix_col6_row3]
      keys3:
        what: 
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/SW_MX_HS_CPG151101S11_2u.kicad_mod"
        where: [thumbs_col2_row5, thumbs_col3_row5]
      diodes:
        what: 
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Diode-Dual.kicad_mod"
        where: true
        adjust:
          shift: [0, -8.4]
          rotate: 180
        side: back
      stab: 
        what: 
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/STAB_MX_2u.kicad_mod"
        where: [thumbs_col2_row5, thumbs_col3_row5]
      # the wired 18650, lying in the board's cut-out (outlines.battery_pocket) on the bottom plate: no pads, its
      # outline on F.CrtYd, for the case's openings and the 3D view; its leads at its +y end, to modules.battery-ph
      battery:
        what:
          github:
            repo: "shiqi-614/ErgoCaiLib"
            file: "footprints/ErgoCai.pretty/Battery_18650_Wired.kicad_mod"
        where: [matrix_col0_row0]
        adjust:
          shift: [-24, stackY]
    modules:
      # the cell's connector: a JST PH socket (side entry, S2B-PH-K; pin 1 VBAT, pin 2 GND) by the cell's +y end, its
      # entry toward the cell, so that the cell's plug goes in from the battery opening, which goes on over the
      # connector in the switch and middle plates (outlines.cell_end; the top plate covers it)
      battery-ph:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/JST_PH_P2.00mm/JST_PH_P2.00mm.kicad_pcb"
        where:
          ref: [matrix_col0_row0]
          shift: [phX, stackY + phY]
          rotate: 0
        asym: source
      # The left half's, in front of its card's tongue, between it and the cell's end: there the card's header's pin-1
      # end reaches past the cell's axis, and the SWD holes are beyond it. Turned a quarter turn from the right half's,
      # its entry toward those holes, so that the plug goes in along the tongue and its leads bend round into the
      # cell's end; its pins by the header's pins 5 and 6, 16 along the card from the card module's origin ([m2XL,
      # m2YL]) and 6 under it: its courtyard 0.25 mm inside the board's edge at the cell's end, 0.75 mm clear of the
      # header's and 0.3 mm of the switch plate's opening for the tongue, all in the switch and middle plates'
      # opening over the cell's end (outlines.cell_end, the right half's mirrored)
      battery-ph-left:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/JST_PH_P2.00mm/JST_PH_P2.00mm.kicad_pcb"
        where:
          ref: [matrix_col0_row0]
          shift: [m2XL - 16, m2YL - 6]
          rotate: -90
        asym: clone
      # the card's SWD holes, by the cell's connector on its inner side (units swd*)
      swd:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/SWD_1x4_P2.54mm/SWD_1x4_P2.54mm.kicad_pcb"
        where:
          ref: [matrix_col0_row0]
          shift: [swdX, swdY]
          rotate: 0
      # the screen module over the cell: the e-paper module (ErgoCai.modules e-paper/2.13inch) or an OLED one
      # (oled/2.23inch, or oled/0.96inch), each on four M2 x scrPost standoffs on the top plate where the marks for it
      # are (screen/screen-mount: SCR_H5-8 the e-paper's, SCR_H1-4 the OLEDs'; no holes in the board), by the same
      # cable to the socket (screen_socket); the firmware finds which module is there by the e-paper's BUSY line
      # (zmk-ergo-cai screen_detect). The module (assemblies, at_module) turns with the marks
      screen:
        what: 
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "screen/screen-mount/screen-mount.kicad_pcb"
        where:
          ref: [matrix_col0_row0]
          shift: [-24, stackY]
          rotate: -0
      # the screen module's cable's socket, a JST B10B-PASK on the front beyond the cell's -y end (units scrX, scrY)
      screen_socket:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "screen/screen-socket-pa/screen-socket-pa.kicad_pcb"
        where:
          ref: [matrix_col0_row0]
          shift: [-24 + scrX, stackY - scrY]
          rotate: -0
      # the power switch over the fourth column (swX), its body 2.5 mm each side of its middle, its actuator at the
      # top edge (topY)
      power_switch:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/power_switch_right/power_switch_right.kicad_pcb"
        where:
          ref: matrix_col0_row0
          shift: [swX, topY - 2.5]
        asym: source
      power_switch-left:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "battery/power_switch_right/power_switch_right.kicad_pcb"
        where:
          ref: matrix_col0_row0
          shift: [swX, topY - 2.5]
        asym: clone
      # the joystick module, or the trackball module in its place, by the six pogo pins on its back, on the mount's
      # contact pads JOYSTICK_P1 (joystick-mount/joystick-mount.kicad_pcb: the joystick by its 6P FFC instead). Its
      # place is ergo_cai_right_trackball's trackball's too (*joystick_place): the cases cut the joystick module of
      # every board, so a move of one has to be a move of both
      joystick: 
        what: 
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "joystick/joystick-mount-pogo/joystick-mount-pogo.kicad_pcb"
        where: &joystick_place
          ref: [thumbs_col3_row5]
          # (-9, 2 mm further out than -7: the mount's courtyard 0.1 mm inside the board's edge, 2 mm further
          # from the key matrix)
          shift: [-9, -30]
          rotate: -90
        asym: source
      # ErgoCai's nRF52840 card soldered on the front by its header (the module's footprints are on F.Cu already, the
      # card's parts up); its USB-C up through the top wall (units m2*)
      mcu:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/ErgoCai_card_2x20/ErgoCai_card_2x20.kicad_pcb"
        where:
          ref: matrix_col0_row0
          shift: [m2X, m2Y]
          rotate: m2R
        asym: source
      # the left half's: the same module (a mirror image would need a mirrored card), turned so that its USB-C points
      # up too; there its antenna end is toward the outer edge
      mcu-left:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "mcu/ErgoCai_card_2x20/ErgoCai_card_2x20.kicad_pcb"
        where:
          ref: matrix_col0_row0
          shift: [m2XL, m2YL]
          rotate: m2RL
        asym: clone
      # The reset button (ErgoCai.modules reset/reset: RESRT_SW1, on the back) under the card past its header's pin-1
      # end (RESET is the header's pin 5), away from the card's antenna end: its middle 19.5 along the card and 8.3
      # over the card module's origin ([m2X, m2Y]), 4.25 mm past pin 1 and 8.4 mm over it: its pads 3 mm clear of the
      # header's and 2.35 mm of the top edge; its plunger over the hole in the bottom plate (cases). It was on the
      # board's neck by the cell's -y end until 2026-12-25, beside the screen module's cable's socket, in the way to the
      # thumb keys
      reset:
        what: 
          github: 
            repo: "shiqi-614/ErgoCai.modules"
            file: "reset/reset/reset.kicad_pcb"
        where: 
          ref: [matrix_col0_row0]
          shift: [17.5, 21.5]
          rotate: 180
        asym: source
      # The left half's by its card's header's pin-1 end too, where the right half's is by its header: on that half
      # the card is turned end for end (m2RL), its pin-1 end by the battery's socket (modules.battery-ph-left, in front
      # of the tongue, where this button was until the 2x20 header) and the SWD pads; its middle 19.5 along the card and
      # 8.3 over the card module's origin ([m2XL, m2YL]), as the right half's, but turned half a turn from it, so that
      # its RESET pads are the two toward the header's pin 5
      reset-left:
        what: 
          github: 
            repo: "shiqi-614/ErgoCai.modules"
            file: "reset/reset/reset.kicad_pcb"
        where: 
          ref: [matrix_col0_row0]
          shift: [m2XL - 19.5, m2YL + 8.3]
          rotate: 0
        asym: clone
  ergo_cai_left:
    mirror:
      from: ergo_cai_right
  # The right half with the trackball on the keyboard board itself (ErgoCai.modules trackball/PMW3610): the sensor
  # flat on its back, its lens up through the board, in the pogo mount's place, no module board and no pogo pins;
  # its ball seat snaps under the case's top layer as the pogo modules' cartridges do, so the case is the joystick's
  ergo_cai_right_trackball:
    $extends: pcbs.ergo_cai_right
    modules:
      joystick:
        what:
          github:
            repo: "shiqi-614/ErgoCai.modules"
            file: "trackball/PMW3610/PMW3610.kicad_pcb"
        # in the mount's place, turned half a turn from it, as the pogo trackball module is on it
        where:
          <<: *joystick_place
          rotate: 90

cases:  
  right_top:
    - what: outline
      name: expand
      extrude: 3
    - what: outline
      name: screw_mounting
      extrude: 3
      operation: subtract
    - what: pcb
      name: /footprints.keys/
      extrude: 3
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
      asym: source
    # the cell's opening, narrower than the cell (units cellTop): the plate's edges hold it down; on past its -y end
    # to the screen module's cable's socket (unit cableReach). The plate covers the cell's connector and the SWD holes
    # (MCU_J1, 8.5 mm tall, in the switch and middle plates' opening)
    - what: outline
      name: battery_top
      extrude: 3
      operation: subtract
    # the screen module's cable's socket's courtyard, 0.5 mm round it: for the plug to go in and its wires up to the
    # module, as in the switch and middle plates
    - what: pcb
      name: /modules.screen_socket.SCR_J1/
      extrude: 3
      operation: subtract
      expand: 0.5
    - what: pcb
      # the pogo mount's courtyard, for the joystick or the trackball read from above (right_top_side opens it further
      # for the side-read trackball, as right_middle_side and right_switchplate_side do the middle and switch plates)
      name: /modules.joystick/
      extrude: 3
      operation: subtract
      expand: 1.5
    - what: pcb
      name: /footprints.stab/
      expand: 0.5
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
    # the screen module's four M2 standoffs, screwed to the plate from under: their screws' holes, where the screen
    # socket's SCR_H marks are (ErgoCaiLib MountingMark_M2, 2.2 mm on Dwgs.User), the e-paper's (SCR_H5-8) and the
    # OLEDs' (SCR_H1-4) both: two holes 2 mm apart along the cell at each corner, one for each kind of module
    - what: pcb
      name: /modules.screen.SCR_H/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]

  right_middle:
    - what: outline
      name: combo
      extrude: 5
    - what: pcb
      name: /footprints.keys/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
    - what: pcb
      name: /footprints.stab/
      extrude: 5
      expand: 0.5
      operation: subtract
      layers: [Dwgs.User]
    - what: pcb
      name: /footprints.battery/
      extrude: 5
      operation: subtract
      expand: 0.5
    - what: pcb
      name: /footprints.battery/
      extrude: 5
      operation: subtract
      expand: 0.5
      shift: [5, 0, 0]
    # the cell's connector, the plug and its leads in front of it, and the SWD holes' header, under the top plate
    - what: outline
      name: cell_end
      extrude: 5
      operation: subtract
    # 1 mm wider than right_top's: the edge of right_top's opening is the ledge the joystick retainer's hooks
    # catch under (ErgoCai.modules joystick/Alpsalpine-pogo/retainer)
    - what: pcb
      name: /modules.joystick/
      extrude: 5
      operation: subtract
      expand: 2.5
    - what: outline
      name: switch_funnel
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint, each half's where its card is (a
    # mirrored case takes the footprints that match where they are)
    - what: pcb
      name: /modules.mcu(-left)?.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    # the card's USB-C, its top 1.31 mm into the plate (Eco1.User in the card's footprint, its shell, 0.5 round it),
    # on into its funnel (User.2, above); the card's other parts end 0.7 mm under the plate (its antenna)
    - what: pcb
      name: /modules.mcu(-left)?.MCU_CARD1/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Eco1.User]
    # over the header's pins, whose tips are 0.2 mm under the plate (1.8 mm over the card): a pocket 1.5 mm deep in
    # the plate's underside, User.3 in the card's footprint (the header's pads), 0.5 round it. Through the plate it
    # would leave a 1.4 mm strip between it and the keys' opening, the left half's tab at the header's end hanging on it
    - what: pcb
      name: /modules.mcu(-left)?.MCU_CARD1/
      extrude: 1.5
      operation: subtract
      expand: 0.5
      layers: [User.3]
    # room for the heads of the screws that hold the screen module's standoffs to the top plate
    - what: pcb
      expand: 1
      name: /modules.screen.SCR_H/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    # the screen module's cable's socket with the plug in (its courtyard, 0.5 mm round it)
    - what: pcb
      name: /modules.screen_socket.SCR_J1/
      extrude: 5
      operation: subtract
      expand: 0.5

  right_switchplate:
    - what: outline
      name: combo
      extrude: 5
    # the switches' plate cut-out, drawn on Eco2.User in their footprints: the 14 mm square, and room for the two
    # latches, which reach 0.5 mm past it
    - what: pcb
      name: /footprints.keys[12]/
      extrude: 5
      operation: subtract
      layers: [Eco2.User]
    - what: pcb
      name: /footprints.keys3/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    - what: pcb
      name: /footprints.stab/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    - what: pcb
      name: /footprints.battery/
      extrude: 5
      operation: subtract
      expand: 0.5
    # the cell's connector, the plug and its leads in front of it, and the SWD holes' header
    - what: outline
      name: cell_end
      extrude: 5
      operation: subtract
    - what: pcb
      name: /modules.joystick/
      extrude: 5
      operation: subtract
      expand: 1.5
    - what: outline
      name: switch_funnel
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint, each half's where its card is (a
    # mirrored case takes the footprints that match where they are)
    - what: pcb
      name: /modules.mcu(-left)?.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    # the card on its header (Dwgs.User in the card's footprint: the card's outline and its USB-C's shell, closed
    # shapes, 0.5 round them), on into its funnel (User.2, above)
    - what: pcb
      name: /modules.mcu(-left)?.MCU_CARD1/
      extrude: 5
      operation: subtract
      expand: 0.5
      layers: [Dwgs.User]
      cut: outline
    # the power switch, with the room the lever needs: drawn on Dwgs.User in its footprint, over the whole part
    - what: pcb
      name: /modules.power_switch(-left)?.BAT_SW1/
      extrude: 5
      operation: subtract
      layers: [Dwgs.User]
    # the screen module's cable's socket (its courtyard, 0.5 mm round it)
    - what: pcb
      name: /modules.screen_socket.SCR_J1/
      extrude: 5
      operation: subtract
      expand: 0.5

  right_gap: 
    - what: outline
      name: expand
      extrude: 5
    - what: outline
      name: board
      extrude: 5
      operation: subtract
    - what: outline
      name: switch_funnel
      extrude: 5
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint, each half's where its card is (a
    # mirrored case takes the footprints that match where they are)
    - what: pcb
      name: /modules.mcu(-left)?.MCU_CARD1/
      extrude: 5
      operation: subtract
      layers: [User.2]
      cut: outline
    - what: outline
      name: stud_mounting
      extrude: 5
      operation: subtract

  right_bottom:
    - what: outline
      name: expand
      extrude: 3
    - what: outline
      name: screw_mounting
      extrude: 3
      operation: subtract
    - what: outline
      name: switch_funnel
      extrude: 3
      operation: subtract
    # the funnel in front of the card's USB-C: User.2 in the card's footprint, each half's where its card is (a
    # mirrored case takes the footprints that match where they are)
    - what: pcb
      name: /modules.mcu(-left)?.MCU_CARD1/
      extrude: 3
      operation: subtract
      layers: [User.2]
      cut: outline
    # the reset button's hole, under its plunger: drawn on Dwgs.User in its footprint, on the board's back, so it
    # goes where the module does
    - what: pcb
      name: /modules.reset(-left)?.RESRT_SW1/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
      side: back
    # the tenting seats' pegs
    - what: outline
      name: _tent_pegs
      extrude: 3
      operation: subtract

  # The same case for the side-read trackball (ErgoCai.modules trackball/PMW3610-side-pogo) on the mount: each layer
  # the joystick's, opened further round the mount's User.1 outline (the side module's board and ball seat)
  right_top_side:
    - what: case
      name: right_top
    - what: pcb
      name: /modules.joystick/
      extrude: 3
      operation: subtract
      expand: 1.5
      layers: [User.1]
      cut: outline
  right_middle_side:
    - what: case
      name: right_middle
    - what: pcb
      name: /modules.joystick/
      extrude: 5
      operation: subtract
      expand: 2.5
      layers: [User.1]
      cut: outline
  right_switchplate_side:
    - what: case
      name: right_switchplate
    - what: pcb
      name: /modules.joystick/
      extrude: 5
      operation: subtract
      expand: 1.5
      layers: [User.1]
      cut: outline

  left_top:
    mirror:
      from: right_top

  left_middle:
    mirror:
      from: right_middle

  left_switchplate:
    mirror:
      from: right_switchplate

  left_gap:
    mirror:
      from: right_gap

  left_bottom:
    mirror:
      from: right_bottom

  # The tenting legs under the bottom plate, folded, for the tent assemblies: each leg (outlines._tent_*) laid flat,
  # turned on its edge and along its slot (rotate, about the leg's middle), and shifted so that its hole is on its
  # seat's pin (units tent*). All four lie toward the half's middle, the pins tentLegW / 2 over the case's bottom.
  right_tent_folded:
    - what: outline
      name: _tent_top_low
      extrude: tentLegT
      rotate: [90, 0, 0]
      shift: [0, tentLegT / 2, tentLegW / 2]
    - what: outline
      name: _tent_top_high
      extrude: tentLegT
      rotate: [90, 0, 0]
      shift: [0, tentLegT / 2, tentLegW / 2]
    - what: outline
      name: _tent_thumb_low
      extrude: tentLegT
      rotate: [90, 0, 25]
      shift: [-tentMidThumbLow * (1 - cos(25 deg)) - tentLegT / 2 * sin(25 deg), tentLegT / 2 * cos(25 deg) + tentMidThumbLow * sin(25 deg), tentLegW / 2]
    - what: outline
      name: _tent_thumb_high
      extrude: tentLegT
      rotate: [90, 0, 25]
      shift: [-tentMidThumbHigh * (1 - cos(25 deg)) - tentLegT / 2 * sin(25 deg), tentLegT / 2 * cos(25 deg) + tentMidThumbHigh * sin(25 deg), tentLegW / 2]
  left_tent_folded:
    mirror:
      from: right_tent_folded

  # The switchplates with the side feet's T-slots and tabs (outlines._tent_side_nuts, _tent_side_tabs), for the
  # *_tent_side assemblies: each half's switchplate less its slots, with its tabs; and the side trackball's
  # (right_switchplate_side) so, for that module with the feet. (The left one is not a mirror of the right one: a
  # mirrored case would take right_switchplate, a case part, unmirrored.)
  _right_tent_side_slots:
    - what: outline
      name: _tent_side_nuts
      extrude: 5
  _left_tent_side_slots:
    mirror:
      from: _right_tent_side_slots
  _right_tent_side_tabs:
    - what: outline
      name: _tent_side_tabs
      extrude: 5
  _left_tent_side_tabs:
    mirror:
      from: _right_tent_side_tabs
  right_switchplate_tent_side:
    - what: case
      name: right_switchplate
    - what: case
      name: _right_tent_side_slots
      operation: subtract
    - what: case
      name: _right_tent_side_tabs
  right_switchplate_side_tent_side:
    - what: case
      name: right_switchplate_side
    - what: case
      name: _right_tent_side_slots
      operation: subtract
    - what: case
      name: _right_tent_side_tabs
  left_switchplate_tent_side:
    - what: case
      name: left_switchplate
    - what: case
      name: _left_tent_side_slots
      operation: subtract
    - what: case
      name: _left_tent_side_tabs

# How the case parts stack up around each board, from the bottom up, for the 3D board preview: each part sits on
# the one below it, and the board's top is level with the top of the gap, the frame it lies in.
# The right half takes one of three modules on its pogo mount, all on the same keyboard board (the firmware finds
# which one is there: zmk-ergo-cai pogo_detect): an assembly for each, to look at and to print the case it needs.
#   ergocai_right                 the joystick (and its retainer)
#   ergocai_right_trackball       the trackball read from above (its ball cup), in the joystick's case
#   ergocai_right_side_trackball  the trackball read from the side, in the right_*_side case layers
# and one with the trackball on the keyboard board itself, a board of its own (ergo_cai_right_trackball):
#   ergocai_right_trackball_board the trackball read from above, its sensor on the keyboard board, its seat in the
#                                 joystick's case
# Either half's screen socket takes the e-paper module or an OLED one, by the same cable (the firmware finds which:
# zmk-ergo-cai screen_detect). The others have the e-paper, these two the 2.23 inch OLED:
#   ergocai_right_oled            the right half with the joystick, as ergocai_right
#   ergocai_left_oled             the left half
assemblies:
  ergocai_right:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate, right_middle, right_top]
    pcb:
      name: ergo_cai_right
      top: right_gap
    # the e-paper module (ErgoCai.modules e-paper/2.13inch, exported from KiCad with its models) over the 18650 cell,
    # on four M2 x scrPost standoffs where screen-mount's SCR_H5-8 marks are: its board's bottom at scrZ, the
    # standoffs on the top plate (its top at 21), screwed to it from under through the middle layer. Its lowest part,
    # its PA socket EP_J1 with the cable's plug in, 6.2 mm under the board, is then 1.0 mm over a cellD cell lying on
    # the bottom plate (its top at 21.8)
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
      # the joystick module (ErgoCai.modules joystick/Alpsalpine-pogo, exported from KiCad with its models) on the
      # joystick mount: its board's bottom 3.8 mm over the pcb's top
      - name: joystick
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/Alpsalpine-pogo.glb"
        at_module: joystick
        # turned half a turn on the mount: its pogo pins to the pads at x -11, by the thumb
        rotate: 180
        # the retainer's spacers hold the board 3.8 mm over the pcb, so the pins work at 3.8 mm: the pcb's top at 8
        z: 11.8
      # the printed retainer: its frame and base screwed together through the joystick module's corners, one
      # cartridge that snaps into the case by a hook at each end (ErgoCai.modules joystick/Alpsalpine-pogo/retainer);
      # the frame's feet on the module board's top, the base (spacers, the post under the stick) under it
      - name: retainer
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/retainer/retainer.glb"
        at_module: joystick
        # turned half a turn on the mount: its pogo pins to the pads at x -11, by the thumb
        rotate: 180
        z: 13.4
  ergocai_right_trackball:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate, right_middle, right_top]
    pcb:
      name: ergo_cai_right
      top: right_gap
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
      # the trackball module (ErgoCai.modules trackball/PMW3610-pogo) with its ball cup and 20 mm ball, turned half a
      # turn as the joystick is, its board on the cup's base 3.8 mm over the pcb
      - name: trackball
        model: "github:shiqi-614/ErgoCai.modules/trackball/PMW3610-pogo/PMW3610-pogo.glb"
        at_module: joystick
        rotate: 180
        z: 11.8
  ergocai_right_side_trackball:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate_side, right_middle_side, right_top_side]
    pcb:
      name: ergo_cai_right
      top: right_gap
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
      # the side-read trackball module (ErgoCai.modules trackball/PMW3610-side-pogo, its cartridge and sensor board in
      # its model) as it is on the mount, not turned: its board's bottom at 11.8, on the base's 3.8 mm spacers
      - name: side-trackball
        model: "github:shiqi-614/ErgoCai.modules/trackball/PMW3610-side-pogo/PMW3610-side-pogo.glb"
        at_module: joystick
        z: 11.8
  ergocai_right_trackball_board:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate, right_middle, right_top]
    pcb:
      name: ergo_cai_right_trackball
      top: right_gap
    # the ball seat (TB_CUP1, its model with the ball) is the board's own footprint: nothing more to add
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
  ergocai_right_oled:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate, right_middle, right_top]
    pcb:
      name: ergo_cai_right
      top: right_gap
    # the OLED module (ErgoCai.modules oled/2.23inch, exported from KiCad with its models; oled/0.96inch's model is
    # the small one) on four M2 x scrPost standoffs where screen-mount's SCR_H1-4 marks are, its board's bottom at
    # scrZ, as the e-paper's is
    parts:
      - &oled
        name: oled
        model: "github:shiqi-614/ErgoCai.modules/oled/2.23inch/2.23inch.glb"
        at_module: screen
        z: scrZ
      - name: joystick
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/Alpsalpine-pogo.glb"
        at_module: joystick
        rotate: 180
        z: 11.8
      - name: retainer
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/retainer/retainer.glb"
        at_module: joystick
        rotate: 180
        z: 13.4
  ergocai_left:
    stack: [left_bottom, {name: left_gap, z: 3}, left_switchplate, left_middle, left_top]
    pcb:
      name: ergo_cai_left
      top: left_gap
    # the e-paper module (ErgoCai.modules e-paper/2.13inch, exported from KiCad with its models) over the 18650 cell,
    # on four M2 x scrPost standoffs where screen-mount's SCR_H5-8 marks are: its board's bottom at scrZ, the
    # standoffs on the top plate (its top at 21), screwed to it from under through the middle layer. Its lowest part,
    # its PA socket EP_J1 with the cable's plug in, 6.2 mm under the board, is then 1.0 mm over a cellD cell lying on
    # the bottom plate (its top at 21.8)
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
  ergocai_left_oled:
    stack: [left_bottom, {name: left_gap, z: 3}, left_switchplate, left_middle, left_top]
    pcb:
      name: ergo_cai_left
      top: left_gap
    parts:
      - *oled
  # Each half with the tenting legs folded (cases *_tent_folded): the seats under the inner screws, the bumpers by
  # the outer edge. The case of legs hangs under the bottom plate, its bottom that far under the plate's underside
  # (z 0).
  ergocai_right_tent_folded:
    stack:
      - {name: right_tent_folded, z: -(tentPivotZ + tentLegW / 2)}
      - {name: right_bottom, z: 0}
      - {name: right_gap, z: 3}
      - right_switchplate
      - right_middle
      - right_top
    pcb:
      name: ergo_cai_right
      top: right_gap
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
      - name: joystick
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/Alpsalpine-pogo.glb"
        at_module: joystick
        rotate: 180
        z: 11.8
      - name: retainer
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/retainer/retainer.glb"
        at_module: joystick
        rotate: 180
        z: 13.4
      # the tenting legs' printed seats (ErgoCai.modules tent/tent.js) under the case's screws, their tops on the
      # bottom plate's underside; the bumpers flush with the straight outer edge (0.8kx past matrix_col6_row0 and the
      # case's 8 mm), each 6.3 mm from the outer screw beside it, clear of its head
      - name: tent-seat-top
        model: "github:shiqi-614/ErgoCai.modules/tent/seat.glb"
        where: {ref: matrix_col0_row0, shift: [topLeftStudX, 1.25ky]}
      - name: tent-seat-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent/seat-mirrored.glb"
        where: {ref: thumbs_col1_row5, shift: [-0.75kx, -0.77ky]}
      - name: tent-bumper-top
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, 1.25ky - 6.25]}
      - name: tent-bumper-bottom
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, -4.7ky + 3.6]}
  ergocai_left_tent_folded:
    stack:
      - {name: left_tent_folded, z: -(tentPivotZ + tentLegW / 2)}
      - {name: left_bottom, z: 0}
      - {name: left_gap, z: 3}
      - left_switchplate
      - left_middle
      - left_top
    pcb:
      name: ergo_cai_left
      top: left_gap
    parts:
      - name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
      # the left half's seats: the mirror images of the right half's, which are the other seat turned a half turn
      - name: tent-seat-top
        model: "github:shiqi-614/ErgoCai.modules/tent/seat-mirrored.glb"
        where: {ref: mirror_matrix_col0_row0, shift: [topLeftStudX, 1.25ky]}
        rotate: 180
      - name: tent-seat-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent/seat.glb"
        where: {ref: mirror_thumbs_col1_row5, shift: [-0.75kx, -0.77ky]}
        rotate: 180
      - name: tent-bumper-top
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: mirror_matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, 1.25ky - 6.25]}
      - name: tent-bumper-bottom
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: mirror_matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, -4.7ky + 3.6]}
  # Each half with the side tenting feet (ErgoCai.modules tent-side/side.js) on its thumb side, its switchplate with
  # their T-slots and tabs (cases *_switchplate_tent_side): stowed; and turned on round to tentLow and about
  # 15 degrees (_10, _15), the leg's model turned to each foot's gear angle for that tilt (leg-<angle>.glb), as
  # ergogen turns a part about z only. The case stays level here, and the legs reach down to where the table is with
  # the half tilted that much on the bumpers by its outer edge. The two feet have the same block, the thumb foot's
  # turned over (block-turned.glb, with its screws where they are on that foot, its axle and spring), and
  # the same leg. A foot's models are drawn with x into the case and y along its wall toward the corner it is measured
  # from, so each goes at its pivot (as outlines._tent_side_slots: the wall's corner, turned along the wall, shifted
  # out to the case's face and along) turned 180 degrees.
  ergocai_right_tent_side:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate_tent_side, right_middle, right_top]
    pcb:
      name: ergo_cai_right
      top: right_gap
    parts:
      - &tent_side_right_epaper
        name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
      - &tent_side_right_joystick
        name: joystick
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/Alpsalpine-pogo.glb"
        at_module: joystick
        rotate: 180
        z: 11.8
      - &tent_side_right_retainer
        name: retainer
        model: "github:shiqi-614/ErgoCai.modules/joystick/Alpsalpine-pogo/retainer/retainer.glb"
        at_module: joystick
        rotate: 180
        z: 13.4
      # the feet's blocks and legs, where their pivots are on the case's face
      - &tent_side_right_block_top
        name: tent-side-block-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/block.glb"
        where: &tent_side_right_top
          - {ref: matrix_col1_row0, shift: [-2.75kx, 1ky + 3]}
          - {orient: {ref: matrix_col1_row0, shift: [-2.75kx, -4.53ky]}}
          - {shift: [tentSideFace, tentSideTop]}
        rotate: 180
      - &tent_side_right_block_thumb
        name: tent-side-block-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/block-turned.glb"
        where: &tent_side_right_thumb
          - {ref: thumbs_col1_row5, shift: [-0.65kx, -0.65ky]}
          - {orient: {ref: matrix_col6_row0, shift: [-2.8kx, -4.7ky]}}
          - {shift: [tentSideFace, tentSideThumb]}
        rotate: 180
      - name: tent-side-leg-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-0.glb"
        where: *tent_side_right_top
        rotate: 180
      - name: tent-side-leg-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-0.glb"
        where: *tent_side_right_thumb
        rotate: 180
      # the bumpers by the outer edge, as in the tent assemblies; and by the inner edge two more, which the half
      # stands on with the feet stowed: flush with the straight wall, and by the thumbs, clear of the case's screws
      # and the tent seats' peg holes in the bottom plate
      - &tent_side_right_bumper_top
        name: tent-bumper-top
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, 1.25ky - 6.25]}
      - &tent_side_right_bumper_bottom
        name: tent-bumper-bottom
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, -4.7ky + 3.6]}
      - &tent_side_right_side_bumper_top
        name: tent-side-bumper-top
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: matrix_col0_row0, shift: [-1.75kx - tentSideFace + tentBumperD / 2, 6.5]}
      - &tent_side_right_side_bumper_thumb
        name: tent-side-bumper-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: matrix_col0_row0, shift: [-20, -131.5]}
  ergocai_right_tent_side_10:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate_tent_side, right_middle, right_top]
    pcb:
      name: ergo_cai_right
      top: right_gap
    parts:
      - *tent_side_right_epaper
      - *tent_side_right_joystick
      - *tent_side_right_retainer
      - *tent_side_right_block_top
      - *tent_side_right_block_thumb
      - name: tent-side-leg-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-140.glb"
        where: *tent_side_right_top
        rotate: 180
      - name: tent-side-leg-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-140.glb"
        where: *tent_side_right_thumb
        rotate: 180
      - *tent_side_right_bumper_top
      - *tent_side_right_bumper_bottom
      - *tent_side_right_side_bumper_top
      - *tent_side_right_side_bumper_thumb
  ergocai_right_tent_side_15:
    stack: [right_bottom, {name: right_gap, z: 3}, right_switchplate_tent_side, right_middle, right_top]
    pcb:
      name: ergo_cai_right
      top: right_gap
    parts:
      - *tent_side_right_epaper
      - *tent_side_right_joystick
      - *tent_side_right_retainer
      - *tent_side_right_block_top
      - *tent_side_right_block_thumb
      - name: tent-side-leg-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-110.glb"
        where: *tent_side_right_top
        rotate: 180
      - name: tent-side-leg-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-120.glb"
        where: *tent_side_right_thumb
        rotate: 180
      - *tent_side_right_bumper_top
      - *tent_side_right_bumper_bottom
      - *tent_side_right_side_bumper_top
      - *tent_side_right_side_bumper_thumb
  ergocai_left_tent_side:
    stack: [left_bottom, {name: left_gap, z: 3}, left_switchplate_tent_side, left_middle, left_top]
    pcb:
      name: ergo_cai_left
      top: left_gap
    parts:
      - &tent_side_left_epaper
        name: e-paper
        model: "github:shiqi-614/ErgoCai.modules/e-paper/2.13inch/2.13inch.glb"
        at_module: screen
        z: scrZ
      # the feet's blocks and legs, where their pivots are on the case's face (the right half's mirror images)
      - &tent_side_left_block_top
        name: tent-side-block-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/block-left.glb"
        where: &tent_side_left_top
          - {ref: mirror_matrix_col1_row0, shift: [-2.75kx, 1ky + 3]}
          - {orient: {ref: mirror_matrix_col1_row0, shift: [-2.75kx, -4.53ky]}}
          - {shift: [tentSideFace, tentSideTop]}
        rotate: 180
      - &tent_side_left_block_thumb
        name: tent-side-block-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/block-turned-left.glb"
        where: &tent_side_left_thumb
          - {ref: mirror_thumbs_col1_row5, shift: [-0.65kx, -0.65ky]}
          - {orient: {ref: mirror_matrix_col6_row0, shift: [-2.8kx, -4.7ky]}}
          - {shift: [tentSideFace, tentSideThumb]}
        rotate: 180
      - name: tent-side-leg-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-0-left.glb"
        where: *tent_side_left_top
        rotate: 180
      - name: tent-side-leg-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-0-left.glb"
        where: *tent_side_left_thumb
        rotate: 180
      # the bumpers by the outer edge, as in the tent assemblies; and by the inner edge two more, which the half
      # stands on with the feet stowed: flush with the straight wall, and by the thumbs, clear of the case's screws
      # and the tent seats' peg holes in the bottom plate
      - &tent_side_left_bumper_top
        name: tent-bumper-top
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: mirror_matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, 1.25ky - 6.25]}
      - &tent_side_left_bumper_bottom
        name: tent-bumper-bottom
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: mirror_matrix_col6_row0, shift: [0.8kx + 8 - tentBumperD / 2, -4.7ky + 3.6]}
      - &tent_side_left_side_bumper_top
        name: tent-side-bumper-top
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: mirror_matrix_col0_row0, shift: [-1.75kx - tentSideFace + tentBumperD / 2, 6.5]}
      - &tent_side_left_side_bumper_thumb
        name: tent-side-bumper-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent/bumper.glb"
        where: {ref: mirror_matrix_col0_row0, shift: [-20, -131.5]}
  ergocai_left_tent_side_10:
    stack: [left_bottom, {name: left_gap, z: 3}, left_switchplate_tent_side, left_middle, left_top]
    pcb:
      name: ergo_cai_left
      top: left_gap
    parts:
      - *tent_side_left_epaper
      - *tent_side_left_block_top
      - *tent_side_left_block_thumb
      - name: tent-side-leg-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-140-left.glb"
        where: *tent_side_left_top
        rotate: 180
      - name: tent-side-leg-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-140-left.glb"
        where: *tent_side_left_thumb
        rotate: 180
      - *tent_side_left_bumper_top
      - *tent_side_left_bumper_bottom
      - *tent_side_left_side_bumper_top
      - *tent_side_left_side_bumper_thumb
  ergocai_left_tent_side_15:
    stack: [left_bottom, {name: left_gap, z: 3}, left_switchplate_tent_side, left_middle, left_top]
    pcb:
      name: ergo_cai_left
      top: left_gap
    parts:
      - *tent_side_left_epaper
      - *tent_side_left_block_top
      - *tent_side_left_block_thumb
      - name: tent-side-leg-top
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-110-left.glb"
        where: *tent_side_left_top
        rotate: 180
      - name: tent-side-leg-thumb
        model: "github:shiqi-614/ErgoCai.modules/tent-side/leg-120-left.glb"
        where: *tent_side_left_thumb
        rotate: 180
      - *tent_side_left_bumper_top
      - *tent_side_left_bumper_bottom
      - *tent_side_left_side_bumper_top
      - *tent_side_left_side_bumper_thumb
`
};

export default ErgoCai;
