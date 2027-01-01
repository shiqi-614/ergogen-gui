import {expect, it} from "vitest";
import yaml from "js-yaml";
import {fieldOf, locateField, moveInStack, addMirror, addZone, deleteMirror, deleteZone, deleteUnit, unitEntries, unitMentions, addAssemblyPart, assemblyLines, deletePcb, entryLines, pcbReferences, findKeySite, findRowSite, splitShift, deleteColumn, deleteRow, insertEntry, keyMentions, nextName, addOutline, caseLines, caseReferences, deleteCase, insertIntoStack, removeFromStack, mirrorCaseLines, stacksWith, addPcbOutline, appendEntry, appendListItem, appendOutline, applyEdits, deleteEntry, deleteListItem, deleteOutline, deleteOutlinePart, findAnchorShift, findChildShift, findChildValue, findItemSites, findPartSites, findShift, findSite, findValue, findWhereList, findLineValue, findListValues, formatLength, insertPolygonPoint, moveListItem, nudge, outlineReferences, parseLength, partLines, pcbOutlines, plateLines, removePolygonPoint, EditSite} from "./layoutEdit";

const config = `points:
  zones:
    matrix:
      columns:
        col0:
          key:
            stagger: -2.5 # keep me
          rows.row4.skip: true
        col1:
        col2:
          key.stagger: 3
        col3:
          rows.row4.asym: clone
        col4:
          key:
            width: 1.5kx
      rows:
        row0:
`;

const write = (col: string, attr: 'stagger' | 'spread' | 'splay', value: string) => {
    const site = findSite(config, 'matrix', col, attr);
    if (typeof site === 'string') throw new Error(site);
    return applyEdits(config, [{site, value}]);
};

it('replaces a nested value and keeps its comment', () => {
    expect((findSite(config, 'matrix', 'col0', 'stagger') as EditSite).raw).toBe('-2.5');
    expect(write('col0', 'stagger', '1.5')).toContain('            stagger: 1.5 # keep me\n');
});

it('replaces a dotted value', () => {
    expect(write('col2', 'stagger', '4')).toContain('          key.stagger: 4\n');
});

it('adds a value to an empty column', () => {
    expect(write('col1', 'spread', '20')).toContain('        col1:\n          key.spread: 20\n        col2:');
});

it('adds a value to a column without a key map', () => {
    expect(write('col3', 'splay', '-5')).toContain('        col3:\n          key.splay: -5\n          rows.row4.asym: clone');
});

it('adds a value into an existing key map', () => {
    expect(write('col4', 'stagger', '2')).toContain('          key:\n            stagger: 2\n            width: 1.5kx');
});

it('changes nothing else', () => {
    const out = write('col0', 'stagger', '-2.5');
    expect(out).toBe(config);
});

it('explains what it cannot edit', () => {
    expect(findSite(config, 'thumbs', 'col0', 'stagger')).toMatch(/not a plain map/);
    expect(findSite(config, 'matrix', 'col9', 'stagger')).toMatch(/not written out/);
    expect(findSite('points: [', 'matrix', 'col0', 'stagger')).toMatch(/YAML errors/);
});

const zones = `points:
  zones:
    matrix:
      columns:
        col0:
    thumbs:
      anchor:
        ref: matrix_col1_row4
        shift: [-2.37kx, -2.2kx] # move me
        rotate: 25
      columns:
        col0:
    extra:
      anchor:
        ref: matrix_col0_row0
      columns:
        col0:
`;

it('writes into an existing anchor shift and keeps its comment', () => {
    const anchor = findAnchorShift(zones, 'thumbs');
    if (typeof anchor === 'string') throw new Error(anchor);
    expect(anchor.raw).toEqual(['-2.37kx', '-2.2kx']);
    expect(applyEdits(zones, anchor.edits('-2kx', '-3kx'))).toContain('        shift: [-2kx, -3kx] # move me\n');
});

it('adds a shift to an anchor, or an anchor to a zone', () => {
    const extra = findAnchorShift(zones, 'extra');
    const matrix = findAnchorShift(zones, 'matrix');
    if (typeof extra === 'string' || typeof matrix === 'string') throw new Error('no anchor');
    expect(applyEdits(zones, extra.edits('1', '2'))).toContain('      anchor:\n        shift: [1, 2]\n        ref: matrix_col0_row0');
    expect(applyEdits(zones, matrix.edits('1', '2'))).toContain('    matrix:\n      anchor.shift: [1, 2]\n      columns:');
});

it('reads and writes lengths in their units', () => {
    const units = {kx: 19, u: 19};
    const length = parseLength('-2.37kx', units);
    expect(length).toEqual({mm: -2.37 * 19, unit: 'kx', scale: 19});
    expect(formatLength(-38, length)).toBe('-2kx');
    expect(parseLength('u', units)).toEqual({mm: 19, unit: 'u', scale: 19});
    expect(parseLength('2.5', units)).toEqual({mm: 2.5});
    expect(parseLength('u + 2', units)).toBeNull();
    expect(formatLength(1.234)).toBe('1.23');
});

const outlines = `outlines:
  board:
    - what: polygon
      points:
        - ref: matrix_col1_row0
          shift: [-9.5 + 25, 1ky + 14] # first
        - ref: matrix_col1_row0
  holes:
    a:
      what: circle
      where: &pos1
        ref: [matrix_col0_row0]
        shift: [-1.55kx, 1ky]
  studs:
    - what: hexagon
      where:
        <<: *pos1
      radius: 2
`;

it('finds a polygon point shift, or adds one', () => {
    const first = findShift(outlines, ['outlines', 'board', 0, 'points', 0]);
    const second = findShift(outlines, ['outlines', 'board', 0, 'points', 1]);
    if (typeof first === 'string' || typeof second === 'string') throw new Error('no shift');
    expect(first.raw).toEqual(['-9.5 + 25', '1ky + 14']);
    expect(applyEdits(outlines, first.edits('-9.5 + 26', '1ky + 15'))).toContain('shift: [-9.5 + 26, 1ky + 15] # first');
    expect(applyEdits(outlines, second.edits('1', '2'))).toContain('        - shift: [1, 2]\n          ref: matrix_col1_row0\n');
});

