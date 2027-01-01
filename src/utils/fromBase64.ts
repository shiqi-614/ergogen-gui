// the bytes a base64 text stands for: a KiCad project's zip, or a case's STL, as the server sends them
export const fromBase64 = (text: string) => Uint8Array.from(atob(text), c => c.charCodeAt(0));
