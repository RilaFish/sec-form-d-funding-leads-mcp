import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
    handleJsonRpcMessage,
    parseCliArgs,
    runApifyActor,
    SERVER_NAME,
    TOOL_DEFINITIONS,
} from '../bin/cli.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('parseCliArgs parses all SEC Form D CLI flags accurately', () => {
    const opts = parseCliArgs([
        '--query',
        'artificial intelligence',
        '--lookback-days',
        '14',
        '--date-from',
        '2026-11-01',
        '--date-to',
        '2026-12-01',
        '--include-amendments',
        '--exclude-pooled-funds',
        '--industries',
        'Technology, Biotechnology',
        '--states',
        'ca, ny, tx',
        '--min-sold',
        '1000000',
        '--min-offering',
        '5000000',
        '--only-with-phone',
        '--only-new',
        '--state-store-name',
        'daily-ai-leads',
        '--max-items',
        '15',
        '--markdown',
    ]);

    assert.equal(opts.markdown, true);
    assert.equal(opts.mcp, false);
    assert.equal(opts.input.query, 'artificial intelligence');
    assert.equal(opts.input.lookbackDays, 14);
    assert.equal(opts.input.dateFrom, '2026-11-01');
    assert.equal(opts.input.dateTo, '2026-12-01');
    assert.equal(opts.input.includeAmendments, true);
    assert.equal(opts.input.excludePooledFunds, true);
    assert.deepEqual(opts.input.industryGroups, ['Technology', 'Biotechnology']);
    assert.deepEqual(opts.input.states, ['CA', 'NY', 'TX']);
    assert.equal(opts.input.minAmountSoldUsd, 1_000_000);
    assert.equal(opts.input.minOfferingAmountUsd, 5_000_000);
    assert.equal(opts.input.onlyWithPhone, true);
    assert.equal(opts.input.onlyNew, true);
    assert.equal(opts.input.stateStoreName, 'daily-ai-leads');
    assert.equal(opts.input.maxItems, 15);

    const legacyOpts = parseCliArgs(['--state-key', 'legacy-ai-leads']);
    assert.equal(legacyOpts.input.stateStoreName, 'legacy-ai-leads');
});

test('handleJsonRpcMessage supports initialize, ping, tools/list, and tools/call', async () => {
    const init = await handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2024-11-05' },
    });
    assert.equal(init.result.serverInfo.name, SERVER_NAME);

    const ping = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 2, method: 'ping' });
    assert.deepEqual(ping.result, {});

    const list = await handleJsonRpcMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
    assert.equal(list.result.tools.length, TOOL_DEFINITIONS.length);

    let capturedInput = null;
    const callRes = await handleJsonRpcMessage(
        {
            jsonrpc: '2.0',
            id: 4,
            method: 'tools/call',
            params: {
                name: 'find_funded_startup_leads',
                arguments: { query: 'biotech', states: ['MA'], maxItems: 3 },
            },
        },
        {
            runApifyActorImpl: async (actorInput) => {
                capturedInput = actorInput;
                return [
                    {
                        companyName: 'Helix Bio Inc.',
                        totalAmountSoldUsd: 12_500_000,
                        dealBriefMarkdown: '### Helix Bio Inc. — SEC Form D',
                    },
                ];
            },
        },
    );

    assert.equal(capturedInput.excludePooledFunds, true);
    assert.equal(capturedInput.minAmountSoldUsd, 1_000_000);
    assert.equal(capturedInput.onlyWithPhone, true);
    assert.deepEqual(capturedInput.states, ['MA']);
    assert.equal(callRes.result.structuredContent.count, 1);
    assert.match(callRes.result.content[0].text, /Helix Bio Inc\./);
});

test('handleJsonRpcMessage returns error for unknown tool or failed invocation', async () => {
    const unknown = await handleJsonRpcMessage({
        jsonrpc: '2.0',
        id: 5,
        method: 'tools/call',
        params: { name: 'nonexistent_tool' },
    });
    assert.equal(unknown.error.code, -32601);

    const failed = await handleJsonRpcMessage(
        {
            jsonrpc: '2.0',
            id: 6,
            method: 'tools/call',
            params: { name: 'search_sec_form_d_filings', arguments: {} },
        },
        {
            runApifyActorImpl: async () => {
                throw new Error('Missing APIFY_TOKEN');
            },
        },
    );
    assert.equal(failed.result.isError, true);
    assert.match(failed.result.content[0].text, /Missing APIFY_TOKEN/);
});

test('runApifyActor validates token and sends POST to run-sync-get-dataset-items', async () => {
    await assert.rejects(() => runApifyActor({}, { token: '' }), /Missing APIFY_TOKEN/);

    let calledUrl = '';
    const data = await runApifyActor(
        { query: 'software', maxItems: 2 },
        {
            token: 'test-token-123',
            fetchImpl: async (url, init) => {
                calledUrl = url;
                assert.equal(init.method, 'POST');
                return {
                    ok: true,
                    json: async () => [{ companyName: 'Test Soft Inc.' }],
                };
            },
        },
    );

    assert.match(calledUrl, /rilafish~sec-form-d-funding-leads-mcp\/run-sync-get-dataset-items/);
    assert.equal(data.length, 1);
});

test('server.json conforms to Official MCP Registry remotes-only spec and <=100 char description', () => {
    const serverJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'server.json'), 'utf8'));
    assert.equal(serverJson.name, 'io.github.RilaFish/sec-form-d-funding-leads-mcp');
    assert.ok(serverJson.description.length <= 100, `Description length ${serverJson.description.length} > 100`);
    assert.equal(serverJson.packages, undefined);
    assert.equal(serverJson.remotes.length, 1);
    assert.equal(
        serverJson.remotes[0].url,
        'https://mcp.apify.com/?tools=rilafish/sec-form-d-funding-leads-mcp',
    );
});
