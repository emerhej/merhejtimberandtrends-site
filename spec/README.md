# Site Specification Files

This directory contains the source of truth for the Merhej Timber & Trends website. These files drive the automated website update system.

## Files

- **`site-spec.md`** — Complete specification of the site: brand identity, structure, design rules, content guidelines, and technical requirements
- **`products/*.json`** — Individual product specifications (one file per product)

## Product Specifications

Each product has a JSON file named by its SKU (e.g., `MTT-HNG-001.json`) in the `products/` directory.

### Product File Structure

```json
{
  "sku": "MTT-XXX-NNN",
  "slug": "url-friendly-name",
  "category": "Category Name",
  "showOnWebsite": true,
  "status": "new-arrival",
  "name": {
    "en": "English Name",
    "ar": "الاسم بالعربية"
  },
  "description": {
    "en": "English description...",
    "ar": "الوصف بالعربية..."
  },
  "colors": ["Color1", "Color2"],
  "features": {
    "en": ["Feature 1", "Feature 2"],
    "ar": ["الميزة 1", "الميزة 2"]
  },
  "specifications": {
    "key1": "value",
    "key2": "value"
  },
  "specLabels": {
    "en": {
      "key1": "English Label",
      "key2": "English Label"
    },
    "ar": {
      "key1": "التسمية بالعربية",
      "key2": "التسمية بالعربية"
    }
  },
  "photos": ["filename1.jpg", "filename2.jpg"],
  "diagram": {
    "type": "diagram-type",
    "description": {
      "en": "English description",
      "ar": "الوصف بالعربية"
    }
  },
  "notes": {
    "en": "Additional notes...",
    "ar": "ملاحظات إضافية..."
  }
}
```

### Field Definitions

- **`sku`** (required): Unique product code (format: MTT-XXX-NNN)
- **`slug`** (required): URL-friendly name (lowercase, hyphens only)
- **`category`** (required): Product category (Hinges, Locks, Handles, etc.)
- **`showOnWebsite`** (required): Boolean — only `true` products appear on site
- **`status`** (optional): One of `"new-arrival"`, `"in-stock"`, `"out-of-stock"`, or `null`
- **`name`** (required): Product name in English and Arabic
- **`description`** (required): Lead paragraph for product page (both languages)
- **`colors`** (optional): Array of available colors/finishes
- **`features`** (required): Bulleted list of features (both languages)
- **`specifications`** (required): Key-value pairs for spec table
  - Keys should be camelCase identifiers
  - Values always use Western digits and metric units
  - Same values displayed in both English and Arabic pages
- **`specLabels`** (required): Display labels for spec keys in both languages
- **`photos`** (optional): Array of image filenames (store in `public/assets/img/products/{slug}/`)
- **`diagram`** (optional): Technical diagram information
- **`notes`** (optional): Additional notes shown below specs (both languages)

### Status Badges

The `status` field controls which badge appears on product cards:

- `"new-arrival"` → Yellow "New arrival" badge (brass-soft background)
- `"in-stock"` → Green "In stock" badge (forest background)
- `"out-of-stock"` → Red "Out of stock" badge (rust on rust-soft)
- `null` → No status badge

### Specifications Format

Always use:
- Western (ASCII) digits: `0-9` not `٠-٩`
- Metric units: mm, kg, °
- Non-breaking spaces before units: `30 kg` becomes `30&nbsp;kg` in HTML
- Diameter symbol: `Ø`
- Ranges with en dash: `30 / 34 mm` or `140 × 34 × 3.0 mm`

### How Products Flow to the Website

1. **Product added/updated** in `spec/products/{SKU}.json`
2. **GitHub Issue submitted** via Issue Form (or manual commit)
3. **GitHub Action triggers**, Claude reads the spec file
4. **Claude generates/updates**:
   - `public/products/{slug}/index.html` (English page)
   - `public/ar/products/{slug}/index.html` (Arabic page)
   - Updates product listing on `/products/` and `/ar/products/`
   - Updates footer links on all pages
   - Updates `public/sitemap.xml`
5. **Build check runs** (`node scripts/check-site.mjs`)
6. **If checks pass**, changes commit to `main` and deploy to GitHub Pages

## Syncing with Google Drive

The **Product Catalogue** sheet in Google Drive (folder: 02 Products) is the ultimate source of truth for product data. The `spec/products/*.json` files should mirror it.

**To sync:**
1. Export relevant rows from Product Catalogue (where "Show on website" = Yes)
2. Convert to JSON format following the schema above
3. Save as `spec/products/{SKU}.json`
4. Commit to repo or submit via GitHub Issue Form

## Automated Updates

When the GitHub Action receives a product change request:

1. **Add product**: Create new JSON file, generate both language pages, update listings
2. **Update product**: Modify JSON file, regenerate pages
3. **Remove product**: Set `showOnWebsite: false` in JSON, remove pages, update listings

All changes are validated by `scripts/check-site.mjs` before deploying.

## Manual Editing

You can manually edit these spec files and commit them directly to trigger an update. The automation system is designed to work both ways:

- **Via GitHub Issues** (non-technical users)
- **Via direct commits** (technical users)
