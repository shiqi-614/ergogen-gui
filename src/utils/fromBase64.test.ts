import {expect, it} from "vitest";
import {fromBase64} from "./fromBase64";

it('gives every byte value back, as the loop the KiCad zip was read with did', () => {
    const bytes = Uint8Array.from({length: 256}, (_, i) => i);
    const text = btoa(String.fromCharCode(...Array.from(bytes)));
    // the loop Dowloads.tsx had
    const binaryString = atob(text);
    const looped = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) looped[i] = binaryString.charCodeAt(i);
    expect(Array.from(fromBase64(text))).toEqual(Array.from(bytes));
    expect(Array.from(fromBase64(text))).toEqual(Array.from(looped));
});
