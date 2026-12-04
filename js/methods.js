/* =====================================================================
   HOW THIS WAS MADE: tables, charts and the methods map
   Everything numeric is read from the analysis files, never retyped.
   ===================================================================== */

(() => {
  const U = ATLAS.unequal;
  const I = ATLAS.imprint;
  const fileOf = (cfg, key) => cfg.dataDir + cfg.assets.find((a) => a.key === key).file;
  const pct = (v, d = 1) => (v == null || isNaN(v)) ? "–" : (+v).toFixed(d);

  /* ---------------- B. Source links from the workbook ---------------- */
  d3.json(U.dataDir + "methodology_from_workbook.json").then((rows) => {
    const ul = document.getElementById("unequal-links");
    rows.filter((r) => r.item.startsWith("Source URL")).forEach((r) => {
      const li = document.createElement("li");
      li.innerHTML = `<a href="${r.text}" target="_blank" rel="noopener">${r.item.replace("Source URL — ", "")}</a>`;
      ul.appendChild(li);
    });
  }).catch(() => {});

  /* ---------------- C. Ranked countries ---------------- */
  d3.csv(fileOf(U, "table")).then((rows) => {
    const ranked = rows
      .filter((r) => r.Rank_Strict5yr)
      .map((r) => ({
        rank: +r.Rank_Strict5yr,
        name: r.Country,
        iso: r.ISO3,
        years: [2021, 2022, 2023, 2024, 2025].map((y) => +r["Intensity_" + y] * 100),
        mean: +r.Cartogram_Weight_PctGDP,
      }))
      .sort((a, b) => a.rank - b.rank);
    const max = d3.max(ranked, (r) => r.mean);
    const table = d3.select("#rank-table");
    table.append("thead").html(
      "<tr><th>Rank</th><th>Country</th><th>2021</th><th>2022</th><th>2023</th><th>2024</th><th>2025</th><th class='mean'>Mean</th><th class='bar-col'></th></tr>");
    const tbody = table.append("tbody");

    const render = (n) => {
      tbody.selectAll("tr").data(ranked.slice(0, n), (d) => d.iso).join("tr")
        .classed("is-drc", (d) => d.iso === "COD")
        .html((d) => `<td>${d.rank}</td><td>${d.name}</td>` +
          d.years.map((v) => `<td class="num">${pct(v, v < 1 ? 2 : 1)}</td>`).join("") +
          `<td class="num mean">${pct(d.mean, d.mean < 1 ? 2 : 1)}</td>` +
          `<td class="bar-col"><span class="bar" style="width:${(d.mean / max) * 100}%"></span></td>`);
    };
    render(12);
    const more = document.getElementById("rank-more");
    more.hidden = false;
    more.textContent = `Show all ${ranked.length} countries with complete data`;
    more.addEventListener("click", () => { render(ranked.length); more.hidden = true; });
  }).catch((e) => { document.getElementById("rank-table").outerHTML = `<p class="map-error">Table could not load: ${e}</p>`; });

  /* ---------------- C. Raw index vs final cartogram weight ---------------- */
  d3.csv(fileOf(U, "weights")).then((rows) => {
    const measured = rows.filter((r) => r.Analytical_Index_PctGDP !== "");
    const median = d3.median(measured, (r) => +r.Analytical_Index_PctGDP);
    const noData = rows.find((r) => r.Analytical_Index_PctGDP === "");
    document.getElementById("median-val").textContent = median.toFixed(2);
    if (noData) {
      document.getElementById("baseline-raw").textContent = (+noData.Cartogram_Render_Weight_PctGDP).toString();
      document.getElementById("baseline-c35").textContent = (+noData.Weight_Centre35).toFixed(2);
    }

    const top = measured
      .map((r) => ({ name: r.Country, raw: +r.Weight_Raw_PctGDP, c35: +r.Weight_Centre35 }))
      .sort((a, b) => b.raw - a.raw)
      .slice(0, 10);
    if (noData) top.push({ name: "Countries without data", raw: +noData.Weight_Raw_PctGDP, c35: +noData.Weight_Centre35, technical: true });
    const maxRaw = d3.max(top, (d) => d.raw), maxC = d3.max(top, (d) => d.c35);

    const chart = d3.select("#weight-chart");
    chart.append("div").attr("class", "wc-head")
      .html("<span></span><span>Raw index, relative to the largest</span><span>Final cartogram weight (centre 35%), relative to the largest</span>");
    const row = chart.selectAll(".wc-row").data(top).join("div")
      .attr("class", (d) => "wc-row" + (d.technical ? " technical" : ""));
    row.append("span").attr("class", "wc-name").text((d) => d.name);
    row.append("span").attr("class", "wc-cell").html((d) =>
      `<span class="bar raw" style="width:${(d.raw / maxRaw) * 100}%"></span><em>${pct(d.raw, d.raw < 1 ? 2 : 1)}</em>`);
    row.append("span").attr("class", "wc-cell").html((d) =>
      `<span class="bar c35" style="width:${(d.c35 / maxC) * 100}%"></span><em>${pct(d.c35, 2)}</em>`);
  }).catch(() => {});

  /* ---------------- D. Proximity table ---------------- */
  const ORDER = ["Copper / cobalt", "Gold", "Diamond", "Industrial / other", "Other metals", "Tin / tantalum / tungsten (3T)", "Uranium"];
  const LABEL = { "Tin / tantalum / tungsten (3T)": "Tin / tantalum / tungsten", "Copper / cobalt": "Copper / cobalt" };
  let stats = null;

  d3.json(fileOf(I, "bufferStats")).then((s) => {
    stats = s;
    const t = d3.select("#proximity-table");
    t.append("thead").html("<tr><th>Commodity group</th><th data-km='25'>Within 25 km</th><th data-km='50'>Within 50 km</th><th data-km='100'>Within 100 km</th></tr>");
    t.append("tbody").selectAll("tr").data(ORDER).join("tr")
      .attr("class", (g) => g === "Copper / cobalt" ? "is-copper" : g === "Gold" ? "is-gold" : "")
      .html((g) => {
        const sw = I.mineralGroups[g];
        return `<td><span class="sw dot" style="--c:${sw}"></span>${LABEL[g] || g}${g === "Uranium" ? " *" : ""}</td>` +
          ["25", "50", "100"].map((km) =>
            `<td class="num" data-km="${km}">${pct(s.percent_of_study_region[km][g])}%<small>${s.counts[km][g]} / ${s.counts.total[g]}</small></td>`
          ).join("");
      });
    highlightColumn(selectedBuffer());
  }).catch((e) => { document.getElementById("proximity-table").outerHTML = `<p class="map-error">Table could not load: ${e}</p>`; });

  function selectedBuffer() {
    const r = document.querySelector("input[name='buffer']:checked");
    return r ? r.value : "0";
  }
  function highlightColumn(km) {
    document.querySelectorAll("#proximity-table [data-km]").forEach((c) => c.classList.toggle("is-selected", c.dataset.km === km));
  }

  /* ---------------- D. Methods map ---------------- */
  const holder = document.getElementById("methods-map");
  if (!holder) return;
  const { GROUPS, addPublicLayers, describe } = window.ImprintLayers;

  const map = new maplibregl.Map({
    container: holder,
    style: { version: 8, sources: {}, layers: [{ id: "bg", type: "background", paint: { "background-color": "#000000" } }] },
    bounds: [[9, -35.5], [42.5, 6]],
    fitBoundsOptions: { padding: 20 },
    minZoom: 1.5, maxZoom: 9,
    renderWorldCopies: false,
    attributionControl: false,
    cooperativeGestures: true,      // ctrl + scroll to zoom, so the page still scrolls
    dragRotate: false,
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  const setGroup = (g, v) => GROUPS[g].forEach(([id, prop, full]) => map.setPaintProperty(id, prop, full * v));

  map.on("load", () => {
    addPublicLayers(map);

    const add = (id, key) => map.addSource(id, { type: "geojson", data: I.dataDir + I.assets.find((a) => a.key === key).file });
    add("railAnalysis", "railAnalysis");
    add("studyRegion", "studyRegion");
    ["25", "50", "100"].forEach((km) => add("buffer" + km, "buffer" + km));

    // Buffers and the study region go under the railways; the analysis line on top
    ["100", "50", "25"].forEach((km) => {
      map.addLayer({ id: "buffer-" + km, type: "fill", source: "buffer" + km,
        layout: { visibility: "none" },
        paint: { "fill-color": "#d95c59", "fill-opacity": 0.14 } }, "ship-solid");
      map.addLayer({ id: "buffer-" + km + "-line", type: "line", source: "buffer" + km,
        layout: { visibility: "none" },
        paint: { "line-color": "#d95c59", "line-opacity": 0.45, "line-width": 0.7 } }, "ship-solid");
    });
    map.addLayer({ id: "study-line", type: "line", source: "studyRegion",
      paint: { "line-color": "#8a8a8a", "line-width": 1, "line-dasharray": [3, 2] } }, "ship-solid");
    map.addLayer({ id: "rail-analysis", type: "line", source: "railAnalysis",
      layout: { "line-join": "round", "line-cap": "round" },
      paint: { "line-color": "#d95c59", "line-width": ["interpolate", ["linear"], ["zoom"], 3, 1.8, 7, 3.6] } }, "minerals-copper");

    // Start state: territories, deposits, analysis network, 25 km buffer
    setGroup("territories", 1);
    setGroup("congo", 0.6);
    ["mineralsCopper", "mineralsGold", "mineralsOther"].forEach((g) => setGroup(g, 1));
    showBuffer(selectedBuffer());
    wireControls();

    map.on("mousemove", (e) => {
      const box = [[e.point.x - 4, e.point.y - 4], [e.point.x + 4, e.point.y + 4]];
      const layers = ["minerals-copper", "minerals-gold", "minerals-other", "rail-analysis", "rail-built", "rail-opened-1931"]
        .filter((id) => map.getLayer(id));
      const f = map.queryRenderedFeatures(box, { layers })[0];
      if (!f) { Atlas.hideTip(); return; }
      if (f.layer.id === "rail-analysis") {
        Atlas.showTip(e.originalEvent, f.properties.name_1933, ["Included in the analytical network", f.properties.corridor_role]);
      } else {
        const d = describe(f);
        if (d) Atlas.showTip(e.originalEvent, d[0], d.slice(1)); else Atlas.hideTip();
      }
    });
    map.getCanvas().addEventListener("mouseleave", Atlas.hideTip);
  });

  function showBuffer(km) {
    ["25", "50", "100"].forEach((k) => {
      const v = k === km ? "visible" : "none";
      map.setLayoutProperty("buffer-" + k, "visibility", v);
      map.setLayoutProperty("buffer-" + k + "-line", "visibility", v);
    });
    highlightColumn(km);
  }

  function wireControls() {
    document.querySelectorAll("input[name='buffer']").forEach((r) =>
      r.addEventListener("change", () => showBuffer(r.value)));

    document.querySelectorAll("#methods-controls input[data-layer]").forEach((box) => {
      box.addEventListener("change", () => {
        const on = box.checked;
        switch (box.dataset.layer) {
          case "analysis": map.setLayoutProperty("rail-analysis", "visibility", on ? "visible" : "none"); break;
          case "public": setGroup("railBuilt", on ? 0.8 : 0); setGroup("railPlanned", on ? 0.8 : 0); break;
          case "study": map.setLayoutProperty("study-line", "visibility", on ? "visible" : "none"); break;
          case "deposits": ["mineralsCopper", "mineralsGold", "mineralsOther"].forEach((g) => setGroup(g, on ? 1 : 0)); break;
        }
      });
    });

    const arch = document.getElementById("m-archive-toggle");
    const slider = document.getElementById("m-archive-opacity");
    const set = () => map.setPaintProperty("archive", "raster-opacity", arch.checked ? slider.value / 100 : 0);
    arch.addEventListener("change", set);
    slider.addEventListener("input", () => { arch.checked = true; set(); });
  }
})();