it('follows a merge to the anchor it shares', () => {
    const merged = findShift(outlines, ['outlines', 'studs', 0, 'where']);
    if (typeof merged === 'string') throw new Error(merged);
    expect(merged.raw).toEqual(['-1.55kx', '1ky']);
    expect(applyEdits(outlines, merged.edits('-1.6kx', '1ky'))).toContain('      where: &pos1\n        ref: [matrix_col0_row0]\n        shift: [-1.6kx, 1ky]');
});

it('nudges a coordinate and keeps how it is written', () => {
    const units = {kx: 19, ky: 19};
    expect(nudge('12', 1.5, units)).toBe('13.5');
    expect(nudge('0.8kx', 1.9, units)).toBe('0.9kx');
    expect(nudge('0.8kx', 1, units)).toBe('0.85kx');
    expect(nudge('0.8kx', 1, units, true)).toBe('0.8kx + 1');
    expect(nudge('1ky + 12', 1.5, units)).toBe('1ky + 13.5');
    expect(nudge('0 - 25', -2, units)).toBe('0 - 27');
    expect(nudge('1ky + 2', -3, units)).toBe('1ky - 1');
    expect(nudge(undefined, -2.5, units)).toBe('-2.5');
    expect(nudge('2 * kx', 1, units)).toBe('2 * kx + 1');
});

