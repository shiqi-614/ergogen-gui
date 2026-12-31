import {describe, expect, it} from 'vitest';
import en from '../i18n/en';
import zh from '../i18n/zh';
import {GITHUB} from '../i18n/githubReasons.fixture';
import {hintOf, withHint} from './reasonHints';

describe('reason hints', () => {
    it('follow a file GitHub does not have at the newest commit, or on main', () => {
        expect(hintOf(en, GITHUB.missing)).toBe(en.hints.exampleAgain);
        expect(hintOf(en, GITHUB.missingOnMain)).toBe(en.hints.exampleAgain);
        // as a Generate the server answered with it says it
        expect(hintOf(zh, `Error: ${GITHUB.missing}`)).toBe(zh.hints.exampleAgain);
    });

    it('are said after the reason, in the language of the page', () => {
        expect(withHint(en, GITHUB.missing, en.page.failed(en.reason(GITHUB.missing)))).toBe(`could not be made: ${GITHUB.missing}. `
            + 'If the config came from an example: reload the page, then pick the example again in the Example menu at the top left.');
        expect(withHint(zh, GITHUB.missing, zh.page.failed(zh.reason(GITHUB.missing)))).toBe('生成失败：shiqi-614/ErgoCai.modules 里没有 '
            + 'mcu/ErgoCai_card_2x25/ErgoCai_card_2x25.kicad_pcb 这个文件(提交 368cd9a)：可能删了或者改了名。配置要是从示例来的：先刷新页面，再在左上角的「示例」菜单里重新选一次。');
    });

    it('are not given where picking the example again does not help', () => {
        for (const reason of [GITHUB.limited, GITHUB.status, GITHUB.unreachable, GITHUB.timeout, 'Request failed with status code 404', 'An error occurred']) {
            expect(hintOf(en, reason), reason).toBeNull();
        }
        expect(withHint(zh, GITHUB.limited, '原因')).toBe('原因');
    });
});
