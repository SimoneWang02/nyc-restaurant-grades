---
title: Presentation
toc: false
sidebar: false
pager: false
footer: ""
---

```js
import {scoreHistogramBrush} from "./components/q1.js";
import {gradeMap} from "./components/q2.js";
import {cuisineBoxPlot} from "./components/q3.js";
import {gradeDots, scoreBars} from "./components/q4.js";
import {violationBars, codeScatter} from "./components/q5.js";
import {boroughOf, pestMap} from "./components/q6.js";
import {recoveryFlow, waitHistogram} from "./components/q7.js";
import {daysClosedChart} from "./components/q8.js";
import {magnifyingGlass} from "./components/lens.js";
```

```js
// Same files the question pages load, no new processing
const eda = FileAttachment("/data/eda.json").json();
const scores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
const q1 = FileAttachment("/data/q1-summary.json").json();
const boroughs = FileAttachment("/data/q2-boro.csv").csv({typed: true});
const nta = FileAttachment("/data/q2-nta.csv").csv({typed: true});
const q2 = FileAttachment("/data/q2-summary.json").json();
const ntaShapes = FileAttachment("/data/nta-2010.json").json();
const cuisines = FileAttachment("/data/q3-cuisines.csv").csv({typed: true});
const q3 = FileAttachment("/data/q3-summary.json").json();
const chainSummary = FileAttachment("/data/q4-chain-summary.csv").csv({typed: true});
const branches = FileAttachment("/data/q4-branches.csv").csv({typed: true});
const chainScores = FileAttachment("/data/q4-scores.csv").csv({typed: true});
const scoreSummary = FileAttachment("/data/q4-score-summary.csv").csv({typed: true});
const q5 = FileAttachment("/data/q5-summary.json").json();
const codes = FileAttachment("/data/q5-code-summary.csv").csv({typed: true});
const flags = FileAttachment("/data/q5-critical-summary.csv").csv({typed: true});
const q6 = FileAttachment("/data/q6-summary.json").json();
const pests = FileAttachment("/data/q6-pest-summary.csv").csv({typed: true});
const byNta = FileAttachment("/data/q6-by-nta.csv").csv({typed: true});
const flow = FileAttachment("/data/q7-flow.csv").csv({typed: true});
const days = FileAttachment("/data/q7-days.csv").csv({typed: true});
const q7 = FileAttachment("/data/q7-summary.json").json();
const daysClosed = FileAttachment("/data/q8-days-closed.csv").csv({typed: true});
const q8 = FileAttachment("/data/q8-summary.json").json();
```

```js
// Charts are drawn for the stage column, not the whole window
const stageWidth = Math.min(width, 1040);
const splitWidth = Math.round((stageWidth - 48) * 2 / 3);

// Numbers and phrases quoted in the steps
const percent = d3.format(".0%");
const format = d3.format(",");
const andList = items => new Intl.ListFormat("en-GB").format(items);
const range = (rows, value) => `${Math.round(d3.min(rows, value))}–${Math.round(d3.max(rows, value))}%`;

const shareA = row => row.count_A / row.total_count;
const boroughsByA = d3.sort(boroughs, shareA);
const coloredByA = d3.sort(nta.filter(d => !d.gray_reason), shareA);

const straddling = cuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length;

const chains = scoreSummary.filter(d => d.chain !== "All restaurants");

const criticalShare = flags.find(d => d.flag === "Critical").pct_citations;
const criticalCodes = codes.filter(d => d.citations >= 100 && d.critical >= d.not_critical);
const criticalMissed = d3.median(criticalCodes, d => d.pct_missed_a);

// pest rate of each borough, from its neighborhoods (same as the Q6 page)
const boroughPestRates = d3.rollups(
  byNta.filter(d => d.nta),
  rows => 100 * d3.sum(rows, d => d.any_pest) / d3.sum(rows, d => d.inspections),
  d => boroughOf[d.nta.slice(0, 2)]
);

const reinspectionMonths = Math.round(q7.median_days_to_reinspection / 30.4);

// Share of the city's restaurants (on the Q2 map) that post an A
const cityShareA = d3.sum(boroughs, d => d.count_A) / d3.sum(boroughs, d => d.total_count);

// Of the inspection cycles that ended in the A range, the share that got there only at the re-inspection (same as the Q7 page)
const secondTryShare = q7.n_a_at_reinspection
  / (q7.n_a_at_reinspection + flow.find(d => d.first_band === "0-13" && d.outcome === "A at first inspection").count);

// The three pest codes of Q6, with their Q5 missed-A rates
const pestCodes = ["04L", "04M", "04N"].map(code => codes.find(d => d.code === code)).filter(Boolean);

// Short name of the code cited at the most closing inspections (Q8): its Q5 label, or the Q8 description
const closureTopLabel = (codes.find(d => d.code === q8.top_code)?.label ?? q8.top_code_description).toLowerCase();
```

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&display=swap">
<link rel="stylesheet" href="./components/q1.css">
<link rel="stylesheet" href="./components/q2.css">
<link rel="stylesheet" href="./components/q3.css">
<link rel="stylesheet" href="./components/q4.css">
<link rel="stylesheet" href="./components/q5.css">
<link rel="stylesheet" href="./components/q6.css">

<div class="story-loader" role="progressbar" aria-label="Loading the presentation" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
  <p>Loading</p>
  <span class="story-loader-track"><span class="story-loader-bar"></span></span>
</div>

