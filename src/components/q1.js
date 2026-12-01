import * as d3 from "npm:d3";
import {unscaledPointer} from "./pointer.js";

export function scoreHistogram(data, {width, q1}) {
    const margin = 60;

    const dims = {
        width: width,
        height: 500
    };

    const innerDims = {
        width: dims.width - 2 * margin,
        height: dims.height - 2 * margin
    };

    const chartSvg = d3.create("svg")
        .attr("width", dims.width)
        .attr("height", dims.height);

    const chart = chartSvg.append("g")
        .attr("transform", `translate(${margin}, ${margin})`)
        .attr("width", innerDims.width)
        .attr("height", innerDims.height);

    const x = d3.scaleBand()
        .domain(data.map(d => d.score))
        .range([0, innerDims.width]);

    const y = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.count)])
        .range([innerDims.height, 0]);

    const bars = chart.selectAll("rect")
        .data(data)
        .join("rect")
        .attr("x", d => x(d.score))
        .attr("y", d => y(d.count))
        .attr("width", x.bandwidth())
        .attr("height", d => innerDims.height - y(d.count))
        .attr("fill", "var(--color-accent)");

    bars.append("title")
        .text(d => "Score " + d.score + ": " + d3.format(",")(d.count) + " First-Inspections");

    chart.append("g")
        .attr("transform", `translate(${0}, ${innerDims.height})`)
        .call(d3.axisBottom(x));

    chart.append("g")
        .call(d3.axisLeft(y));

    chart.append("text")
        .attr("x", innerDims.width / 2)
        .attr("y", innerDims.height + margin - 20)
        .attr("font-weight", "bold")
        .attr("text-anchor", "middle")
        .text("Score");

    chart.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerDims.height / 2)
        .attr("y", -45)
        .attr("font-weight", "bold")
        .attr("text-anchor", "middle")
        .text("Number of First-Inspections");
    
    chart.append("text")
        .attr("x", innerDims.width / 2)
        .attr("y", -20)
        .attr("font-weight", "bold")
        .attr("text-anchor", "middle")
        .text("Distribution of First-Inspection Scores (" + q1.start.slice(0, 4) + " - " + q1.end.slice(0, 4) + ")");

    return chartSvg.node();
}

// Histogram of scores with an overview strip: brushing the strip picks the scores shown above
// The scores shown, kept across re-renders so resizing the window or rotating a phone keeps the zoom.
// shortcut: one value per page, fine while each page draws this chart once
let savedRange = null;

