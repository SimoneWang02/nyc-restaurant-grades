import * as d3 from "npm:d3";

const fmt = d3.format(",");
const pct = d3.format(".1%");

// Flow from first-inspection band (left) to re-inspection outcome (right).
// Both sides use the same scale, so a flow is as wide where it leaves as where it arrives.
export function recoveryFlow(flow, {band, width, onSelect}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const bands = [
    {key: "14-27", label: "14–27", color: "#a28be0"},
    {key: "28+", label: "28+", color: "#5a2ea6"}
  ];
  const outcomes = [
    {key: "A at re-inspection", label: "A range (0–13) at re-inspection", color: "#2f6fba"},
    {key: "B range at re-inspection", label: "B range (14–27) at re-inspection", color: "#2e9150"},
    {key: "C range at re-inspection", label: "C range (28+) at re-inspection", color: "#dc9a12"},
    {key: "Re-inspected, no score", label: "Re-inspected, no score", color: "#7f7f7f"},
    {key: "Next cycle began, no re-inspection on file", label: "Next cycle began, none on file", color: "#8f8f8f"},
    {key: "No re-inspection on file, first inspection within 365 days of the end of follow-up", label: "None on file, recent first inspection", color: "#adadad"},
    {key: "No re-inspection on file, first inspection more than 365 days before the end of follow-up", label: "None on file, older first inspection", color: "#cbcbcb"}
  ];
  const count = (b, o) => flow.find((d) => d.first_band === b && d.outcome === o)?.count ?? 0;
  for (const b of bands) b.total = d3.sum(outcomes, (o) => count(b.key, o.key));
  for (const o of outcomes) o.total = d3.sum(bands, (b) => count(b.key, o.key));
  const shown = outcomes.filter((o) => o.total > 0);
  const total = d3.sum(bands, (b) => b.total);
  const selected = bands.find((b) => b.label === band);

  const w = Math.max(640, Math.min(width, 960));
  const h = 500, top = 40, left = 180, right = 280, nodeW = 14, gap = 16, bandGap = 28;
  const xL = left, xR = w - right - nodeW;
  const k = (h - top - 16 - gap * (shown.length - 1)) / total;   // pixels per first inspection

  let y = top;
  for (const o of shown) {
    o.y = y;
    y += o.total * k + gap;
  }
  y = top + (gap * (shown.length - 1) - bandGap) / 2;
  for (const b of bands) {
    b.y = y;
    y += b.total * k + bandGap;
  }

  // Flows leave each band in outcome order and arrive at each outcome 14–27 first
  const links = [];
  const leftNext = new Map(bands.map((b) => [b, b.y]));
  for (const b of bands) {
    for (const o of shown) {
      const n = count(b.key, o.key);
      if (!n) continue;
      links.push({b, o, n, y0: leftNext.get(b)});
      leftNext.set(b, leftNext.get(b) + n * k);
    }
  }
  const rightNext = new Map(shown.map((o) => [o, o.y]));
  for (const l of links) {
    l.y1 = rightNext.get(l.o);
    rightNext.set(l.o, l.y1 + l.n * k);
  }
  const ribbon = (l) => {
    const xa = xL + nodeW, xb = xR, xm = (xa + xb) / 2, t = l.n * k;
    return `M${xa},${l.y0}C${xm},${l.y0} ${xm},${l.y1} ${xb},${l.y1}` +
      `L${xb},${l.y1 + t}C${xm},${l.y1 + t} ${xm},${l.y0 + t} ${xa},${l.y0 + t}Z`;
  };

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  svg.append("text").attr("x", xL + nodeW).attr("y", 16).attr("text-anchor", "end").attr("font-weight", 600).text("First inspection");
  svg.append("text").attr("x", xR).attr("y", 16).attr("font-weight", 600).text("Re-inspection outcome");

  svg.append("g")
    .selectAll("path")
    .data(links)
    .join("path")
    .attr("d", ribbon)
    .attr("fill", (l) => l.b.color)
    .attr("fill-opacity", (l) => (!selected ? 0.45 : l.b === selected ? 0.75 : 0.08))
    .append("title")
    .text((l) => `${l.b.label} → ${l.o.label}: ${fmt(l.n)} first inspections, ${pct(l.n / l.b.total)} of the band`);

  svg.append("g")
    .selectAll("rect")
    .data(shown)
    .join("rect")
    .attr("x", xR)
    .attr("y", (o) => o.y)
    .attr("width", nodeW)
    .attr("height", (o) => Math.max(1, o.total * k))
    .attr("fill", (o) => o.color)
    .append("title")
    .text((o) => `${o.label}: ${fmt(o.total)} first inspections, ${pct(o.total / total)} of all`);

  // Spread the outcome labels so small nodes don't overlap
  let last = -Infinity;
  for (const o of shown) last = o.ly = Math.max(o.y + (o.total * k) / 2, last + 34);
  for (let i = shown.length - 1; i >= 0; i--) {
    shown[i].ly = Math.min(shown[i].ly, i === shown.length - 1 ? h - 17 : shown[i + 1].ly - 34);
  }
  const detail = (o) => selected
    ? `${fmt(count(selected.key, o.key))} · ${pct(count(selected.key, o.key) / selected.total)} of the ${selected.label} band`
    : `${fmt(o.total)} · 14–27: ${pct(count("14-27", o.key) / bands[0].total)} · 28+: ${pct(count("28+", o.key) / bands[1].total)}`;
  const labels = svg.append("g").selectAll("g").data(shown).join("g");
  labels.append("path")
    .attr("d", (o) => `M${xR + nodeW + 2},${o.y + (o.total * k) / 2}L${xR + nodeW + 8},${o.ly}`)
    .attr("stroke", "currentColor")
    .attr("stroke-opacity", 0.35);
  labels.append("text").attr("x", xR + nodeW + 12).attr("y", (o) => o.ly - 3).attr("font-weight", 600).text((o) => o.label);
  labels.append("text").attr("x", xR + nodeW + 12).attr("y", (o) => o.ly + 13).attr("fill-opacity", 0.8).text(detail);

  // Band nodes: click one to follow it, click it again to show both
  const bandNodes = svg.append("g")
    .selectAll("g")
    .data(bands)
    .join("g");
  // Bands are clickable only where a page passes onSelect (the Q7 page; not the presentation)
  if (onSelect) {
    bandNodes
      .style("cursor", "pointer")
      .on("click", (event, b) => onSelect(b === selected ? "Both bands" : b.label));
    bandNodes.append("title").text("Click to follow this band, click again to show both");
  }
  bandNodes.append("rect").attr("width", xL + nodeW).attr("y", (b) => b.y).attr("height", (b) => b.total * k).attr("fill", "transparent");
  bandNodes.append("rect")
    .attr("x", xL)
    .attr("y", (b) => b.y)
    .attr("width", nodeW)
    .attr("height", (b) => b.total * k)
    .attr("fill", (b) => b.color)
    .attr("stroke", (b) => (b === selected ? "currentColor" : null))
    .attr("stroke-width", 2);
  bandNodes.append("text")
    .attr("x", xL - 10)
    .attr("y", (b) => b.y + (b.total * k) / 2 - 4)
    .attr("text-anchor", "end")
    .attr("font-weight", (b) => (b === selected ? 800 : 600))
    .text((b) => `First score ${b.label}`);
  bandNodes.append("text")
    .attr("x", xL - 10)
    .attr("y", (b) => b.y + (b.total * k) / 2 + 12)
    .attr("text-anchor", "end")
    .text((b) => `${fmt(b.total)} first inspections`);

  return svg.node();
}

