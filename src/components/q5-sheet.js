import * as d3 from "npm:d3";


// Q5 charts drawn like an inspector's sheet
// every code gets an icon for what it is about, the same in both charts



const critColor = "#d64550";
const notCritColor = "#cdbfa8";
const paper = "#fffaf2";
const handFont = `"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive`;  // for the handwritten notes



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



  const container = d3.create("div").style("position", "relative");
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
      .style("font", "12px sans-serif");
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
  svg.append("rect").attr("width", width).attr("height", height).attr("rx", 6).attr("fill", paper);
  svg.append("g").selectAll("line").data(data).join("line")
      .attr("x1", 0).attr("x2", width)
      .attr("y1", d => y(d.code) + y.step() - y.step() * y.padding() / 2)
      .attr("y2", d => y(d.code) + y.step() - y.step() * y.padding() / 2)
      .attr("stroke", "#ebe2d4");
  svg.append("line").attr("x1", 28).attr("x2", 28).attr("y1", 0).attr("y2", height).attr("stroke", "#efb3b8");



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
    drawIcon(d3.select(this).append("g").attr("transform", "translate(46,0) scale(0.8)"), theme(d.code), "#6b6257");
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
  svg.append("path")
      .attr("d", `M${noteX + 60},${noteY - 16} Q${endX - 10},${noteY - 30} ${endX},${endY}`)
      .attr("fill", "none").attr("stroke", "#2b59c3").attr("stroke-width", 1.4);
  svg.append("path")
      .attr("d", `M${endX - 5},${endY + 6} L${endX},${endY} L${endX + 4},${endY + 7}`)
      .attr("fill", "none").attr("stroke", "#2b59c3").attr("stroke-width", 1.4);
  svg.append("text")
      .attr("x", noteX).attr("y", noteY)
      .attr("fill", "#2b59c3").attr("font-family", handFont).attr("font-size", 15)
      .text("in over half of all inspections,");
  svg.append("text")
      .attr("x", noteX).attr("y", noteY + 18)
      .attr("fill", "#2b59c3").attr("font-family", handFont).attr("font-size", 15)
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



  const container = d3.create("div").style("position", "relative");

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
      .style("font", "12px sans-serif");
  const tip = container.append("div").attr("class", "q5-tip");



  svg.append("rect").attr("width", width).attr("height", height).attr("rx", 6).attr("fill", paper);
  svg.append("g").selectAll("line").data(y.ticks(5)).join("line")
      .attr("x1", margin.left).attr("x2", width - margin.right)
      .attr("y1", d => y(d)).attr("y2", d => y(d))
      .attr("stroke", "#ebe2d4");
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
  icons.append("circle").attr("r", 10).attr("fill", paper).attr("opacity", 0.7);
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
        .attr("text-anchor", "end").attr("fill", "#2b59c3")
        .attr("font-family", handFont).attr("font-size", 14);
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
