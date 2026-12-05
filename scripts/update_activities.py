#!/usr/bin/env python3
"""Collects upcoming activities near Blossom Hill and saves them to data/activities.json.

Runs once a day on GitHub (see .github/workflows/update-activities.yml).
Sources:
  - Washington County Library events (adults and all ages, nearby branches)
  - Community calendars: Woodbury community events and Central Park, Washington County
    Parks and county events, and Oakdale events and recreation (no government meetings)
Uses only the Python standard library.
"""
import html
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

TZ = ZoneInfo("America/Chicago")
DAYS_AHEAD = 21
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "activities.json")
UA = "BlossomHillActivities/1.0 (+https://blossomhill.life)"

LIBRARY_URL = ("https://washcolib.libcal.com/ajax/calendar/list?c=10166&date=0000-00-00"
               "&perpage=48&page={page}&audience=1276,1280")
# Branches closest to Blossom Hill (Woodbury). Add or remove names to change the list.
NEAR_BRANCHES = ["Woodbury", "Oakdale", "Lake Elmo", "Cottage Grove"]
# Library events to leave off the TV (appointments, kids' programs, cancellations).
SKIP_TITLE = re.compile(r"tech help|technology help|canceled|cancelled|storytime|story time|homework|"
                        r"library closed|board meeting", re.I)
SKIP_CATEGORY = re.compile(r"homework|storytimes|library board|careers", re.I)

# Community calendars (iCalendar feeds from city and county websites).
# To add one: (town name, place name if the event has none, iCalendar address).
ICAL = "/common/modules/iCalendar/iCalendar.aspx?feed=calendar&catID="
COMMUNITY = [
    ("Woodbury", "Woodbury", "https://www.woodburymn.gov" + ICAL + "14"),               # Community Events
    ("Woodbury", "Woodbury Central Park", "https://www.woodburymn.gov" + ICAL + "34"),  # Central Park
    ("Washington County", "Washington County Parks", "https://www.washingtoncountymn.gov" + ICAL + "25"),  # Parks
    ("Washington County", "Washington County", "https://www.washingtoncountymn.gov" + ICAL + "14"),        # County Events
    ("Oakdale", "Oakdale", "https://www.oakdalemn.gov" + ICAL + "14"),                  # Main Calendar
    ("Oakdale", "Oakdale Discovery Center", "https://www.oakdalemn.gov" + ICAL + "22"), # Recreation
]
COMMUNITY_SKIP = re.compile(r"meeting|council|commission|committee|board|workshop|hearing|closed|closure|election|"
                            r"reservation|budget|training|conference|story ?time|toddler|baby|preschool|teen", re.I)
COUNTY_URL = "https://www.washingtoncountymn.gov/RSSFeed.aspx?ModID=58&CID=All-calendar.xml"
COUNTY_KEEP = re.compile(r"park|free|festival|fair|concert|music|walk|hike|nature|holiday|celebrat|"
                         r"market|parade|garden|art|movie|picnic|fishing|ski|snowshoe|lights|museum", re.I)
COUNTY_SKIP = re.compile(r"meeting|board|training|conference|hearing|commission|committee|closed|"
                         r"council|budget|election|law enforcement|corrections|consortium", re.I)


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=45) as r:
        return r.read().decode("utf-8", "replace")


def clean(text, limit=150):
    text = html.unescape(re.sub(r"<[^>]+>", " ", text or ""))
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0].rstrip(".,;:-") + "…"
    return text


PRICE = re.compile(r"\$\s?\d+(?:\.\d\d)?(?:\s*(?:-|–|to)\s*\$?\s?\d+(?:\.\d\d)?)?")
FREE = re.compile(r"(?<![-\w])(free|no cost|no charge|at no cost)\b(?!\s+(?:of|to\s+(?:leave|come|go)|parking))", re.I)
FEE = re.compile(r"\b(fee|fees|cost|costs|tickets?|admission|per person)\b", re.I)


def cost_of(*texts):
    """Returns '$5' (or '$5–$10') when a price is listed, 'free' when it says free, 'fee' when it
    mentions a cost without an amount, and '' when it says nothing either way."""
    text = " ".join(t or "" for t in texts)
    text = re.sub(r"(gluten|sugar|dairy|nut|smoke|scent|fragrance|barrier|hands|worry)[- ]free", "", text, flags=re.I)
    text = re.sub(r"feel free", "", text, flags=re.I)
    m = PRICE.search(text)
    if m and re.fullmatch(r"\$\s?0+(?:\.00)?", m.group(0)):
        return "free"
    if m:
        return re.sub(r"\s*(?:-|to)\s*", "–", re.sub(r"\s", "", m.group(0)).replace("–", "-")).replace("–$", "–$")
    if FREE.search(text):
        return "free"
    if FEE.search(text):
        return "fee"
    return ""


def fmt_time(dt):
    return dt.strftime("%I:%M %p").lstrip("0")


