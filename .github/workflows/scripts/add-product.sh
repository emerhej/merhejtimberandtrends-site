#!/bin/bash
set -e  # Exit on any error

# This script adds a new product to the website based on a parsed GitHub Issue

echo "🤖 Adding product to Merhej Timber & Trends website..."

# This script expects environment variables:
# - PRODUCT_DATA_JSON: Path to JSON file with parsed product data
# - ISSUE_NUMBER: The GitHub issue number

if [ -z "$PRODUCT_DATA_JSON" ]; then
  echo "❌ PRODUCT_DATA_JSON environment variable not set"
  exit 1
fi

# Read product data
SKU=$(jq -r '.sku' "$PRODUCT_DATA_JSON")
SLUG=$(jq -r '.slug' "$PRODUCT_DATA_JSON")
NAME_EN=$(jq -r '.name.en' "$PRODUCT_DATA_JSON")
NAME_AR=$(jq -r '.name.ar' "$PRODUCT_DATA_JSON")

echo "📦 Product: $NAME_EN ($SKU)"
echo "🔗 Slug: $SLUG"

# 1. Create product spec file
echo "1️⃣  Creating product spec file..."
cp "$PRODUCT_DATA_JSON" "spec/products/$SKU.json"

# 2. Create product page directories
echo "2️⃣  Creating product page directories..."
mkdir -p "public/products/$SLUG"
mkdir -p "public/ar/products/$SLUG"

# 3. Generate product pages from templates
echo "3️⃣  Generating product pages..."
# Use Node.js script to generate pages from templates
node .github/workflows/scripts/generate-product-pages.mjs "$SKU"

# 4. Update catalogue pages
echo "4️⃣  Updating product catalogue..."
node .github/workflows/scripts/update-catalogue.mjs add "$SKU"

# 5. Update footer on all pages
echo "5️⃣  Updating footer links..."
node .github/workflows/scripts/update-footer.mjs add "$SKU"

# 6. Update sitemap
echo "6️⃣  Updating sitemap..."
node .github/workflows/scripts/update-sitemap.mjs add "$SKU"

# 7. Run validation
echo "7️⃣  Running validation checks..."
if ! node scripts/check-site.mjs; then
  echo "❌ Validation failed!"
  exit 1
fi

# 8. Commit changes
echo "8️⃣  Committing changes..."
git config user.name "Claude Automation"
git config user.email "automation@anthropic.com"
git add .
git commit -m "Add product: $NAME_EN

Created from GitHub Issue #${ISSUE_NUMBER}

🤖 Generated with Claude Code Automation

Co-Authored-By: Claude <noreply@anthropic.com>"

echo "✅ Product added successfully!"

# Output result
cat > automation-result.json << EOF
{
  "success": true,
  "productSlug": "$SLUG",
  "productName": "$NAME_EN",
  "pagesCreated": [
    "public/products/$SLUG/index.html",
    "public/ar/products/$SLUG/index.html"
  ]
}
EOF
