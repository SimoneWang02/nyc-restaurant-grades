import * as d3 from "npm:d3";

// Colors shared by the closure charts; the pest color comes from Q6's scale
const closureColor = {reopened: "#3f9db2", failed: "#c2640f", pest: "#f6b48f", other: "#9fcdd8"};
const PEST_CODES = new Set(["04L", "04M", "04N", "08A", "08C", "28-06"]);

// "2-3" -> [2, 3], "91+" -> [91, Infinity], "0 (same day)" -> [0, 0]
export function dayRange(label) {
  const m = String(label).match(/^(\d+)(?:-(\d+)|(\+))?/);
  if (!m) return [NaN, NaN];
  return [+m[1], m[3] ? Infinity : m[2] ? +m[2] : +m[1]];
}

// One stacked bar: how every closure ends. The reopened part is labeled inside the bar;
// the parts with no reopening on file share a bracket and are named in the legend.
export function closureOutcomes(matching, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const grays = ["#8f8f8f", "#a8a8a8", "#c2c2c2", "#dadada"];
  const total = d3.sum(matching, (d) => d.closures);
  let start = 0, g = 0;
  const parts = matching.map((d) => {
    const part = {...d, x0: start, color: d.status === "Reopened" ? closureColor.reopened : grays[g++ % grays.length]};
    start += d.closures;
    return part;
  });
  const reopened = parts.find((p) => p.status === "Reopened");
  const others = parts.filter((p) => p !== reopened);
  const nOthers = d3.sum(others, (p) => p.closures);

  const w = Math.max(560, Math.min(width, 960));
  const barY = 28, barH = 36, legendY = barY + barH + 72;
  const h = legendY + 20 * Math.max(0, others.length - 1) + 8;
  const x = d3.scaleLinear([0, total], [0, w]);

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  svg.append("text").attr("y", 16).attr("font-weight", 600).text(`How the ${fmt(total)} closures end`);
  svg.append("g")
    .selectAll("rect")
    .data(parts)
    .join("rect")
    .attr("x", (d) => x(d.x0))
    .attr("y", barY)
    .attr("width", (d) => Math.max(1, x(d.closures) - x(0)))
    .attr("height", barH)
    .attr("fill", (d) => d.color)
    .attr("stroke", "var(--theme-background)")
    .append("title")
    .text((d) => `${d.status}: ${fmt(d.closures)} closures at ${fmt(d.restaurants)} restaurants, ${pct(d.closures / total)}`);

  if (reopened) {
    svg.append("text").attr("x", x(reopened.x0) + 12).attr("y", barY + barH / 2).attr("dy", "0.35em")
      .attr("fill", "white").attr("font-weight", 700).attr("font-size", 13)
      .text(`Reopened: ${fmt(reopened.closures)} (${pct(reopened.closures / total)})`);
  }
  if (others.length) {
    const gx0 = x(others[0].x0), gx1 = x(total), by = barY + barH + 10;
    svg.append("path")
      .attr("d", `M${gx0 + 1},${by - 6}V${by}H${gx1 - 1}V${by - 6}`)
      .attr("fill", "none")
      .attr("stroke", "currentColor")
      .attr("stroke-opacity", 0.6);
    svg.append("text").attr("x", gx1).attr("y", by + 18).attr("text-anchor", "end").attr("font-weight", 600)
      .text(`No reopening on file: ${fmt(nOthers)} (${pct(nOthers / total)})`);
    svg.append("text").attr("x", gx1).attr("y", by + 34).attr("text-anchor", "end").attr("fill-opacity", 0.7).attr("font-style", "italic")
      .text("labels name a rule, not the restaurant's real status");
    const legend = svg.append("g")
      .selectAll("g")
      .data(others)
      .join("g")
      .attr("transform", (d, i) => `translate(0,${legendY + 20 * i})`);
    legend.append("rect").attr("y", -10).attr("width", 12).attr("height", 12).attr("fill", (d) => d.color);
    legend.append("text").attr("x", 18).text((d) => `${d.status}: ${fmt(d.closures)} (${pct(d.closures / total)})`);
  }

  return svg.node();
}

