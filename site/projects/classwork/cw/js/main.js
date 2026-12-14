// a daily dose of bernie — Bernadette Mayer prompt randomizer
(function () {
    var prompts = [];
    var current = -1;
    var todayIndex = -1;

    var $ = function (id) { return document.getElementById(id); };
    var promptEl = $("prompt"), numEl = $("num"), tagEl = $("tag");
    var writing = $("writing");
    var DRAFT_KEY = "bernie-draft";

    // ---- helpers ----
    function store(key, val) {
        try {
            if (val === undefined) return localStorage.getItem(key);
            if (val === null) localStorage.removeItem(key);
            else localStorage.setItem(key, val);
        } catch (e) { return null; }
    }

    function toast(msg) {
        var t = $("toast");
        t.textContent = msg;
        t.classList.add("show");
        clearTimeout(toast._t);
        toast._t = setTimeout(function () { t.classList.remove("show"); }, 1800);
    }

    function copyText(text, msg) {
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(function () { toast(msg); },
                function () { fallbackCopy(text, msg); });
        } else {
            fallbackCopy(text, msg);
        }
    }
    function fallbackCopy(text, msg) {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); toast(msg); } catch (e) { toast("couldn't copy"); }
        document.body.removeChild(ta);
    }

    // The same prompt for everyone on a given day: walks through every
    // prompt before repeating (step is coprime with the list length).
    function dailyIndex(n) {
        var d = new Date();
        var day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
        var step = 37;
        while (gcd(step, n) !== 1) step++;
        return (day * step) % n;
    }
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }

    // ---- show a prompt ----
    function show(i, animate) {
        current = i;
        var text = prompts[i];
        var isToday = i === todayIndex;

        numEl.textContent = "no. " + (i + 1) + " of " + prompts.length;
        $("today").hidden = isToday;

        if (animate) {
            promptEl.classList.remove("in");
            void promptEl.offsetWidth; // restart animation
        }
        promptEl.textContent = text;
        promptEl.classList.add("in");

        $("stage-num").textContent = numEl.textContent;
        $("stage-prompt").textContent = text;
        $("stage").classList.toggle("long", text.length > 160 && text.length <= 320);
        $("stage").classList.toggle("xlong", text.length > 320);

        try {
            var url = isToday ? location.pathname : "?n=" + (i + 1);
            history.replaceState(null, "", url);
        } catch (e) { /* file:// in some browsers */ }
    }

    function shuffle() {
        if (prompts.length < 2) return;
        var next;
        do { next = Math.floor(Math.random() * prompts.length); } while (next === current);
        show(next, true);
    }

    // ---- date + time in the card ----
    function tick() {
        var d = new Date();
        tagEl.textContent = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) +
            " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    }
    tick();
    setInterval(tick, 15000);

    // ---- load prompts ----
    fetch("mayer.txt")
        .then(function (r) { return r.text(); })
        .then(function (text) {
            // prompts are separated by blank lines
            prompts = text.split(/\r?\n\s*\r?\n/)
                .map(function (p) { return p.replace(/\s+/g, " ").trim(); })
                .filter(function (p) { return p.length > 0; });

            todayIndex = dailyIndex(prompts.length);
            var asked = parseInt(new URLSearchParams(location.search).get("n"), 10);
            var start = asked >= 1 && asked <= prompts.length ? asked - 1 : todayIndex;
            show(start, false);
        })
        .catch(function () {
            promptEl.textContent = "Couldn't load the prompts. (If you opened this file straight from your computer, try it from the live site.)";
        });

    // ---- prompt controls ----
    $("shuffle").onclick = shuffle;
    $("today").onclick = function () { show(todayIndex, true); };
    $("copy").onclick = function () {
        if (current < 0) return;
        copyText(prompts[current] + "\n— Bernadette Mayer, Writing Experiments", "prompt copied");
    };

    // ---- projector view ----
    var stage = $("stage");
    function openStage() {
        if (current < 0) return;
        stage.hidden = false;
        document.body.classList.add("staged");
        if (stage.requestFullscreen) stage.requestFullscreen().catch(function () {});
    }
    function closeStage() {
        stage.hidden = true;
        document.body.classList.remove("staged");
        if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    }
    $("present").onclick = openStage;
    stage.onclick = closeStage;
    document.addEventListener("fullscreenchange", function () {
        if (!document.fullscreenElement && !stage.hidden) closeStage();
    });

    document.addEventListener("keydown", function (e) {
        var typing = document.activeElement === writing;
        if (e.key === "Escape" && !stage.hidden) closeStage();
        if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && (e.key === "n" || e.key === "N")) shuffle();
    });

    // ---- writing area: word count + autosaved draft ----
    function countWords() {
        var n = (writing.value.match(/\S+/g) || []).length;
        $("count").textContent = n + (n === 1 ? " word" : " words");
    }
    var draft = store(DRAFT_KEY);
    if (draft) writing.value = draft;
    countWords();

    var saveTimer;
    writing.addEventListener("input", function () {
        countWords();
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () {
            store(DRAFT_KEY, writing.value);
        }, 600);
    });

    $("clear").onclick = function () {
        if (writing.value && !confirm("Clear your page? This can't be undone.")) return;
        writing.value = "";
        store(DRAFT_KEY, null);
        countWords();
        writing.focus();
    };

    $("save").onclick = function () {
        var p = current >= 0 ? prompts[current] : "";
        var body = "Prompt (Bernadette Mayer, Writing Experiments no. " + (current + 1) + "):\n" +
            p + "\n\n---\n\n" + writing.value;
        var blob = new Blob([body.replace(/\n/g, "\r\n")], { type: "text/plain" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "bernie-" + new Date().toISOString().slice(0, 10) + ".txt";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };
})();
