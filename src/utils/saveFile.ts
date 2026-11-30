// Has the browser download data as a file, e.g. a case's STL or an assembly's .glb
export const saveFile = (name: string, data: BlobPart, type = 'application/octet-stream') => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], {type}));
    link.download = name;
    link.click();
    // long enough for the download of a big file to start
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};
