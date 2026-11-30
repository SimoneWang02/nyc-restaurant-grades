import * as d3 from "npm:d3";
import {unscaledPointer} from "./pointer.js";
import * as topojson from "npm:topojson-client";

export const boroughOf = {MN: "Manhattan", BX: "Bronx", BK: "Brooklyn", QN: "Queens", SI: "Staten Island"};

export function pestMap(topology, pest, borough, {byNta, pests}) {
  const rowOf = new Map(byNta.map(d => [d.nta, d]));
  const features = topojson.feature(topology, topology.objects.ntas).features;
  const compared = byNta.filter(d => d.compare);
  const pct = d => d[`${pest}_pct`];
  const city = pests.find(d => d.pest === pest).pct_inspections;
  const pestName = {any_pest: "mice, roaches or flies", mice: "mice", roaches: "cockroaches", flies: "flies"}[pest];



  const width = 900;
  const height = 720;
  // cream to wine red
  const wine = d3.interpolateRgbBasis(["#fff7ec", "#f6b48f", "#d9534f", "#7b1e3a"]);
  const color = d3.scaleSequential(wine).domain(d3.extent(compared, pct));
  const projection = d3.geoMercator().fitExtent([[10, 50], [width - 10, height - 10]], {type: "FeatureCollection", features});
  const path = d3.geoPath(projection);



  const container = d3.create("div").style("position", "relative");
  const svg = container.append("svg")
      .attr("viewBox", [0, 0, width, height])
      .style("width", "100%")
      .style("font", "12px sans-serif");
  const tip = container.append("div").attr("class", "q6-tip");



  // legend from the lowest to the highest neighborhood, plus a tick for the citywide rate
  const legend = d3.scaleLinear().domain(color.domain()).range([20, 320]);
  const gradient = svg.append("defs").append("linearGradient").attr("id", "q6-gradient");
  gradient.selectAll("stop").data(d3.range(0, 1.01, 0.1)).join("stop")
      .attr("offset", t => `${t * 100}%`)
      .attr("stop-color", t => wine(t));
  svg.append("rect").attr("x", 20).attr("y", 20).attr("width", 300).attr("height", 10).attr("fill", "url(#q6-gradient)");
  svg.append("g")
      .attr("transform", "translate(0,30)")
      .call(d3.axisBottom(legend).tickValues([...color.domain(), city]).tickFormat(d => d.toFixed(0) + "%"))
      .call(g => g.select(".domain").remove());
  svg.append("text").attr("x", 20).attr("y", 14).attr("fill", "#666")
      .text(`Inspections with ${pestName}, the middle tick is the citywide rate`);



  svg.append("g")
    .selectAll("path").data(features).join("path")
      .attr("d", path)
      .attr("fill", f => {
        const row = rowOf.get(f.properties.nta);
        return row && row.compare ? color(pct(row)) : "#e6e1d8";
      })
      .attr("opacity", f => borough === "All" || f.properties.boro === borough ? 1 : 0.2)
      .attr("stroke", "white")
      .attr("stroke-width", 0.6)
      .on("mouseenter", function (event, f) {
        d3.select(this).attr("stroke", "black").attr("stroke-width", 1.5).raise();
        const row = rowOf.get(f.properties.nta);
        let numbers = "No restaurant inspections";
        if (row && row.compare) {
          numbers = `${d3.format(",")(row[pest])} of ${d3.format(",")(row.inspections)} inspections with ${pestName}, ${pct(row).toFixed(1)}%<br>${d3.format(",")(row.restaurants)} restaurants`;
        } else if (row) {
          numbers = `Only ${row.inspections} inspections, not compared`;
        }
        tip.style("opacity", 1).html(`<b>${f.properties.nta_name}</b> (${f.properties.boro})<br>${numbers}`);
      })
      .on("mousemove", event => {
        const [px, py] = unscaledPointer(event, container.node());
        tip.style("left", `${Math.min(px + 12, container.node().clientWidth - 270)}px`).style("top", `${py + 12}px`);
      })
      .on("mouseleave", function () {
        d3.select(this).attr("stroke", "white").attr("stroke-width", 0.6);
        tip.style("opacity", 0);
      });



  return container.node();
}

