---
title: 7. Recovering from a Missed A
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
  I drafted this page and its first D3 charts for Milestone 3, then used Claude (Opus 5.5) to rewrite them into the linked recovery flow and the wait-time histogram, update the data script and edit the text. For Milestone 4, I used Claude (Opus 5.5) to restructure the page into an article section, add the overview bar and the denominator switch, redesign the charts' colors, labels and annotations, and draft the text from our results. See the <a href="../ai-disclosure">AI Disclosure</a> page.
</div>


The D3 code for the three charts is in [`src/components/q7.js`](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/main/src/components/q7.js).

```js
import {cycleOverview, recoveryFlow, waitHistogram} from "../components/q7.js";

// Clicking a band in the flow sets the radio buttons, which redraws the flow and the histogram
function selectBand(value) {
  bandInput.value = value;
  bandInput.dispatchEvent(new Event("input", {bubbles: true}));
}
```

The processed tables and the sketch submitted for Milestone 2 are kept unchanged at [Milestone 2 · Q7](../milestone-2/question-7). The Milestone 3 version of this page is kept at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions/question-7.md).

<style>
.q7-caption {
  font-size: 14px;
  color: var(--theme-foreground-muted);
}
</style>
