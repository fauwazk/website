# Export web-ready derivatives for THE FRACTURE.
# Reads the ArcGIS geodatabase only. Writes new GeoJSON/JSON files into the website folder.
# Nothing in the geodatabase is modified (temporary joins go to the in-memory workspace).
import arcpy, json, os, statistics as st, datetime
from collections import Counter, defaultdict

GDB = r"G:\My Drive\Columbia University GSAPP\03 Fall 2026\03 GIS for Design Practices\Assignments\assignment 3\ResourceCurse_03_DRCMineralSites\ResourceCurse_03_DRCMineralSites.gdb"
OUT = r"G:\My Drive\Columbia University GSAPP\03 Fall 2026\03 GIS for Design Practices\Assignments\The Geographies of Extraction\website\data\map5_the-fracture\data"
os.makedirs(OUT, exist_ok=True)
arcpy.env.workspace = GDB
arcpy.env.overwriteOutput = True
WGS = arcpy.SpatialReference(4326)
ALB = arcpy.Describe("Conflict_Hex_Analysis_2021_2026").spatialReference
CLIP = arcpy.Extent(3.0, -21.0, 43.0, 11.0)       # context window around the DRC (lon/lat)
log = []

def rnd(c, d):
    if isinstance(c, (list, tuple)):
        if c and isinstance(c[0], (int, float)): return [round(c[0], d), round(c[1], d)]
        return [rnd(x, d) for x in c]
    return c

def geo(g, gen_m=0, dec=4, clip=False):
    """Project to Albers for generalising, then to WGS84; return a GeoJSON geometry dict or None."""
    if g is None: return None
    if gen_m:
        a = g.projectAs(ALB) if g.spatialReference.name != ALB.name else g
        a = a.generalize(gen_m)
        g = a
    w = g.projectAs(WGS) if g.spatialReference.factoryCode != 4326 else g
    if clip:
        w = w.clip(CLIP)
        if w is None or w.area == 0 and w.type == "polygon": return None
    gi = w.__geo_interface__
    if not gi or not gi.get("coordinates"): return None
    gi["coordinates"] = rnd(gi["coordinates"], dec)
    return gi

def write(name, feats, note):
    fc = {"type": "FeatureCollection", "name": name, "note": note, "features": feats}
    p = os.path.join(OUT, name + ".geojson")
    with open(p, "w", encoding="utf-8") as f: json.dump(fc, f, ensure_ascii=False, separators=(",", ":"))
    log.append("%-28s %5d features  %7.0f KB" % (name, len(feats), os.path.getsize(p) / 1024))

flag = lambda v: (v or 0) == 1

# ---------------------------------------------------------------- mines
def mine_cat(g, t, c):
    if c: return "Copper / cobalt"          # all 163 copper/cobalt sites, incl. the 4 that also report gold
    if g and t: return "Gold + 3T"
    if g: return "Gold"
    if t: return "3T"
    return "Other"

MF = ["SHAPE@", "pcode", "name", "province", "territoire", "is_gold_mine", "is_3t_mine", "is_2c_mine", "MineralGrp", "visit_date"]
mines = []
for r in arcpy.da.SearchCursor("IPIS_Mines_Sorted", MF):
    d = dict(zip(MF, r))
    g, t, c = flag(d["is_gold_mine"]), flag(d["is_3t_mine"]), flag(d["is_2c_mine"])
    d["cat"] = mine_cat(g, t, c); d["g"], d["t"], d["c"] = g, t, c
    mines.append(d)
write("ipis_mines", [{"type": "Feature", "properties": {
        "name": m["name"], "province": m["province"], "territoire": m["territoire"], "cat": m["cat"],
        "gold": int(m["g"]), "t3": int(m["t"]), "cuco": int(m["c"]),
        "last_visit": m["visit_date"].strftime("%Y-%m-%d") if m["visit_date"] else None},
    "geometry": geo(m["SHAPE@"], dec=5)} for m in mines],
    "IPIS artisanal mine sites, one record per pcode (most recent visit). Category 'cat' derived from the raw IPIS flags is_gold_mine / is_3t_mine / is_2c_mine. Source: IPIS_Mines_Sorted.")

