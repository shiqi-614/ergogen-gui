import {describe, expect, it} from 'vitest';
import {readFileSync} from 'fs';
import {join} from 'path';
import en from './en';
import zh from './zh';
import {GITHUB} from './githubReasons.fixture';

const chinese = /[一-鿿]/;

// one of each reason the config's editing helpers, the layout's geometry, the 3D view's loaders and the page give
const SAMPLES = [
    'the config has YAML errors',
    'the config is written in a way this cannot edit',
    'The config is empty',
    'unknown column',
    'it is "2 * kx" in the config, change it in the panel',
    'it is not a plain value',
    'its map is not written out',
    'its map is empty',
    'its shift is not an [x, y] list',
    'its shift is not an [x, y] list of values',
    'its stagger is not a plain value',
    'it is not written on one line',
    'it has no where to write keys into',
    'its where is written in a way this can not edit',
    'it defines &plate, &edge, which other parts of the config still use',
    'outlines.board defines &plate, which other parts of the config still use',
    'column pinky is not written out in the config',
    'the key of column pinky is not a plain map',
    'the curve of column pinky is not a plain map',
    'column pinky is not a plain map',
    'the rows of matrix are not a plain map',
    'row home of pinky is not a plain map',
    'the anchor of zone thumbs is not a plain map',
    'zone thumbs is not a plain map',
    'points.zones.matrix.columns is not a plain map',
    'assemblies.left is not a map in the config',
    'assemblies.left.parts[2] is not a map',
    'points.zones.matrix merges too deep',
    'assemblies.left.stack is not a list written like [a, b]',
    'cases.left is not a list or a map of parts',
    'outlines.board.0.points is not a list of points',
    'assemblies.left.parts is not a list',
    'pcbs.left is empty',
    'outlines.board has no item to line the new one up with',
    'outlines.board.0.points has no point to line the new one up with',
    'cases.left has no item 4',
    'outlines.board.0.points has no point 7',
    'outlines.board has no part 3',
    'pcbs.left.footprints has no entry diode',
    'matrix has no row top',
    'assemblies.left has no list of parts',
    'assemblies.left has no stack',
    'assemblies.left has no pcb',
    '"1st" can\'t be a name here: use letters, digits, _ or -',
    '"1st" can\'t be an outline name',
    'there already is an outline called board',
    'there already is a pcbs.left.footprints.diode',
    'the config has no pcbs.left.footprints section to add to',
    'there is no outline called board',
    'there is no case called top',
    'there is no pcbs.left',
    'can\'t find outlines.board in the text',
    'top is not in assemblies.left.stack',
    'matrix is the only zone',
    'pinky is the only column of matrix',
    'home is the only row of matrix',
    'not a KiCad board',
    'index.html gives no manifold-3d URL',
    'the board has no closed outline on Edge.Cuts',
    'this ergogen.js has no GitHub access for 3D models',
    'it has no shapes',
    'no address for it in 3dmodels/sources.yaml',
    'not a STEP, IGES, VRML or glTF file',
    'the file is not a table',
    'https://example.com/a.step is not the file this page expects',
    'OpenCascade could not read it',
    'the STEP converter stopped',
    'VRML: "{" expected after Shape',
    'unbalanced ")" at character 12',
    'unbalanced "(": the file ends inside a list',
    'owner/repo has no models/a.step',
    'Generate timed out after 5 minutes',
    'An error occurred',
    'The config is too big for the server: a Generate request can be up to 1 MB',
    'The server did not answer: it may be restarting, try again in a minute',
    'The server answered with an error (500)',
    'kicanvas.js did not load',
    // the server's, for a KiCad project kicadgen did not make
    "KicadGen answered 400: Duplicate row_net 'home' and column_net 'pinky' found in 'thumb_near_home' and '['matrix_pinky_home']'",
    'KicadGen answered 502',
    'KicadGen did not answer within 90 s',
    'KicadGen did not answer (ECONNREFUSED)',
    // ergogen's downloads from GitHub, as its tests have them (test/unit/github_errors.js)
    ...Object.values(GITHUB),
];

