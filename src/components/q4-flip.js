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
      // the click while the play button was there, it stopped the play first
      // .on("click", (event, d) => {
      //   stop();
      //   playStatus.text("");
      //   flip(d.key);
      // });

  // the play button, not shown, walkIn below took its place
  // const playBar = container.append("div").attr("class", "q4-flip-buttons q4-play");
  // const playButton = playBar.append("button")
  //     .attr("type", "button")
  //     .text("▶ Play 2023 to 2026")
  //     .on("click", () => timer ? stop() : play());
  // const playStatus = container.append("span").attr("class", "q4-play-status");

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



  /* the play button code, not used, walkIn below took its place
  // play: every month, the branches with a first inspection that month show its score, then turn back to the door
  const monthKey = d3.utcFormat("%Y-%m");
  const monthName = d3.utcFormat("%B %Y");
  const visitList = cards.flatMap(d => d.visits.map(v => ({card: d, visit: v})));
  const byMonth = d3.group(visitList, e => monthKey(e.visit.inspection_date));
  const months = d3.utcMonth.range(
    d3.utcMonth.floor(d3.min(visitList, e => e.visit.inspection_date)),
    d3.max(visitList, e => e.visit.inspection_date)
  );
  card.each(function(d) { d.node = this; });

  let timer = null;
  function play() {
    // start from the door side
    card.interrupt().each(function(d) {
      drawCard(d3.select(this), d, "front");
      d3.select(this).attr("transform", `translate(${d.x},${d.y}) scale(1,1)`);
    });
    paintLabels("front");
    current = "play";
    buttons.selectAll("button").classed("on", false).attr("aria-pressed", false);
    playButton.text("■ Stop").classed("on", true);
    legend.html(`
      <span>At its first inspection a card shows the score:</span>
      <span><i style="background:${cardColor.A}"></i> 13 or less</span>
      <span><i style="background:${cardColor.B}"></i> 14 to 27</span>
      <span><i style="background:${cardColor.C}"></i> 28 or more</span>`);

    const seen = {};
    const missed = {};
    chains.forEach(c => { seen[c] = 0; missed[c] = 0; });
    const showStat = () => stat.attr("fill", "#d9772b")
        .text(d => `${missed[d.chain]} of ${seen[d.chain]} first inspections missed an A`);
    showStat();

    let i = 0;
    timer = d3.interval(() => {
      if (!container.node().isConnected) return stop();  // the page drew a new wall, after a resize
      if (i === months.length) return stop(true);
      const m = months[i++];
      const list = byMonth.get(monthKey(m)) || [];
      list.forEach(e => {
        seen[e.card.chain]++;
        if (e.visit.score >= 14) missed[e.card.chain]++;
        flash(e.card, e.visit);
      });
      playStatus.html(`<b>${monthName(m)}</b>: ${list.length} first inspections, ${list.filter(e => e.visit.score >= 14).length} missed an A`);
      showStat();
    }, 420);
  }

  function stop(finished) {
    if (!timer) return;
    timer.stop();
    timer = null;
    playButton.text("▶ Play 2023 to 2026").classed("on", false);
    if (finished) {
      // keep the totals on the walls until a side is picked
      const n = visitList.filter(e => e.visit.score >= 14).length;
      playStatus.html(`<b>${monthName(months[0])} to ${monthName(months[months.length - 1])}</b>: ${visitList.length} first inspections, ${n} missed an A`);
      return;
    }
    card.interrupt().each(function(d) {
      drawCard(d3.select(this), d, "front");
      d3.select(this).attr("transform", `translate(${d.x},${d.y}) scale(1,1)`);
    });
    current = "front";
    paintLabels("front");
    playStatus.text("");
  }

  // one card turns to show the score of that visit, grows a bit, waits and turns back to the door
  function flash(d, v) {
    const g = d3.select(d.node).raise();
    const at = s => `translate(${d.x},${d.y}) scale(${s})`;
    g.transition().duration(110).attr("transform", at("0.01,1"))
      .on("end", () => {
        g.select("rect").attr("fill", v.score <= 13 ? cardColor.A : v.score <= 27 ? cardColor.B : cardColor.C).attr("stroke", "none");
        g.select("text").attr("font-size", v.score >= 100 ? 6.5 : 8).attr("fill", "white").text(v.score);
        g.transition().duration(110).attr("transform", at("1.5,1.5"))
          .transition().delay(500).duration(110).attr("transform", at("0.01,1"))
          .on("end", () => {
            drawCard(g, d, "front");
            g.transition().duration(110).attr("transform", at("1,1"));
          });
      });
  }
  */



  card.each(function(d) { drawCard(d3.select(this), d, "front"); });
  paintLabels("front");
  return container.node();
}



