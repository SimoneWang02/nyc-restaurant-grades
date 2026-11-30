---
title: 7. Recovering from a missed A
---

# Do restaurants that miss an A on the first inspection recover at the re-inspection?

A first inspection that scores 14 or more doesn't give a letter grade. The restaurant gets a second, unannounced visit, the re-inspection, and that visit's score sets the grade (a restaurant that scores 14 or more there can post a "Grade Pending" card until its hearing). This page follows every first inspection that missed an A to its re-inspection: how often the restaurant reaches the A range (0–13 points), how that differs between a B-range start (14–27) and a C-range start (28+), and how long the re-inspection takes.

```js
const flow = FileAttachment("/data/q7-flow.csv").csv({typed: true});
const days = FileAttachment("/data/q7-days.csv").csv({typed: true});
const pairs = FileAttachment("/data/q7-pairs-sample.csv").csv({typed: true});
const q7 = FileAttachment("/data/q7-summary.json").json();
```

```js
const fmt = d3.format(",");
const pct = d3.format(".1%");
const flowCount = (band, outcome) => flow.find((d) => d.first_band === band && d.outcome === outcome)?.count ?? 0;
const bandShare = (band, outcome) => flow.find((d) => d.first_band === band && d.outcome === outcome)?.share_of_band ?? 0;
const scoredShare = (band) => {
  const [a, b, c] = ["A at re-inspection", "B range at re-inspection", "C range at re-inspection"].map((o) => flowCount(band, o));
  return a / (a + b + c);
};
const snapshotDate = q7.snapshot?.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "2026-11-02";
```

## From first score to re-inspection result

```js
const bandInput = Inputs.radio(["Both bands", "14–27", "28+"], {label: "First-inspection score", value: "Both bands"});
const band = view(bandInput);
```

```js
display(recoveryFlow(flow, {band, width, onSelect: selectBand}));
```

First inspections from ${q7.window_start} to ${q7.window_end}, the same window as Q1, Q3, Q5 and Q6. Each band's height is the number of first inspections. Click a band on the left, or use the buttons above, to follow it: its flows stay dark, the labels on the right switch to its shares, and the histogram below switches with it. Hover a flow or an outcome for its count. Gray outcomes have no scored re-inspection on file; their labels name the rule that applies, not what actually happened to the restaurant.

## How long the re-inspection took

```js
display(waitHistogram(days, q7, {band, width}));
```

Re-inspections in 30-day bins, as a share of the selected group's re-inspections so both bands use the same axis; the title gives the count. The dashed line marks 30 days, the city guide's "typically within a month". The dotted line marks the selected group's median. Hover a bar for its count.

<div class="warning" label="AI Disclosure">
  I drafted this page and its first D3 charts, then used Claude to rewrite them into the linked recovery flow and the wait-time histogram, update the data script and edit the text. See the README.
</div>

## What it shows

```js
const cHeading = scoredShare("28+") < scoredShare("14-27")
  ? "A C-range start reaches the A range less often."
  : "Both starts reach the A range about as often.";
const months = Math.round(q7.median_days_to_reinspection / 30.4);
const closureNote = q7.share_long_waits_with_closure < 0.05 ? ", so closures explain few of them" : "";
```

- **Two denominators for recovery.** Of the ${fmt(q7.n_missed_a)} first inspections that scored 14 or more, ${fmt(q7.n_a_at_reinspection)} (${pct(q7.share_a_at_reinspection)}) reached the A range at the re-inspection. That share counts every first inspection, including those with no re-inspection on file. Among the ${fmt(q7.n_scored_reinspections)} with a scored re-inspection, ${pct(q7.share_recovered_of_reinspected)} reached the A range.
- **${cHeading}** ${pct(bandShare("14-27", "A at re-inspection"))} of the first inspections that scored 14–27 reached the A range at the re-inspection, against ${pct(bandShare("28+", "A at re-inspection"))} of those that scored 28 or more. Among first inspections with a scored re-inspection, the shares are ${pct(scoredShare("14-27"))} and ${pct(scoredShare("28+"))}.
- **Missing follow-up stays visible.** ${fmt(q7.n_recent_no_reinspection)} first inspections (${pct(q7.share_recent_no_reinspection)}) have no re-inspection on file and fall within ${q7.follow_up_days} days of the end of follow-up, so one may still come. For ${fmt(q7.n_next_cycle_no_reinspection)}, the restaurant's next first inspection came before any re-inspection, and ${fmt(q7.n_older_no_reinspection)} older ones have none on file. These labels are rules applied to the records, not known outcomes.
- **Re-inspections usually come months later.** The median wait was ${q7.median_days_to_reinspection} days, about ${months} months (${q7.median_days_14_27} days after a 14–27 start, ${q7.median_days_28_plus} after a 28+ start). Only ${pct(q7.share_reinspected_under_30_days)} came within 30 days, although the city's guide says the inspector returns "typically within a month" ([How We Score and Grade](https://www.nyc.gov/assets/doh/downloads/pdf/rii/how-we-score-grade.pdf)).
- **Checking the long waits.** ${fmt(q7.n_long_waits)} re-inspections (${pct(q7.share_long_waits)}) came more than ${q7.long_wait_days} days after the first inspection, and ${pct(q7.share_long_waits_with_closure)} of those had a closure in between${closureNote}. The ${fmt(q7.n_waits_with_closure)} cycles with a closure had a median wait of ${q7.median_days_with_closure} days, against ${q7.median_days_without_closure} days for cycles without one. Waits only count re-inspections on file by the end of follow-up, so recent first inspections can only add short waits; among first inspections at least a year before the end of follow-up, the median wait is ${q7.median_days_followed_a_year} days.
- **Who is missing, and what the data can't show.** The file keeps only restaurants that are active at the snapshot, with about three years of inspections. A restaurant that closed for good after a bad first inspection isn't in it, which probably makes recovery look more common than it is. The data show how often restaurants reach the A range, not why.

