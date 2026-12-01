---
title: 2. A Grades by Neighborhood
---

# How much does the share of A grades vary by borough and neighborhood?

[Q1](./question-1) showed that most first inspections already land in the A range. Count the card each restaurant posts now, after any re-inspection, and even more show an A. From far away every borough looks about the same. Click a borough to see its neighborhoods, and the share starts to spread out.

```js
const boroughs = FileAttachment("/data/q2-boro.csv").csv({typed: true});
const nta = FileAttachment("/data/q2-nta.csv").csv({typed: true});
const q2 = FileAttachment("/data/q2-summary.json").json();
const format = d3.format(",");

// Readable column names for the tables below
const header = {
  nta: "NTA",
  nta_name: "Name",
  gray_reason: "Gray on the map because",
  boro: "Borough",
  count_A: "A",
  count_B: "B",
  count_C: "C",
  count_grade_pending: "Grade Pending",
  count_not_graded: "Not Yet Graded",
  total_count: "Total"
};
```

<div class="process">

## Data Transformation

**Goal:** For every borough and NTA (Neighborhood Tabulation Area), count how many restaurants have each grade, using each restaurant's most recent grade. According to the city's [How We Score and Grade](https://www.nyc.gov/assets/doh/downloads/pdf/rii/restaurant-grading-faq.pdf) guide:

- A first inspection with 0 to 13 points gives an A. With 14 or more there is no grade yet, and a re-inspection decides A, B or C.
- A restaurant that gets a B or C can post "Grade Pending" until its hearing.

Besides A, B and C, the data also has N (not yet graded), Z (grade pending) and P (grade pending after reopening). None of these are letter grades, so we name them after the card the restaurant posts in its window: N is "Not Yet Graded", and Z and P are both "Grade Pending". Q7 uses the same card names.

<div class="tip">
  <strong>Grade definition (same as Q4):</strong> a restaurant's grade is the grade of its most recent graded inspection, which is the card it posts now. A later Grade Pending or Not Yet Graded replaces an earlier A, B or C. Restaurants that were never graded are left out.
</div>

1. Get the `inspections` table, remove rows with no grade and sort by `inspection_date`. Many inspections have no grade because they are not graded at all, for example a first inspection with 14 or more points or an administrative inspection. Removing them only leaves a restaurant out if it has never had a graded inspection
2. Group by `camis` and keep the last graded inspection, so there is one row per restaurant. This step is shared with Q4 (`current_grades` in `scripts/question-specific/common.py`)
3. Turn N into "Not Yet Graded", and Z and P into "Grade Pending"
4. Join with the `restaurants` table on `camis` to get each restaurant's `nta`. Restaurants without an NTA can't be placed on the map, so they are left out of both tables
5. Get the borough from the first two letters of the NTA code (MN, BX, BK, QN, SI) instead of the `boro` column. The two only disagree for a few restaurants in Marble Hill, which is in Manhattan but has Bronx addresses
6. Count the restaurants per NTA for each grade card (`count_A`, `count_B`, `count_C`, `count_grade_pending`, `count_not_graded`, `total_count`). The borough table is the sum of its NTAs, so the borough totals match the map. The CSVs only store counts and the shares are calculated on the page
7. Add every 2010 NTA with its name (`nta_name`, from DCP's 2010 Census Tracts table), so each shape on the map has a row. NTAs without restaurants get zeros
8. Mark the NTAs that are gray on the map in `gray_reason`: parks, cemeteries and the airports (JFK and LaGuardia), whose restaurants are concessions and food courts rather than a neighborhood, and NTAs with fewer than ${q2.min_restaurants} restaurants, whose shares would be based on too few restaurants to compare
9. Save who is on the map and who is left out to `q2-summary.json`, so the counts below update with the data

**Map boundaries:** the inspection data uses 2010 NTA codes, so the map uses 2010 NTAs too. NYC Open Data no longer has the 2010 NTA boundary file, so we build it from DCP's [2010 Census Tracts](https://data.cityofnewyork.us/City-Government/2010-Census-Tracts/bmjq-373p) table, the same table the NTA names come from. 2010 NTAs are made of whole tracts, so merging the tracts by NTA code gives the NTA shapes. The outlines are simplified to keep the file small (`scripts/download-nta-boundaries.py`, output `nta-2010.json`).

**Who is on the map:** ${format(q2.with_grade)} restaurants have a grade in the ${q2.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot. ${format(q2.no_nta)} have no NTA and are left out, so the map and both tables count **${format(q2.on_map)} restaurants**. ${q2.ntas_colored} of the ${q2.ntas} NTAs are colored. The other ${q2.ntas_gray_park + q2.ntas_gray_airport + q2.ntas_gray_too_few} are gray (${q2.ntas_gray_park} parks and cemeteries, ${q2.ntas_gray_airport} airport, ${q2.ntas_gray_too_few} with fewer than ${q2.min_restaurants} restaurants) and hold ${format(q2.restaurants_in_gray_ntas)} restaurants, which still count in their borough.

## Grades by Borough

```js
display(Inputs.table(boroughs, {layout: "auto", header}))
```

## Grades by NTA

```js
display(Inputs.table(nta, {layout: "auto", header}))
```

## Chart Sketch
A map of New York where each area is colored by the share of its restaurants that have the selected grade. Darker means a higher share. The radio buttons on the right pick the grade (A, B, C or Pending), and the color scale on the left shows which share each color stands for. The map starts with the boroughs and you can zoom in to see the neighborhoods (NTAs). Parks, cemeteries and NTAs with fewer than 20 restaurants are gray, because their share would be based on too few restaurants to compare.

![Q2 sketch](../images/q2-sketch.jpeg)

<div class="note">
    <ul>
        <li>The boroughs color-wise look pretty similar because their A-share are close. Lowest is Queens with 75.5% and highest is Manhattan and Bronx with 80.1%.</li>
        <li>Why does each grade have its own color scale? Because the shares are very different. Most restaurants have an A, and only a few have a B or a C. On the A scale, every area would look the same color for B and C.</li>
        <li>The city's inspection data only includes restaurants that are still open. Restaurants that closed are removed together with their grades, so they are not on the map.</li>
        <li>Grade Pending and Not Yet Graded are not the same as "unknown", and they are not the same as each other. Not Yet Graded is given at a first inspection, mostly to new restaurants that scored 14 or more and wait for their re-inspection. Grade Pending is given at a re-inspection or a reopening; most of these restaurants scored 14 or more and are contesting their B or C at a hearing.</li>
        <li>Why do the boroughs and the neighborhoods use the same scale? So a color always means the same share. If the borough view had its own scale, small differences between boroughs would look big and the colors would change when you zoom in.</li>
    </ul>
</div>

## D3 Chart (made by Claude)

</div>

```js
const ntaShapes = FileAttachment("/data/nta-2010.json").json();
```

```js
// Native radio buttons, drawn as one segmented control like the Q1 view buttons (custom-style.css)
const gradeInput = Inputs.radio(["A", "B", "C", "Grade Pending", "Not Yet Graded"], {label: "Grade", value: "A"});
gradeInput.classList.add("segmented");
const grade = view(gradeInput);
```

```js
display(gradeMap(ntaShapes, nta, boroughs, {width, grade, minRestaurants: q2.min_restaurants}));
```

<p class="q2-caption">${format(q2.on_map)} restaurants with a neighborhood code, each counted by the grade card it posts now, from the ${q2.snapshot.match(/\d{4}-\d{2}-\d{2}/)[0]} snapshot. ${format(q2.no_nta)} restaurants without a neighborhood code are not on the map.</p>

Pick a grade to color the map by its share: darker means more restaurants with that grade, and each grade has its own scale. Click a borough (or Tab to it and press Enter) to zoom in to its neighborhoods, and click the water or the button to zoom back out. Hover an area for its share and counts. Gray areas are parks, cemeteries, the airports, or neighborhoods with fewer than ${q2.min_restaurants} restaurants.

**What the grades mean here:** each restaurant counts with the card it posts now, the grade of its most recent graded inspection. Not Yet Graded mostly means a new restaurant that missed an A at its first inspection and waits for a re-inspection. Grade Pending mostly means a restaurant contesting a B or C at a hearing. Restaurants that closed are not in the city's data, so they are not on the map.

```js
import {gradeMap} from "../components/q2.js";
```

## What It Shows

```js
// Numbers quoted below, computed from the borough and NTA tables
const boroughsByA = d3.sort(boroughs, d => d.count_A / d.total_count);
const coloredByA = d3.sort(nta.filter(d => !d.gray_reason), d => d.count_A / d.total_count);
const shareA = row => row.count_A / row.total_count;
const shareC = row => row.count_C / row.total_count;
const percent = d3.format(".1%");
// Neighborhoods with enough restaurants that a few can't move the share much
const largeByA = coloredByA.filter(d => d.total_count >= 100);
// Every borough has a neighborhood below the highest of the borough minimums, and one above the lowest of the maximums
const lowestEveryBoroughHas = d3.max(d3.rollup(coloredByA, v => d3.min(v, shareA), d => d.boro).values());
const highestEveryBoroughHas = d3.min(d3.rollup(coloredByA, v => d3.max(v, shareA), d => d.boro).values());
```

- **The boroughs are close:** the share of restaurants with an A goes from ${percent(shareA(boroughsByA[0]))} in ${boroughsByA[0].boro} to ${percent(shareA(boroughsByA.at(-1)))} in ${boroughsByA.at(-1).boro}.
- **Neighborhoods vary more:** among the ${q2.ntas_colored} colored neighborhoods, half of them have between ${percent(d3.quantile(coloredByA, 0.25, shareA))} and ${percent(d3.quantile(coloredByA, 0.75, shareA))} of their restaurants at an A. The lowest is ${coloredByA[0].nta_name} (${percent(shareA(coloredByA[0]))} of ${coloredByA[0].total_count} restaurants) and the highest is ${coloredByA.at(-1).nta_name} (${percent(shareA(coloredByA.at(-1)))} of ${coloredByA.at(-1).total_count}). Many of the extremes have only a few dozen restaurants, where a few restaurants move the share a lot.
- **C is rare in every borough:** between ${percent(d3.min(boroughs, shareC))} and ${percent(d3.max(boroughs, shareC))} of the restaurants in each borough post a C. Most restaurants without an A post a B, Grade Pending or Not Yet Graded.

## Answer

Not much by borough, and much more by neighborhood. Every borough has both low-A and high-A neighborhoods: each has at least one at or below ${percent(lowestEveryBoroughHas)} A and one at or above ${percent(highestEveryBoroughHas)}, so the borough averages hide the differences inside them. Even among neighborhoods with 100 or more restaurants, the share runs from ${percent(shareA(largeByA[0]))} in ${largeByA[0].nta_name} to ${percent(shareA(largeByA.at(-1)))} in ${largeByA.at(-1).nta_name}, so the spread is not only small samples. The map shows where an A is more or less common, not why: neighborhoods also differ in their mix of cuisines ([Q3](./question-3)) and kinds of restaurants, and a posted grade can come from an inspection months or years ago.

<div class="article-note">

---

Turn off **Article Mode** in the sidebar to see how this page was made: the data steps, the sketch and any drafts, the changes since Milestone 3 and the AI disclosure. Each team member's AI use is also on the [AI Disclosure](../ai-disclosure) page.

</div>

<div class="process">

## Changes Since Milestone 3

The data are the same as in Milestone 3, and the Milestone 3 feedback had no changes for this question. The map can now be used with a keyboard and screen reader, gray areas are hatched, tooltips stay on touch screens, the grade and back buttons match the Q1 view buttons, and the grade colors match the grade cards on the other pages (A blue, B green, C orange). The page now reads as an article: the map and its findings come first, a short note explains what the grade cards mean and that closed restaurants are not in the data, and an Answer section replies to the question. The data steps, the tables, the chart sketch, this section and the AI disclosure are hidden in Article Mode.

<div class="warning" label="AI Disclosure">
  I asked Claude (Opus 5.5) to make this map. Claude wrote its code (the borough zoom, the color scales and legend, the tooltip and the grade buttons). Claude also built the 2010 NTA boundary file and the gray-area and summary columns in the data processing. For Milestone 4, Claude reorganized this page into an article and drafted the "What the grades mean here" note and the "Answer" and "Changes Since Milestone 3" sections, which I reviewed and edited. After a review by Claude subagents, Claude also made the fixes I chose: keyboard and screen-reader access to the zoom, tooltips that stay on touch and flip at the right edge, hatched gray areas, and grade and back buttons in the same style as Q1.
</div>

</div>

<link rel="stylesheet" href="../components/q2.css">
