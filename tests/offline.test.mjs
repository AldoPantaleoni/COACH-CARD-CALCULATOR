import {readFile} from 'node:fs/promises';
import {createContext,runInContext,Script} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';

const template = await readFile(new URL('../sw.js',import.meta.url),'utf8');
function worker(scope='https://example.github.io/coach-card-beta/') {
  const handlers = {},cache = new Map(),deleted=[],fetched=[];
  const self = {registration:{scope},clients:{claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(event,handler)=>{handlers[event]=handler;}};
  const assets=['./','./index.html','./pwa.js','./manifest.webmanifest','./icons/icon-192.png'];
  const context=createContext({self,URL,caches:{open:async()=>({addAll:async urls=>{for(const url of urls)cache.set(url,{body:'cached-app'});},match:async url=>cache.get(url),put:async(url,response)=>cache.set(url,response)}),keys:async()=>['coach-card-beta:/coach-card-beta/:old','coach-card-beta:/another-app/:old'],delete:async key=>deleted.push(key)},fetch:async request=>{fetched.push(request);throw Error('Offline');}});
  const source=template.replace('__BUILD_HASH__','new').replace('__APP_ASSETS__',JSON.stringify(assets));
  new Script(source);runInContext(source,context);
  return {handlers,cache,deleted,fetched,scope};
}
async function lifecycle(handler) {let pending;handler({waitUntil:value=>{pending=value;}});await pending;}
function request(app,url,method='GET',mode='navigate') {
  let result;
  app.handlers.fetch({request:{url,method,mode},respondWith:promise=>{result=promise;}});
  return result;
}
test('offline navigation under a GitHub Pages subpath uses the cached app',async()=>{
  const app=worker();await lifecycle(app.handlers.install);
  assert.equal((await request(app,app.scope)).body,'cached-app');
  assert.equal((await request(app,app.scope+'index.html?from=home')).body,'cached-app');
  assert.ok([...app.cache.keys()].every(url=>url.startsWith(app.scope)));
});
test('project data, POSTs, outside scopes and external requests are never cached',async()=>{
  const app=worker();await lifecycle(app.handlers.install);const initial=app.cache.size;
  assert.equal(request(app,app.scope+'backup.json'),undefined);
  assert.equal(request(app,app.scope,'POST'),undefined);
  assert.equal(request(app,'https://external.example/'),undefined);
  assert.equal(request(app,'https://example.github.io/other-app/'),undefined);
  assert.equal(app.cache.size,initial);
  assert.equal(app.fetched.length,0);
});
test('updating this app removes only its own old app-file caches',async()=>{
  const app=worker();await lifecycle(app.handlers.activate);
  assert.deepEqual(app.deleted,['coach-card-beta:/coach-card-beta/:old']);
});
test('manifest URLs remain relative for root and project sites',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../manifest.webmanifest',import.meta.url),'utf8'));
  for(const scope of ['https://example.github.io/','https://example.github.io/my-beta/']) {
    assert.equal(new URL(manifest.start_url,scope).href,scope);
    assert.equal(new URL(manifest.scope,scope).href,scope);
    for(const icon of manifest.icons)assert.ok(new URL(icon.src,scope).href.startsWith(scope));
  }
});
