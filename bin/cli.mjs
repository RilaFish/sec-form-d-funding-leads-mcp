#!/usr/bin/env node
/**
 * SEC Form D Startup Funding & VC Deal Leads CLI + Stdio MCP Server.
 *
 * Zero-dependency Node.js ESM wrapper around the hosted Apify Actor:
 * https://apify.com/rilafish/sec-form-d-funding-leads-mcp
 *
 * Usage:
 *   node bin/cli.mjs --help
 *   node bin/cli.mjs --mcp
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node bin/cli.mjs --query "software" --exclude-pooled-funds --max-items 5 --markdown
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node bin/cli.mjs --min-sold 1000000 --only-with-phone --states "CA,NY" --max-items 10
 */

import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

export const SERVER_NAME = 'sec-form-d-funding-leads-mcp';
export const SERVER_VERSION = '1.0.0';
export const DEFAULT_PROTOCOL_VERSION = '2024-11-05';
export const DEFAULT_ACTOR_ID = 'rilafish~sec-form-d-funding-leads-mcp';
export const APIFY_BASE_URL = 'https://api.apify.com/v2';

export const TOOL_DEFINITIONS = [
    {
        name: 'search_sec_form_d_filings',
        description:
            'Search real-time SEC EDGAR Form D private placements, startup funding rounds, and VC deals. Returns capital raised (USD), offering size, Rule 506(b)/506(c) exemptions, executive officers & directors, broker-dealers, direct issuer phone numbers, and AI/RAG Markdown deal briefs.',
        inputSchema: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description:
                        'Optional keywords, sector, or company name (e.g. "artificial intelligence", "software", "biotech"). Leave empty for latest filings nationwide.',
                },
                lookbackDays: {
                    type: 'integer',
                    default: 30,
                    minimum: 1,
                    maximum: 365,
                    description: 'Days back from today to search when dateFrom is not set.',
                },
                dateFrom: {
                    type: 'string',
                    description: 'Optional explicit filing start date (YYYY-MM-DD).',
                },
                dateTo: {
                    type: 'string',
                    description: 'Optional explicit filing end date (YYYY-MM-DD).',
                },
                includeAmendments: {
                    type: 'boolean',
                    default: false,
                    description: 'Include Form D/A amendment filings in addition to initial Form D offerings.',
                },
                excludePooledFunds: {
                    type: 'boolean',
                    default: false,
                    description: 'Exclude hedge/VC/PE pooled investment funds to isolate operating startups.',
                },
                industryGroups: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Optional SEC industry groups filter (e.g. ["Technology", "Biotechnology", "Health Care"]).',
                },
                states: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Optional 2-letter US state/country codes filter (e.g. ["CA", "NY", "TX", "MA"]).',
                },
                minAmountSoldUsd: {
                    type: 'integer',
                    minimum: 0,
                    description: 'Minimum capital already sold/raised in USD (e.g. 1000000 for $1M+ raises).',
                },
                minOfferingAmountUsd: {
                    type: 'integer',
                    minimum: 0,
                    description: 'Minimum total offering size in USD.',
                },
                onlyWithPhone: {
                    type: 'boolean',
                    default: false,
                    description: 'Keep only issuers that disclose a direct phone number.',
                },
                onlyNew: {
                    type: 'boolean',
                    default: false,
                    description: 'Skip filings already seen in previous runs using persistent KV state.',
                },
                stateStoreName: {
                    type: 'string',
                    default: 'seen-form-d-filings',
                    description: 'KV-store deduplication state identifier when onlyNew=true.',
                },
                maxItems: {
                    type: 'integer',
                    default: 10,
                    minimum: 1,
                    maximum: 500,
                    description: 'Maximum number of Form D filings to deliver.',
                },
            },
        },
    },
    {
        name: 'find_funded_startup_leads',
        description:
            'Preset B2B SDR & VC deal-sourcing tool that isolates newly funded operating startups (excludes pooled investment funds by default) with capital raised thresholds, state filters, executive contacts, and direct phone numbers.',
        inputSchema: {
            type: 'object',
            properties: {
                query: {
                    type: 'string',
                    description: 'Optional keyword or sector filter (e.g. "software", "robotics", "therapeutics").',
                },
                lookbackDays: {
                    type: 'integer',
                    default: 14,
                    minimum: 1,
                    maximum: 365,
                    description: 'Recent days back to scan (default: 14).',
                },
                minAmountSoldUsd: {
                    type: 'integer',
                    default: 1000000,
                    minimum: 0,
                    description: 'Minimum USD capital already sold/raised (default: 1000000).',
                },
                states: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Optional US states filter (e.g. ["CA", "NY", "TX", "MA"]).',
                },
                industryGroups: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Optional SEC industry group filter.',
                },
                onlyWithPhone: {
                    type: 'boolean',
                    default: true,
                    description: 'Keep only funded startups with direct phone numbers (default: true).',
                },
                maxItems: {
                    type: 'integer',
                    default: 10,
                    minimum: 1,
                    maximum: 500,
                    description: 'Maximum leads to return.',
                },
            },
        },
    },
];

