#!/usr/bin/env node
/**
 * Update site-wide elements when adding/removing products
 * - Product catalogue pages
 * - Footer links on all pages
 * - Sitemap
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const action = process.argv[2]; // 'add' or 'remove'
const SKU = process.argv[3];

if (!action || !SKU) {
  console.error('❌ Usage: update-site.mjs <add|remove> <SKU>');
  process.exit(1);
}

console.log(`🔄 ${action === 'add' ? 'Adding' : 'Removing'} product ${SKU} from site...`);

// Read product spec
const specPath = `spec/products/${SKU}.json`;
let productSpec;
try {
  productSpec = JSON.parse(readFileSync(specPath, 'utf8'));
} catch (err) {
  console.error(`❌ Could not read ${specPath}:`, err.message);
  process.exit(1);
}

const { slug, name } = productSpec;

// Get all products for catalogue (only showOnWebsite: true)
function getAllProducts() {
  const products = [];
  const specDir = 'spec/products';
  const files = readdirSync(specDir).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const spec = JSON.parse(readFileSync(join(specDir, file), 'utf8'));
    if (spec.showOnWebsite) {
      products.push(spec);
    }
  }

  return products.sort((a, b) => a.name.en.localeCompare(b.name.en));
}

// Generate product card HTML
function generateProductCard(product, lang) {
  const isAr = lang === 'ar';
  const basePath = isAr ? '../' : './';
  const productName = isAr ? product.name.ar : product.name.en;
  const productDesc = isAr ? product.description.ar : product.description.en;

  let badges = [];
  if (product.status === 'new-arrival') {
    badges.push(`<span class="mtt-badge mtt-badge-new">${isAr ? 'وصل حديثاً' : 'New arrival'}</span>`);
  } else if (product.status === 'in-stock') {
    badges.push(`<span class="mtt-badge mtt-badge-in-stock">${isAr ? 'متوفر' : 'In stock'}</span>`);
  }

  const badgesHTML = badges.length > 0 ? `\n            ${badges.join('\n            ')}` : '';

  return `        <article class="mtt-card">
          <a href="${basePath}${product.slug}/" class="mtt-card-link">
            <div class="mtt-card-image">
              <div class="photo-ph">
                <svg viewBox="0 0 96 96" aria-hidden="true">
                  <rect x="22" y="12" width="34" height="70" rx="2" fill="var(--forest)"/>
                  <circle cx="48" cy="50" r="3" fill="var(--surface-sunken)"/>
                  <path d="M58 14 H72 V82" fill="none" stroke="var(--brass)" stroke-width="3"/>
                  <line x1="10" y1="83.5" x2="86" y2="83.5" stroke="var(--brass)" stroke-width="1"/>
                </svg>
                <span class="t-caption" style="letter-spacing:.16em;text-transform:uppercase">${isAr ? 'الصورة قريباً' : 'Photo coming soon'}</span>
              </div>${badgesHTML}
            </div>
            <div class="mtt-card-content">
              <h3 class="mtt-card-title">${productName}</h3>
              <p class="mtt-card-text">${productDesc}</p>
            </div>
          </a>
        </article>`;
}

// Update catalogue pages
function updateCatalogue() {
  const products = getAllProducts();

  // Update English catalogue
  const enCataloguePath = 'public/products/index.html';
  let enCatalogue = readFileSync(enCataloguePath, 'utf8');

  const enCards = products.map(p => generateProductCard(p, 'en')).join('\n');
  enCatalogue = enCatalogue.replace(
    /(<div class="product-grid">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/main>)/,
    `$1\n${enCards}\n      $2`
  );

  writeFileSync(enCataloguePath, enCatalogue);
  console.log(`✅ Updated English catalogue (${products.length} products)`);

  // Update Arabic catalogue
  const arCataloguePath = 'public/ar/products/index.html';
  let arCatalogue = readFileSync(arCataloguePath, 'utf8');

  const arCards = products.map(p => generateProductCard(p, 'ar')).join('\n');
  arCatalogue = arCatalogue.replace(
    /(<div class="product-grid">)[\s\S]*?(<\/div>\s*<\/div>\s*<\/main>)/,
    `$1\n${arCards}\n      $2`
  );

  writeFileSync(arCataloguePath, arCatalogue);
  console.log(`✅ Updated Arabic catalogue (${products.length} products)`);
}

// Update footer on all pages
function updateFooters() {
  const products = getAllProducts();

  // Generate footer product links
  const enLinks = products.map(p =>
    `<li><a href="${'../../'.repeat(0)}products/${p.slug}/">${p.name.en}</a></li>`
  ).join('\n          ');

  const arLinks = products.map(p =>
    `<li><a href="${'../../'.repeat(0)}ar/products/${p.slug}/">${p.name.ar}</a></li>`
  ).join('\n          ');

  // Find all HTML files
  function walkDir(dir) {
    const files = [];
    const items = readdirSync(dir);

    for (const item of items) {
      const path = join(dir, item);
      if (statSync(path).isDirectory()) {
        files.push(...walkDir(path));
      } else if (item.endsWith('.html') && item !== '404.html') {
        files.push(path);
      }
    }

    return files;
  }

  const enPages = walkDir('public').filter(p => !p.includes('/ar/'));
  const arPages = walkDir('public/ar');

  // Update English pages
  for (const pagePath of enPages) {
    let content = readFileSync(pagePath, 'utf8');

    // Find the footer's product list and replace it
    content = content.replace(
      /(<nav aria-label="Footer">[\s\S]*?<ul>\s*<li><a href="[^"]*products\/">Products<\/a><\/li>\s*)[\s\S]*?(<li><a href="[^"]*#about">About us<\/a><\/li>)/,
      `$1\n          ${enLinks}\n          $2`
    );

    writeFileSync(pagePath, content);
  }

  console.log(`✅ Updated footer on ${enPages.length} English pages`);

  // Update Arabic pages
  for (const pagePath of arPages) {
    let content = readFileSync(pagePath, 'utf8');

    content = content.replace(
      /(<nav aria-label="Footer">[\s\S]*?<ul>\s*<li><a href="[^"]*products\/">المنتجات<\/a><\/li>\s*)[\s\S]*?(<li><a href="[^"]*#about">عنّا<\/a><\/li>)/,
      `$1\n          ${arLinks}\n          $2`
    );

    writeFileSync(pagePath, content);
  }

  console.log(`✅ Updated footer on ${arPages.length} Arabic pages`);
}

// Update sitemap
function updateSitemap() {
  const products = getAllProducts();
  const sitemapPath = 'public/sitemap.xml';
  let sitemap = readFileSync(sitemapPath, 'utf8');

  // Generate product URLs
  const productUrls = products.flatMap(p => [
    `  <url>
    <loc>https://merhejtimberandtrends.com/products/${p.slug}/</loc>
    <xhtml:link rel="alternate" hreflang="en" href="https://merhejtimberandtrends.com/products/${p.slug}/"/>
    <xhtml:link rel="alternate" hreflang="ar" href="https://merhejtimberandtrends.com/ar/products/${p.slug}/"/>
  </url>`,
    `  <url>
    <loc>https://merhejtimberandtrends.com/ar/products/${p.slug}/</loc>
    <xhtml:link rel="alternate" hreflang="en" href="https://merhejtimberandtrends.com/products/${p.slug}/"/>
    <xhtml:link rel="alternate" hreflang="ar" href="https://merhejtimberandtrends.com/ar/products/${p.slug}/"/>
  </url>`
  ]).join('\n');

  // Replace product URLs section (between products/ index and </urlset>)
  sitemap = sitemap.replace(
    /(\/ar\/products\/\n.*?xhtml:link.*?\n.*?xhtml:link.*?\n  <\/url>\n)([\s\S]*?)(<\/urlset>)/,
    `$1${productUrls}\n$3`
  );

  writeFileSync(sitemapPath, sitemap);
  console.log(`✅ Updated sitemap with ${products.length} products`);
}

// Execute updates
try {
  updateCatalogue();
  updateFooters();
  updateSitemap();

  console.log(`\n✅ Site updated successfully for ${action} of ${name.en}`);

} catch (err) {
  console.error(`❌ Error updating site:`, err.message);
  console.error(err.stack);
  process.exit(1);
}
