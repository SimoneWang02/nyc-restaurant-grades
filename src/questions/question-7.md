---
title: 7. Recovering from a missed A
---

# Do restaurants that miss an A on the first inspection recover at the re-inspection?

```js
const flow = FileAttachment("/data/q7-flow.csv").csv({typed: true});
const days = FileAttachment("/data/q7-days.csv").csv({typed: true});
const pairs = FileAttachment("/data/q7-pairs-sample.csv").csv({typed: true});
const q7 = FileAttachment("/data/q7-summary.json").json();
```

```js
// Numbers quoted in the text, all computed from the data files above
const fmt = d3.format(",");
const pct = d3.format(".1%");
const SCORED = ["A at re-inspection", "B range at re-inspection", "C range at re-inspection"];
const flowCount = (band, outcome) => flow.find((d) => d.first_band === band && d.outcome === outcome)?.count ?? 0;
const scoredTotal = (band) => d3.sum(SCORED, (o) => flowCount(band, o));
const scoredShare = (band, outcome = "A at re-inspection") => flowCount(band, outcome) / scoredTotal(band);
const nFirst = d3.sum(flow, (d) => d.count);
const missedShare = q7.n_missed_a / nFirst;
const nAFirst = flowCount("0-13", "A at first inspection");
const nNoScored = q7.n_missed_a - q7.n_scored_reinspections;
const secondTryShare = q7.n_a_at_reinspection / (q7.n_a_at_reinspection + nAFirst);
const months = (d) => Math.round(d / 30.4);
const word = (n) => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] ?? String(n);
const snapshotDate = q7.snapshot?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "unknown";
```

Q1 showed that most first inspections land in the A range, many of them just under the 13-point cutoff. About ${word(Math.round(missedShare * 10))} in ten do not: from ${q7.window_start} to ${q7.window_end}, ${fmt(q7.n_missed_a)} of the ${fmt(nFirst)} first inspections (${pct(missedShare)}) scored 14 points or more. A restaurant in that situation leaves the inspection without a new grade. An inspector comes back, unannounced, for a re-inspection, and that visit's score sets the grade: 0–13 points is an A, 14–27 a B and 28 or more a C ([How We Score and Grade](https://www.nyc.gov/assets/doh/downloads/pdf/rii/how-we-score-grade.pdf)).

This section follows each of those first inspections to its re-inspection. How often does the restaurant reach the A range on the second try? Does it matter how badly the first inspection went? And how long does the second visit take?

<div class="tip" label="Answer">

- **About half recover.** ${pct(q7.share_a_at_reinspection)} of the first inspections that missed the A reached the A range at the re-inspection. Counting only those with a scored re-inspection on file, ${pct(q7.share_recovered_of_reinspected)} did.
- **A worse start recovers less often.** Among scored re-inspections, ${pct(scoredShare("14-27"))} of 14–27 starts reached the A range, against ${pct(scoredShare("28+"))} of 28+ starts.
- **The second visit takes months, not weeks.** The median wait was ${q7.median_days_to_reinspection} days, and only ${pct(q7.share_reinspected_under_30_days)} of re-inspections came within 30 days. Until the re-inspection, the card on the door doesn't change.

</div>

## The whole inspection cycle at a glance

```js
display(cycleOverview(flow, {width}));
```

<p class="q7-caption">All ${fmt(nFirst)} first inspections from ${q7.window_start} to ${q7.window_end}, split by how the inspection cycle ended. Solid blue: an A at the first inspection. Hatched blue: an A only at the re-inspection. Gray: no scored re-inspection on file. The ${fmt(flowCount("0-13", "Closed at first inspection"))} first inspections that scored 0–13 but closed the restaurant are left out. Hover a part for its count.</p>

## About half reach the A range on the second try

```js
const bandInput = Inputs.radio(["Both bands", "14–27", "28+"], {label: "First-inspection score", value: "Both bands"});
const band = view(bandInput);
```

```js
const basis = view(Inputs.radio(new Map([["All first inspections that missed the A", "all"], ["Only those with a scored re-inspection", "scored"]]), {label: "Shares of", value: "all"}));
```

