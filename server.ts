import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distDir = path.join(__dirname, 'dist');
const useDist = fs.existsSync(path.join(distDir, 'index.html'));

const pagesDir = useDist ? distDir : path.join(__dirname, 'src', 'pages');
const stylesDir = useDist ? path.join(distDir, 'css') : path.join(__dirname, 'src', 'styles');
const compiledScriptsDir = path.join(distDir, 'js');

const allowedHtmlFiles = new Set<string>(
  fs.readdirSync(pagesDir).filter((file) => file.endsWith('.html'))
);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use('/css', express.static(stylesDir));
app.use('/js', express.static(compiledScriptsDir));

app.get('/', (_req: Request, res: Response) => {
  res.sendFile(path.join(pagesDir, 'index.html'));
});

app.get('/:page', (req: Request, res: Response, next: NextFunction) => {
  const rawParam = req.params.page;
  const pageName = Array.isArray(rawParam) ? rawParam[0] : rawParam;
  const candidate = pageName.endsWith('.html') ? pageName : `${pageName}.html`;

  if (allowedHtmlFiles.has(candidate)) {
    res.sendFile(path.join(pagesDir, candidate));
    return;
  }

  next();
});

app.use((_req: Request, res: Response) => {
  res.sendFile(path.join(pagesDir, 'index.html'));
});

app.listen(PORT, HOST, () => {
  process.stdout.write(`Smart Social Wallet listening on http://${HOST}:${PORT}\n`);
});
