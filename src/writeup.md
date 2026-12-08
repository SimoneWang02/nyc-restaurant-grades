---
title: Final Write-up
toc: false
sidebar: false
header: false
footer: false
pager: false
---

```js
import {scoreHistogramBrush} from "./components/q1.js";
import {gradeMap} from "./components/q2.js";
import {cuisineBoxPlot} from "./components/q3.js";
import {scoreBars} from "./components/q4.js";
import {violationBars} from "./components/q5.js";
import {pestMap} from "./components/q6.js";
import {recoveryFlow} from "./components/q7.js";
import {daysClosedChart} from "./components/q8.js";
```

```js
// Same files the question pages, the poster and the Key Findings page load, no new processing
const eda = FileAttachment("/data/eda.json").json();
const scores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
const q1 = FileAttachment("/data/q1-summary.json").json();
const boroughs = FileAttachment("/data/q2-boro.csv").csv({typed: true});
const nta = FileAttachment("/data/q2-nta.csv").csv({typed: true});
const q2 = FileAttachment("/data/q2-summary.json").json();
const ntaShapes = FileAttachment("/data/nta-2010.json").json();
const cuisines = FileAttachment("/data/q3-cuisines.csv").csv({typed: true});
const q3 = FileAttachment("/data/q3-summary.json").json();
const chainSummary = FileAttachment("/data/q4-chain-summary.csv").csv({typed: true});
const chainScores = FileAttachment("/data/q4-scores.csv").csv({typed: true});
const scoreSummary = FileAttachment("/data/q4-score-summary.csv").csv({typed: true});
const q5 = FileAttachment("/data/q5-summary.json").json();
const codes = FileAttachment("/data/q5-code-summary.csv").csv({typed: true});
const flags = FileAttachment("/data/q5-critical-summary.csv").csv({typed: true});
const q6 = FileAttachment("/data/q6-summary.json").json();
const pests = FileAttachment("/data/q6-pest-summary.csv").csv({typed: true});
const byNta = FileAttachment("/data/q6-by-nta.csv").csv({typed: true});
const flow = FileAttachment("/data/q7-flow.csv").csv({typed: true});
const q7 = FileAttachment("/data/q7-summary.json").json();
const daysClosed = FileAttachment("/data/q8-days-closed.csv").csv({typed: true});
const q8 = FileAttachment("/data/q8-summary.json").json();
```

```js
// Numbers quoted below, with the same definitions as the Key Findings page
const percent = d3.format(".0%");
const format = d3.format(",");
const andList = items => new Intl.ListFormat("en-GB").format(items);
const numberWord = n => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);
// "one in three" for a share, with "nearly" or "more than" when it isn't exact
const oneIn = share => {
  const n = Math.round(1 / share);
  return `${Math.abs(share - 1 / n) < 0.005 ? "" : share < 1 / n ? "nearly " : "more than "}one in ${numberWord(n)}`;
};
const startYear = q1.start.slice(0, 4);

const shareA = row => row.count_A / row.total_count;
const boroughsByA = d3.sort(boroughs, shareA);
const cityShareA = d3.sum(boroughs, d => d.count_A) / d3.sum(boroughs, d => d.total_count);
const coloredByA = d3.sort(nta.filter(d => !d.gray_reason), shareA);
const largeByA = coloredByA.filter(d => d.total_count >= 100);

const largeCuisines = d3.sort(cuisines, d => d.median).filter(d => d.count >= 1000);
const largeMedianRange = largeCuisines.at(-1).median - largeCuisines[0].median;
const straddling = cuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length;
// The box plot shows the most inspected cuisines, as on the poster
const topCuisines = d3.sort(cuisines, d => -d.count).slice(0, 10);

const chains = scoreSummary.filter(d => d.chain !== "All restaurants");
const allRestaurants = scoreSummary.find(d => d.chain === "All restaurants");

const criticalShare = flags.find(d => d.flag === "Critical").pct_citations;
const isCritical = d => d.critical >= d.not_critical;
const bigCodes = codes.filter(d => d.citations >= 100);
const criticalMissed = d3.median(bigCodes.filter(isCritical), d => d.pct_missed_a);
const otherMissed = d3.median(bigCodes.filter(d => !isCritical(d)), d => d.pct_missed_a);

const grayNtas = new Set(nta.filter(d => d.gray_reason).map(d => d.nta));
const wellMeasured = d3.sort(byNta.filter(d => d.compare && !grayNtas.has(d.nta) && d.inspections >= 100), d => d.any_pest_pct);
const pestLow = wellMeasured[0], pestHigh = wellMeasured.at(-1);

const secondTryShare = q7.n_a_at_reinspection
  / (q7.n_a_at_reinspection + flow.find(d => d.first_band === "0-13" && d.outcome === "A at first inspection").count);
const reinspectionMonths = Math.round(q7.median_days_to_reinspection / 30.4);

const closedShare = q8.n_restaurants / q5.restaurants;
const closureTopLabel = (codes.find(d => d.code === q8.top_code)?.label ?? q8.top_code_description).toLowerCase();

// Charts at the width of a letter page's text column
const width = 700;
```

