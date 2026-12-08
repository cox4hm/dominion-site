/* Dominion Contract prototype: small, dependency-free behaviors */
"use strict";

// The hero floor: carpet tiles in a quarter-turn layout, laid from one corner outward
(function floor() {
  const plane = document.getElementById("floor");
  if (!plane) return;
  const cols = 7, rows = 7;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = document.createElement("span");
      t.className = "tile" + ((r + c) % 2 ? " turn" : "") + (r === 3 && c > 1 && c < 5 ? " accent" : (r * c) % 5 === 1 ? " alt" : "");
      t.style.setProperty("--i", r + c * 1.2 + Math.random() * 0.6);   // installers work in diagonal passes
      plane.appendChild(t);
    }
  }
  const start = () => plane.parentElement.classList.add("laid");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) { start(); obs.disconnect(); }
    }, { threshold: 0.3 }).observe(plane);
  } else start();
})();

// Mobile menu
(function menu() {
  const btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
    btn.textContent = open ? "Close" : "Menu";
  });
  nav.addEventListener("click", (e) => {
    if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.textContent = "Menu"; }
  });
})();

// Market tabs (keyboard: arrow keys, Home, End)
(function tabs() {
  const list = document.querySelector('[role="tablist"]');
  if (!list) return;
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const select = (tab) => {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    }
  };
  list.addEventListener("click", (e) => { const t = e.target.closest('[role="tab"]'); if (t) select(t); });
  list.addEventListener("keydown", (e) => {
    const i = tabs.indexOf(document.activeElement);
    const next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const t = tabs[(next + tabs.length) % tabs.length];
    t.focus();
    select(t);
  });
})();

// Forms (quote and job application): this prototype has no server, so they confirm locally and say so
(function forms() {
  document.querySelectorAll("form.qform").forEach((f) => {
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const missing = [...f.querySelectorAll("[required]")].filter((i) => !i.value.trim() || (i.type === "email" && !i.checkValidity()));
      f.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid"));
      if (missing.length) {
        missing.forEach((i) => i.setAttribute("aria-invalid", "true"));
        missing[0].focus();
        return;
      }
      let done = f.querySelector(".form-done");
      if (!done) {
        done = document.createElement("p");
        done.className = "form-done";
        done.setAttribute("role", "status");
        f.appendChild(done);
      }
      done.innerHTML = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 2 28 15 15 28 2 15Z" fill="none" stroke="#de8a29" stroke-width="2"/>' +
        '<path d="M9 15.5l4 4 8-9" fill="none" stroke="#0f1f3a" stroke-width="2.4"/></svg>';
      done.append("Thanks. In this prototype the form isn't connected, so nothing was sent. " +
                  "On the live site, this would go to the Dominion Contract team.");
    });
  });
  // "Apply" buttons choose that position in the application form
  document.querySelectorAll("[data-position]").forEach((a) => a.addEventListener("click", () => {
    const sel = document.getElementById("a-pos");
    if (sel) sel.value = a.dataset.position;
  }));
})();

// Products page: the section menu marks the section you're reading
(function scrollspy() {
  const sub = document.getElementById("subnav");
  if (!sub || !("IntersectionObserver" in window)) return;
  const links = [...sub.querySelectorAll("a")];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const visible = new Map();
  const bar = sub.querySelector("nav");
  const pill = document.createElement("span");          // one highlight that slides from section to section
  pill.className = "subnav-pill";
  pill.setAttribute("aria-hidden", "true");
  bar.prepend(pill);
  sub.classList.add("has-pill");
  let current = null;
  const place = () => {
    const a = links.find((l) => l.getAttribute("aria-current") === "true");
    if (!a) return;
    Object.assign(pill.style, { width: a.offsetWidth + "px", height: a.offsetHeight + "px",
                                transform: `translate(${a.offsetLeft}px, ${a.offsetTop}px)`, opacity: "1" });
  };
  const mark = (id) => {
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      const on = a.getAttribute("href") === "#" + id;
      a.setAttribute("aria-current", on ? "true" : "false");
      if (on) bar.scrollTo({ left: a.offsetLeft - 20, behavior: "smooth" });
    });
    place();
  };
  window.addEventListener("resize", place);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
    // the first section (in page order) that is meaningfully on screen
    const first = sections.find((sec) => (visible.get(sec.id) || 0) > 0.05);
    if (first) mark(first.id);
  }, { rootMargin: "-140px 0px -40% 0px", threshold: [0, 0.05, 0.25, 0.5, 0.75, 1] });
  sections.forEach((sec) => io.observe(sec));
})();

