# Interlude (after The Scars): Extraction, Exports and Income

One chart with three lines, indexed to **2015 = 100**, covering 2015–2024. The lines appear in sequence: combined mineral output, then official mineral exports, then real GDP per person. The final state shows all three.

## Result

| 2015 → 2024 | Index 2024 | Change |
|---|---|---|
| Combined mineral output, fixed 2015 prices (copper + cobalt + tin) | 297.0 | **+197%** |
| Official mineral exports (same three minerals, constant 2015 US$) | 316.3 | **+216%** |
| Real GDP per person (constant 2015 US$) | 111.8 | **+12%** |

**What it shows.** Extraction and official mineral exports expanded much faster than real GDP per person over the same years.

**What it does not show.** The chart does not identify any mechanism for the difference. It is not evidence of smuggling, illicit outflows or capital flight. Possible explanations are taken up later, in The Leak.

## Series

- **Combined mineral output, fixed 2015 prices.** USGS mine production (metal content) of copper, cobalt and tin, each multiplied by its 2015 average price and summed. Holding prices at 2015 levels removes commodity-price swings, so the line tracks quantities only. Copper is weighted most heavily because it has the largest value.
- **Official mineral exports.** UN Comtrade, DRC as reporter, partner World, exports FOB, summed over HS 2603, 7401, 7402, 7403 (copper), 2605, 2822, 8105 (cobalt) and 2609, 8001 (tin), and divided by the US GDP implicit price deflator (BEA, rebased to 2015 = 1). This is a value series, so it still moves with prices; the 2018 peak reflects that year's cobalt price.
- **Real GDP per person.** World Bank, World Development Indicators, indicator NY.GDP.PCAP.KD, *GDP per capita (constant 2015 US$)*. Checked against the World Bank API (database updated 11 Nov 2026): the 2015 constant-dollar value equals the 2015 current-dollar value (US$495.8), which confirms the 2015 base. FRED mirrors the same numbers as series NYGDPPCAPKDCOD but labels them "2010 U.S. Dollars"; that label is out of date, so the World Bank is cited as the source.

## Supporting series (not shown on the chart)

- **Production value at each year's prices**, deflated to 2015 US$: index 335.7 in 2024 (+236%). It is kept in `interlude_full.csv` and `interlude_index.json` because it is price-sensitive and therefore answers a different question (market value rather than physical extraction).
- Copper, cobalt and tin were 90–96% of the DRC's declared exports every year from 2015 to 2024.

## Why these choices

- **Base year 2015.** The DRC has reported its own exports to UN Comtrade only since 2015, and the World Bank constant-dollar GDP series uses 2015 as its base.
- **Basket = copper + cobalt + tin.** This is the same DRC basket used in Unequal Earths. Gold is excluded because USGS changed its DRC gold measure between editions, and because most DRC gold leaves informally (The Leak's subject).
- **Volume against value.** The output line is a quantity index and the exports line is a real value index. The exports line has not been converted to fixed prices, so the two lines are close but not identical kinds of measure; the text compares their growth only in broad terms ("a similar rate").

## Context note

In the same World Bank series, real GDP per person in 2024 (US$554, constant 2015 US$) was about 43% of its 1960 level (US$1,303). This is context only and is not part of the chart.

## Sources

| Series | Source |
|---|---|
| Mine production | USGS Minerals Yearbook, *The Mineral Industry of Congo (Kinshasa)*: 2019 edition (2015–2017), 2022 edition (2018–2019, revised), 2024 edition (2020–2024). Most recent revision per year. Copper = concentrate Cu content + solvent-extraction Cu. |
| 2015 prices | World Bank Pink Sheet annual average, 2015 (copper, tin); LME cobalt cash average 2015, US$12.90/lb, USGS Mineral Commodity Summaries 2020 (2,204.62 lb/t). |
| Exports | UN Comtrade public API, reporter 180, partner 0, flow X, FOB US$. DRC tin exports are not reported for 2015–2016. |
| Deflator (exports only) | US GDP implicit price deflator, BEA, FRED A191RD3A086NBEA (2017 = 100), rebased to 2015. |
| Real GDP per person | World Bank WDI, NY.GDP.PCAP.KD, GDP per capita (constant 2015 US$). |

All component values (quantities, prices, values by mineral, export codes, nominal and real) are in `interlude_full.csv`.

## Limitations

- USGS cobalt figures for the DRC are estimates; tin in 2020–2024 is also estimated.
- Comtrade values are what the DRC declares.
- GDP per person is an average and says nothing about distribution; population grows about 3% a year.
- 2025 is left out because USGS 2025 production is not yet final.
