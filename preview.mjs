import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const args = new Map(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split('=')));
const base = args.get('base') || '/';
const port = Number(args.get('port') || 4173);
if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw new Error('Use a base path such as / or /coach-card-beta/.');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port.');
const root = join(dirname(fileURLToPath(import.meta.url)),'dist');
const files = new Map([
  ['',['index.html','text/html; charset=utf-8']],
  ['index.html',['index.html','text/html; charset=utf-8']],
  ['pwa.js',['pwa.js','text/javascript; charset=utf-8']],
  ['sw.js',['sw.js','text/javascript; charset=utf-8']],
  ['manifest.webmanifest',['manifest.webmanifest','application/manifest+json']],
  ...[180,192,512].map(size=>[`icons/icon-${size}.png`,[`icons/icon-${size}.png`,'image/png']])
]);
const server = createServer(async (request,response)=>{
  if (!['GET','HEAD'].includes(request.method)) {response.writeHead(405);response.end();return;}
  const path = new URL(request.url,'http://localhost').pathname;
  if (base !== '/' && path === base.slice(0,-1)) {response.writeHead(302,{Location:base});response.end();return;}
  const asset = path.startsWith(base) ? files.get(path.slice(base.length)) : undefined;
  if (!asset) {response.writeHead(404);response.end('Not found');return;}
  try {
    const body = await readFile(join(root,asset[0]));
    response.writeHead(200,{'Content-Type':asset[1],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(500);response.end('Run npm run build first.');
  }
});
server.on('error',error=>{console.error(error.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log(`Open http://localhost:${port}${base}`));
