// Lists every placeholder still open in src/data/*.json.
// A value is open if it is the string "TODO" or contains "TODO".
// Usage: npm run todos
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../src/data/', import.meta.url));
let total = 0;

function walk(node, path, out) {
  if (typeof node === 'string') {
    if (node.includes('TODO')) out.push(path);
  } else if (Array.isArray(node)) {
    node.forEach((v, i) => walk(v, `${path}[${i}]`, out));
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k, out);
  }
}

for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const data = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const open = [];
  if (Array.isArray(data)) {
    data.forEach((item, i) => {
      const label = item.slug ?? item.title ?? `#${i}`;
      walk(item, label, open);
    });
  } else {
    walk(data, '', open);
  }
  total += open.length;
  console.log(`\n${f}: ${open.length} open`);
  for (const p of open) console.log(`  - ${p}`);
}

console.log(`\nTotal open: ${total}`);
