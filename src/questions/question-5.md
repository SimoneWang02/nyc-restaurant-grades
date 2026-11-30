---
title: 5. Violations
---

# Which violations are cited most often, and what share are critical?

The proposal asked which violations "drive scores up". The data gives the total score of an inspection, yet not the points from each violation. So we count how often each code shows up and how many are critical.

```js
const info = FileAttachment("/data/q5-summary.json").json();
const codes = FileAttachment("/data/q5-code-summary.csv").csv({typed: true});
const flags = FileAttachment("/data/q5-critical-summary.csv").csv({typed: true});
```

## Data

We use **${d3.format(",")(info.inspections)} routine initial inspections** (Cycle Inspection / Initial Inspection) from ${info.start} to ${info.end}. They have ${d3.format(",")(info.violation_rows)} violation rows; after dropping ${info.duplicates_dropped} exact duplicates there are **${d3.format(",")(info.citations)} citations** across ${info.codes} codes.

We use the critical flag on each row. 09A has both flags.

## Critical share

```js
display(Inputs.table(flags, {
  layout: "auto",
  select: false,
  columns: ["flag", "citations", "pct_citations"],
  header: {flag: "Flag", citations: "Citations", pct_citations: "% of citations"}, format: {pct_citations: d=> d.toFixed(1)}
}));
```

## Most cited codes

```js
const show = view(Inputs.select(["Top 15", "All codes"], {label: "Show"}));
```

```js
display(Inputs.table(show === "Top 15" ? codes.slice(0, 15) : codes, {
  layout: "auto",
  select: false,
  columns: ["code", "label", "citations", "critical", "not_critical", "pct_inspections"],
  header: {code: "Code", label: "Violation", citations: "Citations", critical: "Critical", not_critical: "Not Critical", pct_inspections: "% of inspections"},
  width: {code: 50, label: 260}, format: {pct_inspections: d=> d.toFixed(1)}
}));
```

One inspection can have many codes, so this column adds up to more than 100%.

## Planned chart

Base chart is firstly drawn by python(matplotlib), then add some elements by hand.

![Q5 sketch](../images/q5-sketch.jpg)

Bars for the top 15 codes, sorted by count, and the x-axis starts at 0. Each bar is split into Critical and Not Critical. When you hover a bar, it shows the full description and the % of inspections. A toggle switches to all codes.

## D3 Chart

The bars count how often each code is cited. The scatter after them shows how the score looks when a code is there.

### 1. How often each code is cited

```js
const barsShown = view(Inputs.radio(["Top 15", "All codes"], {label: "Show", value: "Top 15"}));
```

```js
display(violationBars(barsShown === "Top 15" ? codes.slice(0, 15) : codes));
```

<p class="q5-caption">Bar length is number of citations. ${d3.format(",")(info.citations)} citations in ${info.codes} codes, from ${d3.format(",")(info.inspections)} routine initial inspections between ${info.start} and ${info.end}. The city's file keeps about three years of inspections, so 2023 is only partly covered. Hover a bar to see the full description.</p>

```js
import {violationBars, codeScatter} from "../components/q5.js";
```

### 2. Codes and missed A's

```js
const bigCodes = codes.filter(d => d.citations >= 100);
display(codeScatter(bigCodes, info.pct_missed_a));
```

<p class="q5-caption">One dot is one violation code, the ${bigCodes.length} codes with at least 100 citations. The x axis is how often the code is cited, on a log scale. The y axis is how many of the inspections with that code missed an A. The dashed line is all routine initial inspections from ${info.start} to ${info.end}. An inspection usually has several codes, so the chart can't tell how many points one code adds.</p>


## Simple analysis from the vision

```js
const topCode = codes[0];
// const code = c => codes.find(d => d.code === c);
const criticalShare = flags.find(d => d.flag === "Critical").pct_citations;
// const medianCritical = d3.median(bigCodes.filter(d => d.critical >= d.not_critical), d => d.pct_missed_a);
// const medianNotCritical = d3.median(bigCodes.filter(d => d.critical < d.not_critical), d => d.pct_missed_a);
```

- **${topCode.code} ${topCode.label}** is by far the most cited code, and it shows up in more than half of all inspections. It is Not Critical and sits right on the dashed line, so clean places and dirty places both get it.
- High up in the scatter are cockroaches 04M, hand washing facilities 05D and mice 04L. More than three quarters of the inspections with these codes missed an A. Once one of these is wrote down, a re-inspection is the normal next step.
- ${Math.round(criticalShare)}% of all citations are Critical, and the red Critical dots sit higher than the Not Critical ones. 10F is the only dot under the line, since the line counts clean inspections too.
- 08A pest entry or harborage, the second most cited code, is high as well. It is not Critical, but mice often come with it. Q6 is about the pests.

<link rel="stylesheet" href="../components/q5.css">
