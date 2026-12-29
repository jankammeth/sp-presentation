import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import {createPresenterNotesStore} from '../presenter-notes-store.mjs';
async function bundle(name){
  const code=buildSync({entryPoints:[fileURLToPath(new URL(`../src/${name}.ts`,import.meta.url))],bundle:true,write:false,format:'esm',platform:'node'}).outputFiles[0].text;
  return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}
const {createNoteStore}=await bundle('presenter-persistence');
const {presenterSettings}=await bundle('presenter-settings');
const local=()=>{const values=new Map();return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};};

test('static exports save browser notes immediately and preserve empty edits after reopening',async t=>{
  const storage=local(),store=createNoteStore(storage,'hosted:',null);
  t.after(()=>store.dispose());await store.ready;
  assert.equal(store.loading,false);
  assert.equal(store.read('slide','Original'),'Original');
  store.write('slide','Hosted note');
  assert.equal(store.status('slide'),'Saved in browser');
  assert.equal(storage.getItem('hosted:slide'),'Hosted note');
  store.write('slide','');await store.flush();await store.retry();
  const reopened=createNoteStore(storage,'hosted:',null);
  t.after(()=>reopened.dispose());await reopened.ready;
  assert.equal(reopened.read('slide','Original'),'');
  assert.equal(reopened.status('slide'),'Saved in browser');
  assert.equal(storage.getItem('hosted:pending:slide'),null);
});

test('static exports report unavailable browser storage without losing the current edit',async t=>{
  const store=createNoteStore(null,'hosted:',null);
  t.after(()=>store.dispose());await store.ready;
  store.write('slide','Unsaved note');await store.flush();
  assert.equal(store.read('slide','Original'),'Unsaved note');
  assert.equal(store.status('slide'),'Not saved · browser storage unavailable');
});

test('notes survive concurrent saves and a server restart, including empty notes',async()=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'sp-notes-'));
  try{
    const file=path.join(directory,'notes.json'),disk=createPresenterNotesStore(file);
    await Promise.all([disk.set('/Opening.html','first','First note'),disk.set('/Opening.html','second','Second note'),disk.set('/Opening.html','first','')]);
    assert.deepEqual(await createPresenterNotesStore(file).get('/Opening.html'),{first:'',second:'Second note'});
  }finally{await fs.rm(directory,{recursive:true,force:true});}
});

test('legacy browser notes migrate to file and another browser reads them',async()=>{
  const storage=local(),file={};storage.setItem('deck:slide','My saved browser notes');
  const remote={load:async()=>({...file}),save:async(key,text)=>{file[key]=text;}};
  const store=createNoteStore(storage,'deck:',remote);await store.ready;
  assert.equal(store.read('slide','Original'),'My saved browser notes');
  await store.flush();assert.equal(store.status('slide'),'Saved to file');
  const reopened=createNoteStore(local(),'deck:',remote);await reopened.ready;
  assert.equal(reopened.read('slide','Original'),'My saved browser notes');
});

test('slide bullets and speaker notes save independently and survive reopening',async t=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'sp-bullets-'));
  t.after(()=>fs.rm(directory,{recursive:true,force:true}));
  const file=path.join(directory,'notes.json'),disk=createPresenterNotesStore(file);
  const notesKey=JSON.stringify(['first','slide']),bulletsKey=JSON.stringify(['first','bullets']);
  const secondKey=JSON.stringify(['second','bullets']);
  await disk.set('/Opening.html',notesKey,'Existing speaker notes');
  const remote={load:()=>disk.get('/Opening.html'),save:(key,text)=>disk.set('/Opening.html',key,text)};
  const store=createNoteStore(local(),'deck:',remote);t.after(()=>store.dispose());await store.ready;
  store.write(bulletsKey,'• First point\n• Second point');store.write(secondKey,'• Another slide');
  await store.flush();assert.equal(store.read(notesKey,''),'Existing speaker notes');
  const reopened=createNoteStore(local(),'deck:',remote);t.after(()=>reopened.dispose());await reopened.ready;
  assert.equal(reopened.read(bulletsKey,''),'• First point\n• Second point');
  reopened.write(bulletsKey,'');await reopened.flush();
  assert.deepEqual(await createPresenterNotesStore(file).get('/Opening.html'),{
    [notesKey]:'Existing speaker notes',[bulletsKey]:'',[secondKey]:'• Another slide',
  });
});

