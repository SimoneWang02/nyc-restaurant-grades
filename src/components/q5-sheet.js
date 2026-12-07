import * as d3 from "npm:d3";


// Q5 charts drawn like an inspector's sheet
// every code gets an icon for what it is about, the same in both charts



const critColor = "#d64550";
const notCritColor = "#cdbfa8";
// const paper = "#fffaf2";
// const handFont = `"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`;  // for the handwritten notes
const noteColor = "#777";  // the notes and their arrow, gray like the other labels



// what each code is about, the rest is "other"
const themeCodes = {
  pests: ["08A", "04L", "04N", "04M", "04K", "08C", "28-06", "08B", "04O"],
  hands: ["05D", "06A", "09E", "04C", "06B"],
  temperature: ["02G", "02B", "02H", "04J", "10E", "05F", "02C", "02A", "09B"],
  cleaning: ["10F", "06D", "06C", "10B", "10G", "06F", "06E", "09C", "10H", "10D", "10A", "05C", "10C"]
};
function theme(code) {
  for (const key in themeCodes) {
    if (themeCodes[key].includes(code)) return key;
  }
  return "other";
}

const themes = [
  {key: "pests", label: "Pests"},
  {key: "hands", label: "Hands"},
  {key: "temperature", label: "Temperature"},
  {key: "cleaning", label: "Cleaning"},
  {key: "other", label: "Other"}
];



// draw one icon around 0,0, about 16px big
function drawIcon(g, key, fill) {
  if (key === "pests") {
    // a bug: six legs, body and head
    g.append("path")
        .attr("d", "M0,-2 L-7,-6 M0,1 L-8,1 M0,4 L-7,8 M0,-2 L7,-6 M0,1 L8,1 M0,4 L7,8")
        .attr("stroke", fill).attr("stroke-width", 1.4).attr("stroke-linecap", "round");
    g.append("ellipse").attr("cy", 1.5).attr("rx", 4).attr("ry", 5.5).attr("fill", fill);
    g.append("circle").attr("cy", -5.5).attr("r", 2.6).attr("fill", fill);
  } else if (key === "hands") {
    // a hand: palm, four fingers and a thumb
    g.append("rect").attr("x", -5).attr("y", -1).attr("width", 10).attr("height", 8.5).attr("rx", 3).attr("fill", fill);
    g.append("rect").attr("x", -5).attr("y", -5).attr("width", 2.2).attr("height", 6).attr("rx", 1.1).attr("fill", fill);
    g.append("rect").attr("x", -2.4).attr("y", -7).attr("width", 2.2).attr("height", 8).attr("rx", 1.1).attr("fill", fill);
    g.append("rect").attr("x", 0.2).attr("y", -7.5).attr("width", 2.2).attr("height", 8.5).attr("rx", 1.1).attr("fill", fill);
    g.append("rect").attr("x", 2.8).attr("y", -6).attr("width", 2.2).attr("height", 7).attr("rx", 1.1).attr("fill", fill);
    g.append("rect").attr("x", -9).attr("y", 0).attr("width", 6).attr("height", 2.4).attr("rx", 1.2)
        .attr("transform", "rotate(35,-5,1)").attr("fill", fill);
  } else if (key === "temperature") {
    // a thermometer: stem and bulb
    g.append("rect").attr("x", -1.9).attr("y", -8).attr("width", 3.8).attr("height", 12).attr("rx", 1.9).attr("fill", fill);
    g.append("circle").attr("cy", 4.6).attr("r", 3.8).attr("fill", fill);
  } else if (key === "cleaning") {
    // a sparkle, like something just wiped
    g.append("path").attr("d", "M0,-8 L2,-2 L8,0 L2,2 L0,8 L-2,2 L-8,0 L-2,-2Z").attr("fill", fill);
  } else {
    g.append("circle").attr("r", 5).attr("fill", fill);
  }
}

// a small icon in a legend item or a button
function smallIcon(parent, key) {
  const svg = parent.append("svg").attr("width", 18).attr("height", 18).attr("viewBox", [-9, -9, 18, 18]);
  drawIcon(svg.append("g"), key, "#555");
}

const isCritical = d => d.critical >= d.not_critical;



