# Behind the A: What NYC Restaurant Grades Tell You

Every New York restaurant posts a letter grade by its door. This project looks at what an A actually tells a diner: how restaurants earn it, where and for whom it is harder to get, which violations are behind low scores, and what happens to restaurants that fail. Built with Observable Framework and D3 for NYU CS-GY 6313 Information Visualization (Fall 2026).

**Live site:** https://simonewang02.github.io/nyc-restaurant-grades/

## Team: Night's Watch

- Simone Wang (sw7317)
- Yabo Wang (yw10450)
- Yiyang Zhang (yz12500)

## Questions

1. How does a restaurant earn its A, and how are first-inspection scores distributed?
2. How much does the share of A grades vary by borough and neighborhood?
3. How much do scores differ by cuisine?
4. Do branches of the same chain get similar grades?
5. Which violations are cited most often, and what share of them are critical?
6. Where do mice, roaches and flies show up most?
7. Do restaurants that miss an A on the first inspection recover at the re-inspection?
8. Which restaurants get closed, and how long does it take them to reopen?

## Data

- **DOHMH New York City Restaurant Inspection Results** (NYC Open Data, `43nn-pn8j`): https://data.cityofnewyork.us/d/43nn-pn8j
  Collected by NYC Health Department inspectors during unannounced inspections. One row per violation per inspection; covers currently active restaurants and about three years of inspections. Updated daily, so we work from a dated snapshot.
- **2010 Neighborhood Tabulation Areas** (NYC Department of City Planning), used as the base map for Q2 and Q6. The inspection data uses 2010 NTA codes, so the maps use 2010 NTAs too (not the newer 2020 ones). NYC Open Data no longer has the 2010 NTA boundary file, so we build it from DCP's [2010 Census Tracts](https://data.cityofnewyork.us/City-Government/2010-Census-Tracts/bmjq-373p) table: 2010 NTAs are made of whole tracts, and merging the tracts by their `ntacode` gives the NTA shapes (`scripts/download-nta-boundaries.py`, output `src/data/nta-2010.json`).

The raw CSV is large and is not stored in this repo. Download it to `data/raw/` (ignored by git):

```
https://data.cityofnewyork.us/api/views/43nn-pn8j/rows.csv?accessType=DOWNLOAD
```

## Scripts

```bash
python3 scripts/download.py   # use NYC API to download today's raw data and store it in data/raw
python3 scripts/explore.py    # returns the shape of the CSV and the header columns
python3 scripts/clean.py      # drops never-inspected restaurants, fixes types, splits into 3 tables in data/interim
```

`clean.py` writes three tables to `data/interim/` (ignored by git, rebuilt from the raw CSV):

```
restaurants.csv   one row per restaurant (CAMIS)
inspections.csv   one row per inspection (CAMIS + date + type)
violations.csv    one row per cited violation
```

## Run the site

Fetch today's data using NYC API and store it in data/raw (make sure to have at least one CSV before processing the data)

```bash
python3 scripts/download.py
```

Requires Node.js 18 or later.

```bash
npm install
npm run dev       # preview at http://127.0.0.1:3000, reloads on save
npm run build     # static site in dist/
npm run clean     # clear the Framework cache
```

## Repo layout

```
observablehq.config.js          site title, sidebar order and stylesheet
src/custom-style.css            site-wide CSS (Framework defaults plus our tweaks)
src/index.md                    home page
src/questions/question-N.md     one page per question (1 to 8)
src/milestone-2/                Milestone 2 versions of pages that changed later, with their data (Q7, Q8)
src/markdown-cheatsheet.md      Markdown and Framework syntax reference (temporary)
Milestone1_Proposal.pdf         Milestone 1 proposal
feedbacks/                      Milestone 1 and 2 feedback from the instructors
docs/                           Milestone 2 write-up for Q4-Q6
```

## Work Distribution

### Q1-Q3 (Simone Wang)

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

### Q4-Q6 (Yiyang Zhang)

Run after `clean.py`. The scripts use pandas, and the sketch base charts are manually created with matplotlib (`pip install pandas matplotlib`), then hand-drawn in Milestone 1.

```bash
python3 scripts/download-nta-lookup.py                # 2010 NTA code -> name list, saved in data/reference/
python3 scripts/question-specific/question-4.py       # chain branches, their current grade (shared with Q2) and their first inspection scores
python3 scripts/question-specific/question-5.py       # citations per violation code, and how often each code comes with a missed A
python3 scripts/question-specific/question-6.py       # pest citation rates by NTA and cuisine
python3 scripts/question-specific/plot-q4-q6.py       # base charts for the Milestone 2 sketches, saved to ../q4-q6-figures/
```

- Each script writes CSV and JSON files to `src/data/` (`q4-*`, `q5-*`, `q6-*`), which the Q4, Q5 and Q6 pages read. The D3 charts are in those pages.
- The Q4 scores, Q5 and Q6 use routine initial inspections from 2023-01-01 to 2026-10-29 (set in `scripts/question-specific/common.py`). The Q4 grade cards use each branch's current grade, same as Q2.
- A score over 13 counts as a missed A, in the Q4 score chart and the Q5 scatter.
- Q6 compares groups with at least 30 inspections (`MIN_INSPECTIONS` in `question-6.py`). Unknown, Other and Bottled Beverages are not cuisines, so they are left out of the cuisine comparison.
- The Q6 map uses `src/data/nta-2010.json`, the same shapes as the Q2 map.
- The NTA names come from DCP's [2010 Census Tracts](https://data.cityofnewyork.us/City-Government/2010-Census-Tracts/bmjq-373p) table (`ntacode`, `ntaname`), downloaded on 2026-11-02.
- `data/manual/q4-name-decisions.csv` lists the 12 chain names we checked by hand, with a reason and a source link for each.
- The Milestone 2 write-up for these questions is kept in [docs/Milestone2_Q4-Q6_draft.md](docs/Milestone2_Q4-Q6_draft.md).