<header class="writeup-title">

# Behind the A: What NYC Restaurant Grades Tell You

**Final Write-up (Milestone 5).** Team Night's Watch: Simone Wang (sw7317), Yabo Wang (yw10450), Yiyang Zhang (yz12500). NYU CS-GY 6313 Information Visualization, Fall 2026.

</header>

<div class="writeup-links">

**Links**

- Live site (dashboard): [simonewang02.github.io/nyc-restaurant-grades](https://simonewang02.github.io/nyc-restaurant-grades/)
- GitHub repository: [github.com/SimoneWang02/nyc-restaurant-grades](https://github.com/SimoneWang02/nyc-restaurant-grades)
- [Key Findings](https://simonewang02.github.io/nyc-restaurant-grades/findings), [Presentation](https://simonewang02.github.io/nyc-restaurant-grades/presentation) and [AI Disclosure](https://simonewang02.github.io/nyc-restaurant-grades/ai-disclosure) pages
- Poster: [web page](https://simonewang02.github.io/nyc-restaurant-grades/poster) and [print PDF](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/main/src/poster.pdf)
- Code: [data scripts](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/main/scripts) and [chart components](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/main/src/components)

</div>

## 1. Problem Space

Every restaurant in New York has to post its letter grade by the door, and many diners use that card to decide where to eat. ${percent(cityShareA)} of the restaurants on file post an A. But the grade is a single letter, and it says very little about what the inspector actually found.

**How grading works.** Every violation adds points, so a lower score is better, and 0 to 13 points is an A. A restaurant that scores more than 13 on its first inspection does not get a grade right away: an inspector comes back, and the second visit decides the grade (14 to 27 is a B, 28 or more a C). Until then the window keeps the previous card. Inspectors can also close a restaurant on the spot for a public health hazard.

So an A can come from a clean first inspection, or from a failed first inspection followed by a better second one. This project asks what an A really tells a diner: how restaurants earn it, where and for which kinds of restaurants it is harder to get, which violations are behind low scores, and what happens to restaurants that fail. We are not trying to rank restaurants or blame inspectors.

## 2. Data and Processing Pipeline

- **Inspections:** [DOHMH New York City Restaurant Inspection Results](https://data.cityofnewyork.us/d/43nn-pn8j) (NYC Open Data), one row per violation per inspection, for restaurants open today and about three years of inspections. The file is updated daily, so we work from a dated snapshot: ${format(eda.tables.inspections.rows)} inspections at ${format(eda.tables.restaurants.rows)} restaurants. The questions use first inspections (and, for Q8, closures) from ${q1.start} to ${q1.end}.
- **Neighborhoods:** the 2010 Neighborhood Tabulation Areas (NYC Department of City Planning), built from the 2010 census tracts, since the inspection data uses 2010 NTA codes.
- **Pipeline:** `download.py` saves the raw CSV (too large for GitHub, so it is downloaded from the source) → `clean.py` drops never-inspected restaurants, fixes types and splits it into restaurant, inspection and violation tables → one pandas script per question writes small CSV and JSON files to `src/data/` → Observable Framework pages draw them with D3 and are published on GitHub Pages. The README lists every command in order.

## 3. Domain Questions

1. How does a restaurant earn its A, and how are first-inspection scores distributed?
2. How much does the share of A grades vary by borough and neighborhood?
3. How much do scores differ by cuisine?
4. Do branches of the same chain get similar grades?
5. Which violations are cited most often, and what share of them are critical?
6. Where do mice, cockroaches and flies show up most?
7. Do restaurants that miss an A on the first inspection recover at the re-inspection?
8. Which restaurants get closed, and how long does it take them to reopen?

## 4. Answers Through the Visualizations

Each chart below is the same D3 component as on the site, drawn from the same data files. The site's versions are interactive; each heading links to the full article.

<section class="answer">

### Q1. [How does a restaurant earn its A?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-1)

```js
display(scoreHistogramBrush(scores, {width, q1, height: 420}))
```

By scoring 13 or less, at the first inspection or at the re-inspection that follows a miss. ${percent(q1.share_a_range)} of first inspections earn the A on the spot. The scores pile up just below the cutoff: ${format(q1.count_13)} first inspections scored 13 and only ${format(q1.count_14)} scored 14. The data show the drop, not why it happens.

</section>

<section class="answer">

### Q2. [How much does the share of A's vary by borough and neighborhood?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-2)

```js
// Neighborhoods shown at once (the site starts at the boroughs and zooms in on a click), as on the poster
display(html`<div class="writeup-map">${gradeMap(ntaShapes, nta, boroughs, {width: 520, grade: "A", minRestaurants: q2.min_restaurants})}</div>`)
```

Not much by borough: ${percent(shareA(boroughsByA[0]))} to ${percent(shareA(boroughsByA.at(-1)))} of restaurants show an A. Much more by neighborhood: even among neighborhoods with 100 or more restaurants, the share runs from ${percent(shareA(largeByA[0]))} to ${percent(shareA(largeByA.at(-1)))}. The map shows where an A is more or less common, not why.

</section>

<section class="answer">

### Q3. [How much do scores differ by cuisine?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-3)

```js
// Narrower: the count and outlier columns are drawn past the right edge of its SVG
display(cuisineBoxPlot(topCuisines, {width: 600, sortBy: "First inspections"}))
```

Somewhat, but less than within each cuisine. Among the ${largeCuisines.length} cuisines with at least 1,000 first inspections, the medians are ${largeMedianRange} points apart, yet in ${largeCuisines.filter(d => d.percentile_75 - d.percentile_25 > largeMedianRange).length} of them the middle half of the scores alone spans more than that. The middle half of ${straddling} of all ${q3.cuisines} cuisines straddles the A cutoff. The chart shows the ${topCuisines.length} most inspected cuisines; the site shows all ${q3.cuisines}.

</section>

<section class="answer">

### Q4. [Do branches of the same chain get similar grades?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-4)

```js
display(scoreBars(chainScores, scores, scoreSummary, width))
```

In our snapshot, more than ${Math.floor(d3.min(chainSummary, d => d.pct_A))}% of graded branches at ${andList(chainSummary.map(d => d.chain))} show an A. At the first inspection they differ more. The share of first inspections that missed an A is ${andList(chains.map(d => `${Math.round(d.pct_missed_a)}% at ${d.chain}`))}, against ${Math.round(allRestaurants.pct_missed_a)}% citywide. The latest recorded cards show similar grades across the three chains, while their first-inspection results vary.

</section>

<section class="answer">

### Q5. [Which violations are cited most often, and what share are critical?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-5)

```js
display(violationBars(codes.slice(0, 10)))
```

The most cited code, ${codes[0].code} ${codes[0].label.toLowerCase()}, comes up at ${Math.round(codes[0].pct_inspections)}% of first inspections and ${isCritical(codes[0]) ? "is" : "is not"} Critical. ${Math.round(criticalShare)}% of all citations are Critical, and Critical codes come with a missed A more often: for a typical Critical code ${Math.round(criticalMissed)}% of the inspections that cite it missed, against ${Math.round(otherMissed)}% for a Not Critical one.

</section>

<section class="answer">

### Q6. [Where do mice, cockroaches and flies show up most?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-6)

```js
display(html`<div class="writeup-map writeup-pest-map">${pestMap(ntaShapes, "any_pest", "All", {byNta, pests})}</div>`)
```

${Math.round(q6.any_pest_pct)}% of routine first inspections cite at least one selected pest code. These are 04L for mice or evidence of mice, 04M for cockroaches, and 04N for flies or other nuisance pests. Among neighborhoods with 100 or more first inspections, the share runs from ${Math.round(pestLow.any_pest_pct)}% in ${pestLow.nta_name} to ${Math.round(pestHigh.any_pest_pct)}% in ${pestHigh.nta_name}. The three pest-code categories have different geographic patterns, and where a restaurant is and what it serves overlap, so the charts can't say which of the two matters more.

</section>

<section class="answer">

### Q7. [Do restaurants that miss an A recover at the re-inspection?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-7)

```js
display(recoveryFlow(flow, {band: "Both bands", basis: "scored", width}))
```

${q7.share_recovered_of_reinspected > 0.5 ? "Most do" : "Many do"}: ${percent(q7.share_recovered_of_reinspected)} of the re-inspected misses reached the A range, so ${oneIn(secondTryShare)} A's in these cycles took a second inspection. But the re-inspection came a median of ${q7.median_days_to_reinspection} days later, not the month the city's guide describes, and the old card stays up all that time.

</section>

<section class="answer">

### Q8. [Which restaurants get closed, and how long until they reopen?](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-8)

```js
display(daysClosedChart(daysClosed, q8, {width}))
```

Roughly ${oneIn(closedShare).replace(/^(nearly|more than) /, "")} restaurants has been closed by an inspector since ${startYear}. ${closureTopLabel[0].toUpperCase() + closureTopLabel.slice(1)} were cited at ${percent(q8.top_code_share)} of closing inspections. Of the ${format(q8.n_reopened)} closures with a reopening on file, the median lasted ${q8.median_days_closed} days, and once the restaurant earns its next grade the card no longer shows it.

</section>

## 5. Key Takeaways

**An A tells you how the last inspection went, not whether the first one failed.** Across the eight questions, the card leaves out three things:

1. **How the A was earned.** ${Math.round(allRestaurants.pct_branches_missed_once)}% of restaurants have missed an A at a first inspection since ${startYear}, and ${oneIn(secondTryShare)} A's took a second inspection. While a restaurant waits for it, a median of ${reinspectionMonths} months, the window keeps the old card.
2. **What the inspector found.** The card doesn't show which violations were cited, or whether the kitchen was closed in between.
3. **What you can see from the street.** The neighborhood or the cuisine says little about any one kitchen: the differences between groups are smaller than the differences inside them.

**Recommendation for diners:** before you walk in, look the restaurant up on [ABCEats](https://a816-health.nyc.gov/ABCEatsRestaurants), the city's inspection lookup. It shows a failed first inspection that the card in the window can't.

**Limits.** Every difference here is an association: neighborhood, cuisine, chain and the size and age of a restaurant go together, and the charts don't separate them. The city's file covers only restaurants open today, so restaurants that closed for good are missing. The numbers come from one dated snapshot of a file that changes daily.

## 6. Division of Work

| Member | Questions | Data and code | Pages and deliverables |
| --- | --- | --- | --- |
| Simone Wang | Q1 to Q3 | `download.py`, `clean.py`, `eda.py`, `question-1.py` to `question-3.py`, `download-nta-boundaries.py`; the hand-written D3 histogram for Q1 | The Observable Framework site and its GitHub Pages deployment, the home, Dataset EDA and Violation Points pages, the Q1 to Q3 articles, the presentation, the poster, the Key Findings page and the write-ups |
| Yiyang Zhang | Q4 to Q6 | `download-nta-lookup.py`, `question-4.py` to `question-6.py`, `plot-q4-q6.py` (sketch base charts), the hand-checked chain names; the D3 charts for Q4 to Q6 (card wall, inspector-sheet charts, pest maps) | The Q4 to Q6 articles and the Milestone 2 write-up for Q4 to Q6. Helped review Simone's M5 write-up by checking the Q4 to Q6 figures and denominators against the processed data, correcting the chain-comparison interpretation and clarifying the pest-code definitions. |
| Yabo Wang | Q7 and Q8 | `question-7.py`, `question-8.py`; the Matplotlib sketches and the first D3 drafts for Q7 and Q8 | The Q7 and Q8 articles |

All three chose the questions together in the proposal, and each member's AI use is listed below.

## 7. AI Disclosure

| Member | Models | AI-aided parts | Human-made parts | Purpose |
| --- | --- | --- | --- | --- |
| Simone Wang | Claude (Opus 5.5) | Site setup and deployment; scaffolding and checking the download, cleaning and Q1 to Q3 scripts; the reference Q1 chart, the Q2 map (with its 2010 NTA boundary file) and the Q3 box plot; turning Q1 to Q3 into articles and drafting their Answer and Changes sections; chart fixes after Claude reviews; the presentation and poster pages; the Key Findings page, the Milestone 4 and final write-ups and the README updates | The hand-written D3 Q1 histogram; the Milestone 3 data-window and grade-grouping fixes; the page structure, the presentation's format, order and design, and the poster's layout and design; review and editing of every AI-made part | Writing and checking code, building charts, drafting text from our results, reviewing pages against the requirements |
| Yiyang Zhang | ChatGPT (GPT-6.1 Astra and Sol); Gemini in Google Search | Wording, grammar and translation of the descriptions; advice on the repo structure, colors, page and article layout and chart design; one error check of the Milestone 2 write-up | Developing the Q4 to Q6 charts and interactions, including the grade-card wall, violation charts and pest maps. Choosing and refining the questions, deciding what comparisons to show, and making choices on layouts, colors, labels and tooltip content. Drawing the sketches. Designing and implementing two mini-games. | Clearer writing, design advice, looking up coding documentation (Gemini) |
| Yabo Wang | Claude (Opus 5.5 and Fable 5.2) | Writing and checking the Q7 and Q8 scripts and how they match records; rewriting and extending the D3 charts; turning the pages into article sections, the chart redesign and text drafts; looking up the city rules cited in the text; testing the pages; checking the repository against the Milestone 5 checklist and wording the Milestone 5 entry of my AI disclosure (Fable 5.2) | Most of the Matplotlib sketch code; the first drafts of the Q7 and Q8 pages with working D3 charts; running and checking the data; deciding what to keep and change | Writing and checking code, redesigning charts, drafting text |

**This write-up** was drafted by Claude (Opus 5.5) from our site's pages and data, and reviewed and edited by the team. **The poster** was built by Simone with Claude (Opus 5.5), as described above; the poster points to our AI Disclosure page. The full statement, milestone by milestone, is on the [AI Disclosure](https://simonewang02.github.io/nyc-restaurant-grades/ai-disclosure) page, and every chart made with AI says so in a box on its own page.

<link rel="stylesheet" href="./components/q1.css">
<link rel="stylesheet" href="./components/q2.css">
<link rel="stylesheet" href="./components/q3.css">
<link rel="stylesheet" href="./components/q4.css">
<link rel="stylesheet" href="./components/q5.css">
<link rel="stylesheet" href="./components/q6.css">

<style>
#observablehq-main { max-width: 760px; margin: 0 auto; }
.writeup-title h1 { max-width: none; margin-bottom: 0.4rem; }
.writeup-links { font-size: 14px; }
table { font-size: 13px; }
th, td { vertical-align: top; }
.answer svg { max-width: 100%; height: auto; }
.writeup-map { max-width: 520px; }
.writeup-pest-map { max-width: 600px; }
/* Same as the poster: neighborhoods on top, the borough shapes out of the way */
.writeup-map .q2-borough { opacity: 0; pointer-events: none; }
.writeup-map .q2-nta.q2-hidden { opacity: 1; }
@page { size: letter; margin: 0.6in; }
@media print {
  #observablehq-center { margin: 0; padding: 0; }
  #observablehq-main { max-width: none; }
  h2 { break-after: avoid; }
  .answer, table, li { break-inside: avoid; }
  a { color: inherit; }
  /* Controls that do nothing on paper */
  .q1-buttons, .q1-overview-hint { display: none; }
}
</style>
