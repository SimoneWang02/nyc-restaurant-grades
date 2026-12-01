"""
Q1: how are first-inspection scores distributed?

Reads data/interim/inspections.csv, keeps the routine first inspections in the shared time
window (START to END in common.py, the same as Q5 and Q6) and writes:
    src/data/q1-scores.csv      number of first inspections per score, one row per score
    src/data/q1-summary.json    window, snapshot and the counts quoted in the page text
Run from the repo root: python3 scripts/question-specific/question-1.py
"""

import json
from string import capwords

from common import END, FIRST_INSPECTION, KEY, OUT_DIR, START, read, save, snapshot

inspections = read("inspections")
print(f"Read {len(inspections):,} inspections")

# 1. Keep only first inspections in the time window. The file keeps about three years,
# so the few older ones are leftovers, not a fair sample of their years
first = inspections[inspections["inspection_type"] == FIRST_INSPECTION]
in_window = first["inspection_date"].between(START, END)
no_score = first["score"] == ""
print(f"{(~in_window).sum():,} first inspections before {START} left out, "
      f"{(in_window & no_score).sum():,} without a score left out")
first = first[in_window & ~no_score].copy()
first["score"] = first["score"].astype(float).astype(int)

# 2. Count inspections per score
counts = first.groupby("score").size()

# 3. Fill in scores nobody got so the chart shows the gaps as empty bars
scores = (
    counts.reindex(range(0, counts.index.max() + 1), fill_value=0)
        .rename_axis("score")
        .reset_index(name="count")
)
assert scores["count"].sum() == len(first), "score counts don't add up"

# 4. Fun fact: the restaurant behind the highest first-inspection score, and what happened next.
# A tie goes to whichever row idxmax meets first, fine for a fun fact
top = first.loc[first["score"].idxmax()]
restaurant = read("restaurants").set_index("camis").loc[top["camis"]]
violations = read("violations")
same_inspection = (violations[KEY] == top[KEY]).all(axis=1)
# The next routine visit that didn't (re-)close it: the reopening if it was closed,
# otherwise just its next scored inspection. None if the snapshot has no later visit yet
later = inspections[
    (inspections["camis"] == top["camis"])
    & (inspections["inspection_date"] > top["inspection_date"])
    & inspections["inspection_type"].str.startswith("Cycle Inspection")
    & ~inspections["action"].str.contains("closed", case=False)
    & (inspections["score"] != "")
].sort_values("inspection_date")
next_visit = None
if len(later):
    following = later.iloc[0]
    next_visit = {
        "date": following["inspection_date"],
        "score": int(float(following["score"])),
    }
max_score_restaurant = {
    "name": capwords(restaurant["dba"]),
    "building": restaurant["building"],
    "street": capwords(restaurant["street"]),
    "boro": restaurant["boro"],
    "date": top["inspection_date"],
    "violations": int(same_inspection.sum()),
    "closed": "Closed by DOHMH" in top["action"],
    "next": next_visit,
}

# 5. Save the counts, and the numbers the page quotes
save(scores, "q1-scores.csv")
count_at = scores.set_index("score")["count"]
summary = {
    "snapshot": snapshot(),
    "start": START,
    "end": END,
    "inspections": len(first),
    "older_left_out": int((~in_window).sum()),
    "no_score_left_out": int((in_window & no_score).sum()),
    "count_12": int(count_at.get(12, 0)),
    "count_13": int(count_at.get(13, 0)),
    "count_14": int(count_at.get(14, 0)),
    "share_a_range": round(float(count_at.loc[:13].sum()) / len(first), 6),
    "max_score": int(scores["score"].max()),
    "max_score_restaurant": max_score_restaurant,
}
(OUT_DIR / "q1-summary.json").write_text(json.dumps(summary, indent=1))
print(json.dumps(summary, indent=1))
