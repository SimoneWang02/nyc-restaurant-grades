import * as d3 from "npm:d3";
import * as topojson from "npm:topojson-client";


// Q6: one small map per pest, and a dot chart with the three pests on each row
// hovering a neighborhood marks it on the maps and in the dot chart



// each pest has its own color, light to dark
const pestInfo = [
  {key: "mice", name: "Mice", colors: ["#f6f2fa", "#b9a6d8", "#6a4c9c", "#3b2366"]},
  {key: "roaches", name: "Cockroaches", colors: ["#fff6ea", "#f2b47a", "#c8641e", "#7a3209"]},
  {key: "flies", name: "Flies", colors: ["#f0f8f4", "#9ed3bc", "#2f8f6f", "#0d4f3c"]}
];
const dark = p => p.colors[2];
const noData = "#e6e1d8";
const boroughOf = {MN: "Manhattan", BX: "Bronx", BK: "Brooklyn", QN: "Queens", SI: "Staten Island"};
const fmt = d3.format(",");



export function pestMaps(topology, byNta, byCuisine, pests, borough, pageWidth) {
  const features = topojson.feature(topology, topology.objects.ntas).features;
  const rowOf = new Map(byNta.map(d => [d.nta, d]));
  const compared = byNta.filter(d => d.compare);
  const city = {};
  for (const d of pests) city[d.pest] = d.pct_inspections;
  const inBorough = nta => borough === "All" || boroughOf[nta.slice(0, 2)] === borough;



  const width = Math.max(pageWidth, 320);
  const cols = width >= 600 ? 3 : 1;  // on phones the maps go one under the other
  const cellW = width / cols;
  const mapH = Math.round(cellW * 0.95);
  const legendH = 46;
  const cellH = mapH + legendH;
  const mapsH = cellH * Math.ceil(3 / cols);



  const container = d3.create("div").attr("class", "q6-maps").style("position", "relative");
  const tip = container.append("div").attr("class", "q6-tip");
  const showTip = (event, html) => {
    tip.style("opacity", 1).html(html);
    const [px, py] = d3.pointer(event, container.node());
    tip.style("left", `${Math.min(px + 14, container.node().clientWidth - 250)}px`).style("top", `${py + 14}px`);
  };

  // the three rates of one row, with a color chip for each pest
  const rates = row => pestInfo.map(p =>
    `<span class="q6-chip" style="background:${dark(p)}"></span>${p.name} ${row[`${p.key}_pct`].toFixed(1)}%`).join("<br>");



  const mapTip = (event, f) => {
    const row = rowOf.get(f.properties.nta);
    let numbers = "No restaurant inspections";
    if (row && row.compare) numbers = `${fmt(row.inspections)} inspections<br>${rates(row)}`;
    else if (row) numbers = `Only ${row.inspections} inspections, not compared`;
    showTip(event, `<b>${f.properties.nta_name}</b> (${f.properties.boro})<br>${numbers}`);
  };



  // the three maps
  const mapSvg = container.append("svg")
      .attr("viewBox", [0, 0, width, mapsH])
      .attr("role", "img")
      .attr("aria-label", "Three maps of New York neighborhoods for mice, cockroaches and flies. Mice are darkest outside Manhattan, flies are spread more evenly, cockroaches are darkest in parts of Queens.")
      .style("width", "100%")
      .style("max-width", `${width}px`)
      .style("font", "12px sans-serif");
  const defs = mapSvg.append("defs");

  const mapPaths = pestInfo.map((p, i) => {
    const g = mapSvg.append("g")
        .attr("transform", `translate(${(i % cols) * cellW},${Math.floor(i / cols) * cellH})`);
    const pct = d => d[`${p.key}_pct`];
    const ramp = d3.interpolateRgbBasis(p.colors);
    const color = d3.scaleSequential(ramp).domain(d3.extent(compared, pct));
    const projection = d3.geoMercator().fitExtent([[6, 30], [cellW - 6, mapH]], {type: "FeatureCollection", features});
    const path = d3.geoPath(projection);



    g.append("text").attr("x", 8).attr("y", 18)
        .attr("font-size", 15).attr("font-weight", "bold").attr("fill", dark(p))
        .text(p.name);

    const paths = g.append("g").selectAll("path").data(features).join("path")
        .attr("d", path)
        .attr("fill", f => {
          const row = rowOf.get(f.properties.nta);
          return row && row.compare ? color(pct(row)) : noData;
        })
        .attr("opacity", f => inBorough(f.properties.nta) ? 1 : 0.2)
        .attr("stroke", "white")
        .attr("stroke-width", 0.4)
        .on("mouseenter", (event, f) => { light(f.properties.nta); mapTip(event, f); })
        .on("mousemove", mapTip)
        .on("mouseleave", () => { light(null); tip.style("opacity", 0); });



    // legend under the map: lowest neighborhood, city and highest neighborhood
    const lx = d3.scaleLinear().domain(color.domain()).range([10, Math.min(cellW - 20, 240)]);
    const gradId = `q6-grad-${p.key}`;
    defs.append("linearGradient").attr("id", gradId)
      .selectAll("stop").data(d3.range(0, 1.01, 0.1)).join("stop")
        .attr("offset", t => `${t * 100}%`)
        .attr("stop-color", t => ramp(t));
    const lg = g.append("g").attr("transform", `translate(0,${mapH + 6})`);
    lg.append("rect").attr("x", lx.range()[0]).attr("width", lx.range()[1] - lx.range()[0]).attr("height", 8).attr("fill", `url(#${gradId})`);
    lg.append("g")
        .attr("transform", "translate(0,8)")
        .call(d3.axisBottom(lx).tickValues([...color.domain(), city[p.key]]).tickSize(4)
          .tickFormat(d => d === city[p.key] ? "city " + d.toFixed(0) + "%" : d.toFixed(0) + "%"))
        .call(g => g.select(".domain").remove())
        .call(g => g.selectAll("text").attr("font-size", 10));

    return paths;
  });



  // the dot chart
  const panels = [
    {
      title: borough === "All" ? "Neighborhood (2010 NTA)" : `Neighborhood in ${borough}`,
      rows: compared.filter(d => inBorough(d.nta)).slice(0, 10)
        .map(d => ({...d, name: d.nta_name, where: boroughOf[d.nta.slice(0, 2)]}))
    },
    {title: "Cuisine (citywide)", rows: byCuisine.filter(d => d.compare).slice(0, 10).map(d => ({...d, name: d.cuisine}))}
  ];
  for (const panel of panels) panel.rows.sort((a, b) => d3.descending(a.any_pest_pct, b.any_pest_pct));



  const dotW = Math.max(pageWidth, 600);
  const stacked = dotW < 760;
  const panelW = stacked ? dotW : dotW / 2;
  const labelW = 210;
  const rowH = 30;
  const panelH = 10 * rowH + 70;
  const short = text => text.length > 30 ? text.slice(0, 28) + "…" : text;
  const maxPct = d3.max(panels, panel => d3.max(panel.rows, d => d3.max(pestInfo, p => d[`${p.key}_pct`])));



  container.append("div").attr("class", "q6-key").html(
    pestInfo.map(p => `<span><i style="background:${dark(p)}"></i>${p.name}</span>`).join("") +
    `<span><i class="q6-key-line"></i>citywide rate</span>`);

  const dotSvg = container.append("div").attr("class", "q6-scroll").append("svg")
      .attr("viewBox", [0, 0, dotW, stacked ? panelH * 2 : panelH])
      .attr("role", "img")
      .attr("aria-label", `Dot chart of mice, cockroaches and flies in the 10 busiest neighborhoods${borough === "All" ? "" : " in " + borough} and the 10 biggest cuisines.`)
      .style("width", "100%")
      .style("min-width", "600px")
      .style("font", "12px sans-serif");



  const rowTip = (event, d) => {
    let name = `<b>${d.name}</b>`;
    if (d.where) name += ` (${d.where})`;
    showTip(event, `${name}<br>${fmt(d.restaurants)} restaurants, ${fmt(d.inspections)} inspections<br>${rates(d)}`);
  };
  const dotRows = [];
  panels.forEach((panel, i) => {
    const g = dotSvg.append("g")
        .attr("transform", stacked ? `translate(0,${i * panelH})` : `translate(${i * panelW},0)`);
    const x = d3.scaleLinear().domain([0, maxPct]).nice().range([labelW, panelW - 24]);
    const y = d3.scalePoint().domain(panel.rows.map(d => d.name)).range([44, panelH - 40]);



    g.append("text").attr("x", labelW).attr("y", 14).attr("font-weight", "bold").text(panel.title);
    g.append("g")
        .attr("transform", `translate(0,${panelH - 25})`)
        .call(d3.axisBottom(x).ticks(5).tickFormat(d => d + "%"));

    // citywide rate of each pest
    for (const p of pestInfo) {
      g.append("line")
          .attr("x1", x(city[p.key])).attr("x2", x(city[p.key]))
          .attr("y1", 26).attr("y2", panelH - 25)
          .attr("stroke", dark(p)).attr("stroke-opacity", 0.45).attr("stroke-dasharray", "3 3");
    }



    const row = g.selectAll(".row").data(panel.rows).join("g")
        .attr("transform", d => `translate(0,${y(d.name)})`)
        .on("mouseenter", (event, d) => { light(d.nta || d.name); rowTip(event, d); })  // a cuisine has no NTA, it only lights its own row
        .on("mousemove", rowTip)
        .on("mouseleave", () => { light(null); tip.style("opacity", 0); });

    // light band behind the row, shown on hover
    row.append("rect").attr("class", "q6-band")
        .attr("x", 0).attr("y", -rowH / 2).attr("width", panelW - 10).attr("height", rowH)
        .attr("rx", 4).attr("fill", "#f3ede4").attr("opacity", 0);
    row.append("text")
        .attr("x", labelW - 10)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text(d => short(d.name));
    row.append("line")
        .attr("x1", d => x(d3.min(pestInfo, p => d[`${p.key}_pct`])))
        .attr("x2", d => x(d3.max(pestInfo, p => d[`${p.key}_pct`])))
        .attr("stroke", "#cfc6b8").attr("stroke-width", 2);
    for (const p of pestInfo) {
      row.append("circle")
          .attr("cx", d => x(d[`${p.key}_pct`]))
          .attr("r", 6)
          .attr("fill", dark(p))
          .attr("stroke", "white").attr("stroke-width", 1.5);
    }
    dotRows.push(row);
  });



  // mark one neighborhood or cuisine everywhere, null clears it
  function light(key) {
    for (const paths of mapPaths) {
      paths.attr("stroke", f => f.properties.nta === key ? "black" : "white")
          .attr("stroke-width", f => f.properties.nta === key ? 2 : 0.4);
      if (key) paths.filter(f => f.properties.nta === key).raise();
    }
    for (const row of dotRows) {
      row.select(".q6-band").attr("opacity", d => key && (d.nta || d.name) === key ? 1 : 0);
    }
  }



  return container.node();
}
