import express from 'express';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { apiRouter } from './routes/api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIR = path.resolve(__dirname, '../client');
const CLIENT_DIST = path.resolve(CLIENT_DIR, 'dist');
const ROOT_PUBLIC_ASSETS = path.resolve(__dirname, '../public/assets');
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use('/api', apiRouter);
  app.use('/assets', express.static(ROOT_PUBLIC_ASSETS));

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(CLIENT_DIST));
    app.use((_req, res) => {
      res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  } else {
    const viteModuleUrl = pathToFileURL(
      path.join(CLIENT_DIR, 'node_modules/vite/dist/node/index.js')
    ).href;
    const { createServer: createViteServer } = await import(viteModuleUrl);
    const vite = await createViteServer({
      root: CLIENT_DIR,
      configFile: path.join(CLIENT_DIR, 'vite.config.ts'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, () => {
    console.log(`Kostelle server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Kostelle server:', err);
  process.exit(1);
});