```js
display(recoveryFlow(flow, {band, basis, width, onSelect: selectBand}));
```

<p class="q7-caption">Each band on the left is as tall as its number of first inspections, and each flow is as wide as the number that ended in the outcome on the right. Flows take the color of their outcome: blue, green and orange are the score bands of the re-inspection, in the colors of the A, B and C cards used in Q4. Gray outcomes have no scored re-inspection on file; their labels name the rule that applies, not what happened to the restaurant. Click a band on the left, or use the first row of buttons, to follow it; the histogram below follows the same choice. The second row switches the shares between the two denominators. Hover a flow or an outcome for its count.</p>

## The second visit takes months, not weeks

```js
display(waitHistogram(days, q7, {band, width}));
```

<p class="q7-caption">Days from the first inspection to the re-inspection in 30-day bins, as a share of the selected group's re-inspections, so both bands share one axis. The teal bar is the share that came within 30 days. Dashed line: 30 days, the city guide's “typically within a month”. Dotted line: the selected group's median. Only re-inspections on file by ${q7.last_inspection_date} count, so recent first inspections can only add short waits.</p>

## Analysis and interpretation

**Recovery is common but far from certain.** Of the ${fmt(q7.n_missed_a)} first inspections that missed the A, ${fmt(q7.n_a_at_reinspection)} (${pct(q7.share_a_at_reinspection)}) reached the A range at the re-inspection. That share counts every first inspection, including the ${fmt(nNoScored)} with no scored re-inspection on file, some of which may still get one. Among the ${fmt(q7.n_scored_reinspections)} with a scored re-inspection, ${pct(q7.share_recovered_of_reinspected)} reached the A range, which leaves ${pct(1 - q7.share_recovered_of_reinspected)} that scored 14 or more again.

**A worse start lowers the chance.** Among scored re-inspections, a first inspection in the B range (14–27) was followed by an A-range score ${pct(scoredShare("14-27"))} of the time, and one in the C range (28+) ${pct(scoredShare("28+"))} of the time. Some restaurants did worse on the second visit: ${pct(scoredShare("14-27", "C range at re-inspection"))} of the scored re-inspections after a 14–27 start were in the C range.

**What the data can and can't say about why scores improve.** The records show how often restaurants reach the A range, not why. Part of the improvement is probably real: the restaurant knows an inspector will come back and has weeks or months to fix what was cited. Part may be regression to the mean: an inspection that went unusually badly tends to be followed by a more ordinary one, even if nothing changed. These data can't separate the two.

**The wait is long, and not because of closures or the end of the data.** The median re-inspection came ${q7.median_days_to_reinspection} days after the first inspection, about ${word(months(q7.median_days_to_reinspection))} months, and only ${pct(q7.share_reinspected_under_30_days)} came within 30 days. After a 28+ start the re-inspection came sooner (median ${q7.median_days_28_plus} days, against ${q7.median_days_14_27} after a 14–27 start), which fits the department giving priority to worse results, although the data don't record why. Closures explain few of the long waits: of the ${fmt(q7.n_long_waits)} re-inspections that came more than ${q7.long_wait_days} days later, ${pct(q7.share_long_waits_with_closure)} had a closure in between. Nor are the waits an effect of where the data end: recent first inspections can only add short waits, and among first inspections at least a year before the end of follow-up, the median wait was ${q7.median_days_followed_a_year} days.

**Missing follow-up stays visible.** ${fmt(q7.n_recent_no_reinspection)} first inspections (${pct(q7.share_recent_no_reinspection)}) have no re-inspection on file and fall within ${q7.follow_up_days} days of the end of follow-up, so one may still come. For ${fmt(q7.n_next_cycle_no_reinspection)}, the restaurant's next first inspection came before any re-inspection, and ${fmt(q7.n_older_no_reinspection)} older ones have none on file. These labels are rules applied to the records, not known outcomes.

