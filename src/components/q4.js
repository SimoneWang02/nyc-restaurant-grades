import * as d3 from "npm:d3";
import {unscaledPointer} from "./pointer.js";

export function gradeDots(data, highlight) {
  const cards = ["A", "B", "C", "Grade Pending", "Not Yet Graded"];
  const chains = ["Dunkin", "Starbucks", "McDonald's"];
  // the colors of the real grade cards: A blue, B green, C orange
  const color = {"A": "#2b59c3", "B": "#3a9d5d", "C": "#f29d38", "Grade Pending": "#9b8ec4", "Not Yet Graded": "white"};
  const step = 9;
  const perRow = card => card === "A" ? 25 : 4;



  // where each grade column starts
  const colX = {};
  let x = 130;
  for (const card of cards) {
    colX[card] = x;
    x += perRow(card) * step + 60;
  }
  const width = x;



  // where each chain row starts, the tallest group of dots sets the row height
  const rowY = {};
  let y = 40;
  for (const chain of chains) {
    rowY[chain] = y;
    const rows = d3.max(cards, card => Math.ceil(data.filter(d => d.chain === chain && d.card === card).length / perRow(card)));
    y += rows * step + 45;
  }
  const height = y;



  // dot positions: fill each group left to right, row by row
  const dots = [];
  for (const chain of chains) {
    for (const card of cards) {
      data.filter(d => d.chain === chain && d.card === card).forEach((d, i) => {
        dots.push({...d, x: colX[card] + (i % perRow(card)) * step + step / 2, y: rowY[chain] + 20 + Math.floor(i / perRow(card)) * step});
      });
    }
  }



  const container = d3.create("div").style("position", "relative");
  const svg = container.append("svg")
      .attr("viewBox", [0, 0, width, height])
      .style("width", "100%")
      .style("max-width", `${width}px`)
      .style("font", "12px sans-serif");



  // grade names on top
  svg.selectAll(".card-name").data(cards).join("text")
      .attr("x", d => colX[d])
      .attr("y", 16)
      .attr("font-weight", "bold")
      .text(d => d);



  for (const chain of chains) {
    const n = data.filter(d => d.chain === chain).length;
    svg.append("text").attr("x", 0).attr("y", rowY[chain] + 30).attr("font-weight", "bold").text(chain);
    svg.append("text").attr("x", 0).attr("y", rowY[chain] + 46).attr("fill", "#666").text(`n = ${n}`);
    for (const card of cards) {
      const count = data.filter(d => d.chain === chain && d.card === card).length;
      svg.append("text").attr("x", colX[card]).attr("y", rowY[chain] + 10).attr("fill", "#666").text(count);
    }
    svg.append("line")
        .attr("x1", 0).attr("x2", width)
        .attr("y1", rowY[chain] - 6).attr("y2", rowY[chain] - 6)
        .attr("stroke", "#eee");
  }



  const tip = container.append("div").attr("class", "q4-tip");
  const day = d => d instanceof Date ? d.toISOString().slice(0, 10) : d;



  svg.selectAll("circle").data(dots).join("circle")
      .attr("cx", d => d.x)
      .attr("cy", d => d.y)
      .attr("r", 3.2)
      .attr("fill", d => highlight === "All" || d.card === highlight ? color[d.card] : "#ece7df")
      .attr("stroke", d => d.card === "Not Yet Graded" ? "#9aa0a6" : "none")
      .on("mouseenter", (event, d) => {
        const earlier = d.latest_letter && d.latest_letter !== d.grade ? `<br>Earlier letter: ${d.latest_letter} on ${day(d.latest_letter_date)}` : "";
        let pending = "";
        if (d.grade === "Z") pending = ", Z: waiting for a hearing";
        if (d.grade === "P") pending = ", P: after a reopening";
        tip.style("opacity", 1).html(`<b>${d.dba}</b> (${d.boro})<br>${d.card}${pending} since ${day(d.grade_date)}${earlier}<br>Last inspection's grade: ${d.last_status}`);
      })
      .on("mousemove", event => {
        const [px, py] = unscaledPointer(event, container.node());
        tip.style("left", `${px + 12}px`).style("top", `${py + 12}px`);
      })
      .on("mouseleave", () => tip.style("opacity", 0));



  return container.node();
}

