---
title: 4. Chain Restaurants
---

# Do branches of the same chain get similar grades?

We compare Dunkin, Starbucks and McDonald's. A chain has the same menu and the same kitchen rules in every branch, so you could expect its branches to get the same grade. We look at this in two ways: the card on the door today, and the score at the first inspection before that card.

## Game: Walk in and guess

You walk into a branch, picked at random, and see the card on the door. Did this branch ever miss an A at a first inspection? Guess, and the second card turns to show its worst first inspection score.

```js
display(walkIn(branches.filter(d => d.in_sample), scores, width));
```

<p class="q4-caption">Branches are picked from those with a card on the door and at least one first inspection from 2023 to 2026. The count under each button is yours, and the gray line is for all branches of that chain. Hover a small card to see the branch.</p>

<div class="tip" label="Answer">

- **On the door, yes.** At all three chains almost every graded branch shows an A.
- **At the first inspection, not so much.** Dunkin misses an A a lot more often than Starbucks. The re-inspection hides most of this, so the cards still look the same.

</div>

```js
const summary = FileAttachment("/data/q4-chain-summary.csv").csv({typed: true});
const branches = FileAttachment("/data/q4-branches.csv").csv({typed: true});
const scores = FileAttachment("/data/q4-scores.csv").csv({typed: true});
const scoreSummary = FileAttachment("/data/q4-score-summary.csv").csv({typed: true});
const allScores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
```

## The same A on the door, not at the first inspection

```js
// import {flipWall} from "../components/q4-flip.js";
import {flipWall, walkIn} from "../components/q4-flip.js";
import {gradeDots, scoreBars} from "../components/q4.js";
```

```js
// const highlight = view(Inputs.select(["All", "A", "B", "C", "Grade Pending", "Not Yet Graded"], {label: "Highlight grade"}));
```

```js
// the Milestone 3 dot chart, not shown since Milestone 4, the card wall took its place
// display(gradeDots(branches.filter(d => d.in_sample), highlight));
display(flipWall(branches.filter(d => d.in_sample), scores, width));
```

<p class="q4-caption">The front is the card from the most recent graded inspection, like in Q2. The back is the worst first inspection score from 2023 to 2026. Hover a card to see all its first inspections.</p>
<!-- the caption with the play button, not used -->
<!-- <p class="q4-caption">The front is the card from the most recent graded inspection, like in Q2. The back is the worst first inspection score from 2023 to 2026. Play runs the months, and a card shows its score in the month of each first inspection. Hover a card to see all its first inspections.</p> -->

<!-- <p class="q4-caption">One dot is one branch. The grade is the card from the branch's most recent graded inspection, like in Q2. ${d3.sum(summary, d => d.branches)} branches in the 2026-11-02 snapshot. Hover a dot to see the branch.</p> -->

## The first inspection tells them apart

```js
display(scoreBars(scores, allScores, scoreSummary, width));
```

<p class="q4-caption">Each bar is the share of a chain's first inspections with that score. The last bar is 45 or more. Routine initial inspections from 2023-01-01 to 2026-10-29, like Q1, Q5 and Q6. The city's file keeps about three years of inspections, so 2023 is only partly covered.</p>

## What the charts show

```js
const worstScore = d3.rollup(scores, v => d3.max(v, d => d.score), d => d.camis);
const dunkinMissed = branches.filter(d => d.in_sample && d.card && d.chain === "Dunkin" && worstScore.get(d.camis) >= 14);
```

In the guessing game you see the door first, and it is almost always an A. The second card shows the worst first inspection score, in the color of the grade that score would get. ${dunkinMissed.length} Dunkin branches missed an A at least once, and ${dunkinMissed.filter(d => d.card === "A").length} of them show an A today. So the door does not help you guess.

The first chart has one small card per branch. On the door side almost every card is a blue A. Flipped, each card shows the branch's worst first inspection score, in the color of the grade that score would get. Dunkin has the most green and orange.

<!-- Play goes through the months from 2023 to 2026. When a branch has a first inspection, its card turns, shows that score and turns back to the door. Green and orange cards keep popping up all through the three years, but the wall always turns back to blue. The number next to each chain counts the first inspections so far and how many missed an A. -->

