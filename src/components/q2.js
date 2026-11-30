import * as d3 from "npm:d3";
import {unscaledPointer} from "./pointer.js";
import * as topojson from "npm:topojson-client";

// Remembers the zoomed-in borough, so switching the grade keeps the current view
const mapState = {borough: null};

// Choropleth of the share of restaurants with the selected grade: boroughs first, click to zoom in to NTAs
export function gradeMap(topology, ntaRows, boroughRows, {width, grade, minRestaurants}) {
    const columnOf = {
        "A": "count_A",
        "B": "count_B",
        "C": "count_C",
        "Grade Pending": "count_grade_pending",
        "Not Yet Graded": "count_not_graded"
    };

    // One hue per grade, light (low share) to dark (high share)
    const colorsOf = {
        "A": d3.interpolateBlues,
        "B": d3.interpolateOranges,
        "C": d3.interpolateReds,
        "Grade Pending": d3.interpolatePurples,
        "Not Yet Graded": d3.interpolateGreens
    };

    const column = columnOf[grade];
    const format = d3.format(",");
    const percent = d3.format(".1%");
    const shareOf = row => row.total_count ? row[column] / row.total_count : 0;
    const isColored = row => !row.gray_reason;

    const rowOfNta = new Map(ntaRows.map(row => [row.nta, row]));
    const rowOfBorough = new Map(boroughRows.map(row => [row.boro, row]));

    // NTA shapes, and borough shapes made by merging the NTAs of each borough
    const ntaFeatures = topojson.feature(topology, topology.objects.ntas).features
        .map(feature => ({...feature, row: rowOfNta.get(feature.properties.nta)}));

    const boroughFeatures = boroughRows.map(row => ({
        type: "Feature",
        row: row,
        geometry: topojson.merge(topology, topology.objects.ntas.geometries
            .filter(geometry => rowOfNta.get(geometry.properties.nta).boro === row.boro))
    }));

    // Fixed scale for the selected grade, shared by the borough and NTA views:
    // from the lowest to the highest share among the colored NTAs
    const color = d3.scaleSequential()
        .domain(d3.extent(ntaRows.filter(isColored), shareOf))
        .interpolator(t => colorsOf[grade](0.1 + 0.9 * t))
        .clamp(true);

    const dims = {
        width: width,
        height: Math.min(640, Math.round(width * 0.95))
    };

    const container = d3.create("div")
        .attr("class", "q2-map");

    // Legend, gray key and back button above the map
    const controls = container.append("div")
        .attr("class", "q2-controls");

    controls.append(() => colorLegend());

    const grayKey = controls.append("span")
        .attr("class", "q2-gray-key");

    grayKey.append("span")
        .attr("class", "q2-swatch");

    grayKey.append("span")
        .text("Gray: park, cemetery or airport, or fewer than " + minRestaurants + " restaurants");

    const backButton = controls.append("button")
        .attr("type", "button")
        .text("Back to all boroughs")
        .on("click", () => zoomTo(null));

    const chartSvg = container.append("svg")
        .attr("width", dims.width)
        .attr("height", dims.height)
        .attr("role", "img")
        .attr("aria-label", "Map of New York City colored by the share of restaurants with grade " + grade);

    const tooltip = container.append("div")
        .attr("class", "q2-tooltip")
        .style("opacity", 0);

    const projection = d3.geoMercator()
        .fitExtent([[10, 10], [dims.width - 10, dims.height - 10]], {type: "FeatureCollection", features: ntaFeatures});

    const path = d3.geoPath(projection);

    // Clicking the water goes back to all boroughs
    chartSvg.append("rect")
        .attr("width", dims.width)
        .attr("height", dims.height)
        .attr("fill", "transparent")
        .on("click", () => zoomTo(null));

    const chart = chartSvg.append("g");

    const ntaPaths = chart.append("g")
        .selectAll("path")
        .data(ntaFeatures)
        .join("path")
        .attr("class", "q2-nta")
        .attr("d", path)
        .attr("fill", d => isColored(d.row) ? color(shareOf(d.row)) : "var(--q2-gray)")
        .on("pointerenter pointermove", (event, d) => showTooltip(event, ntaText(d.row)))
        .on("pointerleave", hideTooltip);

    const boroughPaths = chart.append("g")
        .selectAll("path")
        .data(boroughFeatures)
        .join("path")
        .attr("class", "q2-borough")
        .attr("d", path)
        .attr("fill", d => color(shareOf(d.row)))
        .on("click", (event, d) => zoomTo(d.row.boro))
        .on("pointerenter pointermove", (event, d) => showTooltip(event, boroughText(d.row)))
        .on("pointerleave", hideTooltip);

    function countsText(row) {
        return percent(shareOf(row)) + " " + grade
            + " (" + format(row[column]) + " of " + format(row.total_count) + " restaurants)";
    }

    function boroughText(row) {
        return "<strong>" + row.boro + "</strong><br>" + countsText(row)
            + "<br><em>Click to see its neighborhoods</em>";
    }

    function ntaText(row) {
        const title = "<strong>" + row.nta_name + "</strong> (" + row.nta + ", " + row.boro + ")<br>";
        if (isColored(row)) return title + countsText(row);
        return title + "Gray: " + row.gray_reason + "<br>" + format(row.total_count) + " restaurants";
    }

    function showTooltip(event, html) {
        const [pointerX, pointerY] = unscaledPointer(event, container.node());

        tooltip
            .style("opacity", 1)
            .style("left", Math.min(pointerX + 14, dims.width - 260) + "px")
            .style("top", Math.max(0, pointerY - 60) + "px")
            .html(html);
    }

    function hideTooltip() {
        tooltip.style("opacity", 0);
    }

    // Zoom to a borough (its NTAs show, the other boroughs fade) or back to all boroughs (null)
    function zoomTo(borough, duration = 750) {
        mapState.borough = borough;
        hideTooltip();

        let transform = d3.zoomIdentity;

        if (borough) {
            const feature = boroughFeatures.find(d => d.row.boro === borough);
            const [[left, top], [right, bottom]] = path.bounds(feature);
            const scale = Math.min(8, 0.9 / Math.max((right - left) / dims.width, (bottom - top) / dims.height));

            transform = d3.zoomIdentity
                .translate(dims.width / 2, dims.height / 2)
                .scale(scale)
                .translate(-(left + right) / 2, -(top + bottom) / 2);
        }

        chart.transition()
            .duration(duration)
            .attr("transform", transform);

        ntaPaths.classed("q2-hidden", d => d.row.boro !== borough);

        boroughPaths
            .classed("q2-hidden", d => d.row.boro === borough)
            .classed("q2-faded", d => borough !== null && d.row.boro !== borough);

        backButton.style("visibility", borough ? "visible" : "hidden");
    }

    // Gradient legend with the numbers of the scale
    function colorLegend() {
        const legendDims = {
            width: 260,
            height: 44
        };

        const legendSvg = d3.create("svg")
            .attr("width", legendDims.width + 12)
            .attr("height", legendDims.height);

        const legendX = d3.scaleLinear()
            .domain(color.domain())
            .range([0, legendDims.width]);

        legendSvg.append("text")
            .attr("x", 0)
            .attr("y", 10)
            .attr("font-weight", "bold")
            .text("Share of restaurants with " + grade);

        legendSvg.append("g")
            .selectAll("rect")
            .data(d3.range(0, 1, 1 / 64))
            .join("rect")
            .attr("x", t => t * legendDims.width)
            .attr("y", 16)
            .attr("width", legendDims.width / 64 + 0.5)
            .attr("height", 10)
            .attr("fill", t => color(legendX.invert(t * legendDims.width)));

        legendSvg.append("g")
            .attr("transform", "translate(0, 26)")
            .call(d3.axisBottom(legendX)
                .ticks(5)
                .tickFormat(d3.format(".0%"))
                .tickSize(4))
            .call(axis => axis.select(".domain").remove());

        return legendSvg.node();
    }

    zoomTo(mapState.borough, 0);

    return container.node();
}
