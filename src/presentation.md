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
import {codeScatter} from "./components/q5.js";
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
// Numbers and phrases quoted in the steps
const percent = d3.format(".0%");
const format = d3.format(",");
const monthYear = d3.utcFormat("%B %Y");
const andList = items => new Intl.ListFormat("en-GB").format(items);
const range = (rows, value) => `${Math.round(d3.min(rows, value))}–${Math.round(d3.max(rows, value))}%`;
const capitalize = text => text[0].toUpperCase() + text.slice(1);
const numberWord = n => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] ?? String(n);
// "one in three" for a share, with "nearly" or "more than" when it isn't exact
const oneIn = share => {
  const n = Math.round(1 / share);
  return `${Math.abs(share - 1 / n) < 0.005 ? "" : share < 1 / n ? "nearly " : "more than "}one in ${numberWord(n)}`;
};

const shareA = row => row.count_A / row.total_count;
const boroughsByA = d3.sort(boroughs, shareA);
// Boroughs tied (after rounding) for the lowest and highest share
const tiedWith = row => boroughs.filter(d => percent(shareA(d)) === percent(shareA(row))).map(d => d.boro);
const coloredByA = d3.sort(nta.filter(d => !d.gray_reason), shareA);

const straddling = cuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length;
// The box plot shows the most inspected cuisines
const topCuisines = d3.sort(cuisines, d => -d.count).slice(0, 14);

const chains = scoreSummary.filter(d => d.chain !== "All restaurants");
// First inspections per chain branch over the window
const inspectionsPerBranch = d3.sum(chains, d => d.inspections) / d3.sum(chains, d => d.branches);

const criticalShare = flags.find(d => d.flag === "Critical").pct_citations;
const isCritical = d => d.critical >= d.not_critical;
// Codes cited at least 100 times, as in the Q5 scatter
const bigCodes = codes.filter(d => d.citations >= 100);
const criticalMissed = d3.median(bigCodes.filter(isCritical), d => d.pct_missed_a);
const otherMissed = d3.median(bigCodes.filter(d => !isCritical(d)), d => d.pct_missed_a);

// Pest rate of each neighborhood that Q6 compares, leaving out the areas the grade map hatches (parks, airports)
const grayNtas = new Set(nta.filter(d => d.gray_reason).map(d => d.nta));
const comparedNtas = byNta.filter(d => d.compare && !grayNtas.has(d.nta));
// The highest and lowest pest rates among neighborhoods with at least 100 first inspections, named on the map
const wellMeasured = d3.sort(comparedNtas.filter(d => d.inspections >= 100), d => d.any_pest_pct);
const pestLow = wellMeasured[0], pestHigh = wellMeasured.at(-1);
const shortName = name => name.split("-")[0];
// Restaurants closed at least once, against restaurants with a first inspection in the window (Q8's rough ratio)
const closedShare = q8.n_restaurants / q5.restaurants;

const reinspectionMonths = Math.round(q7.median_days_to_reinspection / 30.4);

// Share of the city's restaurants (on the Q2 map) that post an A
const cityShareA = d3.sum(boroughs, d => d.count_A) / d3.sum(boroughs, d => d.total_count);

// Of the inspection cycles that ended in the A range, the share that got there only at the re-inspection (same as the Q7 page)
const secondTryShare = q7.n_a_at_reinspection
  / (q7.n_a_at_reinspection + flow.find(d => d.first_band === "0-13" && d.outcome === "A at first inspection").count);

// The three pest codes of Q6, with their Q5 missed-A rates
const pestName = {"04L": "mice", "04M": "roaches", "04N": "flies"};
const pestCodes = Object.keys(pestName).map(code => codes.find(d => d.code === code)).filter(Boolean);

// Short name of the code cited at the most closing inspections (Q8): its Q5 label, or the Q8 description
const closureTopLabel = (codes.find(d => d.code === q8.top_code)?.label ?? q8.top_code_description).toLowerCase();
```

```js
// Deck-only touch-ups on the question pages' charts. Each function draws a chart with its usual
// component, at a fixed natural width that fit() then scales to the screen, and adjusts the
// returned node for a projector (labels, emphasis, parts that build in). The components and the
// question pages stay exactly as they are.
const ink = "#1d2230", muted = "#586174";

// Leaf <text> elements: replace the exact text `from`, or call `from` on each to decide
function retext(node, from, to) {
  for (const text of node.querySelectorAll("text")) {
    if (text.children.length) continue;
    if (typeof from === "function") from(text);
    else if (text.textContent === from) text.textContent = to;
  }
}
const note = (text) => Object.assign(document.createElement("p"), {className: "deck-chart-note", textContent: text});

function deckScores() {
  const node = scoreHistogramBrush(scores, {width: 640, q1, height: 420});
  const first = node.querySelector(".q1-legend > span > span:last-child");
  // The same band names as the chains' chart
  const bands = ["0–13: an A on the spot", "14–27: no letter yet (B range)", "28 or more: no letter yet (C range)"];
  node.querySelectorAll(".q1-legend > span > span:last-child").forEach((span, i) => span.textContent = bands[i]);
  // The two bars either side of the cutoff, for the build that dims the rest
  d3.select(node).selectAll("path").filter(d => d?.score === 13 || d?.score === 14).classed("deck-cliff", true);
  // The y-axis title moves left, clear of the larger tick labels
  retext(node, text => text.textContent === "Number of first inspections" && text.setAttribute("y", -54));
  // Brackets over the A range and the rest, carrying the headline's split. Bar positions come from
  // the bars' own paths ("M left,bottom …"), so they match the chart exactly.
  const left = new Map();
  d3.select(node).selectAll("path").each(function (d) {
    const match = d?.score !== undefined && this.getAttribute("d")?.match(/^M([\d.]+),/);
    if (match) left.set(d.score, +match[1]);
  });
  const step = left.get(14) - left.get(13);
  const scoresShown = [...left.keys()];
  const chart = d3.select(node.querySelector(":scope > svg > g"));
  const bracket = (x0, x1, label, className) => {
    const g = chart.append("g").attr("class", `deck-bracket ${className}`);
    g.append("path").attr("d", `M${x0},-12V-20H${x1}V-12`).attr("fill", "none").attr("stroke", "currentColor").attr("stroke-width", 2);
    g.append("text").attr("x", (x0 + x1) / 2).attr("y", -28).attr("text-anchor", "middle").text(label);
  };
  bracket(left.get(d3.min(scoresShown)) - 1, left.get(13) + step - 3, `${percent(q1.share_a_range)}: an A on the spot`, "deck-bracket-a");
  bracket(left.get(14) - 1, left.get(d3.max(scoresShown)) + step - 3, `${percent(1 - q1.share_a_range)}: no letter yet`, "deck-bracket-rest");
  return node;
}

function deckGradeDots() {
  const node = gradeDots(branches.filter(d => d.in_sample), "All");
  retext(node, "Grade Pending", "Pending");
  for (const chain of chainSummary) retext(node, String(chain.A), `${chain.A} · ${Math.round(chain.pct_A)}% A`);
  retext(node, "Not Yet Graded", "Not graded");
  return node;
}

// The share of branches that ever missed becomes the bold figure; the per-inspection share goes gray
function deckScoreBars() {
  const node = scoreBars(chainScores, scores, scoreSummary, 640);
  for (const row of node.querySelectorAll("svg > g")) {
    const texts = row.querySelectorAll(":scope > text");
    if (texts.length < 4) continue;
    const [name, , missed, once] = texts;
    const summary = scoreSummary.find(d => d.chain === name.textContent);
    if (!summary) continue;
    once.textContent = `${Math.round(summary.pct_branches_missed_once)}% of ${summary.chain === "All restaurants" ? "restaurants" : "branches"}`;
    Object.entries({y: 32, "font-weight": "bold", fill: ink, class: "deck-miss-figure"}).forEach(([key, value]) => once.setAttribute(key, value));
    missed.textContent = `missed (${Math.round(summary.pct_missed_a)}% of inspections)`;
    Object.entries({y: 52, "font-weight": "normal", fill: muted}).forEach(([key, value]) => missed.setAttribute(key, value));
    // "1,396 inspections": the left column is 140 wide
    texts[1].textContent = `${format(summary.inspections)} inspections`;
  }
  // "10" and "13" print as "1013" at this size: keep 13, the cutoff
  for (const tick of node.querySelectorAll("svg g.tick")) if (tick.textContent === "10") tick.remove();
  // Same chain order as the step before (Dunkin, Starbucks, McDonald's), then the city
  const order = ["Dunkin", "Starbucks", "McDonald's", "All restaurants"];
  for (const row of node.querySelectorAll("svg > g")) {
    const i = order.indexOf(row.querySelector(":scope > text")?.textContent);
    if (i >= 0) row.setAttribute("transform", `translate(0,${i * 100})`);
  }
  const legend = ["0–13: an A on the spot", "14–27: no letter yet", "28 or more: no letter yet"];
  node.querySelectorAll(".q4-legend > span").forEach((span, i) => span.lastChild.textContent = " " + legend[i]);
  return node;
}

