# Haebom Bookstore — `haebom-books`

https://wewinjps.github.io/haebom-books/

A U.S.-storefront premium online bookstore for **Haebom** classic editions: ivory paper, deep navy/forest, brass gold.
Built as a light single-page storefront (no build step, no dependencies) served from GitHub Pages.

## What is here

| Path | Purpose |
|---|---|
| `index.html` | Storefront shell — header & live search, Editor's Feature hero, 4 shelf carousels, catalogue, book-detail modal, footer |
| `assets/store.css` | Storefront design system (ivory `#FAF7F2`, navy `#13293D`, brass `#B08A4E`, border `#E6DFD3`) + responsive rules |
| `assets/store.js` | Catalogue rendering, search, tabs, sort, 24-per-page pagination, shelf carousels, detail modal |
| `data/catalog.json` | **Built** catalogue: 543 editions (441 Edition A + 18 English Master Edition + 82 Korean Edition + 2 English Edition), 112 LIVE with verified store links |
| `data/illustrations.json` | **Illustration overlay map** — drop-in cover replacements (see below) |
| `data/sources/curated-en.json` | 18 English Master Edition records (extracted from the previous hub) |
| `data/sources/korean-works.json` | 82 Korean Edition works with their verified Payhip / Ko-fi / Gumroad / 크티 links |
| `edition-a-catalog.json` | Original Edition A source catalogue (preserved, 441 titles) |
| `tools/build_catalog.py` | Rebuilds `data/catalog.json` from the sources + 2027-01-02 LIVE evidence |
| `assets/global/cover_*.jpg`, `assets/cover_*.jpg` | Existing covers, preserved (441 Edition A + 19 Master Edition) |

## Rebuilding the catalogue

```bash
python3 tools/build_catalog.py
```

Live data baked in at build time (all measured 2027-01-02):

- **Gumroad — 9 LIVE (wave 1)** from `deliverables/books/listing-wave-20270102/wave1_receipt.json`
  (EN_761, EN_762, EN_545, EN_436, EN_438, EN_439, EN_500, EN_689, EN_741) + clean Gumroad listings
  (O. Henry KR, Jack London KR, Meditations EN, Walden EN, Acres of Diamonds KR)
- **Payhip — public store, 112 visible products** (the 12 hidden duplicate listings are excluded)
- **Ko-fi — 59 public shop products** (37 Korean + 19 English + 3 non-book; the 3 non-book items are excluded)
- **BOOTH — 18 English Master Edition + 1 new live item 9617405** (A Tale of Two Cities, B33_05)
- **크티 — 147445** (vol001 O. Henry) and **152675** (vol004 Maupassant, LIVE 2027-01-02)
- **3H eBook Store** — no verified public URL was available at build time, so no 3H button is shown.

Only these store buttons are rendered: **Gumroad, Payhip, Ko-fi, BOOTH, 크티**.
Editions without a live store show `Coming soon · Preview` — never a fake buy button or `$0.00`.

## Swapping covers (Muse illustration drop-in)

`assets/store.js` resolves a cover as:

```
data/illustrations.json[id]  →  book.cover  →  typographic fallback cover
```

To roll out a new illustration without touching HTML/JS:

1. Add the image under `assets/covers/` (e.g. `assets/covers/ko-prophet.jpg`, ~2:3 portrait).
2. Add one line to `data/illustrations.json`:

```json
{
  "ko-prophet": "assets/covers/ko-prophet.jpg",
  "en100": "assets/covers/en100.jpg"
}
```

3. Commit and push — the new art appears immediately on cards, shelves and the detail modal.
If an entry is later removed, the book falls back to its packaged cover or the typographic cover.

## Editing a book

All presentation text lives in `data/catalog.json` (built) — edit the sources in `data/sources/` or
`edition-a-catalog.json` and re-run `python3 tools/build_catalog.py`.
