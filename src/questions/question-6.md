---
title: 6. Pests
---

# Where do mice, cockroaches and flies show up most?

We compare how many inspections had mice, cockroaches or flies, by neighborhood (2010 NTA) and by cuisine. We use the same inspections as Q5, routine initial inspections from 2023 to October 2026.

<div class="tip" label="Answer">

- **About 3 in 10 inspections find at least one of the three pests.** Mice are the most common, cockroaches the least.
- **Manhattan has the fewest pests overall,** but the most flies. The darkest neighborhoods on the mice and flies maps are in eastern Queens and East Flatbush, but they have few inspections.
- **By cuisine, Chinese and Latin American places have the most,** coffee shops and donut shops the fewest.

</div>

```js
const info = FileAttachment("/data/q6-summary.json").json();
const pests = FileAttachment("/data/q6-pest-summary.csv").csv({typed: true});
const byNta = FileAttachment("/data/q6-by-nta.csv").csv({typed: true});
const byCuisine = FileAttachment("/data/q6-by-cuisine.csv").csv({typed: true});
```

## Mice, cockroaches and flies live in different places

```js
import {pestMaps} from "../components/q6-maps.js";
// import {pestMap, pestDots} from "../components/q6.js";
```

```js
// const chartPest = view(Inputs.select(new Map([["Any of the three", "any_pest"], ["Mice", "mice"], ["Cockroaches", "roaches"], ["Flies", "flies"]]), {label: "Pest"}));
const borough = view(Inputs.select(["All", "Manhattan", "Bronx", "Brooklyn", "Queens", "Staten Island"], {label: "Borough"}));
```

<!-- The two menus change both charts. -->

```js
const ntaShapes = FileAttachment("/data/nta-2010.json").json();
```

```js
// the Milestone 3 map, not shown since Milestone 4, pestMaps in components/q6-maps.js took its place
// display(pestMap(ntaShapes, chartPest, borough, {byNta, pests}));
display(pestMaps(ntaShapes, byNta, byCuisine, pests, borough, width));
```

<p class="q6-caption">Each map has its own color scale. Gray means less than ${info.min_inspections} inspections, or parks and other areas with no restaurants. The rows in the dot chart are sorted by any of the three pests. Routine initial inspections from ${info.start} to ${info.end}. ${info.missing_nta} of them have no NTA, so they are not on the maps. The city's file keeps about three years of inspections, so 2023 is only partly covered.</p>

<!-- <p class="q6-caption">Each 2010 NTA neighborhood is colored by the share of its inspections with the selected pest, darker is more. Gray means less than ${info.min_inspections} inspections, or parks and other areas with no restaurants. Picking a borough fades the other ones. Hover a neighborhood for its numbers. Routine initial inspections from ${info.start} to ${info.end}, ${info.missing_nta} of them have no NTA and are not on the map. The city's file keeps about three years of inspections, so 2023 is only partly covered.</p> -->

<!-- ## Busiest neighborhoods and cuisines -->

```js
// the Milestone 3 dot chart, not shown since Milestone 4, the dots are now part of pestMaps
// display(pestDots(chartPest, borough, {byNta, byCuisine, pests}));
```

<!-- <p class="q6-caption">Each panel shows the 10 groups with the most inspections, at least ${info.min_inspections} each, sorted by rate. The label next to a dot is inspections with the pest / all inspections. The borough comes from the first two letters of the NTA code, like in Q2.</p> -->

## What the charts show

There is one map per pest: purple for mice, orange for cockroaches and green for flies. Darker means more of the inspections had that pest. The dark parts of the three maps are in different places.

The dot chart shows the 10 neighborhoods with the most inspections, in the city or in the borough from the menu, and the 10 biggest cuisines in the whole city. Each row has one dot per pest, and the dashed lines are the citywide rates.

Hover a neighborhood on a map or a row in the dot chart, and it is marked in both charts.

<!-- The map colors each neighborhood by the share of its inspections with the pest from the menu. Darker means more. Gray neighborhoods have too few inspections to compare, or no restaurants at all. The ticks on the color bar are the lowest neighborhood, the citywide rate and the highest neighborhood. Picking a borough fades the rest of the city. -->

<!-- The dot chart has two panels. The left one is the 10 neighborhoods with the most inspections, in the whole city or in the borough from the menu. The right one is the 10 biggest cuisines, always for the whole city. Each dot is the share of inspections with the pest, and the dashed line is the citywide rate. -->

## Answer

```js
const boroughOf = {MN: "Manhattan", BX: "Bronx", BK: "Brooklyn", QN: "Queens", SI: "Staten Island"};
const others = ["Bronx", "Brooklyn", "Queens", "Staten Island"];
// const rate = p => pests.find(d => d.pest === p).pct_inspections;
// const cuisine = name => byCuisine.find(d => d.cuisine === name).any_pest_pct;



// pest rate of a whole borough, from its neighborhoods
function boroughRate(name, pest) {
  const rows = byNta.filter(d => d.nta && boroughOf[d.nta.slice(0, 2)] === name);
  return 100 * d3.sum(rows, d => d[pest]) / d3.sum(rows, d => d.inspections);
}



// how many of the 10 busiest neighborhoods are above the citywide rate
// function busiestAbove(name) {
//   const rows = byNta.filter(d => d.compare && (name === "All" || boroughOf[d.nta.slice(0, 2)] === name)).slice(0, 10);
//   return rows.filter(d => d.any_pest_pct > info.any_pest_pct).length;
// }
```

