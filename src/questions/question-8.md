---
title: 8. Closures and Reopening
---

# Which restaurants get closed, and how long does it take them to reopen?

```js
const matching = FileAttachment("/data/q8-matching.csv").csv({typed: true});
const jan = FileAttachment("/data/q8-jan2025.csv").csv({typed: true});
const violations = FileAttachment("/data/q8-violations.csv").csv({typed: true});
const daysClosed = FileAttachment("/data/q8-days-closed.csv").csv({typed: true});
const q8 = FileAttachment("/data/q8-summary.json").json();
// Context from Q5 and Q6 (same window): restaurants with a routine first inspection, and the citywide pest rate
const q5 = FileAttachment("/data/q5-summary.json").json();
const q6 = FileAttachment("/data/q6-summary.json").json();
```

```js
// Numbers quoted in the text, all computed from the data files above
const fmt = d3.format(",");
const pct = d3.format(".1%");
const times = (r) => `${d3.format(".1f")(r)}×`;
const word = (n) => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);
const andList = (items) => new Intl.ListFormat("en-GB").format(items);   // "a, b and c"
const snapshotDate = q8.snapshot?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "unknown";
const nNone = q8.n_closures - q8.n_reopened;
const nRepeat = q8.n_closures - q8.n_restaurants;
const withinDays = (maxDay) => d3.sum(daysClosed.filter((d) => dayRange(d.days_closed)[1] <= maxDay), (d) => d.count) / q8.n_reopened;
const over30 = d3.sum(daysClosed.filter((d) => dayRange(d.days_closed)[0] > 30), (d) => d.count);
const sameDay = d3.sum(daysClosed.filter((d) => dayRange(d.days_closed)[1] === 0), (d) => d.count);
const rows = violations.map((d) => ({...d, ratio: d.share_of_closures / d.share_of_first_inspections}));
const code = (c) => rows.find((d) => d.violation_code === c);
const top = rows[0];   // the code cited at the most closing inspections
const byRatio = d3.sort(rows, (d) => -d.ratio);
const lessAtClosure = rows.filter((d) => d.ratio < 1);
const named = (d) => `${d.violation_code} (${shortLabel(d).toLowerCase()})`;
const q6Pests = ["04L", "04M", "04N"].map(code).filter(Boolean);   // mice, roaches, flies
const pestRange = `${d3.format(".1f")(d3.min(q6Pests, (d) => d.ratio))} to ${d3.format(".1f")(d3.max(q6Pests, (d) => d.ratio))} times`;
const otherPhrase = {
  "No reopening on file (closed over 30 days before the end of follow-up)": "began more than 30 days before the end of follow-up and have no later graded inspection",
  "Closed again before a reopening record": "were followed by another closure",
  "Recent closure, no reopening on file (last 30 days)": "began in the last 30 days",
  "Inspected again without a reopening record": "were followed by a graded inspection"
};
const otherList = andList(matching.filter((d) => d.status !== "Reopened").map((d) => `${fmt(d.closures)} ${otherPhrase[d.status] ?? d.status}`));
const lessClause = lessAtClosure.length
  ? `only ${andList(lessAtClosure.map(named))} ${lessAtClosure.length > 1 ? "are" : "is"} cited less often`
  : "every one is cited more often at closures";
```

