"""Pull UNC men's and women's tennis schedules from the official GoHeels pages
and write docs/data/matches.json for the Courtside app.

Runs daily in GitHub Actions. If a page can't be read or parsed, the previous
data is kept and the error is recorded, so the app never goes blank.
"""
import json, re, sys, datetime as dt
from pathlib import Path
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "data" / "matches.json"
SOURCES = {
    "mens": "https://goheels.com/sports/mens-tennis/schedule",
    "womens": "https://goheels.com/sports/womens-tennis/schedule",
}
UA = "Mozilla/5.0 (student project; schedule reader)"


def fetch(url):
    req = Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
    with urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8", "replace")


def clean(t):
    return re.sub(r"\s+", " ", t or "").strip()


def from_jsonld(soup, team, base):
    """Many athletics sites embed each event as schema.org SportsEvent JSON-LD."""
    out = []
    for tag in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(tag.string or "")
        except Exception:
            continue
        items = data if isinstance(data, list) else data.get("@graph", [data])
        for ev in items:
            if not isinstance(ev, dict) or "Event" not in str(ev.get("@type", "")):
                continue
            loc = ev.get("location") or {}
            if isinstance(loc, list):
                loc = loc[0] if loc else {}
            name = clean(ev.get("name"))
            out.append({
                "team": team,
                "name": name,
                "opponent": clean(re.sub(r"(?i)^(north carolina|unc)\s*(vs\.?|at)\s*", "", name)),
                "start": ev.get("startDate"),
                "end": ev.get("endDate"),
                "location": clean(loc.get("name") if isinstance(loc, dict) else str(loc)),
                "home": None,
                "url": ev.get("url") or base,
            })
    return out


def from_sidearm(soup, team, base):
    """Fallback: read the schedule list markup."""
    out = []
    for li in soup.select("li.sidearm-schedule-game, .s-game-card"):
        cls = " ".join(li.get("class", []))
        opp = li.select_one(".sidearm-schedule-game-opponent-name, .s-game-card__header__team")
        date = li.select_one(".sidearm-schedule-game-opponent-date, .s-game-card__header__game-date")
        loc = li.select_one(".sidearm-schedule-game-location, .s-game-card__header__game-location")
        link = li.find("a", href=True)
        out.append({
            "team": team,
            "name": clean(opp.get_text(" ") if opp else ""),
            "opponent": clean(opp.get_text(" ") if opp else ""),
            "dateText": clean(date.get_text(" ") if date else ""),
            "start": None,
            "end": None,
            "location": clean(loc.get_text(" ") if loc else ""),
            "home": "home" in cls if ("home" in cls or "away" in cls) else None,
            "url": (link["href"] if link and link["href"].startswith("http")
                    else (f"https://goheels.com{link['href']}" if link else base)),
        })
    return [e for e in out if e["opponent"]]


def main():
    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    result = {"updated": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
              "source": SOURCES, "matches": [], "errors": []}
    for team, url in SOURCES.items():
        try:
            soup = BeautifulSoup(fetch(url), "html.parser")
            events = from_jsonld(soup, team, url) or from_sidearm(soup, team, url)
            if not events:
                raise ValueError("no events found on page")
            for e in events:
                loc = (e.get("location") or "").lower()
                if e["home"] is None:
                    e["home"] = "chapel hill" in loc or "cone-kenfield" in loc or "chewning" in loc
            result["matches"] += events
            print(f"{team}: {len(events)} events")
        except Exception as ex:
            result["errors"].append(f"{team}: {ex}")
            result["matches"] += [m for m in old.get("matches", []) if m.get("team") == team]
            print(f"{team}: kept previous data ({ex})", file=sys.stderr)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
