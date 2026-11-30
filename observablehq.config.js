// See https://observablehq.com/framework/config for documentation.
export default {
	title: "Behind the A",

	// Pages in the sidebar, in order. Add one entry per page as you create it
	pages: [
		{ name: "Presentation", path: "/presentation", pager: null },
		{ name: "Dataset EDA", path: "/dataset-eda" },
		{ name: "1. Earning an A", path: "/questions/question-1" },
		{ name: "2. A grades by neighborhood", path: "/questions/question-2" },
		{ name: "3. Scores by cuisine", path: "/questions/question-3" },
		{ name: "4. Chain restaurants", path: "/questions/question-4" },
		{ name: "5. Violations", path: "/questions/question-5" },
		{ name: "6. Pests", path: "/questions/question-6" },
		{
			name: "7. Recovering from a missed A",
			path: "/questions/question-7",
		},
		{ name: "8. Closures and reopening", path: "/questions/question-8" },
		{ name: "AI Disclosure", path: "/ai-disclosure" },
		{ name: "Markdown cheatsheet", path: "/markdown-cheatsheet" },
	],

	root: "src",

	// Site-wide CSS (Framework defaults plus our tweaks)
	style: "custom-style.css",
};