Q7 followed restaurants that missed an A. Some inspections end worse. If an inspector finds a public health hazard that can't be corrected before the inspection ends, the Health Department may close the restaurant until it's fixed ([How We Score and Grade](https://www.nyc.gov/assets/doh/downloads/pdf/rii/how-we-score-grade.pdf)). The restaurant may reopen only after a reopening inspection finds the conditions corrected ([24 RCNY §23-06](https://www.nyc.gov/assets/doh/downloads/pdf/about/healthcode/health-code-chapter23.pdf)).

From ${q8.window_start} to ${q8.window_end}, inspectors closed restaurants ${fmt(q8.n_closures)} times, at ${fmt(q8.n_restaurants)} restaurants. For scale, ${fmt(q5.restaurants)} restaurants had a routine first inspection in the same window (Q5), so roughly ${pct(q8.n_restaurants / q5.restaurants)} were closed at least once; the two counts come from different selections, so this is only a rough ratio. This section describes the restaurants that get closed through what inspectors cited when they closed them, and follows each closure to the record that ends it.

<div class="tip" label="Answer">

- **Most closures are short.** ${pct(q8.share_reopened)} end in a recorded reopening, after a median of ${q8.median_days_closed} days; ${pct(withinDays(14))} of those reopened within two weeks.
- **About one closure in ${word(Math.round(1 / q8.share_with_failed_reopening))} includes a failed reopening attempt.** Closures that reopened only after one lasted a median of ${q8.median_days_after_failed_try} days, against ${q8.median_days_first_try} for those that reopened at the first try.
- **Pests stand out at closing inspections.** ${named(top)} is cited at ${pct(top.share_of_closures)} of closing inspections, against ${pct(top.share_of_first_inspections)} of routine first inspections, and the three pests from Q6 are ${pestRange} as common as at first inspections.

</div>

## How closures end

```js
display(closureOutcomes(matching, {width}));
```

<p class="q8-caption">Closures that began from ${q8.window_start} to ${q8.window_end}, the same window as the other questions. One bar for all closures, split by how each one ends. Gray parts have no reopening on file; their labels name the rule that applies, not the restaurant's real status. Hover a part for its count.</p>

## Most restaurants reopen within two weeks

```js
display(daysClosedChart(daysClosed, q8, {width}));
```

<p class="q8-caption">Only the ${fmt(q8.n_reopened)} closures with a recorded reopening. Solid: reopened at the first try. Hatched: reopened after at least one failed reopening attempt. The bins get wider to the right${sameDay === 0 ? ", and no closure reopened on the same day, so that bin is left out" : ""}. Hover a part for its count.</p>

## What inspectors cited when they closed a restaurant

```js
const sortBy = view(Inputs.radio(new Map([["Share of closing inspections", "share"], ["Times as common as at first inspections", "ratio"]]), {label: "Sort by", value: "share"}));
```

```js
display(violationsChart(violations, q8, {sort: sortBy, width}));
```

<p class="q8-caption">The ${violations.length} codes cited at the most closing inspections. Bar: share of the ${fmt(q8.n_closing_inspections)} closing inspections that cite the code. Black tick: share of the routine first inspections in the same window that cite it. The number after each bar says how many times as common the code is at closing inspections. Salmon bars are pests and pest control: the three pests from Q6 (04L mice, 04M roaches, 04N flies) plus 08A, 08C and 28-06. Hover a row for the full description.</p>

## Analysis and interpretation

**Closures are usually short.** Of the ${fmt(q8.n_closures)} closures, ${fmt(q8.n_reopened)} (${pct(q8.share_reopened)}) end in a recorded reopening. Those lasted a median of ${q8.median_days_closed} days, with the middle half between ${q8.p25_days_closed} and ${q8.p75_days_closed} days; ${pct(withinDays(7))} reopened within a week and ${pct(withinDays(14))} within two weeks. A small tail took longer: ${fmt(over30)} closures (${pct(over30 / q8.n_reopened)} of those that reopened) lasted more than 30 days. The median describes closures with a recorded reopening only, not the ${fmt(nNone)} with none on file.

**The first reopening attempt often fails.** ${pct(q8.share_with_failed_reopening)} of all closures include at least one failed attempt: a "re-closed" record, or a reopening inspection that closed the restaurant again. Among the closures that reopened, ${pct(q8.n_reopened_after_failed_try / q8.n_reopened)} reopened only after such a failure, and they lasted a median of ${q8.median_days_after_failed_try} days, against ${q8.median_days_first_try} days for closures that reopened at the first try.

**Some restaurants are closed more than once.** ${fmt(nRepeat)} of the closures (${pct(nRepeat / q8.n_closures)}) were a second or later closure of a restaurant already closed earlier in the window.

**Closures with no reopening on file.** ${fmt(nNone)} closures (${pct(nNone / q8.n_closures)}) have no reopening record: ${otherList}. A missing record doesn't say whether the restaurant stayed closed, reopened without a record in this file, or closed for good, so the labels name the rule that applies.

**What closing inspections cite.** A closing inspection is a bad inspection, so most codes are cited more often there than at routine first inspections: of the ${rows.length} codes cited most at closures, ${lessClause}. The useful comparison is which codes are most over-represented. Pest problems lead. ${named(top)} is cited at ${pct(top.share_of_closures)} of closing inspections, against ${pct(top.share_of_first_inspections)} of first inspections, and mice, roaches and flies, the three pests of Q6, are ${andList(q6Pests.map((d) => times(d.ratio)))} as common. The largest ratios in the chart are ${andList(byRatio.slice(0, 3).map((d) => `${named(d)} at ${times(d.ratio)}`))}. These are violations present at the closing inspection; the data don't say which one led to the closure.

**Limits.** The file keeps only restaurants that are active at the snapshot, so a restaurant that closed for good may not be in it. The reopening share and the medians describe restaurants still in the file and probably overstate how often closures end in a reopening.

## Insights and implications

- **A closure is usually a short interruption, not the end.** Among closures with a recorded reopening, the typical restaurant was back within a week (median ${q8.median_days_closed} days), and ${pct(withinDays(14))} within two weeks.
- **The card on the door doesn't say a restaurant was closed.** When a restaurant reopens, the card it had before the closure goes back up, unless the closure came at a first inspection (then it posts "Grade Pending") or at a re-inspection (then "Grade Pending" or the re-inspection's grade) ([24 RCNY §23-06(d)](https://www.nyc.gov/assets/doh/downloads/pdf/about/healthcode/health-code-chapter23.pdf)). "Grade Pending" is also the card of a restaurant waiting for a hearing after a B or C (Q7), so the card alone doesn't say which. Once the restaurant earns its next grade, a closure shows only in its inspection history.
- **Pests connect Q6 and Q8.** Q6 found at least one of the three pests at ${d3.format(".1f")(q6.any_pest_pct)}% of routine first inspections. At closing inspections each of the three is ${pestRange} as common, and ${named(top)} is cited at ${pct(top.share_of_closures)} of them. In these records, pest problems are what most often sets a closing inspection apart from an ordinary one. That is an association, not proof of cause.
- **For a restaurant, the first reopening inspection is worth getting right.** Closures that reopened at the first try lasted a median of ${q8.median_days_first_try} days; after a failed attempt, ${q8.median_days_after_failed_try}.

<details>
<summary>How the data were prepared</summary>

- **Unit of observation:** one closure, from an inspection whose action begins "Establishment Closed" to the same restaurant's next "Establishment re-opened" record. Closures are followed through the whole file, and those that began from ${q8.window_start} to ${q8.window_end} are kept; ${fmt(q8.n_closures_before_window)} earlier closures are left out.
- **Failed attempts:** "re-closed" records, and reopening inspections that close the restaurant again, between the closure and the reopening.
- **No reopening on file:** the closure is labeled by what comes after it: closed again before a reopening record, inspected again in a graded program, closed within 30 days of the end of follow-up ("recent closure"), or no reopening record and no later graded inspection for a closure more than 30 days before the end of follow-up.
- **Snapshot and end of follow-up:** the ${snapshotDate} download; follow-up ends at its latest inspection, ${q8.last_inspection_date}, the same date as Q7.
- **Violations:** the share of the ${fmt(q8.n_closing_inspections)} closing inspections, and of the routine first inspections, in the same window that cite each code; a code counts once per inspection. "Times as common" divides the first share by the second.
- **Context numbers:** the ${fmt(q5.restaurants)} restaurants with a routine first inspection come from Q5's summary, and the pest rate from Q6's; both use the same window.
- **Records left out:** in the whole file, ${fmt(q8.reopened_without_closure)} "re-opened" and ${fmt(q8.reclosed_without_closure)} "re-closed" records have no closure on file, probably because the closure is older than the retained history.
- **Script:** `scripts/question-specific/question-8.py` writes `q8-matching.csv`, `q8-jan2025.csv`, `q8-violations.csv`, `q8-days-closed.csv` and `q8-summary.json` to `src/data/`.

</details>

<details>
<summary>Changes since earlier milestones</summary>

**Milestone 4 (this version).** The data and the analysis are the same as in Milestone 3; the page and the charts changed.

- The page is now a section of the article: question, charts, analysis and interpretation, insights and implications. The preparation notes moved to the end.
- Closure bar: the reopened share is labeled in the bar, and the parts with no reopening on file share one bracket.
- Days closed: the empty same-day bin is dropped, the share within two weeks is marked over its bins, the median's bin is marked under the axis, and the legend gives each group's median.
- Violations: a switch sorts the codes by closing-inspection share or by how many times as common they are at closings, each row shows that ratio, and pest-related codes are colored to connect with Q6. It replaces the top-10/top-15 switch, since all 15 codes fit.
- Text: the city's rules on reopening and on which card goes back up (24 RCNY §23-06), repeat closures, and context from Q5 and Q6.

**Milestone 3**, following the TA's Milestone 2 feedback: no causal wording for violations; the window matches the other questions; missing reopenings are labeled by rules; the median is limited to matched reopenings; the snapshot is recorded.

</details>

<details>
<summary>Closures that began January 1–10, 2025: the sample we matched first (M1 feedback, point 2)</summary>

```js
display(Inputs.table(jan, {
  layout: "auto",
  rows: 20,
  header: {
    camis: "CAMIS",
    dba: "Restaurant",
    closed_on: "Closed",
    closing_inspection: "Closing inspection",
    failed_reopenings: "Failed attempts",
    reopened_on: "Reopened",
    days_closed: "Days closed",
    status: "Status"
  },
  format: {
    camis: String,
    closed_on: (d) => d3.utcFormat("%Y-%m-%d")(d),
    reopened_on: (d) => (d ? d3.utcFormat("%Y-%m-%d")(d) : "")
  }
}))
```

</details>

<div class="warning" label="AI Disclosure">
  I drafted this page and its first D3 charts for Milestone 3, then used Claude (Opus 5.5) to rewrite and extend them (the closure-outcome bar, the failed-attempt split and the comparison with first inspections), update the data script and edit the text. For Milestone 4, I used Claude (Opus 5.5) to restructure the page into an article section, add the annotations, the sort switch and the pest coloring, and draft the text from our results. See the <a href="../ai-disclosure">AI Disclosure</a> page.
</div>


The D3 code for the three charts is in [`src/components/q8.js`](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/main/src/components/q8.js).

```js
import {dayRange, closureOutcomes, daysClosedChart, violationsChart, shortLabel} from "../components/q8.js";
```

The processed tables and the sketch submitted for Milestone 2 are kept unchanged at [Milestone 2 · Q8](../milestone-2/question-8). The Milestone 3 version of this page is kept at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions/question-8.md).

<style>
.q8-caption {
  font-size: 14px;
  color: var(--theme-foreground-muted);
}
</style>