// Projects page: filter the client list; cards glide to their new places (FLIP)
(function clientFilter() {
  const grid = document.getElementById("client-grid");
  if (!grid) return;
  const buttons = [...document.querySelectorAll("[data-filter]")];
  const items = [...grid.children];
  const status = document.getElementById("filter-status");
  buttons.forEach((b) => {
    const n = b.dataset.filter === "all" ? items.length : items.filter((i) => i.dataset.m === b.dataset.filter).length;
    b.querySelector(".n").textContent = n;
  });
  const motion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
  buttons.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.filter;
    buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const before = new Map(items.filter((i) => !i.hidden).map((i) => [i, i.getBoundingClientRect()]));
    items.forEach((i) => { i.hidden = !(f === "all" || i.dataset.m === f); });
    const shown = items.filter((i) => !i.hidden);
    if (status) status.textContent = `Showing ${shown.length} clients`;
    if (!motion) return;
    shown.forEach((i, k) => {
      const now = i.getBoundingClientRect(), was = before.get(i);
      const anim = was
        ? [{ transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` }, { transform: "none" }]
        : [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }];
      i.animate(anim, { duration: 420, delay: was ? 0 : Math.min(k, 12) * 18, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" });
    });
  }));
})();

// ------------------------------------------------------------ motion
const motionOK = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

// Header slims once the page scrolls; scroll-linked work shares one animation frame
(function scrolling() {
  const header = document.querySelector(".site-header");
  const steps = document.getElementById("steps");
  const items = steps ? [...steps.children] : [];
  let queued = false;
  const update = () => {
    queued = false;
    header.classList.toggle("scrolled", window.scrollY > 12);
    if (!steps || !motionOK) return;
    // the job's progress line fills as the section moves up the screen
    const r = steps.getBoundingClientRect(), vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.35)));
    steps.style.setProperty("--p", p.toFixed(3));
    items.forEach((li, i) => li.classList.toggle("lit", p >= (i + 0.15) / items.length));
  };
  window.addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

// Things that arrive as they scroll into view: samples unroll, photos reveal edge to edge, the timeline draws
(function reveals() {
  const targets = document.querySelectorAll("[data-reveal]");
  targets.forEach((t) => {
    [...t.querySelectorAll(".sample, .project, .year, .team li, .openings li")].forEach((el, i) => el.style.setProperty("--d", i));
    t.querySelectorAll(".swatch").forEach((sw) => sw.style.setProperty("--w", sw.offsetWidth + "px"));
  });
  if (!motionOK || !("IntersectionObserver" in window)) { targets.forEach((t) => t.classList.add("in")); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
  targets.forEach((t) => io.observe(t));
  window.addEventListener("resize", () =>
    document.querySelectorAll(".swatch").forEach((sw) => sw.style.setProperty("--w", sw.offsetWidth + "px")));
})();

// An amber marker glides under whichever menu item the pointer is on
(function navInk() {
  const nav = document.getElementById("nav"), ink = nav && nav.querySelector(".nav-ink");
  if (!ink) return;
  nav.querySelectorAll("a").forEach((a) => {
    a.addEventListener("mouseenter", () => {
      if (nav.classList.contains("open")) return;
      ink.style.width = a.offsetWidth + "px";
      ink.style.transform = `translateX(${a.offsetLeft}px)`;
      ink.style.opacity = "1";
    });
  });
  nav.addEventListener("mouseleave", () => { ink.style.opacity = "0"; });
})();

// Market tabs: the amber bar slides to the chosen tab and that market's list arrives item by item
(function tabInk() {
  const list = document.querySelector('[role="tablist"]'), ink = list && list.querySelector(".tab-ink");
  if (!ink) return;
  const place = () => {
    const t = list.querySelector('[aria-selected="true"]');
    const vertical = getComputedStyle(list).flexDirection === "column";
    if (vertical) {
      Object.assign(ink.style, { width: "4px", height: t.offsetHeight + "px", top: "0", bottom: "", left: "-3px",
                                 transform: `translateY(${t.offsetTop}px)` });
    } else {
      Object.assign(ink.style, { height: "4px", width: t.offsetWidth + "px", top: "", bottom: "-3px", left: "0",
                                 transform: `translateX(${t.offsetLeft - list.scrollLeft}px)` });
    }
  };
  const replay = () => {
    const panel = document.getElementById(list.querySelector('[aria-selected="true"]').getAttribute("aria-controls"));
    panel.querySelectorAll("li").forEach((li, i) => li.style.setProperty("--d", i));
    panel.classList.remove("enter"); void panel.offsetWidth; panel.classList.add("enter");
  };
  list.addEventListener("click", () => requestAnimationFrame(() => { place(); replay(); }));
  list.addEventListener("keydown", () => requestAnimationFrame(() => { place(); replay(); }));
  list.addEventListener("scroll", place, { passive: true });
  window.addEventListener("resize", place);
  place();
})();

// Products page: the floor finder. Every answer re-scores the six materials; the best match and the
// runner-up show beside the questions, with the reasons drawn from what each answer favored.
// The finder's rules live here so the "About this prototype" page can explain them with the same numbers.
const FINDER = (function () {
  const M = {
    carpet:  { name: "Carpet", quote: "Carpet", id: "carpet" },
    rtile:   { name: "Resilient tile (VCT or LVT)", quote: "Resilient tile", id: "resilient-tile" },
    rsheet:  { name: "Resilient sheet", quote: "Resilient sheet", id: "resilient-sheet" },
    tile:    { name: "Ceramic or porcelain tile", quote: "Ceramic or porcelain tile", id: "tile" },
    wood:    { name: "Hardwood", quote: "Hardwood", id: "hardwood" },
    athletic:{ name: "Athletic flooring", quote: "Athletic", id: "athletic" },
  };
  // answer -> { material: [points, reason] }
  const S = {
    space: {
      office: { carpet: [3, "the usual choice for offices and corporate spaces"], rtile: [1, "works in break rooms and corridors"], wood: [1, "for a reception area that should impress"] },
      school: { rtile: [3, "standard for school corridors and classrooms"], carpet: [2, "carpet tile is common in classrooms and libraries"], rsheet: [1, "ideal for education, with no seams to collect dirt"] },
      health: { rsheet: [3, "seamless and hygienic: the go-to for healthcare"], rtile: [2, "low-maintenance tile for clinics and offices"] },
      wet:    { tile: [3, "made for restrooms, kitchens and lobbies"], rsheet: [1, "heat-welded seams keep water out"] },
      gym:    { athletic: [5, "built for gyms, courts, rehab and therapy spaces"] },
      hotel:  { carpet: [3, "quiet, warm corridors and rooms"], wood: [1, "a natural look for lobbies and suites"], tile: [1, "for lobbies and baths"] },
      retail: { rtile: [3, "durable and easy to keep clean on a sales floor"], tile: [1, "for entrances that take a beating"] },
    },
    traffic: {
      light:   { carpet: [1, "comfortable where traffic is light"], wood: [1, "hardwood lasts where traffic is light"] },
      heavy:   { rtile: [1, "stands up to heavy foot traffic"], tile: [1, "takes heavy traffic for decades"], carpet: [1, "carpet tile is built for high-traffic spaces"] },
      rolling: { rsheet: [2, "holds up to carts and rolling loads"], rtile: [1, "a hard surface that carts roll easily on"], carpet: [-2, ""], athletic: [-1, ""] },
    },
    priority: {
      clean:  { rsheet: [2, "no seams for dirt or germs to hide in"], tile: [1, "wipes clean"], rtile: [1, "low maintenance"] },
      quiet:  { carpet: [2, "the quietest floor underfoot"], athletic: [1, "cushioned systems are easy on joints"] },
      look:   { wood: [2, "natural beauty with long-term value"], tile: [1, "a wide range of sizes and finishes"] },
      upkeep: { rtile: [1, "low maintenance"], tile: [1, "very little upkeep"], rsheet: [1, "simple to clean"] },
    },
    water: {
      dry:    { carpet: [1, ""], wood: [1, ""] },
      spills: { rtile: [1, "shrugs off spills"], rsheet: [1, "shrugs off spills"] },
      wet:    { tile: [2, "the right floor where it's regularly wet"], rsheet: [1, "sealed seams for wet areas"], carpet: [-3, ""], wood: [-3, ""] },
    },
  };
  const JOB = {
    new: "Dominion installs it from the bare slab, working with the general contractor's schedule.",
    replace: "Preparation comes first: tearing out the old floor, leveling, patching and moisture control, so the new one lasts.",
    fix: "Dominion also repairs worn or damaged floors, and sands and refinishes hardwood, so replacing it may not be needed.",
  };

  function score(a) {
    const total = Object.fromEntries(Object.keys(M).map((k) => [k, { pts: 0, why: [], parts: [] }]));
    for (const [q, v] of Object.entries(a)) {
      for (const [m, [p, why]] of Object.entries((S[q] || {})[v] || {})) {
        total[m].pts += p;
        total[m].parts.push(p);
        if (p > 0 && why) total[m].why.push(why);
      }
    }
    return Object.entries(total).sort((x, y) => y[1].pts - x[1].pts);
  }
  return { M, S, JOB, score };
})();

(function finder() {
  const form = document.getElementById("finder-form"), out = document.getElementById("finder-result");
  if (!form || !out) return;
  const { M, JOB, score } = FINDER;
  function answers() {
    const a = {};
    new FormData(form).forEach((v, k) => { a[k] = v; });
    return a;
  }
  function swatch(id) {
    // the material's photo from its section below (the drawn sample if there's no photo)
    const pic = document.querySelector(`#${id} .swatch .ph`) || document.querySelector(`#${id} .swatch svg`);
    if (!pic) return document.createElement("span");
    const c = pic.cloneNode(true);
    if (c.tagName === "IMG") { c.loading = "eager"; c.sizes = "420px"; }
    return c;
  }
  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };

  function render() {
    const a = answers(), n = Object.keys(a).length;
    if (!n) { out.classList.remove("has"); out.replaceChildren(out.dataset.empty ? document.createRange().createContextualFragment(out.dataset.empty) : ""); return; }
    const ranked = score(a).filter(([, r]) => r.pts > 0);
    out.classList.add("has");
    const box = h("div", "finder-card");
    if (!ranked.length) {
      box.append(h("p", "finder-progress", `${n} of 5 answered`), h("h3", null, "Let's talk it through."),
        h("p", null, "That mix doesn't point to one material. Call the office or send the plans and a project manager will recommend one."));
      out.replaceChildren(box);
      return;
    }
    const [bestKey, best] = ranked[0], m = M[bestKey];
    const sw = h("div", "finder-swatch");
    sw.append(swatch(m.id));
    const why = h("ul", "finder-why");
    for (const w of [...new Set(best.why)].slice(0, 4)) why.append(h("li", null, w.charAt(0).toUpperCase() + w.slice(1) + "."));
    const actions = h("div", "finder-actions");
    const see = h("a", "btn btn-navy", `See ${m.name.split(" (")[0].toLowerCase()}`);
    see.href = `#${m.id}`;
    const q = h("a", "btn btn-amber", "Ask for a quote");
    q.href = `contact.html?floor=${encodeURIComponent(m.quote)}&space=${encodeURIComponent(form.querySelector(`input[name="space"]:checked + span`)?.textContent || "")}#quote`;
    actions.append(see, q);
    box.append(h("p", "finder-progress", n < 5 ? `${n} of 5 answered · keep going to sharpen it` : "All 5 answered"),
               h("p", "finder-label", "Your best match"), sw, h("h3", null, m.name), why);
    if (ranked[1] && ranked[1][1].pts >= best.pts - 1) {
      const alt = h("p", "finder-alt");
      const link = h("a", null, M[ranked[1][0]].name);
      link.href = `#${M[ranked[1][0]].id}`;
      alt.append("Also worth a look: ", link, ranked[1][1].why[0] ? `, ${ranked[1][1].why[0]}.` : ".");
      box.append(alt);
    }
    if (a.job) box.append(h("p", "finder-job", JOB[a.job]));
    box.append(actions);
    out.replaceChildren(box);
    box.classList.add("enter");
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.remove("enter")));
  }
  out.dataset.empty = out.innerHTML;
  form.addEventListener("change", render);
  form.addEventListener("reset", () => setTimeout(render, 0));
})();

