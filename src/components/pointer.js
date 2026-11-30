import * as d3 from "npm:d3";

// d3.pointer on an HTML element returns on-screen pixels. When the presentation shrinks or
// enlarges a chart with a CSS transform, tooltips placed with left/top need the unscaled
// position, so divide by the element's current scale (1 on the normal question pages).
export function unscaledPointer(event, node) {
  const scale = node.getBoundingClientRect().width / node.offsetWidth || 1;
  return d3.pointer(event, node).map(value => value / scale);
}
