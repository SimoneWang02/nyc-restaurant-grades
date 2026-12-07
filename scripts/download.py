"""
Download a dated snapshot of the NYC restaurant inspection data.

Run from the repo root:  python3 scripts/download.py

Saves data/raw/inspections_YYYY-MM-DD.csv (today's date). The question scripts
read the newest inspections_*.csv in data/raw. The site itself does not need
this step: the processed data in src/data/ is committed.
"""

import datetime
import http.client
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

URL = "https://data.cityofnewyork.us/api/views/43nn-pn8j/rows.csv?accessType=DOWNLOAD"
RAW_DIR = Path("data/raw")
TRIES = 3

today = datetime.date.today().isoformat()
out = RAW_DIR / f"inspections_{today}.csv"
# Download under another name first, so a broken download never looks like a snapshot
part = out.with_name(out.name + ".part")
RAW_DIR.mkdir(parents=True, exist_ok=True)

if out.exists():
    print(f"{out} already exists, skipping download.")
    sys.exit()

for attempt in range(1, TRIES + 1):
    print(f"Downloading to {out} (try {attempt} of {TRIES})...")
    try:
        urllib.request.urlretrieve(URL, part)
        break
    except (urllib.error.URLError, http.client.HTTPException, ConnectionError, TimeoutError) as error:
        part.unlink(missing_ok=True)
        print(f"Failed: {error}")
        if attempt < TRIES:
            time.sleep(10 * attempt)
else:
    sys.exit(
        "NYC Open Data did not answer. Try again later, or download the CSV by hand from\n"
        f"{URL}\ninto {out}.\n"
        "The site does not need this step: run npm install and npm run dev."
    )

part.rename(out)
print(f"Done: {out.stat().st_size / 1e6:.1f} MB")