// Contact page: a quote started from the floor finder arrives with the flooring chosen
(function quotePrefill() {
  const p = new URLSearchParams(location.search), sel = document.getElementById("f-type"), msg = document.getElementById("f-msg");
  if (!p.get("floor") || !sel) return;
  const opt = [...sel.options].find((o) => o.textContent === p.get("floor"));
  if (opt) sel.value = opt.textContent;
  if (msg && p.get("space") && !msg.value) msg.value = `Space: ${p.get("space")}. Suggested by the floor finder: ${p.get("floor")}.`;
})();

// "About this prototype" page: a clickable diagram of the floor finder and of the page build.
// The finder numbers are worked out from FINDER, the same rules the Products page uses.
(function how() {
  const pipe = document.getElementById("pipe"), detail = document.getElementById("pipe-detail");
  if (!pipe || !detail) return;
  const { M, S, score } = FINDER;
  const d = pipe.dataset;
  const rules = Object.values(S).flatMap((q) => Object.values(q).flatMap((a) => Object.values(a)));
  const minus = rules.filter(([p]) => p < 0).length;

  // three real spaces, scored by the finder's own rules
  const EXAMPLES = {
    clinic: { label: "Clinic hallway", a: { space: "health", traffic: "rolling", priority: "clean", water: "spills" },
              says: "Hospital or clinic, carts and beds, easy to clean, occasional spills" },
    school: { label: "School corridor", a: { space: "school", traffic: "heavy", priority: "upkeep", water: "spills" },
              says: "School, heavy foot traffic, low upkeep, occasional spills" },
    hotel:  { label: "Hotel corridor", a: { space: "hotel", traffic: "light", priority: "quiet", water: "dry" },
              says: "Hotel, light foot traffic, quiet underfoot, stays dry" },
  };
  let example = "clinic";
  const SHORT = { carpet: "Carpet", rtile: "Resilient tile", rsheet: "Resilient sheet", tile: "Porcelain tile", wood: "Hardwood", athletic: "Athletic" };

  const PIPES = {
    finder: [
      { name: "Five questions", tag: "Space, traffic, priority, water, job",
        what: "The visitor answers in any order. The result updates after every answer, so one click already gives a suggestion.",
        fact: `${Object.keys(S).length} of the 5 answers score the materials. The fifth, what kind of job it is, adds a note about preparation or repair instead.` },
      { name: "Points per material", tag: `${rules.length} scoring rules`,
        what: "Each answer gives points to the materials that suit it, and takes points from the ones that don't. Carpet and hardwood lose 3 points in a space that's regularly wet.",
        fact: `${rules.length} rules across ${Object.keys(M).length} materials, ${minus} of them penalties.`, example: true },
      { name: "Rank", tag: "Best match plus a runner-up",
        what: "The six totals are sorted. The top one is the best match. The runner-up is shown too when it's within one point, because then it's a real choice.",
        fact: "Materials that end at zero or below are never suggested.", example: true },
      { name: "Reasons", tag: "Up to four, from your answers",
        what: "The reasons under the match are the ones attached to the answers that gave it points, so the visitor sees why, not just what.",
        fact: "If no material scores, the finder says so and suggests calling the office instead of guessing." },
      { name: "Quote", tag: "Contact form, filled in",
        what: "\"Ask for a quote\" opens the contact form with the space and the suggested floor already written in the message.",
        fact: "In this prototype the form confirms on screen but doesn't send anything." },
    ],
    build: [
      { name: "Page parts", tag: `${d.sources} page bodies + shared parts`,
        what: "Each page's content is its own file. The footer and the drawn material swatches are written once and shared.",
        fact: "Editing the phone number in one place changes it on every page." },
      { name: "Build script", tag: "build.py",
        what: "A short Python script wraps every page in the same head and header: title, description, share preview, business details for search engines, and the menu.",
        fact: `It also swaps in the ${d.photos} photos, so a real job photo dropped into one folder replaces the stock one on the next build.` },
      { name: "Plain HTML", tag: "No framework",
        what: "The output is ordinary HTML, CSS and JavaScript. Nothing to install, and nothing on a server that can break.",
        fact: `${d.pages} customer pages, plus this one and a "page not found" page.` },
      { name: "GitHub Pages", tag: "Free hosting",
        what: "Pushing to GitHub publishes the site within a minute or two.",
        fact: "Every page tells search engines not to list it, so it can't be mistaken for dominioncontract.com." },
      { name: "In the browser", tag: "site.js",
        what: "One small script adds the menu, tabs, client filter, floor finder and page transitions.",
        fact: "With scripts off, every page's text and photos still show; only the interactive parts stop." },
    ],
  };
  let route = "finder", pick = 0;

  const h = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  function tally() {
    const ex = EXAMPLES[example];
    const wrap = h("div", "tally");
    const chips = h("div", "tally-pick");
    chips.setAttribute("role", "radiogroup");
    chips.setAttribute("aria-label", "Example space");
    for (const [k, e] of Object.entries(EXAMPLES)) {
      const b = h("button", null, e.label);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", String(k === example));
      b.addEventListener("click", () => { example = k; render(); });
      chips.append(b);
    }
    wrap.append(chips, h("p", "tally-says", ex.says));
    const ranked = score(ex.a), top = Math.max(1, ranked[0][1].pts);
    const list = h("ol", "tally-bars");
    ranked.forEach(([k, r], i) => {
      const li = h("li", i === 0 && r.pts > 0 ? "top" : null);
      const name = h("span", "tally-name", SHORT[k]);
      const bar = h("span", "tally-bar");
      const fill = h("i");
      fill.style.width = `${Math.max(0, r.pts) / top * 100}%`;
      bar.append(fill);
      const sum = r.parts.length ? r.parts.map((p, j) => (j ? (p < 0 ? " − " : " + ") : (p < 0 ? "−" : "")) + Math.abs(p)).join("") : "0";
      const val = h("span", "tally-val", r.parts.length > 1 ? `${sum} = ${r.pts}` : String(r.pts));
      li.append(name, bar, val);
      list.append(li);
    });
    wrap.append(list);
    const [bk, best] = ranked[0], second = ranked[1][1];
    wrap.append(h("p", "tally-note", second.pts > 0 && second.pts >= best.pts - 1
      ? `${M[bk].name} wins, and ${M[ranked[1][0]].name.split(" (")[0].toLowerCase()} is close enough to show as well.`
      : `${M[bk].name} wins by ${best.pts - second.pts} points, so it's shown on its own.`));
    return wrap;
  }

  function render() {
    const steps = PIPES[route];
    pipe.replaceChildren(...steps.map((s, i) => {
      const li = h("li");
      const b = h("button", "pipe-step");
      b.type = "button";
      b.setAttribute("aria-pressed", String(i === pick));
      b.append(h("span", "pipe-n", String(i + 1)), h("span", "pipe-name", s.name), h("span", "pipe-tag", s.tag));
      b.addEventListener("click", () => { pick = i; render(); });
      li.append(b);
      return li;
    }));
    const s = steps[pick];
    const box = h("div", "pipe-card");
    box.append(h("p", "pipe-of", `Step ${pick + 1} of ${steps.length}`), h("h3", null, s.name), h("p", null, s.what),
               h("p", "pipe-fact", s.fact));
    if (s.example) box.append(tally());
    detail.replaceChildren(box);
  }

  document.querySelectorAll(".how-route [data-route]").forEach((b) => b.addEventListener("click", () => {
    route = b.dataset.route; pick = 0;
    document.querySelectorAll(".how-route [data-route]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    render();
  }));
  render();
})();
