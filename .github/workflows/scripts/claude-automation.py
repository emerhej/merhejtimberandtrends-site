#!/usr/bin/env python3
"""
Claude Automation Script for Merhej Timber & Trends Website

This script uses the Anthropic API with extended thinking to automate
website updates based on GitHub Issues.
"""

import os
import sys
import json
import subprocess
from anthropic import Anthropic

ANTHROPIC_API_KEY = os.environ.get('ANTHROPIC_API_KEY')
ISSUE_NUMBER = os.environ.get('ISSUE_NUMBER')
ISSUE_BODY = os.environ.get('ISSUE_BODY', '')
ISSUE_TITLE = os.environ.get('ISSUE_TITLE', '')

if not ANTHROPIC_API_KEY:
    print('❌ ANTHROPIC_API_KEY environment variable not set')
    sys.exit(1)

ACTION = sys.argv[1] if len(sys.argv) > 1 else None
if not ACTION:
    print('❌ Action required: add-product, change-site, or remove-product')
    sys.exit(1)

# Parse the GitHub Issue Form data
def parse_issue_body(body):
    """Parse the markdown-formatted issue body from GitHub Issue Forms."""
    data = {}
    current_field = None

    for line in body.split('\n'):
        line = line.strip()
        if line.startswith('### '):
            current_field = line[4:].strip()
            data[current_field] = ''
        elif current_field and line and not line.startswith('_No response_'):
            if data[current_field]:
                data[current_field] += '\n' + line
            else:
                data[current_field] = line

    return data

# Generate detailed instructions for Claude based on the action
def get_task_instructions(action, issue_data):
    """Generate the specific task instructions for Claude."""

    if action == 'add-product':
        return f"""You are adding a new product to the Merhej Timber & Trends website.

PARSED ISSUE DATA:
{json.dumps(issue_data, indent=2, ensure_ascii=False)}

STEP-BY-STEP TASK:

1. **Create product spec file**:
   - File: `spec/products/{{SKU}}.json`
   - Follow the exact schema in `spec/README.md`
   - Parse all fields from the issue data above
   - Convert status to: "new-arrival", "in-stock", or null

2. **Generate English product page**:
   - Use `public/products/hydraulic-hinge/index.html` as a template
   - Path: `public/products/{{slug}}/index.html`
   - Update ALL metadata (title, description, canonical, hreflang, og tags)
   - Use the product data from the spec file
   - Relative links: `../../` for home, `../` for products index

3. **Generate Arabic product page**:
   - Use `public/ar/products/hydraulic-hinge/index.html` as a template
   - Path: `public/ar/products/{{slug}}/index.html`
   - `<html lang="ar" dir="rtl">`
   - All content in Arabic (from spec file)
   - Keep measurements and brand name in Latin
   - Relative links: `../../` for home, `../` for products index

4. **Update product catalogue pages**:
   - Add product card to `public/products/index.html`
   - Add product card to `public/ar/products/index.html`
   - Follow the existing card structure exactly

5. **Update footer on ALL pages**:
   - Find all English pages: `find public -name "*.html" ! -path "*/ar/*" ! -name "404.html"`
   - Find all Arabic pages: `find public/ar -name "*.html"`
   - Add link to the new product in the footer's "Explore" nav
   - Keep footer identical across all pages of the same language

6. **Update sitemap**:
   - Add to `public/sitemap.xml`:
   ```xml
   <url>
     <loc>https://merhejtimberandtrends.com/products/{{slug}}/</loc>
     <xhtml:link rel="alternate" hreflang="en" href="https://merhejtimberandtrends.com/products/{{slug}}/"/>
     <xhtml:link rel="alternate" hreflang="ar" href="https://merhejtimberandtrends.com/ar/products/{{slug}}/"/>
   </url>
   <url>
     <loc>https://merhejtimberandtrends.com/ar/products/{{slug}}/</loc>
     <xhtml:link rel="alternate" hreflang="en" href="https://merhejtimberandtrends.com/products/{{slug}}/"/>
     <xhtml:link rel="alternate" hreflang="ar" href="https://merhejtimberandtrends.com/ar/products/{{slug}}/"/>
   </url>
   ```

7. **Validate**:
   - Run: `node scripts/check-site.mjs`
   - If errors, fix them and re-run
   - Don't proceed until validation passes

8. **Commit**:
   ```bash
   git config user.name "Claude Automation"
   git config user.email "automation@anthropic.com"
   git add .
   git commit -m "Add product: {{product_name}}

   Created from GitHub Issue #{ISSUE_NUMBER}

   🤖 Generated with Claude Code Automation

   Co-Authored-By: Claude <noreply@anthropic.com>"
   ```

CRITICAL RULES:
- Read `spec/site-spec.md` to understand all requirements
- Both English and Arabic pages MUST be created
- Use ONLY design-system CSS variables
- Maintain phone-first design
- Never hard-code colors
- All images need alt, width, height
- Run validation before committing

Provide your response as a detailed plan of what commands to run."""

    elif action == 'change-site':
        return f"""You are making a change to the Merhej Timber & Trends website.

PARSED ISSUE DATA:
{json.dumps(issue_data, indent=2, ensure_ascii=False)}

STEP-BY-STEP TASK:

1. **Understand the change**:
   - Page: {issue_data.get('Which page?', 'Unknown')}
   - Change description: {issue_data.get('What do you want to change?', 'Unknown')}

2. **Read spec/site-spec.md** to understand current structure

3. **Make the change**:
   - If changing header or footer → update ALL pages of that language
   - If changing specific section → update both EN and AR versions
   - Follow all design system rules

4. **Validate**: Run `node scripts/check-site.mjs`

5. **Commit** with descriptive message

Provide your response as a detailed plan of what to change and how."""

    elif action == 'remove-product':
        return f"""You are removing a product from the Merhej Timber & Trends website.

PARSED ISSUE DATA:
{json.dumps(issue_data, indent=2, ensure_ascii=False)}

STEP-BY-STEP TASK:

1. **Find the product** in `spec/products/`

2. **Apply removal**:
   - If "Completely remove": Delete spec file, delete page directories, remove from catalogue
   - If "Hide": Set `showOnWebsite: false` in spec, remove from catalogue
   - If "Out of stock": Update status in spec to "out-of-stock"

3. **Update catalogue pages**: Remove product card

4. **Update footer on ALL pages**: Remove product link

5. **Update sitemap**: Remove URLs (if deleted)

6. **Validate**: Run `node scripts/check-site.mjs`

7. **Commit**

Provide your response as a detailed plan of what to do."""

    return ""