// Only first inspections with a scored re-inspection, so the base is the one the headline uses
function deckRecovery() {
  const node = recoveryFlow(flow, {band: "Both bands", basis: "scored", width: 680});
  // Each outcome's share of the scored re-inspections, in one form: the A's large
  const outcomeTotal = key => d3.sum(flow.filter(d => d.outcome === key), d => d.count);
  const outcomes = {"A range (0–13)": "A at re-inspection", "B range (14–27)": "B range at re-inspection", "C range (28+)": "C range at re-inspection"};
  retext(node, (text) => {
    const key = outcomes[text.textContent];
    if (key) {
      const detail = text.nextElementSibling;
      detail.textContent = `${percent(outcomeTotal(key) / q7.n_scored_reinspections)} of those re-inspected`;
      if (key.startsWith("A")) {
        detail.setAttribute("class", "deck-big-label");
        detail.setAttribute("y", +detail.getAttribute("y") + 6);
        const more = detail.cloneNode();
        more.removeAttribute("class");
        more.setAttribute("class", "deck-flow-note");
        more.setAttribute("y", +detail.getAttribute("y") + 26);
        more.textContent = "";
        const x = more.getAttribute("x");
        more.append(Object.assign(document.createElementNS("http://www.w3.org/2000/svg", "tspan"), {textContent: `${format(q7.n_a_at_reinspection)} A's at the second inspection:`}));
        const second = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
        second.setAttribute("x", x);
        second.setAttribute("dy", "1.25em");
        second.textContent = `${oneIn(secondTryShare)} of all A's`;
        more.append(second);
        detail.after(more);
      }
    }
    // "7,636 scored re-inspections" doesn't fit the left column at this size
    if (text.textContent.endsWith(" scored re-inspections")) text.textContent = text.textContent.replace(" scored re-inspections", " re-inspected");
  });
  // For the build: everything that belongs to the B and C outcomes (flows, nodes, labels)
  d3.select(node).selectAll("path, rect, g").filter(d => d?.o ? !d.o.key.startsWith("A") : d?.key && d.key.includes("range at"))
    .classed("deck-not-a", true);
  return node;
}

// Two parts: the 30-day bar with its share, then the median line (CSS builds)
function deckWait() {
  const node = waitHistogram(days, q7, {band: "Both bands", width: 640});
  retext(node, (text) => {
    if (text.textContent === `median ${q7.median_days_to_reinspection} days`) {
      text.textContent = `median ${reinspectionMonths} months (${q7.median_days_to_reinspection} days): old grade still up`;
      text.classList.add("deck-median");
    }
    if (text.textContent.startsWith("Days to re-inspection: ")) text.textContent = `Days to re-inspection, for ${format(q7.n_scored_reinspections)} re-inspections`;
    if (text.textContent === "share of re-inspections") text.setAttribute("y", -50);
  });
  for (const tspan of node.querySelectorAll("tspan")) {
    if (tspan.textContent.endsWith(" came this soon")) tspan.remove();
  }
  // The share that came within 30 days sits on its own (dark) bar
  const firstBar = node.querySelector(":scope > g > rect");
  if (firstBar) {
    d3.select(node).append("text").attr("class", "deck-bar-label").attr("text-anchor", "middle")
      .attr("x", +firstBar.getAttribute("x") + firstBar.getAttribute("width") / 2).attr("y", +firstBar.getAttribute("y") - 8)
      .text(percent(q7.share_reinspected_under_30_days));
  }
  // The second reference line is the median's
  node.querySelectorAll(":scope > line")[1]?.classList.add("deck-median");
  return node;
}

// Names only: the codes mean nothing to the room
// The headline's part-to-whole first, as one bar of all citations; then the most cited violations.
// The ranking is the Q5 page's bar chart (same encoding: Critical striped red, Not Critical tan) redrawn
// in HTML for the deck, so its labels can be large and its rows can use the slide's height.
function deckViolations() {
  const top = codes.slice(0, 10);
  const max = d3.max(top, d => d.citations);
  const critical = flags.find(d => d.flag === "Critical"), other = flags.find(d => d.flag === "Not Critical");
  const node = document.createElement("div");
  node.className = "deck-ranking-chart";
  node.innerHTML = `<div class="deck-share-bar" role="img" aria-label="${Math.round(critical.pct_citations)}% of citations are Critical">
      <span class="deck-share-critical" style="flex: ${critical.pct_citations}">Critical ${Math.round(critical.pct_citations)}%</span>
      <span class="deck-share-other" style="flex: ${other.pct_citations}">Not Critical ${Math.round(other.pct_citations)}%</span>
    </div>
    <p class="deck-chart-note">All ${format(q5.citations)} citations at first inspections.<span data-at="1"> The ${top.length} most cited:</span></p>
    <ol class="deck-ranking" data-at="1">${top.map(d => `<li>
      <span class="deck-ranking-label">${d.label}</span>
      <span class="deck-ranking-bar"><span class="deck-ranking-critical" style="width: ${100 * d.critical / max}%"></span><span class="deck-ranking-other" style="width: ${100 * d.not_critical / max}%"></span><span class="deck-ranking-count">${format(d.citations)}</span></span>
    </li>`).join("")}</ol>`;
  return node;
}

// The chart plots the share of inspections citing each code that still earned an A (100 minus the
// page's "missed an A"), so the headline's number is a position. Only the three pest codes keep a
// label, by name. Dots are classed for the builds.
function deckScatter() {
  const kept = bigCodes.map(d => ({...d, pct_missed_a: 100 - d.pct_missed_a}));
  const node = codeScatter(kept, 100 - q5.pct_missed_a);
  const svg = node.querySelector(":scope > svg");  // not the legend's swatches
  for (const text of svg.querySelectorAll('text[font-size="11"]')) {
    if (text.getAttribute("text-anchor") === "end") text.remove();  // the two notes
    else if (pestName[text.textContent]) {
      text.textContent = pestName[text.textContent];
      text.setAttribute("class", "deck-pest-label");
    } else text.remove();
  }
  d3.select(svg).selectAll("circle")
    .classed("deck-critical", d => isCritical(d))
    .classed("deck-pest", d => d.code in pestName)
    // The tooltip is the page's; it says "missed" where this chart shows the rest
    .on("mouseenter.deck", () => {
      const tip = node.querySelector(".q5-tip");
      tip.innerHTML = tip.innerHTML.replace("of them missed an A", "of them still earned an A");
    });
  // The dashed line's label moves to the legend, clear of the dots
  retext(svg, text => text.textContent === `all inspections ${(100 - q5.pct_missed_a).toFixed(1)}%` && text.remove());
  // The legend names each group's typical code
  const legendItems = node.querySelectorAll(".q5-legend > span");
  if (legendItems.length === 2) {
    legendItems[0].lastChild.textContent = ` Critical: typically ${100 - Math.round(criticalMissed)}% still earned an A`;
    legendItems[1].lastChild.textContent = ` Not Critical: typically ${100 - Math.round(otherMissed)}%`;
    legendItems[0].lastChild.textContent += " (red line)";
    legendItems[1].lastChild.textContent += " (tan line)";
    const line = document.createElement("span");
    line.className = "deck-legend-line";
    line.innerHTML = `<svg width="26" height="14"><line x1="0" x2="26" y1="7" y2="7" stroke="#3d3d3d" stroke-dasharray="6 4"/></svg> all first inspections: ${100 - Math.round(q5.pct_missed_a)}%`;
    legendItems[1].after(line);
  }
  // The two groups' typical values as lines across the plot (same scale as the chart: 520 tall, margins 24 and 56)
  const yOf = v => 464 - v * 4.4;
  for (const [value, className] of [[100 - criticalMissed, "deck-typical-critical"], [100 - otherMissed, "deck-typical-other"]]) {
    d3.select(svg).insert("line", "circle").attr("class", `deck-typical ${className}`)
      .attr("x1", 66).attr("x2", 860).attr("y1", yOf(value)).attr("y2", yOf(value));
  }
  // The rotated y-axis title says what is plotted, moved left, clear of the larger tick labels
  retext(svg, text => {
    if (text.textContent !== "Inspections with the code that missed an A") return;
    text.textContent = "Inspections citing the code that still earned an A";
    text.setAttribute("y", 0);
  });
  node.prepend(note("Each dot is one violation code. Lower: fewer of the inspections that cite it earned an A."));
  return node;
}

