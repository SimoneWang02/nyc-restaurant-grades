import * as d3 from "npm:d3";


// Q4 card wall, one small card per branch
// front: the card on the door now, back: the worst first inspection score



// the colors of the real grade cards: A blue, B green, C orange
const cardColor = {"A": "#2b59c3", "B": "#3a9d5d", "C": "#f29d38", "Grade Pending": "#9b8ec4", "Not Yet Graded": "white"};
const noScore = "#d9d4cc";

// the back uses the same colors by score range
function scoreColor(d) {
  if (!d.hasScore) return noScore;
  const score = d.worst;
  if (score <= 13) return cardColor.A;
  if (score <= 27) return cardColor.B;
  return cardColor.C;
}

const day = d => d instanceof Date ? d.toISOString().slice(0, 10) : d;



export function flipWall(branches, scores, pageWidth) {
  const chains = ["Dunkin", "Starbucks", "McDonald's"];
  const byBranch = d3.group(scores, d => d.camis);



  // one card per branch, with all its first inspections
  const cards = branches.filter(d => d.card).map(d => {
    const visits = (byBranch.get(d.camis) || []).slice().sort((a, b) => a.inspection_date - b.inspection_date);
    return {...d, visits, hasScore: visits.length > 0, worst: d3.max(visits, v => v.score)};
  });



  const width = Math.max(pageWidth, 320);
  const cardW = 14;
  const cardH = 18;
  const step = cardW + 3;
  const rowStep = cardH + 3;
  const perRow = Math.floor(width / step);
  const narrow = width < 560;  // on phones the number goes under the chain name
  const headH = narrow ? 58 : 42;  // chain name and the number next to it
  const gapH = 22;



  // each chain is its own wall, sorted by the worst score, branches with no score at the end
  const sortScore = d => d.hasScore ? d.worst : 999;
  let y = 0;
  const walls = chains.map(chain => {
    const list = cards.filter(d => d.chain === chain)
        .sort((a, b) => sortScore(a) - sortScore(b));
    list.forEach((d, i) => {
      d.col = i % perRow;
      d.row = Math.floor(i / perRow);
      d.x = d.col * step + cardW / 2;
      d.y = y + headH + d.row * rowStep + cardH / 2;
    });
    const withScore = list.filter(d => d.hasScore);
    const wall = {
      chain,
      y,
      n: list.length,
      pctA: list.filter(d => d.card === "A").length / list.length,
      pctMissed: withScore.filter(d => d.worst >= 14).length / withScore.length
    };
    y += headH + Math.ceil(list.length / perRow) * rowStep + gapH;
    return wall;
  });
  const height = y;



  const container = d3.create("div").attr("class", "q4-wall").style("position", "relative");

  // the two buttons, the pressed one is dark
  const buttons = container.append("div").attr("class", "q4-flip-buttons");
  const sides = [
    {key: "front", label: "On the door"},
    {key: "back", label: "At the first inspections"}
  ];
  buttons.selectAll("button").data(sides).join("button")
      .attr("type", "button")
      .text(d => d.label)
      .on("click", (event, d) => flip(d.key));

  const legend = container.append("div").attr("class", "q4-legend");

  const svg = container.append("svg")
      .attr("viewBox", [0, 0, width, height])
      .attr("role", "img")
      .style("width", "100%")
      .style("max-width", `${width}px`)
      .style("font", "12px sans-serif");

  const tip = container.append("div").attr("class", "q4-tip");



  // chain names and the number that changes with the side
  const heads = svg.selectAll(".head").data(walls).join("g")
      .attr("transform", d => `translate(0,${d.y})`);
  heads.append("text")
      .attr("y", 18)
      .attr("font-size", 15)
      .attr("font-weight", "bold")
      .text(d => d.chain);
  heads.append("text")
      .attr("x", d => d.chain.length * 9 + 12)
      .attr("y", 18)
      .attr("fill", "#888")
      .text(d => `${d.n} branches`);
  const stat = heads.append("text")
      .attr("x", narrow ? 0 : width)
      .attr("y", narrow ? 38 : 18)
      .attr("text-anchor", narrow ? "start" : "end")
      .attr("font-size", 14)
      .attr("font-weight", "bold");



  // each card is a group at its center, so scale(0,1) turns it around the middle
  const card = svg.selectAll(".card").data(cards).join("g")
      .attr("transform", d => `translate(${d.x},${d.y}) scale(1,1)`);
  card.append("rect")
      .attr("x", -cardW / 2)
      .attr("y", -cardH / 2)
      .attr("width", cardW)
      .attr("height", cardH)
      .attr("rx", 2.5);
  card.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "0.35em")
      .attr("font-weight", "bold")
      .style("pointer-events", "none");



  card.on("mouseenter", (event, d) => {
        const list = d.visits.map(v => `${day(v.inspection_date)}: <b>${v.score}</b>`).join("<br>");
        tip.style("opacity", 1).html(`<b>${d.dba}</b> (${d.boro})<br>On the door: ${d.card} since ${day(d.grade_date)}<br>${list ? "First inspections:<br>" + list : "No first inspection in the window"}`);
      })
      .on("mousemove", event => {
        const [px, py] = d3.pointer(event, container.node());
        tip.style("left", `${Math.min(px + 12, container.node().clientWidth - 230)}px`).style("top", `${py + 14}px`);
      })
      .on("mouseleave", () => tip.style("opacity", 0));



  // one card's face for a side
  function drawCard(g, d, side) {
    if (side === "front") {
      g.select("rect").attr("fill", cardColor[d.card]).attr("stroke", d.card === "Not Yet Graded" ? "#9aa0a6" : "none");
      g.select("text").attr("font-size", 10).attr("fill", d.card === "Not Yet Graded" ? "#9aa0a6" : "white").text(d.grade);
    } else {
      g.select("rect").attr("fill", scoreColor(d)).attr("stroke", "none");
      g.select("text").attr("font-size", d.worst >= 100 ? 6.5 : 8).attr("fill", "white").text(d.hasScore ? d.worst : "");
    }
  }



  // the numbers, legend, description and buttons for a side
  function paintLabels(side) {
    stat.attr("fill", side === "front" ? cardColor.A : "#d9772b")
        .text(d => side === "front"
          ? `${Math.round(d.pctA * 100)}% show an A`
          : `${Math.round(d.pctMissed * 100)}% missed an A at least once`);

    legend.html(side === "front" ? `
      <span><i style="background:${cardColor.A}"></i> A</span>
      <span><i style="background:${cardColor.B}"></i> B</span>
      <span><i style="background:${cardColor.C}"></i> C</span>
      <span><i style="background:${cardColor["Grade Pending"]}"></i> Grade Pending</span>
      <span><i style="background:white;border:1px solid #9aa0a6"></i> Not Yet Graded</span>` : `
      <span><i style="background:${cardColor.A}"></i> 13 or less, A range</span>
      <span><i style="background:${cardColor.B}"></i> 14 to 27, B range</span>
      <span><i style="background:${cardColor.C}"></i> 28 or more, C range</span>
      <span><i style="background:${noScore}"></i> no first inspection</span>`);

    svg.attr("aria-label", side === "front"
      ? "One grade card per Dunkin, Starbucks and McDonald's branch. Almost all show an A."
      : "The same cards showing each branch's worst first inspection score. Many turn green or orange, most of all at Dunkin.");

    buttons.selectAll("button")
        .classed("on", d => d.key === side)
        .attr("aria-pressed", d => d.key === side);
  }



  // flip: each card turns to its edge, changes side and turns back, in a wave from the top left
  let current = "front";
  function flip(side) {
    if (side === current) return;
    current = side;
    paintLabels(side);
    // const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // if (still) return card.each(function(d) { drawCard(d3.select(this), d, side); });

    card.transition()
        .delay(d => (d.col + d.row) * 9)
        .duration(160)
        .attr("transform", d => `translate(${d.x},${d.y}) scale(0.01,1)`)
        .on("end", function(d) {
          drawCard(d3.select(this), d, side);
          d3.select(this).transition().duration(160)
              .attr("transform", `translate(${d.x},${d.y}) scale(1,1)`);
        });
  }



  card.each(function(d) { drawCard(d3.select(this), d, "front"); });
  paintLabels("front");
  return container.node();
}
