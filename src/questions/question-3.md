---
title: 3. Scores by Cuisine
---

# How much do scores differ by cuisine?

[Q2](./question-2) found that neighborhoods differ, and so does their mix of cuisines. So, back to first-inspection scores, as in [Q1](./question-1): do some cuisines do better than others? Line up every cuisine's first-inspection scores (the routine unannounced visit that starts each inspection cycle), and the medians differ by several points. But the scores inside each cuisine spread even wider.

```js
const cuisines = FileAttachment("/data/q3-cuisines.csv").csv({typed: true});
const q3 = FileAttachment("/data/q3-summary.json").json();
const format = d3.format(",");
```

<div class="process">

## Data Transformation

**Goal:** For each cuisine with at least ${q3.min_count} first inspections, get the numbers needed for a box plot of first-inspection scores: the number of inspections and restaurants, the quartiles, the whiskers and the outliers past them.

1. Get the `inspections` table and keep only first inspections ("Cycle Inspection / Initial Inspection") from ${q3.start} to ${q3.end} that have a score, the same inspections as Q1 (${format(q3.inspections_in_window)})
2. Join with the `restaurants` table on `camis` to get each restaurant's `cuisine_description`. Keep only `restaurants` with a non-empty `cuisine_description` (${format(q3.no_cuisine_left_out)} first inspections have none)
3. Remove "Other" and "Bottled Beverages" because they are not cuisines (${format(q3.not_cuisine_left_out)} first inspections). Keep only cuisines with at least ${q3.min_count} first inspections, so each box is based on enough data: this leaves out ${q3.small_cuisines} cuisines with ${format(q3.small_cuisines_left_out)} first inspections between them. In the chart, each box is colored by its number of inspections, from light (few) to dark (many), because boxes based on fewer inspections are less reliable
4. Group by `cuisine_description` and calculate `count` (number of first inspections), `restaurants` (number of different restaurants), `percentile_25`, `median` and `percentile_75`
5. Calculate the whiskers. The interquartile range (IQR) is `percentile_75 - percentile_25`. `whisker_high` is the highest score that is not above `percentile_75 + 1.5 × IQR`, and `whisker_low` is the lowest score that is not below `percentile_25 - 1.5 × IQR`. Scores past the whiskers are not drawn, because a few very high scores would stretch the axis and make the boxes too small to compare. Instead, `outliers` counts them and `max_score` keeps the highest one, so the chart can label what it leaves out. All outliers are high scores: the lower limit is below 0 for every cuisine
6. Sort by median
7. Save the numbers quoted on this page (window, snapshot, counts left out at each step) to `q3-summary.json`, so the text updates with the data

The table keeps ${format(q3.inspections)} first inspections of ${format(q3.restaurants)} restaurants in ${q3.cuisines} cuisines. ${format(q3.outliers)} of them (${d3.format(".1%")(q3.share_outliers)}) are outliers past the upper whisker.

**Reading the comparison:** a restaurant can have more than one first inspection in the window (one per inspection cycle), so `count` is larger than `restaurants`, and the inspections of the same restaurant are not independent: a cuisine with a few restaurants that often score high can look worse than it is. The boxes describe the scores each cuisine got, not why: cuisine is mixed up with other differences such as the size, age and location of the restaurants, so the data do not show that the cuisine itself causes higher or lower scores.

**Changes in earlier milestones:** Milestone 2 used every first inspection in the file. Q3 now uses the same window as Q1, Q5 and Q6, so the counts and a few medians differ slightly from the Milestone 2 table, and the table adds the `restaurants`, `outliers` and `max_score` columns.

## Scores by Cuisine

```js
display(Inputs.table(cuisines, {
  layout: "auto",
  header: {
    cuisine: "Cuisine",
    count: "First inspections",
    restaurants: "Restaurants",
    percentile_25: "25th percentile",
    median: "Median",
    percentile_75: "75th percentile",
    whisker_low: "Lower whisker",
    whisker_high: "Upper whisker",
    outliers: "Outliers (past the upper whisker)",
    max_score: "Highest score"
  }
}))
```

## Chart Sketch
A box plot with one row per cuisine, sorted by median score, and the first-inspection score on the x-axis (lower scores are better). Each box goes from the 25th to the 75th percentile with a line at the median, and the whiskers show how far the usual scores go. Each box is colored by the number of first inspections of the cuisine, from light (few) to dark (many) using a sequential color scale. Hovering a box shows the cuisine, its number of first inspections, the quartiles and the whiskers.

![Q3 sketch](../images/q3-sketch.jpeg)

<div class="note">
    <ul>
        <li>I haven't colored the IQRs in the sketch. Some cuisines have only 50 first inspections while others have several thousand, so I thought of using a color channel to show this difference. This helps decide how credible medians with a low count are.</li>
    </ul>
</div>

## D3 Chart (made by Claude)

</div>