def main():
    print(f'🤖 Starting Claude automation for action: {ACTION}')
    print(f'📋 Issue #{ISSUE_NUMBER}: {ISSUE_TITLE}')

    # Parse issue body
    issue_data = parse_issue_body(ISSUE_BODY)
    print(f'\n📝 Parsed {len(issue_data)} fields from issue\n')

    # Get task instructions
    instructions = get_task_instructions(ACTION, issue_data)

    # NOTE: The Messages API doesn't have extended thinking or tool use built-in like Claude Code.
    # This is a simplified version that asks Claude to generate a plan.
    # For full automation, you would need to:
    # 1. Use Claude Code (which has tool use)
    # 2. OR implement tool use manually by parsing Claude's responses and executing commands
    # 3. OR use a different architecture (e.g., Claude generates scripts, we execute them)

    print("⚠️  NOTE: This automation script is a proof-of-concept.")
    print("For full automation, consider using Claude Code's agent capabilities")
    print("or implementing a custom tool-use loop.\n")

    # Initialize Anthropic client
    client = Anthropic(api_key=ANTHROPIC_API_KEY)

    # Call Claude to get the plan
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=8000,
        system="""You are an automation assistant for the Merhej Timber & Trends website.
You generate detailed, executable plans for website updates based on GitHub Issues.
Your plans should be clear step-by-step instructions that could be executed manually or automated.""",
        messages=[
            {
                "role": "user",
                "content": instructions
            }
        ]
    )

    # Extract and print the plan
    plan = response.content[0].text
    print("--- CLAUDE'S PLAN ---")
    print(plan)
    print("--- END PLAN ---\n")

    # Save the plan to a file
    with open('automation-plan.txt', 'w', encoding='utf-8') as f:
        f.write(plan)

    print("✅ Plan saved to automation-plan.txt")
    print("\n⚠️  This is a planning-only mode. To execute automatically,")
    print("   this script needs to be enhanced with tool use capabilities.")
    print("   For now, review the plan and execute manually, or run")
    print("   the same task through Claude Code interactively.\n")

    # Create a result file indicating this is planning-only
    result = {
        "success": False,
        "mode": "planning-only",
        "message": "Claude generated a plan but did not execute it. Full automation requires tool use implementation.",
        "planFile": "automation-plan.txt"
    }

    with open('automation-result.json', 'w') as f:
        json.dump(result, f, indent=2)

    # For now, exit with code 1 to indicate manual intervention needed
    print("❌ Exiting with error code (manual intervention required)")
    sys.exit(1)

if __name__ == '__main__':
    main()
