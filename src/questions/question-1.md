---
title: 1. Earning an A
---

# How does a restaurant earn its A, and how are first-inspection scores distributed?

Every violation adds points, and a score of 0 to 13 earns an A. Most first inspections, the routine unannounced visits that start each inspection cycle, make it. But look at where the scores pile up: right at the edge of the cutoff.

```js
const scores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
const q1 = FileAttachment("/data/q1-summary.json").json();
```

<div class="process">

## Data Transformation

**Goal:** Get an array of scores, each with their number of matching inspections.

1. Get `inspections` table, which has one row per inspection. The raw file has one row per violation and repeats the score on each of them, so counting raw rows would count an inspection once for every violation. Keep only first inspections by matching the `inspection_type` to "Cycle Inspection / Initial Inspection"
2. Keep only first inspections from ${q1.start} to ${q1.end}, the same window as Q5 and Q6. The file keeps about three years, so the ${d3.format(",")(q1.older_left_out)} older first inspections are leftovers rather than a fair sample of their years
3. Group inspections by attribute `score` to get the count for each score
4. Fill in any score that has no inspection associated, this is important because many scores have no count and cause the charts to skip their bars. (e.g. Score 1 has 0 matches)
5. Save the numbers quoted on this page (window, snapshot, counts at 12, 13 and 14) to `q1-summary.json`, so the text updates with the data

