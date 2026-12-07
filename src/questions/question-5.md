---
title: 5. Violations
---

# Which violations are cited most often, and what share are critical?

The proposal asked which violations "drive scores up". The data gives the total score of an inspection, but not the points from each violation. So we count how often each code shows up and how many are critical. Then we check which codes come with a missed A.

## Game: Be the inspector

You walk into a kitchen with the 18 most cited codes on your sheet. Click each one you find, and click again to take it back. Each violation adds points, but you only see how many after you pick it. Try the three missions and watch the card.

```js
display(inspectorSheet(codes, points, firstScores, width));
```

<p class="q5-caption">Each violation counts its lowest points here. The inspector also gives each one a condition level, and a worse level adds more, up to 28 for some codes. The points are on the <a href="../violations">Violation Points</a> page. The shares come from the ${d3.format(",")(d3.sum(firstScores, d => d.count))} first inspections on the Q1 page, in the same window as this page. Hover a violation to see its full description.</p>

<div class="tip" label="Answer">

- **One code is cited far more than the rest.** 10F is about surfaces that don't touch food. It is Not Critical and shows up in more than half of all inspections.
- **A bit more than half of all citations are Critical.**
- **Pests and hand washing come with bad scores.** Most inspections with cockroaches, mice or a hand washing problem miss an A.

</div>

```js
const info = FileAttachment("/data/q5-summary.json").json();
const codes = FileAttachment("/data/q5-code-summary.csv").csv({typed: true});
const flags = FileAttachment("/data/q5-critical-summary.csv").csv({typed: true});
const points = FileAttachment("/data/violation-points.csv").csv({typed: true});
const firstScores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
```

## 10F is cited by far the most

```js
// const barsShown = view(Inputs.radio(["Top 15", "All codes"], {label: "Show", value: "Top 15"}));
const barsInput = Inputs.radio(["Top 15", "All codes"], {label: "Show", value: "Top 15"});
barsInput.classList.add("segmented");  // drawn like the Q1 view buttons (custom-style.css)
const barsShown = view(barsInput);
```

```js
// import {sheetBars, iconScatter} from "../components/q5-sheet.js";
import {sheetBars, iconScatter, inspectorSheet} from "../components/q5-sheet.js";
// import {violationBars, codeScatter} from "../components/q5.js";
```

```js
// the Milestone 3 bar chart, not shown since Milestone 4, sheetBars in components/q5-sheet.js took its place
// display(violationBars(barsShown === "Top 15" ? codes.slice(0, 15) : codes));
display(sheetBars(barsShown === "Top 15" ? codes.slice(0, 15) : codes, width));
```

<p class="q5-caption">Bar length is number of citations. ${d3.format(",")(info.citations)} citations in ${info.codes} codes, from ${d3.format(",")(info.inspections)} routine initial inspections between ${info.start} and ${info.end}. The city's file keeps about three years of inspections, so 2023 is only partly covered. Hover a bar to see the full description.</p>

## Pests and hand washing come with missed A's

```js
const bigCodes = codes.filter(d => d.citations >= 100);
// the Milestone 3 scatter plot, not shown since Milestone 4, iconScatter in components/q5-sheet.js took its place
// display(codeScatter(bigCodes, info.pct_missed_a));
display(iconScatter(bigCodes, info.pct_missed_a, width));
```

<p class="q5-caption">The ${bigCodes.length} codes with at least 100 citations. An inspection usually has several codes, so the chart can't tell how many points one code adds.</p>

## What the charts show

Both charts use the same icons. A bug is a pest code, a hand is hand washing or worker hygiene, a thermometer is food temperature and a sparkle is cleaning. The rest are plain dots.

The bar chart has one bar per code, most cited first. The red striped part is Critical, the light brown part is Not Critical. The menu switches from the top 15 to all ${info.codes} codes.

In the scatter plot, further right means the code is cited more often, on a log scale. Higher means more of its inspections missed an A, and the dashed line is all inspections. The theme buttons show one group at a time. The bugs are almost all high up, the sparkles are lower.

