---
title: Key Findings
---

# Key Findings

```js
// Same files and definitions as the question pages and the presentation, no new processing
const q1 = FileAttachment("/data/q1-summary.json").json();
const boroughs = FileAttachment("/data/q2-boro.csv").csv({typed: true});
const nta = FileAttachment("/data/q2-nta.csv").csv({typed: true});
const cuisines = FileAttachment("/data/q3-cuisines.csv").csv({typed: true});
const q3 = FileAttachment("/data/q3-summary.json").json();
const chainSummary = FileAttachment("/data/q4-chain-summary.csv").csv({typed: true});
const scoreSummary = FileAttachment("/data/q4-score-summary.csv").csv({typed: true});
const q5 = FileAttachment("/data/q5-summary.json").json();
const codes = FileAttachment("/data/q5-code-summary.csv").csv({typed: true});
const flags = FileAttachment("/data/q5-critical-summary.csv").csv({typed: true});
const q6 = FileAttachment("/data/q6-summary.json").json();
const byNta = FileAttachment("/data/q6-by-nta.csv").csv({typed: true});
const flow = FileAttachment("/data/q7-flow.csv").csv({typed: true});
const q7 = FileAttachment("/data/q7-summary.json").json();
const q8 = FileAttachment("/data/q8-summary.json").json();
```

```js
const percent = d3.format(".0%");
const format = d3.format(",");
const andList = items => new Intl.ListFormat("en-GB").format(items);
const numberWord = n => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);
// "one in three" for a share, with "nearly" or "more than" when it isn't exact
const oneIn = share => {
  const n = Math.round(1 / share);
  return `${Math.abs(share - 1 / n) < 0.005 ? "" : share < 1 / n ? "nearly " : "more than "}one in ${numberWord(n)}`;
};
const startYear = q1.start.slice(0, 4);

// Q2: share of A's by borough and by neighborhood (gray areas left out, as on the map)
const shareA = row => row.count_A / row.total_count;
const boroughsByA = d3.sort(boroughs, shareA);
const cityShareA = d3.sum(boroughs, d => d.count_A) / d3.sum(boroughs, d => d.total_count);
const coloredByA = d3.sort(nta.filter(d => !d.gray_reason), shareA);
const largeByA = coloredByA.filter(d => d.total_count >= 100);

// Q3: as on the Q3 page
const largeCuisines = d3.sort(cuisines, d => d.median).filter(d => d.count >= 1000);
const largeMedianRange = largeCuisines.at(-1).median - largeCuisines[0].median;
const straddling = cuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length;

// Q4
const chains = scoreSummary.filter(d => d.chain !== "All restaurants");
const allRestaurants = scoreSummary.find(d => d.chain === "All restaurants");

// Q5: codes cited at least 100 times, as in the Q5 scatter
const criticalShare = flags.find(d => d.flag === "Critical").pct_citations;
const isCritical = d => d.critical >= d.not_critical;
const bigCodes = codes.filter(d => d.citations >= 100);
const criticalMissed = d3.median(bigCodes.filter(isCritical), d => d.pct_missed_a);
const otherMissed = d3.median(bigCodes.filter(d => !isCritical(d)), d => d.pct_missed_a);

// Q6: neighborhoods with at least 100 first inspections, leaving out the areas the grade map hatches
const grayNtas = new Set(nta.filter(d => d.gray_reason).map(d => d.nta));
const wellMeasured = d3.sort(byNta.filter(d => d.compare && !grayNtas.has(d.nta) && d.inspections >= 100), d => d.any_pest_pct);
const pestLow = wellMeasured[0], pestHigh = wellMeasured.at(-1);

// Q7: of the cycles that ended in the A range, the share that got there only at the re-inspection
const secondTryShare = q7.n_a_at_reinspection
  / (q7.n_a_at_reinspection + flow.find(d => d.first_band === "0-13" && d.outcome === "A at first inspection").count);
const reinspectionMonths = Math.round(q7.median_days_to_reinspection / 30.4);

// Q8: restaurants closed at least once, against restaurants with a first inspection in the window (Q8's rough ratio)
const closedShare = q8.n_restaurants / q5.restaurants;
const closureTopLabel = (codes.find(d => d.code === q8.top_code)?.label ?? q8.top_code_description).toLowerCase();
```

## An A tells you how the last inspection went, not whether the first one failed

${percent(cityShareA)} of New York restaurants post an A, and diners read it as a clean bill of health. Across our eight questions, the card leaves out three things.

1. **How the A was earned.** ${Math.round(allRestaurants.pct_branches_missed_once)}% of restaurants have missed an A at a first inspection since ${startYear}, and ${oneIn(secondTryShare)} A's took a second inspection. While a restaurant waits for it, a median of ${reinspectionMonths} months, the window keeps the old card.
2. **What the inspector found.** The card doesn't show which violations were cited, or whether the kitchen was closed in between.
3. **What you can see from the street.** The neighborhood or the cuisine says little about any one kitchen: the differences between groups are smaller than the differences inside them.

