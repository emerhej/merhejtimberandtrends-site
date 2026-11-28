#!/usr/bin/env node
/**
 * Generate product pages (English and Arabic) from product spec
 *
 * Uses the existing hydraulic-hinge pages as templates and replaces
 * content with new product data.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';

const SKU = process.argv[2];
if (!SKU) {
  console.error('❌ Usage: generate-product-pages.mjs <SKU>');
  process.exit(1);
}

console.log(`📄 Generating product pages for ${SKU}...`);

// Read product spec
const specPath = `spec/products/${SKU}.json`;
let productSpec;
try {
  productSpec = JSON.parse(readFileSync(specPath, 'utf8'));
} catch (err) {
  console.error(`❌ Could not read ${specPath}:`, err.message);
  process.exit(1);
}

const { slug, name, description, features, specifications, specLabels, colors, status, category, notes } = productSpec;

console.log(`📦 Product: ${name.en}`);
console.log(`🔗 Slug: ${slug}`);

// Badge HTML based on status
function getBadgeHTML(status, colors, lang) {
  let badges = [];

  if (status === 'new-arrival') {
    badges.push(`<span class="mtt-badge mtt-badge-new">${lang === 'en' ? 'New arrival' : 'وصل حديثاً'}</span>`);
  } else if (status === 'in-stock') {
    badges.push(`<span class="mtt-badge mtt-badge-in-stock">${lang === 'en' ? 'In stock' : 'متوفر'}</span>`);
  } else if (status === 'out-of-stock') {
    badges.push(`<span class="mtt-badge mtt-badge-out-of-stock">${lang === 'en' ? 'Out of stock' : 'غير متوفر'}</span>`);
  }

  if (colors && colors.length > 0) {
    const colorText = colors.join(' · ');
    badges.push(`<span class="mtt-badge mtt-badge-category">${colorText}</span>`);
  }

  return badges.length > 0 ? `<div class="product-tags">${badges.join('')}</div>` : '';
}

// Features list HTML
function getFeaturesHTML(featuresList) {
  return featuresList.map(feature =>
    `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span>${feature}</span></li>`
  ).join('\n              ');
}

// Specifications table HTML
function getSpecsHTML(specs, labels, lang) {
  return Object.keys(specs).map(key => {
    const label = labels[key] || key;
    const value = specs[key];
    return `<tr><th scope="row">${label}</th><td dir="ltr">${value}</td></tr>`;
  }).join('\n                ');
}

// Generate English page
function generateEnglishPage() {
  const template = readFileSync('public/products/hydraulic-hinge/index.html', 'utf8');

  let page = template
    // Meta tags
    .replace(/<title>.*?<\/title>/, `<title>${name.en} — Merhej Timber &amp; Trends</title>`)
    .replace(/<meta name="description" content=".*?"/, `<meta name="description" content="${description.en}"`)
    .replace(/(<link rel="canonical" href=").*?"/, `$1https://merhejtimberandtrends.com/products/${slug}/"`)
    .replace(/(<link rel="alternate" hreflang="en" href=").*?"/, `$1https://merhejtimberandtrends.com/products/${slug}/"`)
    .replace(/(<link rel="alternate" hreflang="ar" href=").*?"/, `$1https://merhejtimberandtrends.com/ar/products/${slug}/"`)
    .replace(/(<link rel="alternate" hreflang="x-default" href=").*?"/, `$1https://merhejtimberandtrends.com/products/${slug}/"`)
    .replace(/(<meta property="og:title" content=").*?"/, `$1${name.en} — Merhej Timber &amp; Trends"`)
    .replace(/(<meta property="og:description" content=").*?"/, `$1${description.en}"`)
    .replace(/(<meta property="og:url" content=").*?"/, `$1https://merhejtimberandtrends.com/products/${slug}/"`)
    // Header language link
    .replace(/(<a class="nav-lang" href=").*?(".*?العربية)/, `$1../../ar/products/${slug}/$2`)
    // Breadcrumb
    .replace(/(<li aria-current="page">).*?(<\/li>)/, `$1${name.en}$2`)
    // Main content
    .replace(/(<p class="t-eyebrow".*?>).*?(<\/p>)/, `$1${category}$2`)
    .replace(/(<h1 class="t-h1">).*?(<\/h1>)/, `$1${name.en}$2`)
    .replace(/<div class="product-tags">[\s\S]*?<\/div>/, getBadgeHTML(status, colors, 'en'))
    .replace(/(<p class="t-body-lg product-lead">).*?(<\/p>)/, `$1${description.en}$2`)
    // Features
    .replace(/(<ul class="features t-body">)[\s\S]*?(<\/ul>)/, `$1\n              ${getFeaturesHTML(features.en)}\n            $2`)
    // Specs table
    .replace(/(<tbody>)[\s\S]*?(<\/tbody>)/, `$1\n                ${getSpecsHTML(specifications, specLabels.en, 'en')}\n              $2`);

  // Notes if present
  if (notes?.en) {
    page = page.replace(/(<p class="t-small note">).*?(<\/p>)/, `$1${notes.en}$2`);
  }

  // Footer links - update Hydraulic Hinge to this product
  page = page.replace(
    /(<li><a href="..\/..\/products\/)hydraulic-hinge\/(".*?>)Hydraulic Hinge/g,
    `$1${slug}/$2${name.en}`
  );

  return page;
}

// Generate Arabic page
function generateArabicPage() {
  const template = readFileSync('public/ar/products/hydraulic-hinge/index.html', 'utf8');

  let page = template
    // Meta tags
    .replace(/<title>.*?<\/title>/, `<title>${name.ar} — Merhej Timber &amp; Trends</title>`)
    .replace(/<meta name="description" content=".*?"/, `<meta name="description" content="${description.ar}"`)
    .replace(/(<link rel="canonical" href=").*?"/, `$1https://merhejtimberandtrends.com/ar/products/${slug}/"`)
    .replace(/(<link rel="alternate" hreflang="en" href=").*?"/, `$1https://merhejtimberandtrends.com/products/${slug}/"`)
    .replace(/(<link rel="alternate" hreflang="ar" href=").*?"/, `$1https://merhejtimberandtrends.com/ar/products/${slug}/"`)
    .replace(/(<link rel="alternate" hreflang="x-default" href=").*?"/, `$1https://merhejtimberandtrends.com/products/${slug}/"`)
    .replace(/(<meta property="og:title" content=").*?"/, `$1${name.ar} — Merhej Timber &amp; Trends"`)
    .replace(/(<meta property="og:description" content=").*?"/, `$1${description.ar}"`)
    .replace(/(<meta property="og:url" content=").*?"/, `$1https://merhejtimberandtrends.com/ar/products/${slug}/"`)
    // Header language link
    .replace(/(<a class="nav-lang" href=").*?(".*?>English)/, `$1../../products/${slug}/$2`)
    // Breadcrumb
    .replace(/(<li aria-current="page">).*?(<\/li>)/, `$1${name.ar}$2`)
    // Main content
    .replace(/(<p class="t-eyebrow".*?>).*?(<\/p>)/, `$1${category}$2`)  // Category stays in English
    .replace(/(<h1 class="t-h1">).*?(<\/h1>)/, `$1${name.ar}$2`)
    .replace(/<div class="product-tags">[\s\S]*?<\/div>/, getBadgeHTML(status, colors, 'ar'))
    .replace(/(<p class="t-body-lg product-lead">).*?(<\/p>)/, `$1${description.ar}$2`)
    // Features
    .replace(/(<ul class="features t-body">)[\s\S]*?(<\/ul>)/, `$1\n              ${getFeaturesHTML(features.ar)}\n            $2`)
    // Specs table (values stay the same, labels change)
    .replace(/(<tbody>)[\s\S]*?(<\/tbody>)/, `$1\n                ${getSpecsHTML(specifications, specLabels.ar, 'ar')}\n              $2`);

  // Notes if present
  if (notes?.ar) {
    page = page.replace(/(<p class="t-small note">).*?(<\/p>)/, `$1${notes.ar}$2`);
  }

  // Footer links - update Hydraulic Hinge to this product
  page = page.replace(
    /(<li><a href="..\/..\/ar\/products\/)hydraulic-hinge\/(".*?>)مفصلة باب هيدروليك/g,
    `$1${slug}/$2${name.ar}`
  );

  return page;
}

// Create directories and write files
const enDir = join('public/products', slug);
const arDir = join('public/ar/products', slug);

try {
  mkdirSync(enDir, { recursive: true });
  mkdirSync(arDir, { recursive: true });

  const enPage = generateEnglishPage();
  const arPage = generateArabicPage();

  writeFileSync(join(enDir, 'index.html'), enPage);
  writeFileSync(join(arDir, 'index.html'), arPage);

  console.log(`✅ Created: public/products/${slug}/index.html`);
  console.log(`✅ Created: public/ar/products/${slug}/index.html`);

  // Output result for workflow
  const result = {
    success: true,
    slug: slug,
    files: [
      `public/products/${slug}/index.html`,
      `public/ar/products/${slug}/index.html`
    ]
  };

  console.log('\n' + JSON.stringify(result, null, 2));

} catch (err) {
  console.error(`❌ Error generating pages:`, err.message);
  process.exit(1);
}
