import * as d3 from "npm:d3";

// Grade-card colors, shared with Q4: A blue, B green, C orange
const gradeColor = {A: "#2b59c3", B: "#3a9d5d", C: "#f29d38"};

// One bar for every first inspection in the window, split by how its cycle ended.
// The bracket above marks the cycles that reached the A range, the one below the first
// inspections that missed it (the ones the flow chart follows).
export function cycleOverview(flow, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const sum = (outcome, bands = ["14-27", "28+"]) =>
    d3.sum(flow.filter((d) => bands.includes(d.first_band) && d.outcome === outcome), (d) => d.count);
  const all = d3.sum(flow, (d) => d.count);
  const missed = d3.sum(flow.filter((d) => d.first_band === "14-27" || d.first_band === "28+"), (d) => d.count);
  const id = `q7-hatch-${Math.random().toString(36).slice(2)}`;
  const parts = [
    {label: "A at the first inspection", n: sum("A at first inspection", ["0-13"]), fill: gradeColor.A},
    {label: "A range at the re-inspection", n: sum("A at re-inspection"), fill: `url(#${id})`, stroke: gradeColor.A},
    {label: "B range at the re-inspection", n: sum("B range at re-inspection"), fill: gradeColor.B},
    {label: "C range at the re-inspection", n: sum("C range at re-inspection"), fill: gradeColor.C}
  ];
  parts.push({label: "No scored re-inspection on file", n: missed - d3.sum(parts.slice(1), (p) => p.n), fill: "#c4c4c4"});
  let start = 0;
  for (const p of parts) {
    p.x0 = start;
    start += p.n;
  }
  const reachedA = parts[0].n + parts[1].n;

  const w = Math.max(560, Math.min(width, 960));
  const barY = 38, barH = 36, legendY = 132;
  const x = d3.scaleLinear([0, all], [0, w]);

  // Legend items wrap into rows
  let lx = 0, ly = legendY;
  for (const p of parts) {
    p.text = `${p.label}: ${fmt(p.n)} (${pct(p.n / all)})`;
    const itemW = 20 + p.text.length * 6.4 + 28;
    if (lx > 0 && lx + itemW > w) {
      lx = 0;
      ly += 22;
    }
    p.lx = lx;
    p.ly = ly;
    lx += itemW;
  }
  const h = ly + 10;

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  // Hatch for the A's earned only at the re-inspection (Q8 uses hatching for "needed another try" too)
  const pattern = svg.append("defs").append("pattern")
    .attr("id", id)
    .attr("width", 6)
    .attr("height", 6)
    .attr("patternUnits", "userSpaceOnUse")
    .attr("patternTransform", "rotate(45)");
  pattern.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#cbd7f3");
  pattern.append("line").attr("y2", 6).attr("stroke", gradeColor.A).attr("stroke-width", 3);

  // A square bracket from x0 to x1 at height y, with its ends pointing toward the bar
  const bracket = (x0, x1, y, toward) => svg.append("path")
    .attr("d", `M${x0 + 1},${y + toward * 6}V${y}H${x1 - 1}V${y + toward * 6}`)
    .attr("fill", "none")
    .attr("stroke", "currentColor")
    .attr("stroke-opacity", 0.6);

  bracket(x(0), x(reachedA), barY - 10, 1);
  svg.append("text").attr("x", x(0)).attr("y", barY - 16).attr("font-weight", 600)
    .text(`Reached the A range: ${fmt(reachedA)} (${pct(reachedA / all)}), and ${pct(parts[1].n / reachedA)} of these only at the re-inspection`);

  svg.append("g")
    .selectAll("rect")
    .data(parts)
    .join("rect")
    .attr("x", (p) => x(p.x0))
    .attr("y", barY)
    .attr("width", (p) => Math.max(0, x(p.n) - x(0)))
    .attr("height", barH)
    .attr("fill", (p) => p.fill)
    .attr("stroke", "var(--theme-background)")
    .append("title")
    .text((p) => `${p.label}: ${fmt(p.n)} first inspections, ${pct(p.n / all)} of ${fmt(all)}`);

  bracket(x(parts[1].x0), x(parts[1].x0 + missed), barY + barH + 10, -1);
  svg.append("text").attr("x", x(parts[1].x0 + missed)).attr("y", barY + barH + 30).attr("text-anchor", "end").attr("font-weight", 600)
    .text(`Missed the A at the first inspection: ${fmt(missed)} (${pct(missed / all)}), followed in the next chart`);

  const legend = svg.append("g")
    .selectAll("g")
    .data(parts)
    .join("g")
    .attr("transform", (p) => `translate(${p.lx},${p.ly})`);
  legend.append("rect").attr("y", -11).attr("width", 14).attr("height", 14).attr("fill", (p) => p.fill).attr("stroke", (p) => p.stroke ?? null);
  legend.append("text").attr("x", 20).text((p) => p.text);

  return svg.node();
}

