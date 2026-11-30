---
title: 8. Closures and reopening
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
  I drafted this page and its first D3 charts for Milestone 3, then used Claude (Opus 5.5) to rewrite and extend them (the closure-outcome bar, the failed-attempt split and the comparison with first inspections), update the data script and edit the text. For Milestone 4, I used Claude (Opus 5.5) to restructure the page into an article section, add the annotations, the sort switch and the pest coloring, and draft the text from our results. See the README.
</div>

## D3 code

<details>
<summary>Show the D3 code for the three charts</summary>

```js echo
// Colors shared by the closure charts; the pest color comes from Q6's scale
const closureColor = {reopened: "#3f9db2", failed: "#c2640f", pest: "#f6b48f", other: "#9fcdd8"};
const PEST_CODES = new Set(["04L", "04M", "04N", "08A", "08C", "28-06"]);

// "2-3" -> [2, 3], "91+" -> [91, Infinity], "0 (same day)" -> [0, 0]
function dayRange(label) {
  const m = String(label).match(/^(\d+)(?:-(\d+)|(\+))?/);
  if (!m) return [NaN, NaN];
  return [+m[1], m[3] ? Infinity : m[2] ? +m[2] : +m[1]];
}

// One stacked bar: how every closure ends. The reopened part is labeled inside the bar;
// the parts with no reopening on file share a bracket and are named in the legend.
function closureOutcomes(matching, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const grays = ["#8f8f8f", "#a8a8a8", "#c2c2c2", "#dadada"];
  const total = d3.sum(matching, (d) => d.closures);
  let start = 0, g = 0;
  const parts = matching.map((d) => {
    const part = {...d, x0: start, color: d.status === "Reopened" ? closureColor.reopened : grays[g++ % grays.length]};
    start += d.closures;
    return part;
  });
  const reopened = parts.find((p) => p.status === "Reopened");
  const others = parts.filter((p) => p !== reopened);
  const nOthers = d3.sum(others, (p) => p.closures);

  const w = Math.max(560, Math.min(width, 960));
  const barY = 28, barH = 36, legendY = barY + barH + 72;
  const h = legendY + 20 * Math.max(0, others.length - 1) + 8;
  const x = d3.scaleLinear([0, total], [0, w]);

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  svg.append("text").attr("y", 16).attr("font-weight", 600).text(`How the ${fmt(total)} closures end`);
  svg.append("g")
    .selectAll("rect")
    .data(parts)
    .join("rect")
    .attr("x", (d) => x(d.x0))
    .attr("y", barY)
    .attr("width", (d) => Math.max(1, x(d.closures) - x(0)))
    .attr("height", barH)
    .attr("fill", (d) => d.color)
    .attr("stroke", "var(--theme-background)")
    .append("title")
    .text((d) => `${d.status}: ${fmt(d.closures)} closures at ${fmt(d.restaurants)} restaurants, ${pct(d.closures / total)}`);

  if (reopened) {
    svg.append("text").attr("x", x(reopened.x0) + 12).attr("y", barY + barH / 2).attr("dy", "0.35em")
      .attr("fill", "white").attr("font-weight", 700).attr("font-size", 13)
      .text(`Reopened: ${fmt(reopened.closures)} (${pct(reopened.closures / total)})`);
  }
  if (others.length) {
    const gx0 = x(others[0].x0), gx1 = x(total), by = barY + barH + 10;
    svg.append("path")
      .attr("d", `M${gx0 + 1},${by - 6}V${by}H${gx1 - 1}V${by - 6}`)
      .attr("fill", "none")
      .attr("stroke", "currentColor")
      .attr("stroke-opacity", 0.6);
    svg.append("text").attr("x", gx1).attr("y", by + 18).attr("text-anchor", "end").attr("font-weight", 600)
      .text(`No reopening on file: ${fmt(nOthers)} (${pct(nOthers / total)})`);
    svg.append("text").attr("x", gx1).attr("y", by + 34).attr("text-anchor", "end").attr("fill-opacity", 0.7).attr("font-style", "italic")
      .text("labels name a rule, not the restaurant's real status");
    const legend = svg.append("g")
      .selectAll("g")
      .data(others)
      .join("g")
      .attr("transform", (d, i) => `translate(0,${legendY + 20 * i})`);
    legend.append("rect").attr("y", -10).attr("width", 12).attr("height", 12).attr("fill", (d) => d.color);
    legend.append("text").attr("x", 18).text((d) => `${d.status}: ${fmt(d.closures)} (${pct(d.closures / total)})`);
  }

  return svg.node();
}
```

