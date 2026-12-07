# Milestone 4 Write-up: Behind the A

**Team Night's Watch:** Simone Wang (sw7317), Yabo Wang (yw10450), Yiyang Zhang (yz12500)

- **Live site:** https://simonewang02.github.io/nyc-restaurant-grades/
- **Milestone 4 version of the code:** branch [`feat/milestone-4`](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/feat/milestone-4). The question pages on the live site are unchanged since then.
- **AI disclosure:** the [AI Disclosure](https://simonewang02.github.io/nyc-restaurant-grades/ai-disclosure) page lists each member's AI use, milestone by milestone.

## Question articles

Each question is one article on the site. The pages open in Article Mode: the question, the charts, what they show and the answer. Turn Article Mode off (sidebar switch) to also see the data steps, the sketches, the earlier drafts, the changes since Milestone 3 and each page's AI disclosure box.

| # | Question | Article | Author |
| --- | --- | --- | --- |
| 1 | How does a restaurant earn its A, and how are first-inspection scores distributed? | [Earning an A](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-1) | Simone Wang |
| 2 | How much does the share of A grades vary by borough and neighborhood? | [A Grades by Neighborhood](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-2) | Simone Wang |
| 3 | How much do scores differ by cuisine? | [Scores by Cuisine](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-3) | Simone Wang |
| 4 | Do branches of the same chain get similar grades? | [Chain Restaurants](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-4) | Yiyang Zhang |
| 5 | Which violations are cited most often, and what share are critical? | [Violations](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-5) | Yiyang Zhang |
| 6 | Where do mice, cockroaches and flies show up most? | [Pests](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-6) | Yiyang Zhang |
| 7 | Do restaurants that miss an A on the first inspection recover at the re-inspection? | [Recovering from a Missed A](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-7) | Yabo Wang |
| 8 | Which restaurants get closed, and how long does it take them to reopen? | [Closures and Reopening](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-8) | Yabo Wang |

## Team contributions

- **Simone Wang:** Q1 to Q3: the data scripts, her own D3 histogram for Q1, and the Q1 to Q3 articles. The site itself: the Observable Framework setup and deployment, the home page, the Article Mode switch and the work-in-progress presentation page.
- **Yiyang Zhang:** Q4 to Q6: the data scripts, the chain name checks, the D3 charts (the card wall, the inspector-sheet charts and the three pest maps) and the Q4 to Q6 articles.
- **Yabo Wang:** Q7 and Q8: the data scripts, the D3 charts (the inspection-cycle overview, the recovery flow, the wait and days-closed histograms and the closing-violation chart) and the Q7 and Q8 articles.

How each member used AI is on the [AI Disclosure](https://simonewang02.github.io/nyc-restaurant-grades/ai-disclosure) page and in a box on each question page.

## Changes since Milestone 3

**Across the site.** Every question page is now an article: question, charts, what they show and the answer first, with the process (data steps, sketches, drafts, tables) folded away behind the Article Mode switch. The charts use the same grade-card colors on every page (A blue, B green, C orange), and the home page now explains how grading works, who did what and how to run the site. The data and the scripts are the same as in Milestone 3 for all eight questions.

Each page lists its own changes in full in its "Changes since Milestone 3" section (Article Mode off). In short:

- **Q1.** The bars are colored by the A, B and C ranges, and a second line marks where the C range starts. The title states the finding, the x-axis says lower is better, the labels are larger, and screen readers get a one-sentence summary. The explanation of the drop at 14 moved from the sketch notes into the page.
- **Q2.** The map works with a keyboard and a screen reader, gray areas are hatched, and tooltips stay on touch screens. A note explains what the grade cards mean and that closed restaurants are not in the data.
- **Q3.** The medians at 13 are drawn above the cutoff line, the rows can be read with a keyboard, a screen reader or a tap, and the sort buttons match the other pages.
- **Q4.** The dot chart became a wall of grade cards that flip: the front is the card on the door, the back is the branch's worst first-inspection score. The score chart uses the same three colors as the card backs.
- **Q5.** Both charts look like an inspector's sheet, with an icon per violation theme (pests, hands, temperature, cleaning, other). The scatter plot has theme buttons, and handwritten notes point at 10F, cockroaches and hand washing.
- **Q6.** The map with a pest menu became three small maps, one per pest. The dot chart shows all three pests per row and is linked to the maps on hover. The cuisine panel is now labeled "Cuisine (citywide)", as the Milestone 3 feedback asked.
- **Q7.** A new overview bar shows the whole inspection cycle. The flow is colored by outcome, has a switch between the two denominators and keyboard access, and the histogram marks the share re-inspected within 30 days. The text cites the city's rules on re-inspection timing and on which card stays up.
- **Q8.** The closure bar labels the reopened share. The days-closed chart marks the share within two weeks and the median. The violation chart can be sorted two ways and colors the pest codes to connect with Q6. The text cites the city's rule on which card goes back up after a reopening.

## Since the Milestone 4 submission

Following the Milestone 4 feedback:

- **Poster:** a [poster page](https://simonewang02.github.io/nyc-restaurant-grades/poster) in the sidebar, with its print-ready PDF linked from the home page.
- **Key findings:** a [Key Findings](https://simonewang02.github.io/nyc-restaurant-grades/findings) page after Q8 that answers all eight questions on one page.
- **Running the site:** the README now starts with `npm install` and `npm run dev`. The processed data is in the repo, so the site does not need `scripts/download.py`. The 503 came from the NYC Open Data server; the script now retries and explains what to do when the server is down.
