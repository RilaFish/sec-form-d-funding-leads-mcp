/**
 * Example: Fetch freshly funded US software & AI operating startups ($1M+ raised)
 * with direct phone numbers and executive contacts via Apify Actor
 * `rilafish/sec-form-d-funding-leads-mcp`.
 *
 * Usage:
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node examples/fetch_funded_startups.mjs
 */

import { runApifyActor } from '../bin/cli.mjs';

const deals = await runApifyActor({
    query: 'software',
    lookbackDays: 30,
    excludePooledFunds: true,
    minAmountSoldUsd: 1_000_000,
    onlyWithPhone: true,
    maxItems: 10,
});

console.log(`Fetched ${deals.length} qualified SEC Form D startup funding leads:\n`);
for (const deal of deals) {
    console.log(deal.dealBriefMarkdown);
    console.log('\n---\n');
}