## How the data were prepared

- **Unit of observation:** one first inspection (`Cycle Inspection / Initial Inspection`) from ${q7.window_start} to ${q7.window_end} that scored 14 or more, paired with the same restaurant's next `Cycle Inspection / Re-inspection` if that comes before the restaurant's next first inspection. The ${fmt(q7.n_first_inspections_before_window)} first inspections before ${q7.window_start} are left out.
- **Cycle boundaries:** a re-inspection after the restaurant's next first inspection belongs to that later cycle; ${fmt(q7.n_moved_to_later_cycle)} matches were moved this way. Of the ${fmt(q7.n_reinspections_in_window)} re-inspections in the window, ${fmt(q7.n_unpaired_reinspections)} have no first inspection in the window to pair with, for example because their first inspection came before ${q7.window_start}.
- **Bands and outcomes:** the first-inspection score puts each visit in the 14–27 band (a B if it were graded on the spot) or the 28+ band (a C). The outcome is the band of the re-inspection score: 0–13 (A range), 14–27 or 28+. We use score bands rather than the posted card, because a restaurant that scores 14 or more at the re-inspection can post "Grade Pending" until its hearing. "Re-inspected, no score" (${fmt(q7.n_reinspected_no_score)} here) means a re-inspection is on file without a score.
- **No re-inspection on file:** three rules, checked in this order. The restaurant's next first inspection came first ("next cycle began"). Otherwise, the first inspection is within ${q7.follow_up_days} days of the end of follow-up ("recent first inspection"). Otherwise, "older first inspection".
- **Snapshot and end of follow-up:** the ${snapshotDate} download; follow-up ends at its latest inspection, ${q7.last_inspection_date}, the same date as Q8.
- **Waits:** days from the first inspection to the paired re-inspection. The ${fmt(q7.n_reinspected_after_a)} re-inspections that followed a first score of 0–13 are left out. A closure counts as "in between" if the restaurant had an inspection that closed it from the first inspection up to the day before the re-inspection.
- **Script:** `scripts/question-specific/question-7.py` writes `q7-flow.csv`, `q7-days.csv`, `q7-pairs-sample.csv` and `q7-summary.json` to `src/data/`.

## Changes since Milestone 2

These follow the TA's Milestone 2 feedback. The Milestone 2 page is kept unchanged (link at the bottom).

- **Window:** Q7 now uses first inspections from ${q7.window_start} to ${q7.window_end}, like Q1, Q3, Q5 and Q6, so its counts differ slightly from Milestone 2.
- **Missing follow-up as rules:** a first inspection followed by the restaurant's next first inspection no longer counts as "awaiting", however recent it is, and the labels name the rule that applies.
- **Two denominators:** the share of all missed-A first inspections and the share among scored re-inspections are given separately, overall and per band.
- **Long waits checked:** closures during the cycle, a median for first inspections followed for at least a year, and the cycle-boundary counts are reported next to the comparison with the city's guide.
- **Snapshot recorded:** the summary file stores the raw file's name and the window.
- **D3:** the flow and the histogram are linked: choosing a band updates the flow, the histogram, its count and its median together.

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

## D3 code

<details>
<summary>Show the D3 code for both charts</summary>

```js
import {recoveryFlow, waitHistogram} from "../components/q7.js";

// Clicking a band in the flow sets the radio buttons, which redraws both charts
function selectBand(value) {
  bandInput.value = value;
  bandInput.dispatchEvent(new Event("input", {bubbles: true}));
}
```


</details>

The processed tables and the sketch submitted for Milestone 2 are kept unchanged at [Milestone 2 · Q7](../milestone-2/question-7).
