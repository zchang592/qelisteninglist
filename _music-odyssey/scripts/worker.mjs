import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const template = readFileSync('scripts/sw.js', 'utf8');
const dest = process.argv[2] + '/';
const files = readdirSync(dest, { recursive: true })
  .filter((name) =>
    /^(index\.html|mark\.svg|manifest\.webmanifest|icon-\d+\.png|art\/.+\.webp|assets\/.+\.(m?js|css|woff2))$/.test(
      name,
    ),
  )
  .sort();
const hash = createHash('sha256').update(template);
let total = 0;
for (const name of files) {
  const bytes = readFileSync(dest + name);
  total += bytes.length;
  hash.update(name).update(bytes);
}
if (total > 8 * 1024 * 1024) throw Error('Offline shell exceeds 8 MiB');
writeFileSync(
  dest + 'sw.js',
  template
    .replace('VERSION', JSON.stringify(hash.digest('hex').slice(0, 16)))
    .replace('FILES', JSON.stringify(files)),
);
console.log('Offline shell', files.length, 'files', total, 'bytes');