def library_events(today, last_day):
    found, page = [], 1
    while page <= 10:
        data = json.loads(get(LIBRARY_URL.format(page=page)))
        results = data.get("results") or []
        found.extend(results)
        if not results or len(found) >= int(data.get("total_results", 0)):
            break
        page += 1

    events = []
    for e in found:
        campus = (e.get("campus") or "").strip()
        if e.get("online_event") or not any(b in campus for b in NEAR_BRANCHES):
            continue
        if SKIP_TITLE.search(e.get("title", "")) or SKIP_CATEGORY.search(e.get("categories", "")):
            continue
        start = datetime.strptime(e["startdt"], "%Y-%m-%d %H:%M:%S")
        end = datetime.strptime(e["enddt"], "%Y-%m-%d %H:%M:%S")
        if not (today <= start.date() <= last_day):
            continue
        m = re.match(r"^(.*?)\s*\((.*)\)$", campus)
        place, town = (m.group(1), m.group(2)) if m else (campus, campus.replace(" Library", ""))
        loc = (e.get("location") or "").strip()
        if "Service Center" in loc:
            place = "Cottage Grove Service Center"
        all_day = bool(e.get("all_day"))
        events.append({
            "title": clean(e.get("title"), 80),
            "date": start.strftime("%Y-%m-%d"),
            "start": "" if all_day else fmt_time(start),
            "end": "" if all_day else fmt_time(end),
            "allDay": all_day,
            "place": place,
            "town": town,
            "category": clean((e.get("categories") or "").split(",")[0], 40),
            "desc": clean(e.get("shortdesc") or e.get("description")),
            "source": "Washington County Library",
            "cost": cost_of(e.get("registration_cost")) or (cost_of(e.get("shortdesc")) if PRICE.search(e.get("shortdesc") or "") else "free"),
        })
    return events


def county_events(today, last_day):
    root = ET.fromstring(get(COUNTY_URL))
    events = []
    for item in root.iter("item"):
        fields = {}
        for child in item:
            fields[child.tag.split("}")[-1]] = (child.text or "").strip()
        title = fields.get("title", "")
        if COUNTY_SKIP.search(title) or not COUNTY_KEEP.search(title):
            continue
        first_date = (fields.get("EventDates") or "").split(" - ")[0].strip()
        try:
            day = datetime.strptime(first_date, "%B %d, %Y").date()
        except ValueError:
            continue
        if not (today <= day <= last_day):
            continue
        times = fields.get("EventTimes", "")
        parts = [p.strip() for p in times.split("-")]
        all_day = times.startswith("12:00 AM") and "11:59 PM" in times
        start = end = ""
        if not all_day and parts and parts[0]:
            try:
                start = fmt_time(datetime.strptime(parts[0], "%I:%M %p"))
                end = fmt_time(datetime.strptime(parts[1], "%I:%M %p")) if len(parts) > 1 else ""
            except ValueError:
                pass
        location = fields.get("Location", "")
        town = "Washington County"
        m = re.search(r"([A-Z][A-Za-z .]+), MN", location)
        if m:
            # Street and city run together in this feed ("...Avenue NorthLake Elmo"), so split them.
            chunks = re.split(r"(?<=[a-z.])(?=[A-Z])|(?<=\b[NSEW])(?=[A-Z][a-z])", m.group(1))
            town = chunks[-1].strip() if not re.search(r"\d", chunks[-1]) else town
        events.append({
            "title": clean(title, 80),
            "date": day.strftime("%Y-%m-%d"),
            "start": start, "end": end, "allDay": all_day or not start,
            "place": "Washington County Parks" if re.search(r"park", title, re.I) else "Washington County",
            "town": town,
            "category": "Community",
            "desc": "",
            "source": "Washington County",
        })
    return events


def community_events(today, last_day):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from update_staff import read_events, occurrences   # the same calendar reader the staff schedule uses
    events = []
    for town, default_place, url in COMMUNITY:
        try:
            items = read_events(get(url))
        except Exception as exc:
            print(f"community calendar failed ({url}): {exc}", file=sys.stderr)
            continue
        for ev in items:
            title = clean(ev.get("SUMMARY"), 80)
            if not title or "DTSTART" not in ev or ev.get("STATUS") == "CANCELLED" or COMMUNITY_SKIP.search(title):
                continue
            length = (ev.get("DTEND") - ev["DTSTART"]) if ev.get("DTEND") else timedelta(hours=1)
            all_day = bool(ev.get("DTSTART_ALLDAY"))
            # place: "<p>Amphitheater</p> - 8595 Central Park Place ..." -> "Amphitheater"
            loc = clean(ev.get("LOCATION", "").replace("\\n", " "), 120)
            parts = [x.strip() for x in re.split(r"\s+-\s+|^-\s*", loc) if x.strip()]
            place = parts[0] if parts else ""
            if not place or re.match(r"^\d", place):
                place = default_place
            desc = clean(re.sub(r"https?://\S+", "", (ev.get("DESCRIPTION") or "").replace("\\n", " ")))
            cost = cost_of(ev.get("SUMMARY"), ev.get("DESCRIPTION"))
            for start in occurrences(ev, today, last_day):
                end = start + length
                events.append({
                    "title": title, "date": start.strftime("%Y-%m-%d"),
                    "start": "" if all_day else fmt_time(start), "end": "" if all_day else fmt_time(end),
                    "allDay": all_day, "place": place, "town": town, "category": "Community",
                    "desc": desc, "source": town, "cost": cost,
                })
    return events