<!-- Cover photos are small copies (at most 600×800) of src/images/grade-pictures/, made with:
     python3 -c "import sys,PIL.Image as I,PIL.ImageOps as O; [O.contain(O.exif_transpose(I.open(f)).convert('RGB'),(600,800)).save(f.replace('grade-pictures/','grade-pictures-small/'),quality=82) for f in sys.argv[1:]]" src/images/grade-pictures/*.jpg -->
<div class="story-wall" role="img" aria-label="Photos of A grade cards in New York restaurant windows">
  <img src="./images/grade-pictures-small/IMG_0402.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0403.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0404.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0405.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0425.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0427.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0447.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0450.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0470.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0472.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0480.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0481.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0482.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0483.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0484.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0485.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0507.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0509.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0514.jpg" alt="">
  <img src="./images/grade-pictures-small/IMG_0515.jpg" alt="">
</div>

<div class="story-dashes" aria-hidden="true"></div>

<!-- Cover only: the photo page is ripped at the top-left corner, and the detail pages show through -->
<nav class="backstage-corner" aria-label="Detail pages">
<a class="backstage" href="./dataset-eda">
<svg viewBox="0 0 260 110" aria-hidden="true">
  <defs>
    <filter id="tear-edge" x="-10%" y="-10%" width="130%" height="130%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="2" seed="4" result="shape"/>
      <feDisplacementMap in="SourceGraphic" in2="shape" scale="10" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="9" result="fibers"/>
      <feDisplacementMap in="wobbly" in2="fibers" scale="3.5" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="rim-edge" x="-10%" y="-10%" width="130%" height="130%">
      <feTurbulence type="fractalNoise" baseFrequency="0.035 0.05" numOctaves="2" seed="4" result="shape"/>
      <feDisplacementMap in="SourceGraphic" in2="shape" scale="10" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.09 0.3" numOctaves="3" seed="2" result="fibers"/>
      <feDisplacementMap in="wobbly" in2="fibers" scale="7" xChannelSelector="R" yChannelSelector="G" result="rim"/>
      <feGaussianBlur in="rim" stdDeviation="0.25"/>
    </filter>
    <filter id="flap-edge" x="-20%" y="-20%" width="150%" height="150%">
      <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="5" result="shape"/>
      <feDisplacementMap in="SourceGraphic" in2="shape" scale="8" xChannelSelector="R" yChannelSelector="G" result="wobbly"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="7" result="fibers"/>
      <feDisplacementMap in="wobbly" in2="fibers" scale="4" xChannelSelector="R" yChannelSelector="G" result="flap"/>
      <feDropShadow in="flap" dx="3" dy="5" stdDeviation="4" flood-opacity="0.55"/>
    </filter>
    <clipPath id="fold"><path class="tear-fold" d="M349,-126 L109,150 L600,600 L600,-126 Z"/></clipPath>
    <filter id="soft-shadow"><feGaussianBlur stdDeviation="4"/></filter>
    <mask id="hole" maskUnits="userSpaceOnUse" x="-20" y="-20" width="340" height="160">
      <path class="tear-hole" fill="#fff" filter="url(#tear-edge)" d="M-20,-20 L236,-20 L236,0 C230,20 222,38 206,54 C176,66 130,62 100,66 C68,70 36,64 0,72 L-20,74 Z"/>
    </mask>
    <linearGradient id="stage" x1="0" y1="0" x2="0" y2="80" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#1c1d23"/>
      <stop offset="1" stop-color="#0c0c10"/>
    </linearGradient>
    <linearGradient id="paper-back" x1="0.45" y1="0.3" x2="1" y2="0.85">
      <stop offset="0" stop-color="#a9a59b"/>
      <stop offset="0.3" stop-color="#ece9e1"/>
      <stop offset="0.75" stop-color="#fffefa"/>
      <stop offset="1" stop-color="#e4e0d6"/>
    </linearGradient>
  </defs>
  <path class="tear-rim" fill="#fbfaf6" filter="url(#rim-edge)" d="M-20,-20 L243,-20 L243,0 C237,22 229,42 211,60 C179,71 131,67 100,71 C67,75 35,69 0,77 L-20,79 Z"/>
  <g mask="url(#hole)">
    <rect x="-20" y="-20" width="340" height="160" fill="url(#stage)"/>
    <path class="tear-shadow" fill="none" stroke="#000" stroke-width="12" opacity="0.8" filter="url(#soft-shadow)" d="M236,0 C230,20 222,38 206,54 C176,66 130,62 100,66 C68,70 36,64 0,72"/>
  </g>
  <g clip-path="url(#fold)"><path class="tear-flap" fill="url(#paper-back)" filter="url(#flap-edge)" d="M241,-2 C241,14 242,30 242,48 C228,52 212,56 183,67 Z"/></g>
</svg>
<span>Backstage</span>
</a>
</nav>

<div id="story">

<section class="step step-cover" data-wall="full">
  <div class="lens-wrap">
    <div class="lens-handle" aria-hidden="true"></div>
    <div class="lens">
      <h1>Behind <span>the A</span></h1>
      <p>What does an A on the door<br>really tell you?</p>
    </div>
  </div>
</section>

<section class="step step-over-wall" data-wall="faded">
  <div class="wall-note">
    <h2>${cityShareA > 0.5 ? "Most" : "Many"} restaurant windows in New York show an A</h2>
    <p>City health inspectors drop in unannounced, score what they find, and the result goes in the window as an A, B or C. ${percent(cityShareA)} of restaurants post an A. This walk-through peels back what that card leaves out, one layer at a time.</p>
  </div>
</section>

<section class="step">
  <p class="step-kicker">The record</p>
  <h2>Behind every card is a public inspection record</h2>
  <div class="stats">
    <div><span class="stat-number">${format(eda.tables.restaurants.rows)}</span>restaurants</div>
    <div><span class="stat-number">${format(eda.tables.inspections.rows)}</span>inspections</div>
    <div><span class="stat-number">${format(eda.tables.violations.rows)}</span>violations</div>
  </div>
  <p class="step-text">NYC Open Data lists every visit, its score and each violation cited, one row per violation. We split it into restaurants, inspections and violations, and dropped restaurants that haven't been inspected yet.</p>
  <p class="step-text step-text-small">The city keeps only restaurants that are open now, with roughly their last three years of inspections. Closed restaurants aren't in the data.</p>
</section>

<section class="step">
  <p class="step-kicker">How grading works</p>
  <h2>Points count against you, and a first-visit miss gets a second try</h2>
  <div class="scale" role="img" aria-label="Score scale: 0 to 13 is an A, 14 to 27 is a B, 28 and up is a C">
    <div class="scale-band scale-a"><span class="scale-letter">A</span><span>0 to 13 points</span></div>
    <div class="scale-band scale-b"><span class="scale-letter">B</span><span>14 to 27</span></div>
    <div class="scale-band scale-c"><span class="scale-letter">C</span><span>28 and up</span></div>
  </div>
  <p class="step-text">Every violation adds points, so a lower score is better. A first inspection at 13 or under earns an A on the spot. Anything higher gets no letter yet: the inspector comes back, and the second visit sets the grade. So the door never shows how the first visit went.</p>
  <p class="step-text step-text-small">A restaurant that gets a B or C can post "Grade Pending" until its hearing. Inspectors can also close a restaurant on the spot for a public health hazard.</p>
</section>

<section class="step">
  <p class="step-kicker">The first visit, Q1</p>
  <h2>First-inspection scores pile up right at the A cutoff</h2>
  <div class="step-chart"><div class="step-chart-inner">${scoreHistogramBrush(scores, {width: stageWidth, q1, height: 400})}</div></div>
  <p class="step-text">${format(q1.count_13)} first inspections land exactly on 13, the last A score, but only ${format(q1.count_14)} on 14. The data show the drop, not why. Only ${percent(q1.share_a_range)} of first visits earn an A on the spot, against the ${percent(cityShareA)} of windows that show one. The rest get no letter yet, only a second visit.</p>
</section>

<section class="step">
  <p class="step-kicker">The second try, Q7</p>
  <h2>${q7.share_recovered_of_reinspected > 0.5 ? "Most" : "Many"} restaurants that miss an A get it on the second try</h2>
  <div class="step-chart"><div class="step-chart-inner">${recoveryFlow(flow, {band: "Both bands", width: stageWidth})}</div></div>
  <p class="step-text">Of the first inspections that missed an A and had a scored re-inspection, ${percent(q7.share_recovered_of_reinspected)} reached the A range the second time. About one in ${Math.round(1 / secondTryShare)} inspection cycles that ended in the A range took two visits to get there, and the card looks the same.</p>
</section>

<section class="step">
  <p class="step-kicker">The second try, Q7</p>
  <h2>${reinspectionMonths >= 2 ? `The city says "typically within a month." The median wait is ${reinspectionMonths} months.` : "The median wait for a re-inspection is about a month"}</h2>
  <div class="step-chart"><div class="step-chart-inner">${waitHistogram(days, q7, {band: "Both bands", width: stageWidth})}</div></div>
  <p class="step-text">The median wait was ${q7.median_days_to_reinspection} days, and only ${percent(q7.share_reinspected_under_30_days)} of re-inspections came within 30 days. Until then, the window keeps showing the restaurant's old grade. Does that happen even at the city's best-known names?</p>
</section>

<section class="step">
  <p class="step-kicker">A name you know, Q4</p>
  <h2>Chain branches almost all show an A on the door</h2>
  <div class="step-chart"><div class="step-chart-inner">${gradeDots(branches.filter(d => d.in_sample), "All")}</div></div>
  <p class="step-text">At ${andList(chainSummary.map(d => d.chain))}, more than ${Math.floor(d3.min(chainSummary, d => d.pct_A))}% of branches post an A. Did every first visit go that well?</p>
</section>

<section class="step">
  <p class="step-kicker">A name you know, Q4</p>
  <h2>But many of those branches missed an A on a first inspection</h2>
  <div class="step-chart"><div class="step-chart-inner">${scoreBars(chainScores, scores, scoreSummary)}</div></div>
  <p class="step-text">The chains missed an A on ${range(chains, d => d.pct_missed_a)} of first inspections, ${d3.max(chains, d => d.pct_missed_a) < q5.pct_missed_a ? "less than" : "about as often as"} the city's ${Math.round(q5.pct_missed_a)}%, yet ${range(chains, d => d.pct_branches_missed_once)} of their branches missed at least once. The second try usually put the A back, so the door doesn't show it.</p>
</section>

<section class="step step-over-wall" data-wall="faded">
  <div class="wall-note">
    <h2>An A doesn't say what the inspector found</h2>
    <p>Every visit ends with a list of violations, and each one adds points. Even an A allows up to 13 of them. Here is what's on those lists.</p>
  </div>
</section>

<section class="step">
  <p class="step-kicker">What the inspector found, Q5</p>
  <h2>One violation shows up in ${Math.round(codes[0].pct_inspections)}% of inspections</h2>
  <div class="step-chart"><div class="step-chart-inner">${violationBars(codes.slice(0, 15))}</div></div>
  <p class="step-text">It's ${codes[0].label.toLowerCase()} (code ${codes[0].code}). Across all codes, ${Math.round(criticalShare)}% of citations are Critical: the violations the city considers most likely to make someone sick. Do those cost the A?</p>
</section>

<section class="step">
  <p class="step-kicker">What the inspector found, Q5</p>
  <h2>${criticalMissed > 50 ? "A Critical violation usually costs the A" : "Critical violations make a missed A more likely"}</h2>
  <div class="step-chart"><div class="step-chart-inner">${codeScatter(codes.filter(d => d.citations >= 100), q5.pct_missed_a)}</div></div>
  <p class="step-text">For a typical mostly-Critical code, ${Math.round(criticalMissed)}% of the inspections that cite it miss an A, against ${Math.round(q5.pct_missed_a)}% of all inspections (the dashed line). Mice, roaches and flies are among them: ${range(pestCodes, d => d.pct_missed_a)} of the inspections that cite one miss an A.</p>
</section>

<section class="step step-split">
  <div class="step-side">
    <p class="step-kicker">What the inspector found, Q6</p>
    <h2>One in ${Math.round(100 / q6.any_pest_pct)} first inspections finds mice, roaches or flies</h2>
    <p class="step-text">Boroughs differ by only a few points, from ${range(boroughPestRates, d => d[1])}; neighborhoods differ more, and darker means more inspections with pests. The code for ${closureTopLabel} is cited at ${percent(q8.top_code_share)} of the inspections that closed a restaurant, against ${percent(q8.top_code_first_share)} of first inspections.</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner">${pestMap(ntaShapes, "any_pest", "All", {byNta, pests})}</div></div>
</section>

<section class="step">
  <p class="step-kicker">The worst case, Q8</p>
  <h2>${q8.share_reopened > 0.5 ? "Most" : "Some"} closed restaurants reopen, usually within ${q8.median_days_closed <= 14 ? "days" : "weeks"}</h2>
  <div class="step-chart"><div class="step-chart-inner">${daysClosedChart(daysClosed, q8, {width: stageWidth})}</div></div>
  <p class="step-text">${percent(q8.share_reopened)} of closures end in a recorded reopening, after a median of ${q8.median_days_closed} days, and the card that goes back up doesn't say the kitchen was closed. A restaurant that closed for good drops out of the city's file, so it can't appear here.</p>
</section>

<section class="step step-over-wall" data-wall="faded">
  <div class="wall-note">
    <h2>So can you tell from the street instead?</h2>
    <p>The card hides the first visit, the violations and the closures. Two things you can see before you walk in are where a restaurant is and what it serves.</p>
  </div>
</section>

<section class="step step-split">
  <div class="step-side">
    <p class="step-kicker">From the street, Q2</p>
    <h2>The boroughs are close; the neighborhoods are not</h2>
    <p class="step-text">The share of restaurants with an A runs from ${percent(shareA(boroughsByA[0]))} in ${boroughsByA[0].boro} to ${percent(shareA(boroughsByA.at(-1)))} in ${boroughsByA.at(-1).boro}. Across neighborhoods it runs from ${percent(shareA(coloredByA[0]))} to ${percent(shareA(coloredByA.at(-1)))}; the extremes are small neighborhoods, where a few restaurants move the share a lot. What about the menu?</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner">${gradeMap(ntaShapes, nta, boroughs, {width: splitWidth, grade: "A", minRestaurants: q2.min_restaurants})}</div></div>
</section>

<section class="step step-split">
  <div class="step-side">
    <p class="step-kicker">From the street, Q3</p>
    <h2>Almost every cuisine sits on both sides of the cutoff</h2>
    <p class="step-text">In ${straddling} of the ${q3.cuisines} cuisines, the middle half of first-inspection scores crosses from A into B. Knowing the cuisine says little about one restaurant.</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner">${cuisineBoxPlot(cuisines, {width: splitWidth, sortBy: "Median score"})}</div></div>
</section>

<section class="step step-over-wall" data-wall="faded">
  <div class="wall-note">
    <h2>So what does an A tell you?</h2>
    <ul>
      <li>It means the latest graded inspection scored 13 or less, often on the second try, months after the first.</li>
      <li>It doesn't show how the first visit went, what the inspector found, or whether the kitchen was closed in between.</li>
      <li>Chain, neighborhood and cuisine shift the odds, but say little about any one kitchen.</li>
    </ul>
    <p>To see more than the card, look a restaurant up on <a href="https://a816-health.nyc.gov/ABCEatsRestaurants">ABCEats</a>, the city's inspection lookup.</p>
    <p class="wall-links">The full analysis: <a href="./dataset-eda">dataset</a>, <a href="./questions/question-1">Q1</a>, <a href="./questions/question-2">Q2</a>, <a href="./questions/question-3">Q3</a>, <a href="./questions/question-4">Q4</a>, <a href="./questions/question-5">Q5</a>, <a href="./questions/question-6">Q6</a>, <a href="./questions/question-7">Q7</a>, <a href="./questions/question-8">Q8</a></p>
  </div>
</section>

</div>

<nav class="story-buttons" aria-label="Presentation steps">
  <button class="story-back"><svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>Back</button>
  <span class="story-count visually-hidden" aria-live="polite"></span>
  <button class="story-next">Next<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>
</nav>

```js
// Click-through steps: arrow keys, space, or a click on either half of the screen
const steps = [...document.querySelectorAll("#story .step")];
const wall = document.querySelector(".story-wall");
const dashes = document.querySelector(".story-dashes");
const buttons = document.querySelector(".story-buttons");
const count = document.querySelector(".story-count");
const back = document.querySelector(".story-back");
const next = document.querySelector(".story-next");
const story = document.querySelector("#story");
const narrow = matchMedia("(max-width: 700px)");
dashes.replaceChildren(...steps.map(() => document.createElement("span")));

// Photo pile: photos cover the whole screen and run past its edges. Each photo starts from a
// staggered grid spot, closer than one photo apart so there are no gaps, then gets a random nudge
// and tilt so the grid doesn't show. The photos repeat until every spot is filled, so a bigger
// screen just gets more copies. Randomness comes from a hash, so the pile looks the same on every load.
const hash = (seed) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value) - 0.5;
};
const originals = [...wall.children];

const loader = document.querySelector(".story-loader");
function liftLoader(lensReady) {
  if (!loader) return;
  const fontSheet = document.querySelector('link[href*="family=Archivo"]');
  const fontLoaded = Promise.race([
    (!fontSheet || fontSheet.sheet ? Promise.resolve() : new Promise((done) => {
      fontSheet.addEventListener("load", done, {once: true});
      fontSheet.addEventListener("error", done, {once: true});
    })).then(() => document.fonts.load('800 1em "Archivo"')),
    new Promise((done) => setTimeout(done, 5000))
  ]);
  const assets = [...originals.map((photo) => [photo.decode(), 1]), [fontLoaded, 1], [lensReady, 4]];
  const total = d3.sum(assets, ([, weight]) => weight);
  let loaded = 0;
  const done = assets.map(([asset, weight]) => asset.catch(() => {}).then(() => {
    loaded += weight;
    loader.style.setProperty("--progress", loaded / total);
    loader.setAttribute("aria-valuenow", Math.round((100 * loaded) / total));
  }));
  Promise.race([Promise.all(done), new Promise((resolve) => setTimeout(resolve, 20000))]).then(() => {
    loader.classList.add("done");
    setTimeout(() => loader.remove(), 400);
  });
}

const pile = [];
function layoutPile() {
  const photoHeight = 0.28 * innerHeight;
  // Size of an average photo with its white border, tilted up to 15°
  const photoWidth = photoHeight * 1.05 * (0.75 * Math.cos(0.26) + Math.sin(0.26));
  const photoTall = photoHeight * 1.05 * (Math.cos(0.26) + 0.75 * Math.sin(0.26));
  const stepX = photoWidth * 0.7;
  const stepY = photoTall * 0.65;
  // Spot centers reach half a step past the screen edge, so the photos bleed off it
  const roomX = innerWidth / 2 + stepX / 2;
  const roomY = innerHeight / 2 + stepY / 2;
  const cells = [];
  for (let row = -Math.ceil(roomY / stepY); row <= Math.ceil(roomY / stepY); row++) {
    for (let column = -Math.ceil(roomX / stepX) - 1; column <= Math.ceil(roomX / stepX); column++) {
      const x = (column + (Math.abs(row) % 2) / 2) * stepX;
      const y = row * stepY;
      if (Math.abs(x) <= roomX && Math.abs(y) <= roomY) cells.push({x, y});
    }
  }
  // One photo per spot: repeat the originals as needed. Each photo gets a size from 0.7x to 1.3x;
  // smaller ones sit further back and land first, so the pile has some depth.
  while (pile.length < cells.length) {
    const photo = pile.length < originals.length ? originals[pile.length] : originals[pile.length % originals.length].cloneNode();
    const size = 1 + hash(pile.length + 501) * 0.6;
    photo.style.setProperty("--s", size);
    photo.style.setProperty("--i", (size - 0.7) / 0.6);
    photo.style.zIndex = Math.round(size * 100);
    pile.push(photo);
    wall.append(photo);
  }
  pile.splice(cells.length).forEach((photo) => photo.remove());
  // Shuffle the spots, then give each photo the free spot farthest from its own copies, so repeats
  // of the same photo don't land side by side
  let free = cells.map((cell, spot) => ({...cell, order: hash(spot + 101)})).sort((a, b) => a.order - b.order);
  const placed = new Map();
  wall.style.setProperty("--photo-height", `${photoHeight}px`);
  pile.forEach((photo, index) => {
    const copies = placed.get(photo.src) ?? [];
    const gap = (spot) => Math.min(Infinity, ...copies.map((copy) => Math.hypot(copy.x - spot.x, copy.y - spot.y)));
    const cell = free.reduce((best, spot) => (gap(spot) > gap(best) ? spot : best));
    free = free.filter((spot) => spot !== cell);
    placed.set(photo.src, [...copies, cell]);
    photo.style.setProperty("--x", `${cell.x + hash(index * 3 + 1) * 0.35 * stepX}px`);
    photo.style.setProperty("--y", `${cell.y + hash(index * 3 + 2) * 0.35 * stepY}px`);
    photo.style.setProperty("--r", `${hash(index * 3 + 3) * 30}deg`);
  });
}
layoutPile();

// Scales the active chart so the whole step fits on one screen: down when it is too tall,
// up (to 1.6x) when it leaves the column half empty. Scaling an inner wrapper leaves the
// chart's own layout and SVG coordinates untouched.
function fit(step) {
  const box = step.querySelector(".step-chart");
  if (!box) return;
  const inner = box.querySelector(".step-chart-inner");
  inner.style.transform = "";
  box.style.height = "";
  const naturalHeight = inner.offsetHeight;
  if (!naturalHeight) return;
  // Width actually drawn: the widest SVG (legends and controls are narrower than the chart)
  const left = inner.getBoundingClientRect().left;
  const naturalWidth = d3.max(inner.querySelectorAll("svg"), svg => svg.getBoundingClientRect().right - left) || inner.scrollWidth;
  const sideBySide = step.classList.contains("step-split") && !narrow.matches;
  const besideChart = sideBySide ? [] : [...step.children].filter(child => child !== box);
  const textHeight = d3.sum(besideChart, child => {
    const style = getComputedStyle(child);
    return child.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
  });
  const chrome = dashes.offsetHeight + buttons.offsetHeight + parseFloat(getComputedStyle(step).paddingTop) + 32;
  const fitHeight = (window.innerHeight - chrome - textHeight) / naturalHeight;
  const fitWidth = box.clientWidth / naturalWidth;
  const scale = Math.max(0.5, Math.min(1.6, fitHeight, fitWidth));
  if (Math.abs(scale - 1) < 0.02) return;
  inner.style.transform = `scale(${scale})`;
  box.style.height = `${naturalHeight * scale}px`;
}

function show(index) {
  const current = Math.max(0, Math.min(steps.length - 1, index));
  const step = steps[current];
  steps.forEach((other, i) => other.classList.toggle("active", i === current));
  fit(step);
  [...dashes.children].forEach((dash, i) => dash.classList.toggle("done", i <= current));
  const onCover = step.classList.contains("step-cover");
  dashes.style.visibility = onCover ? "hidden" : "";
  buttons.classList.toggle("on-cover", onCover);
  next.firstChild.textContent = onCover ? "Start" : "Next";
  wall.dataset.mode = step.dataset.wall ?? "hidden";
  wall.setAttribute("aria-hidden", wall.dataset.mode === "hidden");
  back.disabled = current === 0;
  next.disabled = current === steps.length - 1;
  count.textContent = `Step ${current + 1} of ${steps.length}: ${step.querySelector("h1, h2").textContent}`;
  if (location.hash !== "#" + (current + 1)) history.replaceState(null, "", "#" + (current + 1));
  window.scrollTo(0, 0);
  return current;
}

const fromHash = () => (parseInt(location.hash.slice(1)) || 1) - 1;
let current = show(fromHash());

function onKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  // A chart already handled the key (Enter or Space on a map borough)
  if (event.defaultPrevented) return;
  if (event.target.closest("input, textarea, select")) return;
  // Space on a focused link or button activates it instead of moving the deck
  if (event.key === " " && event.target.closest("a, button")) return;
  if (["ArrowRight", "PageDown", " "].includes(event.key)) current = show(current + 1);
  else if (["ArrowLeft", "PageUp"].includes(event.key)) current = show(current - 1);
  else return;
  event.preventDefault();
}

// Clicks on and around charts, links and buttons keep their own behavior (tooltips, brush, zoom),
// and selecting text doesn't move the deck
function onClick(event) {
  if (event.target.closest(".step-chart, svg, a, button, input, label, select")) return;
  if (getSelection().toString()) return;
  current = show(current + (event.clientX > window.innerWidth / 2 ? 1 : -1));
}

const goBack = () => (current = show(current - 1));
const goNext = () => (current = show(current + 1));
const onHashChange = () => (current = show(fromHash()));
const onResize = () => {
  layoutPile();
  fit(steps[current]);
};
// Charts arrive after their data loads and redraw on resize, so refit when one changes size;
// the web font also changes text height once it arrives
const refit = new ResizeObserver(onResize);
for (const inner of document.querySelectorAll(".step-chart-inner")) refit.observe(inner);
document.fonts.ready.then(onResize);
addEventListener("resize", onResize);
addEventListener("hashchange", onHashChange);
addEventListener("keydown", onKey);
narrow.addEventListener("change", onResize);
story.addEventListener("click", onClick);
back.addEventListener("click", goBack);
next.addEventListener("click", goNext);
// The cover's magnifying glass (WebGL); it drops away when the talk moves on
const lens = magnifyingGlass(wall, steps[0], document.querySelector(".lens-wrap"));
liftLoader(lens.ready);
invalidation.then(() => {
  lens.remove();
  refit.disconnect();
  removeEventListener("resize", onResize);
  removeEventListener("hashchange", onHashChange);
  removeEventListener("keydown", onKey);
  narrow.removeEventListener("change", onResize);
  story.removeEventListener("click", onClick);
  back.removeEventListener("click", goBack);
  next.removeEventListener("click", goNext);
});
```

<style>
/* Colors taken from the city's grade cards */
:root {
  --card-a: #26398a;
  --card-b: #2f7d4a;
  --card-c: #e0851f;
  --card-paper: #eef2f8;
  --ink: #1d2230;
  --ink-muted: #586174;
  --theme-background: var(--card-paper);
}

