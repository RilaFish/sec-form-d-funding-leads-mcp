# SEC Form D Startup Funding & VC Deal Leads MCP

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Apify Actor](https://img.shields.io/badge/Apify-rilafish%2Fsec--form--d--funding--leads--mcp-purple)](https://apify.com/rilafish/sec-form-d-funding-leads-mcp)
[![Glama MCP Server](https://glama.ai/mcp/servers/RilaFish/sec-form-d-funding-leads-mcp/badges/score.svg)](https://glama.ai/mcp/servers/RilaFish/sec-form-d-funding-leads-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-rilafish-sec-form-d-funding-leads-mcp-b358b33e/badge.svg)](https://www.tensorblock.co/mcp/servers/github-rilafish-sec-form-d-funding-leads-mcp-b358b33e)


Zero-dependency Node.js CLI and stdio **Model Context Protocol (MCP)** server wrapping the hosted Apify Actor [`rilafish/sec-form-d-funding-leads-mcp`](https://apify.com/rilafish/sec-form-d-funding-leads-mcp).

Extract **real-time SEC EDGAR Form D private placements**, newly funded startups, VC/PE raises, Rule 506(b)/506(c) deals, **executive officers & directors**, broker-dealers (with CRD numbers), **direct issuer phone numbers**, and AI/RAG Markdown deal briefs — pure HTTP, zero proxy, `$0.004 / filing` (`$4.00 / 1,000` filings).

![SEC Form D Startup Funding and VC Deal Leads MCP Preview](https://rilafish.github.io/assets/previews/sec-form-d-funding-leads-mcp-preview.png)

## Quick Start

### 1. Hosted Apify MCP (Recommended — Zero Local Install)

Add to Claude Desktop, Cursor, Claude Code, or Windsurf (see [`examples/mcp-config.example.json`](./examples/mcp-config.example.json)):

```json
{
  "mcpServers": {
    "sec-form-d-funding-leads": {
      "url": "https://mcp.apify.com/?tools=rilafish/sec-form-d-funding-leads-mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

### 2. Local Stdio MCP Server (Zero Clone via `npx`)

```json
{
  "mcpServers": {
    "sec-form-d-funding-leads-stdio": {
      "command": "npx",
      "args": ["-y", "github:RilaFish/sec-form-d-funding-leads-mcp", "--mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

Or run via Docker:

```bash
docker build -t sec-form-d-funding-leads-mcp .
docker run -i --rm -e APIFY_TOKEN="YOUR_APIFY_TOKEN" sec-form-d-funding-leads-mcp
```

### 3. CLI Usage (Zero Clone via `npx`)

```bash
# Find newly funded software startups (excluding hedge/VC funds)
APIFY_TOKEN="YOUR_APIFY_TOKEN" npx -y github:RilaFish/sec-form-d-funding-leads-mcp \
  --query "software" --exclude-pooled-funds --max-items 5 --markdown

# Pull $1M+ raises with direct phone numbers in CA, NY, TX, or MA
APIFY_TOKEN="YOUR_APIFY_TOKEN" npx -y github:RilaFish/sec-form-d-funding-leads-mcp \
  --min-sold 1000000 --only-with-phone --exclude-pooled-funds --states "CA,NY,TX,MA" --max-items 10
```

## Available MCP Tools

| Tool | Description |
| --- | --- |
| `search_sec_form_d_filings` | Full-control SEC EDGAR Form D search across keywords, date windows, amendments, pooled-fund exclusions, industry groups, states, USD raised thresholds, phone filter, and incremental `onlyNew` deduplication. |
| `find_funded_startup_leads` | Preset B2B SDR & VC deal-sourcing tool isolating operating startups (`excludePooledFunds: true`) with `$1M+` raised and direct issuer phone numbers by default. |

## Transparent Pay-Per-Event Pricing

- **$0.004 / delivered filing** (**$4.00 / 1,000** enriched SEC Form D filings with executive officers, broker-dealers, issuer phone numbers, and Markdown deal briefs).
- **$0.00** on zero results, filtered-out pooled funds, or already-seen accession numbers skipped via `onlyNew: true`.

## Examples & Automations

- [`examples/fetch_funded_startups.mjs`](./examples/fetch_funded_startups.mjs) — Node.js script fetching `$1M+` funded startups with Markdown briefs
- [`examples/mcp-config.example.json`](./examples/mcp-config.example.json) — Hosted & stdio MCP client config snippet
- [`examples/n8n-daily-form-d-alerts.json`](./examples/n8n-daily-form-d-alerts.json) — Ready-to-import n8n workflow for daily Slack alerts on new `$1M+` SEC Form D raises

## Testing

```bash
npm test
```

## Try Online on Glama

View this server on the [Glama MCP Directory](https://glama.ai/mcp/servers/RilaFish/sec-form-d-funding-leads-mcp) where you can:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## Related B2B & Research MCP Servers

Explore the full 7-tool RilaFish MCP suite and interactive 1-click config generator at **[rilafish.github.io](https://rilafish.github.io/)**:

| Product | Pricing | Apify Store | GitHub MCP Repo | Hosted MCP |
| --- | --- | --- | --- | --- |
| **US Federal Contracts & Grants MCP (SAM.gov + Grants.gov)** | `$2.50 / 1K opportunities` | [Apify Store](https://apify.com/rilafish/us-federal-contracts-grants-mcp) | [GitHub](https://github.com/RilaFish/us-federal-contracts-grants-mcp) | `https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp` |
| **Apple Podcasts Leads & Host Emails MCP** | `$4.00 / 1K verified leads` | [Apify Store](https://apify.com/rilafish/apple-podcasts-leads-mcp) | [GitHub](https://github.com/RilaFish/apple-podcasts-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/apple-podcasts-leads-mcp` |
| **UK Companies House KYB, Directors & Beneficial Owners MCP** | `$3.00 / 1K enriched companies` | [Apify Store](https://apify.com/rilafish/uk-companies-house-leads-mcp) | [GitHub](https://github.com/RilaFish/uk-companies-house-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/uk-companies-house-leads-mcp` |
| **Shopify App Store Scraper — Pricing, Emails & Reviews MCP** | `$3.50 / 1K records` | [Apify Store](https://apify.com/rilafish/shopify-app-store-leads-mcp) | [GitHub](https://github.com/RilaFish/shopify-app-store-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/shopify-app-store-leads-mcp` |
| **Academic Research, PubMed, arXiv & OpenAlex Papers MCP** | `$2.00 / 1K papers` | [Apify Store](https://apify.com/rilafish/academic-research-papers-mcp) | [GitHub](https://github.com/RilaFish/academic-research-papers-mcp) | `https://mcp.apify.com/?actors=rilafish/academic-research-papers-mcp` |
| **Google Patents & Prior-Art Claims MCP** | `$5.00 / 1K patents` | [Apify Store](https://apify.com/rilafish/google-patents-prior-art-mcp) | [GitHub](https://github.com/RilaFish/google-patents-prior-art-mcp) | `https://mcp.apify.com/?actors=rilafish/google-patents-prior-art-mcp` |
| **SEC Form D Startup Funding & VC Deal Leads MCP** | `$4.00 / 1K filings` | [Apify Store](https://apify.com/rilafish/sec-form-d-funding-leads-mcp) | [GitHub](https://github.com/RilaFish/sec-form-d-funding-leads-mcp) | `https://mcp.apify.com/?tools=rilafish/sec-form-d-funding-leads-mcp` |

## Links & License

- **Docs & Config Generator:** <https://rilafish.github.io/sec-form-d-funding-leads-mcp/>
- **GitHub Repository:** <https://github.com/RilaFish/sec-form-d-funding-leads-mcp>
- **Glama Directory:** <https://glama.ai/mcp/servers/RilaFish/sec-form-d-funding-leads-mcp>
- **Apify Store Actor:** <https://apify.com/rilafish/sec-form-d-funding-leads-mcp>
- **Hosted MCP Endpoint:** `https://mcp.apify.com/?tools=rilafish/sec-form-d-funding-leads-mcp`
- **License:** MIT — see [`LICENSE`](./LICENSE).
