"""Pull UNC men's and women's tennis schedules from the official GoHeels pages
and write docs/data/matches.json for the Courtside app.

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
SOURCES = {
    "mens": "https://goheels.com/sports/mens-tennis/schedule",
    "womens": "https://goheels.com/sports/womens-tennis/schedule",
}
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


def to_match(g, team):
    opp = g.get("opponent") or {}
    fac = g.get("facility") or {}
    promo = g.get("promotion") or g.get("promotion_caption")
    time_text = (g.get("time") or "").strip()
    return {
        "id": f"{team}-{g.get('id')}",
        "team": team,
        "opponent": opp.get("title") or g.get("event_name") or "TBA",
        "start": iso(g.get("date")),
        "end": iso(g.get("enddate")),
        "timeText": "" if g.get("tbd") else time_text,
        "home": g.get("location_indicator") == "H",
        "location": ", ".join(x for x in [fac.get("title"), g.get("location")] if x),
        "conference": bool(g.get("conference")),
        "promo": promo if isinstance(promo, str) and promo.strip() else None,
        "url": f"https://goheels.com/sports/{team}-tennis/schedule",
    }


def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    result = {"updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
              "source": SOURCES, "matches": [], "errors": []}
    for team, url in SOURCES.items():
        try:
            gs = games(payload(fetch(url)))
            if not gs:
                raise ValueError("no games found in schedule data")
            ms = sorted((to_match(g, team) for g in gs), key=lambda m: m["start"] or "")
            result["matches"] += ms
            print(f"{team}: {len(ms)} events")
        except Exception as ex:
            result["errors"].append(f"{team}: {ex}")
            result["matches"] += [m for m in old.get("matches", []) if m.get("team") == team]
            print(f"{team}: kept previous data ({ex})", file=sys.stderr)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