export function scoreHistogramBrush(data, {width, q1, height = 500}) {
    const margin = 60;
    const cutoff = 13;
    const initialRange = savedRange ?? [0, 50];

    const dims = {
        width: width,
        height: height
    };

    const innerDims = {
        width: dims.width - 2 * margin,
        height: dims.height - 2 * margin
    };

    const overviewDims = {
        height: 50
    };

    const format = d3.format(",");
    const percent = d3.format(".1%");
    const total = d3.sum(data, d => d.count);
    const maxScore = d3.max(data, d => d.score);
    const countOf = new Map(data.map(d => [d.score, d.count]));
    const isA = d => d.score <= cutoff;
    const cCutoff = 27;  // 14 to 27 would be a B, 28 or more a C, if the visit were graded
    // Grade-card colors shared with Q4 and Q7: A blue, B green, C orange
    const rangeClass = d => isA(d) ? "q1-a" : d.score <= cCutoff ? "q1-b" : "q1-c";

    const container = d3.create("div")
        .attr("class", "q1-chart");

    // Legend and view buttons above the chart
    const controls = container.append("div")
        .attr("class", "q1-controls");

    const legend = controls.append("div")
        .attr("class", "q1-legend");

    for (const [className, label] of [["q1-a", "0-13: A on the spot"], ["q1-b", "14-27: no A yet, would be a B"], ["q1-c", "28 or more: no A yet, would be a C"]]) {
        const item = legend.append("span");

        item.append("span")
            .attr("class", "q1-swatch " + className);

        item.append("span")
            .text(label);
    }

    const buttons = controls.append("div")
        .attr("class", "q1-buttons");

    // Main chart
    // Screen readers get a one-sentence summary instead of the bars
    const chartSvg = container.append("svg")
        .attr("width", dims.width)
        .attr("height", dims.height)
        .attr("role", "img")
        .attr("aria-label", "Bar chart of " + format(total) + " first-inspection scores from " + q1.start + " to " + q1.end
            + ". A score of 0 to 13 earns an A, and lower is better. " + format(countOf.get(cutoff)) + " first inspections score 13, the last A score, but only "
            + format(countOf.get(cutoff + 1)) + " score 14. The highest score is " + maxScore + ".");

    const chart = chartSvg.append("g")
        .attr("transform", `translate(${margin}, ${margin})`);

    const tooltip = container.append("div")
        .attr("class", "q1-tooltip")
        .style("opacity", 0);

    const x = d3.scaleBand()
        .range([0, innerDims.width]);

    const y = d3.scaleLinear()
        .range([innerDims.height, 0]);

    const gridGroup = chart.append("g")
        .attr("class", "q1-grid");

    const barsGroup = chart.append("g");

    const cRangeGroup = chart.append("g")
        .attr("class", "q1-c-line");

    const cutoffGroup = chart.append("g")
        .attr("class", "q1-cutoff");

    const hoverGroup = chart.append("g");

    const xAxisGroup = chart.append("g")
        .attr("transform", `translate(0, ${innerDims.height})`);

    const yAxisGroup = chart.append("g");

    chart.append("text")
        .attr("x", innerDims.width / 2)
        .attr("y", innerDims.height + margin - 20)
        .attr("font-weight", "bold")
        .attr("text-anchor", "middle")
        .text("Inspection score (violation points, lower is better)");

    chart.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerDims.height / 2)
        .attr("y", -45)
        .attr("font-weight", "bold")
        .attr("text-anchor", "middle")
        .text("Number of first inspections");

    // The title states the finding; phones get the short version so it fits
    chart.append("text")
        .attr("class", "q1-title")
        .attr("x", innerDims.width / 2)
        .attr("y", -20)
        .attr("font-weight", "bold")
        .attr("text-anchor", "middle")
        .text(innerDims.width < 400 ? "Scores pile up below the A cutoff" : "Scores pile up just below the A cutoff, then drop at 14");

    // Bars: at most 24px wide, 2px gap, 4px rounded top, square at the baseline
    function barPath(d) {
        if (d.count === 0) return "";

        const barWidth = Math.min(24, Math.max(1, x.step() - 2));
        const left = x(d.score) + (x.step() - barWidth) / 2;
        const bottom = y(0);
        const top = y(d.count);
        const radius = Math.min(4, barWidth / 2, bottom - top);

        return "M" + left + "," + bottom
            + "V" + (top + radius)
            + "Q" + left + "," + top + " " + (left + radius) + "," + top
            + "H" + (left + barWidth - radius)
            + "Q" + (left + barWidth) + "," + top + " " + (left + barWidth) + "," + (top + radius)
            + "V" + bottom + "Z";
    }

    function showTooltip(event, d) {
        const [pointerX, pointerY] = unscaledPointer(event, container.node());

        tooltip
            .style("opacity", 1)
            .style("left", Math.min(pointerX + 14, dims.width - 240) + "px")
            .style("top", Math.max(0, pointerY - 70) + "px")
            .html("<strong>Score " + d.score + "</strong><br>"
                + format(d.count) + (d.count === 1 ? " first inspection (" : " first inspections (")
                + (d.count > 0 && d.count / total < 0.001 ? "<0.1%" : percent(d.count / total)) + ")<br>"
                + (isA(d) ? "A on the spot"
                    : "No A at this visit (" + (d.score <= cCutoff ? "B" : "C") + " range), a re-inspection follows"));
    }

    function hideTooltip() {
        tooltip.style("opacity", 0);
        barsGroup.selectAll("path").classed("q1-faded", false);
    }

    function update([low, high]) {
        hideTooltip();
        const shown = data.filter(d => d.score >= low && d.score <= high);

        x.domain(shown.map(d => d.score));

        y.domain([0, d3.max(shown, d => d.count) || 1])
            .nice();

        // Tick every 1, 2, 5, 10... scores, whichever keeps the labels apart
        const tickStep = [1, 2, 5, 10, 20, 25, 50].find(step => step * x.step() >= 28) ?? 50;

        xAxisGroup.call(d3.axisBottom(x)
            .tickValues(shown.map(d => d.score).filter(score => score % tickStep === 0))
            .tickSizeOuter(0));

        // Counts are whole numbers: no 0.2 ticks when the window only has a few inspections
        const yTicks = y.ticks(5).filter(Number.isInteger);

        yAxisGroup.call(d3.axisLeft(y)
            .tickValues(yTicks)
            .tickFormat(format)
            .tickSize(0)
            .tickPadding(8));

        yAxisGroup.select(".domain").remove();

        gridGroup.selectAll("line")
            .data(yTicks)
            .join("line")
            .attr("x1", 0)
            .attr("x2", innerDims.width)
            .attr("y1", d => y(d))
            .attr("y2", d => y(d));

        barsGroup.selectAll("path")
            .data(shown, d => d.score)
            .join("path")
            .attr("class", rangeClass)
            .attr("d", barPath);

        // Hover targets cover the whole column, so short and empty bars are easy to hit.
        // Named listeners (.fade, .tip), so the second pointerenter doesn't replace the first
        hoverGroup.selectAll("rect")
            .data(shown, d => d.score)
            .join("rect")
            .attr("x", d => x(d.score))
            .attr("y", 0)
            .attr("width", x.step())
            .attr("height", innerDims.height)
            .attr("fill", "transparent")
            .on("pointerenter.fade", (event, d) => barsGroup.selectAll("path").classed("q1-faded", bar => bar.score !== d.score))
            .on("pointerenter.tip pointermove.tip", showTooltip)
            // On touch, pointerleave fires as soon as the finger lifts, so the tooltip stays until the next tap or view
            .on("pointerleave", event => { if (event.pointerType !== "touch") hideTooltip(); });

        // Cutoff line between 13 and 14, with the two counts it separates
        const cutoffShown = low <= cutoff && high >= cutoff + 1;
        const cutoffX = cutoffShown ? x(cutoff + 1) : 0;
        const compact = innerDims.width < 400;  // phones: shorter labels so they fit
        const textOnLeft = cutoffX > innerDims.width - (compact ? 80 : 190);
        const cutoffLabels = [
            "A cutoff",
            (compact ? "" : "Score ") + cutoff + ": " + format(countOf.get(cutoff)) + (compact ? "" : " first inspections"),
            (compact ? "" : "Score ") + (cutoff + 1) + ": " + format(countOf.get(cutoff + 1))
        ];

        cutoffGroup.selectAll("line")
            .data(cutoffShown ? [cutoffX] : [])
            .join("line")
            .attr("x1", d => d)
            .attr("x2", d => d)
            .attr("y1", 0)
            .attr("y2", innerDims.height);

        cutoffGroup.selectAll("text")
            .data(cutoffShown ? cutoffLabels : [])
            .join("text")
            .attr("x", textOnLeft ? cutoffX - 6 : cutoffX + 6)
            .attr("y", (d, i) => 12 + i * 15)
            .attr("text-anchor", textOnLeft ? "end" : "start")
            .attr("font-weight", (d, i) => i === 0 ? "bold" : "normal")
            .text(d => d);

        // A lighter line where the B range ends and the C range starts, below the A cutoff labels
        const cLineShown = low <= cCutoff && high >= cCutoff + 1;
        const cLineX = cLineShown ? x(cCutoff + 1) : 0;
        const cTextOnLeft = cLineX > innerDims.width - 110;

        cRangeGroup.selectAll("line")
            .data(cLineShown ? [cLineX] : [])
            .join("line")
            .attr("x1", d => d)
            .attr("x2", d => d)
            .attr("y1", 0)
            .attr("y2", innerDims.height);

        cRangeGroup.selectAll("text")
            .data(cLineShown ? ["C range from 28"] : [])
            .join("text")
            .attr("x", cTextOnLeft ? cLineX - 6 : cLineX + 6)
            .attr("y", 57)
            .attr("text-anchor", cTextOnLeft ? "end" : "start")
            .text(d => d);
    }

    // Overview strip with every score, and a brush that picks the scores shown above
    // Hidden from screen readers: the buttons give the same two views
    const overviewSvg = container.append("svg")
        .attr("width", dims.width)
        .attr("height", overviewDims.height + 46)
        .attr("aria-hidden", "true");

    const overview = overviewSvg.append("g")
        .attr("transform", `translate(${margin}, 20)`);

    overview.append("text")
        .attr("class", "q1-overview-hint")
        .attr("y", -6)
        .text("Drag to choose the scores shown above");

    const overviewX = d3.scaleLinear()
        .domain([0, maxScore + 1])
        .range([0, innerDims.width]);

    // Square root, so the long tail of small counts stays visible in the strip
    const overviewY = d3.scaleSqrt()
        .domain([0, d3.max(data, d => d.count)])
        .range([overviewDims.height, 0]);

    overview.selectAll("rect")
        .data(data.filter(d => d.count > 0))
        .join("rect")
        .attr("class", rangeClass)
        .attr("x", d => overviewX(d.score))
        .attr("y", d => overviewY(d.count))
        .attr("width", Math.max(0.5, overviewX(1) - overviewX(0) - 0.5))
        .attr("height", d => overviewDims.height - overviewY(d.count));

    overview.append("g")
        .attr("transform", `translate(0, ${overviewDims.height})`)
        .call(d3.axisBottom(overviewX)
            .ticks(Math.max(4, width / 90))
            .tickSizeOuter(0));

    overview.append("text")
        .attr("x", -8)
        .attr("y", overviewDims.height / 2 + 4)
        .attr("font-weight", "bold")
        .attr("text-anchor", "end")
        .text("All");

    // Turn a brush selection into whole scores, at least 10 of them
    function toScores([left, right]) {
        let low = Math.max(0, Math.round(overviewX.invert(left)));
        let high = Math.min(maxScore, Math.round(overviewX.invert(right)) - 1);

        if (high - low < 9) {
            high = Math.min(maxScore, low + 9);
            low = Math.max(0, high - 9);
        }

        return [low, high];
    }

    function toPixels([low, high]) {
        return [overviewX(low), overviewX(high + 1)];
    }

    const brush = d3.brushX()
        .extent([[0, 0], [innerDims.width, overviewDims.height]])
        .on("brush end", ({selection, sourceEvent, type}) => {
            // A click without a drag clears the brush: put back the current view
            if (!selection) {
                brushGroup.call(brush.move, toPixels(savedRange ?? initialRange));
                return;
            }

            const range = toScores(selection);
            update(range);
            savedRange = range;
            buttons.selectAll("button")
                .attr("aria-pressed", view => view.range[0] === range[0] && view.range[1] === range[1]);

            // Snap the brush to whole scores when the drag ends
            if (type === "end" && sourceEvent) {
                brushGroup.call(brush.move, toPixels(range));
            }
        });

    const brushGroup = overview.append("g")
        .call(brush);

    const views = [
        {label: "Around the cutoff (0-50)", range: [0, 50]},
        {label: "All scores (0-" + maxScore + ")", range: [0, maxScore]}
    ];

    buttons.selectAll("button")
        .data(views)
        .join("button")
        .attr("type", "button")
        .text(view => view.label)
        .on("click", (event, view) => brushGroup.transition().duration(400).call(brush.move, toPixels(view.range)));

    brushGroup.call(brush.move, toPixels(initialRange));

    return container.node();
}