<div class="tip" label="Before you walk in">

Look the restaurant up on [ABCEats](https://a816-health.nyc.gov/ABCEatsRestaurants), the city's inspection lookup. It shows a failed first inspection that the card in the window can't.

</div>

## The eight answers

1. **[How does a restaurant earn its A?](./questions/question-1)** By scoring 13 or less, at the first inspection or at the re-inspection that follows a miss. ${percent(q1.share_a_range)} of first inspections earn the A on the spot. The scores pile up just below the cutoff: ${format(q1.count_13)} first inspections scored 13 and only ${format(q1.count_14)} scored 14. The data show the drop, not why it happens.
2. **[How much does the share of A's vary by borough and neighborhood?](./questions/question-2)** Not much by borough: ${percent(shareA(boroughsByA[0]))} to ${percent(shareA(boroughsByA.at(-1)))} of restaurants show an A. Much more by neighborhood: even among neighborhoods with 100 or more restaurants, the share runs from ${percent(shareA(largeByA[0]))} to ${percent(shareA(largeByA.at(-1)))}.
3. **[How much do scores differ by cuisine?](./questions/question-3)** Somewhat, but less than within each cuisine. Among the ${largeCuisines.length} cuisines with at least 1,000 first inspections, the medians are ${largeMedianRange} points apart, yet in ${largeCuisines.filter(d => d.percentile_75 - d.percentile_25 > largeMedianRange).length} of them the middle half of the scores alone spans more than that. The middle half of ${straddling} of all ${q3.cuisines} cuisines straddles the A cutoff.
4. **[Do branches of the same chain get similar grades?](./questions/question-4)** On the door, yes: at ${andList(chainSummary.map(d => d.chain))}, more than ${Math.floor(d3.min(chainSummary, d => d.pct_A))}% of graded branches show an A. At the first inspection they differ more: the share of first inspections that missed an A is ${andList(chains.map(d => `${Math.round(d.pct_missed_a)}% at ${d.chain}`))}, against ${Math.round(allRestaurants.pct_missed_a)}% citywide. A re-inspection usually fixes the card before a diner sees it.
5. **[Which violations are cited most often, and what share are critical?](./questions/question-5)** The most cited code, ${codes[0].code} ${codes[0].label.toLowerCase()}, comes up at ${Math.round(codes[0].pct_inspections)}% of first inspections and ${isCritical(codes[0]) ? "is" : "is not"} Critical. ${Math.round(criticalShare)}% of all citations are Critical, and Critical codes come with a missed A more often: for a typical Critical code ${Math.round(criticalMissed)}% of the inspections that cite it missed, against ${Math.round(otherMissed)}% for a Not Critical one.
6. **[Where do mice, cockroaches and flies show up most?](./questions/question-6)** ${Math.round(q6.any_pest_pct)}% of routine first inspections cite at least one of the three. Among neighborhoods with 100 or more first inspections, the share runs from ${Math.round(pestLow.any_pest_pct)}% in ${pestLow.nta_name} to ${Math.round(pestHigh.any_pest_pct)}% in ${pestHigh.nta_name}. The three pests are not found in the same places, and where a restaurant is and what it serves overlap, so the charts can't say which of the two matters more.
7. **[Do restaurants that miss an A recover at the re-inspection?](./questions/question-7)** ${q7.share_recovered_of_reinspected > 0.5 ? "Most do" : "Many do"}: ${percent(q7.share_recovered_of_reinspected)} of the re-inspected misses reached the A range. But the re-inspection came a median of ${q7.median_days_to_reinspection} days later, not the month the city's guide describes, and the old card stays up all that time.
8. **[Which restaurants get closed, and how long until they reopen?](./questions/question-8)** Roughly ${oneIn(closedShare).replace(/^(nearly|more than) /, "")} restaurants has been closed by an inspector since ${startYear}. ${closureTopLabel[0].toUpperCase() + closureTopLabel.slice(1)} were cited at ${percent(q8.top_code_share)} of closing inspections. Of the ${format(q8.n_reopened)} closures with a reopening on file, the median lasted ${q8.median_days_closed} days, and once the restaurant earns its next grade the card no longer shows it.

## What these data can't say

- **Why.** Every difference here is an association. Neighborhood, cuisine, chain and the size and age of a restaurant all go together, and the charts don't separate them.
- **Restaurants that closed for good.** The city's file covers only restaurants open today, so restaurants that shut down after bad inspections are missing.
- **The latest numbers.** The file is updated daily. We work from one dated copy, so the numbers here are for first inspections from ${q1.start} to ${q1.end}.