export function pestDots(pest, borough, {byNta, byCuisine, pests}) {
  const city = pests.find(d => d.pest === pest).pct_inspections;
  const pestName = {any_pest: "mice, roaches or flies", mice: "mice", roaches: "cockroaches", flies: "flies"}[pest];



  const panels = [
    {
      title: borough === "All" ? "Neighborhood (2010 NTA)" : `Neighborhood in ${borough}`,
      rows: byNta.filter(d => d.compare && (borough === "All" || boroughOf[d.nta.slice(0, 2)] === borough))
        .slice(0, 10).map(d => ({...d, name: d.nta_name, where: boroughOf[d.nta.slice(0, 2)]}))
    },
    {title: "Cuisine", rows: byCuisine.filter(d => d.compare).slice(0, 10).map(d => ({...d, name: d.cuisine}))}
  ];
  for (const panel of panels) panel.rows.sort((a, b) => d3.descending(a[`${pest}_pct`], b[`${pest}_pct`]));



  const panelWidth = 470;
  const labelWidth = 230;
  const rowHeight = 30;
  const height = 10 * rowHeight + 80;
  const short = text => text.length > 32 ? text.slice(0, 30) + "…" : text;



  const container = d3.create("div").style("position", "relative");
  const svg = container.append("svg")
      .attr("viewBox", [0, 0, panelWidth * 2, height])
      .style("width", "100%")
      .style("font", "12px sans-serif");
  const tip = container.append("div").attr("class", "q6-tip");



  panels.forEach((panel, i) => {
    const g = svg.append("g").attr("transform", `translate(${i * panelWidth},0)`);
    const x = d3.scaleLinear().domain([0, 100]).range([labelWidth, panelWidth - 30]);
    const y = d3.scalePoint().domain(panel.rows.map(d => d.name)).range([50, height - 40]);



    g.append("text").attr("x", labelWidth).attr("y", 14).attr("font-weight", "bold").text(panel.title);



    g.append("g")
        .attr("transform", `translate(0,${height - 25})`)
        .call(d3.axisBottom(x).ticks(5).tickFormat(d => d + "%"));



    g.append("line")
        .attr("x1", x(city)).attr("x2", x(city))
        .attr("y1", 30).attr("y2", height - 25)
        .attr("stroke", "#7b1e3a").attr("stroke-dasharray", "4 3");
    g.append("text")
        .attr("x", x(city) + 4).attr("y", 34)
        .attr("fill", "#666").attr("font-size", 11)
        .text(`citywide ${city.toFixed(1)}%`);



    g.selectAll(".name").data(panel.rows).join("text")
        .attr("x", labelWidth - 10)
        .attr("y", d => y(d.name))
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text(d => short(d.name));



    g.selectAll("circle").data(panel.rows).join("circle")
        .attr("cx", d => x(d[`${pest}_pct`]))
        .attr("cy", d => y(d.name))
        .attr("r", 5.5)
        .attr("fill", "#2a9d8f")
        .attr("stroke", "white")
        .on("mouseenter", (event, d) => {
          let name = `<b>${d.name}</b>`;
          if (d.where) name += ` (${d.where})`;
          tip.style("opacity", 1).html(`${name}<br>
            ${d3.format(",")(d.restaurants)} restaurants, ${d3.format(",")(d.inspections)} inspections<br>
            ${d3.format(",")(d[pest])} inspections with ${pestName}, ${d[`${pest}_pct`].toFixed(1)}%`);
        })
        .on("mousemove", event => {
          const [px, py] = unscaledPointer(event, container.node());
          tip.style("left", `${Math.min(px + 12, container.node().clientWidth - 270)}px`).style("top", `${py + 12}px`);
        })
        .on("mouseleave", () => tip.style("opacity", 0));



    g.selectAll(".count").data(panel.rows).join("text")
        .attr("x", d => x(d[`${pest}_pct`]) + 9)
        .attr("y", d => y(d.name))
        .attr("dy", "0.35em")
        .attr("fill", "#666")
        .attr("font-size", 11)
        .text(d => `${d3.format(",")(d[pest])}/${d3.format(",")(d.inspections)}`);
  });



  return container.node();
}
