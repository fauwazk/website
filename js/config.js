/* =====================================================================
   ATLAS CONFIGURATION
   ---------------------------------------------------------------------
   One place that says, for every chapter:
     - which spatial files exist and how each is used (its "tier")
     - how they are styled
     - what each scroll step shows
   The map scripts (unequal.js, imprint.js, methods.js) only read this.

   Tiers:
     public_default   on in the visual essay
     public_optional  available in the essay, off until the reader asks
     methods_only     appears only in "How this was made"
     working_ignore   kept on disk for the record, never loaded
   ===================================================================== */

window.ATLAS = {

  palette: {
    bg: "#000000",
    base: "#171717",
    boundary: "#3a3a3a",
    text: "#f2f2f2",
    conflict: "#d95c59",
    copper: "#5e8fbf",
    gold: "#c8a45d",
  },

  /* The five-part sequence. Only "ready" chapters get a full build. */
  chapters: [
    { id: "unequal-earths", n: "01", theme: "Distribution", title: "Unequal Earths",
      question: "Where is extraction concentrated globally?", status: "ready" },
    { id: "the-scars", n: "02", theme: "Landscape", title: "The Scars",
      question: "What does extraction physically produce on the ground?", status: "ready" },
    { id: "the-imprint", n: "03", theme: "Infrastructure", title: "The Imprint",
      question: "What territorial systems made extraction possible?", status: "ready" },
    { id: "the-leak", n: "04", theme: "Circulation", title: "The Leak",
      question: "How do different minerals leave the territory?", status: "placeholder" },
    { id: "the-fracture", n: "05", theme: "Sovereignty", title: "The Fracture",
      question: "What forms of control and instability form around different mineral economies?", status: "ready" },
  ],

  /* =================================================================
     CHAPTER 1: UNEQUAL EARTHS
     ================================================================= */
  unequal: {
    dataDir: "data/map1_unequal-earths/data/",

    assets: [
      { key: "geography", tier: "public_default", label: "Geography",
        file: "countries_unequal.geojson", gis: "Countries_unequal_colour (BNDA_simplified_ExportFeatures1)" },
      { key: "dependency", tier: "public_optional", label: "Dependency",
        file: "cartogram_v5.geojson",
        gis: "World_Cartogram (Diffusion cartogram on Weight_Centre35, v5 table)" },
      { key: "table", tier: "methods_only", label: "Index calculation table",
        file: "cartogram_index_calculation.csv", gis: "v5 workbook" },
      { key: "weights", tier: "methods_only", label: "Weight transforms",
        file: "index_table_v5.csv", gis: "v5 workbook" },
      { key: "prices", tier: "methods_only", label: "Commodity prices",
        file: "commodity_prices.csv", gis: "v5 workbook" },
      { tier: "working_ignore", file: "cartogram_v2.geojson", gis: "World_Extractive_Cartogram2 (Weight_Power06)" },
      { tier: "working_ignore", file: "cartogram_v4.geojson", gis: "World_Extractive_Cartogram (Weight_Power04)" },
      { tier: "working_ignore", file: "countries_base.geojson", gis: "Countries_base (unjoined)" },
    ],

    field: "Analytical_Index_PctGDP",
    idField: "iso3cd",     // present in both the country file and the cartogram
    nameField: "nam_en",

    /* Five classes, % of GDP. Highest white, the rest greyscale.
       The ramp is the one from the ArcGIS cartogram symbology (see AUDIT.md). */
    classes: [
      { max: 0.25,     label: "0–0.25%",  fill: "#2a2a2a", stroke: "#4a4a4a" },
      { max: 1,        label: "0.25–1%",  fill: "#4a4a4a", stroke: "#5c5c5c" },
      { max: 5,        label: "1–5%",     fill: "#707070", stroke: "#7d7d7d" },
      { max: 15,       label: "5–15%",    fill: "#aaaaaa", stroke: "#969696" },
      { max: Infinity, label: "15%+",     fill: "#ffffff", stroke: "#b8b8b8" },
    ],
    noData: { label: "No complete data", fill: "#111111", stroke: "#3a3a3a" },

    /* Scroll steps. mode: "geography" or "dependency".
       focus: an ISO3 to emphasise. zoom: [lon, lat, scale] or null. */
    steps: [
      { mode: "geography",  focus: null,  zoom: null },
      { mode: "geography",  focus: null,  zoom: null },
      { mode: "dependency", focus: null,  zoom: null },
      { mode: "dependency", focus: "COD", zoom: null },   // keep the whole world in view
    ],
  },

  /* =================================================================
     CHAPTER 3: THE IMPRINT
     ================================================================= */
  imprint: {
    dataDir: "data/map3_the-imprint/data/",
    rasterDir: "data/map3_the-imprint/raster/",

    assets: [
      { key: "territories", tier: "public_default", file: "colonial_boundaries_1933.geojson", gis: "Colonial_Boundaries_1933" },
      { key: "congo",       tier: "public_default", file: "belgian_congo_1933.geojson",       gis: "Belgian_Congo_1933" },
      { key: "lakes",       tier: "public_default", file: "lakes.geojson",                    gis: "Africa_Lakes" },
      // NB: the "_all" file is the true Railways_Constructed_1933 (22 lines).
      { key: "railBuilt",   tier: "public_default", file: "railways_constructed_1933_all.geojson", gis: "Railways_Constructed_1933" },
      { key: "railPlanned", tier: "public_default", file: "railways_under_construction_1933.geojson", gis: "Railways_Under_Construction_1933" },
      { key: "shipping",    tier: "public_default", file: "shipping_lines_lnt_1933.geojson",  gis: "Shipping_Lines_LNT_1933" },
      { key: "ports",       tier: "public_default", file: "ports_1933.geojson",               gis: "Ports_1933" },
      { key: "minerals",    tier: "public_default", file: "mineral_deposits.geojson",         gis: "Mineral_Deposits" },
      { key: "archive",     tier: "public_optional", file: "Dardano_1933_extent_web.jpg",     gis: "Dardano_1933_georef_WebMercator.tif (web derivative)",
        raster: true, coordinates: [[5.0, 15.0], [52.007042, 15.0], [52.007042, -37.003537], [5.0, -37.003537]] },
      // NB: in the web export this file name is the ANALYSIS network (16 lines).
      { key: "railAnalysis", tier: "methods_only", file: "railways_constructed_1933.geojson", gis: "Railways_Analysis_1933" },
      { key: "studyRegion",  tier: "methods_only", file: "study_region_1933.geojson",          gis: "Study_Region_1933" },
      { key: "buffer25",     tier: "methods_only", file: "rail_buffer_25km.geojson",           gis: "Rail_Buffer_25km (geodesic)" },
      { key: "buffer50",     tier: "methods_only", file: "rail_buffer_50km.geojson",           gis: "Rail_Buffer_50km (geodesic)" },
      { key: "buffer100",    tier: "methods_only", file: "rail_buffer_100km.geojson",          gis: "Rail_Buffer_100km (geodesic)" },
      { key: "bufferStats",  tier: "methods_only", file: "buffer_stats.json",                  gis: "Minerals_Within_* / Minerals_StudyRegion_Total (Summarize Within)" },
      { tier: "working_ignore", file: "mineral_facilities_present.geojson", gis: "Mineral_Facilities_Present" },
      { tier: "working_ignore", file: "study_region_1933_dissolve.geojson", gis: "Study_Region_1933_Dissolve" },
      { tier: "working_ignore", file: "modern_rail_scored.geojson", gis: "rail scoring (intermediate)" },
      { tier: "working_ignore", file: "shipping_raw_ink.geojson", gis: "earlier shipping extraction" },
      { tier: "working_ignore", file: "georef_control_points.geojson", gis: "georeferencing control points" },
    ],

    /* Railways: strongest for the Katanga corridor, progressively quieter.
       Width in px at a continental zoom. */
    railStyle: [
      { roles: ["Katanga corridor", "Katanga corridor (western outlet)", "Katanga corridor (southern outlet)", "Katanga corridor (eastern outlet)"],
        colour: "#d95c59", width: 2.1 },
      { roles: ["Congo internal (voie nationale)", "Congo internal (voie mixte)"], colour: "#d95c59", width: 1.6 },
      { roles: ["Eastern outlet (Lake Tanganyika)", "Northeastern outlet"], colour: "#b54e4b", width: 1.3 },
      { roles: ["Regional context (rival outlet)"], colour: "#8b4a47", width: 1.0 },
      { roles: ["Regional context"], colour: "#713634", width: 0.9 },
    ],

    mineralGroups: {
      "Copper / cobalt": "#5e8fbf",
      "Gold": "#c8a45d",
      "Diamond": "#b8b8b8",
      "Uranium": "#d9d9d9",
      "Tin / tantalum / tungsten (3T)": "#8d8d8d",
      "Other metals": "#6f6f6f",
      "Industrial / other": "#4f4f4f",
    },

    /* Reader-facing switches in the bottom bar. */
    toggles: [
      { group: "railBuilt",   label: "Railways",      swatch: "line",     colour: "#d95c59" },
      { group: "railPlanned", label: "Never built",   swatch: "dotted",   colour: "#8b4a47" },
      { group: "shipping",    label: "Sea routes",    swatch: "line thin", colour: "#6a6a6a" },
      { group: "ports",       label: "Ports",         swatch: "star",     colour: "#f2f2f2" },
      { group: "minerals",    label: "Deposits",      swatch: "dot",      colour: "#5e8fbf" },
    ],

    /* Scroll steps. Levels: 1 full, values between 0 and 1 dimmed, 0 off.
       Minerals are split so one group can be brought forward.
       bounds: [[west, south], [east, north]]. The archive is never switched
       on by the scroll: the reader chooses it. */
    steps: [
      { bounds: [[11, -14], [32, 6]],
        layers: { territories: 1, congo: 1 } },
      { bounds: [[10, -35], [42, 5]],
        layers: { territories: 1, congo: 1, railBuilt: 1, railPlanned: 1 } },
      { bounds: [[-19, -36], [52, 31]],
        layers: { territories: 1, congo: 1, railBuilt: 1, railPlanned: 1, ports: 1, shipping: 1 } },
      { bounds: [[10, -26], [40, 5]],
        layers: { territories: 1, congo: 1, railBuilt: 1, railPlanned: 0.6, ports: 0.8, shipping: 0.35,
                  mineralsCopper: 1, mineralsGold: 1, mineralsOther: 1 } },
      { bounds: [[19, -16], [32, -4]],
        layers: { territories: 1, congo: 1, railBuilt: 1, railPlanned: 0.4, ports: 0.6, shipping: 0.2,
                  mineralsCopper: 1, mineralsGold: 0.15, mineralsOther: 0.15 } },
      { bounds: [[12, -16], [34, 6]],
        layers: { territories: 1, congo: 1, railBuilt: 1, railPlanned: 0.8, ports: 0.6, shipping: 0.2,
                  mineralsCopper: 0.25, mineralsGold: 1, mineralsOther: 0.15 } },
    ],
  },

  /* =================================================================
     CHAPTER 5: THE FRACTURE
     Source GDB (read only): assignment 3/ResourceCurse_03_DRCMineralSites.gdb
     Web files made by data/map5_the-fracture/export_fracture_web.py
     ================================================================= */
  fracture: {
    dataDir: "data/map5_the-fracture/data/",

    assets: [
      { key: "hexes",     tier: "public_default", file: "conflict_hexes.geojson",   gis: "Conflict_Hex_Analysis_2021_2026 (events = ACLED_Count)" },
      { key: "mines",     tier: "public_default", file: "ipis_mines.geojson",       gis: "IPIS_Mines_Latest (GDB dataset: IPIS_Mines_Sorted)" },
      { key: "roads",     tier: "public_default", file: "drc_roads.geojson",        gis: "DRC_Roads" },
      { key: "provinces", tier: "public_default", file: "drc_provinces.geojson",    gis: "DRC_Districts (GDB: AFR_Political_ADM1_Boundaries_ExportFeatures, 26 provinces)" },
      { key: "drc",       tier: "public_default", file: "drc_boundary.geojson",     gis: "DRC_Boundary" },
      { key: "lakes",     tier: "public_default", file: "lakes.geojson",            gis: "ARC_Lakes (GDB: AFR_NaturalFeatures_Lakes_ExportFeatures)" },
      { key: "africa",    tier: "public_default", file: "africa_context.geojson",   gis: "AFR_Boundaries (GDB: DRC_Boundary_Project, 56 countries)" },
      { key: "cities",    tier: "public_default", file: "../cities_reference.geojson", gis: "web-side reference layer (DRC_Cities holds only 5 cities)" },
      { key: "buffer50",  tier: "methods_only",   file: "mining_buffer_50km.geojson", gis: "IPIS_Mines_Buffer_50km (geodesic, dissolved)" },
      { key: "stats",     tier: "methods_only",   file: "fracture_stats.json",      gis: "computed from the layers above (regimes from raw IPIS flags)" },
      { key: "control",   tier: "public_default", file: "ipis_mines_control.geojson", gis: "IPIS mines with ControlRegime and the six practice flags (CONTROL mode)" },
      { key: "controlStats", tier: "public_default", file: "control_stats.json",   gis: "counts for CONTROL mode text and the behaviour bars" },
      // Kept in the geodatabase, never exported or loaded:
      { tier: "working_ignore", gis: "DRC_Mineral_Exploration, AFR_Mineral_Deposits_ExportFeatures, AFR_Mineral_Facilities_ExportFeatures" },
      { tier: "working_ignore", gis: "DRC_Mineral_20km, DRC_Mineral_50km, DRC_Mineral_20km_Merge (Mineral_Core_*)" },
      { tier: "working_ignore", gis: "Mineral_Infras_PairwiseDisso, Mineral_Infrastructure_Zone_Clipped, Other_Road_Zon_PairwiseErase, Other_Road_Zone_Clipped" },
      { tier: "working_ignore", gis: "Roads_Within_50km_Minerals, Roads_Within_5_PairwiseBuffe, Roads_Outside_Mineral_Catchment, Roads_Outside__Pairwise*" },
      { tier: "working_ignore", gis: "ACLEDDRC20212026 (+ _XYTableToPoint, _XYTableToPoint1), ACLED_Near_* tables" },
      { tier: "working_ignore", gis: "Conflict_Hex_2021_2026, _Counts, _DRC, _Minerals, Conflict_Hex_Mineral_Pivot, Conflict_Hex_Regime_Counts, MineralGrp_Summary, Stats_* tables, GenerateTessellation" },
      { tier: "working_ignore", gis: "IPIS_Mine_Sites (all 7,419 visits, before de-duplication)" },
    ],

    initialBounds: [[12.2, -13.5], [31.3, 5.4]],

    /* Conflict classes on events (= ACLED_Count). Class 0 is not drawn. */
    conflictClasses: [
      { cls: 1, label: "1–4",     fill: "#201416" },
      { cls: 2, label: "5–28",    fill: "#5a2529" },
      { cls: 3, label: "29–181",  fill: "#963c40", note: "high-conflict class" },
      { cls: 4, label: "182+",    fill: "#d95c59", note: "highest class" },
    ],
    conflictOpacity: 0.75,            // 25% transparency, as in ArcGIS

    /* Mine categories, from the raw IPIS flags (see AUDIT.md §6) */
    mineCategories: [
      { cat: "Gold",            colour: "#c8a45d", label: "Gold" },
      { cat: "Gold + 3T",       colour: "#d5bc7a", label: "Gold + 3T" },
      { cat: "Copper / cobalt", colour: "#5e8fbf", label: "Copper / cobalt" },
      { cat: "3T",              colour: "#8d8d8d", label: "3T (tin, tantalum, tungsten)" },
      { cat: "Other",           colour: "#4f4f4f", label: "Other minerals" },
    ],
    mineOpacity: 0.7,                 // 30% transparency

    /* Reader-facing switches in the bottom bar. Gold + 3T sites show
       whenever either Gold or 3T is on. */
    toggles: [
      { group: "conflict", label: "Conflict",        swatch: "fill", colour: "#963c40" },
      { group: "gold",     label: "Gold",            swatch: "dot",  colour: "#c8a45d" },
      { group: "t3",       label: "3T",              swatch: "dot",  colour: "#8d8d8d" },
      { group: "cuco",     label: "Copper / cobalt", swatch: "dot",  colour: "#5e8fbf" },
      { group: "roads",    label: "Roads",           swatch: "line thin", colour: "#6a6a6a" },
      { group: "other",    label: "Other",           swatch: "dot",  colour: "#4f4f4f" },
    ],

    /* Scroll steps. Levels: 1 full, between 0 and 1 dimmed, 0 off.
       conflictLow = classes 1–3, conflictHigh = class 4 (182+).
       The 50 km buffer never appears here: it is methods only. */
    steps: [
      { bounds: [[12.2, -13.5], [31.3, 5.4]],
        layers: { provinces: 1, roads: 1, gold: 1, t3: 1, cuco: 1, cities: 1 } },
      { bounds: [[12.2, -13.5], [31.3, 5.4]],
        layers: { provinces: 1, roads: 1, conflictLow: 1, conflictHigh: 1, gold: 0.4, t3: 0.4, cuco: 0.4, cities: 1 } },
      { bounds: [[12.2, -13.5], [31.3, 5.4]],
        layers: { provinces: 1, roads: 1, conflictLow: 1, conflictHigh: 1, gold: 1, t3: 1, cuco: 1, cities: 1 } },
      { bounds: [[12.2, -13.5], [31.3, 5.4]],
        layers: { provinces: 1, roads: 1, conflictLow: 1, conflictHigh: 1, gold: 0.55, t3: 0.55, cuco: 0.55, cities: 1 } },
      { bounds: [[25.2, -5.6], [31.6, 3.6]],
        layers: { provinces: 1, roads: 1, conflictLow: 0.3, conflictHigh: 1, gold: 1, t3: 0.3, cuco: 0.3, cities: 1 } },
      // CONTROL: the same mine points, coloured by recorded control
      { mode: "control", bounds: [[12.2, -13.5], [31.3, 5.4]],
        layers: { provinces: 1, roads: 1, conflictLow: 1, conflictHigh: 1, gold: 1, t3: 1, cuco: 1, other: 1, cities: 1 } },
      { mode: "control", bounds: [[12.2, -13.5], [31.3, 5.4]],
        layers: { provinces: 1, roads: 1, conflictLow: 1, conflictHigh: 1, gold: 1, t3: 1, cuco: 1, other: 1, cities: 1 } },
      { bounds: [[12.2, -13.5], [31.3, 5.4]],
        layers: { provinces: 1, roads: 1, conflictLow: 1, conflictHigh: 1, gold: 1, t3: 1, cuco: 1, cities: 1 } },
    ],

    /* ---------- CONTROL mode ----------
       Same mine sites, coloured by the field "control" (mining police and
       ANR counted as state bodies). "control_ipis" is an alternative coding,
       not used. Every number in the text comes from control_stats.json. */
    controlCategories: [            // drawn bottom → top
      { key: "No recorded armed actor",  colour: "#343434" },
      { key: "State presence only",      colour: "#8a8a8a" },
      { key: "State-force interference", colour: "#7a3336" },
      { key: "Non-state armed group",    colour: "#a94442" },
      { key: "Mixed coercive control",   colour: "#d95c59" },
    ],
    controlOpacity: 0.9,
    controlConflictOpacity: 0.45,   // conflict hexes at ~55% transparency in CONTROL mode
    practices: [                    // flag field → reader-facing label
      { field: "TaxMinerals",  label: "Mineral taxation" },
      { field: "Pillage",      label: "Pillage" },
      { field: "BuyMinerals",  label: "Buying minerals" },
      { field: "PitOwnership", label: "Pit ownership" },
      { field: "ForcedLabor",  label: "Forced labour" },
      { field: "Roadblock",    label: "Roadblock at entry" },
    ],
  },

  /* ---------------- 02 THE SCARS ----------------
     An atlas of Google Earth historical imagery. Every site, date, credit
     and file path comes from the manifest; nothing is retyped here.
     Images are never recoloured, cropped or covered: the Google Earth
     credit sits in the bottom-left corner of every image. */
  scars: {
    manifest: "data/map2_the-scars/scars_sites.json",

    assets: [
      { key: "manifest", tier: "public_default", file: "data/map2_the-scars/scars_sites.json", gis: "site manifest written with the image audit (SCARS_IMAGE_AUDIT.md)" },
      { key: "thumbs",   tier: "public_default", file: "assets/scars/sites/<id>/thumb/<date>.jpg", gis: "640 px atlas thumbnails" },
      { key: "web",      tier: "public_default", file: "assets/scars/sites/<id>/web/<date>.jpg",   gis: "2560 px viewer images, loaded only when a site is opened" },
      { key: "drc",      tier: "public_default", file: "data/map5_the-fracture/data/drc_boundary.geojson", gis: "reused from The Fracture (DRC_Boundary)" },
      { key: "lakes",    tier: "public_default", file: "data/map5_the-fracture/data/lakes.geojson",        gis: "reused from The Fracture (ARC_Lakes)" },
      { key: "hex",      tier: "methods_only",   gis: "hex_regime and hex_acled_events_2021_2026 in the manifest: methods inventory only, never in the chapter" },
      { tier: "working_ignore", gis: "datasets/map 2 - the scar/imagery/ (4K originals; not copied into the website)" },
    ],

    // Mineral accents, the same as The Fracture. Used for dots and small marks only.
    minerals: {
      gold: { label: "Gold",            colour: "#c8a45d" },
      cuco: { label: "Copper / cobalt", colour: "#5e8fbf" },
      t3:   { label: "3T",              colour: "#8d8d8d" },
    },
    filters: [
      { key: "all",  label: "All" },
      { key: "gold", label: "Gold" },
      { key: "cuco", label: "Copper / cobalt" },
      { key: "t3",   label: "3T" },
    ],
    fadeOpacity: 0.14,     // sites outside the active filter fade; they are never hidden
    crossfadeMs: 300,      // between two real images; nothing is interpolated
  },
};