### Q7-Q8 (Yabo Wang)

Run after `clean.py`. Q7 and Q8 use the October 30, 2026 download (`inspections_2026-10-30.csv`). Its first inspections from 2023-01-01 to 2026-10-29 match the November 2 snapshot used by Q1 (9,877 scoring 14–27, 8,141 scoring 28+, 1,647 before 2023), and both end on 2026-10-29. A newer download gives slightly different counts. The scripts use pandas and numpy; `question-7.py` also imports the grade-card names from `common.py`.

```bash
python3 scripts/question-specific/question-7.py   # pairs each first inspection with its re-inspection
python3 scripts/question-specific/question-8.py   # follows each closure to its reopening
```

- Both write small CSV and JSON files to `src/data/` (`q7-*`, `q8-*`), which the Q7 and Q8 pages read. These files are committed, so the pages work without rerunning the scripts. Each summary file records the snapshot (the raw file's name) and the window.
- Follow-up ends at the latest inspection date in the snapshot (2026-10-29) for both questions. When a re-inspection or a reopening is missing, the label names the rule that applies (for example "no re-inspection on file, first inspection within 365 days of the end of follow-up"), not the restaurant's real status.
- Q7 and Q8 use the same window as Q1, Q3, Q5 and Q6: first inspections (Q7) and closures (Q8) from 2023-01-01 to 2026-10-29 (`START` and `END` in `common.py`). Each page states its window next to the charts.
- The Milestone 2 versions of both pages and their data are kept unchanged in `src/milestone-2/` (on the site: `/milestone-2/question-7` and `/milestone-2/question-8`).

## AI Disclosure

### Simone Wang

**Milestone 2 (as submitted):** Used Claude (Opus 5.5) to help set up the Observable Framework site and the GitHub Pages deployment, scaffold and check the download, cleaning and Q1–Q3 scripts, find background sources, and polish the writing.

**Milestone 3:** I fixed the data time window and the grade grouping across questions for the M2 feedback, and wrote my own D3 version of the Q1 histogram. I used Claude (Opus 5.5) to make a reference D3 chart for Q1, the Q2 map (including the 2010 NTA boundary file and `download-nta-boundaries.py`) and the Q3 box plot, as stated in the AI Disclosure box on each page.

**Milestone 4 (presentation):** I used Claude (Opus 5.5) to build the click-through presentation page (`src/presentation.md`): the step layout, the photo cover with the magnifying-glass title, the Backstage link and the Start button, and the slide text drafted from our results. To reuse the charts in the talk, Claude moved the D3 code of the Q1–Q8 pages into shared files in `src/components/` without changing the charts, and merged Yabo's Milestone 4 Q7–Q8 changes into them. I chose the format, the order of the steps and the visual design, and reviewed every step before submitting.

### Yiyang Zhang

for milestone 2, I used ChatGPT to get suggestions on optimizing the project's directory structure, translate several technical terms, and rewrite tens of words or sentences in the documentation to improve readability. I also made 5-10 searches using Google Gemini. ChatGPT also helped me for color selection.

For milestone 3, I used ChatGPT to polish the text for description sentences(for grammar and clarity), and I also asked once to ChatGPT to find is there any error in milestone 2 write-up for Q4-Q6, it helped me identify one directory error(adopted), and gave me some improve advises(not adopted because they are not errors). For the charts, I did not use gen AI tools, but I did ask Gemini to search for ~20 coding information and documentation.

### Yabo Wang

**Milestone 2 (as submitted):** Used Claude to write Python scripts, verify how Q7 pairs first inspections with re-inspections and how Q8 matches closures to reopenings, and polish the text of the Q7 and Q8 pages.

*Added in Milestone 3:* I wrote most of the Matplotlib code for the Q7 and Q8 sketches myself, following the charts planned in our proposal.

**Milestone 3:** I wrote the first drafts of the Q7 and Q8 pages with working D3 charts (Q7: band selector, two recovery shares, score histogram; Q8: days-closed histogram, violations at closures), ran the scripts on the data, checked the results and decided what to keep; the final pages keep my band selection, the two recovery shares and both Q8 charts. I used Claude (Opus 5.5) to rewrite and extend the charts, update the data scripts for the M2 feedback and edit the text.

**Milestone 4:** I used Claude (Opus 5.5) to turn the Q7 and Q8 pages into article sections: restructure them, add the overview bar and the denominator switch (Q7) and the annotations, sort switch and pest coloring (Q8), redesign the chart colors and labels, draft the text from our results, look up the city rules cited in the text, draft Q7–Q8 text for the team's introduction and conclusion, and test the pages before submission. I decided what to change and reviewed the pages and the numbers before submitting. The data and the scripts are unchanged from Milestone 3.
