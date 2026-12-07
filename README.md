<div align="center">

# Behind the A

### What NYC Restaurant Grades Tell You

**Team Night's Watch:** Simone Wang (sw7317) · Yabo Wang (yw10450) · Yiyang Zhang (yz12500)<br>
NYU CS-GY 6313 Information Visualization, Fall 2026 · Built with Observable Framework and D3

**[Live site](https://simonewang02.github.io/nyc-restaurant-grades/)** · **[Poster (PDF)](src/poster.pdf)** · **[Final write-up (PDF)](docs/Milestone5_writeup.pdf)** · **[Milestone 4 write-up](docs/Milestone4_writeup.md)**

[Deliverables](#final-deliverables) · [Run the site](#run-the-site) · [Questions](#questions) · [Data](#data) · [Rebuild the data](#rebuild-the-data-optional) · [Work Distribution](#work-distribution) · [Milestones](#milestones) · [AI Disclosure](#ai-disclosure)

</div>

Every New York restaurant posts a letter grade by its door. This project looks at what an A actually tells a diner: how restaurants earn it, where and for whom it is harder to get, which violations are behind low scores, and what happens to restaurants that fail.

## Final deliverables

<table>
<tr>
<td width="60%" valign="top">
<a href="src/poster.pdf"><img src="src/images/poster-preview.jpg" alt="The Behind the A poster: click to open the print-ready PDF" width="100%"></a>
<p align="center"><b>Poster: the final presentation deliverable</b> (36 x 24 in)<br><a href="https://simonewang02.github.io/nyc-restaurant-grades/poster">web page</a> · <a href="src/poster.pdf">print-ready PDF</a></p>
</td>
<td width="40%" valign="middle">
<a href="https://simonewang02.github.io/nyc-restaurant-grades/presentation"><img src="src/images/presentation-preview.jpg" alt="The cover of the presentation: click to open it on the live site" width="100%"></a>
<p align="center"><b>Presentation</b> (extra, alongside the poster)<br><a href="https://simonewang02.github.io/nyc-restaurant-grades/presentation">click-through slides</a></p>
</td>
</tr>
</table>

- **Final write-up:** [`docs/Milestone5_writeup.pdf`](docs/Milestone5_writeup.pdf), printed from the [write-up page](https://simonewang02.github.io/nyc-restaurant-grades/writeup) (`src/writeup.md`)
- **Milestone 4 write-up:** [`docs/Milestone4_writeup.md`](docs/Milestone4_writeup.md): the question articles, team contributions and changes since Milestone 3
- **Dashboard (live site):** https://simonewang02.github.io/nyc-restaurant-grades/ (to run it on your computer, see [Run the site](#run-the-site))
- **Key Findings:** [the answers to all eight questions on one page](https://simonewang02.github.io/nyc-restaurant-grades/findings)
- **Poster:** [web page](https://simonewang02.github.io/nyc-restaurant-grades/poster) and the print-ready PDF [`src/poster.pdf`](src/poster.pdf) (36 x 24 in)
- **Presentation:** [click-through slides](https://simonewang02.github.io/nyc-restaurant-grades/presentation)
- **Earlier milestones:** the [Milestones](#milestones) table lists the branch and commit of each one

## Run the site

Requires Node.js 18 or later. From the repo root:

```bash
npm install
npm run dev       # preview at http://127.0.0.1:3000, reloads on save
npm run build     # static site in dist/
npm run clean     # clear the Framework cache
```

> [!TIP]
> The processed data the pages read is committed in `src/data/`, so nothing needs to be downloaded. Rebuilding it from NYC Open Data is optional: see [Rebuild the data](#rebuild-the-data-optional).

## Questions

Each question is one article on the site.

| # | Question | Article | By |
| --- | --- | --- | --- |
| 1 | How does a restaurant earn its A, and how are first-inspection scores distributed? | [Earning an A](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-1) | Simone Wang |
| 2 | How much does the share of A grades vary by borough and neighborhood? | [A Grades by Neighborhood](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-2) | Simone Wang |
| 3 | How much do scores differ by cuisine? | [Scores by Cuisine](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-3) | Simone Wang |
| 4 | Do branches of the same chain get similar grades? | [Chain Restaurants](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-4) | Yiyang Zhang |
| 5 | Which violations are cited most often, and what share of them are critical? | [Violations](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-5) | Yiyang Zhang |
| 6 | Where do mice, roaches and flies show up most? | [Pests](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-6) | Yiyang Zhang |
| 7 | Do restaurants that miss an A on the first inspection recover at the re-inspection? | [Recovering from a Missed A](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-7) | Yabo Wang |
| 8 | Which restaurants get closed, and how long does it take them to reopen? | [Closures and Reopening](https://simonewang02.github.io/nyc-restaurant-grades/questions/question-8) | Yabo Wang |

The [Key Findings](https://simonewang02.github.io/nyc-restaurant-grades/findings) page sums up the answers.

## Data

- **DOHMH New York City Restaurant Inspection Results** (NYC Open Data, `43nn-pn8j`): https://data.cityofnewyork.us/d/43nn-pn8j<br>
  Collected by NYC Health Department inspectors during unannounced inspections. One row per violation per inspection; covers currently active restaurants and about three years of inspections. Updated daily, so we work from a dated snapshot.
- **2010 Neighborhood Tabulation Areas** (NYC Department of City Planning), used as the base map for Q2 and Q6. The inspection data uses 2010 NTA codes, so the maps use 2010 NTAs too (not the newer 2020 ones). NYC Open Data no longer has the 2010 NTA boundary file, so we build it from DCP's [2010 Census Tracts](https://data.cityofnewyork.us/City-Government/2010-Census-Tracts/bmjq-373p) table: 2010 NTAs are made of whole tracts, and merging the tracts by their `ntacode` gives the NTA shapes (`scripts/download-nta-boundaries.py`, output `src/data/nta-2010.json`).

**Access.** The raw CSV (one file per snapshot, well over GitHub's 100 MB file limit) is not stored in this repo, so it has to be downloaded from NYC Open Data, with `scripts/download.py` or by hand from the link below, into `data/raw/` (ignored by git). The data is public: no account or API key is needed. It is updated daily, so a new download gives slightly different numbers. The cleaned tables in `data/interim/` are also too large for the repo and are rebuilt by `clean.py`. The small processed files the site reads are committed in `src/data/`, and the 2010 NTA shapes in `src/data/nta-2010.json`.

```
https://data.cityofnewyork.us/api/views/43nn-pn8j/rows.csv?accessType=DOWNLOAD
```

## Rebuild the data (optional)

Only needed to refresh the numbers from a newer snapshot; the site runs without it. `download.py` fetches the raw CSV from NYC Open Data. If the city's server is down (a 503 error), it tries three times, then stops with a message: try again later, or download the CSV by hand from the link above.

Run every step from the repo root, in this order. It needs Python 3 with `pip install pandas numpy matplotlib`, and Node.js for the last step.

```bash
python3 scripts/download.py                       # 1. raw CSV -> data/raw/inspections_<date>.csv
python3 scripts/clean.py                          # 2. split into 3 tables -> data/interim/
python3 scripts/eda.py                            # 3. dataset summary -> src/data/eda.json
python3 scripts/download-nta-lookup.py            # 4. NTA code -> name list -> data/reference/ (Q2 and Q6 need it)
python3 scripts/question-specific/question-1.py   # 5. one script per question -> src/data/qN-*
python3 scripts/question-specific/question-2.py
python3 scripts/question-specific/question-3.py
python3 scripts/question-specific/question-4.py
python3 scripts/question-specific/question-5.py
python3 scripts/question-specific/question-6.py
python3 scripts/question-specific/question-7.py
python3 scripts/question-specific/question-8.py
npm run build                                     # 6. the site with the new numbers -> dist/
```

Every script reads the newest `data/raw/inspections_*.csv`. Not needed for the site: `scripts/explore.py` prints the CSV's shape and columns, `scripts/download-nta-boundaries.py` rebuilds the map shapes (its output is committed), and `question-specific/plot-q4-q6.py` draws the Milestone 2 sketch base charts. Each member's section under [Work Distribution](#work-distribution) explains their scripts.

`clean.py` writes three tables to `data/interim/` (ignored by git, rebuilt from the raw CSV):

```
restaurants.csv   one row per restaurant (CAMIS)
inspections.csv   one row per inspection (CAMIS + date + type)
violations.csv    one row per cited violation
```

<details>
<summary><b>Repo layout</b></summary>

```
observablehq.config.js          site title, sidebar order and stylesheet
src/custom-style.css            site-wide CSS (Framework defaults plus our tweaks)
src/index.md                    home page
src/questions/question-N.md     one page per question (1 to 8)
src/findings.md                 key findings: the answers to all eight questions on one page
src/writeup.md                  final write-up page, printed to docs/Milestone5_writeup.pdf
src/presentation.md             click-through presentation
src/poster.md, src/poster.pdf   36 x 24 in poster page and its print-ready PDF
src/milestone-2/                Milestone 2 versions of pages that changed later, with their data (Q4 to Q8)
src/ai-disclosure.md            AI use by each team member, per milestone
Milestone1_Proposal.pdf         Milestone 1 proposal
feedbacks/                      Milestone 1 to 4 feedback from the instructors
docs/                           Milestone 2 write-up for Q4-Q6, Milestone 4 write-up, final write-up PDF
```

</details>

## Work Distribution

Each member made the data scripts, the D3 charts and the article for their questions. Simone Wang also built the site itself (the Observable Framework setup and deployment, the home page and the Article Mode switch), the presentation, the poster, the Key Findings page and the write-ups. The notes below explain each member's scripts and the choices behind their numbers. Click a name to open them.

<details>
<summary><b>Q1-Q3: Simone Wang</b></summary>

Run after `clean.py`. The scripts use pandas (`pip install pandas`).

```bash
python3 scripts/question-specific/question-1.py   # number of first inspections per score
python3 scripts/question-specific/question-2.py   # current grade per restaurant (shared with Q4), counted by NTA and borough
python3 scripts/question-specific/question-3.py   # box plot numbers of first-inspection scores per cuisine
python3 scripts/download-nta-boundaries.py        # 2010 NTA shapes for the Q2 map (needs Node.js, runs mapshaper with npx)
```

- Each script writes CSV and JSON files to `src/data/` (`q1-*`, `q2-*`, `q3-*`), which the Q1, Q2 and Q3 pages read.
- `question-2.py` needs the NTA name list from `scripts/download-nta-lookup.py` (in `data/reference/`). The map shapes only need to be rebuilt if the source changes; `src/data/nta-2010.json` is in the repo.
- Q1 and Q3 use only first inspections ("Cycle Inspection / Initial Inspection") that have a score, from 2023-01-01 to 2026-10-29 (the same window as Q5 and Q6, set in `scripts/question-specific/common.py`).
- Q3 keeps cuisines with at least 50 first inspections (`MIN_COUNT` in `question-3.py`).

</details>

<details>
<summary><b>Q4-Q6: Yiyang Zhang</b></summary>

Run after `clean.py`. The scripts use pandas, and the sketch base charts are manually created with matplotlib (`pip install pandas matplotlib`), then hand-drawn in Milestone 2.

```bash
python3 scripts/download-nta-lookup.py                # 2010 NTA code -> name list, saved in data/reference/
python3 scripts/question-specific/question-4.py       # chain branches, their current grade (shared with Q2) and their first inspection scores
python3 scripts/question-specific/question-5.py       # citations per violation code, and how often each code comes with a missed A
python3 scripts/question-specific/question-6.py       # pest citation rates by NTA and cuisine
python3 scripts/question-specific/plot-q4-q6.py       # base charts for the Milestone 2 sketches, saved to ../q4-q6-figures/
```

- Each script writes CSV and JSON files to `src/data/` (`q4-*`, `q5-*`, `q6-*`), which the Q4, Q5 and Q6 pages read. The D3 charts are in `src/components/`. `q4-flip.js`, `q5-sheet.js` and `q6-maps.js` are new in Milestone 4. `q4.js`, `q5.js` and `q6.js` keep the Milestone 3 charts, the Q4 score chart and the presentation still use them.
- The Q4 scores, Q5 and Q6 use routine initial inspections from 2023-01-01 to 2026-10-29 (set in `scripts/question-specific/common.py`). The Q4 grade cards use each branch's current grade, same as Q2.
- A score over 13 counts as a missed A, in the Q4 charts and the Q5 scatter.
- Q6 compares groups with at least 30 inspections (`MIN_INSPECTIONS` in `question-6.py`). Unknown, Other and Bottled Beverages are not cuisines, so they are left out of the cuisine comparison.
- The Q6 maps use `src/data/nta-2010.json`, the same shapes as the Q2 map.
- The NTA names come from DCP's [2010 Census Tracts](https://data.cityofnewyork.us/City-Government/2010-Census-Tracts/bmjq-373p) table (`ntacode`, `ntaname`), downloaded on 2026-11-02.
- `data/manual/q4-name-decisions.csv` lists the 12 chain names we checked by hand, with a reason and a source link for each.
- The Milestone 2 write-up for these questions is kept in [docs/Milestone2_Q4-Q6_draft.md](docs/Milestone2_Q4-Q6_draft.md).
- The Milestone 2 pages for Q4, Q5 and Q6 and their data are kept unchanged in `src/milestone-2/`. The Milestone 3 versions are kept at [commit 7d99b2b](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/7d99b2b7810f15eaac4526d9d70e6e9bf1f7dbe1/src/questions). Each page links to both at the bottom.
- The charts are drawn at the width of the page. On a phone the wide charts scroll sideways.

</details>

<details>
<summary><b>Q7-Q8: Yabo Wang</b></summary>

Run after `clean.py`. Q7 and Q8 use the October 30, 2026 download (`inspections_2026-10-30.csv`). Its first inspections from 2023-01-01 to 2026-10-29 match the November 2 snapshot used by Q1 (9,877 scoring 14 to 27, 8,141 scoring 28+, 1,647 before 2023), and both end on 2026-10-29. A newer download gives slightly different counts. The scripts use pandas and numpy; `question-7.py` also imports the grade-card names from `common.py`.

```bash
python3 scripts/question-specific/question-7.py   # pairs each first inspection with its re-inspection
python3 scripts/question-specific/question-8.py   # follows each closure to its reopening
```

- Both write small CSV and JSON files to `src/data/` (`q7-*`, `q8-*`), which the Q7 and Q8 pages read. These files are committed, so the pages work without rerunning the scripts. Each summary file records the snapshot (the raw file's name) and the window.
- Follow-up ends at the latest inspection date in the snapshot (2026-10-29) for both questions. When a re-inspection or a reopening is missing, the label names the rule that applies (for example "no re-inspection on file, first inspection within 365 days of the end of follow-up"), not the restaurant's real status.
- Q7 and Q8 use the same window as Q1, Q3, Q5 and Q6: first inspections (Q7) and closures (Q8) from 2023-01-01 to 2026-10-29 (`START` and `END` in `common.py`). Each page states its window next to the charts.
- The Milestone 2 versions of both pages and their data are kept unchanged in `src/milestone-2/` (on the site: `/milestone-2/question-7` and `/milestone-2/question-8`).

</details>

## Milestones

| Milestone | Where to find it |
| --- | --- |
| 1. Proposal | [`Milestone1_Proposal.pdf`](Milestone1_Proposal.pdf) |
| 2. Data and sketches | branch [`feat/milestone-2`](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/feat/milestone-2), commit [`f06420e`](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/f06420e8b1a7defd3622200c6de0a0d484571755) |
| 3. D3 visualizations | branch [`feat/milestone-3`](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/feat/milestone-3), commit [`d5c0465`](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/d5c0465a2f94b0ba35a49999f323f8010f68d256) |
| 4. Second draft | branch [`feat/milestone-4`](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/feat/milestone-4), commit [`e533e98`](https://github.com/SimoneWang02/nyc-restaurant-grades/tree/e533e9848e0fcdf639058fb439e7a8dbb716f174), write-up [`docs/Milestone4_writeup.md`](docs/Milestone4_writeup.md) |
| 5. Final submission | branch `main`, write-up [`docs/Milestone5_writeup.pdf`](docs/Milestone5_writeup.pdf) |

The instructors' feedback on Milestones 1 to 4 is in [`feedbacks/`](feedbacks/).

## AI Disclosure

The full statement for each member, milestone by milestone, is on the site's [AI Disclosure](https://simonewang02.github.io/nyc-restaurant-grades/ai-disclosure) page (`src/ai-disclosure.md`), and every chart made with AI says so in a box on its own page.

| Member | Models | AI-aided parts | Human-made parts | Purpose |
| --- | --- | --- | --- | --- |
| Simone Wang | Claude (Opus 5.5) | Site setup and deployment; scaffolding and checking the download, cleaning and Q1 to Q3 scripts; the reference Q1 chart, the Q2 map (with its 2010 NTA boundary file) and the Q3 box plot; turning Q1 to Q3 into articles and drafting their Answer and Changes sections; chart fixes after Claude reviews; the presentation and poster pages; the Key Findings page, the Milestone 4 and final write-ups and the README updates | The hand-written D3 Q1 histogram; the Milestone 3 data-window and grade-grouping fixes; the page structure, the presentation's format, order and design, and the poster's layout and design; review and editing of every AI-made part | Writing and checking code, building charts, drafting text from our results, reviewing pages against the requirements |
| Yiyang Zhang | ChatGPT (GPT-6.1 Astra and Sol); Gemini in Google Search | Wording, grammar and translation of the descriptions; advice on the repo structure, colors, page and article layout and chart design; one error check of the Milestone 2 write-up | All Q4 to Q6 chart code, written without generative AI | Clearer writing, design advice, looking up coding documentation (Gemini) |
| Yabo Wang | Claude (Opus 5.5) | Writing and checking the Q7 and Q8 scripts and how they match records; rewriting and extending the D3 charts; turning the pages into article sections, the chart redesign and text drafts; looking up the city rules cited in the text; testing the pages | Most of the Matplotlib sketch code; the first drafts of the Q7 and Q8 pages with working D3 charts; running and checking the data; deciding what to keep and change | Writing and checking code, redesigning charts, drafting text |

The poster's AI use is in Simone's row; the poster points to the AI Disclosure page. The final write-up (`docs/Milestone5_writeup.pdf`) has the same table.
