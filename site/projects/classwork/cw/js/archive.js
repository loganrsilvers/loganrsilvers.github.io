// the class archive — reads approved poems from a published Google Sheet
(function () {

    // ===== paste your two links here =====
    // 1. The "Publish to web" CSV link for the "archive" tab of your sheet
    var SHEET_CSV_URL = "";
    // 2. The share link for your Google Form
    var FORM_URL = "https://forms.gle/79RFYdbi1Dgkbtdx9";
    // ======================================

    var $ = function (id) { return document.getElementById(id); };
    var list = $("poems"), note = $("archive-note");

    if (FORM_URL) $("submit").href = FORM_URL;
    else $("submit").hidden = true;

    // Small CSV parser that handles quotes, commas and line breaks inside poems.
    function parseCSV(text) {
        var rows = [], row = [], field = "", q = false;
        for (var i = 0; i < text.length; i++) {
            var c = text[i];
            if (q) {
                if (c === '"') {
                    if (text[i + 1] === '"') { field += '"'; i++; }
                    else q = false;
                } else field += c;
            } else if (c === '"') q = true;
            else if (c === ",") { row.push(field); field = ""; }
            else if (c === "\n" || c === "\r") {
                if (c === "\r" && text[i + 1] === "\n") i++;
                row.push(field); rows.push(row); row = []; field = "";
            } else field += c;
        }
        if (field !== "" || row.length) { row.push(field); rows.push(row); }
        return rows;
    }

    // Find columns by their header words, so question order doesn't matter.
    function toPoems(rows) {
        if (!rows.length) return [];
        var head = rows[0].map(function (h) { return h.toLowerCase(); });
        function col(word) {
            for (var i = 0; i < head.length; i++) if (head[i].indexOf(word) !== -1) return i;
            return -1;
        }
        var c = { time: col("timestamp"), title: col("title"), poem: col("poem"),
                  name: col("name"), prompt: col("prompt"), files: col("upload") };
        return rows.slice(1).map(function (r) {
            var get = function (i) { return i >= 0 && r[i] ? r[i].trim() : ""; };
            return { time: get(c.time), title: get(c.title), poem: get(c.poem),
                     name: get(c.name), prompt: get(c.prompt), files: driveIds(get(c.files)) };
        }).filter(function (p) { return p.poem || p.files.length; });
    }

    // Google Forms stores uploads as Drive links, comma-separated.
    function driveIds(cell) {
        var ids = [];
        cell.split(/[,\s]+/).forEach(function (url) {
            var m = url.match(/[?&]id=([-\w]{20,})/) || url.match(/\/d\/([-\w]{20,})/);
            if (m) ids.push(m[1]);
        });
        return ids;
    }

    function smallBtn(label) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn btn-small btn-purple";
        b.textContent = label;
        return b;
    }

    // Shows a preview picture (a photo, or page 1 of a PDF), with buttons to
    // read the whole file right on the page or open it in Google Drive.
    function fileBlock(id) {
        var fig = document.createElement("figure");
        fig.className = "file";

        var img = document.createElement("img");
        img.loading = "lazy";
        img.alt = "submitted file";
        img.src = "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w1600";
        fig.appendChild(img);

        var links = document.createElement("div");
        links.className = "file-links";
        var full = smallBtn("read full file");
        var open = document.createElement("a");
        open.className = "btn btn-small btn-purple";
        open.href = "https://drive.google.com/file/d/" + encodeURIComponent(id) + "/view";
        open.target = "_blank";
        open.rel = "noopener";
        open.textContent = "open in drive ↗";
        links.appendChild(full);
        links.appendChild(open);
        fig.appendChild(links);

        var frame = null;
        full.onclick = function () {
            if (frame) {
                frame.remove(); frame = null;
                img.hidden = false;
                full.textContent = "read full file";
                return;
            }
            frame = document.createElement("iframe");
            frame.src = "https://drive.google.com/file/d/" + encodeURIComponent(id) + "/preview";
            frame.title = "submitted file";
            frame.allow = "autoplay";
            img.hidden = true;
            fig.insertBefore(frame, links);
            full.textContent = "close";
        };

        img.onerror = function () {
            // usually means the file isn't shared "anyone with the link" yet
            var miss = document.createElement("p");
            miss.className = "file-missing";
            miss.textContent = "this file can't be previewed here yet.";
            fig.replaceChild(miss, img);
            full.remove();
        };
        return fig;
    }

    function fmtDate(s) {
        var d = new Date(s);
        if (isNaN(d)) return "";
        return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    }

    function render(poems) {
        poems.sort(function (a, b) { return (new Date(b.time) || 0) - (new Date(a.time) || 0); });
        list.textContent = "";
        poems.forEach(function (p) {
            var art = document.createElement("article");
            art.className = "poem";

            var h = document.createElement("h2");
            h.textContent = p.title || "untitled";
            art.appendChild(h);

            if (p.files.length) {
                var files = document.createElement("div");
                files.className = "files";
                p.files.forEach(function (id) { files.appendChild(fileBlock(id)); });
                art.appendChild(files);
            }

            if (p.poem) {
                var body = document.createElement("p");
                body.className = "poem-body";
                body.textContent = p.poem;
                art.appendChild(body);
            }

            var meta = document.createElement("div");
            meta.className = "poem-meta";
            var by = document.createElement("span");
            by.textContent = "— " + (p.name || "anonymous") + (fmtDate(p.time) ? " · " + fmtDate(p.time) : "");
            meta.appendChild(by);

            var n = parseInt(p.prompt, 10);
            if (n >= 1) {
                var a = document.createElement("a");
                a.href = "mayers.html?n=" + n;
                a.textContent = "mayer prompt no. " + n;
                meta.appendChild(a);
            }
            art.appendChild(meta);
            list.appendChild(art);
        });
        $("archive-count").textContent = poems.length + (poems.length === 1 ? " poem" : " poems");
    }

    function showNote(msg) { note.textContent = msg; note.hidden = false; }

    // Logan's own poems, shown (in a random order) only while nobody has submitted yet.
    var PLACEHOLDERS = [
        { title: "Stories for toddlers", date: "sept 30", pdf: "papers/toddler.pdf", img: "img/revisions/toddler-before.png" },
        { title: "a portrait of nosferatu", date: "oct 21st", pdf: "papers/nosferatu.pdf", img: "img/revisions/nosferatu-before.png" },
        { title: "walking in a winter wonderland", date: "nov 18", pdf: "papers/S.pdf", img: "img/revisions/S-before.png" },
        { title: "nosfera2", date: "dec 14", pdf: "papers/nosferatu-revised.pdf", img: "img/revisions/nosferatu-after.png" },
        { title: "walnut room in a macys", date: "dec 15", pdf: "papers/S-revised.pdf", img: "img/revisions/S-after.png" },
        { title: "eugenics", date: "dec 16", pdf: "papers/toddler-revised.pdf", img: "img/revisions/toddler-after.png" }
    ];

    function shuffled(arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
    }

    function placeholderCard(p) {
        var art = document.createElement("article");
        art.className = "poem";

        var h = document.createElement("h2");
        h.textContent = p.title;
        art.appendChild(h);

        var link = document.createElement("a");
        link.className = "poem-page";
        link.href = p.pdf;
        link.target = "_blank";
        link.rel = "noopener";
        var img = document.createElement("img");
        img.src = p.img;
        img.alt = p.title;
        img.loading = "lazy";
        link.appendChild(img);
        art.appendChild(link);

        var meta = document.createElement("div");
        meta.className = "poem-meta";
        var by = document.createElement("span");
        by.textContent = "— logan · " + p.date;
        meta.appendChild(by);
        var open = document.createElement("a");
        open.href = p.pdf;
        open.target = "_blank";
        open.rel = "noopener";
        open.textContent = "open pdf";
        meta.appendChild(open);
        art.appendChild(meta);
        return art;
    }

    function empty() {
        list.textContent = "";
        showNote('nobody submitted anything yet ... so i have my placeholders below ... but pls click the "submit a poem" button');
        $("archive-count").textContent = "0 poems";

        var box = document.createElement("details");
        box.className = "placeholders";
        var sum = document.createElement("summary");
        sum.textContent = "logan's poems (" + PLACEHOLDERS.length + ")";
        box.appendChild(sum);
        var inner = document.createElement("div");
        inner.className = "poems";
        shuffled(PLACEHOLDERS).forEach(function (p) { inner.appendChild(placeholderCard(p)); });
        box.appendChild(inner);
        list.appendChild(box);
    }

    if (!SHEET_CSV_URL) { empty(); return; }

    list.textContent = "loading poems…";
    fetch(SHEET_CSV_URL, { cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (text) {
            var poems = toPoems(parseCSV(text));
            if (!poems.length) { empty(); return; }
            render(poems);
        })
        .catch(function () {
            list.textContent = "";
            showNote("Couldn't load the poems right now. Try refreshing in a minute.");
        });
})();