# ---------------------------------------------------------------- hexes (+ true regimes via in-memory spatial join)
sj = arcpy.analysis.SpatialJoin("IPIS_Mines_Sorted", "Conflict_Hex_Analysis_2021_2026", r"memory\mj", "JOIN_ONE_TO_ONE", "KEEP_ALL", match_option="INTERSECT")
cnt = defaultdict(lambda: {"n": 0, "g": 0, "t": 0, "c": 0})
for gid, g, t, c in arcpy.da.SearchCursor(sj, ["GRID_ID", "is_gold_mine", "is_3t_mine", "is_2c_mine"]):
    if gid is None: continue
    a = cnt[gid]; a["n"] += 1; a["g"] += flag(g); a["t"] += flag(t); a["c"] += flag(c)
arcpy.management.Delete(r"memory\mj")

REG = [("gold_3t", "Gold + 3T"), ("gold", "Gold only"), ("t3", "3T only"), ("cuco", "Copper/cobalt only"),
       ("gold_cuco", "Gold + copper/cobalt"), ("gold_3t_cuco", "Gold + 3T + copper/cobalt"),
       ("t3_cuco", "3T + copper/cobalt"), ("other", "Other minerals"), ("none", "No mapped mine")]
def regime(a):
    if not a or a["n"] == 0: return "none"
    G, T, C = a["g"] > 0, a["t"] > 0, a["c"] > 0
    return ("gold_3t_cuco" if G and T and C else "gold_cuco" if G and C else "gold_3t" if G and T else
            "gold" if G else "t3_cuco" if T and C else "cuco" if C else "t3" if T else "other")

buf = [g for (g,) in arcpy.da.SearchCursor("IPIS_Mines_Buffer_50km", ["SHAPE@"])][0]
bufA = buf.projectAs(ALB)
def klass(n): return 0 if n == 0 else 1 if n <= 4 else 2 if n <= 28 else 3 if n <= 181 else 4
HF = ["SHAPE@", "GRID_ID", "ACLED_Count", "Conflict_Log", "MineralRegime"]
hexes = []
for r in arcpy.da.SearchCursor("Conflict_Hex_Analysis_2021_2026", HF):
    d = dict(zip(HF, r)); a = cnt.get(d["GRID_ID"])
    d["regime"] = regime(a); d["zone"] = not d["SHAPE@"].disjoint(bufA)
    d["n_mines"] = a["n"] if a else 0
    hexes.append(d)
write("conflict_hexes", [{"type": "Feature", "properties": {
        "id": h["GRID_ID"], "events": h["ACLED_Count"], "cls": klass(h["ACLED_Count"]), "regime": h["regime"],
        "mines": h["n_mines"], "zone50": int(h["zone"])},
    "geometry": geo(h["SHAPE@"], dec=4)} for h in hexes],
    "2,500 km2 hexagons. events = ACLED_Count (ACLED 2021-2026). cls = conflict class 0..4 (0 | 1-4 | 5-28 | 29-181 | 182+). regime recomputed from raw IPIS flags (see fracture_stats.json). zone50 = intersects the 50 km mining buffer. Source: Conflict_Hex_Analysis_2021_2026.")

# ---------------------------------------------------------------- context layers
def simple(fc, name, fields, gen_m, note, clip=False, where=None, dec=4):
    feats = []
    for r in arcpy.da.SearchCursor(fc, ["SHAPE@"] + fields, where_clause=where):
        g = geo(r[0], gen_m, dec, clip)
        if g: feats.append({"type": "Feature", "properties": dict(zip([f.lower() for f in fields], r[1:])), "geometry": g})
    write(name, feats, note)

simple("DRC_Boundary", "drc_boundary", [], 150, "DRC land polygon. Source: DRC_Boundary.")
simple("DRC_Boundary_Project", "africa_context", ["Country"], 400, "Surrounding countries, clipped to a window around the DRC. Source: DRC_Boundary_Project (56 African countries).", clip=True, where="Country <> 'Congo (Kinshasa)'")
simple("AFR_Political_ADM1_Boundaries_ExportFeatures", "drc_provinces", ["ADM1"], 150, "DRC first-level units (26 provinces). Source: AFR_Political_ADM1_Boundaries_ExportFeatures (shown in ArcGIS as DRC_Districts).")
simple("AFR_NaturalFeatures_Lakes_ExportFeatures", "lakes", ["FeatureNam"], 150, "Lakes, clipped to a window around the DRC. Source: AFR_NaturalFeatures_Lakes_ExportFeatures.", clip=True)
simple("DRC_Roads", "drc_roads", [], 250, "Trunk, primary and secondary roads (link segments omitted). Source: DRC_Roads (OSM).", where="FeatureTyp NOT LIKE '%Link%'")
simple("IPIS_Mines_Buffer_50km", "mining_buffer_50km", [], 500, "50 km geodesic dissolved buffer around the cleaned IPIS mines. METHODS ONLY. Source: IPIS_Mines_Buffer_50km.")

