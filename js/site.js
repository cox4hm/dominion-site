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
(function finder() {
  const form = document.getElementById("finder-form"), out = document.getElementById("finder-result");
  if (!form || !out) return;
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

  function answers() {
    const a = {};
    new FormData(form).forEach((v, k) => { a[k] = v; });
    return a;
  }
  function score(a) {
    const total = Object.fromEntries(Object.keys(M).map((k) => [k, { pts: 0, why: [] }]));
    for (const [q, v] of Object.entries(a)) {
      for (const [m, [p, why]] of Object.entries((S[q] || {})[v] || {})) {
        total[m].pts += p;
        if (p > 0 && why) total[m].why.push(why);
      }
    }
    return Object.entries(total).sort((x, y) => y[1].pts - x[1].pts);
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