**Changes in earlier milestones:** the proposal reported 215 first inspections at 14. Milestone 2 counted one row per inspection over all years and found 4,784 at 13 and 210 at 14. Limiting the inspections to the window above gives ${d3.format(",")(q1.count_13)} at 13 and ${d3.format(",")(q1.count_14)} at 14 in the ${q1.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot.

## Inspections by Score

```js
display(Inputs.table(scores, {
  layout: "auto",
  header: {score: "Score", count: "First inspections"}
}))
```

## Chart Sketch
A bar chart with x-axis representing the scores from 0 to 157 (apparently one restaurant has a score of 157) and a y-axis representing the number of inspections matching the scores. A dashed line between 13 and 14 marks the A cutoff. Hovering a bar shows the count.

![Q1 sketch](../images/q1-sketch.jpeg)

<div class="note">
    <ul>
        <li>Why no restaurant has score equal to 1? Because each violation adds a certain score, and even the "lowest" violation is not worth 1.</li>
        <li>Why do so many first inspections score 13 and so few score 14? See "Why the Drop at 14?" below the chart.</li>
    </ul>
</div>

## D3 Chart (made by me)

```js
display(scoreHistogram(scores, {width, q1}));
```

<div class="warning" label="Made by me">
  I wrote this chart from scratch myself, as a first D3 version. It is more basic than the one below: it shows every score from 0 to the highest on one axis, so the x-axis labels overlap, and there is no cutoff line yet.
</div>

```js
import {scoreHistogram, scoreHistogramBrush} from "../components/q1.js";
```

</div>

<div class="process">

## D3 Chart (made by Claude)

</div>

```js
display(scoreHistogramBrush(scores, {width, q1}));
```

<p class="q1-caption">${d3.format(",")(q1.inspections)} routine first inspections ("Cycle Inspection / Initial Inspection") from ${q1.start} to ${q1.end}, from the ${q1.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot. The city's file keeps about three years of inspections, so the first year is only partly covered.</p>

The top chart opens on scores 0 to 50 with the A cutoff marked. Bars past the cutoff get no letter at that visit: green ones would be a B and orange ones a C. Drag across the strip below it to see other scores, or use the buttons to jump back to the cutoff or to all scores. The y-axis rescales to the scores shown, so the high scores stay readable. Hover a bar for its count and its share of all first inspections.

## What It Shows

```js
// Numbers quoted below, computed from the score counts (A: 0 to 13, B: 14 to 27, C: 28 or more)
const countOf = new Map(scores.map(d => [d.score, d.count]));
const mostCommon = d3.greatest(scores, d => d.count);
const shareCRange = d3.sum(scores.filter(d => d.score >= 28), d => d.count) / q1.inspections;
const topRestaurant = q1.max_score_restaurant;
```

- **Most first inspections are in the A range:** ${d3.format(".0%")(q1.share_a_range)} of the ${d3.format(",")(q1.inspections)} first inspections score 13 or less. The most common score is ${mostCommon.score} (${d3.format(",")(mostCommon.count)} first inspections).
- **A sharp drop at the cutoff:** ${d3.format(",")(q1.count_13)} first inspections score 13, the last A score, but only ${d3.format(",")(q1.count_14)} score 14, the first score that misses an A: 13 is about ${Math.round(q1.count_13 / q1.count_14)} times as common as 14. After 14 the counts climb back up (15: ${d3.format(",")(countOf.get(15))}, 16: ${d3.format(",")(countOf.get(16))}), so 14 is a dip, not the start of a smooth decline.
- **A long tail:** ${d3.format(".0%")(shareCRange)} of first inspections score 28 or more, which would be a C if graded, and the highest score is ${q1.max_score}. A first inspection that misses an A doesn't get a letter yet: the restaurant is inspected again ([Q7](./question-7) follows what happens next).

<div class="tip" label="Fun fact">
  The highest first-inspection score, ${q1.max_score}, went to ${topRestaurant.name} at ${topRestaurant.building} ${topRestaurant.street}, ${topRestaurant.boro}, on ${topRestaurant.date}: ${topRestaurant.violations} violations in one visit${topRestaurant.closed ? ", and the Health Department closed it that day" : ""}.${topRestaurant.next ? ` It ${topRestaurant.closed ? "reopened" : "was inspected again"} on ${topRestaurant.next.date}, with a score of ${topRestaurant.next.score}.` : ""} A score belongs to one visit, not to the restaurant for good.
</div>

## Why the Drop at 14?

The data show the drop but not its cause. Others have pointed to:

- **Room for judgment:** each violation has a minimum number of points, and the inspector adds more depending on how serious it is ([NYC Health](https://www.nyc.gov/assets/doh/downloads/pdf/rii/restaurant-grading-faq.pdf)).
- **Going easy on the last violation:** inspectors may go easy on the violation that would push a restaurant past 13 ([Wellington, 2014](https://www.barfblog.com/2014/02/are-nyc-health-inspectors-inflating-restaurant-grades/)).
- **The same pattern elsewhere:** inspectors adjusted scores near grade cutoffs in Los Angeles ([Makofske, 2020](https://econpapers.repec.org/RePEc:eee:jeborg:v:172:y:2020:i:c:p:292-313)).

## Answer

A restaurant earns its A by scoring 13 or less, either at its first inspection or, if it misses, at the re-inspection that follows. Most first inspections already land in the A range (${d3.format(".0%")(q1.share_a_range)}). But the scores don't fall off smoothly. They pile up just below the cutoff, drop sharply from 13 to 14, then climb back and trail off into a long tail. The data show the drop at the cutoff but not why it happens.

<div class="article-note">

---

Turn off **Article Mode** in the sidebar to see how this page was made: the data steps, the sketch and any drafts, the changes since Milestone 3 and the AI disclosure. Each team member's AI use is also on the [AI Disclosure](../ai-disclosure) page.

</div>

<div class="process">

## Changes Since Milestone 3

The data are the same as in Milestone 3, and the Milestone 3 feedback had no changes for this question. The chart and the page changed: the bars are now colored by the A, B and C ranges in the team's grade-card colors, and a second line marks where the C range starts. The page now reads as an article: the chart and its findings come first, and the explanation of the drop at 14 moved from the sketch notes into the page. The chart now states its finding in the title, tells readers that a lower score is better, has larger labels, and gives screen readers a one-sentence summary. The data steps, the score table, the chart sketch, my first D3 draft, this section and the AI disclosure are hidden in Article Mode.

<div class="warning" label="AI Disclosure">
  I asked Claude (Opus 5.5) to make this chart as a reference for mine. Claude wrote its code (the overview brush, the cutoff line and labels, the tooltip and the view buttons). For Milestone 4, Claude also reorganized this page into an article and drafted the "Why the Drop at 14?", "Answer" and "Changes Since Milestone 3" sections, which I reviewed and edited. A Claude subagent reviewed the chart, and Claude made the fixes I chose: the title, the x-axis label, the label sizes and the screen-reader summary. A second review led to more fixes: whole-number y-axis ticks, the tooltip wording and touch behavior, readable cutoff labels, a clearer overview strip and view buttons that show the current view.
</div>

</div>

<link rel="stylesheet" href="../components/q1.css">
