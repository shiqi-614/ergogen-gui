// The look every panel, card, dialog and list shares: change a value here, not in a component.
export const colors = {
    text: '#dddddd',
    strong: '#ffffff',
    muted: '#8a8a8a',
    label: '#bdbdbd',
    panel: 'rgba(40, 40, 40, 0.96)',
    border: '#444444',
    rule: '#3c3c3c',
    field: '#1e1e1e',
    fieldBorder: '#595959',
    button: '#4a4a4a',
    buttonHover: '#5c5c5c',
    // a section's header in the project list
    header: '#595959',
    headerHover: '#525252',
    // what is picked or on, in the panels and on the boards
    accent: '#ff9f1c',
    accentInk: '#1e1e1e',
    // adding and confirming
    go: '#28a745',
    goHover: '#218838',
    // deleting
    danger: '#a33a3a',
    dangerHover: '#c24444',
    dangerInk: '#ff8a80',
    dangerRule: '#7a3a3a',
    warn: '#ffd43b',
};

export const radius = {small: '0.2rem', card: '0.3rem'};

export const shadow = '0 0.3rem 1.2rem rgba(0, 0, 0, 0.45)';

export const fontSize = {body: '0.85rem', small: '0.8rem'};

// how tall the page is below its header (4rem) and the split's padding (2rem): the config editor, the previews and the
// project list each fill it
export const paneHeight = 'calc(100vh - 6rem)';
