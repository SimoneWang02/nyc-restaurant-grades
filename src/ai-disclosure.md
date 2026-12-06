---
toc: true
---

# AI Disclosure

Each team member lists how they used AI tools, milestone by milestone. Charts made with AI are also marked in an "AI Disclosure" box on their own page.

## Simone Wang

**Milestone 2 (as submitted):** Used Claude (Opus 5.5) to help set up the Observable Framework site and the GitHub Pages deployment, scaffold and check the download, cleaning and Q1–Q3 scripts, find background sources, and polish the writing.

**Milestone 3:** I fixed the data time window and the grade grouping across questions for the M2 feedback, and wrote my own D3 version of the Q1 histogram. I used Claude (Opus 5.5) to make a reference D3 chart for Q1, the Q2 map (including the 2010 NTA boundary file and `download-nta-boundaries.py`) and the Q3 box plot, as stated in the AI Disclosure box on each page.

**Milestone 4:** I used Claude (Opus 5.5) to check the Q1–Q3 pages against the Milestone 4 requirements and to turn Q1 into an article: Claude reorganized the page (the chart and findings first, the data steps, sketch and first draft hidden in Article Mode), and drafted the "Why the Drop at 14?", "Answer" and "Changes Since Milestone 3" sections, which I reviewed and edited. A Claude subagent critiqued the Q1 chart, and Claude made the fixes I chose: a title that states the finding, an x-axis label that says lower is better, larger labels and a summary for screen readers. I decided the page structure and what goes in Article Mode. A second subagent check led to more chart fixes: whole-number y-axis ticks, the tooltip wording and touch behavior, readable cutoff labels, an overview strip that shows the long tail with a drag hint, view buttons that show the current view, and a smaller chart height on the presentation slide. I used Claude the same way for Q2: it reorganized the page into an article and drafted the "What the grades mean here" note, the "Answer" and the "Changes Since Milestone 3" sections. Two Claude subagents reviewed the Q2 page and map, and Claude made the fixes I chose: keyboard and screen-reader access to the zoom, tooltips that stay on touch and flip at the right edge, hatched gray areas, grade and back buttons in the same style as Q1, and clearer page text. For Q3, Claude reorganized the page into an article in the same way, drafted the "Answer" and "Changes Since Milestone 3" sections, and made the chart fixes I chose after a subagent review (medians above the cutoff line, keyboard, screen-reader and touch access, 12px labels). A last subagent review read Q1 to Q3 together, and Claude made them consistent: hooks that hand off from one question to the next, linked cross-references, and matching captions. At my request, Claude also colored the Q1 bars and the Q2 map with the team's grade-card colors (A blue, B green, C orange), and updated the home page: who did what, a link to this page, a note on Article Mode, and setup instructions. The Q1 to Q3 data and scripts are unchanged from Milestone 3.

**Milestone 5 (presentation):** I used Claude (Opus 5.5) to build the click-through presentation page (`src/presentation.md`): the step layout, the photo cover with the magnifying-glass title, the Backstage link and the Start button, and the slide text drafted from our results. To reuse the charts in the talk, Claude moved the D3 code of the Q1–Q8 pages into shared files in `src/components/` without changing the charts, and merged Yabo's Milestone 4 Q7–Q8 changes into them. I chose the format, the order of the steps and the visual design, and reviewed every step before submitting.

**Milestone 5 (poster):** I used Claude (Opus 5.5) to build the print-ready poster page (`src/poster.md`) from the site's shared chart components: the 36 × 24 in layout in three story rows, the charts restyled for print (text sized in printed points, grade colors only for the A, B and C score ranges, one red for Critical violations and pests), the headline, chart key and "why it matters" text drafted from our results, the conclusion panel and the QR codes. Claude also checked the poster against the poster requirements and added the pointer to this page. I chose the layout and the visual design, and reviewed the poster and its numbers before printing.

## Yiyang Zhang

for milestone 2, I used ChatGPT(GPT6.1 Astra or Sol) to get suggestions on optimizing the project's directory structure, translate several technical terms, and rewrite tens of words or sentences in the documentation to improve readability. I also made 5-10 searches using Google Gemini. ChatGPT also helped me for color selection.

For milestone 3, I used ChatGPT(GPT 6.1 sol) to polish the text for description sentences(for grammar and clarity), and I also asked once to ChatGPT to find is there any error in milestone 2 write-up for Q4-Q6, it helped me identify one directory error(adopted), and gave me some improve advises(not adopted because they are not errors). For the charts, I did not use gen AI tools, but I did ask Gemini to search for ~20 coding information and documentation.

For Milestone 4, I used ChatGPT (GPT 6.1 sol) to get advice on combining the Q4-Q6 pages into an article layout. I also asked for advice about improving chart designs, which details are shown in each Question's page. I also used it to improve the grammar and clarity of the descriptions. I asked ChatGPT to find a NYC restaurant visualization website I had seen before, but it could not find the page. For the charts, I did not use generative AI to write the chart code. I used Gemini in Google Search to look up coding documentation and examples.

## Yabo Wang

**Milestone 2 (as submitted):** Used Claude to write Python scripts, verify how Q7 pairs first inspections with re-inspections and how Q8 matches closures to reopenings, and polish the text of the Q7 and Q8 pages.

_Added in Milestone 3:_ I wrote most of the Matplotlib code for the Q7 and Q8 sketches myself, following the charts planned in our proposal.

**Milestone 3:** I wrote the first drafts of the Q7 and Q8 pages with working D3 charts (Q7: band selector, two recovery shares, score histogram; Q8: days-closed histogram, violations at closures), ran the scripts on the data, checked the results and decided what to keep; the final pages keep my band selection, the two recovery shares and both Q8 charts. I used Claude (Opus 5.5) to rewrite and extend the charts, update the data scripts for the M2 feedback and edit the text.

**Milestone 4:** I used Claude (Opus 5.5) to turn the Q7 and Q8 pages into article sections: restructure them, add the overview bar and the denominator switch (Q7) and the annotations, sort switch and pest coloring (Q8), redesign the chart colors and labels, draft the text from our results, look up the city rules cited in the text, draft Q7–Q8 text for the team's introduction and conclusion, and test the pages before submission. I decided what to change and reviewed the pages and the numbers before submitting. The data and the scripts are unchanged from Milestone 3.
