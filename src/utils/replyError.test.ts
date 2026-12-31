import {expect, it} from "vitest";
import {NO_ANSWER, replyError} from "./replyError";
import zh from "../i18n/zh";

const html = (status: number, page: string) => new Response(page, {status, headers: {'Content-Type': 'text/html'}});
const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}});

// the pages as they come, from the ergogen server's Express (NODE_ENV=production) and from nginx
const EXPRESS_413 = '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n' +
    '</head>\n<body>\n<pre>Payload Too Large</pre>\n</body>\n</html>\n';
const nginx = (status: string) => `<html>\r\n<head><title>${status}</title></head>\r\n<body>\r\n` +
    `<center><h1>${status}</h1></center>\r\n<hr><center>nginx/1.31.11</center>\r\n</body>\r\n</html>\r\n`;

it("says the server's own message when the reply is JSON", async () => {
    const reply = json(400, {error: {message: 'Invalid argument', argumentName: 'points'}});
    expect(await replyError(reply)).toBe('Invalid argument');
    expect(await replyError(json(500, {error: {message: 'Internal server error'}}))).toBe('Internal server error');
});

it('says an error occurred when the JSON has no message', async () => {
    expect(await replyError(json(500, {}))).toBe('An error occurred');
    expect(await replyError(json(413, {error: {}}))).toBe('An error occurred');
});

it('says a config too big for the server, and what it takes, for a 413 page', async () => {
    const said = 'The config is too big for the server: a Generate request can be up to 1 MB';
    expect(await replyError(html(413, EXPRESS_413))).toBe(said);
    expect(await replyError(html(413, nginx('413 Request Entity Too Large')))).toBe(said);
    expect(zh.reason(`Error: ${said}`)).toBe('错误：配置太大，服务器不收：生成请求最多 1 MB');
});

it('says the server may be restarting for a 502 or 503 page', async () => {
    expect(await replyError(html(502, nginx('502 Bad Gateway')))).toBe(NO_ANSWER);
    expect(await replyError(html(503, nginx('503 Service Temporarily Unavailable')))).toBe(NO_ANSWER);
    expect(await replyError(new Response(null, {status: 502}))).toBe(NO_ANSWER);
    expect(zh.reason(`Error: ${NO_ANSWER}`)).toBe('错误：服务器没有回应，可能正在重启：过一分钟再试');
});

it("says any other page's status", async () => {
    expect(await replyError(html(504, nginx('504 Gateway Time-out')))).toBe('The server answered with an error (504)');
    expect(await replyError(new Response('Internal Server Error', {status: 500})))
        .toBe('The server answered with an error (500)');
    expect(zh.reason('Error: The server answered with an error (504)')).toBe('错误：服务器回了一个错误(504)');
});
