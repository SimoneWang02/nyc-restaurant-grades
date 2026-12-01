---
title: 1. Earning an A
---

# How does a restaurant earn its A, and how are first-inspection scores distributed?

Every violation adds points, and a score of 0 to 13 earns an A. This page shows how scores are spread out at first inspections, the routine unannounced visit that starts each inspection cycle, with the A cutoff marked.

## Data Transformation

**Goal:** Get an array of scores, each with their number of matching inspections.

1. Get `inspections` table, which has one row per inspection. The raw file has one row per violation and repeats the score on each of them, so counting raw rows would count an inspection once for every violation. Keep only first inspections by matching the `inspection_type` to "Cycle Inspection / Initial Inspection"
2. Keep only first inspections from ${q1.start} to ${q1.end}, the same window as Q5 and Q6. The file keeps about three years, so the ${d3.format(",")(q1.older_left_out)} older first inspections are leftovers rather than a fair sample of their years
3. Group inspections by attribute `score` to get the count for each score
4. Fill in any score that has no inspection associated, this is important because many scores have no count and cause the charts to skip their bars. (e.g. Score 1 has 0 matches)
5. Save the numbers quoted on this page (window, snapshot, counts at 12, 13 and 14) to `q1-summary.json`, so the text updates with the data

**Changes since earlier milestones:** the proposal reported 215 first inspections at 14. Milestone 2 counted one row per inspection over all years and found 4,784 at 13 and 210 at 14. Limiting the inspections to the window above gives ${d3.format(",")(q1.count_13)} at 13 and ${d3.format(",")(q1.count_14)} at 14 in the ${q1.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot.

```js
const scores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
const q1 = FileAttachment("/data/q1-summary.json").json();
```

## Inspections by Score

```js
display(Inputs.table(scores, {
  layout: "auto",
  header: {score: "Score", count: "First inspections"}
}))
```

<div class="process">

## Chart Sketch
A bar chart with x-axis representing the scores from 0 to 157 (apparently one restaurant has a score of 157) and a y-axis representing the number of inspections matching the scores. A dashed line between 13 and 14 marks the A cutoff. Hovering a bar shows the count.

![Q1 sketch](../images/q1-sketch.jpeg)

<div class="note">
    <ul>
        <li>Why no restaurant has score equal to 1? Because each violation adds a certain score, and even the "lowest" violation is not worth 1.</li>
        <li>Why do so many first inspections score 13 and so few score 14? 13 is the highest score that still gets an A. With 14 or more, the restaurant does not get an A on that visit and has to be inspected again. The data show the drop but not its cause. Others have pointed to:
            <ul>
                <li>Room for judgment: each violation has a minimum number of points, and the inspector adds more depending on how serious it is (<a href="https://www.nyc.gov/assets/doh/downloads/pdf/rii/restaurant-grading-faq.pdf">NYC Health</a>).</li>
                <li>Inspectors going easy on the last violation that would push a restaurant past 13 (<a href="https://www.barfblog.com/2014/02/are-nyc-health-inspectors-inflating-restaurant-grades/">Wellington, 2014</a>).</li>
                <li>Inspectors adjusting scores near grade cutoffs in Los Angeles (<a href="https://econpapers.repec.org/RePEc:eee:jeborg:v:172:y:2020:i:c:p:292-313">Makofske, 2020</a>).</li>
            </ul>
            None of these prove that this is why the drop happens in New York.
        </li>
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

## D3 Chart (made by Claude)
```js
display(scoreHistogramBrush(scores, {width, q1}));
```

<p class="q1-caption">Routine first inspections (Cycle Inspection / Initial Inspection) from ${q1.start} to ${q1.end}, n = ${d3.format(",")(q1.inspections)}, from the ${q1.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot. The city's file keeps about three years of inspections, so 2023 is only partly covered.</p>

- The top chart shows one bar per score. It starts at 0 to 50, so the cutoff is easy to see.
- The strip below shows every score up to ${q1.max_score}. Drag across it to choose which scores the top chart shows, or drag the gray box to move along. The y-axis of the top chart adjusts to the scores shown, so the high scores stay readable.
- The buttons jump back to the cutoff view or to all scores.
- Hover a bar to see its count and its share of all first inspections.

<div class="warning" label="AI Disclosure">
  I asked Claude (Opus 5.5) to make this chart as a reference for mine. Claude wrote its code (the overview brush, the cutoff line and labels, the tooltip and the view buttons).
</div>


## What It Shows

```js
// Numbers quoted below, computed from the score counts (A: 0 to 13, B: 14 to 27, C: 28 or more)
const countOf = new Map(scores.map(d => [d.score, d.count]));
const mostCommon = d3.greatest(scores, d => d.count);
const shareCRange = d3.sum(scores.filter(d => d.score >= 28), d => d.count) / q1.inspections;
```

- **Most first inspections are in the A range:** ${d3.format(".0%")(q1.share_a_range)} of the ${d3.format(",")(q1.inspections)} first inspections score 13 or less. The most common score is ${mostCommon.score} (${d3.format(",")(mostCommon.count)} first inspections).
- **A sharp drop at the cutoff:** ${d3.format(",")(q1.count_13)} first inspections score 13, the last A score, but only ${d3.format(",")(q1.count_14)} score 14, the first score that misses an A: 13 is about ${Math.round(q1.count_13 / q1.count_14)} times as common as 14. After 14 the counts climb back up (15: ${d3.format(",")(countOf.get(15))}, 16: ${d3.format(",")(countOf.get(16))}), so 14 is a dip, not the start of a smooth decline. The data show the drop but not its cause (see the notes under the sketch).
- **A long tail:** ${d3.format(".0%")(shareCRange)} of first inspections score 28 or more, the C range, and the highest score is ${q1.max_score}. A first inspection that misses an A doesn't get a letter yet: the restaurant is inspected again (Q7 follows what happens next).

<link rel="stylesheet" href="../components/q1.css">
