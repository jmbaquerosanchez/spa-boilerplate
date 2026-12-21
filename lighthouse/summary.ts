import { readFileSync } from 'node:fs';
import { paths } from './config.js';

// Prints the scores as a Markdown table, for the summary of the CI job.

interface Run {
  url: string;
  summary: Record<string, number>;
}

const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

function median(scores: number[]) {
  const sorted = scores.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function printRow(cells: (string | number)[]) {
  console.log(`| ${cells.join(' | ')} |`);
}

printRow(['profile', 'view', ...categories]);
printRow(['---', '---', ...categories.map(() => '---')]);

for (const profile of ['desktop', 'mobile']) {
  const manifest = `lighthouse-report/${profile}/manifest.json`;
  const runs = JSON.parse(readFileSync(manifest, 'utf8')) as Run[];

  for (const path of paths) {
    const runsOfView = runs.filter(({ url }) => new URL(url).pathname === path);
    const scores = categories.map((category) =>
      median(runsOfView.map(({ summary }) => summary[category] ?? 0)),
    );
    printRow([
      profile,
      path,
      ...scores.map((score) => Math.round(score * 100)),
    ]);
  }
}