// Days closed, stacked with d3.stack: reopened at the first try (solid) or after a failed attempt (hatched).
// A bracket marks the bins within two weeks; a marker under the axis shows the bin that holds the median.
export function daysClosedChart(daysClosed, q8, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  let bins = daysClosed.map((d) => ({...d, label: String(d.days_closed)}));   // autoType reads "1" as a number
  while (bins.length && bins[0].count === 0) bins = bins.slice(1);   // drop empty bins at the start (no same-day reopenings)
  const n = d3.sum(bins, (d) => d.count);
  const id = `q8-hatch-${Math.random().toString(36).slice(2)}`;
  const kinds = [
    {key: "reopened_first_try", label: "reopened at the first try", fill: closureColor.reopened, stroke: null, median: q8.median_days_first_try},
    {key: "reopened_after_failed_try", label: "after a failed attempt", fill: `url(#${id})`, stroke: closureColor.failed, median: q8.median_days_after_failed_try}
  ];
  const series = d3.stack().keys(kinds.map((k) => k.key))(bins);

  const w = Math.max(560, Math.min(width, 960));
  const h = 410, m = {top: 124, right: 20, bottom: 58, left: 56};
  const x = d3.scaleBand(bins.map((d) => d.label), [m.left, w - m.right]).padding(0.25);
  const y = d3.scaleLinear([0, d3.max(bins, (d) => d.count)], [h - m.bottom, m.top]).nice();

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  // Hatch pattern, so the two parts differ by more than color
  const pattern = svg.append("defs").append("pattern")
    .attr("id", id)
    .attr("width", 6)
    .attr("height", 6)
    .attr("patternUnits", "userSpaceOnUse")
    .attr("patternTransform", "rotate(45)");
  pattern.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#fbe8d4");
  pattern.append("line").attr("y2", 6).attr("stroke", closureColor.failed).attr("stroke-width", 2);

  svg.append("text").attr("x", m.left).attr("y", 16).attr("font-weight", 600)
    .text(`Days closed, for the ${fmt(n)} closures with a recorded reopening`);
  svg.append("text").attr("x", m.left).attr("y", 34).attr("fill-opacity", 0.8)
    .text(`median ${q8.median_days_closed} days, middle half ${q8.p25_days_closed}–${q8.p75_days_closed} days`);
  kinds.forEach((k, i) => {
    const key = svg.append("g").attr("transform", `translate(${m.left + i * 300},60)`);
    key.append("rect").attr("y", -11).attr("width", 14).attr("height", 14).attr("fill", k.fill).attr("stroke", k.stroke);
    key.append("text").attr("x", 20).text(`${k.label}: ${fmt(d3.sum(bins, (d) => d[k.key]))}, median ${k.median} days`);
  });

  // Bracket over the bins that end within two weeks
  const within = bins.filter((d) => dayRange(d.label)[1] <= 14);
  if (within.length) {
    const bx0 = x(within[0].label), bx1 = x(within.at(-1).label) + x.bandwidth();
    const by = y(d3.max(within, (d) => d.count)) - 28;
    svg.append("path")
      .attr("d", `M${bx0},${by + 6}V${by}H${bx1}V${by + 6}`)
      .attr("fill", "none")
      .attr("stroke", "currentColor")
      .attr("stroke-opacity", 0.6);
    svg.append("text").attr("x", (bx0 + bx1) / 2).attr("y", by - 7).attr("text-anchor", "middle").attr("font-weight", 600)
      .text(`${pct(d3.sum(within, (d) => d.count) / n)} reopened within two weeks`);
  }

  svg.append("g")
    .selectAll("g")
    .data(series)
    .join("g")
    .attr("fill", (s) => kinds[s.index].fill)
    .attr("stroke", (s) => kinds[s.index].stroke)
    .selectAll("rect")
    .data((s) => s.map((d) => ({...d, kind: kinds[s.index].label})))
    .join("rect")
    .attr("x", (d) => x(d.data.label))
    .attr("width", x.bandwidth())
    .attr("y", (d) => y(d[1]))
    .attr("height", (d) => y(d[0]) - y(d[1]))
    .append("title")
    .text((d) => `${d.data.label === "1" ? "1 day" : `${d.data.label} days`}, ${d.kind}: ${fmt(d[1] - d[0])}, ${pct((d[1] - d[0]) / n)} of ${fmt(n)}`);

  svg.append("g")
    .attr("text-anchor", "middle")
    .selectAll("text")
    .data(bins)
    .join("text")
    .attr("x", (d) => x(d.label) + x.bandwidth() / 2)
    .attr("y", (d) => y(d.count) - 5)
    .text((d) => fmt(d.count));

  svg.append("g")
    .attr("transform", `translate(0,${h - m.bottom})`)
    .call(d3.axisBottom(x).tickSizeOuter(0))
    .call((a) => a.append("text").attr("x", w - m.right).attr("y", 36).attr("fill", "currentColor").attr("text-anchor", "end")
      .text("days closed (the bins get wider to the right) →"));
  svg.append("g")
    .attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5))
    .call((a) => a.select(".domain").remove())
    .call((a) => a.append("text").attr("x", -m.left).attr("y", m.top - 8).attr("fill", "currentColor").attr("text-anchor", "start")
      .text("↑ closures"));

  // The bin that holds the median
  const medianBin = bins.find((d) => dayRange(d.label)[0] <= q8.median_days_closed && q8.median_days_closed <= dayRange(d.label)[1]);
  if (medianBin) {
    const mx = x(medianBin.label) + x.bandwidth() / 2, my = h - m.bottom + 26;
    svg.append("path").attr("d", `M${mx},${my}l-5,8h10z`);
    svg.append("text").attr("x", mx).attr("y", my + 22).attr("text-anchor", "middle").attr("font-weight", 600)
      .text(`median: ${q8.median_days_closed} days`);
  }

  return svg.node();
}

