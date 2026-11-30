"""Pull UNC men's and women's tennis schedules from the official GoHeels pages
and write docs/data/matches.json for the Courtlight app.

GoHeels pages embed their schedule as structured data (a Nuxt payload). This
script reads that payload, so it gets exact dates, home/away, venue, and any
official promotion. Runs daily in GitHub Actions. If a page can't be read, the
previous data for that team is kept, so the app never goes blank.
"""
import json, re, sys, datetime as dt
from pathlib import Path
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "data" / "matches.json"
BASE = "https://goheels.com/sports/{team}-tennis/schedule/{season}"


def seasons(today=None):
    """Current and previous college seasons, e.g. 2026-27 and 2025-26."""
    t = today or dt.date.today()
    y = t.year if t.month >= 7 else t.year - 1
    return [f"{y}-{(y + 1) % 100:02d}", f"{y - 1}-{y % 100:02d}"]


SOURCES = {f"{team} {season}": BASE.format(team=team, season=season)
           for team in ("mens", "womens") for season in seasons()}
ET = ZoneInfo("America/New_York")
UA = "Mozilla/5.0 (student project; reads public schedule once a day)"
WRAPPERS = {"Reactive", "ShallowReactive", "Ref", "ShallowRef", "EmptyRef", "NuxtError"}


def fetch(url):
    req = Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
    with urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def payload(html):
    m = re.search(r'<script[^>]*id="__NUXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        raise ValueError("schedule data not found on page")
    return json.loads(m.group(1))


def is_ref(x):
    return isinstance(x, int) and not isinstance(x, bool)


def resolver(arr):
    memo = {}

    def r(i, depth=0):
        if depth > 60:
            return None
        if i in memo:
            return memo[i]
        v = arr[i]
        if isinstance(v, list):
            if v and isinstance(v[0], str) and v[0] in WRAPPERS:
                out = r(v[1], depth + 1) if len(v) > 1 else None
            elif v and v[0] == "Date":
                out = v[1]
            elif v and v[0] in ("Set", "Map"):
                out = [r(x, depth + 1) for x in v[1:] if is_ref(x)]
            else:
                out = [r(x, depth + 1) if is_ref(x) else x for x in v]
        elif isinstance(v, dict):
            out = {}
            memo[i] = out
            for k, x in v.items():
                out[k] = r(x, depth + 1) if is_ref(x) else x
        else:
            out = v
        memo[i] = out
        return out

    return r


def games(arr):
    r = resolver(arr)
    seen = {}
    for i, v in enumerate(arr):
        if isinstance(v, dict) and {"date", "opponent", "location_indicator"} <= set(v):
            g = r(i)
            if isinstance(g, dict) and g.get("id") not in seen:
                seen[g.get("id")] = g
    return list(seen.values())


def iso(local):
    if not local:
        return None
    return dt.datetime.fromisoformat(local).replace(tzinfo=ET).isoformat()


def to_match(g, team, season, url):
    opp = g.get("opponent") or {}
    fac = g.get("facility") or {}
    res = g.get("result") or {}
    media = g.get("media") or {}
    stats = media.get("stats")
    stats = stats.get("url") if isinstance(stats, dict) else stats
    note = g.get("promotion") or g.get("promotion_caption")
    time_text = (g.get("time") or "").strip()
    facility = (fac.get("title") or "").strip()
    status = res.get("status") if res.get("status") in ("W", "L", "T") else None
    recap = (res.get("recap") or {}).get("url") if isinstance(res.get("recap"), dict) else None
    return {
        "id": f"{team}-{g.get('id')}",
        "team": team,
        "season": season,
        "opponent": re.sub(r"\s+", " ", opp.get("title") or g.get("event_name") or "TBA").strip(),
        "start": iso(g.get("date")),
        "end": iso(g.get("enddate")),
        "timeText": "" if g.get("tbd") else time_text,
        "home": g.get("location_indicator") == "H" or "chewning" in facility.lower(),
        "neutral": g.get("location_indicator") == "N",
        "facility": facility,
        "location": (g.get("location") or "").strip(),
        "conference": bool(g.get("conference")),
        "note": note.strip() if isinstance(note, str) and note.strip() else None,
        "result": {"status": status, "us": res.get("team_score") or "", "them": res.get("opponent_score") or ""} if status else None,
        "stats": stats if isinstance(stats, str) and stats.startswith("http") else None,
        "recap": ("https://goheels.com" + recap if isinstance(recap, str) and recap.startswith("/") else recap) or None,
        "event": status is None and bool(g.get("enddate")) and (g.get("enddate") or "")[:10] != (g.get("date") or "")[:10],
        "url": url,
    }


def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    result = {"updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
              "source": SOURCES, "matches": [], "errors": []}
    for key, url in SOURCES.items():
        team, season = key.split()
        try:
            gs = games(payload(fetch(url)))
            if not gs:
                raise ValueError("no games found in schedule data")
            ms = sorted((to_match(g, team, season, url) for g in gs), key=lambda m: m["start"] or "")
            result["matches"] += ms
            print(f"{key}: {len(ms)} events")
        except Exception as ex:
            result["errors"].append(f"{key}: {ex}")
            result["matches"] += [m for m in old.get("matches", [])
                                  if m.get("team") == team and m.get("season") == season]
            print(f"{key}: kept previous data ({ex})", file=sys.stderr)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