test('an old save response cannot mark a newer edit saved',async()=>{
  let release;
  const writes=[];
  const storage=local();
  const store=createNoteStore(storage,'deck:',{load:async()=>({}),save:async(key,text)=>{writes.push(text);if(text==='First')await new Promise(resolve=>release=resolve);}});
  await store.ready;store.write('slide','First');
  const inFlight=store.flush();store.write('slide','Second');release();await inFlight;
  assert.equal(store.read('slide',''),'Second');assert.equal(store.status('slide'),'Saving…');
  assert.equal(storage.getItem('deck:pending:slide'),'1','The newer browser backup must stay marked pending');
  await store.flush();assert.deepEqual(writes,['First','Second']);assert.equal(store.status('slide'),'Saved to file');
});

test('file failure retains an edited empty note and retries it after reopening',async t=>{
  const storage=local();
  const failed=createNoteStore(storage,'deck:',{load:async()=>({slide:'Old file note'}),save:async()=>{throw Error('offline');}});
  t.after(()=>failed.dispose());
  await failed.ready;failed.write('slide','');await failed.flush();
  assert.match(failed.status('slide'),/Saved in browser/);
  const writes=[];
  const reopened=createNoteStore(storage,'deck:',{load:async()=>({slide:'Old file note'}),save:async(key,text)=>writes.push([key,text])});
  await reopened.ready;assert.equal(reopened.read('slide','Original'),'');await reopened.flush();
  assert.deepEqual(writes,[['slide','']]);
});

test('editing automatically saves without blur, navigation or a manual flush',{timeout:2000},async t=>{
  let saved;
  const received=new Promise(resolve=>saved=resolve);
  const store=createNoteStore(local(),'deck:',{load:async()=>({}),save:async(key,text)=>{saved({key,text});}});
  t.after(()=>store.dispose());await store.ready;
  store.write('slide','Draft');store.write('slide','Edited notes 🔵');
  assert.deepEqual(await received,{key:'slide',text:'Edited notes 🔵'});
});

test('autosave reconnects and retries a failed file write without user action',{timeout:2000},async t=>{
  let reads=0,writes=0,saved;
  const received=new Promise(resolve=>saved=resolve);
  const store=createNoteStore(local(),'deck:',{
    load:async()=>{if(++reads===1)throw Error('server starting');return {};},
    save:async(key,text)=>{if(++writes===1)throw Error('temporary failure');saved(text);},
  },{save:10,retry:10});
  t.after(()=>store.dispose());await store.ready;store.write('slide','Keep this edit');
  assert.equal(await received,'Keep this edit');assert.equal(writes,2);assert.ok(reads>=3);
});

test('file notes remain usable when browser storage is unavailable',async()=>{
  const writes=[];
  const store=createNoteStore(null,'deck:',{load:async()=>({slide:'Saved on disk'}),save:async(key,text)=>writes.push(text)});
  await store.ready;assert.equal(store.read('slide',''),'Saved on disk');
  store.write('slide','New note');await store.flush();
  assert.equal(store.status('slide'),'Saved to file');assert.deepEqual(writes,['New note']);
});

test('saved layout settings cannot hide either pane or make text unreadable',()=>{
  const bulletDefaults={bulletsHeight:220,bulletsFontSize:18};
  assert.deepEqual(presenterSettings({previewShare:0,fontSize:100}),{previewShare:0.22,fontSize:40,...bulletDefaults});
  assert.deepEqual(presenterSettings({previewShare:NaN,fontSize:'bad'}),{previewShare:0.4,fontSize:22,...bulletDefaults});
  assert.deepEqual(presenterSettings({previewShare:0.3,fontSize:28}),{previewShare:0.3,fontSize:28,...bulletDefaults});
  assert.deepEqual(presenterSettings({bulletsHeight:900,bulletsFontSize:0}),{previewShare:0.4,fontSize:22,bulletsHeight:600,bulletsFontSize:14});
  assert.deepEqual(presenterSettings({bulletsHeight:-100,bulletsFontSize:90}),{previewShare:0.4,fontSize:22,bulletsHeight:170,bulletsFontSize:40});
  assert.deepEqual(presenterSettings({bulletsHeight:NaN,bulletsFontSize:'bad'}),{previewShare:0.4,fontSize:22,...bulletDefaults});
  const saved={previewShare:0.3,fontSize:28,bulletsHeight:320,bulletsFontSize:24};
  assert.deepEqual(presenterSettings(JSON.parse(JSON.stringify(saved))),saved);
});
