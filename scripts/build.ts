import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const pagesDir = path.join(rootDir, 'src', 'pages');
const stylesDir = path.join(rootDir, 'src', 'styles');
const scriptsDir = path.join(rootDir, 'src', 'scripts');

const distDir = path.join(rootDir, 'dist');
const distCssDir = path.join(distDir, 'css');
const distJsDir = path.join(distDir, 'js');

async function runBuild(): Promise<void> {
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.mkdirSync(distCssDir, { recursive: true });
  fs.mkdirSync(distJsDir, { recursive: true });

  // Copy HTML pages into dist/ so static hosts (e.g., Vercel) serve index.html and subpages directly
  const htmlFiles = fs.readdirSync(pagesDir).filter((file) => file.endsWith('.html'));
  for (const file of htmlFiles) {
    fs.copyFileSync(path.join(pagesDir, file), path.join(distDir, file));
  }

  // Copy stylesheets into dist/css/
  const cssFiles = fs.readdirSync(stylesDir).filter((file) => file.endsWith('.css'));
  for (const file of cssFiles) {
    fs.copyFileSync(path.join(stylesDir, file), path.join(distCssDir, file));
  }

  // Bundle each client TypeScript entry point into dist/js/
  const entryPoints = fs
    .readdirSync(scriptsDir)
    .filter((file) => file.endsWith('.ts') && file !== 'utils.ts')
    .map((file) => path.join(scriptsDir, file));

  await build({
    entryPoints,
    bundle: true,
    format: 'iife',
    target: 'es2022',
    outdir: distJsDir,
    minify: true,
  });
}

runBuild().catch((error: unknown) => {
  process.stderr.write(`Build failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