- ${Math.round(info.any_pest_pct)}% of routine first inspections cite at least one of the three pests. Mice come first, then flies, and cockroaches are far behind.
- Manhattan is the lightest borough on the mice map. The darkest spots are in eastern Queens and East Flatbush, but these neighborhoods only have a few dozens inspections each.
- Mice and flies are not in the same places. Manhattan has the fewest mice, ${Math.round(boroughRate("Manhattan", "mice"))}% against ${Math.floor(d3.min(others, b => boroughRate(b, "mice")))}% or more at the other boroughs, but the most flies. Cockroaches are highest in Queens and lowest on Staten Island.
- The busiest neighborhoods of the whole city are almost all in Manhattan. Most of them are above the city line for flies, but only two are above it for cockroaches. In the Bronx and Queens most of the cockroach dots are above the line.
- For cuisines, Chinese and Latin American are the highest of the big groups, Coffee/Tea and Donuts the lowest. Cuisine and neighborhood overlap though: five neighborhoods like Flushing and Sunset Park have almost 30% of all Chinese restaurants.

So pests show up less in Manhattan than in the other boroughs, and more in Chinese and Latin American restaurants. Where a restaurant is and what it serves are mixed together, so these charts can't say which of the two matters more.

<div class="article-note">

---

Turn off **Article Mode** in the sidebar to see the data notes, the tables, the changes since Milestone 3 and the earlier versions of this page.

</div>

<div class="process">

<details>
<summary>Data and tables</summary>

| Code | Violation |
| --- | --- |
| 04L | Mice or evidence of mice |
| 04M | Cockroaches |
| 04N | Flies or other nuisance pests |

If one inspection has more than one of these, it counts once in "any".

Out of **${d3.format(",")(info.inspections)} inspections**, **${d3.format(",")(info.any_pest)} (${info.any_pest_pct}%)** had at least one of the three. ${info.missing_nta} inspections have no NTA. They are in the citywide number, but not in the neighborhood table.

```js
display(Inputs.table(pests, {
  layout: "auto",
  select: false,
  columns: ["label", "inspections", "pct_inspections"],
  header: {label: "Pest", inspections: "Inspections", pct_inspections: "% of inspections"}, format: {pct_inspections: d=> d.toFixed(1)}
}));
```

**Compare groups**

```js
const by = view(Inputs.select(["Neighborhood", "Cuisine"], {label: "Compare by"}));
const pest = view(Inputs.select(new Map([["Any of the three", "any_pest"], ["Mice", "mice"], ["Cockroaches", "roaches"], ["Flies", "flies"]]), {label: "Pest"}));
```

The 20 groups with the most inspections (at least ${info.min_inspections}), sorted by rate.

```js
const rows = (by === "Neighborhood" ? byNta : byCuisine)
  .filter(d => d.compare)
  .slice(0, 20)
  .map(d => ({
    group: by === "Neighborhood" ? `${d.nta_name} (${d.nta})` : d.cuisine,
    inspections: d.inspections,
    restaurants: d.restaurants,
    count: d[pest],
    pct: d[`${pest}_pct`]
  }))
  .sort((a, b) => d3.descending(a.pct, b.pct));
display(Inputs.table(rows, {
  layout: "auto",
  select: false,
  columns: ["group", "inspections", "restaurants", "count", "pct"],
  header: {group: by, inspections: "Inspections", restaurants: "Restaurants", count: "With this pest", pct: "%"},
  width: {group: 300}, format: {pct: d=> d.toFixed(1)}
}));
```

</details>

<details>
<summary>Changes since Milestone 3</summary>

- The map with a pest menu is now three small maps, one per pest, so the three can be compared without a menu.
- The dot chart shows all three pests on each row, in the same colors. Hovering links it with the maps.
- The cuisine panel is now called "Cuisine (citywide)", because the borough menu only changes the neighborhood panel. This was in the Milestone 3 feedback.
- The page now follows the report order: question, short answer, charts, what they show and the full answer.
- The code list and the tables moved into this folded part. The sketch is on the Milestone 2 page.
- The charts fit the page width. On a phone the maps go one under the other and the dot chart scrolls sideways.
- The citywide tick under each map is labeled "city".
- Each chart has a short description for screen readers.
- The data and the scripts did not change.

</details>

The Milestone 2 page is kept at [Milestone 2 · Q6](../milestone-2/question-6), and the Milestone 3 version at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions/question-6.md).

<div class="warning" label="AI Disclosure">
I used ChatGPT (GPT 6.1 sol) to suggest some revisions to the neighborhood and cuisine comparisons. I considered its ideas but did not use them in the final version. It also helped improve the grammar and clarity of the descriptions. I used Gemini in Google Search to find coding documentation and examples.
</div>

</div>

<link rel="stylesheet" href="../components/q6.css">