export function printHelp() {
    console.log(`SEC Form D Startup Funding & VC Deal Leads MCP / CLI (${SERVER_VERSION})
Hosted Apify Actor: https://apify.com/rilafish/sec-form-d-funding-leads-mcp

USAGE:
  sec-form-d-funding-leads-mcp --mcp                    Start stdio MCP server (JSON-RPC 2.0)
  sec-form-d-funding-leads-mcp [options]                Search & extract SEC Form D funding leads via Apify API

OPTIONS:
  --query <text>              Keywords, sector, or company name (leave empty for latest nationwide)
  --lookback-days <n>         Days back to search when --date-from is unset (default: 30)
  --date-from <yyyy-mm-dd>    Explicit filing start date (YYYY-MM-DD)
  --date-to <yyyy-mm-dd>      Explicit filing end date (YYYY-MM-DD)
  --include-amendments        Include Form D/A amendments in addition to Form D
  --exclude-pooled-funds      Exclude hedge/VC/PE pooled funds to isolate operating startups
  --industries <csv>          Comma-separated SEC industry groups (e.g. "Technology,Biotechnology")
  --states <csv>              Comma-separated 2-letter state codes (e.g. "CA,NY,TX,MA")
  --min-sold <usd>            Minimum capital already sold in USD (e.g. 1000000)
  --min-offering <usd>        Minimum total offering size in USD
  --only-with-phone           Keep only issuers disclosing a direct phone number
  --only-new                  Skip filings seen in earlier runs via persistent KV state
  --state-store-name <name>   Deduplication state identifier (default: seen-form-d-filings)
  --max-items <n>             Max filings to deliver (default: 10)
  --markdown                  Print dealBriefMarkdown summaries instead of raw JSON
  --help, -h                  Show this help

ENVIRONMENT:
  APIFY_TOKEN                 Required Apify API token (https://console.apify.com/settings/integrations)
  APIFY_ACTOR_ID              Optional override (default: ${DEFAULT_ACTOR_ID})
`);
}

function splitCsv(val) {
    return String(val || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
}

export function parseCliArgs(argv) {
    const opts = {
        mcp: false,
        help: false,
        markdown: false,
        input: {
            query: '',
            lookbackDays: 30,
            includeAmendments: false,
            excludePooledFunds: false,
            onlyWithPhone: false,
            onlyNew: false,
            maxItems: 10,
        },
    };

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        const next = () => {
            i += 1;
            return argv[i];
        };

        switch (arg) {
            case '--mcp':
                opts.mcp = true;
                break;
            case '--help':
            case '-h':
                opts.help = true;
                break;
            case '--markdown':
                opts.markdown = true;
                break;
            case '--query':
                opts.input.query = String(next() || '').trim();
                break;
            case '--lookback-days':
                opts.input.lookbackDays = Math.min(365, Math.max(1, Number(next()) || 30));
                break;
            case '--date-from':
                opts.input.dateFrom = String(next() || '').trim();
                break;
            case '--date-to':
                opts.input.dateTo = String(next() || '').trim();
                break;
            case '--include-amendments':
                opts.input.includeAmendments = true;
                break;
            case '--exclude-pooled-funds':
                opts.input.excludePooledFunds = true;
                break;
            case '--industries':
                opts.input.industryGroups = splitCsv(next());
                break;
            case '--states':
                opts.input.states = splitCsv(next()).map((s) => s.toUpperCase());
                break;
            case '--min-sold': {
                const n = Number(next());
                if (Number.isFinite(n) && n >= 0) opts.input.minAmountSoldUsd = n;
                break;
            }
            case '--min-offering': {
                const n = Number(next());
                if (Number.isFinite(n) && n >= 0) opts.input.minOfferingAmountUsd = n;
                break;
            }
            case '--only-with-phone':
                opts.input.onlyWithPhone = true;
                break;
            case '--only-new':
                opts.input.onlyNew = true;
                break;
            case '--state-store-name':
            case '--state-key':
                opts.input.stateStoreName = String(next() || '').trim();
                break;
            case '--max-items':
                opts.input.maxItems = Math.min(500, Math.max(1, Number(next()) || 10));
                break;
            default:
                break;
        }
    }

    return opts;
}