// The legend is grouped and enlarged, and the citywide tick is named
function deckPestMap() {
  const node = pestMap(ntaShapes, "any_pest", "All", {byNta, pests});
  const svg = node.querySelector("svg");
  const bar = svg.querySelector('rect[fill^="url(#q6-gradient"]');
  const axis = bar.nextElementSibling;
  const title = axis.nextElementSibling;
  const legend = document.createElementNS("http://www.w3.org/2000/svg", "g");
  legend.setAttribute("transform", "scale(1.45)");
  legend.setAttribute("class", "deck-legend");
  svg.insertBefore(legend, bar);
  legend.append(bar, axis, title);
  title.textContent = "First inspections with pests";
  const city = pests.find(d => d.pest === "any_pest").pct_inspections;
  retext(axis, city.toFixed(0) + "%", `city ${city.toFixed(0)}%`);
  // Areas the page doesn't compare (parks, airports, few inspections) are hatched, as on the grade map
  const hatch = d3.select(svg).select("defs").append("pattern")
    .attr("id", "deck-pest-hatch").attr("width", 6).attr("height", 6)
    .attr("patternUnits", "userSpaceOnUse").attr("patternTransform", "rotate(45)");
  hatch.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#f6f6f6");
  hatch.append("line").attr("y2", 6).attr("stroke", "#a8a8a8").attr("stroke-width", 2);
  d3.select(svg).selectAll("path").filter(f => f?.properties?.nta && (grayNtas.has(f.properties.nta) || !byNta.find(d => d.nta === f.properties.nta)?.compare))
    .attr("fill", "url(#deck-pest-hatch)");
  const key = d3.select(legend).append("g").attr("transform", "translate(20,62)");
  key.append("rect").attr("width", 14).attr("height", 10).attr("fill", "url(#deck-pest-hatch)");
  key.append("text").attr("x", 20).attr("y", 9).text("Hatched: not compared");
  // Small samples swing by chance: neighborhoods under 100 inspections are drawn faded
  const fewInspections = new Set(byNta.filter(d => d.inspections < 100).map(d => d.nta));
  d3.select(svg).selectAll("path").filter(f => fewInspections.has(f?.properties?.nta)).attr("opacity", 0.35);
  const faded = d3.select(legend).append("g").attr("transform", "translate(20,84)");
  faded.append("rect").attr("width", 14).attr("height", 10).attr("fill", "#d9534f").attr("opacity", 0.35);
  faded.append("text").attr("x", 20).attr("y", 9).text("Faded: fewer than 100 inspections");
  // Borough names for orientation (same projection as the map)
  const features = topojson.feature(ntaShapes, ntaShapes.objects.ntas).features;
  const path = d3.geoPath(d3.geoMercator().fitExtent([[10, 50], [890, 710]], {type: "FeatureCollection", features}));
  const names = d3.select(svg).append("g").attr("class", "deck-borough-labels").attr("pointer-events", "none");
  const nudge = {Manhattan: [-22, 10, "end"], Queens: [20, 0, "middle"], Brooklyn: [-60, -40, "middle"]};
  for (const boro of new Set(features.map(f => f.properties.boro))) {
    const merged = topojson.merge(ntaShapes, ntaShapes.objects.ntas.geometries.filter(g => g.properties.boro === boro));
    const [x, y] = path.centroid(merged);
    const [dx, dy, anchor] = nudge[boro] ?? [0, 0, "middle"];
    names.append("text").attr("x", x + dx).attr("y", y + dy).attr("text-anchor", anchor).attr("class", "deck-borough-name").text(boro);
  }
  // The two neighborhoods the headline names, with a leader line out to the label
  const callouts = d3.select(svg).append("g").attr("class", "deck-callouts").attr("pointer-events", "none");
  for (const [row, dx, dy] of [[pestHigh, 150, 120], [pestLow, -150, 60]]) {
    const feature = features.find(f => f.properties.nta === row.nta);
    if (!feature) continue;
    const [x, y] = path.centroid(feature);
    callouts.append("circle").attr("cx", x).attr("cy", y).attr("r", 6);
    callouts.append("path").attr("d", `M${x},${y}L${x + dx},${y + dy}`);
    const label = callouts.append("text").attr("x", x + dx + (dx > 0 ? 6 : -6)).attr("y", y + dy + 6).attr("text-anchor", dx > 0 ? "start" : "end");
    label.append("tspan").attr("class", "deck-callout-value").text(`${Math.round(row.any_pest_pct)}% `);
    label.append("tspan").text(shortName(row.nta_name));
  }
  return node;
}

// The subtitle names who is in the data: closures at restaurants that are still open
function deckDaysClosed() {
  const svg = daysClosedChart(daysClosed, q8, {width: 640});
  const node = document.createElement("div");
  node.innerHTML = `<div class="deck-rate"><span class="deck-rate-number">${format(q8.n_restaurants)}</span><span>of ${format(q5.restaurants)} restaurants with a first inspection since ${q1.start.slice(0, 4)} were closed at least once (${oneIn(closedShare).replace(/^(nearly|more than) /, "")})</span></div>`;
  node.append(svg);
  const reopened = d3.sum(daysClosed, d => d.count);
  retext(node, `Days closed, for the ${format(reopened)} closures with a recorded reopening`,
    `Days closed, for the ${format(reopened)} of ${format(q8.n_closures)} closures with a reopening on file`);
  retext(node, (text) => {
    const t = text.textContent;
    // Short keys, so both fit side by side at this size; whole percentages like the rest of the deck
    if (t.startsWith("reopened at the first try: ")) text.textContent = `reopened at the first check: ${format(q8.n_reopened_first_try)}`;
    if (t.startsWith("after a failed attempt: ")) text.textContent = `after a failed check: ${format(q8.n_reopened_after_failed_try)}`;
    if (/^\d+-\d+$/.test(t)) text.textContent = t.replace("-", "–");
    if (t.endsWith(" reopened within two weeks")) {
      text.textContent = `${Math.round(parseFloat(t))}% of those within two weeks`;
      text.setAttribute("class", "deck-key-figure");
    }
    // Short, so it clears the median label under the axis
    if (t.startsWith("days closed (")) text.textContent = "days closed (bins widen) →";
  });
  return node;
}

// Each borough is labeled with its share; the neighborhoods are a build (CSS hides the borough shapes)
function deckGradeMap() {
  const width = 540;
  const node = gradeMap(ntaShapes, nta, boroughs, {width, grade: "A", minRestaurants: q2.min_restaurants});
  const svg = node.querySelector(":scope > svg");
  // Same projection as the map draws with
  const height = Math.min(640, Math.round(width * 0.95));
  const features = topojson.feature(ntaShapes, ntaShapes.objects.ntas).features;
  const projection = d3.geoMercator().fitExtent([[10, 10], [width - 10, height - 10]], {type: "FeatureCollection", features});
  const path = d3.geoPath(projection);
  for (const span of node.querySelectorAll(".q2-gray-key > span:last-child")) span.textContent = "Hatched: not compared (park, cemetery, airport or fewer than 20 restaurants)";
  // Manhattan is narrow: its label sits in the Hudson, to the left
  const nudge = {Manhattan: [-46, -10, "end"], "Staten Island": [0, 8, "middle"], Queens: [16, 0, "middle"]};
  const labels = d3.select(svg).append("g").attr("class", "deck-borough-labels").attr("pointer-events", "none");
  for (const borough of d3.select(svg).selectAll(".q2-borough").data()) {
    const [x, y] = path.centroid(borough);
    const [dx, dy, anchor] = nudge[borough.row.boro] ?? [0, 0, "middle"];
    const label = labels.append("text").attr("x", x + dx).attr("y", y + dy).attr("text-anchor", anchor);
    label.append("tspan").attr("x", x + dx).attr("class", "deck-borough-name").text(borough.row.boro);
    label.append("tspan").attr("x", x + dx).attr("dy", "1.1em").attr("class", "deck-borough-share").text(percent(shareA(borough.row)));
  }
  // The neighborhood extremes, called out on the second part
  const callouts = d3.select(svg).append("g").attr("class", "deck-callouts deck-map-callouts").attr("pointer-events", "none");
  for (const [row, dx, dy] of [[coloredByA[0], 120, 70], [coloredByA.at(-1), 90, -60]]) {
    const feature = features.find(f => f.properties.nta === row.nta);
    if (!feature) continue;
    const [x, y] = path.centroid(feature);
    callouts.append("circle").attr("cx", x).attr("cy", y).attr("r", 6);
    callouts.append("path").attr("d", `M${x},${y}L${x + dx},${y + dy}`);
    const label = callouts.append("text").attr("x", x + dx + 6).attr("y", y + dy + 6);
    label.append("tspan").attr("class", "deck-callout-value").text(`${percent(shareA(row))} `);
    label.append("tspan").text(`${shortName(row.nta_name)} (${row.total_count})`);
  }
  return node;
}