```js echo
// Days closed, stacked with d3.stack: reopened at the first try (solid) or after a failed attempt (hatched).
// A bracket marks the bins within two weeks; a marker under the axis shows the bin that holds the median.
function daysClosedChart(daysClosed, q8, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  let bins = daysClosed.map((d) => ({...d, label: String(d.days_closed)}));   // autoType reads "1" as a number
  while (bins.length && bins[0].count === 0) bins = bins.slice(1);   // drop empty bins at the start (no same-day reopenings)
  const n = d3.sum(bins, (d) => d.count);
  const id = `q8-hatch-${Math.random().toString(36).slice(2)}`;
  const kinds = [
    {key: "reopened_first_try", label: "reopened at the first try", fill: closureColor.reopened, stroke: null, median: q8.median_days_first_try},
    {key: "reopened_after_failed_try", label: "after a failed attempt", fill: `url(#${id})`, stroke: closureColor.failed, median: q8.median_days_after_failed_try}
  ];
  const series = d3.stack().keys(kinds.map((k) => k.key))(bins);

  const w = Math.max(560, Math.min(width, 960));
  const h = 410, m = {top: 124, right: 20, bottom: 58, left: 56};
  const x = d3.scaleBand(bins.map((d) => d.label), [m.left, w - m.right]).padding(0.25);
  const y = d3.scaleLinear([0, d3.max(bins, (d) => d.count)], [h - m.bottom, m.top]).nice();

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  // Hatch pattern, so the two parts differ by more than color
  const pattern = svg.append("defs").append("pattern")
    .attr("id", id)
    .attr("width", 6)
    .attr("height", 6)
    .attr("patternUnits", "userSpaceOnUse")
    .attr("patternTransform", "rotate(45)");
  pattern.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#fbe8d4");
  pattern.append("line").attr("y2", 6).attr("stroke", closureColor.failed).attr("stroke-width", 2);

  svg.append("text").attr("x", m.left).attr("y", 16).attr("font-weight", 600)
    .text(`Days closed, for the ${fmt(n)} closures with a recorded reopening`);
  svg.append("text").attr("x", m.left).attr("y", 34).attr("fill-opacity", 0.8)
    .text(`median ${q8.median_days_closed} days, middle half ${q8.p25_days_closed}–${q8.p75_days_closed} days`);
  kinds.forEach((k, i) => {
    const key = svg.append("g").attr("transform", `translate(${m.left + i * 300},60)`);
    key.append("rect").attr("y", -11).attr("width", 14).attr("height", 14).attr("fill", k.fill).attr("stroke", k.stroke);
    key.append("text").attr("x", 20).text(`${k.label}: ${fmt(d3.sum(bins, (d) => d[k.key]))}, median ${k.median} days`);
  });

  // Bracket over the bins that end within two weeks
  const within = bins.filter((d) => dayRange(d.label)[1] <= 14);
  if (within.length) {
    const bx0 = x(within[0].label), bx1 = x(within.at(-1).label) + x.bandwidth();
    const by = y(d3.max(within, (d) => d.count)) - 28;
    svg.append("path")
      .attr("d", `M${bx0},${by + 6}V${by}H${bx1}V${by + 6}`)
      .attr("fill", "none")
      .attr("stroke", "currentColor")
      .attr("stroke-opacity", 0.6);
    svg.append("text").attr("x", (bx0 + bx1) / 2).attr("y", by - 7).attr("text-anchor", "middle").attr("font-weight", 600)
      .text(`${pct(d3.sum(within, (d) => d.count) / n)} reopened within two weeks`);
  }

  svg.append("g")
    .selectAll("g")
    .data(series)
    .join("g")
    .attr("fill", (s) => kinds[s.index].fill)
    .attr("stroke", (s) => kinds[s.index].stroke)
    .selectAll("rect")
    .data((s) => s.map((d) => ({...d, kind: kinds[s.index].label})))
    .join("rect")
    .attr("x", (d) => x(d.data.label))
    .attr("width", x.bandwidth())
    .attr("y", (d) => y(d[1]))
    .attr("height", (d) => y(d[0]) - y(d[1]))
    .append("title")
    .text((d) => `${d.data.label === "1" ? "1 day" : `${d.data.label} days`}, ${d.kind}: ${fmt(d[1] - d[0])}, ${pct((d[1] - d[0]) / n)} of ${fmt(n)}`);

  svg.append("g")
    .attr("text-anchor", "middle")
    .selectAll("text")
    .data(bins)
    .join("text")
    .attr("x", (d) => x(d.label) + x.bandwidth() / 2)
    .attr("y", (d) => y(d.count) - 5)
    .text((d) => fmt(d.count));

  svg.append("g")
    .attr("transform", `translate(0,${h - m.bottom})`)
    .call(d3.axisBottom(x).tickSizeOuter(0))
    .call((a) => a.append("text").attr("x", w - m.right).attr("y", 36).attr("fill", "currentColor").attr("text-anchor", "end")
      .text("days closed (the bins get wider to the right) →"));
  svg.append("g")
    .attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5))
    .call((a) => a.select(".domain").remove())
    .call((a) => a.append("text").attr("x", -m.left).attr("y", m.top - 8).attr("fill", "currentColor").attr("text-anchor", "start")
      .text("↑ closures"));

  // The bin that holds the median
  const medianBin = bins.find((d) => dayRange(d.label)[0] <= q8.median_days_closed && q8.median_days_closed <= dayRange(d.label)[1]);
  if (medianBin) {
    const mx = x(medianBin.label) + x.bandwidth() / 2, my = h - m.bottom + 26;
    svg.append("path").attr("d", `M${mx},${my}l-5,8h10z`);
    svg.append("text").attr("x", mx).attr("y", my + 22).attr("text-anchor", "middle").attr("font-weight", 600)
      .text(`median: ${q8.median_days_closed} days`);
  }

  return svg.node();
}
```

```js echo
// Violations cited at closing inspections (bars) against routine first inspections (ticks).
// sort "share": by closing inspections (the file's order); "ratio": by how many times as common at closings.
function violationsChart(violations, q8, {sort, width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const times = (r) => `${d3.format(".1f")(r)}×`;
  const rows = violations.map((d) => ({...d, ratio: d.share_of_closures / d.share_of_first_inspections, pest: PEST_CODES.has(d.violation_code)}));
  const order = sort === "ratio" ? d3.sort(rows, (d) => -d.ratio) : rows;

  const w = Math.max(640, Math.min(width, 960));
  const keys = [
    {type: "bar", fill: closureColor.pest, text: "pests and pest control"},
    {type: "bar", fill: closureColor.other, text: "other codes"},
    {type: "tick", text: "routine first inspections"},
    {type: "text", text: "× = times as common at closing inspections"}
  ];
  // Legend items wrap into rows when the chart is narrow
  let kx = 0, ky = 38;
  for (const k of keys) {
    const itemW = (k.type === "text" ? 0 : 24) + k.text.length * 6.3 + 22;
    if (kx > 0 && kx + itemW > w) {
      kx = 0;
      ky += 20;
    }
    k.x = kx;
    k.y = ky;
    kx += itemW;
  }
  const m = {top: ky + 22, right: 120, bottom: 42, left: 300};
  const h = m.top + order.length * 26 + m.bottom;
  const x = d3.scaleLinear([0, 1], [m.left, w - m.right]);
  const y = d3.scaleBand(order.map((d) => d.violation_code), [m.top, h - m.bottom]).padding(0.25);

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  svg.append("text").attr("y", 16).attr("font-weight", 600)
    .text(`Violations cited at the ${fmt(q8.n_closing_inspections)} closing inspections`);
  for (const k of keys) {
    const key = svg.append("g").attr("transform", `translate(${k.x},${k.y})`);
    if (k.type === "bar") key.append("rect").attr("y", -10).attr("width", 18).attr("height", 12).attr("fill", k.fill);
    if (k.type === "tick") key.append("line").attr("x1", 8).attr("x2", 8).attr("y1", -12).attr("y2", 4).attr("stroke", "currentColor").attr("stroke-width", 3);
    key.append("text").attr("x", k.type === "text" ? 0 : 24).text(k.text);
  }

  const row = svg.append("g")
    .selectAll("g")
    .data(order)
    .join("g")
    .attr("transform", (d) => `translate(0,${y(d.violation_code)})`);
  row.append("title")
    .text((d) => `${d.violation_code} (${d.critical_flag}): ${d.violation_description}\n` +
      `Closing inspections: ${fmt(d.closures_citing)} (${pct(d.share_of_closures)})\nFirst inspections: ${pct(d.share_of_first_inspections)}\n` +
      `${times(d.ratio)} as common at closing inspections`);
  row.append("rect")
    .attr("x", m.left)
    .attr("width", (d) => x(d.share_of_closures) - m.left)
    .attr("height", y.bandwidth())
    .attr("fill", (d) => (d.pest ? closureColor.pest : closureColor.other));
  row.append("line")
    .attr("x1", (d) => x(d.share_of_first_inspections))
    .attr("x2", (d) => x(d.share_of_first_inspections))
    .attr("y1", -3)
    .attr("y2", y.bandwidth() + 3)
    .attr("stroke", "currentColor")
    .attr("stroke-width", 3);
  const value = row.append("text")
    .attr("x", (d) => Math.max(x(d.share_of_closures), x(d.share_of_first_inspections)) + 6)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em");
  value.append("tspan").attr("font-weight", sort === "ratio" ? 400 : 700).text((d) => pct(d.share_of_closures));
  value.append("tspan").attr("fill-opacity", 0.8).text(" · ");
  value.append("tspan").attr("font-weight", sort === "ratio" ? 700 : 400).text((d) => times(d.ratio));
  row.append("text")
    .attr("x", m.left - 10)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .text((d) => `${d.violation_code}  ${shortLabel(d)}`);

  svg.append("g")
    .attr("transform", `translate(0,${h - m.bottom})`)
    .call(d3.axisBottom(x).ticks(5, "%"))
    .call((a) => a.append("text").attr("x", w - m.right).attr("y", 34).attr("fill", "currentColor").attr("text-anchor", "end")
      .text("share of inspections that cite the code →"));

  return svg.node();
}

// Short names for the codes cited most at closures
function shortLabel(d) {
  const names = new Map([
    ["08A", "Conditions that attract pests"],
    ["06C", "Food not protected from contamination"],
    ["04L", "Mice"],
    ["10F", "Non-food surfaces not clean or sealed"],
    ["02G", "Cold food above 41 °F"],
    ["10B", "Plumbing or drainage problem"],
    ["02B", "Hot food below 140 °F"],
    ["04N", "Flies"],
    ["06D", "Food-contact surface not sanitized"],
    ["04M", "Live roaches"],
    ["04H", "Food contaminated or not discarded"],
    ["05D", "No hand-washing sink nearby"],
    ["04A", "No Food Protection Certificate holder"],
    ["28-06", "No pest-control contract or records"],
    ["08C", "Pesticide misused or stored badly"]
  ]);
  return names.get(d.violation_code) ?? d.violation_description.slice(0, 36);
}
```

</details>

The processed tables and the sketch submitted for Milestone 2 are kept unchanged at [Milestone 2 · Q8](../milestone-2/question-8). The Milestone 3 version of this page is kept at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions/question-8.md).

<style>
.q8-caption {
  font-size: 14px;
  color: var(--theme-foreground-muted);
}
</style>