# ---------------------------------------------------------------- statistics
def summ(v):
    n = len(v)
    if n == 0: return {"n": 0}
    return {"n": n, "mean": round(sum(v) / n, 2), "median": st.median(v), "min": min(v), "max": max(v),
            "high29": sum(x >= 29 for x in v), "high29_pct": round(100 * sum(x >= 29 for x in v) / n, 1),
            "ext182": sum(x >= 182 for x in v), "ext182_pct": round(100 * sum(x >= 182 for x in v) / n, 1)}

raw = Counter(r[0] for r in arcpy.da.SearchCursor("IPIS_Mine_Sites", ["pcode"]))
ext = [h for h in hexes if h["ACLED_Count"] >= 182]
cg = lambda h, k: (cnt.get(h["GRID_ID"]) or {}).get(k, 0) > 0
stats = {
  "generated": datetime.date.today().isoformat(),
  "source_gdb": "ResourceCurse_03_DRCMineralSites.gdb (read only)",
  "mines": {
    "visits": sum(raw.values()), "retained": len(raw), "removed": sum(raw.values()) - len(raw),
    "duplicate_groups": sum(1 for v in raw.values() if v > 1), "layer_rows": len(mines),
    "gold": sum(m["g"] for m in mines), "t3": sum(m["t"] for m in mines), "cuco": sum(m["c"] for m in mines),
    "gold_and_t3": sum(m["g"] and m["t"] for m in mines), "gold_and_cuco": sum(m["g"] and m["c"] for m in mines),
    "t3_and_cuco": sum(m["t"] and m["c"] for m in mines), "none_of_three": sum(not (m["g"] or m["t"] or m["c"]) for m in mines),
    "web_categories": dict(Counter(m["cat"] for m in mines)),
    "gis_MineralGrp_vs_flags": {"%s | %s" % k: v for k, v in Counter((m["MineralGrp"], "+".join(n for n, f in (("gold", m["g"]), ("3T", m["t"]), ("cuco", m["c"])) if f) or "none") for m in mines).items()},
  },
  "hexes": {
    "n": len(hexes), "area_km2": round(hexes[0]["SHAPE@"].area / 1e6), "events_total": sum(h["ACLED_Count"] for h in hexes),
    "acled_count_matches_conflict_log": all(round(10 ** h["Conflict_Log"] - 1) == h["ACLED_Count"] for h in hexes),
    "classes": {str(k): sum(klass(h["ACLED_Count"]) == k for h in hexes) for k in range(5)},
    "all": summ([h["ACLED_Count"] for h in hexes]),
  },
  "regimes": [dict(key=k, label=l, **summ([h["ACLED_Count"] for h in hexes if h["regime"] == k])) for k, l in REG],
  "regimes_as_labelled_in_gis": [dict(label=l, **summ([h["ACLED_Count"] for h in hexes if h["MineralRegime"] == l]))
                                 for l in sorted(set(h["MineralRegime"] for h in hexes))],
  "label_to_true": {"%s -> %s" % k: v for k, v in Counter((h["MineralRegime"], dict(REG)[h["regime"]]) for h in hexes).items()},
  "zone50": {"inside": summ([h["ACLED_Count"] for h in hexes if h["zone"]]), "outside": summ([h["ACLED_Count"] for h in hexes if not h["zone"]])},
  "extreme": {"n": len(ext), "in_zone": sum(h["zone"] for h in ext),
              "gold": sum(cg(h, "g") for h in ext), "t3": sum(cg(h, "t") for h in ext), "cuco": sum(cg(h, "c") for h in ext),
              "no_mine_in_hex": sum(h["regime"] == "none" for h in ext),
              "regimes": dict(Counter(dict(REG)[h["regime"]] for h in ext))},
}
with open(os.path.join(OUT, "fracture_stats.json"), "w", encoding="utf-8") as f: json.dump(stats, f, ensure_ascii=False, indent=1)
log.append("fracture_stats.json written")
print("\n".join(log))
print(json.dumps({k: stats[k] for k in ("mines", "extreme")}, indent=1, ensure_ascii=False))
for r in stats["regimes"]: print(r)
print(stats["zone50"])
