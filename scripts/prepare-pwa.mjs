import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const output = process.argv[2] || 'dist';
const workerPath = join(output, 'sw.js');
const worker = await readFile(workerPath, 'utf8');
const files = (await readdir(output, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).replaceAll('\\', '/').slice(output.length + 1))
  .filter(file => file !== 'sw.js')
  .sort();

const hash = createHash('sha256').update(worker);
let bytes = 0;
for (const file of files) {
  const content = await readFile(join(output, file));
  hash.update(file).update(content);
  bytes += content.length;
}

const version = hash.digest('hex').slice(0, 16);
const urls = files.map(file => '/' + file);
await writeFile(workerPath, worker
  .replace('__FILELAB_BUILD_VERSION__', version)
  .replace('/* __FILELAB_ASSETS__ */ []', JSON.stringify(urls)));
console.log(`Offline build ${version}: ${files.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MiB`);