// The most inspected cuisines, sorted by median so the differences show; the two number columns on the right are cut off
function deckCuisines() {
  const width = 720;
  const node = cuisineBoxPlot(topCuisines, {width, sortBy: "Median score"});
  const svg = node.querySelector(":scope > svg");
  svg.setAttribute("width", width - 204);
  // One axis is enough at this size: drop the top one, and bring the cutoff's label down to its line
  svg.querySelectorAll(":scope > g > g")[1]?.remove();
  svg.querySelector(".q3-cutoff-label")?.setAttribute("y", -8);
  node.prepend(note("Box: the middle half of first-inspection scores · tick: median · lines: the usual range"));
  return node;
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
      <p>What does an A in the window<br>really tell you?</p>
    </div>
  </div>
  <p class="cover-byline">Night's Watch · NYU CS-GY 6313 · Fall 2026</p>
</section>

<section class="step step-over-wall" data-wall="faded" data-act="0">
  <div class="wall-note">
    <h2>${capitalize(numberWord(Math.round(cityShareA * 5)))} in five New York restaurant windows show an A. Here's what the card leaves out.</h2>
    <p>City health inspectors drop in unannounced, score what they find, and the result goes in the window as an A, B or C: ${percent(cityShareA)} of restaurants show an A, yet ${Math.round(scoreSummary.find(d => d.chain === "All restaurants").pct_branches_missed_once)}% have missed one at least once since ${q1.start.slice(0, 4)}. This talk peels the card back in three layers:</p>
    <ol class="layers">
      <li><span>1</span>How the A is earned</li>
      <li><span>2</span>What the inspector found</li>
      <li><span>3</span>What you can see from the street</li>
    </ol>
  </div>
</section>

<section class="step step-over-wall" data-wall="faded" data-act="0">
  <div class="wall-note wall-record">
  <p class="step-kicker">The record</p>
  <h2>Behind every card is a public inspection record</h2>
  <div class="stat-base">
    <span class="stat-number">${format(q1.inspections)}</span>
    <span>first inspections, ${monthYear(new Date(q1.start))} to ${monthYear(new Date(q1.end))}: most numbers in this talk count these</span>
  </div>
  <p class="step-text">NYC Open Data lists every inspection, its score and each violation cited: ${format(eda.tables.inspections.rows)} inspections at ${format(eda.tables.restaurants.rows)} restaurants. Only restaurants open today are in the file, so restaurants that closed for good are missing.</p>
  </div>
</section>

<section class="step" data-act="0" data-builds="1">
  <p class="step-kicker">How grading works</p>
  <h2>Every violation adds points, and a miss at the first inspection gets a second one</h2>
  <div class="scale-rows">
    <div class="scale-row" role="img" aria-label="First inspection: 0 to 13 points earns an A on the spot; 14 or more gets no letter yet, and the previous card stays up">
      <span class="scale-when">First inspection</span>
      <div class="scale">
        <div class="scale-band scale-a"><span class="scale-letter">A</span><span>0–13: on the spot</span></div>
        <div class="scale-band scale-none"><span class="scale-letter">?</span><span>14 and up: no letter yet, the previous card stays up</span></div>
      </div>
    </div>
    <div class="scale-row" data-at="1" role="img" aria-label="Second inspection: 0 to 13 is an A, 14 to 27 a B, 28 and up a C">
      <span class="scale-when">Second inspection</span>
      <div class="scale">
        <div class="scale-band scale-a"><span class="scale-letter">A</span><span>0–13</span></div>
        <div class="scale-band scale-b"><span class="scale-letter">B</span><span>14–27</span></div>
        <div class="scale-band scale-c"><span class="scale-letter">C</span><span>28 and up</span></div>
      </div>
    </div>
  </div>
  <p class="step-text">Lower is better. <span data-at="1">A miss waits for a second inspection (the re-inspection), and that one sets the letter.</span></p>
  <p class="step-text step-text-small">For a public health hazard, the inspector can also close the restaurant on the spot. Rules: <a href="https://www.nyc.gov/assets/doh/downloads/pdf/about/healthcode/health-code-chapter23.pdf">24 RCNY §23-03 and §23-04</a>.</p>
</section>

<section class="step step-split" data-act="1" data-builds="1">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 1</span> How the A is earned</p>
    <h2>${percent(cityShareA)} of windows show an A, but only ${percent(q1.share_a_range)} of first inspections earn one</h2>
    <p class="step-text">The rest get no letter yet, only a second inspection.<span data-at="1"> ${format(q1.count_13)} land on 13, one point from no letter, and get the same A as a perfect 0; only ${format(q1.count_14)} land on 14. The data show the drop, not why.</span></p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-q1" style="--w: 640px">${deckScores()}</div></div>
</section>

<section class="step step-split" data-act="1">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 1</span> How the A is earned</p>
    <h2>At the chains, almost every branch shows an A</h2>
    <p class="step-text">At ${andList(chainSummary.map(d => d.chain))}, more than ${Math.floor(d3.min(chainSummary, d => d.pct_A))}% of branches post an A, against ${percent(cityShareA)} of all restaurants. Did every first inspection go that well?</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-dots" style="--w: 720px">${deckGradeDots()}</div></div>
</section>

<section class="step step-split" data-act="1" data-builds="1">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 1</span> How the A is earned</p>
    <h2>Yet ${range(chains, d => d.pct_branches_missed_once)} of their branches have missed an A since ${q1.start.slice(0, 4)}</h2>
    <p class="step-text">Each row is one chain's first inspections, about ${numberWord(Math.round(inspectionsPerBranch))} per branch.<span data-at="1"> Citywide, ${Math.round(scoreSummary.find(d => d.chain === "All restaurants").pct_branches_missed_once)}% of restaurants have missed, yet ${percent(cityShareA)} of windows show an A. How does it come back?</span></p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-bars" style="--w: 640px">${deckScoreBars()}</div></div>
</section>

<section class="step step-split" data-act="1" data-builds="1">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 1</span> How the A is earned</p>
    <h2>Citywide, of those re-inspected, ${q7.share_recovered_of_reinspected > 0.5 ? "most" : "many"} reach an A at the second inspection</h2>
    <p class="step-text">${percent(q7.share_recovered_of_reinspected)} of ${format(q7.n_scored_reinspections)} re-inspected misses reached the A range: ${format(q7.n_a_at_reinspection)} A's earned at the second inspection, ${oneIn(secondTryShare)} of all A's these cycles ended with.<span data-at="1"> The rest landed in the B or C range.</span></p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-flow" style="--w: 680px">${deckRecovery()}</div></div>
</section>

<section class="step step-split" data-act="1" data-builds="1">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 1</span> How the A is earned</p>
    <h2>${reinspectionMonths >= 2 ? `The second inspection comes a median of ${reinspectionMonths} months later, and the old grade stays up` : "The second inspection comes about a month later, and the old grade stays up"}</h2>
    <p class="step-text">The city's guide says "typically within a month". Only ${percent(q7.share_reinspected_under_30_days)} came that soon.<span data-at="1"> The median wait was ${q7.median_days_to_reinspection} days, and all that time the window keeps the previous card.</span></p>
    <p class="step-source">Source: NYC Health, <a href="https://www.nyc.gov/assets/doh/downloads/pdf/rii/how-we-score-grade.pdf">How We Score and Grade</a> (2012)</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-wait" style="--w: 640px">${deckWait()}</div></div>
</section>

<section class="step step-over-wall" data-wall="faded" data-act="2">
  <div class="wall-note">
    <p class="step-kicker"><span class="kicker-layer">Layer 2</span> What the inspector found</p>
    <h2>An A doesn't say what the inspector found</h2>
    <p>Every inspection ends with a list of violations, and each one adds points. An A still allows up to 13 points of them. Here is what's on those lists.</p>
  </div>
</section>

<section class="step step-split" data-act="2" data-builds="1">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 2</span> What the inspector found</p>
    <h2>${criticalShare > 50 ? "More than half of all citations are Critical" : `${Math.round(criticalShare)}% of citations are Critical`}</h2>
    <p class="step-text">Critical: the violations the city considers most likely to make someone sick.<span data-at="1"> The most common one ${isCritical(codes[0]) ? "is Critical" : "isn't"}: ${codes[0].label.toLowerCase()}, at ${Math.round(codes[0].pct_inspections)}% of first inspections.</span></p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-viol" style="--w: 640px">${deckViolations()}</div></div>
</section>

<section class="step step-split" data-act="2" data-builds="2">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 2</span> What the inspector found</p>
    <h2>Critical violations usually cost the A, but not always</h2>
    <p class="step-text">For a typical Critical code, ${oneIn(1 - criticalMissed / 100)} inspections citing it still earned an A.<span data-at="1"> Critical codes sit lower (red line) than Not-Critical ones (tan line).</span><span data-at="2"> Even with mice, roaches or flies cited, ${range(pestCodes, d => 100 - d.pct_missed_a)} earned an A.</span></p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-scatter" style="--w: 640px">${deckScatter()}</div></div>
</section>

<section class="step step-split" data-act="2">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 2</span> What the inspector found</p>
    <h2>Roughly ${oneIn(closedShare).replace(/^(nearly|more than) /, "")} restaurants has been closed by an inspector since ${q1.start.slice(0, 4)}. The card never says so.</h2>
    <p class="step-text">Closures follow a public health hazard: ${closureTopLabel} were cited at ${percent(q8.top_code_share)} of closing inspections${isCritical(codes.find(d => d.code === q8.top_code) ?? {critical: 1, not_critical: 0}) ? "" : ", a code the city doesn't even rate Critical"}. Of the ${format(q8.n_reopened)} closures with a reopening on file, the median lasted ${q8.median_days_closed} days.</p>
    <p class="step-text step-text-small">${format(q8.n_closures - q8.n_reopened)} of the ${format(q8.n_closures)} closures have no reopening on file. Restaurants that closed for good aren't in the data.</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-closed" style="--w: 640px">${deckDaysClosed()}</div></div>
</section>

<section class="step step-over-wall" data-wall="faded" data-act="3">
  <div class="wall-note">
    <p class="step-kicker"><span class="kicker-layer">Layer 3</span> What you can see from the street</p>
    <h2>So can you tell from the street instead?</h2>
    <p>The card hides the first visit, the violations and the closures. Two things you can see before you walk in are where a restaurant is and what it serves. Do they tell you more?</p>
  </div>
</section>

<section class="step step-split" data-act="3">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 3</span> What you can see from the street</p>
    <h2>Pests vary by neighborhood: ${Math.round(pestHigh.any_pest_pct)}% of first inspections in ${shortName(pestHigh.nta_name)}, ${Math.round(pestLow.any_pest_pct)}% in ${shortName(pestLow.nta_name)}</h2>
    <p class="step-text">Share of first inspections that found mice, roaches or flies (citywide ${Math.round(q6.any_pest_pct)}%); named, the extremes among neighborhoods with 100+ inspections. Even in ${shortName(pestLow.nta_name)}, ${oneIn(pestLow.any_pest_pct / 100)} found pests; in ${shortName(pestHigh.nta_name)}, ${100 - Math.round(pestHigh.any_pest_pct)}% didn't.</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-pest" style="--w: 600px">${deckPestMap()}</div></div>
</section>

<section class="step step-split" data-act="3" data-builds="1">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 3</span> What you can see from the street</p>
    <h2>By borough, the share of A's barely moves: ${percent(shareA(boroughsByA[0]))} to ${percent(shareA(boroughsByA.at(-1)))}</h2>
    <p class="step-text">By borough, ${percent(shareA(boroughsByA[0]))} (${andList(tiedWith(boroughsByA[0]))}) to ${percent(shareA(boroughsByA.at(-1)))} (${andList(tiedWith(boroughsByA.at(-1)))}) of restaurants show an A, so where you stand barely changes the odds of an A on the door.<span data-at="1"> Neighborhoods run from ${percent(shareA(coloredByA[0]))} to ${percent(shareA(coloredByA.at(-1)))}, but those extremes have ${coloredByA[0].total_count} and ${coloredByA.at(-1).total_count} restaurants, where chance alone moves the share a lot.</span></p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-map" style="--w: 540px">${deckGradeMap()}</div></div>
</section>

<section class="step step-split" data-act="3">
  <div class="step-side">
    <p class="step-kicker"><span class="kicker-layer">Layer 3</span> What you can see from the street</p>
    <h2>Scores vary by cuisine, but almost every cuisine straddles the A cutoff</h2>
    <p class="step-text">Medians run from ${d3.min(topCuisines, d => d.median)} to ${d3.max(topCuisines, d => d.median)}, yet ${topCuisines.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length} of these ${topCuisines.length} (${straddling} of all ${q3.cuisines}) straddle the 13-point line; only ${andList(topCuisines.filter(d => !(d.percentile_25 <= 13 && d.percentile_75 >= 14)).map(d => d.cuisine))} sit at or under it. Neither where nor what tells you about this kitchen.</p>
  </div>
  <div class="step-chart"><div class="step-chart-inner deck-cuisine" style="--w: 516px">${deckCuisines()}</div></div>
</section>

<section class="step step-over-wall step-final" data-wall="bright" data-act="4">
  <div class="wall-note">
    <p class="step-kicker">So what does an A tell you?</p>
    <h2>An A shows how the last graded inspection went, not whether the first one failed</h2>
    <ul>
      <li>${Math.round(scoreSummary.find(d => d.chain === "All restaurants").pct_branches_missed_once)}% of restaurants have missed an A since ${q1.start.slice(0, 4)}; ${oneIn(secondTryShare)} A's took a second inspection.</li>
      <li>While a restaurant waits for that second inspection, a median of ${reinspectionMonths} months, the window keeps the old card.</li>
      <li>The card doesn't show what the inspector found, or whether the kitchen was closed in between.</li>
      <li>The neighborhood or the cuisine says little about any one kitchen.</li>
    </ul>
    <p class="call-to-action">Before you walk in, look the restaurant up on <a href="https://a816-health.nyc.gov/ABCEatsRestaurants">ABCEats</a>, the city's inspection lookup: it shows a failed first visit that the card in the window can't.</p>
  </div>
  <footer class="final-footer">
    <p class="wall-byline">Night's Watch (Simone Wang, Yabo Wang, Yiyang Zhang) · NYU CS-GY 6313, Fall 2026 · Data: NYC Open Data, inspections to ${monthYear(new Date(q1.end))}</p>
    <p class="wall-links">The full analysis: <a href="./dataset-eda">the data</a> · <a href="./questions/question-1">first scores</a> · <a href="./questions/question-2">neighborhoods</a> · <a href="./questions/question-3">cuisines</a> · <a href="./questions/question-4">chains</a> · <a href="./questions/question-5">violations</a> · <a href="./questions/question-6">pests</a> · <a href="./questions/question-7">second try</a> · <a href="./questions/question-8">closures</a></p>
  </footer>
</section>

</div>

<nav class="story-buttons" aria-label="Presentation steps">
  <button class="story-back"><svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5"/></svg>Back</button>
  <span class="story-page" aria-hidden="true"></span>
  <span class="story-count visually-hidden" aria-live="polite"></span>
  <button class="story-next">Next<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg></button>
</nav>

```js
// Click-through steps: arrow keys, space, or a click on either half of the screen.
// A step with data-builds="n" shows n more parts, one per press, before the deck moves on.
const steps = [...document.querySelectorAll("#story .step")];
const wall = document.querySelector(".story-wall");
const dashes = document.querySelector(".story-dashes");
const buttons = document.querySelector(".story-buttons");
const count = document.querySelector(".story-count");
const page = document.querySelector(".story-page");
const back = document.querySelector(".story-back");
const next = document.querySelector(".story-next");
const story = document.querySelector("#story");
const narrow = matchMedia("(max-width: 700px)");
// One dash per step, grouped by act (a wider gap where a new act starts)
dashes.replaceChildren(...steps.map((step, i) => {
  const dash = document.createElement("span");
  if (i > 1 && step.dataset.act !== steps[i - 1].dataset.act) dash.classList.add("act-start");
  return dash;
}));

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


// Each chart is drawn at a fixed natural width (--w on its wrapper); this scales it to fill the space
// it gets on screen: beside the text on wide screens, under it on phones. Scaling an inner wrapper
// leaves the chart's own layout and SVG coordinates untouched.
function fit(step) {
  const box = step.querySelector(".step-chart");
  if (!box) return;
  const inner = box.querySelector(".step-chart-inner");
  inner.style.transform = "";
  box.style.height = "";
  const naturalHeight = inner.offsetHeight;
  const naturalWidth = inner.offsetWidth;
  if (!naturalHeight || !naturalWidth) return;
  const sideBySide = step.classList.contains("step-split") && !narrow.matches;
  const besideChart = sideBySide ? [] : [...step.children].filter(child => child !== box);
  const textHeight = d3.sum(besideChart, child => {
    const style = getComputedStyle(child);
    return child.offsetHeight + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
  });
  const chrome = dashes.offsetHeight + buttons.offsetHeight + parseFloat(getComputedStyle(step).paddingTop) + 16;
  const fitHeight = (window.innerHeight - chrome - textHeight) / naturalHeight;
  const fitWidth = box.clientWidth / naturalWidth;
  const scale = Math.max(0.4, Math.min(2.4, fitHeight, fitWidth));
  // Centered in its column when the height is what limits it
  const left = Math.max(0, (box.clientWidth - naturalWidth * scale) / 2);
  inner.style.transform = `translateX(${left}px) scale(${scale})`;
  box.style.height = `${naturalHeight * scale}px`;
}

let current = 0, build = 0;
const buildsOf = step => +step.dataset.builds || 0;

// Shows part `value` of the current step's builds; its dash fills part by part
function setBuild(value) {
  const step = steps[current];
  const builds = buildsOf(step);
  build = Math.max(0, Math.min(builds, value));
  step.dataset.build = build;
  [...dashes.children].forEach((dash, i) => dash.style.setProperty("--fill", i < current ? 1 : i > current ? 0 : (build + 1) / (builds + 1)));
  back.disabled = current === 0;
  next.disabled = current === steps.length - 1 && build === builds;
  const part = builds ? `, part ${build + 1} of ${builds + 1}` : "";
  count.textContent = `Step ${current + 1} of ${steps.length}${part}: ${step.querySelector("h1, h2").textContent}`;
}

// built: show every part at once (going back into a step, or opening it from a link)
function show(index, {built = false} = {}) {
  current = Math.max(0, Math.min(steps.length - 1, index));
  const step = steps[current];
  // The build state is set while the step is still hidden, so its parts don't animate in from a stale state
  setBuild(built ? buildsOf(step) : 0);
  steps.forEach((other, i) => other.classList.toggle("active", i === current));
  fit(step);
  const onCover = step.classList.contains("step-cover");
  dashes.style.visibility = onCover ? "hidden" : "";
  // Once the talk has left the cover (or started past it), Start no longer waits for the opening
  if (!onCover) buttons.classList.add("returning");
  buttons.classList.toggle("on-cover", onCover);
  next.firstChild.textContent = onCover ? "Start" : "Next";
  page.textContent = onCover ? "" : `${current + 1} / ${steps.length}`;
  wall.dataset.mode = step.dataset.wall ?? "hidden";
  wall.setAttribute("aria-hidden", wall.dataset.mode === "hidden");
  if (location.hash !== "#" + (current + 1)) history.replaceState(null, "", "#" + (current + 1));
  window.scrollTo(0, 0);
}

const forward = () => (build < buildsOf(steps[current]) ? setBuild(build + 1) : show(current + 1));
const backward = () => (build > 0 ? setBuild(build - 1) : show(current - 1, {built: true}));

const fromHash = () => (parseInt(location.hash.slice(1)) || 1) - 1;
show(fromHash(), {built: true});

function onKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  // A chart already handled the key (Enter or Space on a map borough)
  if (event.defaultPrevented) return;
  if (event.target.closest("input, textarea, select")) return;
  // Space on a focused link or button activates it instead of moving the deck
  if (event.key === " " && event.target.closest("a, button")) return;
  if (["ArrowRight", "PageDown", " "].includes(event.key)) forward();
  else if (["ArrowLeft", "PageUp"].includes(event.key)) backward();
  else if (event.key === "Home") show(0);
  else if (event.key === "End") show(steps.length - 1, {built: true});
  else return;
  event.preventDefault();
}

// A click anywhere that isn't interactive moves forward (back is the Back button, ← or Page Up).
// Clicks on and around charts, links and buttons keep their own behavior (tooltips, brush, zoom),
// and selecting text doesn't move the deck
function onClick(event) {
  if (event.target.closest(".step-chart, svg, a, button, input, label, select")) return;
  if (getSelection().toString()) return;
  forward();
}

const onHashChange = () => show(fromHash(), {built: true});
const onResize = () => {
  layoutPile();
  fit(steps[current]);
};
// Charts arrive after their data loads, so refit when one changes size;
// the web font also changes text height once it arrives
const refit = new ResizeObserver(onResize);
for (const inner of document.querySelectorAll(".step-chart-inner")) refit.observe(inner);
document.fonts.ready.then(onResize);
addEventListener("resize", onResize);
addEventListener("hashchange", onHashChange);
addEventListener("keydown", onKey);
narrow.addEventListener("change", onResize);
story.addEventListener("click", onClick);
back.addEventListener("click", backward);
next.addEventListener("click", forward);
// The cover's magnifying glass (WebGL); it drops away when the talk moves on
const lens = narrow.matches
  ? {ready: Promise.resolve(), remove() {}}
  : magnifyingGlass(wall, steps[0], document.querySelector(".lens-wrap"));
liftLoader(lens.ready);
invalidation.then(() => {
  lens.remove();
  refit.disconnect();
  removeEventListener("resize", onResize);
  removeEventListener("hashchange", onHashChange);
  removeEventListener("keydown", onKey);
  narrow.removeEventListener("change", onResize);
  story.removeEventListener("click", onClick);
  back.removeEventListener("click", backward);
  next.removeEventListener("click", forward);
});
```

<style>
/* Colors taken from the city's grade cards. The charts use them for grades only; anything else is ink or gray. */
:root {
  --card-a: #26398a;
  --card-b: #2f7d4a;
  --card-c: #e0851f;
  --card-paper: #eef2f8;
  --ink: #1d2230;
  --ink-muted: #586174;
  --critical: #d64550;
  --theme-background: var(--card-paper);
  /* The stage: wide enough to use a projector's width, centered */
  --stage: min(94vw, 1720px);
}

/* Paper color to the window edges */
html, body { background: var(--card-paper); }

#observablehq-main,
.story-buttons {
  font-family: "Archivo", system-ui, sans-serif;
  color: var(--ink);
}

/* One screen per step: drop the page's outer margins so nothing scrolls */
/* and drop the site's 1440px page cap, so a projector's whole width is the stage */
body { max-width: none; margin: 0; }
#observablehq-center { margin: 0; padding: 0; }
#observablehq-main { margin-bottom: 0; max-width: none; }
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
/* The last step: the photos come back in color behind the answer, so the talk ends where it began */
.story-wall[data-mode="bright"] { filter: brightness(0.75) saturate(0.85); }
@keyframes photo-drop {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) translate(var(--x), calc(var(--y) - 6vh)) rotate(calc(var(--r) * 2)) scale(calc(var(--s) * 1.15));
  }
}

