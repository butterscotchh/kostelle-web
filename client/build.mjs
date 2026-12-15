import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

await build();

const srcLogoDir = path.resolve(__dirname, '../public/assets/aistudio');
const destLogoDir = path.resolve(__dirname, 'dist/assets/aistudio');
if (fs.existsSync(srcLogoDir)) {
  fs.mkdirSync(destLogoDir, { recursive: true });
  fs.cpSync(srcLogoDir, destLogoDir, { recursive: true });
}
