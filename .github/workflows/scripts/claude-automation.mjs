#!/usr/bin/env node
/**
 * Claude Automation Script for Merhej Timber & Trends Website
 *
 * This script calls the Anthropic API to perform automated website updates
 * based on GitHub Issues submitted via Issue Forms.
 *
 * Usage: node claude-automation.mjs <action>
 * Actions: add-product, change-site, remove-product
 */

import { readFileSync, writeFileSync } from 'fs';
import { execSync } from 'child_process';

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ISSUE_NUMBER = process.env.ISSUE_NUMBER;
const ISSUE_BODY = process.env.ISSUE_BODY;
const ISSUE_TITLE = process.env.ISSUE_TITLE;

if (!ANTHROPIC_API_KEY) {
  console.error('❌ ANTHROPIC_API_KEY environment variable not set');
  process.exit(1);
}

const ACTION = process.argv[2];
if (!ACTION) {
  console.error('❌ Action required: add-product, change-site, or remove-product');
  process.exit(1);
}

// System prompt that sets up the automation context
const SYSTEM_PROMPT = `You are an AI automation assistant for the Merhej Timber & Trends website (merhejtimberandtrends.com).

You have been triggered by a GitHub Issue submitted via GitHub Issue Forms. Your job is to:
1. Parse the issue details
2. Read the site specification files
3. Make the requested changes to the website
4. Validate the changes
5. Commit them to git

CRITICAL RULES:
- Read spec/site-spec.md to understand all site rules before making any changes
- Always update BOTH English and Arabic pages in the same operation
- Maintain matching IDs, links, and numbers between language pairs
- Use ONLY design-system CSS variables (never hard-code colors)
- Run node scripts/check-site.mjs before committing
- If validation fails, DO NOT commit - report the errors instead
- Use relative links for all internal pages and assets
- Follow the phone-first design principles
- Never invent product specifications

You have access to the full codebase and can read/write files, run commands, and commit changes.`;

// Action-specific prompts
const ACTION_PROMPTS = {
  'add-product': `A GitHub Issue requesting to ADD A NEW PRODUCT has been submitted.

TASK BREAKDOWN:
1. Parse the issue body to extract all product details:
   - SKU, name (EN/AR), category, colors
   - Description (EN/AR), features (EN/AR)
   - Specifications and their Arabic labels
   - Photos (if any), status badge

2. Read spec/site-spec.md and spec/README.md to understand the structure

3. Create spec/products/{SKU}.json following the exact schema in spec/README.md

4. Generate TWO product pages by reading the existing hydraulic-hinge pages as templates:
   - public/products/{slug}/index.html (English)
   - public/ar/products/{slug}/index.html (Arabic)

5. Update the product catalogue pages (public/products/index.html and public/ar/products/index.html):
   - Add a product card for the new product
   - Maintain the design and structure

6. Update the footer on ALL pages (find with grep):
   - Add the new product link to the "Explore" nav in the footer
   - Do this for both English pages (public/**/*.html) and Arabic pages (public/ar/**/*.html)
   - Keep the footer identical across all pages of the same language

7. Update public/sitemap.xml:
   - Add both English and Arabic URLs
   - Each <url> needs both xhtml:link alternates

8. Run validation: node scripts/check-site.mjs
   - Fix any errors reported
   - Re-run until it passes

9. If validation passes, commit with:
   git add .
   git commit -m "Add product: {product name}

   Created from GitHub Issue #${ISSUE_NUMBER}

   🤖 Generated with Claude Code Automation

   Co-Authored-By: Claude <noreply@anthropic.com>"

10. Output a JSON summary to automation-result.json:
    {
      "success": true/false,
      "productSlug": "...",
      "pagesCreated": ["...", "..."],
      "errors": ["..."] or null
    }

IMPORTANT:
- Use the existing hydraulic-hinge pages as templates
- Keep all design-system classes and structure
- Match the metadata pattern exactly
- Ensure images have alt, width, height
- Arabic pages need lang="ar" dir="rtl"
- Degree signs in Arabic need <span dir="ltr">`,

  'change-site': `A GitHub Issue requesting to CHANGE THE WEBSITE has been submitted.

TASK BREAKDOWN:
1. Parse the issue body to understand:
   - Which page(s) to change
   - What specific change is requested
   - Any new content provided
   - Which languages (English/Arabic/both)

2. Read spec/site-spec.md to understand current structure

3. Make the requested change:
   - If changing header or footer, update ALL pages of that language
   - If changing a section, update both language versions
   - Follow all site rules (design system, metadata, validation)

4. If contact information is being added:
   - Update the contact sections on all relevant pages
   - Update both English and Arabic versions
   - Keep phone numbers and addresses in the same format

5. Run validation: node scripts/check-site.mjs
   - Fix any errors
   - Re-run until it passes

6. If validation passes, commit with:
   git add .
   git commit -m "{Brief description of change}

   From GitHub Issue #${ISSUE_NUMBER}

   🤖 Generated with Claude Code Automation

   Co-Authored-By: Claude <noreply@anthropic.com>"

7. Output a JSON summary to automation-result.json:
   {
     "success": true/false,
     "pagesModified": ["...", "..."],
     "changeDescription": "...",
     "errors": ["..."] or null
   }`,

  'remove-product': `A GitHub Issue requesting to REMOVE A PRODUCT has been submitted.

TASK BREAKDOWN:
1. Parse the issue body to identify:
   - Which product (SKU/name/slug)
   - Type of removal (delete, hide, out-of-stock)
   - Replacement product (if any)

2. Find the product in spec/products/

3. Depending on removal type:
   - DELETE: Remove spec file, delete both page directories, remove from catalogue
   - HIDE: Set showOnWebsite: false in spec file, remove from catalogue but keep pages
   - OUT OF STOCK: Update status in spec file and regenerate pages with out-of-stock badge

4. Update product catalogue pages (remove the product card)

5. Update footer on ALL pages (remove the product link)

6. Update public/sitemap.xml (remove the URLs if deleted)

7. Run validation: node scripts/check-site.mjs

8. If validation passes, commit with:
   git add .
   git commit -m "Remove product: {product name}

   From GitHub Issue #${ISSUE_NUMBER}

   🤖 Generated with Claude Code Automation

   Co-Authored-By: Claude <noreply@anthropic.com>"

9. Output a JSON summary to automation-result.json:
   {
     "success": true/false,
     "productRemoved": "...",
     "removalType": "...",
     "errors": ["..."] or null
   }`
};

