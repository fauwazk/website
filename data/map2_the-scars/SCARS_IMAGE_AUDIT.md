# The Scars: satellite image audit (4 December 2026)

All imagery was captured from **Google Earth Pro historical imagery** with File › Save › Save Image at **3840 × 2160**. Title, legend, scale bar and compass were switched off; no pins, labels or overlays were visible. The Google Earth logo and the imagery credit (bottom-left) are kept in every image. **No colour correction or other pixel edits.**

Within each site, every date was saved from **one fixed camera position** (same centre, same eye altitude, north-up, no tilt). Only the history slider moved, so the dates register spatially. Coverage was checked for each date by sampling the imagery date in all four corners and the centre. Only dates where one image covered the whole frame were kept.

## Summary

- **Sites:** 5, all usable. Four are narrative anchors; Mutoshi is atlas-only.
- **Temporal images:** 11 usable (four sites with 2 dates each, Mutoshi with 3).
- **Excluded:** 1 file. `Kolwezi_1985-12-30.jpg` is a wide test capture with different framing from the Mutoshi sequence.
- **Not captured:** Mwangezi (not in the IPIS data under that name; no imagery taken), Djugu (Ituri) and Beni candidates.

## Site inventory

| # | id | Site (IPIS mine) | Mineral group | Province / territoire | Lon, Lat (IPIS) | Dates (provider) | Usable | Anchor |
|---|---|---|---|---|---|---|---|---|
| 1 | kolwezi-kamilombe | Kolwezi – Kamilombe | Copper / cobalt | Lualaba / Kolwezi | 25.40688, −10.74263 | 2004-09-10 (Maxar), 2022-10-02 (Maxar) | 2 | ✔ 1 |
| 2 | rubaya-bibatama | Rubaya – Bibatama (D2 Bibatama) | 3T | Nord-Kivu / Masisi | 28.88890, −1.57820 | 2010-06-25 (Maxar), 2025-03-13 (Airbus) | 2 | ✔ 2 |
| 3 | fizi-angote | Fizi – Angote | Gold | Sud-Kivu / Fizi | 28.87452, −4.15356 | 2014-07-08 (Maxar), 2026-06-27 (Airbus) | 2 | ✔ 3 |
| 4 | camp-tembo | Camp Tembo | 3T | Maniema / Pangi | 26.87881, −2.95499 | 2018-09-20 (Maxar), 2025-03-03 (Airbus) | 2 | ✔ 4 |
| 5 | kolwezi-mutoshi | Kolwezi – Mutoshi | Copper / cobalt | Lualaba / Ville de Kolwezi | 25.53352, −10.68675 | 1985-12-30 (Landsat/Copernicus), 2009-07-06 (Maxar), 2022-10-02 (Maxar) | 3 | atlas only |

Context from The Fracture (metadata only): the containing hex regime and ACLED events (2021–26) are Kamilombe *Copper/cobalt only*, 0; Rubaya *Gold + 3T*, 1,723; Fizi *Gold only*, 620; Camp Tembo *3T only*, 1; Mutoshi *Gold + copper/cobalt*, 12.

## Framing, alignment and quality

| Site | Camera (centre, eye altitude) | Alignment between dates | Quality notes |
|---|---|---|---|
| Kamilombe | 25.3950, −10.7450 · 22,966 ft (~7 km) | Same camera; registers | Both scenes sharp and cloud-free |
| Rubaya | ≈28.880, −1.567 · 19,685 ft (~6 km), panned from the saved view so the centre is approximate | Same camera; registers | 2010 has a different colour balance (greyer, hazier) from 2025. That is the source imagery, not an edit |
| Fizi | 28.8700, −4.1600 · 16,404 ft (~5 km) | Same camera; registers | 2014 is hazy and low-contrast; 2026 light haze |
| Camp Tembo | ≈26.882, −2.961 · 9,843 ft (~3 km), panned so the centre is approximate | Same camera; registers | Both sharp; forest canopy dominates |
| Mutoshi | 25.5330, −10.6880 · 29,528 ft (~9 km) | Same camera; registers | **1985 is Landsat (about 30 m pixels)**, so it is visibly softer and shows faint cloud-edge outlines from the source mosaic. 2022 had an 80 px strip of a different date on its right edge, so **all three web copies are cropped identically to 3760 × 2160** (right edge only; credit untouched) |

Image extents in degrees are not recorded. Google Earth doesn't export them, and they aren't estimated here.

## Web files (website/assets/scars/sites/&lt;id&gt;/)

- `web/<date>.jpg`: 2560 px wide, JPEG q82 (≈0.3–1.3 MB), for the temporal viewer.
- `thumb/<date>.jpg`: 640 px wide, JPEG q76 (≈15–65 kB), for the atlas.
- `metadata.json`: per-site record (same content as `data/map2_the-scars/scars_sites.json`).
- The 4K originals stay in `datasets/map 2 - the scar/imagery/` and are not copied into the website.

**Credits:** the embedded Google Earth credit is about 10 px tall at 4K and becomes unreadable once scaled to screen size. Every image's credit is therefore also stored as text (`images[].credit`) and should be shown as a caption. Never cover or crop the bottom-left corner of an image.

## Anchor cases (as chosen by the user)

1. **Kamilombe**: worker housing → open pits
2. **Rubaya**: terraced farmland → coltan scars
3. **Fizi**: river valleys → expanding alluvial gold workings
4. **Camp Tembo**: rainforest → expanding but contained clearing

Mutoshi stays in the atlas as a deep-time example (1985 → 2009 → 2022).

## Quantitative change measures

None calculated. The visual record is the evidence. If one is added later, the defensible candidate is **disturbed-area mapping for Rubaya and Fizi only**: hand-digitised scar polygons on the two dates, giving hectares of bare/disturbed ground. Both are bright scars on a vegetated background with a clear boundary. Kamilombe (industrial land-use replacement) and Camp Tembo (clearing under canopy) would need different, site-specific measures, so a single index across all sites would be misleading.
