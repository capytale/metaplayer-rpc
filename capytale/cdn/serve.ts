// Faux CDN local : sert lib/ à la place des agents publiés sur cdn.ac-paris.fr
// et proxifie tout le reste vers le vrai CDN (via CAPDEV_CDN_IP).
// Lancement : npm run serve (Node ≥ 23.6, TypeScript exécuté nativement).
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';

const CDN_HOST = 'cdn.ac-paris.fr';
const here = path.dirname(fileURLToPath(import.meta.url));
const libDir = path.join(here, 'lib');

function fail(msg: string): never {
  console.error(`[cdn-serve] ${msg}`);
  process.exit(1);
}

function readPem(name: string): string {
  const v = process.env[name];
  if (!v) fail(`variable ${name} manquante`);
  return v.startsWith('-----BEGIN') ? v : fs.readFileSync(v, 'utf8');
}

function isLoopback(host: string): boolean {
  if (host === 'localhost') return true;
  if (net.isIPv4(host)) return host.startsWith('127.');
  if (net.isIPv6(host)) {
    const h = host.toLowerCase();
    return h === '::1' || h.startsWith('::ffff:127.');
  }
  return false;
}

const cdnIp = process.env.CAPDEV_CDN_IP;
if (!cdnIp) fail('variable CAPDEV_CDN_IP manquante');
if (isLoopback(cdnIp)) fail(`CAPDEV_CDN_IP=${cdnIp} est une adresse locale : le serveur se proxifierait lui-même`);

function agentVersion(): string {
  const forced = process.env.CDN_AGENT_VERSION;
  if (forced) return forced;
  const require = createRequire(import.meta.url);
  const { version } = require('@capytale/app-agent/package.json') as { version: string };
  const [major, minor] = version.split('.');
  return `${major}.${minor}`;
}

const prefix = `/capytale/contracts/${agentVersion()}/`;
const port = Number(process.env.PORT ?? 3000);

const contentTypes: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function log(kind: 'LOCAL' | 'PROXY', status: number | string, req: IncomingMessage) {
  console.log(`${kind} ${status} ${req.method} ${req.url}`);
}

function serveLocal(req: IncomingMessage, res: ServerResponse, pathname: string) {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  };
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { ...headers, 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS' });
    res.end();
    return log('LOCAL', 204, req);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, headers).end();
    return log('LOCAL', 405, req);
  }
  const rel = decodeURIComponent(pathname.slice(prefix.length));
  const file = path.resolve(libDir, rel);
  let stat: fs.Stats | undefined;
  if (file.startsWith(libDir + path.sep)) {
    try { stat = fs.statSync(file); } catch { /* absent */ }
  }
  if (!stat?.isFile()) {
    res.writeHead(404, { ...headers, 'Content-Type': 'text/plain' }).end('Not found (local lib/)\n');
    return log('LOCAL', 404, req);
  }
  res.writeHead(200, {
    ...headers,
    'Content-Type': contentTypes[path.extname(file)] ?? 'application/octet-stream',
    'Content-Length': String(stat.size),
  });
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(file).pipe(res);
  log('LOCAL', 200, req);
}

function proxy(req: IncomingMessage, res: ServerResponse) {
  const upstream = https.request(
    {
      host: cdnIp,
      port: 443,
      servername: CDN_HOST, // SNI + vérification du certificat du vrai CDN
      method: req.method,
      path: req.url,
      headers: { ...req.headers, host: CDN_HOST },
    },
    (up) => {
      res.writeHead(up.statusCode ?? 502, up.headers);
      up.pipe(res);
      log('PROXY', up.statusCode ?? '?', req);
    },
  );
  upstream.on('error', (err) => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end(`Bad gateway: ${err.message}\n`);
    log('PROXY', `502 (${err.message})`, req);
  });
  req.pipe(upstream);
}

const server = https.createServer(
  { cert: readPem('CAPDEV_SSL_CERT'), key: readPem('CAPDEV_SSL_KEY') },
  (req, res) => {
    const pathname = new URL(req.url ?? '/', `https://${CDN_HOST}`).pathname;
    if (pathname.startsWith(prefix)) serveLocal(req, res, pathname);
    else proxy(req, res);
  },
);

server.listen(port, '::', () => {
  console.log(`[cdn-serve] https://[::]:${port}`);
  console.log(`[cdn-serve] ${prefix}* -> ${libDir}`);
  console.log(`[cdn-serve] le reste -> ${CDN_HOST} via ${cdnIp}`);
});