/* Paper color to the window edges */
html, body { background: var(--card-paper); }

#observablehq-main,
.story-buttons {
  font-family: "Archivo", system-ui, sans-serif;
  color: var(--ink);
}

/* One screen per step: drop the page's outer margins so nothing scrolls */
#observablehq-center { margin-top: 0; margin-bottom: 0; padding-top: 0; padding-bottom: 0; }
#observablehq-main { margin-bottom: 0; }
#observablehq-footer { display: none; }
@media (min-width: 701px) { html, body { overflow: hidden; } }
/* Phones may still scroll: a stable gutter keeps `width` (and the charts) from redrawing when they do */
@media (max-width: 700px) { html { scrollbar-gutter: stable; } }

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.story-loader {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.9rem;
  background: var(--card-paper);
  color: var(--card-a);
  font-family: system-ui, sans-serif;
  transition: opacity 300ms ease;
}
.story-loader p { margin: 0; font-size: 1.1rem; font-weight: 700; opacity: 0.75; }
.story-loader-track { width: min(16rem, 60vw); height: 4px; border-radius: 2px; background: rgb(38 57 138 / 0.18); overflow: hidden; }
.story-loader-bar { display: block; height: 100%; background: var(--card-a); transform-origin: left; transform: scaleX(var(--progress, 0)); transition: transform 200ms ease-out; }
.story-loader.done { opacity: 0; pointer-events: none; }
.story-loader:not(.done) ~ *,
.story-loader:not(.done) ~ * * { animation-play-state: paused !important; }
@media (prefers-reduced-motion: reduce) {
  .story-loader, .story-loader-bar { transition: none; }
}

