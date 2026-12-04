---
title: Poster
theme: [air, wide]
toc: false
sidebar: false
header: false
footer: false
pager: false
---

```js
import {scoreHistogramBrush} from "./components/q1.js";
import {gradeMap} from "./components/q2.js";
import {cuisineBoxPlot} from "./components/q3.js";
import {scoreBars} from "./components/q4.js";
import {violationBars} from "./components/q5.js";
import {pestMap} from "./components/q6.js";
import {recoveryFlow} from "./components/q7.js";
import {daysClosedChart} from "./components/q8.js";
```

```js
// Same files the question pages and the presentation load, no new processing
const eda = FileAttachment("/data/eda.json").json();
const scores = FileAttachment("/data/q1-scores.csv").csv({typed: true});
const q1 = FileAttachment("/data/q1-summary.json").json();
const boroughs = FileAttachment("/data/q2-boro.csv").csv({typed: true});
const nta = FileAttachment("/data/q2-nta.csv").csv({typed: true});
const q2 = FileAttachment("/data/q2-summary.json").json();
const ntaShapes = FileAttachment("/data/nta-2010.json").json();
const cuisines = FileAttachment("/data/q3-cuisines.csv").csv({typed: true});
const q3 = FileAttachment("/data/q3-summary.json").json();
const chainScores = FileAttachment("/data/q4-scores.csv").csv({typed: true});
const scoreSummary = FileAttachment("/data/q4-score-summary.csv").csv({typed: true});
const q5 = FileAttachment("/data/q5-summary.json").json();
const codes = FileAttachment("/data/q5-code-summary.csv").csv({typed: true});
const flags = FileAttachment("/data/q5-critical-summary.csv").csv({typed: true});
const q6 = FileAttachment("/data/q6-summary.json").json();
const pests = FileAttachment("/data/q6-pest-summary.csv").csv({typed: true});
const byNta = FileAttachment("/data/q6-by-nta.csv").csv({typed: true});
const flow = FileAttachment("/data/q7-flow.csv").csv({typed: true});
const q7 = FileAttachment("/data/q7-summary.json").json();
const daysClosed = FileAttachment("/data/q8-days-closed.csv").csv({typed: true});
const q8 = FileAttachment("/data/q8-summary.json").json();
```

```js
// Numbers and phrases quoted on the poster (same definitions as the presentation)
const percent = d3.format(".0%");
const format = d3.format(",");
const monthYear = d3.utcFormat("%B %Y");
const range = (rows, value) => `${Math.round(d3.min(rows, value))}–${Math.round(d3.max(rows, value))}%`;

const shareA = row => row.count_A / row.total_count;
const boroughsByA = d3.sort(boroughs, shareA);
const coloredByA = d3.sort(nta.filter(d => !d.gray_reason), shareA);
const cityShareA = d3.sum(boroughs, d => d.count_A) / d3.sum(boroughs, d => d.total_count);

const straddling = cuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length;
const topCuisines = d3.sort(cuisines, d => -d.count).slice(0, 10);

const chains = scoreSummary.filter(d => d.chain !== "All restaurants");
const cityBranchesMissed = scoreSummary.find(d => d.chain === "All restaurants").pct_branches_missed_once;

const criticalShare = flags.find(d => d.flag === "Critical").pct_citations;
const isCritical = d => d.critical >= d.not_critical;
const topCodes = codes.slice(0, 10);
const topCritical = topCodes.filter(isCritical).length;

const comparedNtas = byNta.filter(d => d.compare);
const pestLow = d3.least(comparedNtas, d => d.any_pest_pct);
const pestHigh = d3.greatest(comparedNtas, d => d.any_pest_pct);
// Most neighborhoods: the middle 80% (the extremes are small neighborhoods, the lowest is the airport)
const pestP10 = d3.quantile(comparedNtas, 0.1, d => d.any_pest_pct);
const pestP90 = d3.quantile(comparedNtas, 0.9, d => d.any_pest_pct);
// The Q6 color scale covers the middle 80% (the key line's range); the neighborhoods past it take the end colors
const pestScale = [Math.round(pestP10), Math.round(pestP90)];
// Q2, measured like Q6: the borough spread, and the middle 80% of neighborhoods
const boroughPoints = Math.round(100 * (shareA(boroughsByA.at(-1)) - shareA(boroughsByA[0])));
const ntaP10 = d3.quantile(coloredByA, 0.1, shareA);
const ntaP90 = d3.quantile(coloredByA, 0.9, shareA);

const reinspectionMonths = Math.round(q7.median_days_to_reinspection / 30.4);
const secondTryShare = q7.n_a_at_reinspection
  / (q7.n_a_at_reinspection + flow.find(d => d.first_band === "0-13" && d.outcome === "A at first inspection").count);
```