**Limits.** The file keeps only restaurants that are active at the snapshot, with about three years of inspections. A restaurant that closed for good after a bad first inspection isn't in it, which probably makes recovery look more common than it is. The outcome is the band of the re-inspection score, not the posted card: a restaurant that scores 14 or more at the re-inspection can post "Grade Pending" until its hearing.

## Insights and implications

- **An A on the door can be a second-try A.** Of the first inspections in the window whose cycle ended in the A range, ${pct(secondTryShare)}, about one in ${word(Math.round(1 / secondTryShare))}, got there only at the re-inspection. The card looks the same either way.
- **A failed first inspection doesn't reach the door for months.** Under the city's rules, a restaurant keeps posting its current grade until it is issued a new one, and a first inspection that scores 14 or more doesn't issue one ([24 RCNY §23-03 and §23-04](https://www.nyc.gov/assets/doh/downloads/pdf/about/healthcode/health-code-chapter23.pdf)). With a median wait of ${q7.median_days_to_reinspection} days, a diner can be looking at the previous cycle's grade for about ${word(months(q7.median_days_to_reinspection))} months after an inspection that scored 14 or more. Diners who want more than the card can look up a restaurant's inspection results on [ABCEats](https://a816-health.nyc.gov/ABCEatsRestaurants), the city's lookup tool.
- **The 2012 guidance doesn't describe these years.** The city's guide, from March 2012, says the inspector returns "typically within a month", and the rules only set a minimum of 7 days. In these records, fewer than one re-inspection in ten came within 30 days.
- **What this adds to the A.** An A says the restaurant scored 13 or less at its last graded inspection. It doesn't say whether that took one visit or two, or how long ago it was.

<details>
<summary>How the data were prepared</summary>

- **Unit of observation:** one first inspection (`Cycle Inspection / Initial Inspection`) from ${q7.window_start} to ${q7.window_end} that scored 14 or more, paired with the same restaurant's next `Cycle Inspection / Re-inspection` if that comes before the restaurant's next first inspection. The ${fmt(q7.n_first_inspections_before_window)} first inspections before ${q7.window_start} are left out. The overview bar also counts the first inspections that scored 0–13.
- **Cycle boundaries:** a re-inspection after the restaurant's next first inspection belongs to that later cycle; ${fmt(q7.n_moved_to_later_cycle)} matches were moved this way. Of the ${fmt(q7.n_reinspections_in_window)} re-inspections in the window, ${fmt(q7.n_unpaired_reinspections)} have no first inspection in the window to pair with, for example because their first inspection came before ${q7.window_start}.
- **Bands and outcomes:** the first-inspection score puts each visit in the 14–27 band (a B if it were graded on the spot) or the 28+ band (a C). The outcome is the band of the re-inspection score: 0–13 (A range), 14–27 or 28+. "Re-inspected, no score" (${fmt(q7.n_reinspected_no_score)} here) means a re-inspection is on file without a score.
- **No re-inspection on file:** three rules, checked in this order. The restaurant's next first inspection came first ("next cycle began"). Otherwise, the first inspection is within ${q7.follow_up_days} days of the end of follow-up ("recent first inspection"). Otherwise, "older first inspection".
- **Snapshot and end of follow-up:** the ${snapshotDate} download; follow-up ends at its latest inspection, ${q7.last_inspection_date}, the same date as Q8.
- **Waits:** days from the first inspection to the paired re-inspection. The ${fmt(q7.n_reinspected_after_a)} re-inspections that followed a first score of 0–13 are left out. A closure counts as "in between" if the restaurant had an inspection that closed it from the first inspection up to the day before the re-inspection.
- **Script:** `scripts/question-specific/question-7.py` writes `q7-flow.csv`, `q7-days.csv`, `q7-pairs-sample.csv` and `q7-summary.json` to `src/data/`.

</details>

<details>
<summary>Changes since earlier milestones</summary>

**Milestone 4 (this version).** The data and the analysis are the same as in Milestone 3; the page and the charts changed.