// Violations cited at closing inspections (bars) against routine first inspections (ticks).
// sort "share": by closing inspections (the file's order); "ratio": by how many times as common at closings.
export function violationsChart(violations, q8, {sort, width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const times = (r) => `${d3.format(".1f")(r)}×`;
  const rows = violations.map((d) => ({...d, ratio: d.share_of_closures / d.share_of_first_inspections, pest: PEST_CODES.has(d.violation_code)}));
  const order = sort === "ratio" ? d3.sort(rows, (d) => -d.ratio) : rows;

  const w = Math.max(640, Math.min(width, 960));
  const keys = [
    {type: "bar", fill: closureColor.pest, text: "pests and pest control"},
    {type: "bar", fill: closureColor.other, text: "other codes"},
    {type: "tick", text: "routine first inspections"},
    {type: "text", text: "× = times as common at closing inspections"}
  ];
  // Legend items wrap into rows when the chart is narrow
  let kx = 0, ky = 38;
  for (const k of keys) {
    const itemW = (k.type === "text" ? 0 : 24) + k.text.length * 6.3 + 22;
    if (kx > 0 && kx + itemW > w) {
      kx = 0;
      ky += 20;
    }
    k.x = kx;
    k.y = ky;
    kx += itemW;
  }
  const m = {top: ky + 22, right: 120, bottom: 42, left: 300};
  const h = m.top + order.length * 26 + m.bottom;
  const x = d3.scaleLinear([0, 1], [m.left, w - m.right]);
  const y = d3.scaleBand(order.map((d) => d.violation_code), [m.top, h - m.bottom]).padding(0.25);

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif); overflow: visible;");

  svg.append("text").attr("y", 16).attr("font-weight", 600)
    .text(`Violations cited at the ${fmt(q8.n_closing_inspections)} closing inspections`);
  for (const k of keys) {
    const key = svg.append("g").attr("transform", `translate(${k.x},${k.y})`);
    if (k.type === "bar") key.append("rect").attr("y", -10).attr("width", 18).attr("height", 12).attr("fill", k.fill);
    if (k.type === "tick") key.append("line").attr("x1", 8).attr("x2", 8).attr("y1", -12).attr("y2", 4).attr("stroke", "currentColor").attr("stroke-width", 3);
    key.append("text").attr("x", k.type === "text" ? 0 : 24).text(k.text);
  }

  const row = svg.append("g")
    .selectAll("g")
    .data(order)
    .join("g")
    .attr("transform", (d) => `translate(0,${y(d.violation_code)})`);
  row.append("title")
    .text((d) => `${d.violation_code} (${d.critical_flag}): ${d.violation_description}\n` +
      `Closing inspections: ${fmt(d.closures_citing)} (${pct(d.share_of_closures)})\nFirst inspections: ${pct(d.share_of_first_inspections)}\n` +
      `${times(d.ratio)} as common at closing inspections`);
  row.append("rect")
    .attr("x", m.left)
    .attr("width", (d) => x(d.share_of_closures) - m.left)
    .attr("height", y.bandwidth())
    .attr("fill", (d) => (d.pest ? closureColor.pest : closureColor.other));
  row.append("line")
    .attr("x1", (d) => x(d.share_of_first_inspections))
    .attr("x2", (d) => x(d.share_of_first_inspections))
    .attr("y1", -3)
    .attr("y2", y.bandwidth() + 3)
    .attr("stroke", "currentColor")
    .attr("stroke-width", 3);
  const value = row.append("text")
    .attr("x", (d) => Math.max(x(d.share_of_closures), x(d.share_of_first_inspections)) + 6)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em");
  value.append("tspan").attr("font-weight", sort === "ratio" ? 400 : 700).text((d) => pct(d.share_of_closures));
  value.append("tspan").attr("fill-opacity", 0.8).text(" · ");
  value.append("tspan").attr("font-weight", sort === "ratio" ? 700 : 400).text((d) => times(d.ratio));
  row.append("text")
    .attr("x", m.left - 10)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .text((d) => `${d.violation_code}  ${shortLabel(d)}`);

  svg.append("g")
    .attr("transform", `translate(0,${h - m.bottom})`)
    .call(d3.axisBottom(x).ticks(5, "%"))
    .call((a) => a.append("text").attr("x", w - m.right).attr("y", 34).attr("fill", "currentColor").attr("text-anchor", "end")
      .text("share of inspections that cite the code →"));

  return svg.node();
}

// Short names for the codes cited most at closures
export function shortLabel(d) {
  const names = new Map([
    ["08A", "Conditions that attract pests"],
    ["06C", "Food not protected from contamination"],
    ["04L", "Mice"],
    ["10F", "Non-food surfaces not clean or sealed"],
    ["02G", "Cold food above 41 °F"],
    ["10B", "Plumbing or drainage problem"],
    ["02B", "Hot food below 140 °F"],
    ["04N", "Flies"],
    ["06D", "Food-contact surface not sanitized"],
    ["04M", "Live roaches"],
    ["04H", "Food contaminated or not discarded"],
    ["05D", "No hand-washing sink nearby"],
    ["04A", "No Food Protection Certificate holder"],
    ["28-06", "No pest-control contract or records"],
    ["08C", "Pesticide misused or stored badly"]
  ]);
  return names.get(d.violation_code) ?? d.violation_description.slice(0, 36);
}
