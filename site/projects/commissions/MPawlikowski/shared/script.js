/* ==========================================================================
   SCRIPT: makes the intro, prose/poetry switch, timeline and contact form work.
   (The gallery has its own script, in the gallery folder.) You shouldn't need to change this file:
     - words, links and photos are in the .html files
     - colors, sizes and speeds are in shared/settings.css
   ========================================================================== */
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Reads a time such as "1.6s" from settings.css, in milliseconds */
const time = (name, backup) => {
  const text = getComputedStyle(root).getPropertyValue(name).trim();
  const n = parseFloat(text);
  return Number.isNaN(n) ? backup : n * (text.endsWith("ms") ? 1 : 1000);
};
const skipWith = action =>
  ["keydown", "pointerdown", "wheel"].forEach(e => addEventListener(e, action, { once: true, passive: true }));

/* ---------- Homepage intro: any key, click or scroll skips it ---------- */
if (root.classList.contains("intro")) {
  const link = document.querySelector(".site-name a");
  const name = link.textContent.trim();
  const letters = [...name];
  /* uneven on purpose, like a hand on the keys; always adds up to the set time */
  const beats = letters.map((l, i) => (l === " " ? 1.6 : 1) + (i * 7 % 5) * .15);
  const beat = time("--intro-typing-time", 1600) / beats.reduce((a, b) => a + b);
  let timer;

  const end = () => {
    clearTimeout(timer);
    link.textContent = name;
    link.removeAttribute("aria-label");
    root.classList.remove("intro", "typed");
  };
  const type = i => {
    link.textContent = letters.slice(0, i).join("") || "\u200b";
    timer = i < letters.length
      ? setTimeout(type, beats[i] * beat, i + 1)
      : setTimeout(() => {
          root.classList.add("typed");
          timer = setTimeout(end, time("--intro-fade-time", 1000));
        }, 250);
  };
  link.setAttribute("aria-label", name); /* screen readers get the whole name at once */
  link.textContent = "\u200b";
  timer = setTimeout(type, 250, 0);
  skipWith(end);
}

/* ---------- Portfolio: one switch per <section class="pieces"> ---------- */
const sections = [...document.querySelectorAll(".pieces")];
if (sections.length > 1) {
  const list = document.createElement("div");
  list.className = "tabs";
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Type of writing");

  const tabs = sections.map((section, i) => {
    section.id ||= "section-" + (i + 1);
    const tab = document.createElement("button");
    const word = document.createElement("span");
    word.className = "inked";
    word.textContent = section.querySelector("h2").textContent;
    tab.append(word);
    tab.type = "button";
    tab.id = "tab-" + section.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", section.id);
    section.setAttribute("role", "tabpanel");
    section.setAttribute("aria-labelledby", tab.id);
    tab.addEventListener("click", () => {
      select(i);
      history.replaceState(null, "", "#" + section.id);
    });
    list.append(tab);
    return tab;
  });
  const select = chosen => tabs.forEach((tab, i) => {
    tab.setAttribute("aria-selected", i === chosen);
    tab.tabIndex = i === chosen ? 0 : -1;
    sections[i].hidden = i !== chosen;
  });
  list.addEventListener("keydown", e => {
    const i = tabs.indexOf(document.activeElement);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = tabs[(to + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });
  sections[0].before(list);
  select(Math.max(0, sections.findIndex(s => "#" + s.id === location.hash)));
}

/* ---------- Timeline ---------- */
const timeline = document.querySelector(".timeline");
if (timeline) {
  const track = timeline.querySelector(".track");
  const events = [...track.querySelectorAll(".event")].map((item, i) => {
    const button = item.querySelector("button");
    const summary = item.querySelector(".event-summary");
    summary.id = "event-" + (i + 1);
    summary.setAttribute("role", "region");
    summary.setAttribute("aria-label", button.textContent.trim());
    summary.hidden = true;
    button.setAttribute("aria-controls", summary.id);
    button.setAttribute("aria-expanded", "false");
    return { item, button, summary, year: parseInt(button.textContent.replace(/[^\d-]/g, ""), 10) };
  });

  /* Earliest first, whatever order they are written in */
  events.sort((a, b) => a.year - b.year || 0);
  track.append(...events.map(e => e.item));

  /* Space the years out: 6rem a year, but never closer than 15rem or further than 48rem */
  let at = 0;
  events.forEach((e, i) => {
    if (i) at += Math.min(48, Math.max(15, Math.abs(e.year - events[i - 1].year) * 6 || 0));
    e.item.style.setProperty("--at", at + "rem");
  });
  track.style.setProperty("--length", at + "rem");
  timeline.classList.add("ready");
  /* Summaries are written next to their year, but shown under the strip */
  timeline.after(...events.map(e => e.summary));

  const last = () => timeline.scrollWidth - timeline.clientWidth;
  const behavior = calm ? "auto" : "smooth";
  let rewinding = !calm;

  events.forEach(({ item, button, summary }) => button.addEventListener("click", () => {
    if (rewinding) return;
    const opening = summary.hidden;
    events.forEach(e => {
      const open = e.button === button && opening;
      e.button.setAttribute("aria-expanded", open);
      e.summary.hidden = !open;
    });
    if (!opening) return;
    timeline.scrollTo({ left: item.offsetLeft - timeline.clientWidth / 2, behavior });
    summary.scrollIntoView({ block: "nearest", behavior });
  }));

  /* Start at the end, run back to the beginning, then let the years be clicked.
     Any key, click or scroll jumps to the beginning. */
  const finish = () => {
    if (!rewinding) return;
    rewinding = false;
    timeline.scrollLeft = 0;
    events.forEach(e => e.button.removeAttribute("aria-disabled"));
  };
  if (rewinding) {
    events.forEach(e => e.button.setAttribute("aria-disabled", "true"));
    timeline.scrollLeft = last();
    const length = Math.max(1, time("--timeline-rewind-time", 4500)), pause = 600;
    let start;
    const frame = now => {
      if (!rewinding) return;
      start ??= now;
      const t = Math.min(Math.max(now - start - pause, 0) / length, 1);
      timeline.scrollLeft = last() * (1 - (t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2));
      t < 1 ? requestAnimationFrame(frame) : finish();
    };
    requestAnimationFrame(frame);
    skipWith(finish);
  }

  /* An ordinary mouse wheel moves the strip sideways until it reaches either end */
  timeline.addEventListener("wheel", e => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.ctrlKey) return;
    if (e.deltaY < 0 ? timeline.scrollLeft <= 0 : timeline.scrollLeft >= last() - 1) return;
    e.preventDefault();
    timeline.scrollLeft += e.deltaY;
  }, { passive: false });
}

/* ---------- Contact: opens the visitor's email app with the message filled in.
   If the form's action is a form service address instead, this steps aside. ---------- */
const form = document.querySelector("form.letter");
if (form && form.action.startsWith("mailto:")) {
  form.addEventListener("submit", e => {
    e.preventDefault();
    const { name, email, message } = Object.fromEntries(new FormData(form));
    const subject = encodeURIComponent(`Message from ${name}`);
    const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
    location.href = `${form.action}?subject=${subject}&body=${body}`;
    form.querySelector('[role="status"]').textContent =
      "Your message is ready in your email app. Press send there to finish. If nothing opened, email the address below.";
  });
}