it('adds a new polygon outline after the last one', () => {
    const config = `points:\n  zones: {}\noutlines:\n  board:\n    - what: polygon\n      points:\n        - ref: a\n\npcbs:\n  x: 1\n`;
    const out = addOutline(config, 'cut', [{ref: 'a', shift: ['1', '2']}, {ref: 'b', shift: ['-3', '4.5']}]);
    expect(out).toBe(`points:\n  zones: {}\noutlines:\n  board:\n    - what: polygon\n      points:\n        - ref: a\n`
        + `  cut:\n    - what: polygon\n      points:\n        - ref: a\n          shift: [1, 2]\n        - ref: b\n          shift: [-3, 4.5]\n`
        + `\npcbs:\n  x: 1\n`);
    expect(() => addOutline(config, 'board', [])).toThrow(/already/);
    expect(() => addOutline(config, 'no good', [])).toThrow(/can't be/);
});

it('starts an outlines section when there is none', () => {
    expect(addOutline('points: {}', 'cut', [{ref: 'a', shift: ['0', '0']}]))
        .toBe('points: {}\noutlines:\n  cut:\n    - what: polygon\n      points:\n        - ref: a\n          shift: [0, 0]\n');
});

it('adds the outline before trailing lines of spaces', () => {
    const config = `outlines:\n  board:\n    - what: circle\n  \n\npcbs: {}\n`;
    expect(addOutline(config, 'cut', [{ref: 'a', shift: ['0', '0']}]))
        .toBe(`outlines:\n  board:\n    - what: circle\n  cut:\n    - what: polygon\n      points:\n        - ref: a\n          shift: [0, 0]\n  \n\npcbs: {}\n`);
});

it('keeps six decimals for a snapped point', () => {
    const units = {kx: 19};
    expect(nudge('3', 0.123456789, units, true)).toBe('3.123457');
    expect(nudge('1ky + 2', 0.1 + 0.2, {ky: 19}, true)).toBe('1ky + 2.3');
    expect(nudge('0.8kx', 1 / 3, units, true)).toBe('0.8kx + 0.333333');
});

const parts = `outlines:
  board:
    - what: polygon # outer
      operation: stack
      points:
        - ref: a
      fillet: 0.9
  holes:
    left:
      what: circle
      radius: 2
`;

it('finds the settings of each outline part, or where to add them', () => {
    const board = findPartSites(parts, 'board');
    const holes = findPartSites(parts, 'holes');
    if (typeof board === 'string' || typeof holes === 'string') throw new Error('no parts');
    expect(board.map(p => [p.key, p.what])).toEqual([[0, 'polygon']]);
    const {fillet, expand, operation} = board[0].sites as Record<string, EditSite>;
    expect([fillet.raw, operation.raw, expand.raw]).toEqual(['0.9', 'stack', undefined]);
    expect(applyEdits(parts, [{site: expand, value: '2'}, {site: fillet, value: '1.5'}]))
        .toContain('    - what: polygon # outer\n      expand: 2\n      operation: stack\n      points:\n        - ref: a\n      fillet: 1.5\n');
    expect(holes.map(p => [p.key, p.what])).toEqual([['left', 'circle']]);
    expect(applyEdits(parts, [{site: holes[0].sites.operation as EditSite, value: 'subtract'}]))
        .toContain('      what: circle\n      operation: subtract\n      radius: 2');
});

const polygon = `outlines:
  board:
    - what: polygon
      points:
        - ref: a
          shift: [0, 1]
        - ref: b # second
          shift: [2, 3]
      fillet: 1
`;

it('inserts and removes polygon points as whole list items', () => {
    const path = ['outlines', 'board', 0, 'points'];
    expect(insertPolygonPoint(polygon, path, 1, {ref: 'c', shift: ['4', '5']}))
        .toContain('          shift: [0, 1]\n        - ref: c\n          shift: [4, 5]\n        - ref: b # second\n');
    expect(insertPolygonPoint(polygon, path, 2, {ref: 'c', shift: ['4', '5']}))
        .toContain('          shift: [2, 3]\n        - ref: c\n          shift: [4, 5]\n      fillet: 1\n');
    expect(removePolygonPoint(polygon, path, 0)).toContain('      points:\n        - ref: b # second\n          shift: [2, 3]\n      fillet: 1\n');
    expect(removePolygonPoint(polygon, path, 1)).toContain('          shift: [0, 1]\n      fillet: 1\n');
});

it('writes a plate template for one half of a split board', () => {
    expect(appendOutline('points: {}\n', 'plate', plateLines(14, false))).toContain("      where: '/^(?!mirror_)/'\n      size: [1kx, 1ky]");
});

it('writes a plate template', () => {
    expect(appendOutline('points: {}\n', 'plate', plateLines(14))).toBe('points: {}\noutlines:\n  plate:\n'
        + '    - what: rectangle\n      where: true\n      size: [1kx, 1ky]\n      bound: true\n'
        + '    - what: rectangle\n      where: true\n      size: 14\n      operation: subtract\n');
});

const used = `outlines:
  cut:
    - what: polygon
      points:
        - ref: a
  holes:
    a:
      what: circle
      where: &pos1
        ref: a
    b:
      what: circle
      where: *pos1
  board:
    - what: outline
      name: cut
      operation: subtract
    - what: rectangle
      size: 2
pcbs:
  main:
    outlines:
      edge:
        outline: cut
      other:
        outline: board
cases:
  top:
    - what: outline
      name: board
    - what: outline
      name: cut
      operation: subtract
`;

it('finds where an outline is used', () => {
    expect(outlineReferences(used, 'cut').map(r => r.label)).toEqual(['outlines.board.0', 'pcbs.main.outlines.edge', 'cases.top.1']);
});

it('deletes an outline, with or without what uses it', () => {
    const alone = deleteOutline(used, 'cut', false);
    expect(alone).not.toContain('  cut:\n');
    expect(alone).toContain('      name: cut\n');
    const all = deleteOutline(used, 'cut', true);
    expect(all).toBe(`outlines:
  holes:
    a:
      what: circle
      where: &pos1
        ref: a
    b:
      what: circle
      where: *pos1
  board:
    - what: rectangle
      size: 2
pcbs:
  main:
    outlines:
      other:
        outline: board
cases:
  top:
    - what: outline
      name: board
`);
});

it('deletes a part, but not one whose anchor is still used', () => {
    expect(deleteOutlinePart(used, 'board', 1)).toContain('      operation: subtract\npcbs:');
    expect(deleteOutlinePart(used, 'holes', 'b')).toContain('        ref: a\n  board:');
    expect(() => deleteOutlinePart(used, 'holes', 'a')).toThrow(/&pos1/);
    expect(() => deleteOutline(used, 'holes', true)).not.toThrow();
});

it('deletes a copy that writes an anchor again, but not the anchor an alias takes', () => {
    const copied = `pcbs:
  right:
    modules:
      joystick:
        where: &place
          ref: [a]
          shift: [-9, -30]
  trackball:
    modules:
      joystick:
        where:
          <<: *place
          rotate: 90
  copy:
    modules:
      joystick:
        where: &place
          ref: [a]
          shift: [-9, -30]
`;
    expect(deletePcb(copied, 'copy')).not.toContain('copy:');
    expect(() => deletePcb(copied, 'right')).toThrow(/&place/);
});

const pcbConfig = `pcbs:
  right:
    footprints:
      hole:
        what: x
        where: &pos
          ref: a
          shift: [1, 2]
    modules:
      usb:
        what:
          github:
            repo: "r"
            file: "usb.kicad_pcb"
        where:
          ref: [a]
          shift: [0, 16]

cases: {}
`;

it('adds a part after the last one, as a shift from a key', () => {
    const out = appendEntry(pcbConfig, ['pcbs', 'right', 'modules'], 'joystick', partLines('r', 'joy.kicad_pcb', 'b', ['3', '-4']));
    expect(out).toContain(`          shift: [0, 16]
      joystick:
        what:
          github:
            repo: "r"
            file: "joy.kicad_pcb"
        where:
          ref: b
          shift: [3, -4]

cases: {}`);
    expect(() => appendEntry(pcbConfig, ['pcbs', 'right', 'modules'], 'usb', [])).toThrow(/already/);
    expect(() => appendEntry(pcbConfig, ['pcbs', 'left', 'modules'], 'x', [])).toThrow(/no pcbs.left.modules/);
});

it('deletes an entry', () => {
    expect(deleteEntry(pcbConfig, ['pcbs', 'right', 'modules'], 'usb')).toContain('    modules:\n\ncases: {}');
    expect(() => deleteEntry(pcbConfig, ['pcbs', 'right', 'footprints'], 'hole')).not.toThrow();
});

const footprints = `pcbs:
  right:
    footprints:
      diodes:
        what: x
        where: true
        adjust:
          shift: [0, -8.4]
          rotate: 180
        side: back
      stab:
        what: y
        where: [thumbs_col2_row5, thumbs_col3_row5] # two keys
      led:
        what: z
        where: matrix_col0_row0
        adjust.rotate: 90
`;
const fp = (name: string) => ['pcbs', 'right', 'footprints', name];

it('finds or adds the adjust of a footprint, nested or dotted', () => {
    const shift = findChildShift(footprints, fp('diodes'), 'adjust');
    if (typeof shift === 'string') throw new Error(shift);
    expect(shift.raw).toEqual(['0', '-8.4']);
    const ledShift = findChildShift(footprints, fp('led'), 'adjust');
    if (typeof ledShift === 'string') throw new Error(ledShift);
    expect(applyEdits(footprints, ledShift.edits('1', '2'))).toContain('      led:\n        adjust.shift: [1, 2]\n        what: z');
    expect((findChildValue(footprints, fp('led'), 'adjust', 'rotate') as EditSite).raw).toBe('90');
    expect((findChildValue(footprints, fp('diodes'), 'adjust', 'rotate') as EditSite).raw).toBe('180');
    expect(applyEdits(footprints, [{site: findChildValue(footprints, fp('stab'), 'adjust', 'rotate') as EditSite, value: '5'}]))
        .toContain('      stab:\n        adjust.rotate: 5\n        what: y');
    expect((findValue(footprints, fp('diodes'), 'side') as EditSite).raw).toBe('back');
});

it('reads and rewrites the keys a footprint is on', () => {
    const stab = findWhereList(footprints, fp('stab'));
    const led = findWhereList(footprints, fp('led'));
    if (typeof stab === 'string' || typeof led === 'string') throw new Error('no list');
    expect(stab.names).toEqual(['thumbs_col2_row5', 'thumbs_col3_row5']);
    expect(applyEdits(footprints, [{site: stab.site, value: '[thumbs_col2_row5]'}])).toContain('        where: [thumbs_col2_row5] # two keys\n');
    expect(led.names).toEqual(['matrix_col0_row0']);
    // where: true picks its keys in the run: no names, and a list written over it
    const diodes = findWhereList(footprints, fp('diodes'));
    if (typeof diodes === 'string') throw new Error(diodes);
    expect(diodes.names).toBeNull();
    expect(applyEdits(footprints, [{site: diodes.site, value: '[a, b]'}])).toContain('      diodes:\n        what: x\n        where: [a, b]\n        adjust:');
    const block = 'pcbs:\n  right:\n    footprints:\n      k:\n        where:\n          - /x/\n          - y\n        what: x\n';
    const fromBlock = findWhereList(block, fp('k'));
    if (typeof fromBlock === 'string') throw new Error(fromBlock);
    expect(applyEdits(block, [{site: fromBlock.site, value: '[a]'}])).toBe('pcbs:\n  right:\n    footprints:\n      k:\n        where: [a]\n        what: x\n');
});

const boards = `pcbs:
  right:
    outlines:
      main:
        outline: board
    footprints:
      a: {}
  bare:
    footprints:
      a: {}
  empty:
    outlines:
    footprints: {}
`;

it('reads, adds and removes the outlines of a pcb', () => {
    expect(pcbOutlines(boards, 'right')).toEqual([{key: 'main', outline: 'board'}]);
    expect(pcbOutlines(boards, 'bare')).toEqual([]);
    expect(addPcbOutline(boards, 'right', 'cut')).toContain('      main:\n        outline: board\n      cut:\n        outline: cut\n    footprints:');
    expect(addPcbOutline(addPcbOutline(boards, 'right', 'cut'), 'right', 'cut')).toContain('      cut_2:\n        outline: cut\n');
    expect(addPcbOutline(boards, 'bare', 'board')).toContain('  bare:\n    outlines:\n      board:\n        outline: board\n    footprints:');
    expect(addPcbOutline(boards, 'empty', 'board')).toContain('  empty:\n    outlines:\n      board:\n        outline: board\n    footprints: {}');
    expect(deleteEntry(boards, ['pcbs', 'right', 'outlines'], 'main')).toContain('    outlines:\n    footprints:');
});

const caseConfig = `cases:
  top:
    - what: outline
      name: expand
      extrude: 3
    # the keys' holes
    - what: pcb
      name: /footprints.keys/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
    - what: outline
      name: cut
      operation: subtract
  middle:
    - what: outline
      name: combo
`;
const top = ['cases', 'top'];

it('finds the settings of case parts, lists included', () => {
    const parts = findItemSites(caseConfig, top, ['name', 'extrude', 'layers', 'operation'] as const);
    if (typeof parts === 'string') throw new Error(parts);
    expect(parts.map(p => [p.key, p.what, (p.sites.name as EditSite).raw])).toEqual([[0, 'outline', 'expand'], [1, 'pcb', '/footprints.keys/'], [2, 'outline', 'cut']]);
    expect((parts[1].sites.layers as EditSite).raw).toBe('[Dwgs.User]');
    expect(applyEdits(caseConfig, [{site: parts[2].sites.extrude as EditSite, value: '5'}])).toContain('    - what: outline\n      extrude: 5\n      name: cut');
});

it('moves a case part up or down, its comment with it', () => {
    const up = moveListItem(caseConfig, top, 1, -1);
    expect(up).toContain(`  top:
    # the keys' holes
    - what: pcb
      name: /footprints.keys/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
    - what: outline
      name: expand
      extrude: 3
    - what: outline
      name: cut`);
    const down = moveListItem(caseConfig, top, 1, 1);
    expect(down).toContain(`      extrude: 3
    - what: outline
      name: cut
      operation: subtract
    # the keys' holes
    - what: pcb
      name: /footprints.keys/
      extrude: 3
      operation: subtract
      layers: [Dwgs.User]
  middle:`);
    expect(moveListItem(caseConfig, top, 0, -1)).toBe(caseConfig);
    expect(moveListItem(moveListItem(caseConfig, top, 1, 1), top, 2, -1)).toBe(caseConfig);
});

it('deletes a case part with its comment, and adds one at the end', () => {
    expect(deleteListItem(caseConfig, top, 1)).toContain('      extrude: 3\n    - what: outline\n      name: cut');
    expect(deleteListItem(caseConfig, top, 1)).not.toContain('keys');
    expect(appendListItem(caseConfig, top, ['what: outline', 'name: board', 'extrude: 2', 'operation: subtract']))
        .toContain('      operation: subtract\n    - what: outline\n      name: board\n      extrude: 2\n      operation: subtract\n  middle:');
});

const cases = `cases:
  right_top:
    - what: outline
      name: expand
      extrude: 3
    # the keys' holes
    - what: pcb
      name: /footprints.keys/
      operation: subtract
  right_lid:
    - what: case
      name: right_top
    - what: outline
      name: cut
      operation: subtract
  left_top:
    mirror:
      from: right_top

assemblies:
  right:
    stack: [right_bottom, {name: right_top, gap: 1}, right_lid]
  left:
    stack: [left_bottom, left_top]
`;

it("copies a case's parts, comments and all", () => {
    expect(caseLines(cases, 'right_top')).toEqual(['- what: outline', '  name: expand', '  extrude: 3', "# the keys' holes",
        '- what: pcb', '  name: /footprints.keys/', '  operation: subtract']);
    const added = appendEntry(cases, ['cases'], 'right_copy', caseLines(cases, 'right_top'));
    expect(added).toContain("  right_copy:\n    - what: outline\n      name: expand\n      extrude: 3\n    # the keys' holes\n    - what: pcb");
    expect(appendEntry(cases, ['cases'], 'left_copy', mirrorCaseLines('right_copy'))).toContain('  left_copy:\n    mirror:\n      from: right_copy\n');
});

it('finds and changes the stacks a case is in', () => {
    expect(stacksWith(cases, 'right_top')).toEqual([{assembly: 'right', index: 1}]);
    expect(insertIntoStack(cases, 'right', 'right_mid', 2)).toContain('stack: [right_bottom, {name: right_top, gap: 1}, right_mid, right_lid]');
    expect(insertIntoStack(cases, 'left', 'left_mid', 9)).toContain('stack: [left_bottom, left_top, left_mid]');
});

it('says what uses a case, and deletes it with them', () => {
    expect(caseReferences(cases, 'right_top')).toEqual({mirrors: ['left_top'], stacks: ['right'], parts: ['right_lid.0']});
    const out = deleteCase(cases, 'right_top');
    expect(out).toBe(`cases:
  right_lid:
    - what: outline
      name: cut
      operation: subtract

assemblies:
  right:
    stack: [right_bottom, right_lid]
  left:
    stack: [left_bottom]
`);
    expect(deleteCase(cases, 'right_top', false)).toContain('  left_top:\n    mirror:\n      from: right_top');
});

const ZONE = `points:
  zones:
    matrix:
      columns:
        col0:
          key.stagger: 1
          rows.row1.skip: true
        # the middle one
        col1:
          rows:
            row1:
              width: 2
        col2:
          rows.row0.skip: true
          rows:
            row1.skip: true
            row0.width: 2
      rows:
        row0:
        row1:
outlines:
  board:
    - what: rectangle
      where: matrix_col1_row1
`;

it('adds a column before or after another, comments staying with theirs', () => {
    const before = insertEntry(ZONE, ['points', 'zones', 'matrix', 'columns'], 'col3', ['key.stagger: 0'], 'col1', false);
    expect(before).toContain('          rows.row1.skip: true\n        col3:\n          key.stagger: 0\n        # the middle one\n        col1:');
    const after = insertEntry(ZONE, ['points', 'zones', 'matrix', 'columns'], 'col3', [], 'col2', true);
    expect(Object.keys((yaml.load(after) as any).points.zones.matrix.columns)).toEqual(['col0', 'col1', 'col2', 'col3']);
    const row = insertEntry(ZONE, ['points', 'zones', 'matrix', 'rows'], 'row2', [], 'row1', true);
    expect(Object.keys((yaml.load(row) as any).points.zones.matrix.rows)).toEqual(['row0', 'row1', 'row2']);
    expect(nextName(['col0', 'col1', 'col2'], 'col')).toBe('col3');
    expect(nextName(['left', 'right'], 'col')).toBe('col2');
});

it('deletes a column, and a row with what each column sets for it', () => {
    const noCol = yaml.load(deleteColumn(ZONE, 'matrix', 'col1')) as any;
    expect(Object.keys(noCol.points.zones.matrix.columns)).toEqual(['col0', 'col2']);
    const noRow = yaml.load(deleteRow(ZONE, 'matrix', 'row1')) as any;
    const columns = noRow.points.zones.matrix.columns;
    expect(Object.keys(noRow.points.zones.matrix.rows)).toEqual(['row0']);
    expect(columns.col0).toEqual({'key.stagger': 1});
    expect(columns.col1).toBeNull();
    expect(columns.col2).toEqual({'rows.row0.skip': true, rows: {'row0.width': 2}});
    expect(() => deleteRow(deleteRow(ZONE, 'matrix', 'row1'), 'matrix', 'row0')).toThrow(/only row/);
    expect(keyMentions(ZONE, ['matrix_col1_row1'])).toEqual(['24: where: matrix_col1_row1']);
    expect(keyMentions(ZONE, ['matrix_col1_row0'])).toEqual([]);
});

it("finds and adds a key's own settings, however its rows are written", () => {
    const value = (attr: Parameters<typeof findKeySite>[4], col: string, row: string) => {
        const site = findKeySite(ZONE, 'matrix', col, row, attr);
        if (typeof site === 'string') throw new Error(site);
        return site;
    };
    // written: dotted in the column, in a nested rows map, dotted in a nested rows map
    expect(value('skip', 'col0', 'row1').raw).toBe('true');
    expect(value('width', 'col1', 'row1').raw).toBe('2');
    expect(value('skip', 'col2', 'row1').raw).toBe('true');
    expect(value('skip', 'col2', 'row0').raw).toBe('true');
    // added next to what the key sets, else in its column's rows, else to the column
    const load = (site: EditSite, v: string) => (yaml.load(applyEdits(ZONE, [{site, value: v}])) as any).points.zones.matrix.columns;
    expect(load(value('height', 'col1', 'row1'), '3').col1.rows.row1).toEqual({height: 3, width: 2});
    expect(load(value('width', 'col2', 'row0'), '3').col2.rows['row0.width']).toBe(3);
    expect(load(value('rotate', 'col2', 'row1'), '9').col2.rows['row1.rotate']).toBe(9);
    expect(load(value('shift', 'col0', 'row0'), '[1, 2]').col0['rows.row0.shift']).toEqual([1, 2]);
    const shift = findKeySite('points:\n  zones:\n    z:\n      columns:\n        c:\n          rows.r:\n            shift: [0, -0.2kx]\n',
        'z', 'c', 'r', 'shift') as EditSite;
    expect(splitShift(shift.raw)).toEqual(['0', '-0.2kx']);
    expect(findKeySite('points:\n  zones:\n    z:\n      columns:\n        c:\n', 'z', 'c', 'r', 'skip')).toMatchObject({start: expect.any(Number)});
});

const NETS = `points:
  zones:
    left:
      columns:
        c0:
          rows:
            top: {width: 1.5kx - 1, shift: [0.25kx, 0]}
            home: { width: 2 }
            num:  # the number row
        c3:
          key.column_net: P5
          rows.mods.skip: true
        c6:
          rows:
            num: {row_net: mods, column_net: c5}
      rows:
        mods:
        bottom.shift: [1, 0]
        home.shift: [2, 0]
        num:
`;

it('writes the nets of a key, a column and a row where they are written, a line on its own row', () => {
    const edit = (site: EditSite | string, value: string) => {
        if (typeof site === 'string') throw new Error(site);
        return applyEdits(NETS, [{site, value}]);
    };
    const key = (col: string, row: string, net: 'row_net' | 'column_net') => findKeySite(NETS, 'left', col, row, net);
    // in the key's own map on one line, changed in place or added to it
    expect((key('c6', 'num', 'column_net') as EditSite).raw).toBe('c5');
    expect(edit(key('c6', 'num', 'column_net'), 'c3')).toBe(NETS.replace('column_net: c5}', 'column_net: c3}'));
    expect(edit(key('c0', 'top', 'column_net'), 'c6')).toContain('top: {width: 1.5kx - 1, shift: [0.25kx, 0], column_net: c6}\n');
    expect(edit(key('c0', 'home', 'row_net'), 'r')).toContain('home: { width: 2, row_net: r }\n');
    // under a row with nothing set yet, its comment staying
    expect(edit(key('c0', 'num', 'row_net'), 'r')).toContain('            num:  # the number row\n              row_net: r\n');
    // a column's, in front of what it sets
    expect((findSite(NETS, 'left', 'c3', 'column_net') as EditSite).raw).toBe('P5');
    expect(edit(findSite(NETS, 'left', 'c6', 'column_net'), 'c6')).toContain('        c6:\n          key.column_net: c6\n          rows:\n');
    // a zone's row: under its empty line, or with its dotted lines, so that the rows keep their order
    const mods = yaml.load(edit(findRowSite(NETS, 'left', 'mods', 'row_net'), 'm')) as any;
    expect(mods.points.zones.left.rows.mods).toEqual({row_net: 'm'});
    const home = edit(findRowSite(NETS, 'left', 'home', 'row_net'), 'h');
    expect(home).toContain('        bottom.shift: [1, 0]\n        home.row_net: h\n        home.shift: [2, 0]\n');
    expect((findRowSite(home, 'left', 'home', 'row_net') as EditSite).raw).toBe('h');
    expect(findRowSite(NETS, 'right', 'home', 'row_net')).toMatch(/not a plain map/);
});

const BOARDS = `pcbs:
  right:
    # its edge
    outlines:
      main:
        outline: board
  left:
    mirror:
      from: right
  other:
    outlines: {}
assemblies:
  a_right:
    stack: [x]
    pcb:
      name: right
      top: x
  a_left:
    stack: [y]
    pcb: left
  a_other:
    stack: []
    pcb: other
`;

it('copies a pcb, and deletes one with its mirror and their assemblies', () => {
    expect(entryLines(BOARDS, 'pcbs', 'right')).toEqual(['# its edge', 'outlines:', '  main:', '    outline: board']);
    expect(pcbReferences(BOARDS, 'right')).toEqual({mirrors: ['left'], assemblies: ['a_right', 'a_left']});
    const left = yaml.load(deletePcb(BOARDS, 'right')) as any;
    expect(Object.keys(left.pcbs)).toEqual(['other']);
    expect(Object.keys(left.assemblies)).toEqual(['a_other']);
    expect(assemblyLines(['b', 'c'], 'right', 'c')).toEqual(['stack: [b, c]', 'pcb:', '  name: right', '  top: c']);
    expect(assemblyLines([], 'right')).toEqual(['stack: []', 'pcb: right']);
    const lines = assemblyLines(['b'], 'right', undefined, [{name: 'e-paper', model: '${M}/e.glb', at_module: 'e-paper', z: '30'}, {name: '', model: 'https://x/y.glb'}]);
    expect(lines).toEqual(['stack: [b]', 'pcb: right', 'parts:', '  - name: e-paper', '    model: "${M}/e.glb"', '    at_module: e-paper', '    z: 30',
        '  - model: "https://x/y.glb"']);
    expect((yaml.load(lines.join('\n')) as any).parts[0]).toEqual({name: 'e-paper', model: '${M}/e.glb', at_module: 'e-paper', z: 30});
});

it('adds a part to an assembly, with or without parts already', () => {
    const part = {name: 'p', model: 'github:o/r/m.glb', at_module: 'e-paper', z: '30'};
    const loaded = (t: string) => (yaml.load(t) as any).assemblies;
    expect(loaded(addAssemblyPart(BOARDS, 'a_left', part)).a_left.parts).toEqual([{name: 'p', model: 'github:o/r/m.glb', at_module: 'e-paper', z: 30}]);
    const two = addAssemblyPart(addAssemblyPart(BOARDS, 'a_right', part), 'a_right', {name: '', model: 'https://x/y.glb'});
    expect(loaded(two).a_right.parts.map((p: any) => p.model)).toEqual(['github:o/r/m.glb', 'https://x/y.glb']);
    expect(loaded(two).a_left).toEqual({stack: ['y'], pcb: 'left'});
    const empty = BOARDS.replace('    stack: []\n    pcb: other\n', '    stack: []\n    pcb: other\n    parts: []\n');
    expect(loaded(addAssemblyPart(empty, 'a_other', part)).a_other.parts).toHaveLength(1);
});

const UNITS = `units:
  kx: u
  # the funnel's half width
  # at the far end
  funnelWide: 25
  lip: funnelWide / 10
variables:
  extra: 2
points:
  zones:
    matrix:
      columns:
        a:
          key.spread: 1.5kx   # not lipx
          rows.r.shift: [kx, -lip + 1]
`;

it('lists the units with their comments, finds their uses and deletes one', () => {
    const entries = unitEntries(UNITS);
    expect(entries.map(e => [e.name, e.section, e.raw])).toEqual([['kx', 'units', 'u'], ['funnelWide', 'units', '25'], ['lip', 'units', 'funnelWide / 10'], ['extra', 'variables', '2']]);
    expect(entries[1].comment).toBe("the funnel's half width at the far end");
    expect(unitMentions(UNITS, 'kx')).toEqual(['14: key.spread: 1.5kx   # not lipx', '15: rows.r.shift: [kx, -lip + 1]']);
    expect(unitMentions(UNITS, 'funnelWide')).toEqual(['6: lip: funnelWide / 10']);
    expect(unitMentions(UNITS, 'u')).toEqual(['2: kx: u']);
    const left = deleteUnit(UNITS, 'units', 'funnelWide');
    expect(left).not.toContain('far end');
    expect(Object.keys((yaml.load(left) as any).units)).toEqual(['kx', 'lip']);
    expect((yaml.load(appendEntry(UNITS, ['units'], 'screw', [], '1.05')) as any).units.screw).toBe(1.05);
    expect((yaml.load(appendEntry(UNITS, ['units'], '$default_spread', [], 'u')) as any).units.$default_spread).toBe('u');
});

it('adds and deletes a zone, and the mirror', () => {
    const two = addZone(ZONE, 'thumbs', 'matrix', 'matrix_col0_row0', ['0', '-1.5u']);
    const zones = (yaml.load(two) as any).points.zones;
    expect(Object.keys(zones)).toEqual(['matrix', 'thumbs']);
    expect(zones.thumbs).toEqual({anchor: {ref: 'matrix_col0_row0', shift: [0, '-1.5u']}, columns: {col0: null}, rows: {row0: null}});
    expect(Object.keys((yaml.load(deleteZone(two, 'matrix')) as any).points.zones)).toEqual(['thumbs']);
    expect(() => deleteZone(ZONE, 'matrix')).toThrow(/only zone/);
    const mirrored = addMirror(ZONE, 'matrix_col0_row0', '-2kx');
    expect((yaml.load(mirrored) as any).points.mirror).toEqual({ref: 'matrix_col0_row0', distance: '-2kx'});
    expect((yaml.load(deleteMirror(mirrored)) as any).points.mirror).toBeUndefined();
    expect(applyEdits(ZONE, [{site: findChildValue(ZONE, ['points', 'zones', 'matrix'], 'anchor', 'rotate') as EditSite, value: '10'}]))
        .toContain('      anchor.rotate: 10\n      columns:');
});

it('finds the line a field ergogen names is on, dotted keys and lists too', () => {
    expect(locateField(ZONE, 'points.zones.matrix.columns.col0.rows.row1.skip')).toEqual({line: 7, column: 11, found: 'points.zones.matrix.columns.col0.rows.row1.skip'});
    expect(locateField(ZONE, 'points.zones.matrix.columns.col2.rows.row0.width')?.line).toBe(17);
    expect(locateField(ZONE, 'outlines.board.0.where')).toMatchObject({line: 24, found: 'outlines.board.0.where'});
    // as deep as the text goes
    expect(locateField(ZONE, 'outlines.board.0.nope')).toMatchObject({line: 23, found: 'outlines.board.0'});
    expect(locateField(ZONE, 'nothing')).toBeNull();
    expect(fieldOf('Error: Field "pcbs.x.outlines.edge.outline" should be one of [a, b]!')).toBe('pcbs.x.outlines.edge.outline');
    expect(fieldOf('Unexpected key "parts" within field "assemblies.right"!')).toBe('assemblies.right.parts');
    expect(fieldOf('Cannot convert undefined or null to object')).toBeNull();
});

it('finds a value on one line, and the plain items of a list', () => {
    const text = 'outlines:\n  a:\n    $args: [hexagon, studSize]\n    p:\n      where:\n        ref: [matrix_col0_row0]\n        shift: [1, 2]\n';
    const ref = findLineValue(text, ['outlines', 'a', 'p', 'where'], 'ref');
    if (typeof ref === 'string') throw new Error(ref);
    expect(ref.raw).toBe('[matrix_col0_row0]');
    expect(applyEdits(text, [{site: ref, value: 'matrix_col6_row0'}])).toContain('        ref: matrix_col6_row0\n');
    const args = findListValues(text, ['outlines', 'a', '$args']);
    if (typeof args === 'string') throw new Error(args);
    expect(args.map(a => a.raw)).toEqual(['hexagon', 'studSize']);
    expect(applyEdits(text, [{site: args[1], value: 'screwSize'}])).toContain('$args: [hexagon, screwSize]');
});

it('takes a case out of a stack, and leaves the others as written', () => {
    const text = 'assemblies:\n  a:\n    stack: [bottom, {name: gap, gap: 2}, top]\n    pcb: {name: p, top: gap}\n';
    expect(removeFromStack(text, 'a', 'top')).toContain('stack: [bottom, {name: gap, gap: 2}]');
    expect(removeFromStack(text, 'a', 'bottom')).toContain('stack: [{name: gap, gap: 2}, top]');
    expect(() => removeFromStack(text, 'a', 'nope')).toThrow(/not in assemblies.a.stack/);
    expect(insertIntoStack(text, 'a', 'lid', 3)).toContain('stack: [bottom, {name: gap, gap: 2}, top, lid]');
});

it('says the same when the config does not parse: readers give the reason, writers throw it, the rest find nothing', () => {
    const broken = 'points: [\n';
    const said = 'the config has YAML errors';
    const readers = [
        () => findSite(broken, 'matrix', 'col0', 'stagger'), () => findKeySite(broken, 'matrix', 'col0', 'row0', 'width'),
        () => findRowSite(broken, 'matrix', 'row0', 'width'), () => findAnchorShift(broken, 'matrix'), () => findShift(broken, ['outlines', 'a', 0]),
        () => findLineValue(broken, ['outlines'], 'a'), () => findListValues(broken, ['outlines', 'a']), () => findItemSites(broken, ['outlines', 'a'], ['name']),
        () => findPartSites(broken, 'a'), () => findValue(broken, ['points'], 'a'), () => findChildValue(broken, ['points'], 'mirror', 'ref'),
        () => findChildShift(broken, ['points'], 'anchor'), () => findWhereList(broken, ['pcbs', 'a', 'footprints', 'b']), () => pcbOutlines(broken, 'a'),
    ];
    readers.forEach((read, i) => expect(read(), `reader ${i}`).toBe(said));
    const writers = [
        () => moveListItem(broken, ['outlines', 'a'], 0, 1), () => deleteListItem(broken, ['outlines', 'a'], 0), () => appendListItem(broken, ['outlines', 'a'], ['x: 1']),
        () => appendEntry(broken, ['outlines'], 'a', []), () => appendOutline(broken, 'a', []), () => addOutline(broken, 'a', []),
        () => insertPolygonPoint(broken, ['outlines', 'a', 0, 'points'], 0, {ref: 'k', shift: ['0', '0']}), () => removePolygonPoint(broken, ['outlines', 'a', 0, 'points'], 0),
        () => deleteOutline(broken, 'a', true), () => deleteOutlinePart(broken, 'a', 0), () => deleteEntry(broken, ['pcbs'], 'a'), () => addPcbOutline(broken, 'a', 'b'),
        () => entryLines(broken, 'cases', 'a'), () => caseLines(broken, 'a'), () => insertIntoStack(broken, 'a', 'b', 0), () => removeFromStack(broken, 'a', 'b'),
        () => moveInStack(broken, 'a', 'b', 1), () => deleteUnit(broken, 'units', 'a'), () => addAssemblyPart(broken, 'a', {name: 'p', model: 'm'}),
        () => insertEntry(broken, ['points', 'zones'], 'b', [], 'a', true), () => deleteRow(broken, 'matrix', 'row0'), () => addZone(broken, 'b', 'a', 'k', ['0', '0']),
        () => addMirror(broken, 'k', '0'), () => deleteMirror(broken), () => deletePcb(broken, 'a'), () => deleteZone(broken, 'a'), () => deleteColumn(broken, 'a', 'col0'),
    ];
    writers.forEach((write, i) => expect(write, `writer ${i}`).toThrow(new Error(said)));
    expect(() => deleteCase(broken, 'a')).toThrow(new Error('there is no case called a'));
    expect(outlineReferences(broken, 'a')).toEqual([]);
    expect(stacksWith(broken, 'a')).toEqual([]);
    expect(caseReferences(broken, 'a')).toEqual({mirrors: [], stacks: [], parts: []});
    expect(pcbReferences(broken, 'a')).toEqual({mirrors: [], assemblies: []});
    expect(unitEntries(broken)).toEqual([]);
    expect(locateField(broken, 'points')).toBe(null);
});

it('will not delete what defines an anchor the config uses elsewhere, and says which', () => {
    const text = [
        'points:', '  zones:', '    matrix:', '      columns:', '        col0:', '        col1:',
        '      rows:', '        row0:', '        row1: &row {skip: false}', '        row2: *row',
        'outlines:', '  a:', '    - what: rectangle', '      size: &size [1, 1]', '    - what: rectangle', '      size: *size',
        '  b:', '    - what: rectangle', '      size: *size',
        'cases:', '  c:', '    - what: outline', '      name: a', '      extrude: &depth 1', '  d:', '    - what: outline', '      name: b',
        '      extrude: *depth', '',
    ].join('\n');
    expect(() => deleteListItem(text, ['outlines', 'a'], 0)).toThrow(new Error('it defines &size, which other parts of the config still use'));
    expect(() => deleteOutline(text, 'a', false)).toThrow(new Error('a defines &size, which other parts of the config still use'));
    expect(() => deleteEntry(text, ['outlines', 'a'], 0)).toThrow(new Error('it defines &size, which other parts of the config still use'));
    expect(() => deleteCase(text, 'c')).toThrow(new Error('c defines &depth, which other parts of the config still use'));
    expect(() => deleteRow(text, 'matrix', 'row1')).toThrow(new Error('it defines &row, which other parts of the config still use'));
});

it('says which stack an assembly lacks, and what is not in it', () => {
    const text = 'assemblies:\n  a:\n    stack: [c1, c2]\n    pcb: p\n  b:\n    stack:\n      - c1\n    pcb: p\n';
    for (const edit of [() => insertIntoStack(text, 'b', 'c3', 0), () => removeFromStack(text, 'b', 'c1'), () => moveInStack(text, 'b', 'c1', 1)]) {
        expect(edit).toThrow(new Error('assemblies.b.stack is not a list written like [a, b]'));
    }
    expect(() => removeFromStack(text, 'a', 'c3')).toThrow(new Error('c3 is not in assemblies.a.stack'));
    expect(() => moveInStack(text, 'a', 'c3', 1)).toThrow(new Error('c3 is not in assemblies.a.stack'));
    expect(moveInStack(text, 'a', 'c2', 1)).toBe(text);
    expect(insertIntoStack(text, 'a', 'c3', 9)).toBe(text.replace('[c1, c2]', '[c1, c2, c3]'));
});

it('says what a name it looks up is missing from', () => {
    const text = 'units:\n  u: 1\npoints:\n  zones:\n    matrix:\n      columns:\n        col0:\n      rows:\n        row0:\n        row1:\ncases:\n  c:\n    - what: outline\n      name: a\n';
    expect(() => deleteOutline(text, 'a', false)).toThrow(new Error('there is no outline called a'));
    expect(() => entryLines(text, 'cases', 'x')).toThrow(new Error('there is no cases.x'));
    expect(() => caseLines(text, 'x')).toThrow(new Error('there is no case called x'));
    expect(() => deleteUnit(text, 'units', 'x')).toThrow(new Error('there is no units.x'));
    expect(() => insertEntry(text, ['points', 'zones'], 'z', [], 'nope', true)).toThrow(new Error('points.zones has no nope'));
    expect(() => deleteRow(text, 'matrix', 'row9')).toThrow(new Error('matrix has no row row9'));
    expect(() => deleteEntry(text, ['units'], 'x')).toThrow(new Error('units has no entry x'));
    expect(() => deleteEntry(text, ['cases', 'c'], 3)).toThrow(new Error('cases.c has no part 3'));
});
