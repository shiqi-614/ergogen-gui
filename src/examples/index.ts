import Absolem from "./absolem";
import Atreus from "./atreus";
import Adux from "./adux";
import Wubbo from "./wubbo";
import Sweeplike from "./sweeplike";
import Reviung41 from "./reviung41";
import Tiny20 from "./tiny20";
import Alpha from "./alpha";
import Plank from "./plank";
import ErgoCaiCurved from "./ErgoCaiCurved";
import ErgoCai from "./ErgoCai";
import Flatfootfox from "./Flatfootfox";
import RowStaggerSplit from "./RowStaggerSplit";

export interface GroupedOption {
    readonly label: string;
    readonly options: readonly ConfigOption[];
}

export interface ConfigOption {
    readonly value: string;
    readonly label: string;
}

export interface ConfigExample extends ConfigOption {
    readonly label: string;
    readonly value: string;
    readonly author: string;
}

const simpleExamples = [
    Absolem,
    Atreus,
    Sweeplike,
];

const completeExamples = [
    Reviung41,
    Flatfootfox,
    ErgoCai,
    RowStaggerSplit,
];

// keyboards whose keys are bent into 3D (points.zones.*.curve), their cases a shell round them
const curvedExamples = [
    ErgoCaiCurved,
];

const miscExamples = [
    Wubbo,
    Alpha,
    Plank,
    Adux,
    Tiny20,
];

export const exampleOptions: readonly GroupedOption[] = [
    {
        label: 'Simple (points only)',
        options: simpleExamples,
    },
    {
        label: 'Complete (with pcb)',
        options: completeExamples,
    },
    {
        label: 'Curved (3D)',
        options: curvedExamples,
    },
    {
        label: 'Miscellaneous',
        options: miscExamples,
    },
];

export default exampleOptions;
