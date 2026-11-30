import * as d3 from "npm:d3";

const fmt = d3.format(",");
const pct = d3.format(".1%");

// One stacked bar: how every closure ends, with a legend in the same order
export function closureOutcomes(matching, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const colors = ["#3f9db2", "#8f8f8f", "#adadad", "#c8c8c8", "#dedede"];   // reopened, then the four kinds with no reopening
  const total = d3.sum(matching, (d) => d.closures);
  let start = 0;
  const parts = matching.map((d, i) => {
    const part = {...d, x0: start, color: colors[i]};
    start += d.closures;
    return part;
  });

  const w = Math.max(560, Math.min(width, 960));
  const h = 70 + 20 * parts.length;
  const x = d3.scaleLinear([0, total], [0, w]);

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif);");

  svg.append("text").attr("y", 14).attr("font-weight", 600).text(`How the ${fmt(total)} closures end`);
  svg.append("g")
    .selectAll("rect")
    .data(parts)
    .join("rect")
    .attr("x", (d) => x(d.x0))
    .attr("y", 24)
    .attr("width", (d) => Math.max(1, x(d.closures)))
    .attr("height", 32)
    .attr("fill", (d) => d.color)
    .attr("stroke", "var(--theme-background)")
    .append("title")
    .text((d) => `${d.status}: ${fmt(d.closures)} closures, ${pct(d.closures / total)}`);

  const legend = svg.append("g")
    .selectAll("g")
    .data(parts)
    .join("g")
    .attr("transform", (d, i) => `translate(0,${80 + 20 * i})`);
  legend.append("rect").attr("y", -9).attr("width", 10).attr("height", 10).attr("fill", (d) => d.color);
  legend.append("text").attr("x", 16).text((d) => `${d.status}: ${fmt(d.closures)} (${pct(d.closures / total)})`);

  return svg.node();
}

// Days closed, stacked with d3.stack: reopened at the first try (solid) or after a failed attempt (hatched)
export function daysClosedChart(daysClosed, q8, {width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const bins = daysClosed.map((d) => ({...d, label: String(d.days_closed)}));   // autoType reads "1" as a number
  const n = d3.sum(bins, (d) => d.count);
  const id = `hatch-${Math.random().toString(36).slice(2)}`;
  const kinds = [
    {key: "reopened_first_try", label: "reopened at the first try", fill: "#3f9db2", stroke: null},
    {key: "reopened_after_failed_try", label: "after a failed attempt", fill: `url(#${id})`, stroke: "#c2640f"}
  ];
  const series = d3.stack().keys(kinds.map((k) => k.key))(bins);

  const w = Math.max(560, Math.min(width, 960));
  const h = 360, m = {top: 84, right: 20, bottom: 46, left: 56};
  const x = d3.scaleBand(bins.map((d) => d.label), [m.left, w - m.right]).padding(0.25);
  const y = d3.scaleLinear([0, d3.max(bins, (d) => d.count)], [h - m.bottom, m.top]).nice();

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif);");

  // Hatch pattern, so the two parts differ by more than color
  const pattern = svg.append("defs").append("pattern")
    .attr("id", id)
    .attr("width", 6)
    .attr("height", 6)
    .attr("patternUnits", "userSpaceOnUse")
    .attr("patternTransform", "rotate(45)");
  pattern.append("rect").attr("width", 6).attr("height", 6).attr("fill", "#fbe8d4");
  pattern.append("line").attr("y2", 6).attr("stroke", "#c2640f").attr("stroke-width", 2);

  svg.append("text").attr("x", m.left).attr("y", 16).attr("font-weight", 600)
    .text(`Days closed, for the ${fmt(n)} closures with a recorded reopening`);
  svg.append("text").attr("x", m.left).attr("y", 34).attr("fill-opacity", 0.8)
    .text(`median ${q8.median_days_closed} days, middle half ${q8.p25_days_closed}–${q8.p75_days_closed} days`);
  kinds.forEach((k, i) => {
    const key = svg.append("g").attr("transform", `translate(${m.left + i * 250},58)`);
    key.append("rect").attr("y", -11).attr("width", 14).attr("height", 14).attr("fill", k.fill).attr("stroke", k.stroke);
    key.append("text").attr("x", 20).text(`${k.label} (${fmt(d3.sum(bins, (d) => d[k.key]))})`);
  });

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
    .text((d) => `${d.data.label === "1" ? "1 day" : d.data.label.startsWith("0") ? "same day" : `${d.data.label} days`}, ${d.kind}: ${fmt(d[1] - d[0])}, ${pct((d[1] - d[0]) / n)} of ${fmt(n)}`);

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

  return svg.node();
}

// Violations cited at closing inspections (bars), against routine first inspections (ticks)
export function violationsChart(violations, q8, {top, width}) {
  const fmt = d3.format(",");
  const pct = d3.format(".1%");
  const rows = violations.slice(0, top);

  const w = Math.max(600, Math.min(width, 960));
  const m = {top: 56, right: 64, bottom: 42, left: 300};
  const h = m.top + rows.length * 26 + m.bottom;
  const x = d3.scaleLinear([0, 1], [m.left, w - m.right]);
  const y = d3.scaleBand(rows.map((d) => d.violation_code), [m.top, h - m.bottom]).padding(0.25);

  const svg = d3.create("svg")
    .attr("viewBox", [0, 0, w, h])
    .attr("width", w)
    .attr("height", h)
    .attr("fill", "currentColor")
    .attr("style", "max-width: 100%; height: auto; font: 12px var(--sans-serif);");

  svg.append("text").attr("y", 16).attr("font-weight", 600)
    .text(`Violations cited at the ${fmt(q8.n_closing_inspections)} closing inspections`);
  svg.append("rect").attr("y", 28).attr("width", 18).attr("height", 12).attr("fill", "#9fcdd8");
  svg.append("text").attr("x", 24).attr("y", 38).text("closing inspections");
  svg.append("line").attr("x1", 170).attr("x2", 170).attr("y1", 26).attr("y2", 42).attr("stroke", "currentColor").attr("stroke-width", 3);
  svg.append("text").attr("x", 180).attr("y", 38).text("routine first inspections");

  const row = svg.append("g")
    .selectAll("g")
    .data(rows)
    .join("g")
    .attr("transform", (d) => `translate(0,${y(d.violation_code)})`);
  row.append("title")
    .text((d) => `${d.violation_code} (${d.critical_flag}): ${d.violation_description}\n` +
      `Closing inspections: ${fmt(d.closures_citing)} (${pct(d.share_of_closures)})\nFirst inspections: ${pct(d.share_of_first_inspections)}`);
  row.append("rect").attr("x", m.left).attr("width", (d) => x(d.share_of_closures) - m.left).attr("height", y.bandwidth()).attr("fill", "#9fcdd8");
  row.append("line")
    .attr("x1", (d) => x(d.share_of_first_inspections))
    .attr("x2", (d) => x(d.share_of_first_inspections))
    .attr("y1", -3)
    .attr("y2", y.bandwidth() + 3)
    .attr("stroke", "currentColor")
    .attr("stroke-width", 3);
  row.append("text")
    .attr("x", (d) => Math.max(x(d.share_of_closures), x(d.share_of_first_inspections)) + 6)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .text((d) => pct(d.share_of_closures));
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
