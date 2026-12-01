---
title: Violation Points
---

# How many points is each violation worth?

An inspector writes up each problem they find as a violation. Each violation adds points to the inspection's score, and a lower score is better: **0 to 13 points is an A, 14 to 27 is a B, and 28 or more is a C**.

A violation is not worth a fixed number of points. The inspector also gives it a **condition level**, from I to V, for how bad that one violation is: how many times it was seen, how widespread it is, or how risky it is. For example, one food item held too warm is level I, and four or more are level IV. How serious each *kind* of violation is shows in its type and its points instead: critical violations start at 5 points, and most general violations start at 2 and top out at 5. Level V is usually for a public health hazard that is not fixed during the inspection. It is worth 28 points, which is a C on its own.

The table below lists the points for each level. A blank cell means that level does not apply to that violation. The open data lists the violation code for each citation, but not its condition level, so we can only say how many points each code *can* add.

```js
const points = FileAttachment("data/violation-points.csv").csv({typed: true});
```

```js
const levels = ["level_1", "level_2", "level_3", "level_4", "level_5"];
const rows = points
    .map(d => ({...d, most: d3.max(levels, level => d[level])}))
    .sort((a, b) => d3.descending(a.most, b.most) || d3.descending(d3.min(levels, level => a[level]), d3.min(levels, level => b[level])) || d3.ascending(a.code, b.code));
const searchInput = Inputs.search(rows, {placeholder: "Search violations, such as mice or temperature", width: "100%"});
searchInput.classList.add("search-bar"); // full-width search bar (custom-style.css)
const search = view(searchInput);
```

```js
display(Inputs.table(search, {
    layout: "auto",
    select: false,
    rows: Infinity, // render every row up front: the table's lazy loading assumes one-line rows, so wrapped rows never load past the first screen
    maxHeight: 700,
    columns: ["code", "description", "category", ...levels, "most"],
    header: {code: "Code", description: "Violation", category: "Type", level_1: "Level I", level_2: "Level II", level_3: "Level III", level_4: "Level IV", level_5: "Level V", most: "Most points"},
    format: {description: d => html`<span style="white-space: normal">${d}</span>`},
    width: {code: 50, description: 420}
}));
```

Source: Appendix 23-A of the city's food service inspection rules ([Chapter 23 of Title 24 of the Rules of the City of New York](https://www.nyc.gov/assets/doh/downloads/pdf/about/healthcode/health-code-chapter23.pdf)). The appendix writes codes without the leading zero (2G instead of 02G). Codes that start with 28- carry a fine but no points, so they are not in this table.

<div class="process">

## How this table was made

The points come from the scoring worksheet in Appendix 23-A, read from the city's PDF. The violation text is the description from the inspection dataset, so it matches the wording on the other pages. For codes that never appear in our data, and for 02A (whose dataset text lists every cooking temperature), the text comes from the appendix.

<div class="warning" label="AI Disclosure">
  I asked Claude (Opus 5.5) to find where the city publishes the points for each violation and to make this page. Claude read the points table from the PDF with a script, checked a sample of rows by hand, and wrote the page text and the table code, which I reviewed.
</div>

</div>