/* Progress: one dash per step, grouped by layer; the current dash fills part by part as its builds come in */
.story-dashes {
  display: flex;
  gap: 4px;
  position: sticky;
  top: 0;
  z-index: 2;
  max-width: var(--stage);
  margin: 0 auto;
  padding: 0.75rem 0;
}
.story-dashes span {
  flex: 1;
  height: 4px;
  border-radius: 2px;
  background: linear-gradient(90deg, var(--card-a) calc(var(--fill, 0) * 100%), rgb(38 57 138 / 0.18) 0);
  transition: background 300ms ease;
}
.story-dashes span:first-child { display: none; }  /* the cover */
.story-dashes span.act-start { margin-left: 1.25rem; }

/* Every step starts at the same height, so headlines don't jump between steps */
#story { position: relative; z-index: 1; }
#story .step {
  display: none;
  min-height: calc(100vh - 8.5rem);  /* leaves room for the progress dashes and the Back/Next row */
  flex-direction: column;
  justify-content: flex-start;
  padding-top: 5vh;
  /* never under the Back/Next row */
  padding-bottom: 4.5rem;
  box-sizing: border-box;
  max-width: var(--stage);
  margin: 0 auto;
}
#story .step.active { display: flex; }

/* Charts keep their own size at a fixed natural width (--w); fit() scales the inner wrapper */
.step-chart-inner { width: var(--w, 640px); transform-origin: top left; }