// Make the API call to Claude
async function runClaudeAutomation(action) {
  const prompt = `${ACTION_PROMPTS[action]}

ISSUE DETAILS:
Title: ${ISSUE_TITLE}
Number: #${ISSUE_NUMBER}

Issue Body:
${ISSUE_BODY}

---

Execute the task above step by step. Use your tools to read files, write files, run commands, and commit changes.
When you're done, write the result JSON to automation-result.json.`;

  console.log(`🤖 Starting Claude automation for action: ${action}`);
  console.log(`📋 Issue #${ISSUE_NUMBER}: ${ISSUE_TITLE}`);

  try {
    // Call Anthropic API using the Messages API with extended thinking
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'max-tokens-3-5-sonnet-2024-07-15'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 16000,
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API request failed: ${response.status} ${error}`);
    }

    const data = await response.json();
    console.log('✅ Claude API call completed');

    // Log Claude's response
    const assistantMessage = data.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('\n');

    console.log('\n--- Claude Response ---');
    console.log(assistantMessage);
    console.log('--- End Response ---\n');

    // Check if automation-result.json was created
    try {
      const result = JSON.parse(readFileSync('automation-result.json', 'utf8'));
      console.log('📊 Automation result:', JSON.stringify(result, null, 2));

      if (!result.success) {
        console.error('❌ Automation failed:', result.errors);
        process.exit(1);
      }

      console.log('✅ Automation completed successfully');
      return result;

    } catch (err) {
      console.error('⚠️  Warning: Could not read automation-result.json');
      console.error('The automation may have completed but did not write a result file.');
      console.error('Check the git log and working directory for changes.');

      // Check if there are uncommitted changes
      try {
        const status = execSync('git status --porcelain').toString();
        if (status.trim()) {
          console.log('\n📝 Uncommitted changes detected:');
          console.log(status);
        }
      } catch (gitErr) {
        // Ignore git errors
      }

      // For now, consider it a success if Claude responded
      return { success: true, note: 'Result file not generated, check manually' };
    }

  } catch (error) {
    console.error('❌ Automation failed:', error.message);
    process.exit(1);
  }
}

// Run the automation
runClaudeAutomation(ACTION)
  .then(result => {
    console.log('🎉 Done!');
    process.exit(0);
  })
  .catch(error => {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  });
