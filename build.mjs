import {createHash} from 'node:crypto';
import {copyFile, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';

const root = dirname(fileURLToPath(import.meta.url));
const output = join(root, 'dist');
const assets = ['index.html','pwa.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
const html = await readFile(join(root,'index.html'),'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if (scripts.length !== 2) throw new Error('Expected the application and backup scripts.');
for (const [,script] of scripts) new Script(script);
new Script(await readFile(join(root,'pwa.js'),'utf8'));
if (/<(?:script|link|img)[^>]+(?:src|href)=["'](?:https?:)?\/\//i.test(html) || /(?:fetch\s*\(|sendBeacon|XMLHttpRequest|new WebSocket)/.test(scripts.map(match=>match[1]).join('\n'))) {
  throw new Error('Unexpected external resource or application network request.');
}
if (/let firstPreview|name:'Preview team'|routine.theme = 'Oblivion'/.test(html)) throw new Error('Demo initialization is not allowed in the public build.');
if (!html.includes("STORE='coach-card-ceramic-trial-v1'")) throw new Error('The existing local data key must be preserved.');
const manifest = JSON.parse(await readFile(join(root,'manifest.webmanifest'),'utf8'));
if (manifest.start_url !== './' || manifest.scope !== './' || manifest.id !== './') throw new Error('PWA paths must be relative to the repository.');
for (const icon of manifest.icons) {
  const png = await readFile(join(root, icon.src));
  const dimensions = `${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`;
  if (dimensions !== icon.sizes) throw new Error('Incorrect icon dimensions: ' + icon.src);
}
const worker = await readFile(join(root,'sw.js'),'utf8');
const digest = createHash('sha256').update(worker);
for (const asset of assets) digest.update(await readFile(join(root,asset)));
const hash = digest.digest('hex').slice(0,12);
const appAssets = ['./',...assets.map(asset=>'./'+asset)];
const compiledWorker = worker.replaceAll('__BUILD_HASH__',hash).replace('__APP_ASSETS__',JSON.stringify(appAssets));
new Script(compiledWorker);
await rm(output,{recursive:true,force:true});
for (const asset of assets) {
  await mkdir(dirname(join(output,asset)),{recursive:true});
  await copyFile(join(root,asset),join(output,asset));
}
await writeFile(join(output,'sw.js'),compiledWorker);
await writeFile(join(output,'.nojekyll'),'');
console.log(`Built dist/ with ${assets.length + 2} static files. Offline cache ${hash}.`);