- The page is now a section of the article: question, charts, analysis and interpretation, insights and implications. The preparation notes moved to the end.
- New overview bar of the whole inspection cycle, so the 40% the flow follows is seen next to the 60% that got an A at once, and the second-try A's are visible.
- Flow: colored by outcome (the A, B and C colors match Q4's grade cards; gray marks missing follow-up, as in Q8), the gray outcomes grouped under one heading, a switch between the two denominators, the denominator printed in the chart, and keyboard access to the band nodes.
- Histogram: the share that came within 30 days is highlighted and labeled for the selected band.
- Text: the city's rules on re-inspection timing and on which card stays up (24 RCNY §23-03, §23-04), and the date of the city's guide.

**Milestone 3**, following the TA's Milestone 2 feedback: the window matches Q1, Q3, Q5 and Q6; missing follow-up is labeled by rules; the two denominators are kept apart; long waits are checked; the snapshot is recorded; the band choice updates the flow and the histogram together.

</details>

<details>
<summary>Sample of matched pairs (two per outcome)</summary>

```js
display(Inputs.table(pairs, {
  layout: "auto",
  rows: 20,
  header: {
    camis: "CAMIS",
    first_date: "First inspection",
    first_score: "First score",
    reinspection_date: "Re-inspection",
    reinspection_score: "Re-inspection score",
    grade_after_reinspection: "Card after re-inspection",
    days_to_reinspection: "Days",
    outcome: "Outcome"
  },
  format: {
    camis: String,
    first_date: (d) => d3.utcFormat("%Y-%m-%d")(d),
    reinspection_date: (d) => (d ? d3.utcFormat("%Y-%m-%d")(d) : "")
  }
}))
```

</details>

<div class="warning" label="AI Disclosure">
  I drafted this page and its first D3 charts for Milestone 3, then used Claude (Opus 5.5) to rewrite them into the linked recovery flow and the wait-time histogram, update the data script and edit the text. For Milestone 4, I used Claude (Opus 5.5) to restructure the page into an article section, add the overview bar and the denominator switch, redesign the charts' colors, labels and annotations, and draft the text from our results. See the README.
</div>

## D3 code

<details>
<summary>Show the D3 code for the three charts</summary>

```js echo
// Grade-card colors, shared with Q4: A blue, B green, C orange
const gradeColor = {A: "#2b59c3", B: "#3a9d5d", C: "#f29d38"};

// One bar for every first inspection in the window, split by how its cycle ended.
// The bracket above marks the cycles that reached the A range, the one below the first
// inspections that missed it (the ones the flow chart follows).
function cycleOverview(flow, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const sum = (outcome, bands = ["14-27", "28+"]) =>
    d3.sum(flow.filter((d) => bands.includes(d.first_band) && d.outcome === outcome), (d) => d.count);
  const all = d3.sum(flow, (d) => d.count);
  const missed = d3.sum(flow.filter((d) => d.first_band === "14-27" || d.first_band === "28+"), (d) => d.count);
  const id = `q7-hatch-${Math.random().toString(36).slice(2)}`;
  const parts = [
    {label: "A at the first inspection", n: sum("A at first inspection", ["0-13"]), fill: gradeColor.A},
    {label: "A range at the re-inspection", n: sum("A at re-inspection"), fill: `url(#${id})`, stroke: gradeColor.A},
    {label: "B range at the re-inspection", n: sum("B range at re-inspection"), fill: gradeColor.B},
    {label: "C range at the re-inspection", n: sum("C range at re-inspection"), fill: gradeColor.C}
  ];
  parts.push({label: "No scored re-inspection on file", n: missed - d3.sum(parts.slice(1), (p) => p.n), fill: "#c4c4c4"});
  let start = 0;
  for (const p of parts) {
    p.x0 = start;
    start += p.n;
  }
  const reachedA = parts[0].n + parts[1].n;

  const w = Math.max(560, Math.min(width, 960));
  const barY = 38, barH = 36, legendY = 132;
  const x = d3.scaleLinear([0, all], [0, w]);

  // Legend items wrap into rows
  let lx = 0, ly = legendY;
  for (const p of parts) {
    p.text = `${p.label}: ${fmt(p.n)} (${pct(p.n / all)})`;
    const itemW = 20 + p.text.length * 6.4 + 28;
    if (lx > 0 && lx + itemW > w) {
      lx = 0;
      ly += 22;
    }
    p.lx = lx;
    p.ly = ly;
    lx += itemW;
  }
  const h = ly + 10;

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  // Hatch for the A's earned only at the re-inspection (Q8 uses hatching for "needed another try" too)
  const pattern = svg.append("defs").append("pattern")
    .attr("id", id)
    .attr("width", 6)
    .attr("height", 6)
    .attr("patternUnits", "userSpaceOnUse")
    .attr("patternTransform", "rotate(45)");
  pattern.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#cbd7f3");
  pattern.append("line").attr("y2", 6).attr("stroke", gradeColor.A).attr("stroke-width", 3);

  // A square bracket from x0 to x1 at height y, with its ends pointing toward the bar
  const bracket = (x0, x1, y, toward) => svg.append("path")
    .attr("d", `M${x0 + 1},${y + toward * 6}V${y}H${x1 - 1}V${y + toward * 6}`)
    .attr("fill", "none")
    .attr("stroke", "currentColor")
    .attr("stroke-opacity", 0.6);

  bracket(x(0), x(reachedA), barY - 10, 1);
  svg.append("text").attr("x", x(0)).attr("y", barY - 16).attr("font-weight", 600)
    .text(`Reached the A range: ${fmt(reachedA)} (${pct(reachedA / all)}), and ${pct(parts[1].n / reachedA)} of these only at the re-inspection`);

  svg.append("g")
    .selectAll("rect")
    .data(parts)
    .join("rect")
    .attr("x", (p) => x(p.x0))
    .attr("y", barY)
    .attr("width", (p) => Math.max(0, x(p.n) - x(0)))
    .attr("height", barH)
    .attr("fill", (p) => p.fill)
    .attr("stroke", "var(--theme-background)")
    .append("title")
    .text((p) => `${p.label}: ${fmt(p.n)} first inspections, ${pct(p.n / all)} of ${fmt(all)}`);

  bracket(x(parts[1].x0), x(parts[1].x0 + missed), barY + barH + 10, -1);
  svg.append("text").attr("x", x(parts[1].x0 + missed)).attr("y", barY + barH + 30).attr("text-anchor", "end").attr("font-weight", 600)
    .text(`Missed the A at the first inspection: ${fmt(missed)} (${pct(missed / all)}), followed in the next chart`);

  const legend = svg.append("g")
    .selectAll("g")
    .data(parts)
    .join("g")
    .attr("transform", (p) => `translate(${p.lx},${p.ly})`);
  legend.append("rect").attr("y", -11).attr("width", 14).attr("height", 14).attr("fill", (p) => p.fill).attr("stroke", (p) => p.stroke ?? null);
  legend.append("text").attr("x", 20).text((p) => p.text);

  return svg.node();
}
```

```js echo
// Flow from the first-inspection band (left) to the re-inspection result (right).
// Both sides use one scale, so a flow is as wide where it leaves as where it arrives.
// Flows take their outcome's color. basis "scored" keeps only first inspections with a scored re-inspection.
function recoveryFlow(flow, {band, basis, width, onSelect}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const scoredOnly = basis === "scored";
  const bands = [
    {key: "14-27", label: "14–27", fill: "#9aa0ab"},
    {key: "28+", label: "28+", fill: "#5c6270"}
  ];
  const outcomes = [
    {key: "A at re-inspection", label: "A range (0–13)", color: gradeColor.A, scored: true},
    {key: "B range at re-inspection", label: "B range (14–27)", color: gradeColor.B, scored: true},
    {key: "C range at re-inspection", label: "C range (28+)", color: gradeColor.C, scored: true},
    {key: "Re-inspected, no score", label: "Re-inspected, no score", color: "#8f8f8f"},
    {key: "Next cycle began, no re-inspection on file", label: "Next cycle began first", color: "#a3a3a3"},
    {key: "No re-inspection on file, first inspection within 365 days of the end of follow-up", label: "Recent first inspection (last 365 days)", color: "#bdbdbd"},
    {key: "No re-inspection on file, first inspection more than 365 days before the end of follow-up", label: "Older first inspection", color: "#d4d4d4"}
  ];
  const count = (b, o) => flow.find((d) => d.first_band === b.key && d.outcome === o.key)?.count ?? 0;
  const used = outcomes.filter((o) => o.scored || !scoredOnly);
  for (const b of bands) b.total = d3.sum(used, (o) => count(b, o));
  for (const o of used) o.total = d3.sum(bands, (b) => count(b, o));
  const shown = used.filter((o) => o.total > 0);
  const total = d3.sum(bands, (b) => b.total);
  const selected = bands.find((b) => b.label === band);
  const firstGray = shown.find((o) => !o.scored);

  const w = Math.max(640, Math.min(width, 960));
  const h = 540, top = 62, bottom = 14, left = 200, right = 290, nodeW = 14, gap = 14, bandGap = 28;
  const groupGap = firstGray ? 46 : 0;   // room for the heading of the gray group
  const xL = left, xR = w - right - nodeW;
  const k = (h - top - bottom - gap * (shown.length - 1) - groupGap) / total;   // pixels per first inspection

  let y = top;
  for (const o of shown) {
    if (o === firstGray) y += groupGap;
    o.y = y;
    o.h = o.total * k;
    y += o.h + gap;
  }
  y = top + (h - top - bottom - (total * k + bandGap)) / 2;
  for (const b of bands) {
    b.y = y;
    b.h = b.total * k;
    y += b.h + bandGap;
  }

  // Flows leave each band in outcome order and arrive at each outcome 14–27 first
  const links = [];
  for (const b of bands) {
    let y0 = b.y;
    for (const o of shown) {
      const n = count(b, o);
      if (!n) continue;
      links.push({b, o, n, y0});
      y0 += n * k;
    }
  }
  const arrive = new Map(shown.map((o) => [o, o.y]));
  for (const l of links) {
    l.y1 = arrive.get(l.o);
    arrive.set(l.o, l.y1 + l.n * k);
  }
  const ribbon = (l) => {
    const xa = xL + nodeW, xb = xR, xm = (xa + xb) / 2, t = l.n * k;
    return `M${xa},${l.y0}C${xm},${l.y0} ${xm},${l.y1} ${xb},${l.y1}` +
      `L${xb},${l.y1 + t}C${xm},${l.y1 + t} ${xm},${l.y0 + t} ${xa},${l.y0 + t}Z`;
  };

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  // Column headings, and the denominator in use
  svg.append("text").attr("x", xL + nodeW).attr("y", 16).attr("text-anchor", "end").attr("font-weight", 600).text("First inspection");
  svg.append("text").attr("x", xR).attr("y", 16).attr("font-weight", 600).text("Re-inspection result");
  svg.append("text").attr("x", (xL + nodeW + xR) / 2).attr("y", 40).attr("text-anchor", "middle").attr("fill-opacity", 0.75)
    .text(scoredOnly ? `Shares of the ${fmt(total)} with a scored re-inspection` : `Shares of all ${fmt(total)} first inspections that missed the A`);

  svg.append("g")
    .selectAll("path")
    .data(links)
    .join("path")
    .attr("d", ribbon)
    .attr("fill", (l) => l.o.color)
    .attr("fill-opacity", (l) => (!selected ? 0.5 : l.b === selected ? 0.85 : 0.1))
    .append("title")
    .text((l) => `First score ${l.b.label} → ${l.o.label}: ${fmt(l.n)} first inspections, ${pct(l.n / l.b.total)} of the band`);

  svg.append("g")
    .selectAll("rect")
    .data(shown)
    .join("rect")
    .attr("x", xR)
    .attr("y", (o) => o.y)
    .attr("width", nodeW)
    .attr("height", (o) => Math.max(1, o.h))
    .attr("fill", (o) => o.color)
    .append("title")
    .text((o) => `${o.label}: ${fmt(o.total)} first inspections, ${pct(o.total / total)} of ${fmt(total)}`);

  if (firstGray) {
    svg.append("text").attr("x", xR).attr("y", firstGray.y - 32).attr("font-weight", 600).text("No scored re-inspection on file");
    svg.append("text").attr("x", xR).attr("y", firstGray.y - 17).attr("fill-opacity", 0.7).attr("font-style", "italic")
      .text("labels name a rule, not a known outcome");
  }

  // Spread the outcome labels so small nodes don't overlap, and keep gray labels below their heading
  const minGap = 32;
  let last = -Infinity;
  for (const o of shown) {
    const floor = o === firstGray ? Math.max(last + minGap, o.y + 12) : last + minGap;
    last = o.ly = Math.max(o.y + o.h / 2, floor);
  }
  for (let i = shown.length - 1; i >= 0; i--) {
    shown[i].ly = Math.min(shown[i].ly, i === shown.length - 1 ? h - 18 : shown[i + 1].ly - minGap);
  }
  const detail = (o) => selected
    ? `${fmt(count(selected, o))} · ${pct(count(selected, o) / selected.total)} of the ${selected.label} band`
    : `${fmt(o.total)} · 14–27: ${pct(count(bands[0], o) / bands[0].total)} · 28+: ${pct(count(bands[1], o) / bands[1].total)}`;
  const labels = svg.append("g").selectAll("g").data(shown).join("g");
  labels.append("path")
    .attr("d", (o) => `M${xR + nodeW + 2},${o.y + o.h / 2}L${xR + nodeW + 8},${o.ly}`)
    .attr("stroke", "currentColor")
    .attr("stroke-opacity", 0.35);
  labels.append("text").attr("x", xR + nodeW + 12).attr("y", (o) => o.ly - 3).attr("font-weight", 600).text((o) => o.label);
  labels.append("text").attr("x", xR + nodeW + 12).attr("y", (o) => o.ly + 13).attr("fill-opacity", 0.8).text(detail);

  // Band nodes: click (or Enter) to follow one, again to show both
  const toggle = (b) => onSelect(b === selected ? "Both bands" : b.label);
  const bandNodes = svg.append("g")
    .selectAll("g")
    .data(bands)
    .join("g")
    .attr("tabindex", 0)
    .attr("role", "button")
    .attr("aria-label", (b) => `Follow first score ${b.label}`)
    .style("cursor", "pointer")
    .on("click", (event, b) => toggle(b))
    .on("keydown", (event, b) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        toggle(b);
      }
    });
  bandNodes.append("title").text("Click to follow this band, click again to show both");
  bandNodes.append("rect").attr("width", xL + nodeW).attr("y", (b) => b.y).attr("height", (b) => b.h).attr("fill", "transparent");
  bandNodes.append("rect")
    .attr("x", xL)
    .attr("y", (b) => b.y)
    .attr("width", nodeW)
    .attr("height", (b) => b.h)
    .attr("fill", (b) => b.fill)
    .attr("stroke", (b) => (b === selected ? "currentColor" : null))
    .attr("stroke-width", 2);
  bandNodes.append("text")
    .attr("x", xL - 10)
    .attr("y", (b) => b.y + b.h / 2 - 4)
    .attr("text-anchor", "end")
    .attr("font-weight", (b) => (b === selected ? 800 : 600))
    .text((b) => `First score ${b.label}`);
  bandNodes.append("text")
    .attr("x", xL - 10)
    .attr("y", (b) => b.y + b.h / 2 + 12)
    .attr("text-anchor", "end")
    .text((b) => `${fmt(b.total)} ${scoredOnly ? "scored re-inspections" : "first inspections"}`);

  return svg.node();
}
```

```js echo
// Days to re-inspection for the selected band. Bars are shares of that band's re-inspections on
// one fixed axis, so switching bands changes the bars, the count, the 30-day share and the median together.
function waitHistogram(days, q7, {band, width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const groups = {
    "Both bands": {column: "count", label: "a first score of 14 or more", median: q7.median_days_to_reinspection},
    "14–27": {column: "count_14_27", label: "a first score of 14–27", median: q7.median_days_14_27},
    "28+": {column: "count_28_plus", label: "a first score of 28+", median: q7.median_days_28_plus}
  };
  const g = groups[band];
  const total = (column) => d3.sum(days, (d) => d[column]);
  const n = total(g.column);
  const soon = days[0][g.column] / n;   // the 0–29 bin: re-inspected within 30 days
  const yMax = d3.max(Object.values(groups), (gr) => d3.max(days, (d) => d[gr.column] / total(gr.column)));

  const w = Math.max(560, Math.min(width, 960));
  const h = 380, m = {top: 72, right: 24, bottom: 46, left: 56};
  const x = d3.scaleLinear([0, 30 * days.length], [m.left, w - m.right]);
  const y = d3.scaleLinear([0, yMax], [h - m.bottom, m.top]).nice();

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  svg.append("text").attr("x", m.left).attr("y", 16).attr("font-weight", 600)
    .text(`Days to re-inspection: ${fmt(n)} re-inspections after ${g.label}`);

  svg.append("g")
    .selectAll("rect")
    .data(days)
    .join("rect")
    .attr("x", (d, i) => x(i * 30) + 1)
    .attr("width", x(30) - x(0) - 2)
    .attr("y", (d) => y(d[g.column] / n))
    .attr("height", (d) => y(0) - y(d[g.column] / n))
    .attr("fill", (d, i) => (i === 0 ? "var(--color-accent)" : "#a7adb8"))
    .append("title")
    .text((d) => `${d.days} days: ${fmt(d[g.column])} re-inspections, ${pct(d[g.column] / n)} of ${fmt(n)}`);

  // The guide's 30 days, with the share that came that soon, and the group's median
  const rule = (day, dash, textY) => svg.append("line")
    .attr("x1", x(day))
    .attr("x2", x(day))
    .attr("y1", textY + 5)
    .attr("y2", h - m.bottom)
    .attr("stroke", "currentColor")
    .attr("stroke-dasharray", dash);
  rule(30, "5,4", 38);
  const guide = svg.append("text").attr("x", x(30) + 5).attr("y", 38);
  guide.append("tspan").text("30 days, the city guide’s “typically within a month”: ");
  guide.append("tspan").attr("fill", "var(--color-accent)").attr("font-weight", 700).text(`${pct(soon)} came this soon`);
  rule(g.median, "2,3", 56);
  svg.append("text").attr("x", x(g.median) + 5).attr("y", 56).text(`median ${g.median} days`);

  svg.append("g")
    .attr("transform", `translate(0,${h - m.bottom})`)
    .call(d3.axisBottom(x).tickValues(d3.range(0, 30 * days.length, 60)).tickFormat((v) => (v >= 360 ? "360+" : v)))
    .call((a) => a.append("text").attr("x", w - m.right).attr("y", 36).attr("fill", "currentColor").attr("text-anchor", "end")
      .text("days from the first inspection to the re-inspection (30-day bins) →"));
  svg.append("g")
    .attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5, "%"))
    .call((a) => a.select(".domain").remove())
    .call((a) => a.append("text").attr("transform", "rotate(-90)").attr("x", -(m.top + h - m.bottom) / 2).attr("y", -42).attr("fill", "currentColor")
      .attr("text-anchor", "middle").text("share of re-inspections"));

  return svg.node();
}

// Clicking a band in the flow sets the radio buttons, which redraws the flow and the histogram
function selectBand(value) {
  bandInput.value = value;
  bandInput.dispatchEvent(new Event("input", {bubbles: true}));
}
```

</details>

The processed tables and the sketch submitted for Milestone 2 are kept unchanged at [Milestone 2 · Q7](../milestone-2/question-7). The Milestone 3 version of this page is kept at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions/question-7.md).

<style>
.q7-caption {
  font-size: 14px;
  color: var(--theme-foreground-muted);
}
</style>
