// See https://observablehq.com/framework/config for documentation.
export default {
	title: "Behind the A",

	// Pages in the sidebar, in order. Add one entry per page as you create it
	pages: [
		{ name: "Presentation", path: "/presentation", pager: null },
		{ name: "Poster", path: "/poster", pager: null },
		{ name: "Dataset EDA", path: "/dataset-eda" },
		{ name: "Violation Points", path: "/violations" },
		{ name: "1. Earning an A", path: "/questions/question-1" },
		{ name: "2. A Grades by Neighborhood", path: "/questions/question-2" },
		{ name: "3. Scores by Cuisine", path: "/questions/question-3" },
		{ name: "4. Chain Restaurants", path: "/questions/question-4" },
		{ name: "5. Violations", path: "/questions/question-5" },
		{ name: "6. Pests", path: "/questions/question-6" },
		{
			name: "7. Recovering from a Missed A",
			path: "/questions/question-7",
		},
		{ name: "8. Closures and Reopening", path: "/questions/question-8" },
		{ name: "Key Findings", path: "/findings" },
		{ name: "AI Disclosure", path: "/ai-disclosure" },
	],

	root: "src",

	// Site-wide CSS (Framework defaults plus our tweaks)
	style: "custom-style.css",

	// Article mode: a sidebar toggle that hides the process sections (sketches, first drafts).
	// To mark a section on any page, wrap it in <div class="process"> with a blank line inside each end.	// A classic script, not a module: modules run only after the page is drawn, so the toggle popped in on every page load.
	head: `<script>{
const root = document.documentElement;
root.classList.toggle("article-mode", localStorage.getItem("article-mode") !== "off"); // on by default
const list = document.createElement("ol");
list.id = "article-mode-toggle";
list.innerHTML = '<li>'
	+ '<label for="article-mode-switch">Article Mode</label>'
	+ '<button type="button" class="article-mode-info" aria-label="About Article Mode" aria-describedby="article-mode-tip">'
	+ '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="8" cy="4.75" r="1" fill="currentColor"/><path d="M8 7v5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>'
	+ '</button>'
	+ '<span role="tooltip" id="article-mode-tip">Hides the chart sketches and first drafts, so each page reads as an article. Turn it off to see how each chart was planned.</span>'
	+ '<input id="article-mode-switch" type="checkbox" role="switch">'
	+ '</li>';
const checkbox = list.querySelector("input");
// Escape closes the tooltip (it shows while the button has focus)
list.querySelector("button").onkeydown = event => { if (event.key === "Escape") event.target.blur(); };
checkbox.checked = root.classList.contains("article-mode");
checkbox.onchange = () => {
	root.classList.toggle("article-mode", checkbox.checked);
	localStorage.setItem("article-mode", checkbox.checked ? "on" : "off");
};
// The sidebar is parsed after this script: add the toggle once the parser is past it, before the first paint
const observer = new MutationObserver(() => {
	const sidebar = document.getElementById("observablehq-sidebar");
	if (!sidebar?.nextElementSibling) return;
	observer.disconnect();
	sidebar.append(list);
});
observer.observe(root, {childList: true, subtree: true});
document.addEventListener("DOMContentLoaded", () => observer.disconnect()); // pages without a sidebar
}</script>
<script type="module">
// CSS hides <div class="process"> sections; this hides their entries in the Contents list too
for (const heading of document.querySelectorAll("#observablehq-main .process h2[id]")) {
	document.querySelector(\`#observablehq-toc a[href="#\${heading.id}"]\`)?.parentElement.classList.add("process");
}</script>`,
};
