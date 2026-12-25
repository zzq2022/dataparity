import { afterEach, describe, expect, it } from 'vitest';
import { type McpHttpHandle, startMcpHttpServer } from '../../src/interfaces/mcp/server.js';
import { VERSION } from '../../src/version.js';

const MCP_HEADERS = {
  'content-type': 'application/json',
  accept: 'application/json, text/event-stream',
};

function parseMcpBody(text: string): unknown {
  const trimmed = text.trim();
  if (trimmed.startsWith('event:') || trimmed.startsWith('data:')) {
    const dataLine = trimmed
      .split(/\r?\n/)
      .find((line) => line.startsWith('data:'))
      ?.slice(5)
      .trim();
    if (!dataLine) throw new Error(`Unexpected SSE response: ${text}`);
    return JSON.parse(dataLine);
  }
  return JSON.parse(trimmed);
}

describe('MCP Streamable HTTP server', () => {
  let handle: McpHttpHandle | undefined;

  afterEach(async () => {
    if (handle) {
      await handle.close();
      handle = undefined;
    }
  });

  it('handles stateless initialize and tools/list over POST', async () => {
    handle = await startMcpHttpServer({ host: '127.0.0.1', port: 0, path: '/mcp' });

    const initRes = await fetch(handle.url, {
      method: 'POST',
      headers: MCP_HEADERS,
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-03-26',
          capabilities: {},
          clientInfo: { name: 'test-client', version: '1.0.0' },
        },
      }),
    });
    expect(initRes.status).toBe(200);
    const initBody = parseMcpBody(await initRes.text()) as {
      result?: { serverInfo?: { name?: string; version?: string } };
    };
    expect(initBody.result?.serverInfo).toEqual({ name: 'dataparity', version: VERSION });

    const listRes = await fetch(handle.url, {
      method: 'POST',
      headers: MCP_HEADERS,
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
    });
    expect(listRes.status).toBe(200);
    const listBody = parseMcpBody(await listRes.text()) as {
      result?: { tools?: Array<{ name: string }> };
    };
    const toolNames = listBody.result?.tools?.map((t) => t.name) ?? [];
    expect(toolNames).toContain('dataparity_list_sources');
    expect(toolNames).toContain('dataparity_diff_tables');
  });

  it('returns 405 for non-POST and 404 for unknown paths', async () => {
    handle = await startMcpHttpServer({ host: '127.0.0.1', port: 0, path: '/mcp' });

    const getRes = await fetch(handle.url, { method: 'GET' });
    expect(getRes.status).toBe(405);
    expect(getRes.headers.get('allow')).toBe('POST');

    const missRes = await fetch(`http://127.0.0.1:${handle.port}/other`, { method: 'POST' });
    expect(missRes.status).toBe(404);
  });

  it('enforces Bearer token auth when configured', async () => {
    handle = await startMcpHttpServer({
      host: '127.0.0.1',
      port: 0,
      path: '/mcp',
      token: 'secret-token',
    });

    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} });

    const missing = await fetch(handle.url, { method: 'POST', headers: MCP_HEADERS, body });
    expect(missing.status).toBe(401);

    const wrong = await fetch(handle.url, {
      method: 'POST',
      headers: { ...MCP_HEADERS, authorization: 'Bearer wrong' },
      body,
    });
    expect(wrong.status).toBe(401);

    const valid = await fetch(handle.url, {
      method: 'POST',
      headers: { ...MCP_HEADERS, authorization: 'Bearer secret-token' },
      body,
    });
    expect(valid.status).toBe(200);
  });
});
