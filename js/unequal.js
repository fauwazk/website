/* =====================================================================
   UNEQUAL EARTHS: Equal Earth world map and its dependency cartogram
   ---------------------------------------------------------------------
   Two geometries of the same world, drawn on top of each other:
     geography  = normal country shapes coloured by the index
     dependency = the ArcGIS Diffusion cartogram (same index, same colours)
   Switching between them cross-fades one into the other.
   ===================================================================== */

(() => {
  const CFG = ATLAS.unequal;
  const chapter = document.getElementById("unequal-earths");
  const holder = document.getElementById("unequal-map");
  if (!chapter || !holder) return;

  const svg = d3.select(holder).append("svg").attr("class", "world-svg");
  const zoomLayer = svg.append("g").attr("class", "zoom-layer");
  const gGeo = zoomLayer.append("g").attr("class", "geo-layer");
  const gCarto = zoomLayer.append("g").attr("class", "carto-layer").style("opacity", 0);

  const projection = d3.geoEqualEarth();
  const path = d3.geoPath(projection);

  let mode = "geography";
  let focus = null;
  let zoom = null;
  let rankById = new Map();
  let rankedCount = 0;

  /* Which class a value falls into */
  const classOf = (v) => (v == null || isNaN(v)) ? CFG.noData : CFG.classes.find((c) => v <= c.max);

  Promise.all([
    d3.json(CFG.dataDir + "countries_unequal.geojson"),
    d3.json(CFG.dataDir + "cartogram_v5.geojson"),
    d3.csv(CFG.dataDir + "cartogram_index_calculation.csv"),
  ]).then(([geo, carto, table]) => {
    Atlas.rewind(geo);
    Atlas.rewind(carto);

    // Rank and years come straight from the analysis table
    table.forEach((r) => {
      if (r.Rank_Strict5yr) rankById.set(r.ISO3, +r.Rank_Strict5yr);
    });
    rankedCount = rankById.size;

    draw(gGeo, geo.features);
    draw(gCarto, carto.features);
    layout();
    buildLegend();
    setupControls();

    Atlas.scrollSteps(chapter, (i) => {
      const s = CFG.steps[i];
      if (!s) return;
      setMode(s.mode);
      setFocus(s.focus);
      setZoom(s.zoom);
    });

    window.addEventListener("resize", Atlas.debounce(layout));
  }).catch((err) => {
    holder.innerHTML = `<p class="map-error">The world map could not load. If you opened the file directly, use Live Server instead.<br><small>${err}</small></p>`;
  });

  /* ---------- Drawing ---------- */
  function draw(group, features) {
    group.selectAll("path")
      .data(features)
      .join("path")
      .attr("class", "country")
      .attr("data-id", (d) => d.properties[CFG.idField])
      .attr("fill", (d) => classOf(d.properties[CFG.field]).fill)
      .attr("stroke", (d) => classOf(d.properties[CFG.field]).stroke)
      .on("mousemove", (evt, d) => hover(evt, d))
      .on("mouseleave", Atlas.hideTip);
  }

  function hover(evt, d) {
    const p = d.properties;
    const v = p[CFG.field];
    const id = p[CFG.idField];
    const name = p[CFG.nameField] || p.Country || id;
    if (v == null) {
      Atlas.showTip(evt, name, ["No complete 2021–2025 series"]);
    } else {
      const rank = rankById.get(id);
      Atlas.showTip(evt, name, [
        `${(+v).toFixed(v < 1 ? 2 : 1)}% of GDP, five-year mean`,
        rank ? `Rank ${rank} of ${rankedCount}` : "",
      ]);
    }
  }

  /* Fit the world into the space beside the text column */
  function layout() {
    const w = holder.clientWidth;
    const h = holder.clientHeight;
    const narrow = w <= 720;
    const left = narrow ? 16 : 360 + 48 + 32;
    const extent = narrow
      ? [[16, 70], [w - 16, h * 0.55]]
      : [[left, 70], [w - 40, h - 120]];
    svg.attr("viewBox", `0 0 ${w} ${h}`).attr("width", w).attr("height", h);
    projection.fitExtent(extent, { type: "Sphere" });
    zoomLayer.selectAll("path").attr("d", path);
    setZoom(zoom, 0);
  }

  /* ---------- State changes ---------- */
  function setMode(m) {
    if (m === mode) return;
    mode = m;
    const toCarto = m === "dependency";
    gGeo.transition().duration(1400).ease(d3.easeCubicInOut).style("opacity", toCarto ? 0 : 1);
    gCarto.transition().duration(1400).ease(d3.easeCubicInOut).style("opacity", toCarto ? 1 : 0);
    gGeo.style("pointer-events", toCarto ? "none" : null);
    gCarto.style("pointer-events", toCarto ? null : "none");
    holder.dataset.mode = m;
    document.querySelectorAll("#unequal-modes button").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.dataset.mode === m));
    });
  }

  function setFocus(id) {
    focus = id;
    zoomLayer.selectAll("path.country")
      .classed("is-focus", function () { return id && this.dataset.id === id; })
      .transition().duration(900)
      .style("opacity", function () { return !id || this.dataset.id === id ? 1 : 0.4; });
    // Draw the focus country last so its outline sits on top
    if (id) zoomLayer.selectAll("path.is-focus").raise();
  }

  function setZoom(z, duration = 1600) {
    zoom = z;
    let t = d3.zoomIdentity;
    if (z) {
      const [lon, lat, k] = z;
      const [x, y] = projection([lon, lat]);
      const w = holder.clientWidth, h = holder.clientHeight;
      const narrow = w <= 720;
      const cx = narrow ? w / 2 : (360 + 48 + w) / 2;
      const cy = narrow ? h * 0.32 : h / 2;
      t = d3.zoomIdentity.translate(cx - x * k, cy - y * k).scale(k);
    }
    // Borders stay hairline-thin when zoomed (vector-effect in style.css)
    zoomLayer.transition().duration(duration).ease(d3.easeCubicInOut)
      .attr("transform", t.toString());
  }

  /* ---------- Legend and controls ---------- */
  function buildLegend() {
    const ul = document.getElementById("unequal-legend");
    if (!ul) return;
    ul.innerHTML = CFG.classes.map((c) =>
      `<li><span class="sw fill" style="--c:${c.fill}; --o:${c.stroke}"></span>${c.label}</li>`
    ).join("") +
      `<li class="nodata"><span class="sw fill" style="--c:${CFG.noData.fill}; --o:${CFG.noData.stroke}"></span>${CFG.noData.label}</li>`;
  }

  function setupControls() {
    document.querySelectorAll("#unequal-modes button").forEach((b) => {
      b.addEventListener("click", () => setMode(b.dataset.mode));
    });
  }
})();