// chart 1: the bars on a lined sheet, with the icon before each code
export function sheetBars(data, pageWidth) {
  const width = Math.max(pageWidth, 640);
  const marginLeft = 340;
  const rowHeight = 24;
  const height = data.length * rowHeight + 56;
  const fmt = d3.format(",");



  const x = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.citations)]).nice()
      .range([marginLeft, width - 70]);
  const y = d3.scaleBand()
      .domain(data.map(d => d.code))
      .range([44, height - 10])
      .padding(0.22);
  const short = text => text.length > 40 ? text.slice(0, 38) + "…" : text;



  // const container = d3.create("div").style("position", "relative");
  const container = d3.create("div").style("position", "relative").style("font", "12px var(--sans-serif)");  // legend and buttons in the page's sans font, like Q1
  const legend = container.append("div").attr("class", "q5-legend");
  legend.append("span").html(`<svg width="14" height="14"><rect width="14" height="14" fill="url(#q5-sheet-hatch)"/></svg> Critical`);
  legend.append("span").html(`<svg width="14" height="14"><rect width="14" height="14" fill="${notCritColor}"/></svg> Not Critical`);
  for (const t of themes) {
    const item = legend.append("span");
    smallIcon(item, t.key);
    item.append("span").text(t.label);
  }

  const svg = container.append("div").attr("class", "q5-scroll").append("svg")
      .attr("viewBox", [0, 0, width, height])
      .attr("role", "img")
      .attr("aria-label", "Bar chart of how often each violation code is cited. 10F, a Not Critical cleaning code, has by far the longest bar.")
      .style("width", "100%")
      .style("min-width", "640px")
      // .style("font", "12px sans-serif");
      .style("font", "12px var(--sans-serif)");
  const tip = container.append("div").attr("class", "q5-tip");



  // Critical is red with white stripes
  const hatch = svg.append("defs").append("pattern")
      .attr("id", "q5-sheet-hatch")
      .attr("width", 6).attr("height", 6)
      .attr("patternUnits", "userSpaceOnUse")
      .attr("patternTransform", "rotate(45)");
  hatch.append("rect").attr("width", 6).attr("height", 6).attr("fill", critColor);
  hatch.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 6).attr("stroke", "white").attr("stroke-width", 1.5);



  // the sheet: paper, a ruled line under each row and a red margin line
  // not drawn since Milestone 5, the chart uses the page background like the other pages
  // svg.append("rect").attr("width", width).attr("height", height).attr("rx", 6).attr("fill", paper);
  // svg.append("g").selectAll("line").data(data).join("line")
  //     .attr("x1", 0).attr("x2", width)
  //     .attr("y1", d => y(d.code) + y.step() - y.step() * y.padding() / 2)
  //     .attr("y2", d => y(d.code) + y.step() - y.step() * y.padding() / 2)
  //     .attr("stroke", "#ebe2d4");
  // svg.append("line").attr("x1", 28).attr("x2", 28).attr("y1", 0).attr("y2", height).attr("stroke", "#efb3b8");



  svg.append("g")
      .attr("transform", "translate(0,40)")
      .call(d3.axisTop(x).ticks(6).tickFormat(fmt))
      .call(g => g.select(".domain").remove())
      .call(g => g.selectAll("text").attr("fill", "#777"));
  svg.append("text")
      .attr("x", width - 70).attr("y", 12)
      .attr("text-anchor", "end").attr("fill", "#666")
      .text("Citations");



  // icon, code and short name on each line
  const rows = svg.append("g").selectAll("g").data(data).join("g")
      .attr("transform", d => `translate(0,${y(d.code) + y.bandwidth() / 2})`);
  rows.each(function(d) {
    // drawIcon(d3.select(this).append("g").attr("transform", "translate(46,0) scale(0.8)"), theme(d.code), "#6b6257");
    drawIcon(d3.select(this).append("g").attr("transform", "translate(46,0) scale(0.8)"), theme(d.code), "#666");
  });
  rows.append("text")
      .attr("x", 62)
      .attr("dy", "0.35em")
      .html(d => `<tspan font-weight="bold">${d.code}</tspan>  ${short(d.label)}`);



  // one bar per code: Critical first, then Not Critical
  const parts = [];
  for (const d of data) {
    parts.push({d, start: 0, end: d.critical, fill: "url(#q5-sheet-hatch)"});
    parts.push({d, start: d.critical, end: d.critical + d.not_critical, fill: notCritColor});
  }
  svg.append("g")
    .selectAll("rect").data(parts).join("rect")
      .attr("x", p => x(p.start))
      .attr("y", p => y(p.d.code))
      .attr("width", p => x(p.end) - x(p.start))
      .attr("height", y.bandwidth())
      .attr("fill", p => p.fill)
      .on("mouseenter", (event, p) => {
        const d = p.d;
        tip.style("opacity", 1).html(`<b>${d.code} ${d.label}</b><br>
          ${fmt(d.citations)} citations: ${fmt(d.critical)} Critical, ${fmt(d.not_critical)} Not Critical<br>
          In ${d.pct_inspections.toFixed(1)}% of inspections<br>
          <span class="q5-desc">${d.description}</span>`);
      })
      .on("mousemove", event => {
        const [px, py] = d3.pointer(event, container.node());
        tip.style("left", `${Math.min(px + 12, container.node().clientWidth - 310)}px`).style("top", `${py + 12}px`);
      })
      .on("mouseleave", () => tip.style("opacity", 0));

  svg.append("g")
    .selectAll("text").data(data).join("text")
      .attr("x", d => x(d.citations) + 5)
      .attr("y", d => y(d.code) + y.bandwidth() / 2)
      .attr("dy", "0.35em")
      .attr("fill", "#777")
      .text(d => fmt(d.citations));



  // a handwritten note on 10F, next to the shorter bars, with an arrow up to its bar
  const top = data[0];
  const noteX = x(top.citations * 0.6);
  const noteY = y(data[4].code) + 4;
  const endX = x(top.citations) - 20;
  const endY = y(top.code) + y.bandwidth() + 3;
  // svg.append("path")
  //     .attr("d", `M${noteX + 60},${noteY - 16} Q${endX - 10},${noteY - 30} ${endX},${endY}`)
  //     .attr("fill", "none").attr("stroke", "#2b59c3").attr("stroke-width", 1.4);
  // svg.append("path")
  //     .attr("d", `M${endX - 5},${endY + 6} L${endX},${endY} L${endX + 4},${endY + 7}`)
  //     .attr("fill", "none").attr("stroke", "#2b59c3").attr("stroke-width", 1.4);
  // svg.append("text")
  //     .attr("x", noteX).attr("y", noteY)
  //     .attr("fill", "#2b59c3").attr("font-family", handFont).attr("font-size", 15)
  //     .text("in over half of all inspections,");
  // svg.append("text")
  //     .attr("x", noteX).attr("y", noteY + 18)
  //     .attr("fill", "#2b59c3").attr("font-family", handFont).attr("font-size", 15)
  //     .text("and never Critical");

  // the same note in the page font and in gray
  svg.append("path")
      .attr("d", `M${noteX + 60},${noteY - 16} Q${endX - 10},${noteY - 30} ${endX},${endY}`)
      .attr("fill", "none").attr("stroke", noteColor).attr("stroke-width", 1.2);
  svg.append("path")
      .attr("d", `M${endX - 5},${endY + 6} L${endX},${endY} L${endX + 4},${endY + 7}`)
      .attr("fill", "none").attr("stroke", noteColor).attr("stroke-width", 1.2);
  svg.append("text")
      .attr("x", noteX).attr("y", noteY)
      .attr("fill", noteColor)
      .text("in over half of all inspections,");
  svg.append("text")
      .attr("x", noteX).attr("y", noteY + 16)
      .attr("fill", noteColor)
      .text("and never Critical");



  return container.node();
}



