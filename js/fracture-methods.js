/* =====================================================================
   HOW THIS WAS MADE: The Fracture
   Tables, chart and methods map. Every number is read from
   fracture_stats.json, never retyped.
   ===================================================================== */

(() => {
  const F = ATLAS.fracture;
  if (!document.getElementById("fracture")) return;
  const fileOf = (key) => F.dataDir + F.assets.find((a) => a.key === key).file;
  const pct = (v) => v === 0 ? "0%" : (+v).toFixed(1) + "%";
  const num = (v) => (+v).toLocaleString("en-GB");
  const CLASS_COL = Object.fromEntries(F.conflictClasses.map((c) => [c.cls, c.fill]));
  const REGIME_COL = { gold_3t: "#d5bc7a", gold: "#c8a45d", t3: "#8d8d8d", cuco: "#5e8fbf",
                       gold_cuco: "#a99f86", gold_3t_cuco: "#a99f86", other: "#4f4f4f", none: "#2a2a2a" };
  const fail = (id, e) => { const el = document.getElementById(id); if (el) el.outerHTML = `<p class="map-error">Could not load: ${e}</p>`; };

  d3.json(fileOf("stats")).then((S) => {
    /* ---------- 2. Conflict classes ---------- */
    const cls = d3.select("#fr-classes");
    cls.append("thead").html("<tr><th>Class</th><th>Events per hexagon</th><th class='num'>Hexagons</th><th></th></tr>");
    const classRows = [{ cls: 0, label: "0", note: "left transparent" }, ...F.conflictClasses];
    cls.append("tbody").selectAll("tr").data(classRows).join("tr").html((c) =>
      `<td>${c.cls}</td><td><span class="sw fill" style="--c:${CLASS_COL[c.cls] || "transparent"}; --o:${CLASS_COL[c.cls] || "#333"}"></span>${c.label}</td>` +
      `<td class="num">${num(S.hexes.classes[c.cls])}</td><td class="dim">${c.note || ""}</td>`);

    /* ---------- 3. Regime counts (corrected) and the GIS labels ---------- */
    const regimes = S.regimes.filter((r) => r.n > 0);
    const rc = d3.select("#fr-regime-counts");
    rc.append("thead").html("<tr><th>Mineral regime (from the IPIS flags)</th><th class='num'>Hexagons</th></tr>");
    const rb = rc.append("tbody");
    rb.selectAll("tr").data(regimes).join("tr").html((r) =>
      `<td><span class="sw dot" style="--c:${REGIME_COL[r.key]}"></span>${r.label}</td><td class="num">${num(r.n)}</td>`);
    rb.append("tr").attr("class", "total").html(`<td>Total</td><td class="num">${num(d3.sum(regimes, (r) => r.n))}</td>`);

    const rl = d3.select("#fr-relabel");
    rl.append("thead").html("<tr><th>Label in the GIS (MineralRegime)</th><th>Recomputed regime</th><th class='num'>Hexagons</th></tr>");
    const pairs = Object.entries(S.label_to_true).map(([k, n]) => { const [a, b] = k.split(" -> "); return { a, b, n }; })
      .sort((x, y) => x.a.localeCompare(y.a) || y.n - x.n);
    rl.append("tbody").selectAll("tr").data(pairs).join("tr")
      .classed("changed", (p) => p.a !== p.b)
      .html((p) => `<td>${p.a}</td><td>${p.b}</td><td class="num">${num(p.n)}</td>`);

    /* ---------- 4. Share of hexagons with 29+ events, and the full table ---------- */
    const order = [...regimes].sort((a, b) => (a.key === "none") - (b.key === "none") || b.high29_pct - a.high29_pct || b.n - a.n);
    const chart = d3.select("#fr-share");
    chart.append("div").attr("class", "sc-head").html("<span>Mineral regime</span><span>Share of hexagons with 29 or more recorded events</span><span></span>");
    const row = chart.selectAll(".sc-row").data(order).join("div")
      .attr("class", (r) => "sc-row" + (r.n < 5 ? " small" : "") + (r.key === "none" ? " ref" : ""));
    row.append("span").attr("class", "sc-name").html((r) => `<span class="sw dot" style="--c:${REGIME_COL[r.key]}"></span>${r.label}`);
    row.append("span").attr("class", "sc-cell").html((r) =>
      `<span class="bar" style="width:${Math.max(r.high29_pct, 0.4)}%; background:${r.key === "none" ? "#444" : "var(--red)"}"></span><em>${pct(r.high29_pct)}</em>`);
    row.append("span").attr("class", "sc-n").text((r) => `${r.high29} of ${r.n}`);

    const t = d3.select("#fr-regimes");
    t.append("thead").html("<tr><th>Regime</th><th class='num'>Hexagons</th><th class='num'>Mean events</th><th class='num'>Median</th><th class='num'>Max</th><th class='num'>29+ events</th><th class='num'>182+ events</th></tr>");
    t.append("tbody").selectAll("tr").data(regimes).join("tr").html((r) =>
      `<td>${r.label}</td><td class="num">${num(r.n)}</td><td class="num">${(+r.mean).toFixed(2)}</td><td class="num">${r.median}</td>` +
      `<td class="num">${num(r.max)}</td><td class="num">${r.high29} <small>${pct(r.high29_pct)}</small></td><td class="num">${r.ext182} <small>${pct(r.ext182_pct)}</small></td>`);

    /* ---------- 5. Inside vs outside the 50 km zone ---------- */
    const z = d3.select("#fr-zone");
    z.append("thead").html("<tr><th>Hexagons</th><th class='num'>Count</th><th class='num'>Mean events</th><th class='num'>Median</th><th class='num'>Max</th><th class='num'>29+ events</th><th class='num'>182+ events</th></tr>");
    z.append("tbody").selectAll("tr").data([["Intersecting the 50 km mining zone", S.zone50.inside], ["Outside the zone", S.zone50.outside]]).join("tr").html(([name, r]) =>
      `<td>${name}</td><td class="num">${num(r.n)}</td><td class="num">${(+r.mean).toFixed(2)}</td><td class="num">${r.median}</td><td class="num">${num(r.max)}</td>` +
      `<td class="num">${pct(r.high29_pct)} <small>${r.high29} / ${r.n}</small></td><td class="num">${pct(r.ext182_pct)} <small>${r.ext182} / ${r.n}</small></td>`);
  }).catch((e) => ["fr-classes", "fr-regime-counts", "fr-regimes", "fr-zone"].forEach((id) => fail(id, e)));

  /* ---------- 5. Methods map ---------- */
  const holder = document.getElementById("fracture-methods-map");
  if (!holder) return;
  const FL = window.FractureLayers;
  const level = {};
  const map = new maplibregl.Map({
    container: holder,
    style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#000000" } }] },
    bounds: F.initialBounds,
    fitBoundsOptions: { padding: 24 },
    minZoom: 3, maxZoom: 10,
    renderWorldCopies: false,
    attributionControl: false,
    cooperativeGestures: true,      // ctrl + scroll to zoom, so the page still scrolls
    dragRotate: false,
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  map.on("load", async () => {
    FL.addPublicLayers(map);
    // The 50 km zone sits above the conflict field and under provinces, roads and mines
    map.addSource("buffer50", { type: "geojson", data: fileOf("buffer50") });
    map.addLayer({ id: "buffer-fill", type: "fill", source: "buffer50", layout: { visibility: "none" },
      paint: { "fill-color": "#f2f2f2", "fill-opacity": 0.07 } }, "prov-line");
    map.addLayer({ id: "buffer-line", type: "line", source: "buffer50", layout: { visibility: "none" },
      paint: { "line-color": "#bdbdbd", "line-width": 0.9, "line-dasharray": [3, 2] } }, "prov-line");
    await FL.addCities(map).catch(() => []);

    ["provinces", "conflictLow", "conflictHigh", "gold", "t3", "cuco", "cities"].forEach((g) => FL.setGroup(map, level, g, 1));
    wire();

    map.on("mousemove", (e) => {
      const box = [[e.point.x - 3, e.point.y - 3], [e.point.x + 3, e.point.y + 3]];
      const mines = ["mines-gold", "mines-gold3t", "mines-3t", "mines-cuco"].filter(() => (level.gold || 0) > 0);
      let f = mines.length ? map.queryRenderedFeatures(box, { layers: mines })[0] : null;
      if (!f && (level.conflictHigh || 0) > 0) f = map.queryRenderedFeatures(e.point, { layers: ["hex-low", "hex-high"] })[0];
      const d = f && FL.describe(f);
      if (!d) { Atlas.hideTip(); return; }
      const lines = d.slice(1);
      if (f.layer.id.startsWith("hex-")) lines.push(+f.properties.zone50 ? "Intersects the 50 km mining zone" : "Outside the 50 km mining zone");
      Atlas.showTip(e.originalEvent, d[0], lines);
    });
    map.getCanvas().addEventListener("mouseleave", Atlas.hideTip);
  });

  function wire() {
    const box = (k) => document.querySelector(`#fracture-controls input[data-layer="${k}"]`);
    const conflict = () => {
      const on = box("conflict").checked, only = box("extreme").checked;
      FL.setGroup(map, level, "conflictHigh", on ? 1 : 0);
      FL.setGroup(map, level, "conflictLow", on ? (only ? 0.12 : 1) : 0);
    };
    document.querySelectorAll("#fracture-controls input[data-layer]").forEach((b) => b.addEventListener("change", () => {
      const on = b.checked;
      switch (b.dataset.layer) {
        case "buffer": ["buffer-fill", "buffer-line"].forEach((id) => map.setLayoutProperty(id, "visibility", on ? "visible" : "none")); break;
        case "conflict": case "extreme":
          if (b.dataset.layer === "extreme" && on) box("conflict").checked = true;
          conflict(); break;
        case "mines": ["gold", "t3", "cuco"].forEach((g) => FL.setGroup(map, level, g, on ? 1 : 0)); break;
        case "roads": FL.setGroup(map, level, "roads", on ? 1 : 0); break;
      }
    }));
  }
})();