/* Photo pile: covers the screen, dims behind the cover title, fades behind the notes.
   --photo-height and each photo's --x, --y, --r, --s and --i are set by the pile layout in the script. */
.story-wall {
  position: fixed;
  inset: 0;
  overflow: hidden;
  z-index: 0;
  transition: opacity 400ms ease, filter 400ms ease;
}
.story-wall img {
  position: absolute;
  left: 50%;
  top: 50%;
  height: var(--photo-height);
  aspect-ratio: 3 / 4;
  object-fit: cover;
  background: #fff;
  padding: calc(var(--photo-height) * 0.025);
  /* Depth: small photos (back of the pile) are a little darker and cast a fainter shadow */
  box-shadow: 0 0.4rem 1.2rem rgb(0 0 0 / calc(0.4 * var(--s) - 0.08));
  filter: brightness(min(1, calc(0.3 + 0.7 * var(--s))));
  transform: translate(-50%, -50%) translate(var(--x), var(--y)) rotate(var(--r)) scale(var(--s));
  animation: photo-drop 350ms cubic-bezier(0.2, 0.7, 0.3, 1) both;
  /* --i is the photo's place in the stack, 0 to 1, so the whole pile lands in about a second */
  animation-delay: calc(var(--i) * 0.8s);
}
.story-wall[data-mode="hidden"] { opacity: 0; pointer-events: none; }
.story-wall[data-mode="faded"] { opacity: 0.13; filter: grayscale(1); }
@keyframes photo-drop {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) translate(var(--x), calc(var(--y) - 6vh)) rotate(calc(var(--r) * 2)) scale(calc(var(--s) * 1.15));
  }
}

