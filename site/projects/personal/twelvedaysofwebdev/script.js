// Pick 6 random animal images; clicking one turns it into a (unique) snowflake.
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

const snowflakes = shuffle([1, 2, 3, 4, 5, 6].map(n => `img/snowflakes/${n}.png`));
const animals = shuffle([...document.querySelectorAll('#animals img')]);

animals.slice(0, snowflakes.length).forEach((img, i) => {
    img.addEventListener('click', () => {
        img.src = snowflakes[i];
        img.alt = 'snowflake';
    }, { once: true });
});
