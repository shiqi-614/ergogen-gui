// The headers and body of a POST of JSON: gzipped (Content-Encoding: gzip) when the browser can compress, else the
// JSON as it is. The ergogen server inflates a gzipped body before reading it, and its size limit counts the inflated
// JSON. A Generate request carries the config twice, as its text and as the sections read from it, and gzip takes it
// to about a fifth of its size.
export const jsonRequest = async (json: string): Promise<{ headers: Record<string, string>, body: BodyInit }> => {
    if (typeof CompressionStream === 'undefined') return {headers: {'Content-Type': 'application/json'}, body: json};
    const gzipped = new Response(json).body!.pipeThrough(new CompressionStream('gzip'));
    return {
        headers: {'Content-Type': 'application/json', 'Content-Encoding': 'gzip'},
        body: await new Response(gzipped).blob(),
    };
};
