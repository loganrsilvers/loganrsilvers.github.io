// Play a random sound effect from the soundeffects folder on every click.
const soundFiles = [
    'grinch-brilliant.mp3',
    'its-because-im-green-grinch.mp3',
    'jingle-bells-steviie-wonder-keanu-trap-remix.mp3',
    'rudolph.mp3',
    'youre-a-mean-one-mr-grinch.mp3'
];

const sounds = soundFiles.map(file => new Audio(`soundeffects/${file}`));
let current = null;

document.addEventListener('click', () => {
    // Stop whatever is playing so clicks don't pile up on each other
    if (current) {
        current.pause();
        current.currentTime = 0;
    }
    current = sounds[Math.floor(Math.random() * sounds.length)];
    current.play().catch(() => {});
});