// Flow from the first-inspection band (left) to the re-inspection result (right).
// Both sides use one scale, so a flow is as wide where it leaves as where it arrives.
// Flows take their outcome's color. basis "scored" keeps only first inspections with a scored re-inspection.
export function recoveryFlow(flow, {band, basis, width, onSelect}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const scoredOnly = basis === "scored";
  const bands = [
    {key: "14-27", label: "14–27", fill: "#9aa0ab"},
    {key: "28+", label: "28+", fill: "#5c6270"}
  ];
  const outcomes = [
    {key: "A at re-inspection", label: "A range (0–13)", color: gradeColor.A, scored: true},
    {key: "B range at re-inspection", label: "B range (14–27)", color: gradeColor.B, scored: true},
    {key: "C range at re-inspection", label: "C range (28+)", color: gradeColor.C, scored: true},
    {key: "Re-inspected, no score", label: "Re-inspected, no score", color: "#8f8f8f"},
    {key: "Next cycle began, no re-inspection on file", label: "Next cycle began first", color: "#a3a3a3"},
    {key: "No re-inspection on file, first inspection within 365 days of the end of follow-up", label: "Recent first inspection (last 365 days)", color: "#bdbdbd"},
    {key: "No re-inspection on file, first inspection more than 365 days before the end of follow-up", label: "Older first inspection", color: "#d4d4d4"}
  ];
  const count = (b, o) => flow.find((d) => d.first_band === b.key && d.outcome === o.key)?.count ?? 0;
  const used = outcomes.filter((o) => o.scored || !scoredOnly);
  for (const b of bands) b.total = d3.sum(used, (o) => count(b, o));
  for (const o of used) o.total = d3.sum(bands, (b) => count(b, o));
  const shown = used.filter((o) => o.total > 0);
  const total = d3.sum(bands, (b) => b.total);
  const selected = bands.find((b) => b.label === band);
  const firstGray = shown.find((o) => !o.scored);

  const w = Math.max(640, Math.min(width, 960));
  const h = 540, top = 62, bottom = 14, left = 200, right = 290, nodeW = 14, gap = 14, bandGap = 28;
  const groupGap = firstGray ? 46 : 0;   // room for the heading of the gray group
  const xL = left, xR = w - right - nodeW;
  const k = (h - top - bottom - gap * (shown.length - 1) - groupGap) / total;   // pixels per first inspection

  let y = top;
  for (const o of shown) {
    if (o === firstGray) y += groupGap;
    o.y = y;
    o.h = o.total * k;
    y += o.h + gap;
  }
  y = top + (h - top - bottom - (total * k + bandGap)) / 2;
  for (const b of bands) {
    b.y = y;
    b.h = b.total * k;
    y += b.h + bandGap;
  }

  // Flows leave each band in outcome order and arrive at each outcome 14–27 first
  const links = [];
  for (const b of bands) {
    let y0 = b.y;
    for (const o of shown) {
      const n = count(b, o);
      if (!n) continue;
      links.push({b, o, n, y0});
      y0 += n * k;
    }
  }
  const arrive = new Map(shown.map((o) => [o, o.y]));
  for (const l of links) {
    l.y1 = arrive.get(l.o);
    arrive.set(l.o, l.y1 + l.n * k);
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

  // Column headings, and the denominator in use
  svg.append("text").attr("x", xL + nodeW).attr("y", 16).attr("text-anchor", "end").attr("font-weight", 600).text("First inspection");
  svg.append("text").attr("x", xR).attr("y", 16).attr("font-weight", 600).text("Re-inspection result");
  svg.append("text").attr("x", (xL + nodeW + xR) / 2).attr("y", 40).attr("text-anchor", "middle").attr("fill-opacity", 0.75)
    .text(scoredOnly ? `Shares of the ${fmt(total)} with a scored re-inspection` : `Shares of all ${fmt(total)} first inspections that missed the A`);

  svg.append("g")
    .selectAll("path")
    .data(links)
    .join("path")
    .attr("d", ribbon)
    .attr("fill", (l) => l.o.color)
    .attr("fill-opacity", (l) => (!selected ? 0.5 : l.b === selected ? 0.85 : 0.1))
    .append("title")
    .text((l) => `First score ${l.b.label} → ${l.o.label}: ${fmt(l.n)} first inspections, ${pct(l.n / l.b.total)} of the band`);

  svg.append("g")
    .selectAll("rect")
    .data(shown)
    .join("rect")
    .attr("x", xR)
    .attr("y", (o) => o.y)
    .attr("width", nodeW)
    .attr("height", (o) => Math.max(1, o.h))
    .attr("fill", (o) => o.color)
    .append("title")
    .text((o) => `${o.label}: ${fmt(o.total)} first inspections, ${pct(o.total / total)} of ${fmt(total)}`);

  if (firstGray) {
    svg.append("text").attr("x", xR).attr("y", firstGray.y - 32).attr("font-weight", 600).text("No scored re-inspection on file");
    svg.append("text").attr("x", xR).attr("y", firstGray.y - 17).attr("fill-opacity", 0.7).attr("font-style", "italic")
      .text("labels name a rule, not a known outcome");
  }

  // Spread the outcome labels so small nodes don't overlap, and keep gray labels below their heading
  const minGap = 32;
  let last = -Infinity;
  for (const o of shown) {
    const floor = o === firstGray ? Math.max(last + minGap, o.y + 12) : last + minGap;
    last = o.ly = Math.max(o.y + o.h / 2, floor);
  }
  for (let i = shown.length - 1; i >= 0; i--) {
    shown[i].ly = Math.min(shown[i].ly, i === shown.length - 1 ? h - 18 : shown[i + 1].ly - minGap);
  }
  const detail = (o) => selected
    ? `${fmt(count(selected, o))} · ${pct(count(selected, o) / selected.total)} of the ${selected.label} band`
    : `${fmt(o.total)} · 14–27: ${pct(count(bands[0], o) / bands[0].total)} · 28+: ${pct(count(bands[1], o) / bands[1].total)}`;
  const labels = svg.append("g").selectAll("g").data(shown).join("g");
  labels.append("path")
    .attr("d", (o) => `M${xR + nodeW + 2},${o.y + o.h / 2}L${xR + nodeW + 8},${o.ly}`)
    .attr("stroke", "currentColor")
    .attr("stroke-opacity", 0.35);
  labels.append("text").attr("x", xR + nodeW + 12).attr("y", (o) => o.ly - 3).attr("font-weight", 600).text((o) => o.label);
  labels.append("text").attr("x", xR + nodeW + 12).attr("y", (o) => o.ly + 13).attr("fill-opacity", 0.8).text(detail);

  // Band nodes: click (or Enter) to follow one, again to show both
  const bandNodes = svg.append("g")
    .selectAll("g")
    .data(bands)
    .join("g");
  // Bands are clickable only where a page passes onSelect (the Q7 page; not the presentation)
  if (onSelect) {
    const toggle = (b) => onSelect(b === selected ? "Both bands" : b.label);
    bandNodes
      .attr("tabindex", 0)
      .attr("role", "button")
      .attr("aria-label", (b) => `Follow first score ${b.label}`)
      .style("cursor", "pointer")
      .on("click", (event, b) => toggle(b))
      .on("keydown", (event, b) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle(b);
        }
      });
    bandNodes.append("title").text("Click to follow this band, click again to show both");
  }
  bandNodes.append("rect").attr("width", xL + nodeW).attr("y", (b) => b.y).attr("height", (b) => b.h).attr("fill", "transparent");
  bandNodes.append("rect")
    .attr("x", xL)
    .attr("y", (b) => b.y)
    .attr("width", nodeW)
    .attr("height", (b) => b.h)
    .attr("fill", (b) => b.fill)
    .attr("stroke", (b) => (b === selected ? "currentColor" : null))
    .attr("stroke-width", 2);
  bandNodes.append("text")
    .attr("x", xL - 10)
    .attr("y", (b) => b.y + b.h / 2 - 4)
    .attr("text-anchor", "end")
    .attr("font-weight", (b) => (b === selected ? 800 : 600))
    .text((b) => `First score ${b.label}`);
  bandNodes.append("text")
    .attr("x", xL - 10)
    .attr("y", (b) => b.y + b.h / 2 + 12)
    .attr("text-anchor", "end")
    .text((b) => `${fmt(b.total)} ${scoredOnly ? "scored re-inspections" : "first inspections"}`);

  return svg.node();
}

