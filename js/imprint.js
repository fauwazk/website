/* =====================================================================
   THE IMPRINT: the 1933 infrastructure of extraction (MapLibre)
   ---------------------------------------------------------------------
   1. A black map with no basemap.
   2. Only the public layers from ATLAS.imprint.assets are loaded.
   3. Each scroll step (ATLAS.imprint.steps) says which layer groups show
      and where the camera goes.
   4. The bottom bar lets the reader switch groups and the 1933 archive.
   Shared drawing helpers are exposed as window.ImprintLayers so the
   methods page can build its own map from the same styling.
   ===================================================================== */

window.ImprintLayers = (() => {
  const CFG = ATLAS.imprint;
  const FADE = { duration: 900 };
  const file = (key) => CFG.assets.find((a) => a.key === key);

  /* Railway colour and width by corridor role, built from the config */
  function railExpr(prop) {
    const m = ["match", ["get", "corridor_role"]];
    CFG.railStyle.forEach((s) => m.push(s.roles, prop === "colour" ? s.colour : s.width));
    m.push(prop === "colour" ? "#828282" : 1);
    return m;
  }
  const zoomScaled = (w) => ["interpolate", ["linear"], ["zoom"], 3, w, 7, ["*", w, 2]];

  /* The ArcGIS port symbol: an eight-armed asterisk, rebuilt from the
     same vector coordinates (17 x 17 frame), #f2f2f2 with a #111 edge. */
  const STAR = [[9.83,0],[9.83,5.32],[13.57,1.55],[15.45,3.41],[11.68,7.17],[17,7.17],[17,9.8],[11.68,9.8],[15.45,13.56],[13.59,15.45],[9.83,11.68],[9.83,17],[7.17,17],[7.17,11.68],[3.41,15.45],[1.55,13.56],[5.32,9.8],[0,9.8],[0,7.17],[5.32,7.17],[1.55,3.41],[3.44,1.55],[7.17,5.32],[7.17,0]];
  function starImage(px = 40) {
    const c = document.createElement("canvas");
    c.width = c.height = px;
    const ctx = c.getContext("2d");
    const pad = px * 0.08, s = (px - 2 * pad) / 17;
    ctx.beginPath();
    STAR.forEach(([x, y], i) => {
      const X = pad + x * s, Y = pad + (17 - y) * s;
      i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
    });
    ctx.closePath();
    ctx.fillStyle = "#f2f2f2";
    ctx.fill();
    ctx.lineWidth = px / 24;
    ctx.strokeStyle = "#111111";
    ctx.stroke();
    return ctx.getImageData(0, 0, px, px);
  }

  /* Minerals: three layers, so copper/cobalt or gold can be brought forward
     with a smooth fade (MapLibre fades plain numbers, not expressions). */
  const MINERAL_SPLIT = {
    mineralsCopper: ["==", ["get", "commodity_group"], "Copper / cobalt"],
    mineralsGold: ["==", ["get", "commodity_group"], "Gold"],
    mineralsOther: ["!", ["in", ["get", "commodity_group"], ["literal", ["Copper / cobalt", "Gold"]]]],
  };
  const mineralColour = () => {
    const m = ["match", ["get", "commodity_group"]];
    Object.entries(CFG.mineralGroups).forEach(([k, v]) => m.push(k, v));
    m.push("#6f6f6f");
    return m;
  };

  /* Each group = one or more [layerId, paintProperty, fullOpacity] */
  const GROUPS = {
    territories: [["terr-fill", "fill-opacity", 0.65], ["terr-line", "line-opacity", 0.65]],
    congo: [["congo-fill", "fill-opacity", 0.8], ["congo-line", "line-opacity", 0.85]],
    railBuilt: [["rail-built", "line-opacity", 1], ["rail-opened-1931", "line-opacity", 1]],
    railPlanned: [["rail-never", "line-opacity", 0.9]],
    shipping: [["ship-solid", "line-opacity", 1], ["ship-dotted", "line-opacity", 1]],
    ports: [["ports", "icon-opacity", 1]],
    mineralsCopper: [["minerals-copper", "circle-opacity", 1], ["minerals-copper", "circle-stroke-opacity", 1]],
    mineralsGold: [["minerals-gold", "circle-opacity", 1], ["minerals-gold", "circle-stroke-opacity", 1]],
    mineralsOther: [["minerals-other", "circle-opacity", 1], ["minerals-other", "circle-stroke-opacity", 1]],
  };

  /* Add all public sources and layers to a map. Everything starts hidden. */
  function addPublicLayers(map) {
    const src = (id, key) => map.addSource(id, { type: "geojson", data: CFG.dataDir + file(key).file });
    src("territories", "territories");
    src("congo", "congo");
    src("lakes", "lakes");
    src("railBuilt", "railBuilt");
    src("railPlanned", "railPlanned");
    src("shipping", "shipping");
    src("ports", "ports");
    src("minerals", "minerals");
    const arc = file("archive");
    map.addSource("archive", { type: "image", url: CFG.rasterDir + arc.file, coordinates: arc.coordinates });
    if (!map.hasImage("port-star")) map.addImage("port-star", starImage(40), { pixelRatio: 2 });

    const op = (prop) => ({ [prop]: 0, [prop + "-transition"]: FADE });

    [
      { id: "terr-fill", type: "fill", source: "territories",
        paint: { "fill-color": "#171717", ...op("fill-opacity") } },
      { id: "congo-fill", type: "fill", source: "congo",
        paint: { "fill-color": "#34302a", ...op("fill-opacity") } },
      { id: "lakes", type: "fill", source: "lakes", paint: { "fill-color": "#000000" } },

      // The archive sits over the land fills and under every line and point
      { id: "archive", type: "raster", source: "archive",
        paint: { "raster-opacity": 0, "raster-opacity-transition": { duration: 700 }, "raster-fade-duration": 0 } },

      { id: "terr-line", type: "line", source: "territories",
        paint: { "line-color": "#3a3a3a", "line-width": 0.8, ...op("line-opacity") } },
      { id: "congo-line", type: "line", source: "congo",
        paint: { "line-color": "#b8b8b8", "line-width": 1.1, ...op("line-opacity") } },

      // Sea routes: one grey family; the Congo-line continuation is dotted
      { id: "ship-solid", type: "line", source: "shipping",
        filter: ["!=", ["get", "route_id"], "S04"],
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#6a6a6a", "line-width": 1.2, ...op("line-opacity") } },
      { id: "ship-dotted", type: "line", source: "shipping",
        filter: ["==", ["get", "route_id"], "S04"],
        layout: { "line-cap": "round" },
        paint: { "line-color": "#6a6a6a", "line-width": 1.2, "line-dasharray": [0.1, 4], ...op("line-opacity") } },

      // Never built: dotted and subdued
      { id: "rail-never", type: "line", source: "railPlanned",
        filter: ["==", ["get", "outcome"], "Never built"],
        layout: { "line-cap": "round" },
        paint: { "line-color": "#8b4a47", "line-width": zoomScaled(1.4), "line-dasharray": [0.1, 2.2], ...op("line-opacity") } },
      // Railways built by 1933, quieter the further from the Katanga corridor
      { id: "rail-built", type: "line", source: "railBuilt",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": railExpr("colour"), "line-width": zoomScaled(railExpr("width")), ...op("line-opacity") } },
      // Tenke–Dilolo: drawn "under construction" by Dardano but open since 1931,
      // so it is shown as built (the discrepancy is kept in the methods).
      { id: "rail-opened-1931", type: "line", source: "railPlanned",
        filter: ["!=", ["get", "outcome"], "Never built"],
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": railExpr("colour"), "line-width": zoomScaled(railExpr("width")), ...op("line-opacity") } },

      ...Object.entries(MINERAL_SPLIT).map(([key, filter]) => ({
        id: key === "mineralsCopper" ? "minerals-copper" : key === "mineralsGold" ? "minerals-gold" : "minerals-other",
        type: "circle", source: "minerals", filter,
        paint: {
          "circle-color": mineralColour(),
          "circle-radius": ["interpolate", ["linear"], ["zoom"], 3, key === "mineralsOther" ? 2 : 2.6, 7, key === "mineralsOther" ? 4 : 5.2],
          "circle-stroke-color": "#111111", "circle-stroke-width": 0.5,
          ...op("circle-opacity"), ...op("circle-stroke-opacity"),
        },
      })),

      { id: "ports", type: "symbol", source: "ports",
        layout: {
          "icon-image": "port-star",
          "icon-size": ["interpolate", ["linear"], ["zoom"],
            3, ["match", ["get", "category"], ["sea", "estuary"], 0.6, 0.45],
            7, ["match", ["get", "category"], ["sea", "estuary"], 1.0, 0.8]],
          "icon-allow-overlap": true, "icon-ignore-placement": true,
        },
        paint: { ...op("icon-opacity") } },
    ].forEach((l) => map.addLayer(l));
  }

  /* Hover text for any public feature */
  function describe(f) {
    const p = f.properties;
    switch (f.layer.id) {
      case "ports":
        return [p.name_1933, [cap(p.category) + " port", p.territory_1933].join(" · ")];
      case "minerals-copper": case "minerals-gold": case "minerals-other":
        return [p.commodity_group, p.name ? `Deposit: ${p.name}` : ""];
      case "ship-solid": case "ship-dotted":
        return [p.name_en, "Navigazione Libera Triestina, sea route"];
      case "rail-never":
        return [p.name_1933, "Shown as under construction in 1933 · never built"];
      case "rail-built": case "rail-opened-1931":
        return [p.name_1933, [`Railway, opened ${String(p.opened).replace(/ \(.*\)/, "")}`, p.corridor_role].join(" · ")];
      default: return null;
    }
  }
  const cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : "";

  return { GROUPS, addPublicLayers, describe, starImage };
})();


/* ---------------------------------------------------------------------
   The essay map
   --------------------------------------------------------------------- */
(() => {
  const CFG = ATLAS.imprint;
  const chapter = document.getElementById("the-imprint");
  const holder = document.getElementById("imprint-map");
  if (!chapter || !holder) return;
  const { GROUPS, addPublicLayers, describe } = window.ImprintLayers;

  const level = {};          // current opacity level of each group
  let archiveOn = false;
  let ready = false;
  let pendingStep = 0;

  const map = new maplibregl.Map({
    container: holder,
    style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#000000" } }] },
    bounds: CFG.steps[0].bounds,
    fitBoundsOptions: { padding: framePadding() },
    minZoom: 1.5, maxZoom: 9,
    renderWorldCopies: false,
    attributionControl: false,
    scrollZoom: false,           // the wheel scrolls the essay
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  map.on("load", () => {
    addPublicLayers(map);
    buildToggles();
    setupArchive();
    setupHover();
    ready = true;
    applyStep(pendingStep, false);
  });

  Atlas.scrollSteps(chapter, (i) => {
    pendingStep = i;
    if (ready) applyStep(i, true);
  });

  function setGroup(name, v) {
    level[name] = v;
    GROUPS[name].forEach(([id, prop, full]) => map.setPaintProperty(id, prop, full * v));
    syncToggles();
  }

  function applyStep(i, fly) {
    const s = CFG.steps[i];
    if (!s) return;
    map.resize();   // safeguard: re-measure the sticky frame before moving
    Object.keys(GROUPS).forEach((g) => setGroup(g, s.layers[g] || 0));
    if (fly) map.fitBounds(s.bounds, { padding: framePadding(), duration: 2200, curve: 1.2, essential: true });
  }

  function framePadding() {
    const w = window.innerWidth, h = window.innerHeight;
    if (w <= 720) return { top: 40, bottom: h * 0.45, left: 20, right: 20 };
    return { top: 60, bottom: 110, left: 360 + 48 + 40, right: 70 };
  }

  /* ---------- Bottom bar: layer switches ---------- */
  function membersOf(group) {
    return group === "minerals" ? ["mineralsCopper", "mineralsGold", "mineralsOther"] : [group];
  }
  function buildToggles() {
    const box = document.getElementById("imprint-toggles");
    CFG.toggles.forEach((t) => {
      const label = document.createElement("label");
      label.className = "layer-toggle";
      label.innerHTML = `<input type="checkbox" data-group="${t.group}">
        <span class="sw ${t.swatch}" style="--c:${t.colour}"></span><span class="label">${t.label}</span>`;
      label.querySelector("input").addEventListener("change", (e) => {
        membersOf(t.group).forEach((g) => setGroup(g, e.target.checked ? 1 : 0));
      });
      box.appendChild(label);
    });
  }
  function syncToggles() {
    document.querySelectorAll("#imprint-toggles input").forEach((inp) => {
      inp.checked = membersOf(inp.dataset.group).some((g) => (level[g] || 0) > 0);
    });
  }

  /* ---------- The 1933 archive: off until the reader asks ---------- */
  function setupArchive() {
    const box = document.getElementById("archive-toggle");
    const slider = document.getElementById("archive-opacity");
    const set = () => map.setPaintProperty("archive", "raster-opacity", archiveOn ? slider.value / 100 : 0);
    box.addEventListener("change", () => { archiveOn = box.checked; set(); });
    slider.addEventListener("input", () => {
      if (!archiveOn) { archiveOn = true; box.checked = true; }
      set();
    });
  }

  /* ---------- Hover ---------- */
  function setupHover() {
    const hoverable = ["ports", "minerals-copper", "minerals-gold", "minerals-other", "rail-built", "rail-opened-1931", "rail-never", "ship-solid", "ship-dotted"];
    const groupOf = (id) => Object.keys(GROUPS).find((g) => GROUPS[g].some(([l]) => l === id));
    map.on("mousemove", (e) => {
      const live = hoverable.filter((id) => (level[groupOf(id)] || 0) > 0.3);
      const box = [[e.point.x - 4, e.point.y - 4], [e.point.x + 4, e.point.y + 4]];
      const f = live.length ? map.queryRenderedFeatures(box, { layers: live })[0] : null;
      const d = f && describe(f);
      if (!d) { Atlas.hideTip(); return; }
      Atlas.showTip(e.originalEvent, d[0], d.slice(1));
    });
    map.getCanvas().addEventListener("mouseleave", Atlas.hideTip);
  }
})();
