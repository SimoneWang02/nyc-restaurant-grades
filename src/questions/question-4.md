---
title: 4. Chain restaurants
---

# Do branches of the same chain get similar grades?

We compare Dunkin, Starbucks and McDonald's. One CAMIS is one branch.

<div class="tip">
  <strong>Grade definition (same as Q2):</strong> a restaurant's grade is the grade of its most recent graded inspection, which is the card it posts now. A later Grade Pending (Z or P) or Not Yet Graded (N) replaces an earlier A, B or C. The branch list still shows that earlier letter and its date. The A share is out of all branches with a grade, like in Q2.
</div>

```js
const summary = FileAttachment("/data/q4-chain-summary.csv").csv({typed: true});
const branches = FileAttachment("/data/q4-branches.csv").csv({typed: true});
```

## How we found the branches

We look for DUNKIN, STARBUCKS or MCDONALD in the name, and keep the ones that start with the brand. Combo stores like "DUNKIN / BASKIN ROBBINS" are out, because one grade is for two brands. 12 names were unclear, like ferry shops and shared counters, so we checked them by hand. Only the Pace University Starbucks counts.

## Grades per chain

```js
display(Inputs.table(summary, {
  layout: "auto",
  select: false,
  columns: ["chain", "branches", "A", "B", "C", "grade_pending", "not_graded", "never_graded", "pct_A"],
  header: {chain: "Chain", branches: "Branches", grade_pending: "Grade Pending", not_graded: "Not Yet Graded", never_graded: "Never graded", pct_A: "% A (of branches with a grade)"}
}));
```

## Branch list

```js
const grade = view(Inputs.select(["All", "A", "B", "C", "Grade Pending", "Not Yet Graded", "Never graded"], {label: "Grade"}));
```

```js
const day = d => d instanceof Date ? d.toISOString().slice(0, 10) : d;
const shown = branches
  .filter(d => d.in_sample)
  .filter(d => grade === "All" || (grade === "Never graded" ? !d.card : d.card === grade));
display(Inputs.table(shown, {
  layout: "auto",
  select: false,
  columns: ["chain", "camis", "dba", "boro", "card", "grade_date", "latest_letter", "latest_letter_date", "last_status"],
  header: {chain: "Chain", camis: "CAMIS", dba: "Name", boro: "Borough", card: "Grade", grade_date: "Grade date", latest_letter: "Latest letter", latest_letter_date: "Letter date", last_status: "Last inspection's grade"},
  format: {camis: d => String(d), grade_date: day, latest_letter_date: day}
}));
```

## Planned chart

Base chart is firstly drawn by python(matplotlib), then add some elements by hand.

![Q4 sketch](../images/q4-sketch.jpg)

Each chain is a row and each grade is a column: A, B, C and no A/B/C yet. Each dot is one branch, and a hollow dot means no letter. Each row shows its n. When you hover a dot, it shows the branch name, borough, grade date and latest status.

The sketch was drawn with the earlier grade definition (latest A, B or C). The chart will use the definition above, so the "no A/B/C yet" column becomes two columns, Grade Pending and Not Yet Graded.

## D3 Chart

The first chart is the card each branch shows today, the second one goes back to the first inspection before that card.

### 1. The card on the door

```js
const highlight = view(Inputs.select(["All", "A", "B", "C", "Grade Pending", "Not Yet Graded"], {label: "Highlight grade"}));
```

```js
display(gradeDots(branches.filter(d => d.in_sample), highlight));
```

<p class="q4-caption">One dot is one branch. The grade is the card from the branch's most recent graded inspection, like in Q2. ${d3.sum(summary, d => d.branches)} branches in the 2026-11-02 snapshot. Hover a dot to see the branch.</p>

```js
import {gradeDots, scoreBars} from "../components/q4.js";
```

### 2. First inspection scores

```js
const scores = FileAttachment("/data/q4-scores.csv").csv({typed: true});
const scoreSummary = FileAttachment("/data/q4-score-summary.csv").csv({typed: true});
const allScores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
```

```js
display(scoreBars(scores, allScores, scoreSummary));
```

<p class="q4-caption">Each bar is the share of a chain's first inspections with that score. Blue scores are 13 or less and get an A right away, orange ones miss it and the inspector comes back. Routine initial inspections from 2023-01-01 to 2026-10-29, like Q1, Q5 and Q6. The city's file keeps about three years of inspections, so 2023 is only partly covered. The last bar is 45 points or more, and the bottom row is all restaurants in the city.</p>


## Simple analysis from the vision

```js
// const starbucks = scoreSummary.find(d => d.chain === "Starbucks");
// const mcdonalds = scoreSummary.find(d => d.chain === "McDonald's");
const dunkin = scoreSummary.find(d => d.chain === "Dunkin");
const city = scoreSummary.find(d => d.chain === "All restaurants");
```

- Today the cards hardly differ. At all three chains more than ${Math.floor(d3.min(summary, d => d.pct_A))}% of the graded branches show an A, and there is only a few B's and one C. The C and all the Grade Pending cards are at Dunkin.
- First inspections differ a lot more. Dunkin missed an A in ${Math.round(dunkin.pct_missed_a)}% of them, which is close to double than the Starbucks rate. McDonald's is in between.
- Many branches missed an A at least once in these three years. Almost all of them still show an A today, usually because the re-inspection goes better, so from the street you can't see any of it.
- Next to the whole city the chains still look good. The city misses an A in ${Math.round(city.pct_missed_a)}% of first inspections and has a long orange tail, the chain bars stay mostly left of the line.

<link rel="stylesheet" href="../components/q4.css">
