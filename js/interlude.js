/* =====================================================================
   INTERLUDE: Extraction, Exports and Income
   Embeds data/interlude_prosperity/interlude_chart.html unchanged and
   tells it which step to show as the text scrolls past:
     1 physical mineral output · 2 + official exports · 3 + real GDP per person
   Scrolling back up sends the lower step again. On narrow screens there is
   no sticky effect: the chart loads with ?hidesteps&step=3.
   ===================================================================== */

(() => {
  const section = document.getElementById("interlude");
  const frame = document.getElementById("interlude-frame");
  if (!section || !frame) return;

  const SRC = "data/interlude_prosperity/interlude_chart.html";
  const narrow = window.matchMedia("(max-width: 720px)").matches;
  section.classList.toggle("is-static", narrow);
  frame.src = narrow ? SRC + "?hidesteps&step=3" : SRC + "?hidesteps";

  let step = narrow ? 3 : 1;
  const send = () => {
    try { frame.contentWindow.postMessage({ interludeStep: step }, "*"); } catch (e) { /* not loaded yet */ }
  };

  frame.addEventListener("load", () => {
    // The page already shows the kicker, title and text, so the chart's
    // own copies are hidden. Nothing else in the chart is changed.
    // (Only possible when the chart is served from the same site.)
    try {
      const doc = frame.contentDocument;
      const st = doc.createElement("style");
      // The chart marks its step buttons hidden with ?hidesteps, but its own
      // .steps { display: flex } overrides that, so the hide is enforced here.
      st.textContent = ".wrap > .kicker, .wrap > h1, .wrap > .dek, #steps[hidden] { display: none; } .wrap { padding-top: 12px; }";
      doc.head.appendChild(st);
      const fit = () => { frame.style.height = doc.body.offsetHeight + "px"; };
      fit();
      new frame.contentWindow.ResizeObserver(fit).observe(doc.body);
    } catch (e) { /* different origin: keep the default height */ }
    send();
  });

  if (!narrow) {
    Atlas.scrollSteps(section, (i) => { step = i + 1; send(); });
  }
})();
