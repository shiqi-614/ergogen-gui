// The GUI's words in English. Every other language has the same keys (Messages): a text, or a function that makes one.
import type {Finger} from "../molecules/layout/handFit";

const en = {
    language: 'Language',
    hand: {
        // in the layout editor's toolbar, and its help
        button: 'Hand',
        buttonTitle: 'Fit the layout to your hand: where your fingertips rest, and the stagger, spread, splay and thumb position for them',
        help: 'Hand: your hand measured with a ruler, drawn where it rests on the keys, and the stagger, spread, splay and thumb position that fit it (dashed), each adopted or not',

        title: 'Fit to your hand',
        subtitle: '2D, on a flat board',
        close: 'Close',
        tabs: {hand: 'Hand', recommended: 'Recommended'},
        about: 'Your right hand, in millimetres with a ruler; the picture shows how to take the measurement you are on. The blue outline on the board is where the hand rests on the keys; the left half is its mirror image.',
        finger: {index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Pinky'} as Record<Finger, string>,
        sections: {tip: 'Wrist to fingertip', finger: 'Finger length', palm: 'Palm and span', thumb: 'Thumb tip to'},
        boxes: {palm: 'Palm', span: 'Span', thumbIndex: 'Index tip', thumbPinky: 'Pinky tip'},
        // each measurement, and how to take it, under its picture
        name: {
            tip: (finger: Finger) => `Wrist to ${finger} tip`,
            finger: (finger: Finger) => `Length of the ${finger} finger`,
            palm: 'Palm width',
            span: 'Span',
            thumbIndex: 'Thumb tip to index tip',
            thumbPinky: 'Thumb tip to pinky tip',
            reach: 'Reach',
        },
        how: {
            tip: (finger: Finger) => `Palm up, the fingers straight and together: from the crease at the wrist, along the hand, to the tip of the ${finger} finger.`,
            finger: (finger: Finger) => `From the crease where the ${finger} finger meets the palm to its tip.`,
            palm: "The hand flat: across the palm at the knuckles, from the index finger's side to the pinky's.",
            span: 'The fingertips resting on a table the way they rest on the home row: from the index fingertip to the pinky tip.',
            thumbIndex: 'The fingertips resting, and the thumb tip where it would press its key: from the thumb tip to the index fingertip.',
            thumbPinky: 'The fingertips resting, and the thumb tip where it would press its key: from the thumb tip to the pinky tip.',
            reach: 'How far the fingertip rests ahead of its knuckle, as a share of the finger: 100 % with the finger nearly straight, less the more it curls. Less reach, smaller staggers.',
        },
        defaults: 'Defaults',
        recommend: 'Recommend',

        fingers: 'Fingers',
        fingersTitle: "The index finger's column to the pinky's; the middle and ring fingers' are between them",
        homeRow: 'Home row',
        homeRowTitle: 'The row the fingertips rest on',
        thumbs: 'Thumbs',
        thumbsTitle: "The zone of the thumb's keys, moved and turned by its anchor",
        noThumbs: 'none',
        reach: 'Reach',
        setting: 'Setting',
        now: 'Now',
        fitted: 'Fitted',
        adopt: (label: string) => `Adopt ${label}`,
        cantWrite: (why: string) => `Can't write it: ${why}`,
        fits: 'The layout fits this hand: nothing to change.',
        all: 'All',
        none: 'None',
        apply: (count: number) => count ? `Apply ${count}` : 'Apply',
        dashed: 'Dashed: the keys as the ticked values place them. Each value counts from the one before it, so the fit of a column assumes the columns before it are fitted too.',
        fitting: 'Fitting…',

        // what the fit says (handFit.ts)
        fit: {
            positive: 'Every measurement has to be a length above 0',
            tooLong: (finger: Finger) => `The ${finger} finger can't be as long as from the wrist to its tip`,
            reach: 'Reach goes from 50 % (curled fingers) to 100 % (straight ones)',
            thumbSide: 'The thumb tip rests nearer the index fingertip than the pinky tip',
            span: (span: number, rise: string) => `The span (${span} mm) has to be more than how far the index tip rests ahead of the pinky's (${rise} mm)`,
            apart: (gap: string, palm: number) => `The fingers can't reach columns ${gap} mm apart with a ${palm} mm palm`,
            thumbTip: (index: number, pinky: number, apart: string) => `The thumb tip can't be ${index} mm from the index tip and ${pinky} mm from the pinky's, which rest ${apart} mm apart`,
            noZone: 'Fitting needs a zone of at least 4 columns, one for each finger',
            noColumns: (zone: string, index: string) => `${zone} has no 4 columns from ${index} on`,
            noKeys: (col: string, zone: string) => `Column ${col} of ${zone} has no keys on this half`,
            noHome: (col: string, row: string) => `Column ${col} has no key on row ${row}`,
            cantReach: (finger: Finger, col: string, step: string) => `The ${finger} finger can't reach ${col}, ${step} mm aside`,
            cantMove: (col: string, why: string) => `${col} can't move across: ${why}`,
            leftAsTheyAre: (from: string, to: string) => `${from} to ${to} are left as they are: ${to} can't be written as fitted (greyed), and fitting the columns before it would move it`,
            leftAsItIs: (col: string) => `${col} is left as it is: it can't be written as fitted (greyed)`,
            wider: (gap: string, pitch: string) => `The fingers' columns are ${gap} mm apart, more than your span gives, so that neighbouring keys stay ${pitch} mm apart`,
            noThumbs: (why: string) => `The thumbs can't be placed: ${why}`,
            thumbKeys: (keys: number, pitch: string, sweep: number, zone: string, count: number, home: string) =>
                `About ${keys} keys ${pitch} mm apart fit the arc your thumb sweeps (${sweep}°); ${zone} has ${count}, the thumb resting on ${home}`,
            written: (raw: string) => `it is "${raw}" in the config`,
            shiftWritten: (raw: string) => `its anchor shift is [${raw}] in the config`,
            rotateWritten: (raw: string) => `its anchor rotate is "${raw}" in the config`,
            noFirst: (col: string) => `its first column, ${col}, has no keys on this half`,
        },
    },
};

export type Messages = typeof en;
export default en;