```js
// Poster versions of the site's charts: same components, every build shown at once, restyled for print.
// Each is drawn at a natural width (--w on its wrapper) that fitCharts() zooms into its panel, and
// chart text is sized in printed points (see fitCharts and the CSS), so labels sit in ems where they stack.
const scoreTitle = "First-inspection score (points, lower is better)";
const rangeLabel = {A: "A 0–13", B: "B 14–27", C: "C 28+"};
// The poster's colors: navy, green and orange mean the A, B and C ranges; one red means a problem the
// inspector found (Critical violations, pests); everything else is gray or ink
const navyRamp = d3.interpolateRgb("#e3e8f4", "#26398a");
const problemRamp = d3.interpolateRgbBasis(["#fbeaec", "#e8909a", "#d64550", "#8e1f2e"]);
const noData = "#e3e6ec";

function retext(node, from, to) {
  for (const text of node.querySelectorAll("text")) {
    if (text.children.length) continue;
    if (typeof from === "function") from(text);
    else if (text.textContent === from) text.textContent = to;
  }
}

// A second label line placed 1.2em under the first, so the pair keeps its spacing at any text size
function stackUnder(first, second, em = 1.2) {
  second.setAttribute("x", first.getAttribute("x"));
  second.setAttribute("y", first.getAttribute("y"));
  second.setAttribute("dy", `${em}em`);
}

// The score-axis title and the "A cutoff" label look the same in every score chart
function markScoreAxis(node) {
  for (const text of node.querySelectorAll("text")) {
    if (text.textContent === scoreTitle) text.classList.add("poster-axis-title");
    else if (text.textContent === "A cutoff") text.classList.add("poster-cutoff-label");
  }
  return node;
}

// Q1: the gap the headline names, doors against first inspections, as two bars in the A navy
function doorsVsFirst() {
  const row = (label, share) => html`<div class="pair-row"><span class="pair-label">${label}</span><span class="pair-track"><span class="pair-fill" style=${`width: ${share * 100}%`}>${percent(share)}</span></span></div>`;
  return html`<div class="pair" role="img" aria-label=${`${percent(cityShareA)} of restaurants show an A; ${percent(q1.share_a_range)} of first inspections score 0 to 13`}>
    ${row("Restaurants showing an A", cityShareA)}
    ${row("First inspections scoring 0–13", q1.share_a_range)}
  </div>`;
}

function posterScores() {
  const node = scoreHistogramBrush(scores, {width: 820, q1, height: 330});
  retext(node, text => {
    if (/lower is better/.test(text.textContent)) {
      text.textContent = scoreTitle;
      text.setAttribute("dy", "0.9em");
    } else if (text.textContent === "Number of first inspections") {
      text.textContent = "↑ first inspections";
      text.removeAttribute("transform");
      Object.entries({x: 0, y: -14, "text-anchor": "start"}).forEach(([key, value]) => text.setAttribute(key, value));
    }
  });
  // The cutoff notes stack in ems; the C-range note goes under them
  node.querySelectorAll(".q1-cutoff text").forEach((text, i) => text.setAttribute("y", `${1.1 + i * 1.25}em`));
  retext(node, text => {
    if (text.textContent === "C range from 28") {
      text.textContent = "C range from 28";
      text.setAttribute("y", "5.2em");
    }
  });
  return markScoreAxis(node);
}

function posterRecovery() {
  const node = recoveryFlow(flow, {band: "Both bands", basis: "scored", width: 760});
  // Each outcome: its range, then its share of the same base; the A share is the callout
  const outcomes = {"A range (0–13)": ["A", "A at re-inspection"], "B range (14–27)": ["B", "B range at re-inspection"], "C range (28+)": ["C", "C range at re-inspection"]};
  const scored = d3.sum(flow.filter(d => Object.values(outcomes).some(([, outcome]) => outcome === d.outcome)), d => d.count);
  retext(node, text => {
    if (text.textContent.startsWith("Shares of the")) return text.remove();
    if (/^First score/.test(text.textContent)) {
      // Band labels: the range only; the base is in the chart key
      text.nextElementSibling?.remove();
      text.setAttribute("dy", "0.35em");
      return;
    }
    const match = outcomes[text.textContent];
    if (!match) return;
    const [grade, outcome] = match;
    const detail = text.nextElementSibling;
    const share = d3.sum(flow.filter(d => d.outcome === outcome), d => d.count) / scored;
    text.textContent = rangeLabel[grade];
    detail.textContent = percent(share);
    stackUnder(text, detail, grade === "A" ? 1.1 : 1.2);
    detail.setAttribute("class", grade === "A" ? "poster-callout" : "poster-label-strong");
  });
  return node;
}

function posterScoreBars() {
  const node = scoreBars(chainScores, scores, scoreSummary, 820);
  retext(node, "A cutoff, 13 | 14", "A cutoff");
  retext(node, text => {
    if (/lower is better/.test(text.textContent)) text.textContent = scoreTitle;
  });
  for (const row of node.querySelectorAll("svg > g")) {
    const texts = row.querySelectorAll(":scope > text");
    if (texts.length < 4) continue;
    const [name, count, missed, once] = texts;
    const summary = scoreSummary.find(d => d.chain === name.textContent);
    if (!summary) continue;
    const city = summary.chain === "All restaurants";
    count.remove();
    // Right: the share of branches that ever missed, the number the headline uses
    once.textContent = `${Math.round(summary.pct_branches_missed_once)}% of ${city ? "restaurants" : "branches"}`;
    missed.textContent = "ever missed an A";
    once.setAttribute("y", 30);
    once.setAttribute("class", "poster-label-strong");
    stackUnder(once, missed);
    missed.setAttribute("fill", "#586174");
  }
  // 10 and 13 collide at the poster's tick size; 13 (the cutoff) stays
  for (const text of node.querySelectorAll(".tick text")) if (text.textContent === "10") text.remove();
  return markScoreAxis(node);
}

// Q5: the share of all citations that are Critical, as one bar; it is also the legend for the bars below
function shareBar() {
  const other = 100 - criticalShare;
  return html`<div class="share-bar" role="img" aria-label=${`${Math.round(criticalShare)}% of citations are Critical`}>
    <span class="share-critical" style=${`flex: ${criticalShare}`}>Critical ${Math.round(criticalShare)}%</span>
    <span class="share-other" style=${`flex: ${other}`}>Not Critical ${Math.round(other)}%</span>
  </div>`;
}

function posterViolations() {
  const node = violationBars(topCodes);
  for (const d of topCodes) retext(node, `${d.code}  ${d.label}`, d.label);
  // Taller rows, so the bars fill the panel: stretch everything below the axis (y 40)
  const svg = node.querySelector(":scope > svg");
  const stretch = 1.6, axisY = 40;
  const [x0, y0, w, h] = svg.getAttribute("viewBox").split(/[ ,]+/).map(Number);
  for (const el of svg.querySelectorAll(":scope > g > rect, :scope > g > text")) {
    const y = +el.getAttribute("y");
    if (y >= axisY) el.setAttribute("y", axisY + (y - axisY) * stretch);
    if (el.tagName === "rect") el.setAttribute("height", +el.getAttribute("height") * stretch);
  }
  svg.setAttribute("viewBox", [x0, y0, w, axisY + (h - axisY) * stretch].join(" "));
  return node;
}

function posterPestMap() {
  const node = pestMap(ntaShapes, "any_pest", "All", {byNta, pests});
  const svg = node.querySelector("svg");
  // The poster's red, over most neighborhoods (pestScale); the extremes take the end colors
  const rowOf = new Map(byNta.map(d => [d.nta, d]));
  const color = d3.scaleSequential(problemRamp).domain(pestScale).clamp(true);
  d3.select(svg).selectAll("path").filter(f => f?.properties?.nta)
    .attr("fill", f => {
      const row = rowOf.get(f.properties.nta);
      return row && row.compare ? color(row.any_pest_pct) : noData;
    });
  d3.select(svg).selectAll("#q6-gradient stop").attr("stop-color", t => problemRamp(t));
  // Same projection as the component draws with
  const features = topojson.feature(ntaShapes, ntaShapes.objects.ntas).features;
  const projection = d3.geoMercator().fitExtent([[10, 50], [890, 710]], {type: "FeatureCollection", features});
  const path = d3.geoPath(projection);
  const labels = d3.select(svg).append("g").attr("class", "poster-map-labels").attr("pointer-events", "none");
  // Borough names and pest rates (all first inspections in the borough), as on the Q2 map
  const boroOfNta = new Map(ntaShapes.objects.ntas.geometries.map(g => [g.properties.nta, g.properties.boro]));
  const nudge = {Manhattan: [-90, -40, "end"], "Staten Island": [0, 0, "middle"], Queens: [40, 0, "middle"], Bronx: [10, -30, "middle"], Brooklyn: [0, 0, "middle"]};
  for (const boro of ["Manhattan", "Bronx", "Brooklyn", "Queens", "Staten Island"]) {
    const merged = topojson.merge(ntaShapes, ntaShapes.objects.ntas.geometries.filter(g => g.properties.boro === boro));
    const [x, y] = path.centroid(merged);
    const [dx, dy, anchor] = nudge[boro];
    const rows = byNta.filter(d => boroOfNta.get(d.nta) === boro);
    const rate = d3.sum(rows, d => d.any_pest) / d3.sum(rows, d => d.inspections);
    if (boro === "Manhattan") labels.append("line").attr("class", "poster-leader").attr("x1", x + dx + 6).attr("y1", y + dy + 4).attr("x2", x - 4).attr("y2", y);
    const label = labels.append("text").attr("x", x + dx).attr("y", y + dy).attr("text-anchor", anchor);
    label.append("tspan").attr("x", x + dx).attr("class", "poster-borough-name").text(boro);
    label.append("tspan").attr("x", x + dx).attr("dy", "1.1em").attr("class", "poster-borough-share").text(percent(rate));
  }
  // Legend in its own column left of the map, laid out like the Q2 legend: title, color bar, ticks, gray key.
  // The view box grows to the left to make the column, so the map keeps its size.
  const legendWidth = 480, column = 580;  // wide enough that the two end labels don't touch
  svg.setAttribute("viewBox", [-column, 0, 900 + column, 720].join(" "));
  const oldBar = svg.querySelector('rect[fill^="url(#q6-gradient"]');
  oldBar.nextElementSibling.nextElementSibling.remove();  // the component's title
  oldBar.nextElementSibling.remove();                      // its axis
  oldBar.remove();
  const city = pests.find(d => d.pest === "any_pest").pct_inspections;
  const at = value => legendWidth * (value - pestScale[0]) / (pestScale[1] - pestScale[0]);
  const legend = d3.select(svg).append("g").attr("class", "poster-legend").attr("transform", `translate(${-column + 30}, 250)`);
  legend.append("text").attr("class", "poster-legend-title").text("First inspections with pests");
  legend.append("rect").attr("y", "0.5em").attr("width", legendWidth).attr("height", "1em").attr("fill", "url(#q6-gradient)");
  // Ticks: the two ends of the scale on one line, the citywide rate under them
  const ticks = [
    [pestScale[0], `${pestScale[0]}% or less`, "start", "2.85em"],
    [pestScale[1], `${pestScale[1]}% or more`, "end", "2.85em"],
    [city, `city ${city.toFixed(0)}%`, "middle", "4.05em"],
  ];
  for (const [value, label, anchor, y] of ticks) {
    legend.append("line").attr("x1", at(value)).attr("x2", at(value)).attr("y1", "1.5em").attr("y2", "1.85em").attr("stroke", "currentColor");
    legend.append("text").attr("x", at(value)).attr("y", y).attr("text-anchor", anchor).text(label);
  }
  // Not-compared areas: a gray swatch, as on the Q2 map
  const grayKey = legend.append("g").attr("class", "poster-gray-key");
  grayKey.append("rect").attr("y", "4.9em").attr("width", "1em").attr("height", "1em").attr("fill", noData).attr("stroke", "#b9c0cc");
  const grayText = grayKey.append("text").attr("x", "1.4em").attr("y", "5.75em");
  grayText.append("tspan").text(`Gray: under ${q6.min_inspections}`);
  grayText.append("tspan").attr("x", "1.4em").attr("dy", "1.2em").text("first inspections");
  return node;
}

function posterDaysClosed() {
  const node = daysClosedChart(daysClosed, q8, {width: 760});
  const svg = node.matches("svg") ? node : node.querySelector("svg");
  // The title and the median line repeat the headline: drop them and crop the top of the chart
  for (const text of [...svg.querySelectorAll(":scope > text")]) {
    if (/^Days closed, for the|^median \d/.test(text.textContent)) text.remove();
  }
  const [x0, y0, w0, h0] = svg.getAttribute("viewBox").split(/[ ,]+/).map(Number);
  const crop = 38;
  svg.setAttribute("viewBox", [x0, y0 + crop, w0, h0 - crop].join(" "));
  svg.setAttribute("height", h0 - crop);
  retext(svg, text => {
    const t = text.textContent;
    let match;
    if ((match = t.match(/^reopened at the first try: [\d,]+, median (\d+) days$/))) text.textContent = `first try, median ${match[1]} days`;
    else if ((match = t.match(/^after a failed attempt: [\d,]+, median (\d+) days$/))) text.textContent = `after a failed try, median ${match[1]} days`;
    else if ((match = t.match(/^([\d.]+)% reopened within two weeks$/))) text.textContent = `${Math.round(+match[1])}% reopened within two weeks`;
    else if (/^\d+-\d+$/.test(t)) text.textContent = t.replace("-", "–");
    else if (/^median: \d+ days$/.test(t)) {
      text.setAttribute("class", "poster-label-strong");
      text.setAttribute("dy", "0.5em");  // clear of the ▲ marker at the poster's text size
    }
    else if (/^days closed \(the bins/.test(t)) text.textContent = "days closed →";
    else if (t === "↑ closures") text.setAttribute("dy", "0.7em");
  });
  // The two legend keys: the second one starts further right
  const keys = [...svg.querySelectorAll(":scope > g")].filter(g => /translate\([\d.]+,\s*60\)/.test(g.getAttribute("transform") ?? ""));
  if (keys[1]) keys[1].setAttribute("transform", keys[1].getAttribute("transform").replace(/translate\(([\d.]+)/, (_, x) => `translate(${+x + 40}`));
  return node;
}

function posterGradeMap() {
  const width = 520;
  const node = gradeMap(ntaShapes, nta, boroughs, {width, grade: "A", minRestaurants: q2.min_restaurants});
  const svg = node.querySelector(":scope > svg");
  // Same domain as the component, in the A navy instead of a generic blue
  const domain = d3.extent(nta.filter(d => !d.gray_reason), shareA);
  const color = d3.scaleSequential(navyRamp).domain(domain);
  d3.select(svg).selectAll(".q2-nta")
    .attr("fill", function (d) { return this.getAttribute("fill").startsWith("url") ? noData : color(shareA(d.row)); });
  // Legend: the same ramp, a taller bar, the same title style as Q6
  const legendSvg = node.querySelector(".q2-controls svg");
  d3.select(legendSvg).selectAll("rect").filter(t => typeof t === "number").attr("fill", t => navyRamp(t)).attr("height", 20);
  legendSvg.querySelector(":scope > g:not(:first-of-type)")?.setAttribute("transform", "translate(0, 36)");
  legendSvg.setAttribute("height", 60);
  retext(legendSvg, "Share of restaurants with A", "Restaurants with an A");
  const grayText = node.querySelector(".q2-gray-key > span:last-child");
  if (grayText) grayText.textContent = `Gray: park, cemetery, airport, or under ${q2.min_restaurants} restaurants`;
  const legendTitle = legendSvg.querySelector(":scope > text");
  legendTitle?.setAttribute("class", "poster-legend-title");
  legendTitle?.setAttribute("dy", "-0.35em");
  // Borough names and A shares on top
  const height = Math.min(640, Math.round(width * 0.95));
  const features = topojson.feature(ntaShapes, ntaShapes.objects.ntas).features;
  const projection = d3.geoMercator().fitExtent([[10, 10], [width - 10, height - 10]], {type: "FeatureCollection", features});
  const path = d3.geoPath(projection);
  const nudge = {Manhattan: [-40, -14, "end"], "Staten Island": [0, 6, "middle"], Queens: [22, 0, "middle"], Bronx: [0, -6, "middle"], Brooklyn: [0, 4, "middle"]};
  const labels = d3.select(svg).append("g").attr("class", "poster-map-labels").attr("pointer-events", "none");
  for (const borough of d3.select(svg).selectAll(".q2-borough").data()) {
    const [x, y] = path.centroid(borough);
    const [dx, dy, anchor] = nudge[borough.row.boro] ?? [0, 0, "middle"];
    if (borough.row.boro === "Manhattan") labels.append("line").attr("class", "poster-leader").attr("x1", x + dx + 4).attr("y1", y + dy + 4).attr("x2", x - 2).attr("y2", y);
    const label = labels.append("text").attr("x", x + dx).attr("y", y + dy).attr("text-anchor", anchor);
    label.append("tspan").attr("x", x + dx).attr("class", "poster-borough-name").text(borough.row.boro);
    label.append("tspan").attr("x", x + dx).attr("dy", "1.1em").attr("class", "poster-borough-share").text(percent(shareA(borough.row)));
  }
  return node;
}

function posterCuisines() {
  const width = 760;
  const node = cuisineBoxPlot(topCuisines, {width, sortBy: "First inspections"});
  const svg = node.querySelector(":scope > svg");
  svg.setAttribute("width", width - 204);
  // One score axis (the bottom one), the cutoff named like the other charts
  for (const g of svg.querySelectorAll("g")) {
    const tick = g.querySelector(":scope > .tick text");
    if (tick && +tick.getAttribute("y") < 0) g.remove();
  }
  retext(svg, text => {
    if (/^A cutoff/.test(text.textContent)) {
      text.textContent = "A cutoff";
      text.setAttribute("y", -10);
    } else if (/lower is better/.test(text.textContent)) text.textContent = scoreTitle;
  });
  return markScoreAxis(node);
}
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

<p class="poster-toolbar">Poster preview at <span class="poster-zoom">…</span> of its printed size (36 × 24 in). To print: Ctrl+P, destination <b>Save as PDF</b>, margins <b>None</b>, <b>Background graphics</b> on. The page size is set to 36 × 24 in.</p>

<div class="poster-frame">
<article class="poster">
<header class="poster-head">
  <div class="poster-title">
    <p class="poster-course">NYU CS-GY 6313 Information Visualization, Fall 2026</p>
    <h1>Behind the A</h1>
    <p class="poster-sub">An A on the door is about the last graded inspection, not the first</p>
  </div>
  <div class="poster-cards" role="img" aria-label="The four cards a restaurant can post: A, B, C and Grade Pending">
    <img src="./images/template-grades/Grade_A.png" alt="">
    <img src="./images/template-grades/Grade_B.png" alt="">
    <img src="./images/template-grades/Grade_C.png" alt="">
    <img src="./images/template-grades/Grade_Pending.png" alt="">
  </div>
  <div class="poster-team">
    <p class="poster-team-name">Team Night's Watch</p>
    <ul class="poster-team-list">
      <li>Simone Wang</li>
      <li>Yabo Wang</li>
      <li>Yiyang Zhang</li>
    </ul>
  </div>
</header>
<div class="poster-body">
<aside class="poster-side">
  <section>
    <h2>Why this project</h2>
    <p>Every New York restaurant posts an A, B or C by its door, and for most diners that letter is the whole story. ${percent(cityShareA)} of restaurants show an A. Behind each card the city publishes a full record: every visit, score and violation. We read that record to ask what an A actually tells you.</p>
  </section>
  <section>
    <h2>How grading works</h2>
    <div class="scale" role="img" aria-label="Score scale: 0 to 13 is the A range, 14 to 27 the B range, 28 and up the C range">
      <div class="scale-band scale-a"><span class="scale-letter">A</span><span>0–13 points</span></div>
      <div class="scale-band scale-b"><span class="scale-letter">B</span><span>14–27</span></div>
      <div class="scale-band scale-c"><span class="scale-letter">C</span><span>28+</span></div>
    </div>
    <p class="scale-note">These colors mean these ranges wherever they appear.</p>
    <ol class="steps">
      <li><b>First inspection</b>, unannounced. Each violation adds points, so lower is better.</li>
      <li><b>0–13:</b> an A on the spot. <b>14 or more:</b> no letter yet.</li>
      <li><b>Re-inspection:</b> the second visit sets the grade. The door never shows how the first visit went.</li>
    </ol>
  </section>
  <section>
    <h2>Key terms</h2>
    <dl class="terms">
      <dt>Violation</dt><dd>A problem the inspector writes up. Its points depend on its type and on how bad it is (condition level I to V). Each time one is written up is a citation.</dd>
      <dt><span class="swatch swatch-critical"></span>Critical</dt><dd>A violation the city considers most likely to make someone sick; 5 points or more. Red on this poster means a problem like this.</dd>
      <dt>Closure</dt><dd>For a public health hazard, the inspector can close the restaurant on the spot until it passes again.</dd>
      <dt>Grade Pending</dt><dd>Posted instead of a B or C while the restaurant contests it.</dd>
    </dl>
  </section>
  <section class="read-guide">
    <h2>How to read this poster</h2>
    <p>Read each row left to right: <b>1</b> how the A is earned, <b>2</b> what the inspector found, <b>3</b> what you see from the street. Each panel: a question, its answer as the headline, the chart, why it matters.</p>
  </section>
  <section>
    <h2>The data</h2>
    <div class="side-stats">
      <div><span class="stat-number">${format(eda.tables.restaurants.rows)}</span>restaurants</div>
      <div><span class="stat-number">${format(eda.tables.inspections.rows)}</span>inspections</div>
      <div><span class="stat-number">${format(eda.tables.violations.rows)}</span>violations</div>
    </div>
    <p>DOHMH Restaurant Inspection Results, NYC Open Data. Most figures count the ${format(q1.inspections)} first inspections from ${monthYear(new Date(q1.start))} to ${monthYear(new Date(q1.end))}.</p>
    <p class="side-caveat"><b>Limits:</b> only restaurants open today are in the file, so those that closed for good are missing. The figures are associations, not causes. Grade cards: NYC Health.</p>
  </section>
</aside>
<div class="layer-label layer-1"><b class="layer-num">1</b><span>How the A is earned</span></div>
<section class="panel panel-row1">
  <p class="panel-kicker"><span class="q-tag">Q1</span>How does a restaurant earn its A, and how are first-inspection scores distributed?</p>
  <h2>${percent(cityShareA)} of restaurants show an A, but only ${percent(q1.share_a_range)} of first inspections earn one</h2>
  ${doorsVsFirst()}
  <div class="panel-chart poster-q1"><div class="panel-chart-inner" style="--w: 820px">${posterScores()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> scores pile up right under the cutoff, and the door shows only the final grade, so an A earned on the spot and one earned on a second try look the same.</p>
</section>
<section class="panel panel-row1">
  <p class="panel-kicker"><span class="q-tag">Q7</span><span>Do restaurants that miss an A on the first inspection recover at the <span class="nowrap">re-inspection?</span></span></p>
  <h2>${percent(q7.share_recovered_of_reinspected)} of those re-inspected get the A back on the second try</h2>
  <p class="chart-key">${format(q7.n_scored_reinspections)} first inspections that missed the A: first score (left), <span class="nowrap">re-inspection</span> score (right).</p>
  <div class="panel-chart poster-flow"><div class="panel-chart-inner" style="--w: 760px">${posterRecovery()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> about one in ${Math.round(1 / secondTryShare)} A's took a second try, a median of ${reinspectionMonths} months after the first. The city's guide says "typically within a month"; only ${percent(q7.share_reinspected_under_30_days)} came that soon.</p>
</section>
<section class="panel panel-row1">
  <p class="panel-kicker"><span class="q-tag">Q4</span>Do branches of the same chain get similar grades?</p>
  <h2>Even at the big chains, ${range(chains, d => d.pct_branches_missed_once)} of branches have missed an A</h2>
  <p class="chart-key">Right: the share of branches that missed an A at least once since January 2023.</p>
  <div class="panel-chart poster-bars"><div class="panel-chart-inner" style="--w: 820px">${posterScoreBars()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> chains miss less often than restaurants overall (${Math.round(cityBranchesMissed)}%), but a brand doesn't promise an A at your branch, and the door won't say if yours missed.</p>
</section>
<div class="layer-label layer-2"><b class="layer-num">2</b><span>What the inspector found</span></div>
<section class="panel">
  <p class="panel-kicker"><span class="q-tag">Q5</span>Which violations are cited most often, and what share of them are critical?</p>
  <h2>${criticalShare > 50 ? "More than half of all citations are Critical" : `${Math.round(criticalShare)}% of citations are Critical`}</h2>
  ${shareBar()}
  <p class="chart-key">Share of all ${format(q5.citations)} citations at first inspections. Below: the ${topCodes.length} most cited violations.</p>
  <div class="panel-chart poster-viol"><div class="panel-chart-inner" style="--w: 640px">${posterViolations()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> ${topCritical} of the ${topCodes.length} most common violations are Critical, the kind most likely to make someone sick, and the card on the door lists none of them.</p>
</section>
<section class="panel">
  <p class="panel-kicker"><span class="q-tag">Q6</span>Where do mice, roaches and flies show up most?</p>
  <h2>About ${Math.round(q6.any_pest_pct / 10)} in 10 first inspections find mice, roaches or flies, in every borough</h2>
  <p class="chart-key">Most neighborhoods: ${Math.round(pestP10)}% to ${Math.round(pestP90)}% (the middle 80%).</p>
  <div class="panel-chart poster-pest"><div class="panel-chart-inner" style="--w: 560px">${posterPestMap()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> pests aren't a problem of a few bad areas: they turn up across the city, and an A doesn't say which kitchens had them.</p>
</section>
<section class="panel">
  <p class="panel-kicker"><span class="q-tag">Q8</span>Which restaurants get closed, and how long does it take them to reopen?</p>
  <h2>Closed restaurants that reopened were back in a median of ${q8.median_days_closed} days</h2>
  <p class="chart-key">The ${format(q8.n_reopened)} closures with a recorded reopening, at restaurants still open today.</p>
  <div class="panel-chart poster-closed"><div class="panel-chart-inner" style="--w: 760px">${posterDaysClosed()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> a week later the card goes back up, and nothing on the door says the kitchen was closed.</p>
</section>
<div class="layer-label layer-3"><b class="layer-num">3</b><span>Seen from the street</span></div>
<section class="panel">
  <p class="panel-kicker"><span class="q-tag">Q2</span>How much does the share of A grades vary by borough and neighborhood?</p>
  <h2>The boroughs are within ${boroughPoints} points of each other; most neighborhoods within ${Math.round(100 * (ntaP90 - ntaP10))}</h2>
  <p class="chart-key">Most neighborhoods: ${percent(ntaP10)} to ${percent(ntaP90)} (the middle 80%), around a citywide ${percent(cityShareA)}.</p>
  <div class="panel-chart poster-map"><div class="panel-chart-inner" style="--w: 860px">${posterGradeMap()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> A shares differ by only a few points from place to place, so an address says little about a restaurant's own kitchen. The extremes (${percent(shareA(coloredByA[0]))}, ${percent(shareA(coloredByA.at(-1)))}) are small neighborhoods.</p>
</section>
<section class="panel">
  <p class="panel-kicker"><span class="q-tag">Q3</span>How much do scores differ by cuisine?</p>
  <h2>Almost every cuisine sits on both sides of the A cutoff</h2>
  <p class="chart-key">Box: the middle half of a cuisine's first-inspection scores; line: the median; whiskers: up to 1.5 × the box length. The ${topCuisines.length} most inspected cuisines.</p>
  <div class="panel-chart poster-cuisine"><div class="panel-chart-inner" style="--w: 556px">${posterCuisines()}</div></div>
  <p class="panel-why"><b>Why it matters:</b> what a restaurant serves says little too. In ${straddling} of ${q3.cuisines} cuisines, the middle half of scores crosses from A into B.</p>
</section>
<section class="panel panel-end">
  <div class="end-text">
    <h2>What an A tells you: the last graded visit, not the whole record</h2>
    <ul>
      <li>About one in ${Math.round(1 / secondTryShare)} A's took a second inspection, months after the first.</li>
      <li>The card doesn't show what the inspector found, or whether the kitchen was closed in between.</li>
      <li>Chain, neighborhood and cuisine move the A rate a little, but say little about one kitchen.</li>
    </ul>
    <p class="end-action">Before you walk in, look the restaurant up on <b>ABCEats</b>, the city's inspection lookup: it lists every inspection, not just the last one.<span class="end-url">a816-health.nyc.gov/ABCEatsRestaurants</span></p>
  </div>
  <div class="end-qr">
    <figure class="qr qr-main">
      <img src="./images/qr-violations.svg" alt="QR code linking to the violation points page">
      <figcaption><b>How many points is each violation worth?</b><span>simonewang02.github.io/<wbr>nyc-restaurant-grades/<wbr>violations</span></figcaption>
    </figure>
    <figure class="qr qr-site">
      <img src="./images/qr-site.svg" alt="QR code linking to the project site">
      <figcaption><b>The full analysis</b><span>simonewang02.github.io/<wbr>nyc-restaurant-grades</span></figcaption>
    </figure>
  </div>
</section>
</div>
</article>
</div>

```js
// Each chart is drawn at its natural width; fitCharts() zooms it to fill its panel's chart box.
// The preview then scales the whole poster to the window (printing uses the real size).
const poster = document.querySelector(".poster");
const frame = document.querySelector(".poster-frame");
const zoom = document.querySelector(".poster-zoom");

function fitCharts() {
  for (const box of poster.querySelectorAll(".panel-chart")) {
    const inner = box.querySelector(".panel-chart-inner");
    inner.style.zoom = "";
    const width = inner.offsetWidth, height = inner.offsetHeight;
    if (!width || !height) continue;
    const scale = Math.min(box.clientWidth / width, box.clientHeight / height);
    // Chart text is set in printed points: --z undoes the zoom for HTML text, and each chart SVG's --u
    // also undoes its viewBox scaling, so "14pt" in the CSS prints at 14pt whatever the chart's size
    inner.style.setProperty("--z", 1 / scale);
    for (const svg of inner.querySelectorAll("svg")) {
      if (svg.closest(".q2-controls, .q4-legend, .q5-legend") || svg.ownerSVGElement) continue;
      const viewBox = svg.viewBox?.baseVal;
      const k = viewBox?.width && svg.clientWidth ? viewBox.width / svg.clientWidth : 1;
      svg.style.setProperty("--u", k / scale);
      svg.dataset.sized = "";
    }
    // zoom, not transform: a transformed chart keeps its natural size in layout, and when printing,
    // a chart whose natural box crosses the page edge gets moved to a second page
    inner.style.zoom = scale;
    // left and top are in the zoomed element's own pixels
    inner.style.left = `${(box.clientWidth - width * scale) / 2 / scale}px`;
    inner.style.top = "0px";
    inner.dataset.scale = scale.toFixed(2);
  }
}

function fitPreview() {
  const scale = Math.min(1, frame.clientWidth / poster.offsetWidth);
  poster.style.setProperty("--preview", scale);
  frame.style.height = `${poster.offsetHeight * scale}px`;
  zoom.textContent = `${Math.round(scale * 100)}%`;
}

// Text sizes depend on the zoom and the zoom on the text sizes (HTML legends): settle in a few passes
const fitAll = () => { for (let i = 0; i < 3; i++) fitCharts(); fitPreview(); };
const observer = new ResizeObserver(fitAll);
for (const inner of poster.querySelectorAll(".panel-chart-inner")) observer.observe(inner);
observer.observe(frame);
document.fonts.ready.then(fitAll);
fitAll();
invalidation.then(() => observer.disconnect());
```

<style>
/* Grade-card colors, as in the presentation. Navy, green and orange are the A, B and C ranges;
   red is a problem the inspector found; anything else is ink or gray. */
:root {
  --card-a: #26398a;
  --card-b: #2f7d4a;
  --card-c: #e0851f;
  --card-paper: #eef2f8;
  --ink: #1d2230;
  --ink-muted: #586174;
  --critical: #d64550;
  --neutral: #b9c0cc;
  --no-data: #e3e6ec;
}

@page { size: 36in 24in; margin: 0; }

#observablehq-main { max-width: none; margin: 0; }
#observablehq-center { margin: 1rem; }
#observablehq-footer { display: none; }

.poster-toolbar { font: 14px/1.4 system-ui, sans-serif; color: var(--ink-muted); max-width: none; margin: 0 0 0.75rem; }
.poster-frame { width: 100%; overflow: hidden; }

/* ---- The poster, at its printed size. CSS inches and points are real inches and points in print. ---- */
.poster {
  --preview: 1;
  width: 36in;
  height: 24in;
  box-sizing: border-box;
  padding: 0.5in;
  display: flex;
  flex-direction: column;
  gap: 0.3in;
  background: var(--card-paper);
  color: var(--ink);
  font-family: "Archivo", system-ui, sans-serif;
  font-size: 18pt;
  line-height: 1.3;
  transform: scale(var(--preview));
  transform-origin: top left;
  box-shadow: 0 4px 24px rgb(0 0 0 / 0.2);
  print-color-adjust: exact;
  -webkit-print-color-adjust: exact;
}
.poster :is(p, li, dd, h1, h2, ul, ol, figcaption) { max-width: none; }
.poster p { margin: 0; }

/* Header: title and the main point, a strip of A cards from real windows, the team */
.poster-head { display: flex; align-items: center; gap: 0.5in; height: 2.2in; flex: none; }
.poster-title { flex: 1; }
.poster-course { font-size: 20pt; font-weight: 700; color: var(--ink-muted); letter-spacing: 0.02em; }
.poster h1 {
  font-size: 104pt;
  font-weight: 900;
  font-stretch: 125%;
  line-height: 0.9;
  letter-spacing: -0.02em;
  color: var(--card-a);
  margin: 0.04in 0 0.1in;
}
.poster-sub { font-size: 34pt; font-weight: 700; color: var(--ink); }
/* The city's four cards, uncropped and straight, as they hang on a door */
.poster-cards { display: flex; gap: 0.18in; height: 100%; }
.poster-cards img { height: 100%; aspect-ratio: 3005 / 3772; object-fit: contain; background: #fff; border: 1px solid #c9cfdb; box-shadow: 0 0.03in 0.08in rgb(0 0 0 / 0.18); }
.poster-team { text-align: right; font-size: 22pt; }
.poster-team-name { font-size: 28pt; font-weight: 800; color: var(--card-a); margin: 0 0 0.08in; }
/* One name per line, right-aligned under the team name */
.poster-team-list { list-style: none; margin: 0; padding: 0; line-height: 1.3; }

/* Body: the explainer column, then three rows (one per layer) of three panels */
.poster-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 6.2in 0.45in repeat(3, minmax(0, 1fr));
  grid-template-rows: repeat(3, minmax(0, 1fr));
  gap: 0.25in;
}
.poster-side { grid-row: 1 / -1; display: flex; flex-direction: column; gap: 0.4in; font-size: 20pt; }
.poster-side > section:last-child { margin-top: auto; }
.poster-side h2 { font-size: 25pt; font-weight: 800; font-stretch: 112%; color: var(--card-a); margin: 0 0 0.1in; }
.poster-side p + p { margin-top: 0.12in; }

.scale { display: flex; height: 1.2in; }
.scale-band { display: flex; flex-direction: column; justify-content: space-between; padding: 0.08in 0.12in; color: #fff; font-size: 18pt; font-weight: 600; }
.scale-a { flex: 14; background: var(--card-a); }
.scale-b { flex: 14; background: var(--card-b); }
.scale-c { flex: 12; background: var(--card-c); color: var(--ink); }
.scale-letter { font-size: 48pt; font-weight: 900; font-stretch: 125%; line-height: 1; }
.scale-note { font-size: 16pt; color: var(--ink-muted); margin: 0.06in 0 0.12in !important; }
.steps { margin: 0; padding-left: 1.2em; }
.steps li + li { margin-top: 0.06in; }

.terms { margin: 0; }
.terms dt { font-weight: 800; color: var(--card-a); display: flex; align-items: center; gap: 0.08in; }
.terms dd { margin: 0 0 0.08in; }
.swatch { display: inline-block; width: 0.22in; height: 0.22in; border-radius: 0.03in; }
.swatch-critical { background: var(--critical); }

.side-stats { display: flex; justify-content: space-between; margin-bottom: 0.12in; color: var(--ink-muted); font-size: 16pt; }
.stat-number { display: block; font-size: 32pt; font-weight: 800; font-stretch: 112%; color: var(--card-a); line-height: 1.1; }
.side-caveat { font-size: 18pt; color: var(--ink-muted); }

/* Layer labels: a navy strip down the left of each row */
.layer-label { grid-column: 2; display: flex; flex-direction: column-reverse; gap: 0.15in; align-items: center; justify-content: center; background: var(--card-a); border-radius: 0.08in; padding: 0.3in 0; }
/* The row number, upright, where the sideways label starts reading (at the bottom) */
.layer-num { display: grid; place-items: center; width: 0.34in; height: 0.34in; border-radius: 50%; background: #fff; color: var(--card-a); font-size: 18pt; font-weight: 800; line-height: 1; }
.layer-label span { writing-mode: vertical-rl; rotate: 180deg; color: #fff; font-size: 18pt; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; white-space: nowrap; }

/* Panels: the question, the answer as the headline, the chart, why it matters */
.panel {
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 0.1in;
  padding: 0.18in 0.26in;
  min-width: 0;
  min-height: 0;
}
.panel-kicker { font-size: 16pt; font-weight: 600; color: var(--ink-muted); display: flex; gap: 0.1in; align-items: baseline; line-height: 1.25; }
/* Row 1: every question gets two lines, so the three headlines line up */
.panel-row1 .panel-kicker { min-height: 2.5em; }
.nowrap { white-space: nowrap; }
.poster :is(p, li, h2) { text-wrap: pretty; }
.q-tag { flex: none; background: var(--card-a); color: #fff; font-weight: 900; border-radius: 0.05in; padding: 0.01in 0.07in; }
.panel h2 { font-size: 28pt; font-weight: 800; font-stretch: 106%; line-height: 1.08; color: var(--card-a); margin: 0.06in 0 0.08in; text-wrap: balance; }
.panel-chart { flex: 1; min-height: 0; position: relative; margin: 0.04in 0; }
.panel-chart-inner { position: absolute; top: 0; left: 0; width: var(--w, 600px); }
.panel-why { font-size: 18pt; line-height: 1.3; color: var(--ink); }
.panel-why b { color: var(--card-a); }
.chart-key { font-size: 16pt; color: var(--ink-muted); line-height: 1.25; }

/* Q1: restaurants showing an A against first inspections scoring 0-13 */
.pair { display: grid; gap: 0.05in; margin-bottom: 0.04in; }
.pair-row { display: grid; grid-template-columns: 3.6in 1fr; align-items: center; font-size: 15pt; }
.pair-track { background: var(--card-paper); height: 0.3in; }
.pair-fill { display: flex; align-items: center; justify-content: flex-end; height: 100%; padding-right: 0.08in; box-sizing: border-box; background: var(--card-a); color: #fff; font-weight: 800; font-size: 16pt; }
/* Q5: share of all citations, also the legend for the bars */
.share-bar { display: flex; height: 0.4in; margin-bottom: 0.04in; font-size: 16pt; font-weight: 700; }
.share-bar span { display: flex; align-items: center; padding: 0 0.1in; white-space: nowrap; }
.share-critical { background: var(--critical); color: #fff; }
.share-other { background: var(--neutral); color: var(--ink); }

/* The conclusion, an action, and the QR codes close the last row */
.panel-end { background: var(--card-a); color: #fff; flex-direction: row; gap: 0.25in; }
.end-text { flex: 1; display: flex; flex-direction: column; gap: 0.1in; }
.panel-end h2 { color: #fff; font-size: 28pt; margin: 0; }
.panel-end ul { margin: 0; padding-left: 1.1em; font-size: 20pt; }
.panel-end li + li { margin-top: 0.08in; }
.end-url { display: block; font-size: 14pt; opacity: 0.85; margin-top: 0.03in; }
.end-action { font-size: 18pt; margin-top: 0.2in !important; padding-top: 0.12in; border-top: 2px solid rgb(255 255 255 / 0.4); }
.end-qr { flex: none; width: 2.5in; display: flex; flex-direction: column; justify-content: space-between; gap: 0.3in; }
.qr { margin: 0; display: flex; flex-direction: column; gap: 0.06in; }
.qr img { display: block; background: #fff; }
.qr-main img { width: 2.1in; height: 2.1in; }
.qr-site img { width: 1.6in; height: 1.6in; }
.qr figcaption { font: inherit; font-size: 16pt; line-height: 1.2; color: #fff; }
.qr figcaption span { display: block; margin-top: 0.03in; font-size: 14pt; opacity: 0.9; }

/* ---- The charts, restyled for print ---- */
/* One typeface everywhere, axis ticks included */
.panel-chart :is(svg, g, text, tspan, div, span, p, button) { font-family: "Archivo", system-ui, sans-serif !important; }
.panel-chart svg { overflow: visible; }
.panel-chart :is(.q1-buttons, .q1-title, .q1-legend, .q4-legend, .q2-back, .q3-controls) { display: none !important; }
/* Grade colors: the card navy, green and orange */
.panel-chart [fill="#2b59c3" i] { fill: var(--card-a); }
.panel-chart [fill="#3a9d5d" i] { fill: var(--card-b); }
.panel-chart [fill="#f29d38" i] { fill: var(--card-c); }
.panel-chart :is(.q1-a, .q4-legend rect[fill="#2b59c3" i]) { fill: var(--card-a); background: var(--card-a); }
.panel-chart .q1-b { fill: var(--card-b); background: var(--card-b); }
.panel-chart .q1-c { fill: var(--card-c); background: var(--card-c); }
.panel-chart { --color-accent: var(--ink); --theme-foreground-focus: var(--ink); }

/* Chart text in printed points (fitCharts sets --u per chart): ticks 14pt, labels 15pt, callouts 22pt, legend titles 16pt */
.poster .panel-chart svg[data-sized] text { font-size: calc(15pt * var(--u)) !important; }
.poster .panel-chart svg[data-sized] .tick text { font-size: calc(14pt * var(--u)) !important; }
.poster .panel-chart svg[data-sized] :is(.poster-axis-title, .poster-cutoff-label) { font-weight: 700; fill: var(--ink) !important; }
.poster .panel-chart svg[data-sized] .poster-gray-key { font-size: calc(15pt * var(--u)); }
.poster .panel-chart svg[data-sized] .poster-label-strong { font-size: calc(15pt * var(--u)) !important; font-weight: 800; fill: var(--ink); }
.poster .panel-chart svg[data-sized] .poster-callout { font-size: calc(22pt * var(--u)) !important; font-weight: 800; fill: var(--card-a); fill-opacity: 1; }
.poster .panel-chart svg[data-sized] .poster-borough-name { font-size: calc(14pt * var(--u)); font-weight: 500; }
.poster .panel-chart svg[data-sized] .poster-borough-share { font-size: calc(20pt * var(--u)); font-weight: 700; }
.poster-leader { stroke: var(--ink); stroke-width: calc(1.5pt * var(--u)); }

.poster-map-labels text, .poster-halo { paint-order: stroke; stroke: #fff; stroke-width: calc(2.5pt * var(--u)); stroke-linejoin: round; fill: var(--ink); }
/* One cutoff style: a dashed ink line */
.poster :is(.q1-cutoff line, .poster-bars svg > line, .q3-cutoff) { stroke: var(--ink) !important; stroke-width: 2px !important; stroke-dasharray: 6 4; }
.poster :is(.q1-cutoff text, .q3-cutoff-label) { fill: var(--ink) !important; }

/* Q1 */
.poster-q1 .q1-chart > svg:nth-of-type(2) { display: none; }
.poster-q1 .q1-legend { font-size: calc(14pt * var(--z)); }
/* Q4: the all-restaurants row is the gray reference */
.poster-bars .q4-legend { font-size: calc(14pt * var(--z)); }
.poster-bars rect[opacity="0.55"] { fill: var(--neutral) !important; opacity: 1; }
/* The cutoff label sits above the SVG: let it show, with room below the headline */
.poster-bars .q4-scroll { overflow: visible; padding-top: calc(18pt * var(--z)); }
/* Q7: first-score bands in the B and C colors, as in Q1 and Q4 */
.poster-flow [fill="#9aa0ab" i] { fill: var(--card-b); }
.panel-chart.poster-flow { margin-top: 0.12in; }
.poster-flow [fill="#5c6270" i] { fill: var(--card-c); }
/* Q5: Critical red, Not Critical gray, no hatching; the share bar above is the legend */
.poster-viol [fill="url(#q5-hatch)"] { fill: var(--critical); }
.poster-viol [fill="#cdbfa8" i] { fill: var(--neutral); }
.poster-viol .q5-legend { display: none; }
/* Q6: legend text undoes the legend's own scale */
.poster .poster-pest svg[data-sized] .poster-legend { font-size: calc(14pt * var(--u)); color: var(--ink); }
.poster .poster-pest svg[data-sized] .poster-legend text { font-size: calc(14pt * var(--u)) !important; fill: var(--ink); }
.poster .poster-pest svg[data-sized] .poster-legend .poster-legend-title { font-size: calc(16pt * var(--u)) !important; font-weight: 700; }
/* Q8: neutral grays (a closure is not a grade) */
.poster-closed [fill="#3f9db2" i] { fill: #6b7385; }
.poster-closed [stroke="#c2640f" i] { stroke: #6b7385; }
.poster-closed [fill="#fbe8d4" i] { fill: #e3e6ec; }
.poster .poster-closed svg[data-sized] .poster-callout { fill: var(--ink) !important; }
/* Q2: neighborhoods shown, legend beside the map, no-data areas flat gray like Q6 */
.poster-map .q2-map { display: flex; align-items: center; gap: 24px; }
.poster-map .q2-controls { flex-direction: column; align-items: flex-start; width: 272px; flex: none; margin: 0; }
.poster-map .q2-controls svg { overflow: visible; margin-top: calc(14pt * var(--z)); }
.poster .poster-map .q2-controls svg text { font-size: calc(14pt * var(--z)) !important; fill: var(--ink); }
.poster .poster-map .q2-controls svg .poster-legend-title { font-size: calc(16pt * var(--z)) !important; font-weight: 700; }
.poster-map .q2-gray-key { align-self: stretch; font-size: calc(15pt * var(--z)); line-height: 1.25; margin-top: calc(10pt * var(--z)); }
.poster-map .q2-swatch { background: var(--no-data) !important; width: calc(0.25in * var(--z)); height: calc(0.25in * var(--z)); flex: none; }
.poster-map .q2-borough { opacity: 0; pointer-events: none; }
.poster-map .q2-nta.q2-hidden { opacity: 1; }
.poster-map [fill="url(#q2-gray-hatch)"] { fill: var(--no-data); }
/* Q3: one neutral box color and the shared cutoff */
.poster-cuisine .q3-box { fill: var(--neutral); stroke: var(--ink); }
.poster-cuisine .q3-median { stroke: var(--ink); }
.poster-cuisine :is(.q3-number, .q3-column-header) { display: none; }

/* Print: the poster alone, at its real size */
@media print {
  html, body { background: #fff; }
  #observablehq-center { margin: 0 !important; padding: 0 !important; }
  .poster-toolbar, #observablehq-sidebar-toggle, #observablehq-header { display: none !important; }
  .poster-frame { height: auto !important; overflow: visible; }
  .poster { transform: none; box-shadow: none; }
}
</style>