// chart 2: the scatter with icons, click a theme to see only its codes
export function iconScatter(data, cityMissed, pageWidth) {
  const width = Math.max(pageWidth, 640);
  const height = 540;
  const margin = {top: 24, right: 40, bottom: 56, left: 66};
  const labeled = ["10F", "08A", "02G", "06D", "10B", "02B", "04L", "04N", "04M", "05D", "04A", "10G"];
  const fmt = d3.format(",");



  const x = d3.scaleLog()
      .domain([0.2, 60])
      .range([margin.left, width - margin.right]);
  const y = d3.scaleLinear()
      .domain([0, 100])
      .range([height - margin.bottom, margin.top]);



  // const container = d3.create("div").style("position", "relative");
  const container = d3.create("div").style("position", "relative").style("font", "12px var(--sans-serif)");  // legend and buttons in the page's sans font, like Q1

  // theme buttons, they also work as the legend
  const bar = container.append("div").attr("class", "q5-themes");
  const options = [{key: "all", label: "All codes"}, ...themes];
  bar.selectAll("button").data(options).join("button")
      .attr("type", "button")
      .each(function(d) {
        if (d.key !== "all") smallIcon(d3.select(this), d.key);
        d3.select(this).append("span").text(d.label);
      })
      .on("click", (event, d) => pick(d.key));
  container.append("div").attr("class", "q5-legend").html(`
    <span><svg width="14" height="14"><rect width="14" height="14" rx="3" fill="${critColor}"/></svg> Critical</span>
    <span><svg width="14" height="14"><rect width="14" height="14" rx="3" fill="${notCritColor}"/></svg> Not Critical</span>`);

  const svg = container.append("div").attr("class", "q5-scroll").append("svg")
      .attr("viewBox", [0, 0, width, height])
      .attr("role", "img")
      .attr("aria-label", "Scatter plot of violation codes. Cockroaches, mice and hand washing are near the top, so most of their inspections missed an A. 10F is far right, just under the line for all inspections.")
      .style("width", "100%")
      .style("min-width", "640px")
      // .style("font", "12px sans-serif");
      .style("font", "12px var(--sans-serif)");
  const tip = container.append("div").attr("class", "q5-tip");



  // svg.append("rect").attr("width", width).attr("height", height).attr("rx", 6).attr("fill", paper);
  svg.append("g").selectAll("line").data(y.ticks(5)).join("line")
      .attr("x1", margin.left).attr("x2", width - margin.right)
      .attr("y1", d => y(d)).attr("y2", d => y(d))
      // .attr("stroke", "#ebe2d4");
      .style("stroke", "var(--theme-foreground-faintest)");
  svg.append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickValues([0.25, 0.5, 1, 2, 5, 10, 20, 50]).tickFormat(d => d + "%"));
  svg.append("text")
      .attr("x", (margin.left + width - margin.right) / 2).attr("y", height - 12)
      .attr("text-anchor", "middle").attr("fill", "#666")
      .text("Share of inspections with the code (log scale)");
  svg.append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).ticks(5).tickFormat(d => d + "%"));
  svg.append("text")
      .attr("transform", "rotate(-90)")
      .attr("x", -(height - margin.bottom + margin.top) / 2).attr("y", 16)
      .attr("text-anchor", "middle").attr("fill", "#666")
      .text("Inspections with the code that missed an A");



  svg.append("line")
      .attr("x1", margin.left).attr("x2", width - margin.right)
      .attr("y1", y(cityMissed)).attr("y2", y(cityMissed))
      .attr("stroke", "#3d3d3d").attr("stroke-dasharray", "6 4");
  svg.append("text")
      .attr("x", margin.left + 6).attr("y", y(cityMissed) - 6)
      .attr("fill", "#555")
      .text(`all inspections ${cityMissed.toFixed(1)}%`);



  // the icons, each on a light circle so they stay apart where they overlap
  const icons = svg.append("g").selectAll("g").data(data).join("g")
      .attr("transform", d => `translate(${x(d.pct_inspections)},${y(d.pct_missed_a)})`);
  // icons.append("circle").attr("r", 10).attr("fill", paper).attr("opacity", 0.7);
  icons.append("circle").attr("r", 10).style("fill", "var(--theme-background)").attr("opacity", 0.7);
  icons.each(function(d) {
    drawIcon(d3.select(this).append("g"), theme(d.code), isCritical(d) ? critColor : "#a89a84");
  });
  icons.on("mouseenter", (event, d) => {
        tip.style("opacity", 1).html(`<b>${d.code} ${d.label}</b><br>
          In ${d.pct_inspections.toFixed(1)}% of inspections, ${fmt(d.citations)} citations<br>
          ${d.pct_missed_a.toFixed(1)}% of them missed an A<br>
          ${fmt(d.critical)} Critical, ${fmt(d.not_critical)} Not Critical`);
      })
      .on("mousemove", event => {
        const [px, py] = d3.pointer(event, container.node());
        tip.style("left", `${Math.min(px + 12, container.node().clientWidth - 310)}px`).style("top", `${py + 12}px`);
      })
      .on("mouseleave", () => tip.style("opacity", 0));

  const codeLabels = svg.append("g").selectAll("text").data(data).join("text")
      .attr("x", d => x(d.pct_inspections) + 11)
      .attr("y", d => y(d.pct_missed_a))
      .attr("dy", d => d.code === "05D" ? "1.2em" : "0.35em")  // 05D sits right next to 04M
      .attr("font-size", 11)
      .text(d => d.code);



  // handwritten notes next to 10F and 04M
  const note = (code, lines, dx, dy) => {
    const d = data.find(d => d.code === code);
    const t = svg.append("text")
        .attr("class", "q5-note")
        .attr("x", x(d.pct_inspections) + dx).attr("y", y(d.pct_missed_a) + dy)
        // .attr("text-anchor", "end").attr("fill", "#2b59c3")
        // .attr("font-family", handFont).attr("font-size", 14);
        .attr("text-anchor", "end").attr("fill", noteColor);
    lines.forEach((line, i) => t.append("tspan").attr("x", x(d.pct_inspections) + dx).attr("dy", i ? "1.1em" : 0).text(line));
  };
  note("10F", ["the most cited code,", "about as bad as average"], 28, 30);
  note("04M", ["cockroaches and no place to wash hands:", "most of these miss an A"], -16, -30);



  // a theme fades the other icons and labels all of its own codes
  function pick(key) {
    bar.selectAll("button").classed("on", d => d.key === key).attr("aria-pressed", d => d.key === key);
    const inTheme = d => key === "all" || theme(d.code) === key;
    icons.transition().duration(300).attr("opacity", d => inTheme(d) ? 1 : 0.12);
    codeLabels.transition().duration(300)
        .attr("opacity", d => key === "all" ? (labeled.includes(d.code) ? 1 : 0) : inTheme(d) ? 1 : 0);
    svg.selectAll(".q5-note").transition().duration(300).attr("opacity", key === "all" ? 1 : 0);
    icons.filter(inTheme).raise();
  }



  pick("all");
  return container.node();
}



