#!/usr/bin/env python3
"""Build data/catalog.json for the Haebom Bookstore (US storefront).

Sources (all real, measured data — nothing invented):
  - edition-a-catalog.json          (441 Edition A English classics, prepared)
  - data/sources/curated-en.json    (18 English Master Edition titles, live links)
  - data/sources/korean-works.json  (82 Korean Edition titles, live links)
  - deliverables/books/listing-wave-20270102/wave1_receipt.json  (9 Gumroad LIVE)
  - BOOTH 9617405 (A Tale of Two Cities, B33_05) + 크티 152675 (vol004) — 2027-01-02 evidence

Run:  python3 tools/build_catalog.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "sources"

# ── Gumroad LIVE (wave 1, 2027-01-02) — book_id -> short URL ─────────────────
WAVE1 = {
    "EN_761": "https://moneyarchivelab.gumroad.com/l/hbr-rasselas-prince-of-abyssinia-652",
    "EN_762": "https://moneyarchivelab.gumroad.com/l/hbr-the-vicar-of-wakefield-2667",
    "EN_545": "https://moneyarchivelab.gumroad.com/l/hbr-washington-square-2870",
    "EN_436": "https://moneyarchivelab.gumroad.com/l/hbr-a-little-princess-146",
    "EN_438": "https://moneyarchivelab.gumroad.com/l/hbr-the-princess-and-the-goblin-708",
    "EN_439": "https://moneyarchivelab.gumroad.com/l/hbr-little-men-life-at-plumfield-with-jo-s-b-2788",
    "EN_500": "https://moneyarchivelab.gumroad.com/l/hbr-the-praise-of-folly-9371",
    "EN_689": "https://moneyarchivelab.gumroad.com/l/hbr-a-crystal-age-7401",
    "EN_741": "https://moneyarchivelab.gumroad.com/l/hbr-common-sense-147",
}
# BOOTH 9617405 — A Tale of Two Cities (English Edition, 378-page PDF), 600 JPY, LIVE 2027-01-02 22:59
BOOTH_B33_05 = "https://haebom-books.booth.pm/items/9617405"

# ── genre grouping for the 441 Edition A titles ─────────────────────────────
FICT = r"\b(novel|fiction|romance|romantic|tale|tales|story|stories|novella|adventure|mystery|thriller|horror|gothic|fantasy|picaresque|bildungsroman|realism|realist|naturalism|naturalist|epistolary|sensation|detective|utopian|dystopian|comic|allegory|folklore|legend|satire|satirical)\b"

# Explicit group for titles the keyword rules cannot read (no genre metadata).
MANUAL = {
    "EN_921": "fiction", "EN_947": "poetry", "EN_950": "poetry", "EN_951": "essays",
    "EN_967": "philosophy", "EN_973": "history", "EN_974": "history", "EN_975": "history",
    "EN_1061": "history", "EN_1063": "history",
    "B28_02": "poetry", "B28_04": "poetry", "B28_05": "poetry", "B28_06": "poetry",
    "B28_07": "poetry", "B28_10": "poetry",
    "B57_01": "history", "B57_02": "history", "B57_03": "history", "B57_06": "history",
    "B57_07": "history", "B57_09": "history", "B57_10": "history",
    "B62_09": "fiction",
    "B67_01": "history", "B67_02": "history", "B67_03": "history", "B67_04": "history",
    "B67_06": "history", "B67_07": "history", "B67_08": "history", "B67_10": "history",
    "EN_1176": "essays", "EN_1164": "poetry", "B27_08": "fiction", "EN_1213": "essays",
    "B33_05": "fiction",
    "EN_439": "children", "EN_830": "children", "B50_04": "children", "B41_10": "children",
    "B48_05": "philosophy", "EN_487": "philosophy", "B63_03": "philosophy", "B63_04": "philosophy",
    "EN_1201": "essays", "B65_04": "essays", "B54_06": "essays", "B56_03": "essays",
    "B55_01": "essays", "B55_04": "essays", "B55_05": "essays", "B55_08": "essays",
    "B48_10": "essays", "B54_03": "essays", "B26_01": "essays", "B39_03": "essays",
    "B39_05": "essays", "B39_10": "essays", "B64_05": "essays", "B64_06": "essays",
    "B66_02": "essays", "EN_1194": "essays", "EN_1198": "essays", "EN_1199": "essays",
    "B52_01": "fiction", "B35_03": "fiction", "EN_433": "history",
}

CHILD_TITLES = (
    "alice's adventures", "wizard of oz", "peter and wendy", "peter pan", "the secret garden",
    "water-babies", "treasure seekers", "pinocchio", "little lord fauntleroy", "black beauty",
    "pollyanna", "daddy-long-legs", "wonder-book", "what katy did", "hans brinker",
    "rose and the ring", "granny's wonderful chair", "little lame prince",
    "five children and it", "phoenix and the carpet", "little men", "eight cousins", "jo's boys",
)


def classify(it: dict) -> str:
    i = it["id"]
    if i in MANUAL:
        return MANUAL[i]
    g = (it.get("genre") or "").lower()
    t = it["title"].lower()

    def R(pat, s):
        return re.search(pat, s) is not None

    if (R(r"\b(children|juvenile|nursery|picture book|toy book|fables?)\b", g)
            or R(r"\bfairy\b", g) or any(k in t for k in CHILD_TITLES)):
        if not R(r"\b(poetry|drama|tragedy|essay|philosoph\w*)\b", g):
            return "children"
    if (R(r"\b(tragedy|tragedies|drama|dramas|plays?|theatre|theater|theatrical|poetry|poems?|verse|sonnets?|ballads?|odes?|masque|libretto|epic|comic opera)\b", g)
            and not R(FICT, g) and "realism" not in g and "manual" not in g):
        return "poetry"
    if (R(r"\b(philosoph\w*|ethic\w*|metaphysic\w*|epistemolog\w*|political philosophy|stoic\w*|theology|theological|dialectic\w*|utilitarian\w*|existential\w*|aesthetics?|scepticism|skepticism|social contract|political theory)\b", g)
            and not R(FICT, g)):
        return "philosophy"
    if t.startswith("essays") or (R(r"\b(essays?|letters|criticism|lectures?|speeches?|pamphlet|treatise|aphorism\w*|maxims?|sketches?|polemic|journalism|orations?)\b", g)
                                  and not R(FICT, g)):
        return "essays"
    hist = (R(r"\b(history|histories|historical|chronicle\w*|biography|autobiography|memoir\w*|diary|diaries|journal\w*|travelogue|exploration|expeditions?|maritime|naval|military|campaign\w*|war|ancient|medieval|civilization|empire|revolution|conquest|antiquities|geology|paleontolog\w*|anthropolog\w*|ethnograph\w*|pilgrimage)\b", g)
            or R(r"(?<!time-)\btravels?\b", g))
    if hist and not R(FICT, g):
        return "history"
    return "fiction"


def parse_price(label: str) -> float:
    m = re.search(r"([\d.]+)", label.replace(",", ""))
    return float(m.group(1)) if m else 0.0


def build():
    ea = json.loads((ROOT / "edition-a-catalog.json").read_text(encoding="utf-8"))["items"]
    curated = json.loads((SRC / "curated-en.json").read_text(encoding="utf-8"))
    korean = json.loads((SRC / "korean-works.json").read_text(encoding="utf-8"))

    books = []

    # ── 1. Edition A (441) ──────────────────────────────────────────────
    for it in ea:
        price = float(it["price_usd"])
        offers = []
        if it["id"] in WAVE1:
            offers.append({"store": "gumroad", "url": WAVE1[it["id"]],
                           "price": f"${price:.2f}", "variant": ""})
        if it["id"] == "B33_05":
            offers.append({"store": "booth", "url": BOOTH_B33_05, "price": "¥600", "variant": ""})
        year = it.get("first_published")
        genre = it.get("genre") or ""
        life = (it.get("author_lifespan") or "").replace("-", "–")
        blurb = (f"{it['title']} by {it['author']}"
                 f"{' (' + life + ')' if life else ''}. "
                 f"{'First published ' + str(year) + '. ' if year else ''}"
                 f"{genre + '. ' if genre else ''}"
                 f"Complete, unabridged public-domain English text from Project Gutenberg "
                 f"eBook #{it['pg_id']}, newly typeset with cover, edition note, reading guide "
                 f"and 2026 AI disclosure.")
        books.append({
            "id": it["id"], "lang": "en", "group": classify(it),
            "title": it["title"], "titleKo": it.get("title_ko") or "", "author": it["author"],
            "lifespan": life, "year": year, "pages": it.get("pages"),
            "price": price, "priceLabel": f"${price:.2f}", "scope": "Full Text",
            "genre": genre, "cover": it["cover_asset"], "pg": it.get("pg_id"),
            "edition": "Edition A", "blurb": blurb, "offers": offers,
            "live": bool(offers),
        })

    # ── 2. English Master Edition (18 live titles) ──────────────────────
    EN_GROUP = {"en084": "children", "en083": "children", "en080": "children"}
    EN_GENRE = {
        "en100": "Classic Romance", "en098": "Gothic Science Fiction",
        "en004": "French Short Stories / Realism", "en005": "Modernist Short Stories",
        "en006": "Russian Short Stories", "en007": "Illustrated Tales / Satire",
        "en008": "American Short Stories / Adventure", "en009": "Russian Short Stories",
        "en010": "Russian Short Stories", "en096": "Historical Novel",
        "en097": "Historical Adventure", "en099": "Gothic Romance",
        "en084": "Children's Fantasy", "en083": "Children's Fantasy",
        "en080": "Children's Fantasy", "en091": "Russian Novel / Realism",
        "en094": "Naturalist Novel", "en095": "French Realism",
    }
    for c in curated:
        offers = []
        for lk in c["links"]:
            label = lk["label"]
            for store, prefix in (("payhip", "Payhip"), ("kofi", "Ko-fi"), ("booth", "BOOTH")):
                if label.startswith(prefix):
                    price = label[len(prefix):].strip()
                    offers.append({"store": store, "url": lk["href"], "price": price, "variant": ""})
        price = parse_price(c["priceLabel"])
        books.append({
            "id": c["id"], "lang": "en", "group": EN_GROUP.get(c["id"], "fiction"),
            "title": c["title"], "titleKo": "", "author": c["author"],
            "lifespan": c["lifespan"], "year": c.get("firstPublished"), "pages": c.get("pages"),
            "price": price, "priceLabel": c["priceLabel"], "scope": "Full Text",
            "genre": EN_GENRE.get(c["id"], ""),
            "cover": c["cover"], "pg": c.get("pg"),
            "edition": "English Master Edition",
            "blurb": c["blurb"],
            "specs": c["specs"], "contents": c["contents"], "contentsTitle": c["contentsTitle"],
            "fine": re.split(r"\s*Digital download", c["fine"])[0], "vol": c["vol"],
            "offers": offers, "live": bool(offers),
        })

    # ── 3. Korean Edition (82 works, live) ──────────────────────────────
    for w in korean:
        offers = w["offers"]
        usd = [parse_price(o["price"]) for o in offers if o["price"].startswith("$")]
        krw = [parse_price(o["price"]) for o in offers if o["price"].startswith("₩")]
        if usd:
            price = min(usd)
            price_label = f"${price:.2f}"
        else:
            price = 4.99  # ₩4,900 launch price policy ≈ $4.99 tier
            price_label = f"₩{int(krw[0]):,}" if krw else "—"
        scope_label = {"Part 1": "Part 1", "Selected": "Selected"}.get(w["scope"], "Full Text")
        blurb = (f"{w['titleEn']} by {w['author']} — {w['title']} (Korean Edition, {scope_label}). "
                 f"Fresh Korean translation from verified public-domain sources, with a new "
                 f"introduction, notes and reading guide. AI-assisted, human-edited "
                 f"translation and editing.")
        cover = None
        if w["id"] == "ko-oh-hee-ryung":
            cover = "assets/cover_vol001.jpg"
        elif w["id"] == "ko-maupassant-best":
            cover = "assets/covers_vol004.jpg"
        books.append({
            "id": w["id"], "lang": "ko", "group": w["group"],
            "title": w["title"], "titleKo": w["titleEn"], "author": w["author"],
            "lifespan": "", "year": None, "pages": w.get("pages"),
            "price": price, "priceLabel": price_label, "scope": w["scope"],
            "genre": "", "cover": cover, "pg": None,
            "edition": "Korean Edition", "blurb": blurb,
            "offers": offers, "live": bool(offers),
        })

    # ── 4. Extra English editions live on Gumroad / Ko-fi (clean listings) ─
    extras = [
        {"id": "ed-meditations", "group": "philosophy", "title": "Meditations",
         "titleKo": "명상록", "author": "Marcus Aurelius", "lifespan": "121–180", "year": 180,
         "price": 9.00, "scope": "Full Text",
         "genre": "Stoic Philosophy",
         "blurb": "Meditations by Marcus Aurelius (121–180). The twelve books of the emperor's "
                  "private Stoic notebooks — complete, unabridged English edition (PDF + EPUB"
                  " + English audiobook).",
         "offers": [
             {"store": "gumroad", "url": "https://moneyarchivelab.gumroad.com/l/meditations-english", "price": "$9.00", "variant": ""},
             {"store": "kofi", "url": "https://ko-fi.com/s/8387839e95", "price": "$9.00", "variant": ""},
         ]},
        {"id": "ed-walden", "group": "essays", "title": "Walden",
         "titleKo": "월든", "author": "Henry David Thoreau", "lifespan": "1817–1862", "year": 1854,
         "price": 9.00, "scope": "Full Text",
         "genre": "Nature Writing / Transcendentalist Essay",
         "blurb": "Walden by Henry David Thoreau (1817–1862). Complete, unabridged English "
                  "edition — all 18 chapters (PDF + EPUB).",
         "offers": [
             {"store": "gumroad", "url": "https://moneyarchivelab.gumroad.com/l/walden-english", "price": "$9.00", "variant": ""},
         ]},
    ]
    for e in extras:
        books.append({
            "id": e["id"], "lang": "en", "group": e["group"], "title": e["title"],
            "titleKo": e["titleKo"], "author": e["author"], "lifespan": e["lifespan"],
            "year": e["year"], "pages": None, "price": e["price"],
            "priceLabel": f"${e['price']:.2f}", "scope": e["scope"], "genre": e["genre"],
            "cover": None, "pg": None, "edition": "English Edition",
            "blurb": e["blurb"], "offers": e["offers"], "live": True,
        })

    # offer ordering (fixed platform order)
    STORE_ORDER = {"payhip": 0, "gumroad": 1, "kofi": 2, "booth": 3, "ctee": 4}
    for b in books:
        b["offers"].sort(key=lambda o: STORE_ORDER.get(o["store"], 9))

    meta = {
        "generatedAt": "2027-01-02T23:15:00+09:00",
        "count": len(books),
        "liveCount": sum(1 for b in books if b["live"]),
        "channels": {},
        "editions": {},
        "groups": {},
    }
    for b in books:
        meta["editions"][b["edition"]] = meta["editions"].get(b["edition"], 0) + 1
        meta["groups"][b["group"]] = meta["groups"].get(b["group"], 0) + 1
        for o in b["offers"]:
            meta["channels"][o["store"]] = meta["channels"].get(o["store"], 0) + 1

    out = {"meta": meta, "books": books}
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data" / "catalog.json").write_text(
        json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # illustrations overlay map (empty by default — drop covers in assets/covers/ and map id -> path here)
    ill = ROOT / "data" / "illustrations.json"
    if not ill.exists():
        ill.write_text("{}\n", encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    build()