export async function runApifyActor(actorInput, options = {}) {
    const token = options.token ?? process.env.APIFY_TOKEN;
    const actorId = options.actorId ?? process.env.APIFY_ACTOR_ID ?? DEFAULT_ACTOR_ID;
    const fetchImpl = options.fetchImpl ?? globalThis.fetch;

    if (!token) {
        throw new Error(
            'Missing APIFY_TOKEN environment variable. Get your token at https://console.apify.com/settings/integrations',
        );
    }

    const endpoint = `${APIFY_BASE_URL}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&format=json&clean=true`;
    const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(actorInput),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`Apify API error (HTTP ${response.status}): ${body.slice(0, 300)}`);
    }

    return await response.json();
}

export async function handleJsonRpcMessage(message, options = {}) {
    const { id, method, params = {} } = message || {};

    if (method === 'initialize') {
        return {
            jsonrpc: '2.0',
            id,
            result: {
                protocolVersion: params.protocolVersion || DEFAULT_PROTOCOL_VERSION,
                capabilities: { tools: {} },
                serverInfo: {
                    name: SERVER_NAME,
                    version: SERVER_VERSION,
                },
            },
        };
    }

    if (method === 'notifications/initialized') {
        return null;
    }

    if (method === 'ping') {
        return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
        return {
            jsonrpc: '2.0',
            id,
            result: { tools: TOOL_DEFINITIONS },
        };
    }

    if (method === 'tools/call') {
        const toolName = params.name;
        const args = params.arguments || {};
        const invokeActor = options.runApifyActorImpl ?? runApifyActor;

        if (toolName !== 'search_sec_form_d_filings' && toolName !== 'find_funded_startup_leads') {
            return {
                jsonrpc: '2.0',
                id,
                error: { code: -32601, message: `Unknown tool: ${toolName}` },
            };
        }

        try {
            const actorInput =
                toolName === 'find_funded_startup_leads'
                    ? {
                          query: args.query || '',
                          lookbackDays: args.lookbackDays ?? 14,
                          excludePooledFunds: true,
                          minAmountSoldUsd: args.minAmountSoldUsd ?? 1_000_000,
                          onlyWithPhone: args.onlyWithPhone !== false,
                          ...(Array.isArray(args.states) ? { states: args.states } : {}),
                          ...(Array.isArray(args.industryGroups)
                              ? { industryGroups: args.industryGroups }
                              : {}),
                          maxItems: args.maxItems ?? 10,
                      }
                    : {
                          ...args,
                      };

            const items = await invokeActor(actorInput, options);
            const list = Array.isArray(items) ? items : [];
            const markdownSummary = list
                .map((item) => item?.dealBriefMarkdown)
                .filter(Boolean)
                .join('\n\n---\n\n');

            return {
                jsonrpc: '2.0',
                id,
                result: {
                    content: [
                        {
                            type: 'text',
                            text: markdownSummary || JSON.stringify(list, null, 2),
                        },
                    ],
                    structuredContent: {
                        count: list.length,
                        filings: list,
                    },
                },
            };
        } catch (err) {
            return {
                jsonrpc: '2.0',
                id,
                result: {
                    isError: true,
                    content: [{ type: 'text', text: `Error: ${err.message}` }],
                },
            };
        }
    }

    return {
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
    };
}

function startStdioMcpServer() {
    const rl = readline.createInterface({
        input: process.stdin,
        terminal: false,
    });

    rl.on('line', async (line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        let msg;
        try {
            msg = JSON.parse(trimmed);
        } catch {
            process.stdout.write(
                `${JSON.stringify({
                    jsonrpc: '2.0',
                    id: null,
                    error: { code: -32700, message: 'Parse error' },
                })}\n`,
            );
            return;
        }

        const response = await handleJsonRpcMessage(msg);
        if (response) {
            process.stdout.write(`${JSON.stringify(response)}\n`);
        }
    });
}

async function main() {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.help) {
        printHelp();
        return;
    }
    if (opts.mcp) {
        startStdioMcpServer();
        return;
    }

    const items = await runApifyActor(opts.input);
    if (opts.markdown && Array.isArray(items)) {
        for (const item of items) {
            if (item?.dealBriefMarkdown) {
                console.log(item.dealBriefMarkdown);
                console.log('\n---\n');
            }
        }
    } else {
        console.log(JSON.stringify(items, null, 2));
    }
}

const isDirectRun =
    Boolean(process.argv[1]) &&
    import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
    main().catch((err) => {
        console.error(err.message);
        process.exit(1);
    });
}
