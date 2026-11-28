#!/usr/bin/env node
/**
 * Parse GitHub Issue Forms body into structured JSON
 *
 * GitHub Issue Forms create markdown-formatted bodies with headers and values.
 * This script extracts that data into a clean JSON structure.
 */

import { readFileSync, writeFileSync } from 'fs';

function parseIssueBody(body) {
  const data = {};
  let currentField = null;
  let currentValue = [];

  const lines = body.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();

    // Check if this is a field header (### Field Name)
    if (trimmed.startsWith('### ')) {
      // Save previous field if it exists
      if (currentField) {
        const value = currentValue.join('\n').trim();
        data[currentField] = value === '_No response_' ? '' : value;
      }

      // Start new field
      currentField = trimmed.substring(4).trim();
      currentValue = [];
    } else if (currentField && trimmed) {
      // Add to current field value (skip empty lines)
      currentValue.push(trimmed);
    }
  }

  // Save last field
  if (currentField) {
    const value = currentValue.join('\n').trim();
    data[currentField] = value === '_No response_' ? '' : value;
  }

  return data;
}

function convertProductData(parsed) {
  /**
   * Convert parsed issue data into product spec JSON format
   */

  // Parse specifications into key-value pairs
  const specs = {};
  const specLabelsEn = {};
  const specLabelsAr = {};

  if (parsed['Specifications']) {
    const specLines = parsed['Specifications'].split('\n').filter(l => l.trim());
    const arLabelLines = (parsed['Specification Labels (Arabic)'] || '').split('\n').filter(l => l.trim());

    specLines.forEach((line, index) => {
      const match = line.match(/^(.+?):\s*(.+)$/);
      if (match) {
        const label = match[1].trim();
        const value = match[2].trim();
        // Create camelCase key from label
        const key = label.toLowerCase()
          .replace(/[^a-z0-9]+(.)/g, (m, chr) => chr.toUpperCase());

        specs[key] = value;
        specLabelsEn[key] = label;

        // Map Arabic label if available
        if (arLabelLines[index]) {
          specLabelsAr[key] = arLabelLines[index].trim();
        }
      }
    });
  }

  // Parse features into arrays
  const featuresEn = (parsed['Features (English)'] || '').split('\n').filter(l => l.trim());
  const featuresAr = (parsed['Features (Arabic)'] || '').split('\n').filter(l => l.trim());

  // Generate slug from product name
  const slug = (parsed['Product Name (English)'] || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  // Map status
  const statusMap = {
    'New arrival': 'new-arrival',
    'In stock': 'in-stock',
    'No badge': null
  };
  const status = statusMap[parsed['Product Status']] || null;

  // Build product spec
  const productSpec = {
    sku: parsed['Product SKU'] || '',
    slug: slug,
    category: parsed['Category'] || '',
    showOnWebsite: true,
    status: status,
    name: {
      en: parsed['Product Name (English)'] || '',
      ar: parsed['Product Name (Arabic)'] || ''
    },
    description: {
      en: parsed['Description (English)'] || '',
      ar: parsed['Description (Arabic)'] || ''
    },
    colors: (parsed['Available Colors/Finishes'] || '').split(',').map(c => c.trim()).filter(Boolean),
    features: {
      en: featuresEn,
      ar: featuresAr
    },
    specifications: specs,
    specLabels: {
      en: specLabelsEn,
      ar: specLabelsAr
    },
    photos: [],
    notes: parsed['Additional Notes'] ? {
      en: parsed['Additional Notes'],
      ar: '' // Would need translation
    } : undefined
  };

  return productSpec;
}

function convertSiteChangeData(parsed) {
  /**
   * Convert parsed issue data for site changes
   */
  return {
    page: parsed['Which page?'] || '',
    productSlug: parsed['Product Slug (if changing a product page)'] || '',
    changeDescription: parsed['What do you want to change?'] || '',
    newContent: parsed['New Content (if applicable)'] || '',
    languages: {
      english: parsed['Which languages?']?.includes('English') || false,
      arabic: parsed['Which languages?']?.includes('Arabic') || false
    },
    additionalNotes: parsed['Additional Context'] || ''
  };
}

function convertRemoveProductData(parsed) {
  /**
   * Convert parsed issue data for product removal
   */
  return {
    productIdentifier: parsed['Product to Remove'] || '',
    removalType: parsed['Type of Removal'] || '',
    reason: parsed['Reason for Removal (optional)'] || '',
    replacementSku: parsed['Replacement Product (optional)'] || ''
  };
}

// Main execution
const issueBody = process.env.ISSUE_BODY || '';
const issueType = process.argv[2]; // 'product', 'site-change', or 'remove-product'

if (!issueBody) {
  console.error('❌ ISSUE_BODY environment variable not set');
  process.exit(1);
}

if (!issueType) {
  console.error('❌ Issue type required: product, site-change, or remove-product');
  process.exit(1);
}

console.log(`📋 Parsing ${issueType} issue...`);

const parsed = parseIssueBody(issueBody);
console.log(`✅ Parsed ${Object.keys(parsed).length} fields`);

let result;
if (issueType === 'product') {
  result = convertProductData(parsed);
  console.log(`📦 Product: ${result.name.en} (${result.sku})`);
  console.log(`🔗 Slug: ${result.slug}`);
} else if (issueType === 'site-change') {
  result = convertSiteChangeData(parsed);
  console.log(`📄 Page: ${result.page}`);
} else if (issueType === 'remove-product') {
  result = convertRemoveProductData(parsed);
  console.log(`🗑️  Product: ${result.productIdentifier}`);
}

// Write to file
const outputFile = 'parsed-issue.json';
writeFileSync(outputFile, JSON.stringify(result, null, 2));
console.log(`💾 Saved to ${outputFile}`);

// Also output to stdout for piping
console.log('\n--- JSON OUTPUT ---');
console.log(JSON.stringify(result, null, 2));
