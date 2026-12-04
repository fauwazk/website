/* =====================================================================
   THE FRACTURE: conflict and mineral regimes in the DRC (MapLibre)
   ---------------------------------------------------------------------
   Draw order, bottom to top (as in the brief):
     surrounding countries → DRC → lakes → conflict hexes →
     provinces → roads → mine sites → city markers
   The conflict field sits UNDER the roads and provinces, without outlines,
   so it reads as an intensity surface rather than a honeycomb.
   Shared helpers are exposed as window.FractureLayers so the methods page
   builds its map from the same styling.
   ===================================================================== */

window.FractureLayers = (() => {
  const CFG = ATLAS.fracture;
  const FADE = { duration: 900 };
  const url = (key) => CFG.dataDir + CFG.assets.find((a) => a.key === key).file;
  const op = (prop, start = 0) => ({ [prop]: start, [prop + "-transition"]: FADE });

  /* Each group = one or more [layerId, paintProperty, fullOpacity] */
  const MINE = (id) => [[id, "circle-opacity", CFG.mineOpacity], [id, "circle-stroke-opacity", CFG.mineOpacity]];
  const GROUPS = {
    provinces:    [["prov-line", "line-opacity", 1]],
    roads:        [["roads", "line-opacity", 0.6]],
    conflictLow:  [["hex-low", "fill-opacity", CFG.conflictOpacity]],
    conflictHigh: [["hex-high", "fill-opacity", CFG.conflictOpacity]],
    gold:  MINE("mines-gold"),
    t3:    MINE("mines-3t"),
    cuco:  MINE("mines-cuco"),
    other: MINE("mines-other"),
  };

  const hexColour = () => {
    const m = ["match", ["get", "cls"]];
    CFG.conflictClasses.forEach((c) => m.push(c.cls, c.fill));
    m.push("rgba(0,0,0,0)");
    return m;
  };
  const mineColour = (cat) => CFG.mineCategories.find((c) => c.cat === cat).colour;
  const mineRadius = ["interpolate", ["linear"], ["zoom"], 4, 1.6, 5, 2.1, 6, 2.7, 8, 4];

  /* Add every public layer to a map. Everything except the base starts hidden. */
  function addPublicLayers(map) {
    ["africa", "drc", "lakes", "hexes", "provinces", "roads", "mines"].forEach((k) =>
      map.addSource(k, { type: "geojson", data: url(k) }));

    const mineLayer = (id, cat) => ({
      id, type: "circle", source: "mines", filter: ["==", ["get", "cat"], cat],
      paint: {
        "circle-color": mineColour(cat),
        "circle-radius": mineRadius,
        "circle-stroke-color": "#111111", "circle-stroke-width": 0.3,
        ...op("circle-opacity"), ...op("circle-stroke-opacity"),
      },
    });

    [
      // 8. Surrounding countries: context only
      { id: "africa-fill", type: "fill", source: "africa", paint: { "fill-color": "#0f0f0f" } },
      { id: "africa-line", type: "line", source: "africa", paint: { "line-color": "#252525", "line-width": 0.4 } },
      // 7. The DRC, a step lighter than its neighbours
      { id: "drc-fill", type: "fill", source: "drc", paint: { "fill-color": "#171717" } },
      { id: "drc-line", type: "line", source: "drc", paint: { "line-color": "#4a4a4a", "line-width": 0.9 } },
      // 6. Lakes merge with the black ground
      { id: "lakes-fill", type: "fill", source: "lakes", paint: { "fill-color": "#000000" } },
      { id: "lakes-line", type: "line", source: "lakes", paint: { "line-color": "#252525", "line-width": 0.3 } },
      // 5. Conflict field: no outlines, no antialiased seams between cells
      { id: "hex-low", type: "fill", source: "hexes", filter: ["all", [">=", ["get", "cls"], 1], ["<=", ["get", "cls"], 3]],
        paint: { "fill-color": hexColour(), "fill-antialias": false, ...op("fill-opacity") } },
      { id: "hex-high", type: "fill", source: "hexes", filter: ["==", ["get", "cls"], 4],
        paint: { "fill-color": hexColour(), "fill-antialias": false, ...op("fill-opacity") } },
      // 4. Provinces, very quiet
      { id: "prov-line", type: "line", source: "provinces",
        paint: { "line-color": "#2a2a2a", "line-width": 0.45, ...op("line-opacity") } },
      // 3. Roads: one restrained colour
      { id: "roads", type: "line", source: "roads", layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#4a4a4a", "line-width": ["interpolate", ["linear"], ["zoom"], 4, 0.5, 7, 0.9], ...op("line-opacity") } },
      // 2. Mine sites: individual points, 30% transparent, never clustered.
      //    Rarest on top so copper/cobalt is not buried under gold.
      mineLayer("mines-other", "Other"),
      mineLayer("mines-3t", "3T"),
      mineLayer("mines-gold", "Gold"),
      mineLayer("mines-gold3t", "Gold + 3T"),
      mineLayer("mines-cuco", "Copper / cobalt"),
    ].forEach((l) => map.addLayer(l));
  }

  /* CONTROL mode: the same mine sites from ipis_mines_control.geojson,
     one circle layer per control category (rarest on top). Added the first
     time CONTROL is switched on, so the file only loads when needed. */
  const CONTROL_IDS = CFG.controlCategories.map((c, i) => "control-" + i);
  function ensureControl(map) {
    if (map.getSource("control")) return;
    map.addSource("control", { type: "geojson", data: url("control") });
    CFG.controlCategories.forEach((c, i) => map.addLayer({
      id: CONTROL_IDS[i], type: "circle", source: "control", filter: ["==", ["get", "control"], c.key],
      paint: {
        "circle-color": c.colour,
        "circle-radius": mineRadius,
        "circle-stroke-color": "#111111", "circle-stroke-width": 0.3,
        ...op("circle-opacity"), ...op("circle-stroke-opacity"),
      },
    }));
  }

  /* Set a group's level; Gold + 3T sites follow whichever of Gold / 3T is higher.
     level.mode is "mineral" (default) or "control". In CONTROL mode the
     mineral points are hidden, the control points take their place, and
     the conflict field is fainter so the points read first. */
  const MINE_GROUPS = ["gold", "t3", "cuco", "other"];
  function setGroup(map, level, name, v) {
    level[name] = v;
    const control = level.mode === "control";
    if (name === "conflict") { setGroup(map, level, "conflictLow", v); setGroup(map, level, "conflictHigh", v); return; }
    if (name === "cities") { citiesOpacity(map, v); return; }
    const hexFull = control ? CFG.controlConflictOpacity : CFG.conflictOpacity;
    (GROUPS[name] || []).forEach(([id, prop, full]) => {
      if (name === "conflictLow" || name === "conflictHigh") full = hexFull;
      if (control && MINE_GROUPS.includes(name)) full = 0;
      map.setPaintProperty(id, prop, full * v);
    });
    if (name === "gold" || name === "t3") {
      const g3 = control ? 0 : Math.max(level.gold || 0, level.t3 || 0);
      MINE("mines-gold3t").forEach(([id, prop, full]) => map.setPaintProperty(id, prop, full * g3));
    }
    if (MINE_GROUPS.includes(name)) syncControl(map, level);
  }
  function controlLevel(level) {
    return level.mode === "control" ? Math.max(...MINE_GROUPS.map((g) => level[g] || 0)) : 0;
  }
  function syncControl(map, level) {
    if (!map.getSource("control")) return;
    const v = controlLevel(level) * CFG.controlOpacity;
    CONTROL_IDS.forEach((id) => {
      map.setPaintProperty(id, "circle-opacity", v);
      map.setPaintProperty(id, "circle-stroke-opacity", v);
    });
  }
  function setMode(map, level, mode) {
    level.mode = mode;
    if (mode === "control") ensureControl(map);
    ["conflictLow", "conflictHigh", ...MINE_GROUPS].forEach((g) => setGroup(map, level, g, level[g] || 0));
    syncControl(map, level);
  }

  /* 1. City markers: small off-white triangles with offset labels (HTML, on top of everything). */
  const cityMarkers = new WeakMap();
  async function addCities(map) {
    const fc = await fetch(url("cities")).then((r) => r.json());
    const list = [];
    fc.features.filter((f) => f.properties.default_visible).forEach((f) => {
      const el = document.createElement("div");
      el.className = "city-marker";
      el.innerHTML = `<svg viewBox="0 0 10 9" aria-hidden="true"><polygon points="5,0.6 9.4,8.4 0.6,8.4"/></svg><span>${f.properties.name}</span>`;
      list.push(new maplibregl.Marker({ element: el, anchor: "left", offset: [-4.5, 0] }).setLngLat(f.geometry.coordinates).addTo(map));
    });
    cityMarkers.set(map, list);
    return list;
  }
  function citiesOpacity(map, v) {
    (cityMarkers.get(map) || []).forEach((m) => { m.getElement().style.opacity = v; });
  }

  /* Hover text. Never shows raw GIS field names. */
  const CLASS_NOTE = Object.fromEntries(CFG.conflictClasses.map((c) => [c.cls, c]));
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function describe(f) {
    const p = f.properties;
    if (f.layer.id.startsWith("control-")) {
      // Only recorded practices are listed; absence is never stated as fact.
      const practices = CFG.practices.filter((q) => +p[q.field] === 1).map((q) => q.label);
      const none = p.control === "No recorded armed actor";
      let cat = p.cat === "3T" ? "3T (tin, tantalum, tungsten)" : p.cat === "Other" ? "Other minerals" : p.cat;
      return [esc(p.name || "Unnamed site"),
        esc([p.territoire, p.province].filter(Boolean).join(", ")),
        esc(cat),
        `<span class="t-strong">${esc(p.control)}</span>`,
        none ? "No armed actor recorded in this observation" : `Actors: ${esc(p.actors || "not named")}`,
        practices.length ? `Practices: ${esc(practices.join(", "))}` : "No coercive practice recorded in this observation",
        `Last observed: ${esc(p.obs_year)}`];
    }
    if (f.layer.id.startsWith("mines-")) {
      let cat = p.cat === "3T" ? "3T (tin, tantalum, tungsten)" : p.cat;
      if (p.cat === "Copper / cobalt" && +p.gold === 1) cat = "Copper / cobalt (also reports gold)";
      if (p.cat === "Other") cat = "Other minerals";
      return [p.name || "Unnamed site", cat, [p.territoire, p.province].filter(Boolean).join(", "), "IPIS artisanal mine site"];
    }
    if (f.layer.id.startsWith("hex-")) {
      const n = +p.events;
      const c = CLASS_NOTE[p.cls];
      return [n === 0 ? "No recorded conflict events" : `${n.toLocaleString("en-GB")} recorded conflict event${n === 1 ? "" : "s"}`,
        c ? `Class ${c.label} events${c.note ? " · " + c.note : ""}` : "",
        "ACLED, 2021–2026 · 2,500 km² cell"];
    }
    return null;
  }

  return { GROUPS, CONTROL_IDS, addPublicLayers, setGroup, setMode, addCities, describe };
})();


/* ---------------------------------------------------------------------
   The essay map
   --------------------------------------------------------------------- */
(() => {
  const CFG = ATLAS.fracture;
  const chapter = document.getElementById("the-fracture");
  const holder = document.getElementById("fracture-map");
  if (!chapter || !holder) return;
  const FL = window.FractureLayers;

  const level = {};
  let ready = false;
  let pendingStep = 0;

  const map = new maplibregl.Map({
    container: holder,
    style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#000000" } }] },
    bounds: CFG.steps[0].bounds,
    fitBoundsOptions: { padding: framePadding() },
    minZoom: 3, maxZoom: 10,
    renderWorldCopies: false,
    attributionControl: false,
    scrollZoom: false,           // the wheel scrolls the essay
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  map.on("load", async () => {
    FL.addPublicLayers(map);
    await FL.addCities(map).catch(() => []);
    buildToggles();
    setupHover();
    ready = true;
    applyStep(pendingStep, false);
  });

  Atlas.scrollSteps(chapter, (i) => {
    pendingStep = i;
    if (ready) applyStep(i, true);
  });

  const ALL = ["provinces", "roads", "conflictLow", "conflictHigh", "gold", "t3", "cuco", "other", "cities"];
  function set(name, v) { FL.setGroup(map, level, name, v); syncToggles(); }

  function applyStep(i, fly) {
    const s = CFG.steps[i];
    if (!s) return;
    map.resize();
    level.mode = s.mode || "mineral";
    ALL.forEach((g) => FL.setGroup(map, level, g, s.layers[g] || 0));
    setMode(level.mode);
    syncToggles();
    if (fly) map.fitBounds(s.bounds, { padding: framePadding(), duration: 2000, curve: 1.2, essential: true });
  }

  /* ---------- MINERAL | CONTROL ---------- */
  function setMode(mode) {
    FL.setMode(map, level, mode);
    // If every mine group is off, switching mode would show nothing: turn them on.
    if (!["gold", "t3", "cuco", "other"].some((g) => (level[g] || 0) > 0)) ["gold", "t3", "cuco"].forEach((g) => FL.setGroup(map, level, g, 1));
    if (mode === "control" && !(level.other > 0)) FL.setGroup(map, level, "other", 1);   // CONTROL shows every site
    document.querySelectorAll("#fracture-mode button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    chapter.classList.toggle("is-control", mode === "control");
    syncToggles();
  }
  document.querySelectorAll("#fracture-mode button").forEach((b) =>
    b.addEventListener("click", () => { if (ready) setMode(b.dataset.mode); }));

  /* ---------- Behaviour bars: six separate bars, never stacked or summed.
     Lengths are scaled to the longest bar; every bar is labelled with its share. */
  const barsEl = document.getElementById("fracture-behaviours");
  if (barsEl) {
    const urlOf = (key) => CFG.dataDir + CFG.assets.find((a) => a.key === key).file;
    d3.json(urlOf("controlStats")).then((S) => {
      const label = Object.fromEntries(CFG.practices.map((q) => [q.field, q.label]));
      const rows = S.behaviours_site_share.slice().sort((a, b) => b.pct - a.pct);
      const max = rows[0].pct;
      barsEl.innerHTML = rows.map((r) => `
        <div class="bb-row">
          <span class="bb-label">${label[r.field] || r.practice}</span>
          <span class="bb-track"><span class="bb-bar" style="width:${(r.pct / max * 100).toFixed(1)}%"></span></span>
          <span class="bb-pct">${(+r.pct).toFixed(1)}%</span>
        </div>`).join("");
    }).catch(() => { barsEl.hidden = true; });
  }

  function framePadding() {
    const w = window.innerWidth, h = window.innerHeight;
    if (w <= 720) return { top: 40, bottom: h * 0.45, left: 20, right: 20 };
    return { top: 60, bottom: 110, left: 360 + 48 + 40, right: 70 };
  }

  /* ---------- Bottom bar ---------- */
  const membersOf = (g) => g === "conflict" ? ["conflictLow", "conflictHigh"] : [g];
  function buildToggles() {
    const box = document.getElementById("fracture-toggles");
    CFG.toggles.forEach((t) => {
      const label = document.createElement("label");
      label.className = "layer-toggle";
      const sw = t.swatch === "fill" ? `<span class="sw fill" style="--c:${t.colour}; --o:${t.colour}"></span>`
                                     : `<span class="sw ${t.swatch}" style="--c:${t.colour}"></span>`;
      if (["gold", "t3", "cuco", "other"].includes(t.group)) label.classList.add("is-mineral");
      label.innerHTML = `<input type="checkbox" data-group="${t.group}">${sw}<span class="label">${t.label}</span>`;
      label.querySelector("input").addEventListener("change", (e) => {
        membersOf(t.group).forEach((g) => set(g, e.target.checked ? 1 : 0));
      });
      box.appendChild(label);
    });
  }
  function syncToggles() {
    document.querySelectorAll("#fracture-toggles input").forEach((inp) => {
      inp.checked = membersOf(inp.dataset.group).some((g) => (level[g] || 0) > 0);
    });
  }

  /* ---------- Hover: mine sites first, then the conflict cell beneath ---------- */
  function setupHover() {
    const mineLayers = { "mines-gold": ["gold"], "mines-3t": ["t3"], "mines-cuco": ["cuco"], "mines-other": ["other"], "mines-gold3t": ["gold", "t3"] };
    map.on("mousemove", (e) => {
      const box = [[e.point.x - 3, e.point.y - 3], [e.point.x + 3, e.point.y + 3]];
      const liveMines = level.mode === "control"
        ? (map.getLayer(FL.CONTROL_IDS[0]) && ["gold", "t3", "cuco", "other"].some((g) => (level[g] || 0) > 0.3) ? FL.CONTROL_IDS.slice().reverse() : [])
        : Object.keys(mineLayers).filter((id) => mineLayers[id].some((g) => (level[g] || 0) > 0.3));
      let f = liveMines.length ? map.queryRenderedFeatures(box, { layers: liveMines })[0] : null;
      if (!f) {
        const liveHex = [["hex-low", "conflictLow"], ["hex-high", "conflictHigh"]].filter(([, g]) => (level[g] || 0) > 0.25).map(([id]) => id);
        f = liveHex.length ? map.queryRenderedFeatures(e.point, { layers: liveHex })[0] : null;
      }
      const d = f && FL.describe(f);
      if (!d) { Atlas.hideTip(); return; }
      Atlas.showTip(e.originalEvent, d[0], d.slice(1));
    });
    map.getCanvas().addEventListener("mouseleave", Atlas.hideTip);
  }
})();