// chart 2: walk into a branch, see the card on the door and guess what its first inspections said
const rangeColor = score => score <= 13 ? cardColor.A : score <= 27 ? cardColor.B : cardColor.C;
// const monthYear = d3.utcFormat("%B %Y");  // for the "on the door since" line, not shown now
const shortMonth = d3.utcFormat("%b %Y");
const missedColor = "#d9772b";  // the orange of the "missed an A" numbers on the wall

export function walkIn(branches, scores, pageWidth) {
  const chains = ["Dunkin", "Starbucks", "McDonald's"];
  const byBranch = d3.group(scores, d => d.camis);



  // the branches with a card and at least one first inspection
  const all = branches.filter(d => d.card && byBranch.has(d.camis)).map(d => {
    const visits = byBranch.get(d.camis).slice().sort((a, b) => a.inspection_date - b.inspection_date);
    return {...d, visits, worst: d3.max(visits, v => v.score)};
  });
  const real = {};   // all branches of the chain
  const pools = {};  // the branches not visited yet
  const seen = {};   // the branches you visited
  let current = null;  // the branch waiting for your guess
  let guessed = 0;
  let correct = 0;
  function fill() {
    chains.forEach(c => {
      const list = all.filter(d => d.chain === c);
      real[c] = {n: list.length, missed: list.filter(d => d.worst >= 14).length};
      pools[c] = list.slice();
      seen[c] = [];
    });
    current = null;
    guessed = 0;
    correct = 0;
  }
  fill();



  const container = d3.create("div")
      .attr("class", "q4-walk")
      .classed("wide", pageWidth >= 640)
      .style("font", "12px var(--sans-serif)");
  const left = container.append("div");
  const side = container.append("div");

  // one button per chain, with your count and the branches you saw under it
  const rows = left.selectAll("div").data(chains).join("div").attr("class", "q4-walk-row");
  const walkButtons = rows.append("button")
      .attr("type", "button")
      .text(c => `Walk into a ${c}`)
      .on("click", (event, c) => visit(c));
  const tally = rows.append("div").attr("class", "q4-walk-tally");
  const minis = rows.append("div").attr("class", "q4-walk-minis");



  // the two big cards
  const cardRow = side.append("div").attr("class", "q4-walk-cards");
  function makeCard(label) {
    const box = cardRow.append("div");
    box.append("div").attr("class", "q4-walk-label").text(label);
    const svg = box.append("svg").attr("width", 84).attr("height", 100).attr("role", "img");
    const g = svg.append("g").attr("transform", "translate(42,50) scale(1,1)");
    const rect = g.append("rect").attr("x", -38).attr("y", -46).attr("width", 76).attr("height", 92).attr("rx", 8);
    const text = g.append("text").attr("text-anchor", "middle").attr("font-weight", 700);
    return {svg, g, rect, text};
  }
  const door = makeCard("On the door");
  const first = makeCard("Worst first inspection");

  // the question, the answer and your score
  const question = side.append("div").attr("class", "q4-walk-question");
  // question.append("p").html("Did this branch ever miss an A at a first inspection, from 2023 to 2026?");
  const questionText = question.append("p");  // the text names the branch, it is filled in visit
  const answers = [{missed: false, label: "No, A every time"}, {missed: true, label: "Yes, it missed once"}];
  question.selectAll("button").data(answers).join("button")
      .attr("type", "button")
      .text(d => d.label)
      .on("click", (event, d) => guess(d.missed));
  const info = side.append("div").attr("class", "q4-walk-info").attr("aria-live", "polite");
  const scoreLine = side.append("p").attr("class", "q4-walk-score");
  side.append("button")
      .attr("type", "button").attr("class", "q4-walk-reset")
      .text("Start over")
      .on("click", () => {
        fill();
        minis.selectAll("*").remove();
        drawEmpty();
        showTally();
      });



  // what each card shows
  function drawUnknown(c) {
    c.rect.attr("fill", noScore).attr("stroke", "none");
    c.text.attr("fill", "white").attr("font-size", 48).attr("y", 17).text("?");
    c.svg.attr("aria-label", "Not shown yet");
  }
  function drawDoor(d) {
    const letter = ["A", "B", "C"].includes(d.card);
    const notYet = d.card === "Not Yet Graded";
    door.rect.attr("fill", cardColor[d.card]).attr("stroke", notYet ? "#9aa0a6" : "none");
    door.text.attr("fill", notYet ? "#9aa0a6" : "white")
        .attr("font-size", letter ? 58 : 13).attr("y", letter ? 20 : 4)
        .text(letter ? d.card : notYet ? "Not graded" : "Pending");
    door.svg.attr("aria-label", `On the door: ${d.card}`);
  }
  function drawFirst(d) {
    first.rect.attr("fill", rangeColor(d.worst)).attr("stroke", "none");
    first.text.attr("fill", "white").attr("font-size", 44).attr("y", 15).text(d.worst);
    first.svg.attr("aria-label", `Worst first inspection: ${d.worst} points`);
  }
  function drawEmpty() {
    drawUnknown(door);
    drawUnknown(first);
    question.style("display", "none");
    walkButtons.attr("disabled", null);
    info.html(`<p class="q4-walk-muted">Pick a chain on the left and walk in.</p>`);
    scoreLine.text("");
  }

  // turn a card to its edge, draw the new face, turn it back
  function turn(c, draw) {
    c.g.interrupt().transition().duration(140)
        .attr("transform", "translate(42,50) scale(0.01,1)")
      .on("end", () => {
        draw();
        c.g.transition().duration(140).attr("transform", "translate(42,50) scale(1,1)");
      });
  }



  // walk in: you only see the door, then you guess
  function visit(c) {
    if (!pools[c].length) pools[c] = all.filter(d => d.chain === c);  // you saw them all, start again
    current = pools[c].splice(Math.floor(Math.random() * pools[c].length), 1)[0];
    turn(door, () => drawDoor(current));
    turn(first, () => drawUnknown(first));
    walkButtons.attr("disabled", true);
    question.style("display", null);
    // info.html(`<p><b>${current.dba}</b>, ${current.boro}. ${current.card === "A" ? "An A" : current.card} on the door since ${monthYear(current.grade_date)}.</p>`);
    questionText.html(`Did <b>${current.dba}</b> in ${current.boro} ever miss an A at a first inspection, from 2023 to 2026?`);
    info.html("");
  }

  function guess(saysMissed) {
    const d = current;
    current = null;
    const missed = d.worst >= 14;
    const right = saysMissed === missed;
    guessed++;
    if (right) correct++;
    seen[d.chain].push(d);

    turn(first, () => drawFirst(d));
    question.style("display", "none");
    walkButtons.attr("disabled", null);

    let verdict;
    if (d.card === "A" && missed) verdict = "It missed an A at a first inspection, and the door still shows an A. From the street you can't tell.";
    else if (d.card === "A") verdict = "It scored in the A range at every first inspection. This A tells the whole story.";
    else verdict = `The door shows ${d.card}${missed ? ", and it missed an A at a first inspection too" : ""}.`;
    const chips = d.visits.map(v =>
      `<span class="q4-walk-chip" style="background:${rangeColor(v.score)}">${shortMonth(v.inspection_date)} <b>${v.score}</b></span>`).join("");
    info.html(`
      <p><b>${right ? "Right!" : "Not this time."}</b> ${verdict}</p>
      <p><b>${d.dba}</b>, ${d.boro}. First inspections: ${chips}</p>`);
    scoreLine.html(`Your guesses: <b>${correct} of ${guessed}</b> right`);

    // a small card under the button, in the color of the worst score
    const mini = minis.filter(x => x === d.chain).append("svg")
        .attr("width", 14).attr("height", 18);
    mini.append("title").text(`${d.dba}, ${d.boro}: on the door ${d.card}, worst first inspection ${d.worst}`);
    const g = mini.append("g").attr("transform", "translate(7,9) scale(0.01)");
    g.append("rect").attr("x", -7).attr("y", -9).attr("width", 14).attr("height", 18).attr("rx", 2.5)
        .attr("fill", rangeColor(d.worst));
    g.append("text").attr("text-anchor", "middle").attr("dy", "0.35em")
        .attr("font-size", d.worst >= 100 ? 6.5 : 8).attr("font-weight", "bold").attr("fill", "white")
        .text(d.worst);
    g.transition().delay(300).duration(200).attr("transform", "translate(7,9) scale(1)");

    showTally();
  }



  // your count and the real share for each chain
  function showTally() {
    tally.html(c => {
      const list = seen[c];
      if (!list.length) return `<span class="q4-walk-muted">not visited yet</span>`;
      const a = list.filter(d => d.card === "A").length;
      const m = list.filter(d => d.worst >= 14).length;
      return `${list.length} visited: ${a} show an A, <b style="color:${missedColor}">${m} missed an A</b> at a first inspection<br>
        <span class="q4-walk-muted">All ${real[c].n} branches: ${Math.round(real[c].missed / real[c].n * 100)}% missed an A at least once</span>`;
    });
  }



  drawEmpty();
  showTally();
  return container.node();
}