```js
// Native radio buttons, drawn as a segmented control (custom-style.css)
const sortInput = Inputs.radio(["Median score", "First inspections", "Cuisine name"], {label: "Sort by", value: "Median score"});
sortInput.classList.add("segmented");
const sortBy = view(sortInput);
```

```js
display(cuisineBoxPlot(cuisines, {width, sortBy}));
```

<p class="q3-caption">${format(q3.inspections)} routine first inspections of ${format(q3.restaurants)} restaurants from ${q3.start} to ${q3.end}, in the ${q3.cuisines} cuisines with at least ${q3.min_count} first inspections, from the ${q3.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot. These are the Q1 inspections, minus those without a cuisine, labeled Other or Bottled Beverages, or in a cuisine with fewer than ${q3.min_count} first inspections. The city's file keeps about three years of inspections, so the first year is only partly covered. Lower scores are better.</p>

Each row is a cuisine: the box holds the middle half of its first-inspection scores, the dark tick is the median, the middle score, and the whiskers show how far the usual scores go. The dashed line is the A cutoff, a score of 13 or less. Lighter boxes have fewer inspections, so their medians are less reliable. Rare very high scores are counted in the "Outliers" column instead of drawn. Sort the rows with the buttons, and hover a row (or Tab to it) for its numbers.

```js
import {cuisineBoxPlot} from "../components/q3.js";
```

## What It Shows

```js
// Numbers quoted below, computed from the cuisine table
const byMedian = d3.sort(cuisines, d => d.median);
const largeCuisines = byMedian.filter(d => d.count >= 1000);
const medianText = d => d.cuisine + " (" + d.median + ")";
const largeMedianRange = largeCuisines.at(-1).median - largeCuisines[0].median;
const crossingCutoff = cuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length;
```

- **Most cuisines have a median in the A range:** ${cuisines.filter(d => d.median <= 13).length} of the ${q3.cuisines} cuisines have a median of 13 or less, and ${cuisines.filter(d => d.median === 13).length} sit exactly at 13, the last A score: the same pile-up at the cutoff as in [Q1](./question-1).
- **Lowest and highest:** the extremes are mostly small cuisines (lighter boxes), whose medians are less reliable: the lowest medians are ${byMedian.slice(0, 3).map(medianText).join(", ")}, and the highest are ${byMedian.slice(-3).reverse().map(medianText).join(", ")}. The large cuisines below are a fairer comparison.
- **Among the large cuisines:** for the ${largeCuisines.length} cuisines with at least 1,000 first inspections, medians go from ${largeCuisines[0].median} (${largeCuisines[0].cuisine}) to ${largeCuisines.at(-1).median} (${largeCuisines.at(-1).cuisine}).
- **Within a cuisine, scores land on both sides of the cutoff:** in ${crossingCutoff} of the ${q3.cuisines} cuisines, at least a quarter of first inspections earn an A and at least a quarter miss it.

## Answer

Somewhat, but less than the scores within each cuisine. Among the ${largeCuisines.length} cuisines with at least 1,000 first inspections, the medians are ${largeMedianRange} points apart, enough to put ${largeCuisines.filter(d => d.median > 13).length} of them above the A cutoff. Yet in ${largeCuisines.filter(d => d.percentile_75 - d.percentile_25 > largeMedianRange).length} of those ${largeCuisines.length}, the middle half of the scores alone spans more than that gap. So a cuisine says little about how a single restaurant will score. The boxes describe the scores, not their cause: cuisine goes together with other differences such as the size, age and location of the restaurants. A restaurant also gets one first inspection per inspection cycle, so the same restaurant can appear more than once, and in a small cuisine a handful of restaurants can pull the whole box.

<div class="article-note">

---

Turn off **Article Mode** in the sidebar to see how this page was made: the data steps, the sketch and any drafts, the changes since Milestone 3 and the AI disclosure. Each team member's AI use is also on the [AI Disclosure](../ai-disclosure) page.

</div>

<div class="process">

## Changes Since Milestone 3

The data and the chart are the same as in Milestone 3, and the Milestone 3 feedback had no changes for this question. The page now reads as an article: the chart and its findings come first, an Answer section replies to the question, and the sort buttons match the buttons on the other pages, the medians at 13 are drawn above the cutoff line, and the rows can be read with a keyboard, a screen reader or a tap. The data steps, the table, the chart sketch, this section and the AI disclosure are hidden in Article Mode.

<div class="warning" label="AI Disclosure">
  I asked Claude (Opus 5.5) to make this chart. Claude wrote its code (the box plot, the count color scale and legend, the count and outlier columns, the A cutoff line, the sorting and the tooltip). Claude also added the restaurants, outliers and highest score columns and the summary file in the data processing. For Milestone 4, Claude reorganized this page into an article and drafted the "Answer" and "Changes Since Milestone 3" sections, which I reviewed and edited. After a review by Claude subagents, Claude also made the chart fixes I chose: medians drawn above the cutoff line, keyboard, screen-reader and touch access to the rows, a tooltip that flips at the right edge, and 12px labels.
</div>

</div>

<link rel="stylesheet" href="../components/q3.css">
