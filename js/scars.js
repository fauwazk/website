/* =====================================================================
   02 THE SCARS
   An atlas of extractive landscapes: a field of satellite images, a
   mineral filter, a small DRC locator and a temporal viewer.

   Rules this file keeps (see AUDIT.md, section 8):
   - every site, date, credit and path is read from the manifest;
   - images are shown with object-fit: contain, never cropped, recoloured
     or filtered, and nothing is drawn over them (the Google Earth credit
     sits in the bottom-left corner of every image);
   - the slider stops only on real dates and always settles on a real
     image; the ~300 ms crossfade blends two real images, nothing more;
   - the 2560 px viewer images load only when a site is opened, and
     only the neighbouring dates are preloaded.
   ===================================================================== */

window.Scars = (() => {
  const S = ATLAS.scars;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
                  "August", "September", "October", "November", "December"];
  const fmtDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
  const year = (iso) => iso.slice(0, 4);
  const time = (iso) => Date.parse(iso + "T00:00:00Z");
  const colourOf = (s) => (S.minerals[s.mineral_group] || {}).colour || "#8d8d8d";
  const pad2 = (n) => String(n).padStart(2, "0");
  const place = (s) => [s.province, s.territoire].filter(Boolean).join(" · ");
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Anchors first, in the chosen order, then the atlas-only sites. */
  function orderSites(sites) {
    const anchors = sites.filter((s) => s.anchor).sort((a, b) => a.anchor_order - b.anchor_order);
    const rest = sites.filter((s) => !s.anchor);
    return [...anchors, ...rest].map((s, i) => Object.assign(s, { n: pad2(i + 1) }));
  }

  /* ---------------------------------------------------------------
     TEMPORAL VIEWER (used in the site viewer and in the four cases)
     --------------------------------------------------------------- */
  function createViewer(root, site, opts = {}) {
    const imgs = site.images.slice().sort((a, b) => time(a.date) - time(b.date));
    const [w, h] = imgs[0].web_px;

    root.classList.add("sv");
    root.innerHTML = `
      <div class="sv-frame" style="aspect-ratio:${w} / ${h}">
        <img class="sv-img" alt="" loading="lazy" decoding="async">
        <img class="sv-img" alt="" loading="lazy" decoding="async">
      </div>
      <p class="sv-credit"></p>
      <div class="sv-controls">
        <div class="sv-years" role="group" aria-label="Imagery dates for ${esc(site.name)}">
          ${imgs.map((im, i) => `${i ? '<span class="sv-gap" aria-hidden="true"></span>' : ""}<button type="button" class="sv-year" data-i="${i}" aria-label="${fmtDate(im.date)}">${year(im.date)}</button>`).join("")}
        </div>
      </div>
      <div class="sv-readout">
        <span class="sv-date"></span>
        <span class="sv-note"></span>
      </div>`;

    const [imA, imB] = root.querySelectorAll(".sv-img");
    let front = imA, back = imB;
    const credit = root.querySelector(".sv-credit");
    const dateEl = root.querySelector(".sv-date");
    const noteEl = root.querySelector(".sv-note");
    const yearsEl = root.querySelector(".sv-years");
    const years = [...root.querySelectorAll(".sv-year")];
    let cur = -1, token = 0, loaded = false;
    let chosen = Math.min(Math.max(opts.start ?? 0, 0), imgs.length - 1);   // the date the reader settled on

    function preload(i) { if (imgs[i]) { const p = new Image(); p.src = imgs[i].web; } }

    function setReadout(i) {
      const im = imgs[i];
      dateEl.textContent = fmtDate(im.date);
      noteEl.textContent = im.note || "";
      credit.textContent = im.credit;
      years.forEach((b, k) => { b.classList.toggle("is-on", k === i); b.setAttribute("aria-pressed", k === i); });
      return `Satellite image of ${site.name}, ${fmtDate(im.date)}.`;
    }

    function go(i) {
      i = Math.min(Math.max(i, 0), imgs.length - 1);
      if (i === cur && loaded) return;
      cur = i;
      loaded = true;
      const my = ++token;
      const alt = setReadout(i);
      const im = imgs[i];
      // The incoming image fades in on top of the outgoing one, which stays
      // fully visible underneath: only two real images are ever blended.
      const inc = back;
      inc.classList.remove("is-top", "is-shown");
      inc.alt = alt;
      let shown = false;
      const reveal = () => {
        if (shown || my !== token) return;
        shown = true;
        const old = front;
        old.classList.remove("is-top");
        inc.classList.add("is-top");
        void inc.offsetWidth;
        inc.classList.add("is-shown");
        front = inc; back = old; preload(i - 1); preload(i + 1);
        setTimeout(() => { if (my === token) old.classList.remove("is-shown"); }, S.crossfadeMs + 40);
      };
      inc.onload = reveal;
      inc.onerror = reveal;
      inc.src = im.web;
      if (inc.complete && inc.naturalWidth) reveal();
    }

    /* ---- Years: hover to preview, click to stay ---- */
    years.forEach((b) => {
      const i = +b.dataset.i;
      b.addEventListener("mouseenter", () => go(i));
      b.addEventListener("focus", () => go(i));
      b.addEventListener("click", () => { chosen = i; go(i); });
    });
    // Leaving the years without clicking returns to the chosen date.
    yearsEl.addEventListener("mouseleave", () => go(chosen));

    function step(d) { chosen = Math.min(Math.max(cur + d, 0), imgs.length - 1); go(chosen); }
    yearsEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { step(1); years[cur].focus(); e.preventDefault(); e.stopPropagation(); }
      if (e.key === "ArrowLeft") { step(-1); years[cur].focus(); e.preventDefault(); e.stopPropagation(); }
    });

    if (opts.lazy) setReadout(chosen); else go(chosen);   // lazy viewers wait for load()

    return {
      load: () => { if (!loaded) go(chosen); },
      step,
      go,
      get index() { return cur; },
      count: imgs.length,
    };
  }

  /* ---------------------------------------------------------------
     DRC LOCATOR (drawn in the atlas and again, small, in the viewer)
     --------------------------------------------------------------- */
  function drawLocator(svgEl, geo, sites, { width, height, padding = 10, labels = true } = {}) {
    const svg = d3.select(svgEl).attr("viewBox", `0 0 ${width} ${height}`);
    svg.selectAll("*").remove();
    const proj = d3.geoMercator().fitExtent([[padding, padding], [width - padding, height - padding]], geo.drc);
    const path = d3.geoPath(proj);
    svg.append("path").attr("class", "loc-drc").attr("d", path(geo.drc));
    if (geo.lakes) {
      svg.append("g").attr("class", "loc-lakes").selectAll("path").data(geo.lakes.features).join("path").attr("d", path);
    }
    const pts = sites.map((s) => ({ s, x: proj([s.longitude, s.latitude])[0], y: proj([s.longitude, s.latitude])[1] }));
    // Labels go right of their dot, unless another dot is very close on
    // that side (Kamilombe and Mutoshi are ~14 km apart): then left.
    pts.forEach((p) => {
      const clash = pts.find((q) => q !== p && Math.hypot(q.x - p.x, q.y - p.y) < 22 && q.x >= p.x && q.s.n > p.s.n);
      p.side = clash ? -1 : 1;
    });
    const g = svg.append("g").selectAll("g").data(pts).join("g")
      .attr("class", "loc-site").attr("data-id", (p) => p.s.id)
      .attr("transform", (p) => `translate(${p.x},${p.y})`);
    g.append("circle").attr("class", "loc-halo").attr("r", 9);
    g.append("circle").attr("class", "loc-dot").attr("r", 3.6).attr("fill", (p) => colourOf(p.s));
    if (labels) {
      g.append("text").attr("class", "loc-label")
        .attr("x", (p) => p.side * 8).attr("dy", "0.35em")
        .attr("text-anchor", (p) => (p.side > 0 ? "start" : "end"))
        .text((p) => p.s.n);
    }
    g.append("circle").attr("class", "loc-hit").attr("r", 10);
    return g;
  }

  /* ---------------------------------------------------------------
     THE ESSAY: atlas, filter, locator, viewer, four cases
     --------------------------------------------------------------- */
  function init() {
    const chapter = document.getElementById("the-scars");
    const grid = document.getElementById("scars-grid");
    if (!chapter || !grid) return;
    const D = "data/map5_the-fracture/data/";

    Promise.all([
      d3.json(S.manifest),
      d3.json(D + "drc_boundary.geojson").catch(() => null),
      d3.json(D + "lakes.geojson").catch(() => null),
    ]).then(([M, drc, lakes]) => {
      const sites = orderSites(M.sites);
      const geo = drc ? { drc: Atlas.rewind(drc), lakes: lakes ? Atlas.rewind(lakes) : null } : null;
      let filter = "all";
      let current = null;           // id of the site open in the viewer

      /* ---- Atlas tiles ---- */
      // Each tile rests on its earliest date (before) and shows its latest
      // date (after) while hovered, so the change shows without opening the site.
      const firstOf = (s) => s.images[0];
      const lastOf = (s) => s.images[s.images.length - 1];
      grid.innerHTML = sites.map((s) => `
        <button type="button" class="scar-tile" data-id="${s.id}" data-mineral="${s.mineral_group}" style="--c:${colourOf(s)}"
                aria-label="${esc(s.name)}, ${esc(s.mineral_label)}, ${esc(place(s))}. Open the time viewer.">
          <span class="st-img"><img src="${firstOf(s).thumb}" alt="" loading="lazy" decoding="async"></span>
          <span class="st-cap">
            <span class="st-n">${s.n}</span>
            <span class="st-more">
              <span class="st-name">${esc(s.name)}</span>
              <span class="st-meta"><span class="st-dot"></span>${esc(s.mineral_label)} · ${esc(place(s))}</span>
              <span class="st-date"></span>
            </span>
          </span>
        </button>`).join("");
      const tiles = [...grid.querySelectorAll(".scar-tile")];
      const siteOf = (id) => sites.find((x) => x.id === id);
      let caseLinks = [];           // the four case lines, filled in below
      function showDate(t, after) {
        const s = siteOf(t.dataset.id);
        const im = after ? lastOf(s) : firstOf(s);
        const img = t.querySelector(".st-img img");
        if (img.getAttribute("src") !== im.thumb) img.src = im.thumb;
        t.querySelector(".st-date").textContent = after
          ? `Shown: ${fmtDate(im.date)} (latest) · earliest ${year(firstOf(s).date)}`
          : `Shown: ${fmtDate(im.date)} · hover for ${year(lastOf(s).date)}`;
      }
      tiles.forEach((t) => showDate(t, false));
      // The latest thumbnails are small (15–65 kB): fetch them once the page has loaded.
      window.addEventListener("load", () => sites.forEach((s) => { const p = new Image(); p.src = lastOf(s).thumb; }));
      const countEl = document.getElementById("scars-count");

      /* ---- Locator ---- */
      const mapEl = document.getElementById("scars-map");
      let locSites = null;
      if (geo && mapEl) {
        locSites = drawLocator(mapEl, geo, sites, { width: 300, height: 290, padding: 12 });
        locSites
          .on("mouseenter", (e, p) => { hover(p.s.id); Atlas.showTip(e, p.s.name, [p.s.mineral_label, place(p.s)]); })
          .on("mousemove", (e, p) => Atlas.showTip(e, p.s.name, [p.s.mineral_label, place(p.s)]))
          .on("mouseleave", () => { hover(null); Atlas.hideTip(); })
          .on("click", (e, p) => { Atlas.hideTip(); open(p.s.id); });
      } else if (mapEl) {
        mapEl.outerHTML = `<p class="map-error">The locator map could not load.</p>`;
      }

      /* ---- Linked highlighting: image ↔ site ↔ geography ---- */
      function hover(id) {
        grid.classList.toggle("has-hover", !!id);
        tiles.forEach((t) => {
          const on = t.dataset.id === id;
          if (on !== t.classList.contains("is-hover")) showDate(t, on);
          t.classList.toggle("is-hover", on);
        });
        caseLinks.forEach((c) => c.classList.toggle("is-hover", c.dataset.id === id));
        if (locSites) locSites.classed("is-hover", (p) => p.s.id === id || p.s.id === current);
      }
      tiles.forEach((t) => {
        t.addEventListener("mouseenter", () => hover(t.dataset.id));
        t.addEventListener("mouseleave", () => hover(null));
        t.addEventListener("focus", () => hover(t.dataset.id));
        t.addEventListener("blur", () => hover(null));
        t.addEventListener("click", () => open(t.dataset.id, t));
      });

      /* ---- Mineral filter: fades, never hides, never recolours ---- */
      const fBar = document.getElementById("scars-filters");
      fBar.innerHTML = S.filters.map((f) => {
        const c = f.key === "all" ? "" : `<span class="sf-dot" style="--c:${S.minerals[f.key].colour}"></span>`;
        const n = f.key === "all" ? sites.length : sites.filter((s) => s.mineral_group === f.key).length;
        return `<button type="button" class="sf-btn" data-f="${f.key}" aria-pressed="${f.key === "all"}">${c}${f.label}<span class="sf-n">${n}</span></button>`;
      }).join("");
      fBar.querySelectorAll(".sf-btn").forEach((b) => b.addEventListener("click", () => setFilter(b.dataset.f)));
      function setFilter(key) {
        filter = key;
        fBar.querySelectorAll(".sf-btn").forEach((b) => b.setAttribute("aria-pressed", b.dataset.f === key));
        const inF = (m) => key === "all" || m === key;
        tiles.forEach((t) => t.classList.toggle("is-out", !inF(t.dataset.mineral)));
        if (locSites) locSites.classed("is-out", (p) => !inF(p.s.mineral_group));
        const n = sites.filter((s) => inF(s.mineral_group)).length;
        if (countEl) countEl.textContent = key === "all"
          ? `${sites.length} sites · ${sites.reduce((a, s) => a + s.images.length, 0)} dated images`
          : `${n} of ${sites.length} sites`;
      }
      setFilter("all");

      /* ---- Site viewer (overlay) ---- */
      const ov = document.getElementById("scars-viewer");
      let viewer = null, opener = null;
      function open(id, fromEl) {
        const s = sites.find((x) => x.id === id);
        if (!s || !ov) return;
        current = id;
        opener = fromEl || opener || document.activeElement;
        ov.querySelector(".sv-n").textContent = s.n;
        ov.querySelector(".sv-name").textContent = s.name;
        ov.querySelector(".sv-mineral").innerHTML = `<span class="st-dot" style="--c:${colourOf(s)}"></span>${esc(s.mineral_label)}`;
        ov.querySelector(".sv-place").textContent = place(s);
        ov.querySelector(".sv-change").textContent = s.transformation || "";
        // Case text: written by the author into the manifest as "story"
        // (a string, or a list of paragraphs). Empty until then.
        const story = Array.isArray(s.story) ? s.story : (s.story ? [s.story] : []);
        const storyEl = ov.querySelector(".sv-story");
        storyEl.innerHTML = story.map((p) => `<p>${esc(p)}</p>`).join("");
        storyEl.hidden = !story.length;
        ov.querySelector(".sv-facts").innerHTML = `
          <dt>IPIS site</dt><dd>${esc(s.ipis_mine)}</dd>
          <dt>Position</dt><dd>${s.latitude.toFixed(4)}, ${s.longitude.toFixed(4)}</dd>
          <dt>Dates</dt><dd>${s.images.map((im) => year(im.date)).join(" · ")}</dd>
          <dt>In the essay</dt><dd>${s.anchor ? `Case ${pad2(s.anchor_order)}` : "Atlas only"}</dd>`;
        ov.hidden = false;                     // visible before the images load
        viewer = createViewer(ov.querySelector(".sv-host"), s, { start: 0 });
        const mini = ov.querySelector(".sv-locator");
        if (geo && mini) {
          drawLocator(mini, geo, sites, { width: 200, height: 194, padding: 8, labels: false })
            .classed("is-current", (p) => p.s.id === id)
            .classed("is-dim", (p) => p.s.id !== id);
        }
        if (!ov.open) {
          ov.hidden = false; ov.open = true;
          document.documentElement.classList.add("no-scroll");
          ov.querySelector(".sv-close").focus();
        }
        hover(null);
      }
      function close() {
        if (!ov || !ov.open) return;
        ov.hidden = true; ov.open = false; current = null; viewer = null;
        ov.querySelector(".sv-host").innerHTML = "";
        document.documentElement.classList.remove("no-scroll");
        hover(null);
        if (opener && opener.focus) opener.focus();
        opener = null;
      }
      if (ov) {
        ov.open = false;
        ov.querySelector(".sv-close").addEventListener("click", close);
        ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
        const shift = (d) => {
          const i = sites.findIndex((x) => x.id === current);
          open(sites[(i + d + sites.length) % sites.length].id);
        };
        ov.querySelector(".sv-prev").addEventListener("click", () => shift(-1));
        ov.querySelector(".sv-next").addEventListener("click", () => shift(1));
        document.addEventListener("keydown", (e) => {
          if (!ov.open) return;
          if (e.key === "Escape") { close(); return; }
          if (e.target.closest && e.target.closest(".sv-years")) return;   // handled by the year buttons
          if (e.key === "ArrowRight") { viewer && viewer.step(1); e.preventDefault(); }
          if (e.key === "ArrowLeft") { viewer && viewer.step(-1); e.preventDefault(); }
        });
      }

      /* ---- The four cases: one line each; a click opens the viewer ---- */
      const casesEl = document.getElementById("scars-cases");
      if (casesEl) {
        casesEl.innerHTML = sites.filter((s) => s.anchor).map((s) => `
          <li><button type="button" class="case-link" data-id="${s.id}">
            <span class="cl-n">${pad2(s.anchor_order)}</span>
            <span class="cl-name"><span class="st-dot" style="--c:${colourOf(s)}"></span>${esc(s.name)}</span>
            <span class="cl-change">${esc(s.transformation || "")}</span>
            <span class="cl-meta">${esc(s.mineral_label)} · ${esc(s.province)}</span>
          </button></li>`).join("");
        caseLinks = [...casesEl.querySelectorAll(".case-link")];
        caseLinks.forEach((c) => {
          c.addEventListener("mouseenter", () => hover(c.dataset.id));
          c.addEventListener("mouseleave", () => hover(null));
          c.addEventListener("focus", () => hover(c.dataset.id));
          c.addEventListener("blur", () => hover(null));
          c.addEventListener("click", () => open(c.dataset.id, c));
        });
      }
    }).catch((err) => {
      grid.innerHTML = `<p class="map-error">The image atlas could not load (${esc(err.message || err)}). Open the site through Live Server, not by double-clicking the file.</p>`;
    });
  }

  document.addEventListener("DOMContentLoaded", init);
  return { createViewer, drawLocator, fmtDate };
})();
