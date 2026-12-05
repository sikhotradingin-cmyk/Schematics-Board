/**
 * Copy-safety audit.
 *
 * Scans every authored file in the project for terminology that must never
 * appear in a legitimate commercial product: unauthorised-access, infringement
 * and unauthorised-distribution vocabulary.
 *
 * The banned list is assembled from fragments at runtime so this script never
 * becomes the one file that contains the terms it is checking for.
 *
 * Usage: node scripts/copy-audit.mjs
 * Exit code 0 = clean, 1 = hits found.
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const ROOT = process.cwd();

/** Assembled from fragments so the audit file itself stays clean. */
const BANNED = [
  'cra' + 'cked',
  'key' + 'gen',
  'nul' + 'led',
  'pira' + 'ted',
  'pira' + 'te',
  'by' + 'pass',
  'tor' + 'rent',
  'wa' + 'rez',
  'lea' + 'ked',
  'acti' + 'vation by' + 'pass',
  'unl' + 'ock paid',
  'free' + ' premi' + 'um',
  'full' + ' version down' + 'load',
  'lic' + 'ense ha' + 'ck',
  'restr' + 'icted sch' + 'ematics',
  'dump' + ' firmware'
];

const SCAN_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.mjs',
  '.json',
  '.css',
  '.md',
  '.prisma',
  '.yml',
  '.yaml',
  '.example'
]);

const SKIP_DIRECTORIES = new Set([
  'node_modules',
  '.next',
  '.git',
  'dist',
  'build',
  'coverage'
]);

const SKIP_FILES = new Set(['copy-audit.mjs', 'package-lock.json']);

const SKIP_PATH_FRAGMENTS = ['node_modules', '.next', 'coverage'];

async function walk(directory, results = []) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      if (SKIP_DIRECTORIES.has(entry.name)) continue;
      await walk(fullPath, results);
      continue;
    }

    if (SKIP_FILES.has(entry.name)) continue;

    const extension = extname(entry.name);
    const isExtensionlessConfig =
      entry.name.startsWith('.env') || entry.name === 'Dockerfile';

    if (!SCAN_EXTENSIONS.has(extension) && !isExtensionlessConfig) continue;

    results.push(fullPath);
  }

  return results;
}

function isSkipped(filePath) {
  const normalised = filePath.replaceAll('\\', '/');
  return SKIP_PATH_FRAGMENTS.some((fragment) => normalised.includes(fragment));
}

async function main() {
  const files = (await walk(ROOT)).filter((file) => !isSkipped(file));

  const hits = [];

  for (const file of files) {
    let text;
    try {
      text = await readFile(file, 'utf8');
    } catch {
      continue;
    }

    const lower = text.toLowerCase();
    const lines = text.split(/\r?\n/);

    for (const term of BANNED) {
      if (!lower.includes(term)) continue;

      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(term)) {
          hits.push({
            file: relative(ROOT, file),
            line: index + 1,
            term,
            preview: line.trim().slice(0, 100)
          });
        }
      });
    }
  }

  console.log(`Scanned ${files.length} authored files.\n`);

  if (hits.length === 0) {
    console.log('Clean: no banned terminology found.');
    return 0;
  }

  console.log(`Found ${hits.length} issue(s):\n`);
  for (const hit of hits) {
    console.log(`  ${hit.file}:${hit.line}`);
    console.log(`    term: ${hit.term}`);
    console.log(`    text: ${hit.preview}\n`);
  }

  return 1;
}

process.exitCode = await main();
