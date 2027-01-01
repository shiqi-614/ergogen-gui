// what a caught error says: an Error's message, anything else written as text
export const messageOf = (e: unknown) => e instanceof Error ? e.message : String(e);
