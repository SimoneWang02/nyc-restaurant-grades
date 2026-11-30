---
title: 6. Pests
---

# Where do mice, cockroaches and flies show up most?

We compare how many inspections had mice, cockroaches or flies, by neighborhood (2010 NTA) and by cuisine. We use the same inspections as Q5, routine initial inspections from 2023 to October 2026.

```js
const info = FileAttachment("/data/q6-summary.json").json();
const pests = FileAttachment("/data/q6-pest-summary.csv").csv({typed: true});
const byNta = FileAttachment("/data/q6-by-nta.csv").csv({typed: true});
const byCuisine = FileAttachment("/data/q6-by-cuisine.csv").csv({typed: true});
```

## Which codes

| Code | Violation |
| --- | --- |
| 04L | Mice or evidence of mice |
| 04M | Cockroaches |
| 04N | Flies or other nuisance pests |

If one inspection has more than one of these, it counts once in "any".

## Citywide

Out of **${d3.format(",")(info.inspections)} inspections**, **${d3.format(",")(info.any_pest)} (${info.any_pest_pct}%)** had at least one of the three. ${info.missing_nta} inspections have no NTA. They are in the citywide number, but not in the neighborhood table.

```js
display(Inputs.table(pests, {
  layout: "auto",
  select: false,
  columns: ["label", "inspections", "pct_inspections"],
  header: {label: "Pest", inspections: "Inspections", pct_inspections: "% of inspections"}, format: {pct_inspections: d=> d.toFixed(1)}
}));
```

## Compare groups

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

## Planned chart

Base chart is firstly drawn by python(matplotlib), then add some elements by hand.

![Q6 sketch](../images/q6-sketch.jpg)

Two dot plots, one for neighborhoods and one for cuisines, on the same 0-100% axis. A dashed line shows the citywide rate. Each dot has its count next to it (with a pest / all inspections). There will be a switch for the three pests and "any", and a borough filter for neighborhoods. When you hover a dot, it shows how many restaurants and inspections.

## D3 Chart

```js
const chartPest = view(Inputs.select(new Map([["Any of the three", "any_pest"], ["Mice", "mice"], ["Cockroaches", "roaches"], ["Flies", "flies"]]), {label: "Pest"}));
const borough = view(Inputs.select(["All", "Manhattan", "Bronx", "Brooklyn", "Queens", "Staten Island"], {label: "Borough (neighborhoods)"}));
```

The two menus change both charts.

### 1. Pest map

```js
const ntaShapes = FileAttachment("/data/nta-2010.json").json();
```

```js
display(pestMap(ntaShapes, chartPest, borough, {byNta, pests}));
```

<p class="q6-caption">Each 2010 NTA neighborhood is colored by the share of its inspections with the selected pest, darker is more. Gray means less than ${info.min_inspections} inspections, or parks and other areas with no restaurants. Picking a borough fades the other ones. Hover a neighborhood for its numbers. Routine initial inspections from ${info.start} to ${info.end}, ${info.missing_nta} of them have no NTA and are not on the map. The city's file keeps about three years of inspections, so 2023 is only partly covered.</p>

```js
import {boroughOf, pestMap, pestDots} from "../components/q6.js";
```

### 2. Busiest neighborhoods and cuisines

```js
display(pestDots(chartPest, borough, {byNta, byCuisine, pests}));
```

<p class="q6-caption">Each panel shows the 10 groups with the most inspections, at least ${info.min_inspections} each, sorted by rate. The label next to a dot is inspections with the pest / all inspections. The borough comes from the first two letters of the NTA code, like in Q2.</p>


## Simple analysis from the vision

```js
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
- Manhattan is the lightest borough on the map. The darkest spots are in eastern Queens and East Flatbush, but these neighborhoods only have a few dozens inspections each.
- Mice and flies are not in the same places. Manhattan has the fewest mice, ${Math.round(boroughRate("Manhattan", "mice"))}% against ${Math.floor(d3.min(others, b => boroughRate(b, "mice")))}% or more at the other boroughs, but the most flies. Cockroaches are highest in Queens and lowest on Staten Island.
- The busiest neighborhoods of the whole city are almost all in Manhattan, and only a few of them are above the city line. In the Bronx and Queens it is the other way, more than half of their busiest neighborhoods are above it.
- For cuisines, Chinese and Latin American are the highest of the big groups, Coffee/Tea and Donuts the lowest. Cuisine and neighborhood overlap though: five neighborhoods like Flushing and Sunset Park have almost 30% of all Chinese restaurants.

<link rel="stylesheet" href="../components/q6.css">
