import {afterEach, expect, it, vi} from "vitest";
import {gunzipSync} from "zlib";
import {jsonRequest} from "./jsonRequest";

// a config's text and the sections read from it, as a Generate sends them
const json = JSON.stringify({points: {zones: {matrix: {columns: {a: {}, b: {}}}}}, raw: 'points:\n  zones:\n'.repeat(500)});

afterEach(() => {
    vi.unstubAllGlobals();
});

it('gzips the JSON, and says so', async () => {
    const {headers, body} = await jsonRequest(json);
    expect(headers).toEqual({'Content-Type': 'application/json', 'Content-Encoding': 'gzip'});
    const sent = new Uint8Array(await (body as Blob).arrayBuffer());
    expect(gunzipSync(sent).toString('utf8')).toBe(json);
    expect(sent.length).toBeLessThan(json.length / 5);
});

it('keeps the text as it is, the non-ASCII too', async () => {
    const text = JSON.stringify({raw: '# 左手 — ErgoCai'});
    const {body} = await jsonRequest(text);
    expect(gunzipSync(new Uint8Array(await (body as Blob).arrayBuffer())).toString('utf8')).toBe(text);
});

it('sends the JSON as it is where the browser cannot compress', async () => {
    vi.stubGlobal('CompressionStream', undefined);
    expect(await jsonRequest(json)).toEqual({headers: {'Content-Type': 'application/json'}, body: json});
});