def main():
    now = datetime.now(TZ)
    today, last_day = now.date(), now.date() + timedelta(days=DAYS_AHEAD)
    events, problems = [], []
    for name, fn in (("library", library_events), ("community", community_events)):
        try:
            got = fn(today, last_day)
            print(f"{name}: {len(got)} events")
            events.extend(got)
        except Exception as exc:  # keep going if one source is down
            problems.append(f"{name}: {exc}")
            print(f"{name} failed: {exc}", file=sys.stderr)

    if not events:
        print("No events found; keeping the previous file.", file=sys.stderr)
        return

    seen, unique = set(), []
    for e in sorted(events, key=lambda x: (x["date"], not x["allDay"],
                                           datetime.strptime(x["start"] or "12:00 AM", "%I:%M %p"))):
        key = (e["date"], e["title"].lower(), e["start"], e["place"])
        if key not in seen:
            seen.add(key)
            unique.append(e)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump({"updated": now.isoformat(timespec="minutes"), "problems": problems,
                   "events": unique}, f, ensure_ascii=False, indent=1)
    print(f"Saved {len(unique)} events to data/activities.json")



# ---------- Quote of the day for the TV pages (ZenQuotes, free, no key) ----------
QUOTE_OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "quote.json")
# Skip jokes from the backup service that are not right for residents.
QUOTE_SKIP = re.compile(r"\b(death|die|dies|dying|dead|kill|suicide|war|wars|hate|sex|sexual|drunk|alcohol|wine|beer|devil|hell|damn|god|lord|church|jesus|prayer|pray|money|rich)\b", re.I)


def good_quote(q):
    text, who = (q.get("q") or "").strip(), (q.get("a") or "").strip()
    return 15 <= len(text) <= 130 and who and not QUOTE_SKIP.search(text) and "zenquotes" not in text.lower()


# Funny and cute quotes come from the "Daily Quotes" tab of the Blossom Hill Food List Google Sheet.
# One quote a day, in order, looping back to the top. Edit the tab to change them.
QUOTE_SHEET = ("https://docs.google.com/spreadsheets/d/1DzKVlgEdbtCy7Mrcm4Ry5LBg_DT5xQniauqo6dBkFEM"
               "/gviz/tq?tqx=out:csv&headers=1&sheet=Daily%20Quotes")
# Backup if the Sheet can't be read: a free service of clean dad jokes.
JOKE_API = "https://icanhazdadjoke.com/"


def sheet_quote(day_number):
    import csv
    import io
    rows = list(csv.reader(io.StringIO(get(QUOTE_SHEET))))
    quotes = [(r[0].strip(), (r[1] if len(r) > 1 else "").strip()) for r in rows[1:] if r and r[0].strip()]
    quotes = [q for q in quotes if len(q[0]) <= 160]
    if not quotes:
        raise ValueError("no quotes in the Daily Quotes tab")
    return quotes[day_number % len(quotes)]


def joke_quote():
    req = urllib.request.Request(JOKE_API, headers={"User-Agent": UA, "Accept": "application/json"})
    for _ in range(5):
        with urllib.request.urlopen(req, timeout=30) as r:
            text = (json.loads(r.read().decode("utf-8")).get("joke") or "").strip()
        if 15 <= len(text) <= 130 and not QUOTE_SKIP.search(text):
            return text, ""
    raise ValueError("no short, clean joke found")


def save_quote():
    now = datetime.now(TZ)
    today = now.date().isoformat()
    day_number = (now.date() - datetime(2026, 1, 1).date()).days
    pick = None
    for name, fn in (("Daily Quotes sheet", lambda: sheet_quote(day_number)), ("joke service", joke_quote)):
        try:
            pick = fn()
            break
        except Exception as exc:
            print(f"Quote: {name} failed: {exc}", file=sys.stderr)
    if not pick:
        print("Quote: none found today; the TV pages use their own list.", file=sys.stderr)
        return
    with open(QUOTE_OUT, "w", encoding="utf-8") as f:
        json.dump({"date": today, "q": pick[0], "a": pick[1], "source": ""}, f, ensure_ascii=False, indent=1)
    print(f"Quote: saved \"{pick[0]}\" {('- ' + pick[1]) if pick[1] else ''}")


if __name__ == "__main__":
    try:
        save_quote()
    except Exception as exc:  # the quote must never stop the activities update
        print(f"Quote failed: {exc}", file=sys.stderr)
    main()
