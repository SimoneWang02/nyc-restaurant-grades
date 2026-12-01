import * as d3 from "npm:d3";
import {unscaledPointer} from "./pointer.js";

// Box plot of first-inspection scores, one row per cuisine, with the counts and the outliers written next to each row
export function cuisineBoxPlot(data, {width, sortBy}) {
    const compact = width < 560;
    const format = d3.format(",");

    const sortOf = {
        "Median score": (a, b) => d3.ascending(a.median, b.median) || d3.descending(a.count, b.count),
        "First inspections": (a, b) => d3.descending(a.count, b.count) || d3.ascending(a.cuisine, b.cuisine),
        "Cuisine name": (a, b) => d3.ascending(a.cuisine, b.cuisine)
    };

    const rows = data.slice().sort(sortOf[sortBy]);

    // Two text columns on the right: the number of first inspections and the outliers not drawn
    const columns = {
        count: compact ? 44 : 110,
        outliers: compact ? 52 : 86
    };

    const margin = {
        top: 52,
        right: columns.count + columns.outliers + 8,
        bottom: 44,
        left: compact ? 112 : 190
    };

    const rowHeight = 18;

    const dims = {
        width: width,
        height: margin.top + rows.length * rowHeight + margin.bottom
    };

    const innerDims = {
        width: dims.width - margin.left - margin.right,
        height: dims.height - margin.top - margin.bottom
    };

    const x = d3.scaleLinear()
        .domain([0, d3.max(rows, d => d.whisker_high)])
        .nice()
        .range([0, innerDims.width]);

    const y = d3.scaleBand()
        .domain(rows.map(d => d.cuisine))
        .range([0, innerDims.height])
        .padding(0.25);

    // Light (few first inspections) to the brand color (many). Log scale: counts go from 50 to thousands
    const color = d3.scaleSequentialLog()
        .domain(d3.extent(rows, d => d.count))
        .interpolator(d3.interpolateRgb("#dcebf1", "#00688F"));

    const container = d3.create("div")
        .attr("class", "q3-boxplot");

    // Legend row: the box colors and the dashed A cutoff line
    const controls = container.append("div")
        .attr("class", "q3-controls");

    controls.append(() => colorLegend());

    const cutoffKey = controls.append("span")
        .attr("class", "q3-cutoff-key");

    cutoffKey.append("svg")
        .attr("width", 10)
        .attr("height", 22)
        .append("line")
        .attr("class", "q3-cutoff")
        .attr("x1", 5)
        .attr("x2", 5)
        .attr("y1", 0)
        .attr("y2", 22);

    cutoffKey.append("span")
        .text("A cutoff: a score of 13 or less earns an A");

    const chartSvg = container.append("svg")
        .attr("width", dims.width)
        .attr("height", dims.height)
        .attr("role", "group")
        .attr("aria-label", "Box plot of first-inspection scores for " + rows.length + " cuisines, sorted by " + sortBy.toLowerCase()
            + ". Medians go from " + d3.min(rows, d => d.median) + " to " + d3.max(rows, d => d.median)
            + ", and in " + rows.filter(d => d.percentile_25 <= 13 && d.percentile_75 >= 14).length
            + " cuisines the middle half of the scores crosses the A cutoff. Tab through the rows to hear each cuisine's numbers.");

    const tooltip = container.append("div")
        .attr("class", "q3-tooltip")
        .style("opacity", 0);

    const chart = chartSvg.append("g")
        .attr("transform", "translate(" + margin.left + ", " + margin.top + ")");

    // Grid lines and score axes, at the top and the bottom because the chart is tall
    chart.append("g")
        .attr("class", "q3-grid")
        .call(d3.axisBottom(x)
            .ticks(compact ? 5 : 10)
            .tickSize(innerDims.height)
            .tickFormat(""))
        .call(axis => axis.select(".domain").remove());

    chart.append("g")
        .call(d3.axisTop(x).ticks(compact ? 5 : 10));

    chart.append("g")
        .attr("transform", "translate(0, " + innerDims.height + ")")
        .call(d3.axisBottom(x).ticks(compact ? 5 : 10));

    chart.append("text")
        .attr("class", "q3-axis-title")
        .attr("x", innerDims.width / 2)
        .attr("y", innerDims.height + 36)
        .attr("text-anchor", "middle")
        .text("First-inspection score (lower is better)");

    // A cutoff between 13 and 14 (moved on top of the boxes once they are drawn)
    const cutoffLine = chart.append("line")
        .attr("class", "q3-cutoff")
        .attr("x1", x(13.5))
        .attr("x2", x(13.5))
        .attr("y1", -6)
        .attr("y2", innerDims.height);

    chart.append("text")
        .attr("class", "q3-cutoff-label")
        .attr("x", x(13.5))
        .attr("y", -32)
        .attr("text-anchor", "middle")
        .text(compact ? "A cutoff" : "A cutoff (13 or less)");

    // Column headers
    const countX = innerDims.width + 8 + columns.count;
    const outliersX = countX + columns.outliers;

    chart.append("text")
        .attr("class", "q3-column-header")
        .attr("x", countX)
        .attr("y", -32)
        .attr("text-anchor", "end")
        .text(compact ? "Count" : "First inspections");

    chart.append("text")
        .attr("class", "q3-column-header")
        .attr("x", outliersX)
        .attr("y", -32)
        .attr("text-anchor", "end")
        .text("Outliers");

    // One group per cuisine; each row can take keyboard focus and is read as one line of numbers
    const rowGroups = chart.append("g")
        .selectAll("g")
        .data(rows)
        .join("g")
        .attr("class", "q3-row")
        .attr("transform", d => "translate(0, " + y(d.cuisine) + ")")
        .attr("tabindex", 0)
        .attr("role", "img")
        .attr("aria-label", d => plainText(rowText(d)));

    // Invisible full-width rectangle, so the whole row reacts to hover
    rowGroups.append("rect")
        .attr("class", "q3-hover-target")
        .attr("x", -margin.left)
        .attr("y", -y.step() * y.paddingInner() / 2)
        .attr("width", dims.width)
        .attr("height", y.step());

    rowGroups.append("text")
        .attr("class", "q3-label")
        .attr("x", -8)
        .attr("y", y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text(d => shortName(d.cuisine))
        .call(label => label.filter(d => shortName(d.cuisine) !== d.cuisine).append("title").text(d => d.cuisine));

    // Whisker line and its two caps
    rowGroups.append("line")
        .attr("class", "q3-whisker")
        .attr("x1", d => x(d.whisker_low))
        .attr("x2", d => x(d.whisker_high))
        .attr("y1", y.bandwidth() / 2)
        .attr("y2", y.bandwidth() / 2);

    rowGroups.selectAll(".q3-cap")
        .data(d => [d.whisker_low, d.whisker_high])
        .join("line")
        .attr("class", "q3-whisker q3-cap")
        .attr("x1", d => x(d))
        .attr("x2", d => x(d))
        .attr("y1", y.bandwidth() * 0.2)
        .attr("y2", y.bandwidth() * 0.8);

    // Box from the 25th to the 75th percentile, colored by the number of first inspections
    rowGroups.append("rect")
        .attr("class", "q3-box")
        .attr("x", d => x(d.percentile_25))
        .attr("y", 0)
        .attr("width", d => Math.max(1, x(d.percentile_75) - x(d.percentile_25)))
        .attr("height", y.bandwidth())
        .attr("fill", d => color(d.count));


    // Counts written next to each row
    rowGroups.append("text")
        .attr("class", "q3-number")
        .attr("x", countX)
        .attr("y", y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text(d => format(d.count));

    rowGroups.append("text")
        .attr("class", "q3-number q3-muted")
        .attr("x", outliersX)
        .attr("y", y.bandwidth() / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text(d => outliersText(d));

    // Hover or keyboard focus: fade the other rows and show the numbers of this one
    rowGroups
        .on("pointerenter", (event, d) => {
            highlight(d);
            showTooltip(event, rowText(d));
        })
        .on("pointermove", (event, d) => showTooltip(event, rowText(d)))
        // On touch, pointerleave fires as soon as the finger lifts: keep the numbers until the next tap
        .on("pointerleave", event => { if (event.pointerType !== "touch") clearHighlight(); })
        .on("mousedown", event => event.preventDefault())  // a click doesn't focus the row: the focus outline is for the keyboard
        .on("focus", (event, d) => {
            highlight(d);
            placeTooltip(margin.left + x(d.percentile_75) + chartSvg.node().offsetLeft,
                margin.top + y(d.cuisine) + y.bandwidth() + chartSvg.node().offsetTop, rowText(d));
        })
        .on("blur", clearHighlight);

    cutoffLine.raise();

    // Median ticks above the cutoff line, so the many medians at exactly 13 stay visible next to it.
    // Each tick is a bit taller than the box so it shows on light and dark boxes
    const medianLines = chart.append("g")
        .attr("pointer-events", "none")
        .selectAll("line")
        .data(rows)
        .join("line")
        .attr("class", "q3-median")
        .attr("x1", d => x(d.median))
        .attr("x2", d => x(d.median))
        .attr("y1", d => y(d.cuisine) - 2)
        .attr("y2", d => y(d.cuisine) + y.bandwidth() + 2);

    function highlight(d) {
        rowGroups.classed("q3-faded", row => row !== d);
        medianLines.classed("q3-faded", row => row !== d);
    }

    function clearHighlight() {
        rowGroups.classed("q3-faded", false);
        medianLines.classed("q3-faded", false);
        hideTooltip();
    }

    function plainText(html) {
        return html.replace(/<br>/g, ". ").replace(/<[^>]+>/g, "");
    }

    function shortName(name) {
        const maxLength = compact ? 16 : 30;
        return name.length > maxLength ? name.slice(0, maxLength - 1) + "…" : name;
    }

    function outliersText(d) {
        if (d.outliers === 0) return "none";
        if (compact) return "+" + format(d.outliers);
        return format(d.outliers) + ", max " + d.max_score;
    }

    function rowText(d) {
        let text = "<strong>" + d.cuisine + "</strong><br>"
            + format(d.count) + " first inspections of " + format(d.restaurants) + " restaurants<br>"
            + "Median " + d.median + ", middle half " + d.percentile_25 + " to " + d.percentile_75 + "<br>"
            + "Whiskers " + d.whisker_low + " to " + d.whisker_high + "<br>";

        if (d.outliers === 0) return text + "No outliers past the upper whisker";
        return text + format(d.outliers) + (d.outliers === 1 ? " outlier" : " outliers") + " above " + d.whisker_high + " (up to " + d.max_score + "), not drawn";
    }

    function showTooltip(event, html) {
        const [pointerX, pointerY] = unscaledPointer(event, container.node());
        placeTooltip(pointerX, pointerY, html);
    }

    // Below and right of the point, or left of it when it would run past the right edge
    function placeTooltip(pointX, pointY, html) {
        // Measure at the left edge, so the old position can't squeeze the width
        tooltip.html(html).style("left", "0px").style("opacity", 1);

        const tooltipWidth = tooltip.node().offsetWidth;
        const left = pointX + 14 + tooltipWidth > dims.width ? pointX - 14 - tooltipWidth : pointX + 14;

        tooltip
            .style("left", Math.max(0, left) + "px")
            .style("top", (pointY + 16) + "px");
    }

    function hideTooltip() {
        tooltip.style("opacity", 0);
    }

    // Gradient legend for the number of first inspections
    function colorLegend() {
        const legendDims = {
            width: 240,
            height: 44
        };

        const legendSvg = d3.create("svg")
            .attr("width", legendDims.width + 16)
            .attr("height", legendDims.height);

        const legendX = d3.scaleLog()
            .domain(color.domain())
            .range([0, legendDims.width]);

        legendSvg.append("text")
            .attr("x", 0)
            .attr("y", 10)
            .attr("font-weight", "bold")
            .text("First inspections per cuisine");

        legendSvg.append("g")
            .selectAll("rect")
            .data(d3.range(0, 1, 1 / 64))
            .join("rect")
            .attr("x", t => t * legendDims.width)
            .attr("y", 16)
            .attr("width", legendDims.width / 64 + 0.5)
            .attr("height", 10)
            .attr("fill", t => color(legendX.invert(t * legendDims.width)));

        const tickValues = [50, 100, 500, 1000, 5000]
            .filter(value => value >= color.domain()[0] && value <= color.domain()[1]);

        legendSvg.append("g")
            .attr("transform", "translate(0, 26)")
            .call(d3.axisBottom(legendX)
                .tickValues(tickValues)
                .tickFormat(format)
                .tickSize(4))
            .call(axis => axis.select(".domain").remove());

        return legendSvg.node();
    }

    return container.node();
}
