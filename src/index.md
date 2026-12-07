---
toc: false
---

# Behind the A

## What NYC Restaurant Grades Tell You

Every restaurant in New York has to post its letter grade by the door, and many of us use that card to decide where to eat. But the grade is a single letter, and it says very little about what the inspector actually found.

This site looks at what an A really tells a diner: how restaurants earn it, where and for which kinds of restaurants it is harder to get, which violations are behind low scores, and what happens to restaurants that fail. The first surprise comes early: scores pile up right at the edge of the A cutoff. We are not trying to rank restaurants or blame inspectors.

---

## How grading works

Every violation adds points, so a lower score is better, and 0 to 13 points is an A. If a restaurant scores more than 13 on its first inspection, it does not get a grade right away. The city says an inspector usually comes back within a month ([Q7](./questions/question-7) shows it often takes longer), and the second visit decides the grade: 14 to 27 is a B and 28 or more is a C. A restaurant that gets a B or C can post Grade Pending until its hearing. Inspectors can also close a restaurant on the spot if they find a public health hazard.

So an A on the door can come from a clean first inspection, or from a failed first inspection followed by a better second one. On our charts, A is blue, B is green and C is orange, like the cards.

---

## Questions

1. [How does a restaurant earn its A, and how are first-inspection scores distributed?](./questions/question-1)
2. [How much does the share of A grades vary by borough and neighborhood?](./questions/question-2)
3. [How much do scores differ by cuisine?](./questions/question-3)
4. [Do branches of the same chain get similar grades?](./questions/question-4)
5. [Which violations are cited most often, and what share are critical?](./questions/question-5)
6. [Where do mice, cockroaches and flies show up most?](./questions/question-6)
7. [Do restaurants that miss an A on the first inspection recover at the re-inspection?](./questions/question-7)
8. [Which restaurants get closed, and how long does it take them to reopen?](./questions/question-8)

The [Key Findings](./findings) page puts the eight answers together, and the [final write-up](./writeup) sums up the whole project.

---

## Poster

The whole project on one 36 × 24 in page, for the poster session. Open it as a [web page](./poster), or click the preview for the print-ready PDF.

```js
html`<a class="poster-preview" href=${FileAttachment("poster.pdf").href} target="_blank" rel="noopener">
  <img src=${FileAttachment("images/poster-preview.jpg").href} alt="The Behind the A poster: open the print-ready PDF">
</a>`
```

How we used AI to make the poster is listed on the [AI Disclosure](./ai-disclosure) page.

<style>
.poster-preview { display: block; max-width: 640px; text-decoration: none; }
.poster-preview img { display: block; width: 100%; border: 1px solid var(--theme-foreground-faintest); border-radius: 6px; box-shadow: 0 2px 10px rgb(0 0 0 / 0.12); transition: box-shadow 0.15s; }
.poster-preview:hover img, .poster-preview:focus-visible img { box-shadow: 0 4px 18px rgb(0 0 0 / 0.22); }
</style>

---

## Data

[DOHMH New York City Restaurant Inspection Results](https://data.cityofnewyork.us/Health/DOHMH-New-York-City-Restaurant-Inspection-Results/43nn-pn8j) from NYC Open Data. Health Department inspectors collect it during unannounced inspections. The file covers restaurants that are currently open and roughly their last three years of inspections. We work from a dated copy so our numbers do not shift while we write.

The neighborhood maps for Q2 and Q6 use the 2010 Neighborhood Tabulation Areas from the NYC Department of City Planning, since those match the neighborhood codes in the inspection data.

---

## Team: Night's Watch

- **Simone Wang** (sw7317): Q1 to Q3
- **Yiyang Zhang** (yz12500): Q4 to Q6
- **Yabo Wang** (yw10450): Q7 and Q8

Each member's AI use, milestone by milestone, is on the [AI Disclosure](./ai-disclosure) page. Pages with charts made with AI also say so in a box on the page.

---

## Setup

The site is live at [simonewang02.github.io/nyc-restaurant-grades](https://simonewang02.github.io/nyc-restaurant-grades/). To run it locally, install Node.js, then run `npm install` and `npm run dev` in the repository and open http://127.0.0.1:3000. The [README](https://github.com/SimoneWang02/nyc-restaurant-grades#readme) has the full instructions, including how to rebuild the data.

<div class="article-note">

---

The question pages open as articles. Turn off **Article Mode** in the sidebar to see how each chart was made: the data steps, the sketch and any drafts, the changes since Milestone 3 and the AI disclosure.

</div>
