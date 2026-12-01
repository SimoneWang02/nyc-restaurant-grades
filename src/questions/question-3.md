---
title: 3. Scores by cuisine
---

# How much do scores differ by cuisine?

The median and spread of first-inspection scores for every cuisine with at least ${q3.min_count} first inspections. A first inspection is the routine unannounced visit that starts each inspection cycle, so every restaurant is checked the same way.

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

**Changes since earlier milestones:** Milestone 2 used every first inspection in the file. Q3 now uses the same window as Q1, Q5 and Q6, so the counts and a few medians differ slightly from the Milestone 2 table, and the table adds the `restaurants`, `outliers` and `max_score` columns.

```js
const cuisines = FileAttachment("/data/q3-cuisines.csv").csv({typed: true});
const q3 = FileAttachment("/data/q3-summary.json").json();
const format = d3.format(",");
```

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

<div class="process">

## Chart Sketch
A box plot with one row per cuisine, sorted by median score, and the first-inspection score on the x-axis (lower scores are better). Each box goes from the 25th to the 75th percentile with a line at the median, and the whiskers show how far the usual scores go. Each box is colored by the number of first inspections of the cuisine, from light (few) to dark (many) using a sequential color scale. Hovering a box shows the cuisine, its number of first inspections, the quartiles and the whiskers.

![Q3 sketch](../images/q3-sketch.jpeg)

<div class="note">
    <ul>
        <li>I haven't colored the IQRs in the sketch. Some cuisines have only 50 first inspections while others have several thousand, so I thought of using a color channel to show this difference. This helps decide how credible medians with a low count are.</li>
    </ul>
</div>

</div>

## D3 Chart (made by Claude)

```js
const sortBy = view(Inputs.radio(["Median score", "First inspections", "Cuisine name"], {label: "Sort by", value: "Median score"}));
```

```js
display(cuisineBoxPlot(cuisines, {width, sortBy}));
```

<p class="q3-caption">${format(q3.inspections)} routine first inspections of ${format(q3.restaurants)} restaurants from ${q3.start} to ${q3.end}, in the ${q3.cuisines} cuisines with at least ${q3.min_count} first inspections, from the ${q3.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot. Lower scores are better.</p>

- Each row is a cuisine. The box goes from the 25th to the 75th percentile, the dark tick is the median and the whiskers show how far the usual scores go. The dashed line marks the A cutoff: a score of 13 or less earns an A.
- The box color and the "First Inspections" column both show how many first inspections a cuisine has. Lighter boxes are based on fewer inspections, so their medians are less reliable.
- The "Outliers" column counts the scores past the upper whisker and gives the highest one, because the chart doesn't draw them, so the boxes stay readable (${format(q3.outliers)} in all, ${d3.format(".1%")(q3.share_outliers)} of the inspections).
- The radio buttons change the order of the rows. Hover a row to see its numbers, including how many different restaurants are behind the inspections.
- The boxes describe the scores, not their cause (see "Reading the comparison" above).

<div class="warning" label="AI Disclosure">
  I asked Claude (Opus 5.5) to make this chart. Claude wrote its code (the box plot, the count color scale and legend, the count and outlier columns, the A cutoff line, the sorting and the tooltip). Claude also added the restaurants, outliers and highest score columns and the summary file in the data processing.
</div>

```js
import {cuisineBoxPlot} from "../components/q3.js";
```

## What It Shows

```js
// Numbers quoted below, computed from the cuisine table
const byMedian = d3.sort(cuisines, d => d.median);
const largeCuisines = byMedian.filter(d => d.count >= 1000);
const medianText = d => d.cuisine + " (" + d.median + ")";
```

- **Most cuisines have a median in the A range:** ${cuisines.filter(d => d.median <= 13).length} of the ${q3.cuisines} cuisines have a median of 13 or less, and ${cuisines.filter(d => d.median === 13).length} sit exactly at 13, the last A score: the same pile-up at the cutoff as in Q1.
- **Lowest and highest:** the lowest medians are ${byMedian.slice(0, 3).map(medianText).join(", ")}, and the highest are ${byMedian.slice(-3).reverse().map(medianText).join(", ")}. The extremes include small cuisines (lighter boxes), whose medians are less reliable.
- **Among the large cuisines:** for the ${largeCuisines.length} cuisines with at least 1,000 first inspections, medians go from ${largeCuisines[0].median} (${largeCuisines[0].cuisine}) to ${largeCuisines.at(-1).median} (${largeCuisines.at(-1).cuisine}).
- **The boxes overlap a lot:** in ${cuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length} of the ${q3.cuisines} cuisines the box crosses the A cutoff, so within almost every cuisine some first inspections are well inside the A range and others miss it. Cuisine alone says little about how a single restaurant will score.
- **Not a cause:** the boxes describe the scores, not why they differ (see "Reading the comparison" above).

<link rel="stylesheet" href="../components/q3.css">
