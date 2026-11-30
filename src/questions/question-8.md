---
title: 8. Closures and reopening
---

# Which restaurants get closed, and how long does it take them to reopen?

Inspectors can close a restaurant on the spot for a public health hazard, and it stays closed until a reopening inspection finds the problems fixed. This page follows every closure in the file to the reopening that ends it: how closures end, how many days restaurants stay closed, how often the first reopening attempt fails, and which violations are cited at the inspections that close them. A closing inspection lists the violations on file for that visit; the data don't say which one led to the closure.

```js
const matching = FileAttachment("/data/q8-matching.csv").csv({typed: true});
const jan = FileAttachment("/data/q8-jan2025.csv").csv({typed: true});
const violations = FileAttachment("/data/q8-violations.csv").csv({typed: true});
const daysClosed = FileAttachment("/data/q8-days-closed.csv").csv({typed: true});
const q8 = FileAttachment("/data/q8-summary.json").json();
```

```js
const fmt = d3.format(",");
const pct = d3.format(".1%");
const snapshotDate = q8.snapshot?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "2026-11-02";
```

## How the closures end

```js
display(closureOutcomes(matching, {width}));
```

Closures that began from ${q8.window_start} to ${q8.window_end}, the same window as the other questions. One bar for all closures, split by how each one ends. Gray parts have no reopening on file; their labels name the rule that applies, not the restaurant's real status. Hover a part for its count.

## How long restaurants stay closed

```js
display(daysClosedChart(daysClosed, q8, {width}));
```

Only closures with a recorded reopening. Solid: reopened at the first try. Hatched: reopened after at least one failed reopening attempt. The bins get wider to the right. Hover a part for its count.

## Violations cited at the closing inspection

```js
const topN = view(Inputs.radio([10, 15], {label: "Codes shown", value: 10, format: (d) => `Top ${d}`}));
```

```js
display(violationsChart(violations, q8, {top: topN, width}));
```

Bar: share of closing inspections that cite the code. Black tick: share of routine first inspections that cite it, for comparison. Codes are sorted by how many closing inspections cite them. Hover a row for the full description.

<div class="warning" label="AI Disclosure">
  I drafted this page and its first D3 charts, then used Claude to rewrite and extend them (the closure-outcome bar, the failed-attempt split and the comparison with first inspections), update the data script and edit the text. See the README.
</div>

## What it shows

```js
const andList = (items) => new Intl.ListFormat("en-GB").format(items);   // "a, b and c"
const otherPhrase = {
  "No reopening on file (closed over 30 days before the end of follow-up)": "began more than 30 days before the end of follow-up and have no later graded inspection",
  "Closed again before a reopening record": "were followed by another closure",
  "Recent closure, no reopening on file (last 30 days)": "began in the last 30 days",
  "Inspected again without a reopening record": "were followed by a graded inspection",
};
const others = matching.filter((d) => d.status !== "Reopened");
const otherList = andList(others.map((d) => `${fmt(d.closures)} ${otherPhrase[d.status] ?? d.status}`));
const within14 = d3.sum(daysClosed.filter((d) => ["0 (same day)", "1", "2-3", "4-7", "8-14"].includes(String(d.days_closed))), (d) => d.count) / q8.n_reopened;
const describe = (d) => `${d.violation_code} (${shortLabel(d)}: ${pct(d.share_of_closures)} vs ${pct(d.share_of_first_inspections)})`;
const mostOver = d3.sort(violations, (d) => -d.share_of_closures / d.share_of_first_inspections).slice(0, 3).map(describe);
const lessAtClosure = violations.filter((d) => d.share_of_closures < d.share_of_first_inspections).map(describe);
```

