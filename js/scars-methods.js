/* =====================================================================
   HOW THIS WAS MADE: The Scars
   Site inventory, per-image provenance and selection context, all read
   from the manifest (scars_sites.json), never retyped.
   ===================================================================== */

(() => {
  if (!document.getElementById("scars")) return;
  const S = ATLAS.scars;
  const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const dot = (g) => `<span class="sw dot" style="--c:${(S.minerals[g] || {}).colour || "#8d8d8d"}"></span>`;
  const px = (a) => (a ? `${a[0].toLocaleString("en-GB")} × ${a[1].toLocaleString("en-GB")}` : "");

  d3.json(S.manifest).then((M) => {
    const sites = M.sites.slice().sort((a, b) =>
      (a.anchor ? a.anchor_order : 99) - (b.anchor ? b.anchor_order : 99));
    sites.forEach((s, i) => { s.n = String(i + 1).padStart(2, "0"); });

    document.querySelectorAll("[data-scars=sites]").forEach((el) => { el.textContent = sites.length; });
    document.querySelectorAll("[data-scars=images]").forEach((el) => {
      el.textContent = sites.reduce((a, s) => a + s.images.length, 0);
    });

    /* Sites */
    d3.select("#sc-sites").html(
      "<thead><tr><th>#</th><th>Site</th><th>IPIS mine</th><th>Mineral</th><th>Province · territoire</th>" +
      "<th>Lat, lon (IPIS)</th><th>Camera centre · eye altitude</th><th>Dates</th><th>In the essay</th></tr></thead><tbody>" +
      sites.map((s) => {
        const c = s.camera || {};
        const centre = c.center || c.center_approx;
        const cam = centre
          ? `${c.center ? "" : "≈ "}${centre[1].toFixed(4)}, ${centre[0].toFixed(4)} · ${c.eye_alt_ft.toLocaleString("en-GB")} ft`
          : "";
        return `<tr><td>${s.n}</td><td>${esc(s.name)}</td><td>${esc(s.ipis_mine)}</td>` +
          `<td>${dot(s.mineral_group)}${esc(s.mineral_label)}</td><td>${esc(s.province)} · ${esc(s.territoire)}</td>` +
          `<td>${s.latitude.toFixed(5)}, ${s.longitude.toFixed(5)}</td><td>${cam}${c.panned ? "<small>panned</small>" : ""}</td>` +
          `<td>${s.dates.join("<br>")}</td><td>${s.anchor ? `Case ${String(s.anchor_order).padStart(2, "0")}` : "Atlas only"}</td></tr>`;
      }).join("") + "</tbody>");

    /* Every image */
    d3.select("#sc-images").html(
      "<thead><tr><th>Site</th><th>Date</th><th>Provider</th><th>Credit</th><th>Saved at</th><th>Crop</th>" +
      "<th>Web copy</th><th>What it shows</th></tr></thead><tbody>" +
      sites.flatMap((s) => s.images.map((im, k) =>
        `<tr${k === 0 ? ' class="first"' : ""}><td>${k === 0 ? `${s.n} ${esc(s.name)}` : ""}</td><td>${im.date}</td>` +
        `<td>${esc(im.provider)}</td><td>${esc(im.credit)}</td><td>${px(im.source_px)}</td>` +
        `<td>${s.crop ? `${px([s.crop.x1 - s.crop.x0, s.crop.y1 - s.crop.y0])}<small>right edge</small>` : "none"}</td>` +
        `<td>${px(im.web_px)}</td><td class="wrap">${esc(im.note)}</td></tr>`)).join("") + "</tbody>");

    const ex = document.getElementById("sc-excluded");
    if (ex) ex.textContent = (M.excluded || []).map((e) => `${e.file.split("/").pop()}: ${e.reason}.`).join(" ") || "none.";

    /* Context from The Fracture (methods only) */
    d3.select("#sc-context").html(
      "<thead><tr><th>Site</th><th>Mineral (IPIS)</th><th>Regime of the containing hexagon</th><th class='num'>ACLED events 2021–26</th><th>Landscape change</th></tr></thead><tbody>" +
      sites.map((s) => `<tr><td>${s.n} ${esc(s.name)}</td><td>${dot(s.mineral_group)}${esc(s.mineral_label)}</td>` +
        `<td>${esc(s.hex_regime)}</td><td class="num">${(+s.hex_acled_events_2021_2026).toLocaleString("en-GB")}</td>` +
        `<td class="wrap">${esc(s.transformation)}</td></tr>`).join("") + "</tbody>");
  }).catch((e) => {
    const el = document.getElementById("sc-sites");
    if (el) el.outerHTML = `<p class="map-error" style="padding:0">Could not load the Scars manifest: ${esc(e.message || e)}</p>`;
  });
})();
