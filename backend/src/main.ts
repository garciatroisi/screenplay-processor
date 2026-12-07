import { createServer } from 'node:http';

import { handleParse } from './modules/screenplay-api/screenplay-api.handler.ts';

const PORT = Number(process.env.PORT ?? 3001);

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (req.method !== 'POST' || url.pathname !== '/api/parse') {
    res.statusCode = 404;
    res.end();
    return;
  }
  handleParse(req, res, url).catch((error: unknown) => {
    res.statusCode = 500;
    res.end(String(error));
  });
}).listen(PORT, 'localhost', () => console.log(`backend on http://localhost:${PORT}`));