- **Most closures end in a recorded reopening.** Of ${fmt(q8.n_closures)} closures at ${fmt(q8.n_restaurants)} restaurants, ${fmt(q8.n_reopened)} (${pct(q8.share_reopened)}) end in a recorded reopening. The other ${fmt(q8.n_closures - q8.n_reopened)} have no reopening on file: ${otherList}.
- **About a week, for closures that reopened.** Among the ${fmt(q8.n_reopened)} closures with a recorded reopening, the median closure lasted ${q8.median_days_closed} days (middle half: ${q8.p25_days_closed} to ${q8.p75_days_closed} days), and ${pct(within14)} reopened within two weeks. This median covers matched reopenings only, not the closures with no reopening on file.
- **Closures with a failed attempt lasted longer.** ${pct(q8.share_with_failed_reopening)} of all closures include at least one failed reopening attempt; among the ${fmt(q8.n_reopened)} that reopened, ${pct(q8.n_reopened_after_failed_try / q8.n_reopened)} reopened only after one. Those lasted a median of ${q8.median_days_after_failed_try} days, against ${q8.median_days_first_try} days for closures that reopened at the first try.
- **Cited at closures, compared with first inspections.** ${q8.top_code} (${shortLabel(violations[0])}) is cited at ${pct(q8.top_code_share)} of closing inspections, against ${pct(q8.top_code_first_share)} of first inspections. Relative to first inspections, the codes most over-represented at closures are ${andList(mostOver)}.${lessAtClosure.length ? ` Of the ${violations.length} codes cited most at closures, only ${andList(lessAtClosure)} ${lessAtClosure.length > 1 ? "are" : "is"} cited less often at closures than at first inspections.` : ""} These are violations present at the closing inspection, not proof of what caused the closure.
- **Who is missing.** The file keeps only restaurants that are active at the snapshot, so a restaurant that closed for good isn't in it. The reopening share and the median describe restaurants that are still in the file.

## How the data were prepared

- **Unit of observation:** one closure, from an inspection whose action begins "Establishment Closed" to the same restaurant's next "Establishment re-opened" record. Closures are followed through the whole file, and those that began from ${q8.window_start} to ${q8.window_end} are kept; ${fmt(q8.n_closures_before_window)} earlier closures are left out.
- **Failed attempts:** "re-closed" records, and reopening inspections that close the restaurant again, between the closure and the reopening.
- **No reopening on file:** the closure is labeled by what comes after it: closed again before a reopening record, inspected again in a graded program, closed within 30 days of the end of follow-up ("recent closure"), or no reopening record and no later graded inspection for a closure more than 30 days before the end of follow-up.
- **Snapshot and end of follow-up:** the ${snapshotDate} download; follow-up ends at its latest inspection, ${q8.last_inspection_date}, the same date as Q7.
- **Violations:** the share of the ${fmt(q8.n_closing_inspections)} closing inspections, and of the routine first inspections, in the same window that cite each code; a code counts once per inspection.
- **Records left out:** in the whole file, ${fmt(q8.reopened_without_closure)} "re-opened" and ${fmt(q8.reclosed_without_closure)} "re-closed" records have no closure on file, probably because the closure is older than the retained history.
- **Script:** `scripts/question-specific/question-8.py` writes `q8-matching.csv`, `q8-jan2025.csv`, `q8-violations.csv`, `q8-days-closed.csv` and `q8-summary.json` to `src/data/`.

## Changes since Milestone 2

These follow the TA's Milestone 2 feedback. The Milestone 2 page is kept unchanged (link at the bottom).

- **No causal wording:** the page and the chart describe "violations cited at the closing inspection", not why restaurants close.
- **Window:** Q8 now keeps closures that began from ${q8.window_start} to ${q8.window_end}, like the other questions, so its counts differ slightly from Milestone 2. The violation comparison uses closing and first inspections from the same window.
- **Missing reopenings as rules:** "still closed" is now "recent closure, no reopening on file", and every label names the rule that applies.
- **Median limited to matched reopenings:** the text and the chart say that the median covers only closures with a recorded reopening.
- **Snapshot recorded:** the summary file stores the raw file's name and the window.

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

## D3 code

<details>
<summary>Show the D3 code for the three charts</summary>

```js
import {closureOutcomes, daysClosedChart, violationsChart, shortLabel} from "../components/q8.js";
```



</details>

The processed tables and the sketch submitted for Milestone 2 are kept unchanged at [Milestone 2 · Q8](../milestone-2/question-8).