/* Chart steps: words on the left, the chart on the right, filling the screen */
#story .step-split.active {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2.1fr);
  gap: 2.5rem;
  align-items: start;
}
#story .step-split h2 { font-size: clamp(1.6rem, 2.3vw, 2.6rem); }
.step-split .step-text { font-size: clamp(1.3rem, 1.65vw, 1.8rem); line-height: 1.4; margin-top: 1.25rem; }
.step-split .step-text-small { font-size: clamp(1.05rem, 1.25vw, 1.35rem); }
/* The side column runs the chart's full height, so a source line can sit at its foot */
#story .step-split .step-side { align-self: stretch; display: flex; flex-direction: column; }
.step-side .step-source { margin-top: auto; padding-top: 1rem; }

#story h2 {
  font-size: clamp(1.8rem, 3.2vw, 2.9rem);
  font-weight: 800;
  font-stretch: 112%;
  line-height: 1.1;
  letter-spacing: -0.01em;
  color: var(--card-a);
  max-width: 28ch;
  margin: 0 0 1.25rem;
  text-wrap: balance;
}
.step-kicker {
  font-size: clamp(1rem, 1.15vw, 1.25rem);
  font-weight: 700;
  color: var(--card-a);
  margin: 0 0 0.7rem;
  display: flex;
  align-items: center;
  gap: 0.6em;
}
/* The layer number as a small grade-card tag */
.kicker-layer {
  font-size: 0.8em;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #fff;
  background: var(--card-a);
  border-radius: 0.3em;
  padding: 0.2em 0.5em;
}
.step-text {
  font-size: clamp(1.15rem, 1.5vw, 1.6rem);
  line-height: 1.45;
  max-width: 58ch;
  margin: 1.5rem 0 0;
  text-wrap: pretty;
}
.step-text-small { font-size: clamp(1rem, 1.2vw, 1.25rem); color: var(--ink-muted); margin-top: 0.75rem; }
.step-source { font-size: 0.95rem; color: var(--ink-muted); margin: 1rem 0 0; }
.step-source a, .step-text a { color: var(--card-a); }

/* Builds: parts marked data-at="n" come in on the nth press */
#story [data-at] { transition: opacity 450ms ease; }
/* In the side text, the words come in just after the chart changes */
#story .step-side [data-at] { transition-delay: 250ms; }
#story .step[data-build="0"] [data-at="1"],
#story .step[data-build="0"] [data-at="2"],
#story .step[data-build="1"] [data-at="2"] { opacity: 0; }

/* Steps fade in (and rise a little) as they open */
@media (prefers-reduced-motion: no-preference) {
  #story .step.active { transition: opacity 350ms ease-out, translate 350ms ease-out; }
  @starting-style {
    #story .step.active { opacity: 0; translate: 0 0.75rem; }
  }
}

/* The data step: three big counts in a row, then the base the talk uses */
.stats { display: flex; gap: 4rem; font-size: 1.2rem; color: var(--ink-muted); }
.stat-number { display: block; font-size: clamp(2.4rem, 4.2vw, 3.8rem); font-weight: 800; font-stretch: 112%; color: var(--card-a); }
.stat-base {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  margin-top: 2rem;
  padding: 1rem 1.5rem;
  max-width: 52rem;
  border-left: 6px solid var(--card-a);
  background: rgb(38 57 138 / 0.07);
  font-size: clamp(1.1rem, 1.4vw, 1.45rem);
  line-height: 1.35;
}
.stat-base .stat-number { flex: none; }
.wall-record .stat-base { background: rgb(238 242 248 / 0.85); max-width: none; }
.wall-record { max-width: 60rem; }

/* Cover and wall notes sit lower, over the photos */
#story .step-cover { justify-content: center; padding: 0; }
#story .step-over-wall { justify-content: center; padding-top: 0; }
/* While the lens drops away the cover stays on screen (over the next step) so its title goes with it */
#story .step.leaving { display: flex; position: absolute; top: 0; left: 0; right: 0; pointer-events: none; }
#story .step-cover.leaving ~ .step.active { transition-delay: 300ms; }
#story .step-cover.leaving .cover-byline { opacity: 0; transition: opacity 150ms ease; }
.story-buttons { transition: opacity 300ms ease; }
body:has(.step-cover.leaving) .story-buttons { opacity: 0; transition: none; }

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
/* Opening: the corner rips open last, after the lens has landed and Start has come in (about 3.1s),
   so it doesn't compete with the title; each shape grows from the screen corner, then the label appears */
@media (prefers-reduced-motion: no-preference) {
  .backstage :is(.tear-hole, .tear-rim, .tear-shadow, .tear-flap) { animation: 700ms 3.3s cubic-bezier(0.5, 0, 0.2, 1) backwards; }
  .backstage .tear-hole { animation-name: hole-open; }
  .backstage .tear-rim { animation-name: rim-open; }
  .backstage .tear-shadow { animation-name: shadow-open; }
  .backstage .tear-flap { animation-name: flap-open; }
  .backstage span { animation: label-in 250ms 3.85s ease-out backwards; }
  @keyframes hole-open { from { d: path("M-40,-40 L-40,-40 L-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 L-40,-40 Z"); } }
  @keyframes rim-open { from { d: path("M-40,-40 L-40,-40 L-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 L-40,-40 Z"); } }
  @keyframes shadow-open { from { d: path("M-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40"); } }
  @keyframes flap-open { from { d: path("M-40,-40 C-40,-40 -40,-40 -40,-40 C-40,-40 -40,-40 -40,-40 Z"); } }
  @keyframes label-in { from { opacity: 0; } }
}