// chart 3: be the inspector, click violations and the score adds up
const gradeColor = {A: "#2b59c3", B: "#3a9d5d", C: "#f29d38"};  // the same colors as the Q4 cards
const gradeOf = score => score <= 13 ? "A" : score <= 27 ? "B" : "C";
// shorter names for the long labels, so each button fits on one line
const shortLabel = {
  "08A": "Pest entry or harborage",
  "06D": "Food surface cleaning",
  "06C": "Food not protected",
  "04N": "Flies or other pests",
  "10G": "Tableware washing",
  "04A": "Certificate missing",
  "06E": "Sanitized utensil storage",
  "04H": "Food contamination",
  "08C": "Pesticide misused",
  "06A": "Worker not clean"
};

export function inspectorSheet(codes, points, scores, pageWidth) {
  const total = d3.sum(scores, d => d.count);
  const atLeast = s => d3.sum(scores.filter(d => d.score >= s), d => d.count) / total * 100;
  let running = 0;
  const median = scores.find(d => (running += d.count) >= total / 2).score;



  // the 18 most cited codes, each one counted at its lowest points
  const byCode = new Map(points.map(d => [d.code, d]));
  const list = codes.filter(d => byCode.has(d.code)).slice(0, 18).map(d => {
    const p = byCode.get(d.code);
    return {
      code: d.code,
      label: shortLabel[d.code] || d.label,
      description: d.description,
      critical: p.category === "Critical",
      points: d3.min([p.level_1, p.level_2, p.level_3, p.level_4, p.level_5])
    };
  });
  const picked = new Set();
  const revealed = new Set();  // a violation shows its points only after you pick it once

  // three small goals, each one is checked when the sheet matches it
  const missions = [
    {text: "Hit exactly 13, the most points that still keep the A", check: (score, n) => score === 13},
    {text: "Lose the A with only two violations", check: (score, n) => n === 2 && score >= 14},
    {text: "Keep the A with four violations", check: (score, n) => n === 4 && score <= 13}
  ];
  const done = new Set();



  const container = d3.create("div")
      .attr("class", "q5-inspector")
      .classed("wide", pageWidth >= 640)
      .style("font", "12px var(--sans-serif)");

  const missionBox = container.append("div").attr("class", "q5-missions");
  missionBox.append("div").attr("class", "q5-label").text("Missions");
  const missionItems = missionBox.append("div").attr("class", "q5-mission-list")
    .selectAll("div").data(missions).join("div")
      .attr("class", "q5-mission");
  missionItems.append("span").attr("class", "q5-check");
  missionItems.append("span").text(d => d.text);
  const missionNote = missionBox.append("div").attr("class", "q5-mission-note");

  const left = container.append("div");
  const right = container.append("div").attr("class", "q5-result");

  left.append("div").attr("class", "q5-legend").html(`
    <span><svg width="14" height="14"><rect width="14" height="14" rx="3" fill="${critColor}"/></svg> Critical</span>
    <span><svg width="14" height="14"><rect width="14" height="14" rx="3" fill="#a89a84"/></svg> Not Critical</span>
    <span>? the points, shown once you pick it</span>`);
  const buttons = left.append("div").attr("class", "q5-pick")
    .selectAll("button").data(list).join("button")
      .attr("type", "button")
      .attr("aria-pressed", false)
      .attr("title", d => d.description)
      .each(function(d) {
        const b = d3.select(this);
        const icon = b.append("svg").attr("width", 18).attr("height", 18).attr("viewBox", [-9, -9, 18, 18]);
        drawIcon(icon.append("g"), theme(d.code), d.critical ? critColor : "#a89a84");
        b.append("b").text(d.code);
        b.append("span").attr("class", "q5-name").text(d.label);
        b.append("span").attr("class", "q5-pts");
      })
      .on("click", (event, d) => {
        if (picked.has(d.code)) picked.delete(d.code);
        else picked.add(d.code);
        if (!revealed.has(d.code)) {
          revealed.add(d.code);
          d3.select(event.currentTarget).select(".q5-pts").classed("q5-new", true);  // the class plays a small pop
        }
        update();
      });



  // the score and the grade card
  const top = right.append("div").attr("class", "q5-top");
  const scoreBox = top.append("div");
  scoreBox.append("div").attr("class", "q5-label").text("Score");
  const num = scoreBox.append("div").attr("class", "q5-num").text(0);
  const count = scoreBox.append("div").attr("class", "q5-count");

  const cardSvg = top.append("svg")
      .attr("width", 84).attr("height", 100)
      .attr("role", "img");
  const card = cardSvg.append("g").attr("transform", "translate(42,50) scale(1,1)");
  const cardRect = card.append("rect")
      .attr("x", -38).attr("y", -46).attr("width", 76).attr("height", 92).attr("rx", 8);
  card.append("text")
      .attr("y", -28).attr("text-anchor", "middle")
      .attr("fill", "white").attr("font-size", 10).attr("letter-spacing", 1.5)
      .text("GRADE");
  const cardLetter = card.append("text")
      .attr("y", 26).attr("text-anchor", "middle")
      .attr("fill", "white").attr("font-size", 58).attr("font-weight", 700);



  // a bar from 0 to 60 with the A, B and C ranges
  const w = 320, h = 62;
  const x = d3.scaleLinear().domain([0, 60]).range([10, w - 14]).clamp(true);
  const bar = right.append("svg")
      .attr("viewBox", [0, 0, w, h])
      .style("width", "100%").style("max-width", "420px");
  const bands = [{g: "A", from: 0, to: 13.5}, {g: "B", from: 13.5, to: 27.5}, {g: "C", from: 27.5, to: 60}];
  bar.selectAll("rect").data(bands).join("rect")
      .attr("x", d => x(d.from)).attr("width", d => x(d.to) - x(d.from))
      .attr("y", 14).attr("height", 16)
      .attr("fill", d => gradeColor[d.g]).attr("opacity", 0.25);
  bar.selectAll(".q5-band").data(bands).join("text")
      .attr("class", "q5-band")
      .attr("x", d => (x(d.from) + x(d.to)) / 2).attr("y", 26)
      .attr("text-anchor", "middle").attr("font-weight", 700)
      .attr("fill", d => gradeColor[d.g])
      .text(d => d.g);
  bar.selectAll(".q5-tick").data([0, 13, 27, 60]).join("text")
      .attr("class", "q5-tick")
      .attr("x", d => x(d)).attr("y", 44)
      .attr("text-anchor", "middle").attr("fill", "#666")
      .text(d => d === 60 ? "60+" : d);
  bar.append("line")
      .attr("x1", x(median)).attr("x2", x(median))
      .attr("y1", 10).attr("y2", 34)
      .attr("stroke", "#3d3d3d").attr("stroke-dasharray", "3 2");
  bar.append("text")
      .attr("x", x(median)).attr("y", 58)
      .attr("text-anchor", "middle").attr("fill", "#555")
      .text(`city median ${median}`);
  const marker = bar.append("path")
      .attr("d", "M0,0 L-6,-9 L6,-9Z")
      .attr("transform", `translate(${x(0)},13)`)
      .attr("fill", "currentColor");

  const verdict = right.append("p").attr("class", "q5-verdict");
  const share = right.append("p").attr("class", "q5-share");
  const resets = right.append("div");
  // the button that only cleared the picks, Restart below does it all
  // resets.append("button")
  //     .attr("type", "button").attr("class", "q5-reset")
  //     .text("Clear the sheet")
  //     .on("click", () => { picked.clear(); update(); });
  resets.append("button")
      .attr("type", "button").attr("class", "q5-reset")
      // .text("New game")
      .text("Restart")
      .on("click", () => {
        picked.clear();
        revealed.clear();
        done.clear();
        buttons.select(".q5-pts").classed("q5-new", false);
        update();
      });



  // turn the card halfway, change the letter, turn it back
  let shown = null;
  function paintCard(grade) {
    cardRect.attr("fill", gradeColor[grade]);
    cardLetter.text(grade);
    cardSvg.attr("aria-label", `Grade card ${grade}`);
  }
  function flipCard(grade) {
    shown = grade;
    card.transition().duration(140)
        .attr("transform", "translate(42,50) scale(0.01,1)")
      .on("end", () => {
        paintCard(grade);
        card.transition().duration(140).attr("transform", "translate(42,50) scale(1,1)");
      });
  }



  function update() {
    const chosen = list.filter(d => picked.has(d.code));
    const score = d3.sum(chosen, d => d.points);
    const grade = gradeOf(score);
    const nCrit = chosen.filter(d => d.critical).length;

    buttons.attr("aria-pressed", d => picked.has(d.code));
    buttons.select(".q5-pts").text(d => revealed.has(d.code) ? `+${d.points}` : "?");

    missions.forEach((m, i) => { if (m.check(score, chosen.length)) done.add(i); });
    missionItems.classed("done", (d, i) => done.has(i));
    missionItems.select(".q5-check").text((d, i) => done.has(i) ? "✓" : "");
    // missionNote.text(done.size === missions.length
    //   ? "All three done! Critical violations start at 5 points, most others at 2, and 14 points is enough to lose the A."
    //   : `${done.size} of ${missions.length} done`);
    missionNote.text(`${done.size} of ${missions.length} done`);
    num.style("color", gradeColor[grade])
      .transition().duration(400)
        .tween("text", function() {
          const i = d3.interpolateRound(+this.textContent, score);
          return t => this.textContent = i(t);
        });
    count.text(chosen.length === 0 ? "no violations yet"
      : `${chosen.length} violation${chosen.length > 1 ? "s" : ""}, ${nCrit} Critical`);
    marker.style("color", gradeColor[grade])
      .transition().duration(400)
        .attr("transform", `translate(${x(score)},13)`);
    if (grade !== shown) flipCard(grade);

    if (grade === "A") {
      verdict.html(score === 0
        ? "A clean sheet. The restaurant gets its A card today."
        : `${14 - score} more point${14 - score === 1 ? "" : "s"} and the A is gone. For now the restaurant gets its A card today.`);
    } else {
      verdict.html(`No grade today. The inspector comes back for a re-inspection, and a score like this there means a <b style="color:${gradeColor[grade]}">${grade}</b>.`);
    }
    share.text(score === 0
      ? `Only ${(scores[0].count / total * 100).toFixed(1)}% of real first inspections ended with 0 points.`
      : `${atLeast(score).toFixed(0)}% of real first inspections scored ${score} or more.`);
  }



  paintCard("A");
  shown = "A";
  update();
  return container.node();
}
