import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const CLIENT_DIST_DIR = path.join(ROOT_DIR, 'client/dist');
const VERCEL_OUTPUT_DIR = path.join(ROOT_DIR, '.vercel/output');
const STATIC_OUTPUT_DIR = path.join(VERCEL_OUTPUT_DIR, 'static');
const API_FUNC_DIR = path.join(VERCEL_OUTPUT_DIR, 'functions/api.func');

if (!fs.existsSync(CLIENT_DIST_DIR)) {
  throw new Error('client/dist not found. Run client build before server/build.mjs.');
}

fs.rmSync(VERCEL_OUTPUT_DIR, { recursive: true, force: true });
fs.mkdirSync(STATIC_OUTPUT_DIR, { recursive: true });
fs.mkdirSync(API_FUNC_DIR, { recursive: true });

fs.cpSync(CLIENT_DIST_DIR, STATIC_OUTPUT_DIR, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(__dirname, 'vercel.ts')],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: path.join(API_FUNC_DIR, 'index.cjs'),
  loader: { '.json': 'json' },
  footer: {
    js: 'if (module.exports && typeof module.exports.default === "function") { const fn = module.exports.default; fn.default = fn; module.exports = fn; }',
  },
  logLevel: 'info',
});

fs.writeFileSync(
  path.join(API_FUNC_DIR, '.vc-config.json'),
  JSON.stringify(
    {
      runtime: 'nodejs22.x',
      handler: 'index.cjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: true,
    },
    null,
    2
  )
);

fs.writeFileSync(
  path.join(VERCEL_OUTPUT_DIR, 'config.json'),
  JSON.stringify(
    {
      version: 3,
      routes: [
        { src: '^/api(?:/(.*))?$', dest: '/api' },
        { handle: 'filesystem' },
        { src: '^/(.*)$', dest: '/index.html' },
      ],
    },
    null,
    2
  )
);

console.log('Built Vercel Output API bundle (.vercel/output) cleanly.');