/* Who made it: a quiet line on the cover and on the last card */
.cover-byline {
  position: fixed;
  right: 1.25rem;
  bottom: 1rem;
  z-index: 2;
  margin: 0;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  background: rgb(255 255 255 / 0.85);
  color: var(--ink);
  font-size: 0.95rem;
  font-weight: 600;
}
.wall-note .wall-byline { font-size: 0.95rem; color: var(--ink-muted); margin-top: 1rem; }
.wall-note .call-to-action { font-weight: 700; padding: 0.6rem 0.9rem; border-left: 5px solid var(--card-a); background: rgb(38 57 138 / 0.08); }
/* Who made it and where the analysis is: a slim strip under the answer, for readers on their own */
.final-footer { max-width: 62rem; margin-top: 0.6rem; padding: 0.45rem 0.9rem; border-radius: 0.4rem; background: rgb(238 242 248 / 0.92); }
.final-footer p { margin: 0.1rem 0; max-width: none; font-size: 0.9rem; color: var(--ink-muted); }
.final-footer a { color: var(--card-a); }
.story-wall[data-mode="bright"] ~ .story-buttons .story-page { color: var(--ink); background: rgb(238 242 248 / 0.92); padding: 0.15rem 0.6rem; border-radius: 999px; }

/* Notes over the faded wall */
.wall-note { max-width: 50rem; }
.wall-note p, .wall-note li { font-size: clamp(1.3rem, 1.8vw, 1.85rem); line-height: 1.4; }
.wall-note ul { padding-left: 1.2em; margin: 0; }
.wall-note li + li { margin-top: 0.6rem; }
.wall-note .wall-links { font-size: 1rem; margin-top: 2rem; color: var(--ink-muted); }
.wall-note a { color: var(--card-a); }
/* The three layers, as numbered grade-card tags */
.layers { list-style: none; padding: 0; margin: 1.25rem 0 0; display: grid; gap: 0.6rem; }
.wall-note .layers li { display: flex; align-items: center; gap: 0.8rem; font-weight: 700; color: var(--card-a); margin: 0; }
.layers li span {
  display: inline-grid;
  place-items: center;
  width: 1.7em;
  height: 1.7em;
  border-radius: 0.3em;
  background: var(--card-a);
  color: #fff;
  font-weight: 900;
  font-size: 0.85em;
}
/* The answer sits on a paper card over the photos */
.step-final .wall-note {
  max-width: 62rem;
  background: var(--card-paper);
  padding: 1.5rem 2.25rem;
  border-radius: 0.5rem;
  box-shadow: 0 1.5rem 4rem rgb(0 0 0 / 0.45);
}
.step-final .wall-note p, .step-final .wall-note li { font-size: clamp(1.2rem, 1.7vw, 1.85rem); line-height: 1.35; }
.step-final .wall-note li + li { margin-top: 0.35rem; }
/* The site caps paragraphs and lists at 640px; the card is wider */
.step-final .wall-note :is(p, ul, li) { max-width: none; }
.step-final .wall-note p { margin: 0.9rem 0 0; }
#story .step-final h2 { font-size: clamp(1.6rem, 2.6vw, 2.7rem); margin-bottom: 0.9rem; }
.step-final .wall-note .wall-links { margin-top: 1rem; }
/* Over the bright photos the progress dashes need a backing */
.story-wall[data-mode="bright"] ~ .story-dashes { background: var(--card-paper); padding-inline: 0.75rem; border-radius: 0 0 0.4rem 0.4rem; }