.story-dashes {
  display: flex;
  gap: 4px;
  position: sticky;
  top: 0;
  z-index: 2;
  max-width: 1040px;
  margin: 0 auto;
  padding: 0.75rem 0;
}
.story-dashes span { flex: 1; height: 4px; border-radius: 2px; background: rgb(38 57 138 / 0.18); }
.story-dashes span.done { background: var(--card-a); }

/* Every step starts at the same height, so headlines don't jump between steps */
#story { position: relative; z-index: 1; }
#story .step {
  display: none;
  min-height: calc(100vh - 8.5rem);  /* leaves room for the progress dashes and the Back/Next row */
  flex-direction: column;
  justify-content: flex-start;
  padding-top: 6vh;
  box-sizing: border-box;
  max-width: 1040px;
  margin: 0 auto;
}
#story .step.active { display: flex; }

/* Charts keep their own size; fit() scales the inner wrapper */
.step-chart-inner { transform-origin: top left; }

/* Maps and the box plot: words on the left, chart on the right */
#story .step-split.active {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 3rem;
  align-items: start;
}
.step-split .step-text { font-size: 1.2rem; }

#story h2 {
  font-size: clamp(1.8rem, 3.2vw, 2.6rem);
  font-weight: 800;
  font-stretch: 112%;
  line-height: 1.1;
  letter-spacing: -0.01em;
  color: var(--card-a);
  max-width: 28ch;
  margin: 0 0 1.5rem;
}
.step-kicker {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--card-a);
  opacity: 0.75;
  margin: 0 0 0.6rem;
}
.step-text {
  font-size: 1.3rem;
  line-height: 1.5;
  max-width: 58ch;
  margin: 1.5rem 0 0;
}
.step-text-small { font-size: 1.1rem; color: var(--ink-muted); margin-top: 0.75rem; }

