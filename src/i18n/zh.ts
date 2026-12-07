// The GUI's words in Chinese (zh-CN): the keys of en.ts, each in Chinese. Config keys and names (stagger, col3,
// thumbs) stay as the config writes them.
import type {Finger} from "../molecules/layout/handFit";
import type {Messages} from "./en";

const FINGER: Record<Finger, string> = {index: '食指', middle: '中指', ring: '无名指', pinky: '小指'};

const zh: Messages = {
    language: '语言',
    hand: {
        button: '手型',
        buttonTitle: '按你的手调整键位：指尖落在哪里，以及适合它的 stagger、spread、splay 和拇指区位置',
        help: '手型：用尺子量的手，画在它放在键上的位置；以及适合这只手的 stagger、spread、splay 和拇指区位置(虚线)，每一项单独采用或忽略',

        title: '按你的手调整',
        subtitle: '2D，平板键盘',
        close: '关闭',
        tabs: {hand: '手型', recommended: '推荐值'},
        about: '量你的右手，用尺子，单位毫米；图里画的是正在填的那一项怎么量。板上蓝色的轮廓是手放在键上的位置，另一半是它的镜像。',
        finger: FINGER,
        sections: {tip: '手腕到指尖', finger: '手指长', palm: '掌宽和跨度', thumb: '拇指尖到'},
        boxes: {palm: '掌宽', span: '跨度', thumbIndex: '食指尖', thumbPinky: '小指尖'},
        name: {
            tip: finger => `手腕到${FINGER[finger]}尖`,
            finger: finger => `${FINGER[finger]}长`,
            palm: '掌宽',
            span: '跨度',
            thumbIndex: '拇指尖到食指尖',
            thumbPinky: '拇指尖到小指尖',
            reach: '前伸',
        },
        how: {
            tip: finger => `手心朝上，手指伸直并拢：从手腕的横纹顺着手量到${FINGER[finger]}的指尖。`,
            finger: finger => `从${FINGER[finger]}和手掌相接的那道横纹量到指尖。`,
            palm: '手平放：在指根的关节那里横着量手掌，从食指一侧量到小指一侧。',
            span: '像放在主行上那样，把指尖放在桌上：从食指尖量到小指尖。',
            thumbIndex: '指尖照样放着，拇指尖放在要按拇指键的地方：从拇指尖量到食指尖。',
            thumbPinky: '指尖照样放着，拇指尖放在要按拇指键的地方：从拇指尖量到小指尖。',
            reach: '指尖停在指根前方多远，按手指长度算的百分比：手指几乎伸直是 100 %，弯得越多越小。前伸越小，stagger 越小。',
        },
        defaults: '默认值',
        recommend: '推荐',

        fingers: '手指',
        fingersTitle: '食指的列到小指的列；中指、无名指的列在它们中间',
        homeRow: '主行',
        homeRowTitle: '指尖停放的那一行',
        thumbs: '拇指区',
        thumbsTitle: '拇指键所在的 zone，靠它的 anchor 移动和旋转',
        noThumbs: '无',
        reach: '前伸',
        setting: '字段',
        now: '现在',
        fitted: '推荐',
        adopt: label => `采用 ${label}`,
        cantWrite: why => `写不回去：${why}`,
        fits: '布局已经适合这只手：没有要改的。',
        all: '全选',
        none: '全不选',
        apply: count => count ? `写回 ${count} 项` : '写回',
        dashed: '虚线：按勾选的值摆出来的键。每个值都从前一列算起，所以一列的推荐值假定它前面的列也按推荐值改了。',
        fitting: '正在计算…',

        fit: {
            positive: '每个尺寸都要是大于 0 的长度',
            tooLong: finger => `${FINGER[finger]}的长度不能大于等于手腕到指尖的距离`,
            reach: '前伸在 50 %(手指弯曲)到 100 %(手指伸直)之间',
            thumbSide: '拇指尖到食指尖的距离要比到小指尖的短',
            span: (span, rise) => `跨度(${span} mm)要大于食指尖比小指尖靠前的距离(${rise} mm)`,
            apart: (gap, palm) => `掌宽 ${palm} mm 的手，手指够不到间距 ${gap} mm 的列`,
            thumbTip: (index, pinky, apart) => `拇指尖不可能离食指尖 ${index} mm、离小指尖 ${pinky} mm：这两个指尖相距 ${apart} mm`,
            noZone: '要有一个至少 4 列的 zone，每根手指一列',
            noColumns: (zone, index) => `${zone} 从 ${index} 起不够 4 列`,
            noKeys: (col, zone) => `${zone} 的 ${col} 列在这一半上没有键`,
            noHome: (col, row) => `${col} 列在 ${row} 行没有键`,
            cantReach: (finger, col, step) => `${FINGER[finger]}够不到旁边 ${step} mm 的 ${col}`,
            cantMove: (col, why) => `${col} 不能横移：${why}`,
            leftAsTheyAre: (from, to) => `${from} 到 ${to} 保持原样：${to} 写不回推荐值(灰色)，改它前面的列会把它带偏`,
            leftAsItIs: col => `${col} 保持原样：它写不回推荐值(灰色)`,
            wider: (gap, pitch) => `手指的列间距是 ${gap} mm，比你的跨度给出的大，这样相邻的键才能保持 ${pitch} mm 的间距`,
            noThumbs: why => `拇指区放不上去：${why}`,
            thumbKeys: (keys, pitch, sweep, zone, count, home) =>
                `拇指扫过的弧(${sweep}°)上大约放得下 ${keys} 个间距 ${pitch} mm 的键；${zone} 有 ${count} 个，拇指落在 ${home}`,
            written: raw => `配置里写的是 "${raw}"`,
            shiftWritten: raw => `它的 anchor shift 在配置里是 [${raw}]`,
            rotateWritten: raw => `它的 anchor rotate 在配置里是 "${raw}"`,
            noFirst: col => `它的第一列 ${col} 在这一半上没有键`,
        },
    },
};

export default zh;