/* Grading scale, colored like the A, B and C cards: the first visit, then the second */
.scale-rows { display: grid; gap: 0.9rem; max-width: 1100px; }
.scale-row { display: grid; grid-template-columns: 7.5rem 1fr; align-items: center; gap: 1rem; }
.scale-when { font-size: clamp(1rem, 1.3vw, 1.3rem); font-weight: 800; color: var(--card-a); text-align: right; }
.scale { display: grid; height: min(8.5rem, 16vh); grid-template-columns: minmax(0, 14fr) minmax(0, 26fr); }
.scale:has(.scale-b) { grid-template-columns: minmax(0, 14fr) minmax(0, 14fr) minmax(0, 12fr); }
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
.scale-none { flex: 26; background: #5c6270; }
.scale-band { font-size: clamp(1.05rem, 1.4vw, 1.5rem); line-height: 1.2; padding: 0.7rem 1rem; }
.scale-letter { font-size: min(3.6rem, 7vh); font-weight: 900; font-stretch: 125%; line-height: 1; }

/* ---- The charts, restyled for a projector (deck only) ---- */
/* One typeface, the deck's */
.step-chart :is(svg, div, span, p, button) { font-family: "Archivo", system-ui, sans-serif !important; }
.step-chart svg { overflow: visible; }
/* d3 axes and small notes set 10px or 11px, and a system font, on their groups: let them take the chart's */
.step-chart svg :is([font-size="10"], [font-size="11"]) { font-size: inherit; }
.step-chart svg [font-family] { font-family: inherit; }
/* Light-gray labels wash out on a projector: muted ink at least, full opacity */
.step-chart svg text:is([fill="#666" i], [fill="#555" i], [fill="#444" i], [fill="#888" i]) { fill: var(--ink-muted); }
.step-chart svg :is(text, tspan)[fill-opacity] { fill-opacity: 1; }
/* Tooltips and page controls are for the question pages: the slide's headline is the title */
.step-chart :is(.q1-buttons, .q1-title, .q2-back, .q3-controls) { display: none !important; }
.deck-chart-note { font-size: 16px; color: var(--ink-muted); margin: 0 0 8px; }
/* One A blue (the card's), one B green, one C orange in every chart */
.step-chart [fill="#2b59c3" i] { fill: var(--card-a); }
.step-chart [fill="#3a9d5d" i] { fill: var(--card-b); }
.step-chart [fill="#f29d38" i] { fill: var(--card-c); }
.step-chart :is(.q1-a, .q4-legend rect[fill="#2b59c3" i]) { fill: var(--card-a); background: var(--card-a); }
.step-chart .q1-b { fill: var(--card-b); background: var(--card-b); }
.step-chart .q1-c { fill: var(--card-c); background: var(--card-c); }
/* Anything that isn't a grade: ink against gray */
.step-chart { --color-accent: var(--ink); --theme-foreground-focus: var(--ink); }

/* First inspections that missed get no letter: two grays (as in the Sankey's left nodes), not the B and C card colors */
.deck-q1 .q1-b { fill: #9aa0ab; background: #9aa0ab; }
.deck-q1 .q1-c { fill: #5c6270; background: #5c6270; }
.deck-bars [fill="#3a9d5d" i] { fill: #9aa0ab; }
.deck-bars [fill="#f29d38" i] { fill: #5c6270; }

/* Q1: the brush overview strip is for exploring, not presenting */
.deck-q1 .q1-chart > svg:nth-of-type(2) { display: none; }
.deck-q1 .q1-chart, .deck-q1 .q1-legend { font-size: 15px; }
.deck-q1 .q1-chart svg text { font-size: 16px; }
.deck-q1 .q1-cutoff line { stroke: var(--ink); }
.deck-q1 .q1-cutoff text { fill: var(--ink); font-weight: 700; font-size: 15px; }
/* Build: on the second press the other bars dim and the counts at 13 and 14 come in */
.deck-q1 :is(.q1-cutoff text, path) { transition: opacity 450ms ease; }
#story .step[data-build="0"] .deck-q1 .q1-cutoff text:nth-of-type(n+2) { opacity: 0; }
#story .step[data-build="1"] .deck-q1 path:is(.q1-a, .q1-b, .q1-c):not(.deck-cliff) { opacity: 0.22; }
.deck-bracket text { font-size: 17px; font-weight: 800; }
.deck-bracket-a { color: var(--card-a); }
.deck-bracket-a text { fill: var(--card-a); }
.deck-bracket-rest { color: var(--ink-muted); }
.deck-bracket-rest text { fill: var(--ink-muted); }

/* Chains, grade cards */
.deck-dots svg { font-size: 16px !important; }
.deck-dots [fill="#9b8ec4" i] { fill: #6b7385; }

/* Chains, scores: the city row comes in on the second press */
.deck-bars svg { font-size: 15px !important; }
.deck-bars .q4-legend { font-size: 15px; }
.deck-bars svg > g:nth-of-type(4) { transition: opacity 450ms ease; }
#story .step[data-build="0"] .deck-bars svg > g:nth-of-type(4) { opacity: 0.12; }
/* The A bars recede so the misses (green and orange) carry the eye */
.deck-bars svg > g rect[fill="#2b59c3" i] { opacity: 0.3; }
.deck-bars .deck-miss-figure { font-size: 21px; }
.deck-bars svg > line { stroke: var(--ink); }

/* Second try */
.deck-flow svg { font-size: 16px !important; }
.deck-flow .deck-big-label { font-size: 22px; font-weight: 800; fill: var(--card-a); fill-opacity: 1; }
.deck-flow .deck-flow-note { font-size: 16px; font-weight: 600; fill: var(--ink); }
.deck-flow .deck-not-a { transition: opacity 450ms ease; }
#story .step[data-build="0"] .deck-flow path.deck-not-a { opacity: 0.15; }
#story .step[data-build="0"] .deck-flow g.deck-not-a, #story .step[data-build="0"] .deck-flow rect.deck-not-a { opacity: 0; }

/* Wait for the second try: the median line and its label are the second part */
.deck-wait svg { font-size: 16px !important; }
.deck-wait .deck-median { transition: opacity 450ms ease; font-weight: 700; }
#story .step[data-build="0"] .deck-wait .deck-median { opacity: 0; }
.deck-wait .deck-bar-label { font-size: 22px; font-weight: 800; fill: var(--ink); }

/* Violations: bigger labels (the chart is drawn 900 wide and shown at about 640) */
.deck-viol svg { font-size: 19px !important; }
.deck-viol .q5-legend { display: none; }  /* the share bar above says what red is */
.deck-share-bar { display: flex; height: 3.25rem; border-radius: 4px; overflow: hidden; margin-bottom: 8px; font-size: 20px; font-weight: 800; }
.deck-share-bar span { display: flex; align-items: center; padding: 0 0.9rem; white-space: nowrap; }
.deck-share-critical { color: #fff; background: repeating-linear-gradient(45deg, var(--critical) 0 5px, #e06a73 5px 7px); }
.deck-share-other { color: var(--ink); background: #9c8660; justify-content: flex-end; }
.deck-ranking { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; max-width: none; }
.deck-ranking li { display: grid; grid-template-columns: 18.5rem 1fr; gap: 10px; align-items: center; font-size: 17px; max-width: none; margin: 0; }
.deck-ranking-label { text-align: right; line-height: 1.15; }
.deck-ranking-bar { display: flex; align-items: center; height: 22px; }
.deck-ranking-bar > span:not(.deck-ranking-count) { height: 100%; }
.deck-ranking-critical { background: repeating-linear-gradient(45deg, var(--critical) 0 5px, #e06a73 5px 7px); }
.deck-ranking-other { background: #9c8660; }
.deck-ranking-count { padding-left: 8px; color: var(--ink-muted); font-variant-numeric: tabular-nums; font-size: 15px; }
.deck-viol pattern rect, .step-chart rect[fill="#d64550" i] { fill: var(--critical); }

/* Critical codes: gray dots first, then Critical in red, then the pest codes named */
.deck-scatter svg { font-size: 19px !important; }
.deck-scatter .q5-legend { font-size: 16px; font-weight: 600; color: var(--ink); }
.deck-scatter svg > text[fill] { fill: var(--ink); font-size: 21px; }
.deck-typical { stroke-width: 2.5; stroke-dasharray: 10 5; transition: opacity 450ms ease; }
.deck-typical-critical { stroke: var(--critical); }
.deck-typical-other { stroke: #9c8660; }
#story .step[data-build="0"] .deck-scatter .deck-typical { opacity: 0; }
/* Not Critical: a tan dark enough to survive a projector (about 3:1 on the paper) */
.deck-scatter circle[stroke="#a39887" i], .deck-scatter .q5-legend circle[stroke] { stroke: #9c8660; stroke-width: 2; }
.deck-scatter circle { transition: fill 450ms ease, stroke 450ms ease; }
#story .step[data-build="0"] .deck-scatter circle { fill: #c3c8d2; stroke: #fff; }
.deck-scatter .q5-legend { transition: opacity 450ms ease; }
.deck-scatter .q5-legend > span { transition: opacity 450ms ease; }
#story .step[data-build="0"] .deck-scatter .q5-legend > span:not(.deck-legend-line) { opacity: 0; }
.deck-legend-line { display: inline-flex; align-items: center; gap: 6px; }
.deck-pest-label { font-size: 19px; font-weight: 800; fill: var(--ink); paint-order: stroke; stroke: var(--card-paper); stroke-width: 5px; stroke-linejoin: round; transition: opacity 450ms ease; }
.deck-scatter circle.deck-pest { stroke: var(--ink); stroke-width: 2.5; }
#story .step:not([data-build="2"]) .deck-pest-label { opacity: 0; }
#story .step:not([data-build="2"]) .deck-scatter circle.deck-pest { stroke-width: 1.5; }
#story .step[data-build="1"] .deck-scatter circle.deck-pest { stroke: #fff; }

/* Pests */
.deck-pest .deck-legend text { fill: var(--ink); font-size: 17px; }
.deck-pest .deck-borough-name { font-size: 21px; }
.deck-callouts circle { fill: none; stroke: var(--ink); stroke-width: 3; }
.deck-callouts path { stroke: var(--ink); stroke-width: 2; }
.deck-callouts text { font-size: 22px; font-weight: 600; fill: var(--ink); paint-order: stroke; stroke: var(--card-paper); stroke-width: 6px; stroke-linejoin: round; }
.deck-callouts .deck-callout-value { font-weight: 800; }

/* Closures: neutral grays, not the C orange */
.deck-closed svg { font-size: 16px !important; }
.deck-closed .deck-key-figure { font-size: 21px; font-weight: 800; }
.deck-rate { display: flex; align-items: center; gap: 0.8rem; margin: 0 0 14px; padding: 0.4rem 0.8rem; border-left: 5px solid var(--card-a); background: rgb(38 57 138 / 0.07); font-size: 16px; line-height: 1.3; }
.deck-rate-number { font-size: 30px; font-weight: 800; font-stretch: 112%; color: var(--card-a); }
.deck-closed [fill="#3f9db2" i] { fill: #6b7385; }
.deck-closed [stroke="#c2640f" i] { stroke: #6b7385; }
.deck-closed [fill="#fbe8d4" i] { fill: #e3e6ec; }

/* Map legends are drawn small for the question pages */
.deck-map .q2-controls { zoom: 1.7; }

/* Boroughs (labeled) first; on the second press they fade out and the neighborhoods show */
.deck-map .q2-borough { transition: opacity 500ms ease; }
#story .step[data-build="1"] .deck-map .q2-borough { opacity: 0; pointer-events: none; }
/* The map keeps its neighborhoods hidden until a borough is zoomed: show them all */
#story .step[data-build="1"] .deck-map .q2-nta.q2-hidden { opacity: 1; pointer-events: auto; }
.deck-map .q2-gray-key { transition: opacity 450ms ease; }
#story .step[data-build="0"] .deck-map .q2-gray-key { opacity: 0; }
#story .step[data-build="1"] .deck-map .deck-borough-labels { opacity: 0.8; }
.deck-map-callouts { transition: opacity 450ms ease; }
#story .step[data-build="0"] .deck-map-callouts { opacity: 0; }
.deck-map .deck-callouts text { font-size: 17px; }
.deck-borough-labels text { paint-order: stroke; stroke: #fff; stroke-width: 4px; stroke-linejoin: round; fill: var(--ink); transition: opacity 450ms ease; }
.deck-borough-name { font-size: 17px; font-weight: 700; }
.deck-borough-share { font-size: 24px; font-weight: 800; }


/* Cuisines: one neutral box color (the sample size isn't the point here) and a heavy A cutoff */
.deck-cuisine .q3-box { fill: #c9cfdb; stroke: var(--ink); }
.deck-cuisine .q3-median { stroke: var(--ink); }
.deck-cuisine :is(.q3-number, .q3-column-header) { display: none; }
.deck-cuisine .q3-cutoff { stroke: var(--card-a); stroke-width: 2; }
.deck-cuisine .q3-cutoff-label { fill: var(--card-a); }
.deck-cuisine svg, .deck-cuisine svg text { font-size: 16px; }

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
  max-width: var(--stage);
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
.story-page { font-size: 1.05rem; font-weight: 700; color: var(--ink-muted); font-variant-numeric: tabular-nums; }
.chevron { width: 0.8em; height: 0.8em; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
/* Over the full-color photos the buttons need their own background to stay readable */
.story-wall:is([data-mode="full"], [data-mode="bright"]) ~ .story-buttons button { background: #fff; box-shadow: 0 0.3rem 1rem rgb(0 0 0 / 0.3); }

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
  .story-buttons.on-cover.returning button.story-next { animation-delay: 350ms; }
  @keyframes start-in { from { opacity: 0; transform: translateY(0.5rem); } }
}

@media (max-width: 700px) {
  .scale { height: 8rem; }
  .scale-band { font-size: 1.1rem; }
  .scale-letter { font-size: 3rem; }
  .stats { gap: 1.5rem; flex-wrap: wrap; }
  #story .step-split.active { grid-template-columns: minmax(0, 1fr); gap: 1rem; }
  #story .step { padding-bottom: 5rem; padding-inline: 1rem; }
  .step-chart { overflow: clip; }
  .lens-wrap { --d: 86vw; translate: none; }
  .story-buttons.on-cover button.story-next { translate: none; }
  .cover-byline { right: 50%; translate: 50% 0; bottom: 5.5rem; font-size: 0.8rem; white-space: nowrap; }
  #story .step-final { padding-bottom: 7rem; }
}

@media (prefers-reduced-motion: reduce) {
  .story-wall img { animation: none; }
  .story-wall { transition: none; animation: none; }
  #story .step, #story [data-at], .step-chart * { transition: none !important; }
}
</style>
