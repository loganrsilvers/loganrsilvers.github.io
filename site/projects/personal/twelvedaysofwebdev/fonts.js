// Gives every letter on the page a random font from the fonts folder.
const fontFiles = [
    'Candcu__.ttf',
    'ChristmasMallowDemo.ttf',
    'Christmas.ttf',
    'ChristmasCross_PERSONAL_USE_ONLY.ttf',
    'FrostyDreamDemo.ttf',
    'JingleWishDemo.ttf',
    'PWHappyChristmas.ttf',
    'TheChristmasPERSONALUSEONLY!.ttf'
];

// Register each font as "randomFont0", "randomFont1", ...
const fontNames = fontFiles.map((file, i) => {
    const name = `randomFont${i}`;
    const face = new FontFace(name, `url("fonts/${encodeURIComponent(file)}")`);
    face.load().then(f => document.fonts.add(f)).catch(() => console.warn('Could not load font', file));
    return name;
});

function randomFont() {
    return fontNames[Math.floor(Math.random() * fontNames.length)];
}

// Collect every text node first, then replace each one with one span per letter.
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: node =>
        node.parentElement.closest('script, style') || !node.textContent.trim()
            ? NodeFilter.FILTER_REJECT
            : NodeFilter.FILTER_ACCEPT
});

const textNodes = [];
while (walker.nextNode()) textNodes.push(walker.currentNode);

textNodes.forEach(node => {
    const frag = document.createDocumentFragment();
    for (const char of node.textContent) {
        if (/\s/.test(char)) {
            frag.appendChild(document.createTextNode(char));
        } else {
            const span = document.createElement('span');
            span.textContent = char;
            span.style.fontFamily = `${randomFont()}, sans-serif`;
            frag.appendChild(span);
        }
    }
    node.replaceWith(frag);
});
