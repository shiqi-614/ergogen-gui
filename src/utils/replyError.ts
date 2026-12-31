// Why a Generate the server answered with an error gave no result, in English as the page's other reasons are (zh.ts
// says them in Chinese). A reply in JSON carries the server's own message. Any other is an error page of nginx or of
// Express, in HTML, and its status says what happened: 413 for a request bigger than the server takes, 502 or 503 from
// nginx while the ergogen server behind it restarts.

// what the ergogen server takes: its JSON_BODY_LIMIT, 1mb unless it is set, counted on the JSON as the page sends it
// (jsonRequest.ts); nginx's client_max_body_size is 1m too, counted on the gzipped body. A server set to take more
// needs this changed with it.
const SERVER_LIMIT = '1 MB';

// what a Generate that got no reply at all says too, as while the site is deployed
export const NO_ANSWER = 'The server did not answer: it may be restarting, try again in a minute';

export const replyError = async (reply: Response): Promise<string> => {
    try {
        return JSON.parse(await reply.text()).error?.message || 'An error occurred';
    } catch {
        if (reply.status === 413) {
            return `The config is too big for the server: a Generate request can be up to ${SERVER_LIMIT}`;
        }
        if (reply.status === 502 || reply.status === 503) return NO_ANSWER;
        return `The server answered with an error (${reply.status})`;
    }
};