describe('reasons', () => {
    it('are said as they are in English', () => {
        SAMPLES.forEach(sample => expect(en.reason(sample)).toBe(sample));
    });

    it.each(SAMPLES)('are said in Chinese: %s', sample => {
        const said = zh.reason(sample);
        expect(said).not.toBe(sample);
        expect(said).toMatch(chinese);
    });

    it('keep the names and the values in them', () => {
        expect(zh.reason('column pinky is not written out in the config')).toBe('列 pinky 没有在配置里写出来');
        expect(zh.reason('row home of pinky is not a plain map')).toBe('pinky 的行 home 不是一个普通的映射');
        expect(zh.reason('there already is an outline called board')).toBe('已经有一个叫 board 的轮廓了');
        expect(zh.reason('KicadGen answered 400: No .pretty directory found in path: choc'))
            .toBe('KicadGen 回了一个错误(400)：No .pretty directory found in path: choc');
        expect(zh.reason('KicadGen did not answer within 0.3 s')).toBe('KicadGen 0.3 秒内没有回应');
    });

    it("say which file of which repo GitHub did not give, at which commit, why, and what to do", () => {
        expect(zh.reason(GITHUB.missing)).toBe('shiqi-614/ErgoCai.modules 里没有 mcu/ErgoCai_card_2x25/ErgoCai_card_2x25.kicad_pcb 这个文件(提交 368cd9a)：可能删了或者改了名');
        expect(zh.reason(GITHUB.missingOnMain)).toBe('test-branch/modules 里没有 mcu/x/x.kicad_pcb 这个文件(分支 main)：可能删了或者改了名');
        expect(zh.reason(GITHUB.limited)).toBe('shiqi-614/ErgoCai.modules 在提交 423ebf7 里没有 mcu/ErgoCai_card_2x20/ErgoCai_card_2x20.kicad_pcb 这个文件。'
            + '这是这里知道的最新提交，因为问 GitHub 最新的提交是哪个时没问到(它每小时只回答 60 次，已经用完了)；这个文件可能是之后才加的。23 分钟后再试。');
        expect(zh.reason(GITHUB.limitedAMinute)).toMatch(/已经用完了\)；这个文件可能是之后才加的。1 分钟后再试。$/);
        expect(zh.reason(GITHUB.answered)).toMatch(/\(它回了 500\)；这个文件可能是之后才加的。过一会儿再试。$/);
        expect(zh.reason(GITHUB.unreachableCheck)).toContain('(连不上它(ECONNREFUSED))');
        expect(zh.reason(GITHUB.lateCheck)).toContain('(它没有及时回应)');
        expect(zh.reason(GITHUB.status)).toBe('从 test-status/modules 下载 mcu/x/x.kicad_pcb(提交 1234567)时，GitHub 回了 403。过一会儿再试。');
        expect(zh.reason(GITHUB.unreachable)).toBe('连不上 GitHub，没能从 test-unreachable/modules 下载 mcu/x/x.kicad_pcb(提交 1234567)：ECONNREFUSED。过一会儿再试。');
        expect(zh.reason(GITHUB.timeout)).toBe('GitHub 没有及时回应，没能从 test-late/modules 下载 mcu/x/x.kicad_pcb(提交 1234567)。过一会儿再试。');
        // as a Generate the server answered with it says it
        expect(zh.reason(`Error: ${GITHUB.status}`)).toBe('错误：从 test-status/modules 下载 mcu/x/x.kicad_pcb(提交 1234567)时，GitHub 回了 403。过一会儿再试。');
    });

    it('say the reason after an "Error: " too', () => {
        expect(zh.reason('Error: the config has YAML errors')).toBe('错误：配置有 YAML 错误');
    });

    it("leave one they don't know, as ergogen's own, in English", () => {
        const ergogen = 'Field "points.zones.matrix.columns.pinky.key.splay" should be a number!';
        expect(zh.reason(ergogen)).toBe(ergogen);
    });

    // a reason added to a helper without its Chinese: the plain ones are found in the helpers' code
    it('cover every plain reason the helpers give', () => {
        const files = ['utils/layoutEdit.ts', 'utils/assemblyEdit.ts', 'molecules/layout/geometry.ts', 'utils/sexpr.ts',
            'utils/pcb3d/board.ts', 'utils/pcb3d/boardMesh.ts', 'utils/pcb3d/models.ts', 'utils/pcb3d/sources.ts',
            'utils/pcb3d/stepWorker.ts', 'utils/pcb3d/vrml.ts', 'utils/replyError.ts'];
        const plain = files.flatMap(file => {
            const code = readFileSync(join(__dirname, '..', file), 'utf8');
            return Array.from(code.matchAll(/(?:new Error\(|return |\|\| )'([^'\n]+ [^'\n]+ [^'\n]+)'/g), m => m[1]);
        });
        expect(plain.length).toBeGreaterThan(10);
        plain.forEach(reason => expect(zh.reason(reason), reason).toMatch(chinese));
    });
});
