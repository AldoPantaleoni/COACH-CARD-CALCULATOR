import {readFile} from 'node:fs/promises';
import {Script,createContext,runInContext} from 'node:vm';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';

const html = await readFile(new URL('../index.html',import.meta.url),'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match=>match[1]);
const store = 'coach-card-ceramic-trial-v1';
const noop = () => {};
function runtime(initial) {
  const nodes = new Map();
  const storage = new Map(initial ? [[store,JSON.stringify(initial)]] : []);
  let rejectWrites = false;
  let downloaded;
  const makeNode = () => ({style:{},dataset:{},classList:{toggle:noop,contains:()=>false},addEventListener:noop,
    querySelector:()=>null,querySelectorAll:()=>[],contains:()=>false,focus:noop,setAttribute:noop,removeAttribute:noop,
    append:noop,remove:noop,click:noop,showModal(){this.open=true;},close(){this.open=false;}});
  const document = {documentElement:makeNode(),body:makeNode(),activeElement:null,addEventListener:noop,
    querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>makeNode(),getElementById:id=>{
      if(!nodes.has(id)) nodes.set(id,makeNode());return nodes.get(id);
    }};
  const context = createContext({document,window:{addEventListener:noop},console,crypto:webcrypto,CSS:{escape:String},
    Blob,URL:{createObjectURL:blob=>{downloaded=blob;return 'blob:backup-test';},revokeObjectURL:noop},
    localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>{if(rejectWrites)throw Error('Storage quota reached');storage.set(key,value);},removeItem:key=>storage.delete(key)},
    setTimeout:noop,clearTimeout:noop,confirm:()=>true,requestAnimationFrame:noop,alert:noop});
  for(const script of scripts) {new Script(script);runInContext(script,context);}
  return {context,nodes,storage,run:code=>runInContext(code,context),rejectWrites:value=>{rejectWrites=value;},downloaded:()=>downloaded};
}
function project() {
  const app = runtime();
  app.run(`teamPages=[{id:'test-team',name:'Test',categories:{Senior:{competitions:[]},Youth:{competitions:[]}}}];selectedTeamId='test-team';
    const testTeam=teamPages[0];
    const card=makeRoutineFromType(testTeam,'Senior','Open Team Free');
    getCoachCardArchive(testTeam,'Senior').routines.push(card);
    const entry=makeRoutineFromType(testTeam,'Youth','Solo Free');
    testTeam.categories.Youth.competitions.push({id:'test-event',name:'Test event',routines:[entry]});
    syncCoachCardsToArchive();save();`);
  return JSON.parse(app.run('JSON.stringify(projectPayload())'));
}
const wrap = data => ({format:'artistic-swimming-coach-card-backup',version:1,data});

test('new public visits start empty, and existing browser data uses the same key',()=>{
  assert.equal(runtime().run('teamPages.length'),0);
  const data=project(),app=runtime(data);
  assert.equal(app.run('teamPages[0].name'),'Test');
  assert.equal(app.run('getCoachCardArchive(teamPages[0],"Senior").routines.length'),1);
  assert.deepEqual(JSON.parse(app.storage.get(store)),data);
});
test('export roundtrip retains drafts, archive links, order and undo history',async()=>{
  const original=project(),app=runtime(original);
  app.run('exportLocalBackup()');
  const exported=JSON.parse(await app.downloaded().text());
  assert.equal(exported.version,1);
  assert.equal(exported.format,'artistic-swimming-coach-card-backup');
  const target=runtime();
  target.context.backup=exported;
  const restored=JSON.parse(target.run('JSON.stringify(validateBackupProject(backup))'));
  assert.deepEqual(restored,original);
  assert.ok(target.run('backupSummary(validateBackupProject(backup))').includes('2 coach cards'));
});
test('legacy JSON payloads and version-one acproj files remain accepted',()=>{
  const app=runtime(),data=project();
  for(const backup of [data,{format:'acrobatic-coach-card-project',version:1,data}]) {
    app.context.backup=backup;
    assert.deepEqual(JSON.parse(app.run('JSON.stringify(validateBackupProject(backup))')),data);
  }
});
test('invalid shape, unsafe identifiers, prototype keys, versions and corrupt history are rejected',()=>{
  const cases=[{format:'foreign',data:project()}, {...wrap(project()),version:99},wrap({teamPages:'invalid'}),
    JSON.parse('{"teamPages":[],"__proto__":{"polluted":true}}')];
  const badGroup=project();badGroup.teamPages[0].coachCards.Senior[0].items.at(-1).group='X';cases.push(wrap(badGroup));
  const badId=project();badId.teamPages[0].id='test" onclick="alert(1)';cases.push(wrap(badId));
  const badUndo=project();badUndo.undoStack=['invalid JSON'];cases.push(wrap(badUndo));
  const badType=project();badType.teamPages[0].coachCards.Senior[0].name='Unknown routine';cases.push(wrap(badType));
  const badFamily=project();badFamily.teamPages[0].coachCards.Senior[0].items[0].components=[{family:'X',code:'X1'}];cases.push(wrap(badFamily));
  const duplicate=project();duplicate.teamPages.push(duplicate.teamPages[0]);cases.push(wrap(duplicate));
  for(const backup of cases) {
    const app=runtime(project());const before=app.storage.get(store);app.context.backup=backup;
    assert.throws(()=>app.run('validateBackupProject(backup)'));
    assert.equal(app.storage.get(store),before);
  }
});
test('file validation precedes confirmation, and cancel preserves current data',async()=>{
  const app=runtime(project()),before=app.storage.get(store);
  app.context.file={size:50,text:async()=>'{not JSON'};
  await app.run('readLocalBackup(file)');
  assert.ok(app.nodes.get('backupStatus').textContent.includes('not valid JSON'));
  assert.equal(app.nodes.get('backupDialog').open,undefined);
  assert.equal(app.storage.get(store),before);
  app.context.file={size:20*1024*1024+1,text:async()=>{throw Error('should not read oversized file');}};
  await app.run('readLocalBackup(file)');
  assert.ok(app.nodes.get('backupStatus').textContent.includes('20 MB'));
  app.context.file={size:100,text:async()=>JSON.stringify(wrap({teamPages:[],selectedTeamId:null,undoStack:[]}))};
  await app.run('readLocalBackup(file)');
  assert.equal(app.nodes.get('backupDialog').open,true);
  assert.equal(app.storage.get(store),before);
  app.run('cancelLocalBackup()');
  assert.equal(app.run('teamPages.length'),1);
  assert.equal(app.storage.get(store),before);
});
test('a storage quota failure cannot overwrite the current project',()=>{
  const app=runtime(project()),before=app.storage.get(store);
  app.run('pendingBackup={teamPages:[],selectedTeamId:null,undoStack:[]}');
  app.rejectWrites(true);app.run('commitLocalBackup()');
  assert.equal(app.storage.get(store),before);
  assert.equal(app.run('teamPages[0].name'),'Test');
  assert.ok(app.nodes.get('backupStatus').textContent.includes('Backup not imported'));
});
test('confirmed valid import replaces data and survives a reload',()=>{
  const app=runtime();app.context.backup=wrap(project());
  app.run('pendingBackup=validateBackupProject(backup);commitLocalBackup()');
  assert.ok(app.nodes.get('backupStatus').textContent.includes('Backup imported'));
  const reloaded=runtime(JSON.parse(app.storage.get(store)));
  assert.equal(reloaded.run('teamPages[0].name'),'Test');
  assert.equal(reloaded.run('getCoachCardArchive(teamPages[0],"Youth").routines.length'),1);
});
