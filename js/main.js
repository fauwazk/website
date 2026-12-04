/* =====================================================================
   SHARED HELPERS (used by the essay and the methods page)
   ===================================================================== */

window.Atlas = (() => {

  /* ---------- Hover label ---------- */
  const tip = document.getElementById("tooltip");

  function showTip(evt, title, lines = []) {
    if (!tip) return;
    tip.innerHTML =
      `<div class="t-title">${title}</div>` +
      lines.filter(Boolean).map((l) => `<div class="t-sub">${l}</div>`).join("");
    const x = evt.clientX + 14;
    const y = evt.clientY + 14;
    tip.style.left = Math.min(x, window.innerWidth - tip.offsetWidth - 12) + "px";
    tip.style.top = Math.min(y, window.innerHeight - tip.offsetHeight - 12) + "px";
    tip.hidden = false;
  }
  function hideTip() { if (tip) tip.hidden = true; }

  /* ---------- Scroll steps for one chapter ----------
     Calls onStep(index) whenever a different text step crosses a line
     60% of the way down the screen. Works for scrolling, jumps and links. */
  function scrollSteps(chapterEl, onStep) {
    const steps = [...chapterEl.querySelectorAll(".step")];
    let current = -1;
    let scheduled = false;

    const check = () => {
      scheduled = false;
      const line = window.innerHeight * 0.6;
      const idx = steps.findIndex((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= line && r.bottom > line;
      });
      if (idx === -1 || idx === current) return;
      current = idx;
      steps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
      onStep(idx);
    };
    const schedule = () => { if (!scheduled) { scheduled = true; setTimeout(check, 50); } };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    check();   // in case the page opened partway down
  }

  /* ---------- Small "i" buttons that open a short explanation ---------- */
  function setupInfoButtons(root = document) {
    root.querySelectorAll("[data-info]").forEach((btn) => {
      const panel = document.getElementById(btn.dataset.info);
      if (!panel) return;
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const open = panel.hidden;
        document.querySelectorAll(".info-pop").forEach((p) => (p.hidden = true));
        panel.hidden = !open;
        btn.setAttribute("aria-expanded", String(open));
      });
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".info-pop")) {
        document.querySelectorAll(".info-pop").forEach((p) => (p.hidden = true));
      }
    });
  }

  /* ---------- Fill numbers in the text from the analysis tables ----------
     <span data-stat="buffer:Copper / cobalt:25">56%</span>
     The text inside the span is only a fallback if the file cannot load. */
  /* The Fracture: <span data-stat="fracture:zone50.inside.high29_pct:pct">15.5%</span>
     The path walks fracture_stats.json; inside a list it picks the row whose
     "key" matches (e.g. regimes.gold_3t). Formats: pct, int, or none. */
  const walk = (obj, path) => path.split(".").reduce((o, k) =>
    o == null ? o : Array.isArray(o) ? o.find((r) => r.key === k || r.field === k || r.regime === k) : o[k], obj);
  const fmt = (v, f) => f === "pct" ? (v === 0 ? "0" : (+v).toFixed(1)) + "%"
                      : f === "int" ? (+v).toLocaleString("en-GB") : String(v);

  async function fillStats() {
    const spans = document.querySelectorAll("[data-stat]");
    if (!spans.length) return;
    const uses = (k) => [...spans].some((s) => s.dataset.stat.startsWith(k + ":"));
    let buffer = null, index = null, fracture = null, control = null;
    if (uses("buffer")) try { buffer = await d3.json(ATLAS.imprint.dataDir + "buffer_stats.json"); } catch (e) { /* keep fallback */ }
    if (uses("index")) try { index = await d3.csv(ATLAS.unequal.dataDir + "cartogram_index_calculation.csv"); } catch (e) { /* keep fallback */ }
    if (uses("fracture")) try { fracture = await d3.json(ATLAS.fracture.dataDir + "fracture_stats.json"); } catch (e) { /* keep fallback */ }
    if (uses("control")) try { control = await d3.json(ATLAS.fracture.dataDir + "control_stats.json"); } catch (e) { /* keep fallback */ }

    spans.forEach((s) => {
      const [kind, key, extra] = s.dataset.stat.split(":");
      if (kind === "control" && control) {
        const v = walk(control, key);
        if (v != null && typeof v !== "object") s.textContent = fmt(v, extra);
      }
      if (kind === "fracture" && fracture) {
        const v = walk(fracture, key);
        if (v != null && typeof v !== "object") s.textContent = fmt(v, extra);
      }
      if (kind === "buffer" && buffer) {
        const v = buffer.percent_of_study_region[extra]?.[key];
        if (v != null) s.textContent = Math.round(v) + "%";
      }
      if (kind === "index" && index) {
        const row = index.find((r) => r.ISO3 === key);
        if (row) s.textContent = Math.round(+row.Cartogram_Weight_PctGDP) + "%";
      }
    });
  }

  /* ---------- Top bar: mark the chapter currently on screen ---------- */
  function trackChapters() {
    const links = document.querySelectorAll(".site-nav a[data-chapter]");
    if (!links.length || !("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.toggle("is-current", a.dataset.chapter === en.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll(".chapter[id]").forEach((c) => obs.observe(c));
  }

  /* Debounce: run fn only after the window stops resizing */
  function debounce(fn, ms = 200) {
    let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  }

  /* d3 draws polygons using the "clockwise" convention. Many GeoJSON exports
     use the opposite, which makes d3 fill the whole globe. This flips any
     ring that has been read inside-out. */
  function rewind(fc) {
    const fix = (poly) => {
      if (d3.geoArea({ type: "Polygon", coordinates: poly }) > 2 * Math.PI) poly.forEach((r) => r.reverse());
    };
    fc.features.forEach((f) => {
      const g = f.geometry;
      if (!g) return;
      if (g.type === "Polygon") fix(g.coordinates);
      if (g.type === "MultiPolygon") g.coordinates.forEach(fix);
    });
    return fc;
  }

  /* Each step gets an address, e.g. index.html#the-imprint-3, for direct links */
  document.querySelectorAll(".chapter[id]").forEach((c) => {
    c.querySelectorAll(".step").forEach((s, i) => { if (!s.id) s.id = `${c.id}-${i + 1}`; });
  });

  document.addEventListener("DOMContentLoaded", () => {
    setupInfoButtons();
    trackChapters();
    fillStats();
  });

  return { showTip, hideTip, scrollSteps, debounce, rewind, walk, fmt };
})();