/* The data step: three big counts in a row */
.stats { display: flex; gap: 4rem; font-size: 1.2rem; color: var(--ink-muted); }
.stat-number { display: block; font-size: clamp(2.4rem, 4.5vw, 3.6rem); font-weight: 800; font-stretch: 112%; color: var(--card-a); }

/* Cover and wall notes sit lower, over the photos */
#story .step-cover { justify-content: center; padding: 0; }
#story .step-over-wall { justify-content: center; padding-top: 0; }
/* While the lens drops away the cover stays on screen (over the next step) so its title goes with it */
#story .step.leaving { display: flex; position: absolute; top: 0; left: 0; right: 0; pointer-events: none; }
#story .step { transition: opacity 250ms ease-out; }
#story .step-cover.leaving ~ .step.active { opacity: 0; transition: none; }

/* Cover: a magnifying glass over the photos, drawn by components/lens.js. The title is HTML on the glass. */
.lens-gl { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 0; pointer-events: none; }
.lens-wrap { --d: min(78vh, 46vw); position: relative; width: var(--d); height: var(--d); margin: 0 auto; translate: -3vw -2vh; }
.lens {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  /* The title is seen through the glass: never let it spill past the rim while the lens moves.
     The glass is 91.5% of the lens radius (the rest is the metal rim) */
  clip-path: circle(45.75%);
  /* The circle narrows toward the top and "Behind" is the widest line, so the block sits a little
     below center (pure centering would be 0; equal corner margins would be 0.183, too much space on top) */
  padding-top: calc(var(--d) * 0.08);
}
#story .lens h1 {
  font-size: calc(var(--d) * 0.155);
  font-weight: 900;
  font-stretch: 125%;
  line-height: 0.86;
  letter-spacing: -0.02em;
  color: var(--card-a);
  margin: 0;
  max-width: none;
}
.lens h1 span { display: block; }
.lens p { font-size: calc(var(--d) * 0.042); font-weight: 600; line-height: 1.25; max-width: none; margin: calc(var(--d) * 0.045) 0 0; color: var(--card-a); }
/* Without WebGL: a plain CSS lens */
.lens-wrap:not(.gl) .lens {
  border: calc(var(--d) * 0.04) solid #1b2a66;
  background: radial-gradient(circle at 34% 28%, rgb(255 255 255 / 0.93), rgb(240 243 250 / 0.88) 60%, rgb(223 230 242 / 0.86));
  backdrop-filter: blur(2px);
  box-shadow: 0 2.5rem 4rem rgb(0 0 0 / 0.38), inset 0 0 0 0.4rem rgb(255 255 255 / 0.7);
}
.lens-handle {
  position: absolute;
  width: 11%;
  height: 52%;
  left: calc(85.4% - 5.5%);
  top: 85.4%;
  transform-origin: 50% 0;
  rotate: -45deg;
  border-radius: 0.8rem 0.8rem 1.4rem 1.4rem;
  background: linear-gradient(90deg, #121b44, #34478f 45%, #121b44);
  box-shadow: 0 1.5rem 2.5rem rgb(0 0 0 / 0.35);
}
.lens-wrap.gl .lens-handle { display: none; }
@media (prefers-reduced-motion: no-preference) {
  #story .step-cover.active .lens-wrap:not(.gl) { animation: lens-in 1100ms 1.6s cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  @keyframes lens-in { from { opacity: 0; transform: translate(45vw, 20vh) rotate(14deg); } }
}

/* Cover only: the photo page is torn at the top-left corner, with a dark stage behind it.
   The SVG draws the photo paper's white core along the tear, the hole, and the torn flap folded back. */
/* Hidden, not display: none, off the cover, so the opening rip plays once per page load instead of on every return */
.story-wall:not([data-mode="full"]) ~ .backstage-corner .backstage { visibility: hidden; }
.backstage-corner .backstage {
  display: block;
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2;
  /* Sized in em so the hole in the SVG always fits the label */
  font-size: clamp(1rem, 1.8vmin, 1.6rem);
  width: 13em;
  aspect-ratio: 260 / 110;
  color: #fff;
  text-decoration: none;
}
.backstage svg { display: block; width: 100%; height: 100%; overflow: visible; }
.backstage span {
  position: absolute;
  left: 1.3em;
  top: 1.17em;
  line-height: 1;
  font-weight: 800;
  font-stretch: 112%;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}
/* Hover and focus tear the page further: same path commands, so the shapes morph smoothly */
.backstage path { transition: d 450ms cubic-bezier(0.3, 0.7, 0.3, 1); }
.backstage:is(:hover, :focus-visible) .tear-hole { d: path("M-20,-20 L284,-20 L284,0 C278,22 268,44 252,58 C216,74 150,70 100,74 C68,78 36,72 0,78 L-20,80 Z"); }
.backstage:is(:hover, :focus-visible) .tear-rim { d: path("M-20,-20 L291,-20 L291,0 C285,24 275,48 257,62 C219,79 151,75 100,79 C67,83 35,77 0,83 L-20,85 Z"); }
.backstage:is(:hover, :focus-visible) .tear-shadow { d: path("M284,0 C278,22 268,44 252,58 C216,74 150,70 100,74 C68,78 36,72 0,78"); }
.backstage:is(:hover, :focus-visible) .tear-flap { d: path("M295,-2 C294,20 292,42 288,62 C266,66 244,70 214,74 Z"); }
.backstage:is(:hover, :focus-visible) .tear-fold { d: path("M446,-142 L110,170 L600,600 L600,-142 Z"); }
.backstage:focus-visible { outline: none; }
.backstage:focus-visible span { outline: 3px solid var(--card-c); outline-offset: 4px; }
@media (prefers-reduced-motion: reduce) {
  .backstage path { transition: none; }
}
/* Opening: the corner rips open after the photos land and the lens settles (about 2s, see lens.js),
   each shape growing from the screen corner; the label appears once the hole is open */
@media (prefers-reduced-motion: no-preference) {
  .backstage :is(.tear-hole, .tear-rim, .tear-shadow, .tear-flap) { animation: 700ms 2.1s cubic-bezier(0.5, 0, 0.2, 1) backwards; }
  .backstage .tear-hole { animation-name: hole-open; }
  .backstage .tear-rim { animation-name: rim-open; }
  .backstage .tear-shadow { animation-name: shadow-open; }
  .backstage .tear-flap { animation-name: flap-open; }
  .backstage span { animation: label-in 250ms 2.65s ease-out backwards; }
  @keyframes hole-open { from { d: path("M-40,-40 L-40,-40 L-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 L-40,-40 Z"); } }
  @keyframes rim-open { from { d: path("M-40,-40 L-40,-40 L-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 L-40,-40 Z"); } }
  @keyframes shadow-open { from { d: path("M-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40"); } }
  @keyframes flap-open { from { d: path("M-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 Z"); } }
  @keyframes label-in { from { opacity: 0; } }
}

/* Notes over the faded wall */
.wall-note { max-width: 46rem; }
.wall-note p, .wall-note li { font-size: 1.6rem; line-height: 1.45; }
.wall-note ul { padding-left: 1.2em; margin: 0; }
.wall-note li + li { margin-top: 0.6rem; }
.wall-note .wall-links { font-size: 1rem; margin-top: 2.5rem; color: var(--ink-muted); }
.wall-note a { color: var(--card-a); }

/* Grading scale, colored like the A, B and C cards */
.scale { display: flex; height: 13rem; max-width: 1040px; }
.scale-band {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 1rem 1.25rem;
  color: #fff;
  font-size: 1.6rem;
  font-weight: 600;
}
.scale-a { flex: 14; background: var(--card-a); }
.scale-b { flex: 14; background: var(--card-b); }
.scale-c { flex: 12; background: var(--card-c); color: var(--ink); }
.scale-letter { font-size: 5rem; font-weight: 900; font-stretch: 125%; line-height: 1; }

/* Quiet controls: the arrow keys do the presenting */
/* Pinned to the bottom of the screen, so the bigger buttons can never be pushed off it */
.story-buttons {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 2;
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 1040px;
  margin: 0 auto;
  padding-bottom: 1rem;
}
.story-buttons button {
  font: inherit;
  font-size: 1.5rem;
  font-weight: 700;
  padding: 0.45rem 1.1rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--card-a);
  cursor: pointer;
}
.story-buttons button:disabled { visibility: hidden; }
.story-buttons button { display: inline-flex; align-items: center; gap: 0.35em; }
.chevron { width: 0.8em; height: 0.8em; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
/* Over the full-color photos the buttons need their own background to stay readable */
.story-wall[data-mode="full"] ~ .story-buttons button { background: #fff; box-shadow: 0 0.3rem 1rem rgb(0 0 0 / 0.3); }
.story-buttons button:focus-visible { outline: 3px solid var(--card-c); outline-offset: 2px; }
/* Cover: one "Start" button centered under the lens, in the Backstage corner's near-black.
   Navy would vanish among the navy A's in the photos */
.story-buttons.on-cover { justify-content: center; padding-bottom: 2rem; }
.story-buttons.on-cover .story-back { display: none; }
.story-buttons.on-cover button.story-next {
  background: linear-gradient(#1c1d23, #0c0c10);  /* same as the Backstage corner */
  color: #fff;
  font-size: 1.75rem;
  font-weight: 800;
  font-stretch: 115%;
  gap: 0.6em;
  padding: 0.4rem 0.45rem 0.4rem 1.6rem;
  box-shadow: 0 0.4rem 1.2rem rgb(0 0 0 / 0.45);
  translate: -3vw 0;  /* same shift as .lens-wrap, so it sits under the lens center, not the screen center */
}
/* The arrow sits in a navy disc, in white */
.story-buttons.on-cover button.story-next .chevron {
  width: 1.5em;
  height: 1.5em;
  padding: 0.35em;
  box-sizing: border-box;
  border-radius: 50%;
  background: var(--card-a);
  stroke: #fff;
}
.story-buttons.on-cover button.story-next:hover { background: linear-gradient(#2e3039, #16161c); }
@media (prefers-reduced-motion: no-preference) {
  /* Comes in after the lens has landed (lens-in ends at 2.7s), so the title is read first */
  .story-buttons.on-cover button.story-next { animation: start-in 400ms 2.7s ease-out both; }
  @keyframes start-in { from { opacity: 0; transform: translateY(0.5rem); } }
}

@media (max-width: 700px) {
  .scale { height: 8rem; }
  .scale-band { font-size: 1.1rem; }
  .scale-letter { font-size: 3rem; }
  #story .step-split.active { grid-template-columns: 1fr; gap: 1rem; }
}

@media (prefers-reduced-motion: reduce) {
  .story-wall img { animation: none; }
  .story-wall { transition: none; animation: none; }
  #story .step { transition: none; }
}
</style>
