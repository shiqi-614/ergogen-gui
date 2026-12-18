import Absolem from "./absolem";
import Atreus from "./atreus";
import Adux from "./adux";
import Wubbo from "./wubbo";
import Sweeplike from "./sweeplike";
import Reviung41 from "./reviung41";
import Tiny20 from "./tiny20";
import Alpha from "./alpha";
import Plank from "./plank";
import ErgoCai from "./ErgoCai";
import ErgoCaiCurvedM2 from "./ErgoCaiCurvedM2";
import ErgoCaiM2 from "./ErgoCaiM2";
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

];

const completeExamples = [
    Adux,
    Sweeplike,
    Reviung41,
    Tiny20,
    Flatfootfox,
    ErgoCai,
    ErgoCaiM2,
    RowStaggerSplit,
];

// keyboards whose keys are bent into 3D (points.zones.*.curve), their cases a shell round them
const curvedExamples = [
    ErgoCaiCurvedM2,
];

const miscExamples = [
    Wubbo,
    Alpha,
    Plank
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
