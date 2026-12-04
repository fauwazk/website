/* =====================================================================
   INTERLUDE: Extraction, Exports and Income
   Embeds data/interlude_prosperity/interlude_chart.html in its "embed"
   mode (?embed hides the chart page's own kicker, title, intro and notes,
   which the essay already gives) and tells it which step to show:
     1 combined mineral output · 2 + official exports · 3 + real GDP per person
   A fourth text step (the interpretation) keeps all three lines.
   Scrolling back up sends the lower step again. On narrow screens there is
   no sticky effect: the chart loads with step 3.
   ===================================================================== */

(() => {
  const section = document.getElementById("interlude");
  const frame = document.getElementById("interlude-frame");
  if (!section || !frame) return;

  const SRC = "data/interlude_prosperity/interlude_chart.html?embed&hidesteps";
  const narrow = window.matchMedia("(max-width: 720px)").matches;
  section.classList.toggle("is-static", narrow);
  frame.src = narrow ? SRC + "&step=3" : SRC;

  let step = narrow ? 3 : 1;
  const send = () => {
    try { frame.contentWindow.postMessage({ interludeStep: step }, "*"); } catch (e) { /* not loaded yet */ }
  };

  frame.addEventListener("load", () => {
    // Fit the frame to the chart's height (only possible from the same site).
    try {
      const doc = frame.contentDocument;
      const fit = () => { frame.style.height = doc.body.offsetHeight + "px"; };
      fit();
      new frame.contentWindow.ResizeObserver(fit).observe(doc.body);
    } catch (e) { /* different origin: keep the default height */ }
    send();
  });

  if (!narrow) {
    Atlas.scrollSteps(section, (i) => { step = Math.min(i + 1, 3); send(); });
  }
})();