// Days to re-inspection for the selected band. Bars are shares of that band's re-inspections on
// one fixed axis, so switching bands changes the bars, the count, the 30-day share and the median together.
export function waitHistogram(days, q7, {band, width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const groups = {
    "Both bands": {column: "count", label: "a first score of 14 or more", median: q7.median_days_to_reinspection},
    "14–27": {column: "count_14_27", label: "a first score of 14–27", median: q7.median_days_14_27},
    "28+": {column: "count_28_plus", label: "a first score of 28+", median: q7.median_days_28_plus}
  };
  const g = groups[band];
  const total = (column) => d3.sum(days, (d) => d[column]);
  const n = total(g.column);
  const soon = days[0][g.column] / n;   // the 0–29 bin: re-inspected within 30 days
  const yMax = d3.max(Object.values(groups), (gr) => d3.max(days, (d) => d[gr.column] / total(gr.column)));

  const w = Math.max(560, Math.min(width, 960));
  const h = 380, m = {top: 72, right: 24, bottom: 46, left: 56};
  const x = d3.scaleLinear([0, 30 * days.length], [m.left, w - m.right]);
  const y = d3.scaleLinear([0, yMax], [h - m.bottom, m.top]).nice();

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  svg.append("text").attr("x", m.left).attr("y", 16).attr("font-weight", 600)
    .text(`Days to re-inspection: ${fmt(n)} re-inspections after ${g.label}`);

  svg.append("g")
    .selectAll("rect")
    .data(days)
    .join("rect")
    .attr("x", (d, i) => x(i * 30) + 1)
    .attr("width", x(30) - x(0) - 2)
    .attr("y", (d) => y(d[g.column] / n))
    .attr("height", (d) => y(0) - y(d[g.column] / n))
    .attr("fill", (d, i) => (i === 0 ? "var(--color-accent)" : "#a7adb8"))
    .append("title")
    .text((d) => `${d.days} days: ${fmt(d[g.column])} re-inspections, ${pct(d[g.column] / n)} of ${fmt(n)}`);

  // The guide's 30 days, with the share that came that soon, and the group's median
  const rule = (day, dash, textY) => svg.append("line")
    .attr("x1", x(day))
    .attr("x2", x(day))
    .attr("y1", textY + 5)
    .attr("y2", h - m.bottom)
    .attr("stroke", "currentColor")
    .attr("stroke-dasharray", dash);
  rule(30, "5,4", 38);
  const guide = svg.append("text").attr("x", x(30) + 5).attr("y", 38);
  guide.append("tspan").text("30 days, the city guide’s “typically within a month”: ");
  guide.append("tspan").attr("fill", "var(--color-accent)").attr("font-weight", 700).text(`${pct(soon)} came this soon`);
  rule(g.median, "2,3", 56);
  svg.append("text").attr("x", x(g.median) + 5).attr("y", 56).text(`median ${g.median} days`);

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