export function scoreBars(scores, allScores, scoreSummary, pageWidth = 900) {
  const maxScore = 45;
  const bin = s => Math.min(s, maxScore);
  const chains = ["Starbucks", "McDonald's", "Dunkin"];



  const rows = chains.map(chain => {
    const counts = d3.rollup(scores.filter(d => d.chain === chain), v => v.length, d => bin(d.score));
    return {name: chain, counts};
  });
  rows.push({name: "All restaurants", counts: d3.rollup(allScores, v => d3.sum(v, d => d.count), d => bin(d.score))});
  for (const row of rows) {
    row.total = d3.sum(row.counts.values());
    row.bars = d3.range(0, maxScore + 1).map(score => {
      const n = row.counts.get(score) || 0;
      return {row, score, n, share: n / row.total};
    });
    row.summary = scoreSummary.find(d => d.chain === row.name);
  }



  // const width = 900;
  const width = Math.max(pageWidth, 640);  // as wide as the page, but at least 640
  const marginLeft = 140;
  const marginRight = 240;
  const rowHeight = 100;
  const height = rows.length * rowHeight + 40;



  const x = d3.scaleBand().domain(d3.range(0, maxScore + 1)).range([marginLeft, width - marginRight]).padding(0.12);
  const y = d3.scaleLinear().domain([0, d3.max(rows, r => d3.max(r.bars, d => d.share))]).range([rowHeight - 25, 5]);
  const cutoff = x(14) - x.step() * x.padding() / 2;



  const container = d3.create("div").style("position", "relative");
  container.append("div").attr("class", "q4-legend").html(`
    <span><svg width="14" height="14"><rect width="14" height="14" fill="#2b59c3"/></svg> 13 or less, an A right away</span>
    <span><svg width="14" height="14"><rect width="14" height="14" fill="#3a9d5d"/></svg> 14 to 27, B range</span>
    <span><svg width="14" height="14"><rect width="14" height="14" fill="#f29d38"/></svg> 28 or more, C range</span>`);
    // <span><svg width="14" height="14"><rect width="14" height="14" fill="#f29d38"/></svg> 14 or more, missed the A</span>
  const svg = container.append("div").attr("class", "q4-scroll").append("svg")
      .attr("viewBox", [0, 0, width, height])
      .attr("role", "img")
      .attr("aria-label", "Bar charts of first inspection scores for Starbucks, McDonald's, Dunkin and all restaurants. Blue bars are 13 points or less, green bars 14 to 27 and orange bars 28 or more. Dunkin has more green and orange than the other two chains, and the city has the most.")
      .style("width", "100%")
      .style("min-width", "640px")
      .style("font", "12px sans-serif");
  const tip = container.append("div").attr("class", "q4-tip");



  rows.forEach((row, i) => {
    const g = svg.append("g").attr("transform", `translate(0,${i * rowHeight})`);
    const isCity = row.name === "All restaurants";



    g.append("text").attr("x", 0).attr("y", 30).attr("font-weight", "bold").attr("fill", isCity ? "#666" : "black").text(row.name);
    g.append("text").attr("x", 0).attr("y", 46).attr("fill", "#666").text(`${d3.format(",")(row.total)} first inspections`);



    g.selectAll("rect").data(row.bars).join("rect")
        .attr("x", d => x(d.score))
        .attr("y", d => y(d.share))
        .attr("width", x.bandwidth())
        .attr("height", d => y(0) - y(d.share))
        // .attr("fill", d => d.score <= 13 ? "#2b59c3" : "#f29d38")
        .attr("fill", d => d.score <= 13 ? "#2b59c3" : d.score <= 27 ? "#3a9d5d" : "#f29d38")  // same colors as the back of the cards
        .attr("opacity", isCity ? 0.55 : 1)
        .on("mouseenter", (event, d) => {
          tip.style("opacity", 1).html(`<b>${d.row.name}</b><br>Score ${d.score}${d.score === maxScore ? " or more" : ""}: ${d3.format(",")(d.n)} first inspections, ${d3.format(".1%")(d.share)}`);
        })
        .on("mousemove", event => {
          const [px, py] = unscaledPointer(event, container.node());
          tip.style("left", `${Math.min(px + 12, container.node().clientWidth - 270)}px`).style("top", `${py + 12}px`);
        })
        .on("mouseleave", () => tip.style("opacity", 0));



    g.append("line")
        .attr("x1", marginLeft).attr("x2", width - marginRight)
        .attr("y1", y(0)).attr("y2", y(0))
        .attr("stroke", "#ccc");



    // what share of first inspections missed an A, and how many branches missed at least once
    g.append("text").attr("x", width - marginRight + 15).attr("y", 30)
        .attr("font-weight", "bold").attr("fill", "#d9772b")
        .text(`${row.summary.pct_missed_a.toFixed(1)}% missed an A`);
    g.append("text").attr("x", width - marginRight + 15).attr("y", 46).attr("fill", "#666")
        .text(isCity ? `${row.summary.pct_branches_missed_once.toFixed(0)}% of restaurants at least once` : `${row.summary.pct_branches_missed_once.toFixed(0)}% of branches at least once`);
  });



  svg.append("line")
      .attr("x1", cutoff).attr("x2", cutoff)
      .attr("y1", 0).attr("y2", rows.length * rowHeight - 20)
      .attr("stroke", "black").attr("stroke-dasharray", "4 3");
  svg.append("text")
      .attr("x", cutoff + 4).attr("y", 10)
      .attr("font-size", 11)
      .text("A cutoff, 13 | 14");



  svg.append("g")
      .attr("transform", `translate(0,${rows.length * rowHeight - 20})`)
      .call(d3.axisBottom(x).tickValues([0, 5, 10, 13, 20, 27, 35, 45]).tickFormat(d => d === maxScore ? "45+" : d));
  svg.append("text")
      .attr("x", (marginLeft + width - marginRight) / 2).attr("y", height - 2)
      .attr("text-anchor", "middle").attr("fill", "#666")
      .text("First inspection score, lower is better");



  return container.node();
}
