/* ==========================================================================
   GALLERY SCRIPT: turns each folder inside gallery/ into a collection, and
   each photo in that folder into a photo on the page. No need to edit this;
   the steps for adding photos are at the top of gallery.html.

   How it finds the photos (a web page can't look inside folders by itself):
     1. photo-list.js, written by double-clicking UPDATE-GALLERY.bat
     2. on GitHub Pages it also asks GitHub what is in the folders right now,
        so new uploads appear without running anything
   ========================================================================== */
(() => {
  const gallery = document.querySelector(".collections");
  const isPhoto = name => /\.(jpe?g|png|gif|webp|avif|svg)$/i.test(name);
  const inOrder = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

  /* ---------- Folder and file names become words ---------- */
  const words = name => name.replace(/[-_\s]+/g, " ").trim();
  const collectionName = folder => words(folder).replace(/(^|\s)\S/g, letter => letter.toUpperCase());
  /* "02-charles-bridge.jpg" becomes "Charles bridge". "cover" and camera names
     like IMG_2041 get no caption. */
  const caption = file => {
    const text = words(file.replace(/\.[^.]+$/, "").replace(/^\d{1,3}[-_.\s]+(?=\D)/, ""));
    if (!/\p{L}/u.test(text) || /^(cover|(img|dsc[fn]?|pxl|dji|gopr|mvimg|image|photo)\s?\d[\d\s]*)$/i.test(text)) return "";
    return text[0].toUpperCase() + text.slice(1);
  };

  /* ---------- Building the page ---------- */
  const make = (tag, className, ...inside) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.append(...inside);
    return element;
  };
  const picture = (folder, file, alt) => {
    const img = make("img");
    img.loading = "lazy";
    img.alt = alt;
    img.src = encodeURIComponent(folder) + "/" + encodeURIComponent(file);
    return img;
  };

  const point = () => gallery.querySelectorAll(".panel:not([hidden])").forEach(panel => {
    const stack = panel.previousElementSibling;
    panel.style.setProperty("--notch", stack.offsetLeft + stack.offsetWidth / 2 - panel.offsetLeft + "px");
  });

  const collection = ([folder, files], i) => {
    const name = collectionName(folder);
    const cover = files.find(f => /^cover\./i.test(f)) || files[0];

    const stack = make("button", "stack",
      make("span", "pile", make("span", "front paper", picture(folder, cover, ""))),
      make("span", "name", name));
    stack.type = "button";
    stack.setAttribute("aria-expanded", "false");
    stack.setAttribute("aria-controls", "collection-" + (i + 1));

    const list = make("ul", "", ...files.map((file, n) => {
      const text = caption(file);
      const img = picture(folder, file, text || `${name}, photo ${n + 1} of ${files.length}`);
      const figure = make("figure", "paper", img);
      if (text) {
        const line = make("figcaption", "", text);
        line.setAttribute("aria-hidden", "true"); /* same words as the alt text: read once, not twice */
        figure.append(line);
      }
      const item = make("li", "", figure);
      img.onerror = () => item.remove(); /* a photo that can't load is left out */
      return item;
    }));

    const panel = make("section", "panel", list);
    panel.id = "collection-" + (i + 1);
    panel.setAttribute("aria-label", name + " photos");
    panel.hidden = true;

    stack.addEventListener("click", () => {
      const opening = panel.hidden;
      gallery.querySelectorAll(".stack").forEach(other => {
        const open = other === stack && opening;
        other.setAttribute("aria-expanded", open);
        other.nextElementSibling.hidden = !open;
      });
      point();
    });
    return [stack, panel];
  };

  /* folders looks like { "prague": ["bridge.jpg", "castle.jpg"] } */
  let shown;
  const show = folders => {
    const full = Object.entries(folders)
      .map(([folder, files]) => [folder, files.filter(isPhoto).sort(inOrder)])
      .filter(([, files]) => files.length)
      .sort((a, b) => inOrder(a[0], b[0]));
    const version = JSON.stringify(full);
    if (version === shown || gallery.querySelector(".panel:not([hidden])")) return;
    shown = version;
    gallery.replaceChildren(...full.flatMap(collection));
    if (!full.length) gallery.append(make("p", "", "No collections yet."));
  };

  /* ---------- Reading photo-list.js: "/folder" lines, each followed by its files ---------- */
  const fromList = text => {
    const folders = {};
    let files;
    text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).forEach(line => {
      if (line.startsWith("/")) files = folders[line.slice(1)] = [];
      else files?.push(line);
    });
    return folders;
  };

  /* ---------- Asking GitHub ---------- */
  const ask = async address => {
    const answer = await fetch("https://api.github.com/repos/" + address);
    if (!answer.ok) throw new Error(answer.status + " from GitHub");
    return answer.json();
  };
  const fromGitHub = async place => {
    const [owner, repo, ...path] = place.split("/").filter(Boolean);
    const name = path.pop();
    const up = path.map(encodeURIComponent).join("/");
    const here = (await ask(`${owner}/${repo}/contents/${up}`)).find(f => f.type === "dir" && f.name === name);
    if (!here) throw new Error("gallery folder not found on GitHub");
    const { tree } = await ask(`${owner}/${repo}/git/trees/${here.sha}?recursive=1`);
    const folders = {};
    tree.filter(f => f.type === "blob").forEach(f => {
      const [folder, file, deeper] = f.path.split("/");
      if (file && !deeper) (folders[folder] ||= []).push(file);
    });
    return folders;
  };
  /* Works out "owner/repo/path" from a github.io address, unless gallery.html names one */
  const places = () => {
    if (gallery.dataset.github) return [gallery.dataset.github];
    const owner = location.hostname.match(/^([^.]+)\.github\.io$/i)?.[1];
    if (!owner) return [];
    const path = decodeURIComponent(location.pathname).split("/").slice(1, -1).join("/");
    return [`${owner}/${owner}.github.io/${path}`, `${owner}/${path}`];
  };
  const refresh = async () => {
    try { /* GitHub limits how often one visitor can ask, so remember the answer for 10 minutes */
      const saved = JSON.parse(sessionStorage.getItem("gallery"));
      if (saved && Date.now() - saved.when < 600000) return show(saved.folders);
    } catch {}
    for (const place of places()) {
      try {
        const folders = await fromGitHub(place);
        show(folders);
        try { sessionStorage.setItem("gallery", JSON.stringify({ when: Date.now(), folders })); } catch {}
        return;
      } catch { /* try the next place; if none answers, photo-list.js stays on the page */ }
    }
  };

  show(fromList(window.PHOTO_LIST || ""));
  refresh();
  addEventListener("resize", point);
})();
