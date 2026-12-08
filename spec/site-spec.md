# Merhej Timber & Trends — Site Specification

This is the source of truth for the website. When automated updates are made, Claude reads this spec to understand the site structure and applies changes while keeping it in sync.

**Version:** 1.0
**Last updated:** 2026-11-27

---

## Brand Identity

### Colors (from design-system/tokens.json)

The site uses the Merhej Timber & Trends design system. All colors are defined as CSS variables in `public/assets/css/tokens.css`.

**Primary colors:**
- `--forest` (#2d5037 light / #8dbb98 dark): Brand color, headings, primary buttons, links
- `--surface` (#f8f5eb light / #121a15 dark): Page background (ivory)
- `--brass` (#96783c light / #c9a866 dark): Decorative rules, icons
- `--brass-ink` (#7a5f2b light / #d2b577 dark): Brass as text
- `--ink` (#1d2a21 light / #f1ede1 dark): Body text
- `--ink-muted` (#56604f light / #a9b0a2 dark): Secondary text

**Status colors:**
- `--forest-soft` with `--forest` text: "In stock" badge
- `--rust` (#9b3a22 light / #e58a6c dark) on `--rust-soft`: "Out of stock"
- `--brass-soft` with `--brass-ink` text: "New arrival" badge

### Typography

**Font families** (all from Google Fonts):
- Headings: Zilla Slab (slab serif)
- Body text: IBM Plex Sans
- Arabic text: IBM Plex Sans Arabic
- Specifications: IBM Plex Mono

**Type classes** (defined in tokens.css):
- `.t-display`: 56px/60px, weight 600 (hero only)
- `.t-h1`: 40px/46px, weight 600 (page titles)
- `.t-h2`: 30px/36px, weight 600 (section titles)
- `.t-h3`: 22px/28px, weight 600 (product names, subsections)
- `.t-eyebrow`: 12px/16px, weight 600, uppercase (labels above headings)
- `.t-body-lg`: 18px/28px (intros)
- `.t-body`: 16px/24px (default)
- `.t-label`: 15px/20px, weight 500 (buttons, tabs)
- `.t-small`: 14px/20px (card summaries)
- `.t-caption`: 12px/16px (image captions)

**Arabic-specific:**
- `.t-ar-heading`: 30px/44px, weight 700
- `.t-ar-body`: 17px/30px

### Logo

File: `public/assets/img/merhej-logo-ivory.png`
Usage: Exactly as supplied, on ivory or white backgrounds only. Never recolor, stretch, or place on photos.

---

## Site Structure

### Pages (English and Arabic pairs)

| English Path | Arabic Path | Purpose |
|-------------|-------------|---------|
| `/` (public/index.html) | `/ar/` (public/ar/index.html) | Home page |
| `/products/` (public/products/index.html) | `/ar/products/` (public/ar/products/index.html) | Product catalogue |
| `/products/{slug}/` | `/ar/products/{slug}/` | Individual product pages |
| `/404.html` | - | Error page (contains both languages) |

**Current products:**
- hydraulic-hinge (MTT-HNG-001)

### Language Rules

**English pages:**
- `<html lang="en">` (no `dir` attribute)
- All content in English
- No Arabic text except the language link in header (`العربية`)
- Measurements, specs, and brand name stay in Latin characters

**Arabic pages:**
- `<html lang="ar" dir="rtl">`
- All content in Arabic
- Keep in Latin: brand name ("Merhej Timber & Trends"), domain ("merhejtimberandtrends.com"), measurements/numbers
- Right-to-left layout (use CSS logical properties: `start`/`end` not `left`/`right`)
- Degree signs in numbers need `<span dir="ltr">85°</span>` to prevent flipping

### Page Metadata Template

Every page must have:

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{Page Title} — Merhej Timber &amp; Trends</title>
<meta name="description" content="{Page description}">
<link rel="canonical" href="https://merhejtimberandtrends.com/{path}">
<link rel="alternate" hreflang="en" href="https://merhejtimberandtrends.com/{en-path}">
<link rel="alternate" hreflang="ar" href="https://merhejtimberandtrends.com/{ar-path}">
<link rel="alternate" hreflang="x-default" href="https://merhejtimberandtrends.com/{en-path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Merhej Timber &amp; Trends">
<meta property="og:locale" content="en_US"> <!-- or ar_LB for Arabic -->
<meta property="og:title" content="{Page Title} — Merhej Timber &amp; Trends">
<meta property="og:description" content="{Page description}">
<meta property="og:url" content="https://merhejtimberandtrends.com/{path}">
<meta property="og:image" content="https://merhejtimberandtrends.com/assets/img/merhej-logo-ivory.png">
<link rel="icon" type="image/png" href="{relative-path}/assets/img/merhej-logo-ivory.png">
<link rel="apple-touch-icon" href="{relative-path}/assets/img/merhej-logo-ivory.png">
<meta name="theme-color" content="#f8f5eb" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#121a15" media="(prefers-color-scheme: dark)">
```

### Header (Identical on all pages of same language)

```html
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="{relative-path-to-home}">
      <img src="{relative-path}/assets/img/merhej-logo-ivory.png" alt="" width="48" height="48">
      <span class="brand-name" lang="en" dir="ltr">Merhej Timber &amp; Trends<small>S.A.R.L.</small></span>
      <span class="sr-only">Merhej Timber &amp; Trends — home</span>
    </a>
    <nav class="nav" aria-label="Main">
      <a href="{relative-path}/products/">Products</a>
      <a href="{relative-path}#about">About</a>
      <a href="#contact">Contact</a>
    </nav>
    <a class="nav-lang" href="{path-to-twin-page}" lang="{other-lang}" hreflang="{other-lang}">{العربية or English}</a>
  </div>
</header>
```

**Note:** The language link (`.nav-lang`) must come AFTER `</nav>`, not inside it, so it can sit beside the logo on phones.

### Footer (Identical on all pages of same language)

```html
<footer class="site-footer">
  <div class="wrap">
    <div>
      <p class="foot-brand" lang="en" dir="ltr">Merhej Timber &amp; Trends</p>
      <p>{Tagline in page language}</p>
    </div>
    <nav aria-label="Footer">
      <h2>Explore</h2>
      <ul>
        <li><a href="{relative-path}/products/">Products</a></li>
        {list of product links}
        <li><a href="{relative-path}#about">About us</a></li>
      </ul>
    </nav>
    <div>
      <h2>Contact</h2>
      <p>Contacts will be added later.</p>
    </div>
    <p class="foot-legal">© 2026 Merhej Timber &amp; Trends s.a.r.l. · merhejtimberandtrends.com</p>
  </div>
</footer>
```

---

## Product Format

Products are defined in individual files at `spec/products/{sku}.json` and displayed on:
1. The product catalogue page (`/products/` and `/ar/products/`)
2. Individual product pages (`/products/{slug}/` and `/ar/products/{slug}/`)

### Product Data Schema

```json
{
  "sku": "MTT-HNG-001",
  "slug": "hydraulic-hinge",
  "category": "Hinges",
  "showOnWebsite": true,
  "status": "new-arrival",
  "name": {
    "en": "Hydraulic Hinge",
    "ar": "مفصلة باب هيدروليك"
  },
  "description": {
    "en": "A self-closing door hinge that holds the door open past 85° and closes it gently and fully below that, with closing speed and force you can adjust.",
    "ar": "{Arabic description}"
  },
  "colors": ["Black", "Silver"],
  "features": {
    "en": [
      "Holds the door open automatically beyond 85°, with adjustable closing and latching speeds",
      "Closes automatically from a maximum opening angle of 170°",
      "Protects the door and the lock from impact damage when closing",
      "Easy speed and force adjustment",
      "Slim, elegant design"
    ],
    "ar": [
      "{Arabic features}"
    ]
  },
  "specifications": {
    "hingeWidth": "30 / 34 mm (5 in)",
    "size": "140 × 34 × 3.0 mm, Ø 22.8",
    "capacity": "30 kg / pc",
    "maximumOpening": "170°",
    "holdOpen": "beyond 85°"
  },
  "photos": ["silver.webp"],
  "diagram": {
    "type": "hydraulic-hinge-top-view",
    "description": {
      "en": "Top view: the door closes by itself from 85° down to 0°, and stays open between 85° and 170°.",
      "ar": "{Arabic description}"
    }
  }
}
```

**Field definitions:**
- `sku`: Unique product code (MTT-XXX-NNN)
- `slug`: URL-friendly name (lowercase, hyphens)
- `category`: Product category for grouping (Hinges, Locks, Handles, etc.)
- `showOnWebsite`: Boolean — only products with `true` appear on the site
- `status`: One of: `"new-arrival"`, `"in-stock"`, `"out-of-stock"`, or `null`
- `name`: Product name in both languages
- `description`: Lead paragraph in both languages
- `colors`: Array of available colors/finishes
- `features`: Bulleted feature list in both languages
- `specifications`: Key-value pairs for the spec table (use Western digits and metric units for both languages)
- `photos`: Array of image filenames (stored in `public/assets/img/products/{slug}/`)
- `diagram`: Optional technical diagram information

---

## Calls to Action

**NO online selling** (planned ~2 years out). Use these CTAs only:

**English:**
- Primary: "Request a quote"
- Secondary: "Ask on WhatsApp" (when contact info is added)
- Tertiary: "Visit us" (when address is added)

**Arabic:**
- Primary: "اطلب عرض سعر" (Request a quote)
- Secondary: "اسألونا على واتساب" (Ask on WhatsApp)
- Tertiary: "زورونا" (Visit us)

**Never use:** "Buy now", "Add to cart", "Purchase", or show prices.

---

## Content Guidelines

### Voice and Tone

- Practical and knowledgeable, like a hardware counter
- Lead with what the product does, then specifications
- Example: "Automatic closing from up to 170°" not "Amazing quality!"
- Speak to customer as "you", about company as "we"
- No emoji, no exclamation marks, no superlatives ("best", "No.1")

### Arabic Translation Guidelines

- Write Arabic copy fresh rather than translating word-for-word from English
- Use the glossary in `.claude/skills/site-page/arabic.md` for consistent terminology
- Keep product names, domain, and measurements in Latin characters
- Numbers and specs always in Western digits (not Arabic-Indic numerals)

### Text Formatting

- **Headings:** Sentence case ("Hinges built for daily use")
- **Buttons:** Sentence case ("Request a quote")
- **Product names:** Title Case ("Hydraulic Hinge")
- **Eyebrows and badges:** Type in normal case (CSS sets them uppercase)

---

## Phone-First Design

Most visitors use phones (320px–414px wide). Every page must:

1. **Work from 320px wide** with no horizontal scrolling
2. **Show the page title** (h1) on the first screen
3. **Use 44×44px minimum tap targets** (links, buttons) with 8px spacing
4. **Allow user zoom** (never `user-scalable=no` or `maximum-scale=1`)
5. **Load images with width/height** attributes to prevent layout shift

**Responsive breakpoints:**
- 360px: Brand name appears in header
- 600px: Two-column grids
- 720px: One-row header, two-column product pages
- 900px: Wide hero, three-column grids

**Product page order on phones:**
Name → Photo → Description + CTA → Features → Diagram → Specs

---

## Technical Rules

### File Structure

- Plain static HTML/CSS in `public/` — no framework or build step
- Relative links between pages (except `404.html` uses absolute `/...` paths)
- Design system tokens in `design-system/tokens.json` generate `public/assets/css/tokens.css`
- Never edit generated CSS files by hand — change tokens and run `node scripts/sync-design-system.mjs`

### CSS Variables Only

- Layout CSS in `public/assets/css/site.css`
- Use only design-system variables: `var(--forest)`, `var(--space-5)`, etc.
- NO hard-coded colors (#hex, rgb, hsl) anywhere in HTML or CSS
- Component classes prefixed `mtt-` come from `public/assets/css/components.css`

### Images

All images must have:
- `alt` attribute (empty `alt=""` for decorative images)
- `width` and `height` attributes (prevents layout shift on phones)
- `loading="lazy"` for below-the-fold images

### Validation Checks

Before every commit, these must pass:

1. **`node scripts/check-site.mjs`** — checks:
   - English/Arabic page pairing
   - Metadata completeness (title, description, hreflang, canonical, og tags)
   - No Arabic text on English pages (except language link)
   - Twin pages have matching IDs, links, and spec numbers
   - Header and footer identical across pages of same language
   - All links and anchors resolve
   - No hard-coded colors
   - Phone requirements (viewport, home-screen icon, theme-color)

2. **`python3 .claude/skills/site-publish/scripts/mobile_check.py`** — checks:
   - Pages render correctly at 320px, 360px, 390px, 414px, 768px
   - No horizontal scroll
   - Tap targets meet 44px minimum
   - Contrast ratios meet design system spec

### Sitemap

`public/sitemap.xml` must list every page (English and Arabic) with both `xhtml:link` alternates:

```xml
<url>
  <loc>https://merhejtimberandtrends.com/products/hydraulic-hinge/</loc>
  <xhtml:link rel="alternate" hreflang="en" href="https://merhejtimberandtrends.com/products/hydraulic-hinge/"/>
  <xhtml:link rel="alternate" hreflang="ar" href="https://merhejtimberandtrends.com/ar/products/hydraulic-hinge/"/>
</url>
<url>
  <loc>https://merhejtimberandtrends.com/ar/products/hydraulic-hinge/</loc>
  <xhtml:link rel="alternate" hreflang="en" href="https://merhejtimberandtrends.com/products/hydraulic-hinge/"/>
  <xhtml:link rel="alternate" hreflang="ar" href="https://merhejtimberandtrends.com/ar/products/hydraulic-hinge/"/>
</url>
```

---

## Deployment

- **Hosting:** GitHub Pages
- **Workflow:** `.github/workflows/pages.yml`
- **Trigger:** Every push to `main`
- **Process:**
  1. Run `node scripts/check-site.mjs` (fails deploy if errors found)
  2. Deploy `public/` folder to GitHub Pages
  3. Live at https://merhejtimberandtrends.com

**DNS:** Configured at GoDaddy, includes `www` subdomain, HTTPS enforced.

---

## Contact Information

**Status:** Phone number provided; the rest not yet.

Phone: Tel.: +961 71 033141 (`tel:+96171033141`), shown in the "Get in touch" card of the home page's `#contact` section (English and Arabic). The same card also shows the address: MERHEJ TIMBER & TRENDS SARL, Sejaan Bldg., 2nd Basement Floor, Mar Roukoz, Metn, Mount Lebanon, LEBANON (Arabic page: translated, with the company and building names in Latin). Under the address is a pin-icon link to the Google Maps location (https://maps.app.goo.gl/FHb5hSAeauF1EGNE6?g_st=im): "Find us on Google Maps" / "موقعنا على خرائط غوغل". Other contact places still show placeholder text.

When provided, add:
- WhatsApp number
- Email address
- Physical address
- Instagram handle

Update the contact sections on:
- Home page (`#contact` section)
- Product pages (`#contact` section)
- Footer (all pages)

---

## Notes for Automated Updates

When making automated changes:

1. **Always update both English and Arabic pages** in the same commit
2. **Keep element IDs, links, and numbers matching** between language pairs
3. **Update the footer product list** on all pages when adding/removing products
4. **Add new pages to `public/sitemap.xml`** in both languages
5. **Run validation checks** before committing
6. **Never invent specs** — only use data from product spec files or Product Catalogue sheet
7. **Keep header and footer identical** across all pages of the same language
8. **Use relative paths** for links and assets (depth-aware: `../../` as needed)

**Product data source of truth:** The Product Catalogue sheet in Google Drive (folder: 02 Products) is the ultimate source. The site's `spec/products/*.json` files should mirror it. Only show products where "Show on website" = Yes.
