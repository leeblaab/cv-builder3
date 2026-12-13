// Vercel serverless entry: boots the bundled Express app (server.ts -> dist/server.cjs)
// once per cold start, then delegates all /api/* requests to it.
import type { VercelRequest, VercelResponse } from '@vercel/node';

let handler: ((req: any, res: any) => void) | null = null;
let ready: Promise<void> | null = null;

async function boot() {
  if (ready) return ready;
  ready = (async () => {
    process.env.NODE_ENV = 'production';
    // Shim listen() so the bundle boots without binding a port; capture its request handler.
    const http = await import('node:http');
    const orig = http.createServer as any;
    let captured: any = null;
    http.createServer = ((...args: any[]) => {
      const srv = orig(...args);
      captured = srv;
      srv.listen = () => srv;
      return srv;
    }) as any;
    // Relative from repo root; esbuild/ncc-style bundling resolves it at first call.
    await import('../dist/server.cjs');
    http.createServer = orig as any;
    if (!captured) throw new Error('express handler not captured');
    handler = captured.listeners('request')[0];
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

export default async function server(req: VercelRequest, res: VercelResponse) {
  try {
    await boot();
  } catch (e: any) {
    res.status(500).json({ error: 'server boot failed: ' + e.message });
    return;
  }
  return new Promise<void>((resolve) => {
    res.on('finish', resolve);
    handler!(req, res);
  });
}