// Days to re-inspection for the selected band. Bars are shares of that band's re-inspections on
// one fixed axis, so switching bands changes the bars, the count and the median together.
export function waitHistogram(days, q7, {band, width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const groups = {
    "Both bands": {column: "count", label: "a first score of 14 or more", color: "#8e78d8", median: q7.median_days_to_reinspection},
    "14–27": {column: "count_14_27", label: "a first score of 14–27", color: "#a28be0", median: q7.median_days_14_27},
    "28+": {column: "count_28_plus", label: "a first score of 28+", color: "#5a2ea6", median: q7.median_days_28_plus}
  };
  const g = groups[band];
  const n = d3.sum(days, (d) => d[g.column]);
  const yMax = d3.max(Object.values(groups), (gr) => d3.max(days, (d) => d[gr.column] / d3.sum(days, (e) => e[gr.column])));

  const w = Math.max(560, Math.min(width, 960));
  const h = 360, m = {top: 64, right: 24, bottom: 46, left: 56};
  const x = d3.scaleLinear([0, 30 * days.length], [m.left, w - m.right]);
  const y = d3.scaleLinear([0, yMax], [h - m.bottom, m.top]).nice();

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif);");

  svg.append("text").attr("x", m.left).attr("y", 16).attr("font-weight", 600)
    .text(`Days to re-inspection: ${fmt(n)} re-inspections after ${g.label}`);

  svg.append("g")
    .attr("fill", g.color)
    .selectAll("rect")
    .data(days)
    .join("rect")
    .attr("x", (d, i) => x(i * 30) + 1)
    .attr("width", x(30) - x(0) - 2)
    .attr("y", (d) => y(d[g.column] / n))
    .attr("height", (d) => y(0) - y(d[g.column] / n))
    .append("title")
    .text((d) => `${d.days} days: ${fmt(d[g.column])} re-inspections, ${pct(d[g.column] / n)} of ${fmt(n)}`);

  // The guide's 30 days and the group's median
  const marks = [[30, "30 days: the guide's “typically within a month”", "5,4", 36], [g.median, `median ${g.median} days`, "2,3", 52]];
  for (const [day, text, dash, textY] of marks) {
    svg.append("line")
      .attr("x1", x(day))
      .attr("x2", x(day))
      .attr("y1", textY + 4)
      .attr("y2", h - m.bottom)
      .attr("stroke", "currentColor")
      .attr("stroke-dasharray", dash);
    svg.append("text").attr("x", x(day) + 5).attr("y", textY).text(text);
  }

  svg.append("g")
    .attr("transform", `translate(0,${h - m.bottom})`)
    .call(d3.axisBottom(x).tickValues(d3.range(0, 30 * days.length, 60)).tickFormat((v) => (v >= 360 ? "360+" : v)))
    .call((a) => a.append("text").attr("x", w - m.right).attr("y", 36).attr("fill", "currentColor").attr("text-anchor", "end")
      .text("days from the first inspection to the re-inspection (30-day bins) →"));
  svg.append("g")
    .attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5, "%"))
    .call((a) => a.select(".domain").remove())
    .call((a) => a.append("text").attr("transform", "rotate(-90)").attr("x", -(m.top + h - m.bottom) / 2).attr("y", -42).attr("fill", "currentColor")
      .attr("text-anchor", "middle").text("share of re-inspections"));

  return svg.node();
}