In the inspector game, the points stay hidden until you pick a violation. Every Critical violation starts at 5 points or more, and most Not Critical ones start at 2. So four Not Critical ones can still keep the A, but three Critical ones never do. The bar under the card shows where the score falls, and the dashed line is the median first inspection, which scored ${d3.median(firstScores.flatMap(d => Array(d.count).fill(d.score)))}.

<!-- The scatter plot has one dot per code with at least 100 citations. A dot further right is cited more often, and the x axis is on a log scale so the rare codes are not squeezed together. A higher dot means more of the inspections with that code missed an A. A red dot is a code whose citations are mostly Critical. The dashed line is all inspections, so a dot above it comes with bad scores more often than usual. -->

## Answer

```js
const topCode = codes[0];
// const code = c => codes.find(d => d.code === c);
const criticalShare = flags.find(d => d.flag === "Critical").pct_citations;
// const medianCritical = d3.median(bigCodes.filter(d => d.critical >= d.not_critical), d => d.pct_missed_a);
// const medianNotCritical = d3.median(bigCodes.filter(d => d.critical < d.not_critical), d => d.pct_missed_a);
```

- **${topCode.code} ${topCode.label}** is by far the most cited code, and it shows up in more than half of all inspections. It is Not Critical and sits just under the dashed line, so clean places and dirty places both get it.
- High up in the scatter are cockroaches 04M, hand washing facilities 05D and mice 04L. More than three quarters of the inspections with these codes missed an A. Once one of these is wrote down, a re-inspection is the normal next step.
- ${Math.round(criticalShare)}% of all citations are Critical, and the red Critical icons sit higher than the Not Critical ones. 10F is the only icon under the line, since the line counts clean inspections too.
- 08A pest entry or harborage, the second most cited code, is high as well. It is not Critical, but mice often come with it. Q6 is about the pests.

So the most cited code is a Not Critical one, and a bit more than half of all citations are Critical. The codes that come with bad scores are a different group. Critical codes are higher in general, and pests and hand washing are at the top.

<div class="article-note">

---

Turn off **Article Mode** in the sidebar to see the data notes, the tables, the changes since Milestone 3 and the earlier versions of this page.

</div>

<div class="process">

<details>
<summary>Data and tables</summary>

We use **${d3.format(",")(info.inspections)} routine initial inspections** (Cycle Inspection / Initial Inspection) from ${info.start} to ${info.end}. They have ${d3.format(",")(info.violation_rows)} violation rows. After dropping ${info.duplicates_dropped} exact duplicates there are **${d3.format(",")(info.citations)} citations** across ${info.codes} codes.

We use the critical flag on each row. 09A has both flags.

**Critical share**

```js
display(Inputs.table(flags, {
  layout: "auto",
  select: false,
  columns: ["flag", "citations", "pct_citations"],
  header: {flag: "Flag", citations: "Citations", pct_citations: "% of citations"}, format: {pct_citations: d=> d.toFixed(1)}
}));
```

**Most cited codes**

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

</details>

<details>
<summary>Changes since Milestone 3</summary>

- Each code has an icon for its theme: pests, hands, temperature, cleaning or other. The two charts use the same icons.
- The scatter plot has theme buttons. A theme fades the other codes and labels all of its own.
- Short notes point at 10F, cockroaches and hand washing.
- New game at the top: be the inspector. Pick violations, their points show up only then, and the grade card flips from A to B to C. It has three missions and shows how many real first inspections scored that much.
- The page now follows the report order: question, short answer, charts, what they show and the full answer.
- The data notes and the two tables moved into this folded part. The sketch is on the Milestone 2 page.
- Both charts are drawn at the width of the page. On a phone they scroll sideways.
- Each chart has a short description for screen readers.
- The data and the scripts did not change.

</details>

The Milestone 2 page is kept at [Milestone 2 · Q5](../milestone-2/question-5), and the Milestone 3 version at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions/question-5.md).

<div class="warning" label="AI Disclosure">
I asked ChatGPT (GPT 6.1 sol) to brainstorm possible changes to the violation analysis and how it was presented. I reviewed the suggestions but did not adopt them. It also helped improve the grammar and clarity of the descriptions. I used Gemini in Google Search to find coding documentation and examples.
</div>

</div>

<link rel="stylesheet" href="../components/q5.css">