<!-- The first chart has one row per chain and one column per grade card. Each dot is a branch, so a bigger group means more branches with that card. The highlight menu fades the other cards. Nearly all dots are in the A column, and the few that are not are mostly at Dunkin. -->

The second chart counts every first inspection and puts the city next to the chains. On the right is the share that missed an A. The lighter row at the bottom is the whole city, from Q1.

## Answer

```js
// const starbucks = scoreSummary.find(d => d.chain === "Starbucks");
// const mcdonalds = scoreSummary.find(d => d.chain === "McDonald's");
const dunkin = scoreSummary.find(d => d.chain === "Dunkin");
const city = scoreSummary.find(d => d.chain === "All restaurants");
```

- Today the cards hardly differ. At all three chains more than ${Math.floor(d3.min(summary, d => d.pct_A))}% of the graded branches show an A, and there is only a few B's and one C. The C and all the Grade Pending cards are at Dunkin.
- First inspections differ a lot more. Dunkin missed an A in ${Math.round(dunkin.pct_missed_a)}% of them, which is close to double than the Starbucks rate. McDonald's is in between.
- Many branches missed an A at least once in these three years. Almost all of them still show an A today, usually because the re-inspection goes better, so from the street you can't see any of it.
- Next to the whole city the chains still look good. The city misses an A in ${Math.round(city.pct_missed_a)}% of first inspections and has a long tail of high scores, the chain bars stay mostly left of the line.

So on the door, branches of the same chain get very similar grades, and better ones than the city overall. At the first inspection they are less alike. Dunkin branches miss an A more often than Starbucks and McDonald's, but a re-inspection usually fixes the card before a diner sees it.

<div class="article-note">

---

Turn off **Article Mode** in the sidebar to see how we found the branches, the tables, the changes since Milestone 3 and the earlier versions of this page.

</div>

<div class="process">

<details>
<summary>How we found the branches</summary>

We look for DUNKIN, STARBUCKS or MCDONALD in the name, and keep the ones that start with the brand. Combo stores like "DUNKIN / BASKIN ROBBINS" are out, because one grade is for two brands. 12 names were unclear, like ferry shops and shared counters, so we checked them by hand. Only the Pace University Starbucks counts.

<div class="tip">
  <strong>Grade definition (same as Q2):</strong> a restaurant's grade is the grade of its most recent graded inspection, which is the card it posts now. A later Grade Pending (Z or P) or Not Yet Graded (N) replaces an earlier A, B or C. The branch list still shows that earlier letter and its date. The A share is out of all branches with a grade, like in Q2.
</div>

**Grades per chain**

```js
display(Inputs.table(summary, {
  layout: "auto",
  select: false,
  columns: ["chain", "branches", "A", "B", "C", "grade_pending", "not_graded", "never_graded", "pct_A"],
  header: {chain: "Chain", branches: "Branches", grade_pending: "Grade Pending", not_graded: "Not Yet Graded", never_graded: "Never graded", pct_A: "% A (of branches with a grade)"}
}));
```

**Branch list**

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

</details>

<details>
<summary>Changes since Milestone 3</summary>

- The dot chart is now a wall of grade cards that you can flip. The front is the card on the door, the back is the worst first inspection score of the branch.
- New guessing game at the top: walk into a random branch, see the card on the door and guess if it ever missed an A. It keeps count of your guesses and the branches you visited.
- The score chart uses the same three colors as the card backs: A range, B range and C range.
- The page now follows the report order: question, short answer, charts, what they show and the full answer.
- The tables, the branch list and the notes on finding the branches moved into this folded part. The sketch is on the Milestone 2 page.
- Both charts fit the page width. On a phone the card wall wraps and the score chart scrolls sideways.
- Each chart has a short description for screen readers.
- The data and the scripts did not change.

</details>

The Milestone 2 page is kept at [Milestone 2 · Q4](../milestone-2/question-4), and the Milestone 3 version at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/blob/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions/question-4.md).

<div class="warning" label="AI Disclosure">
I used ChatGPT (GPT 6.1 sol) to brainstorm some revision ideas for the chain restaurant section and its article layout. I adopted part of its suggestions. It also helped improve the grammar and clarity of the descriptions. I used Gemini in Google Search to find coding documentation and examples.
</div>

</div>

<link rel="stylesheet" href="../components/q4.css">
