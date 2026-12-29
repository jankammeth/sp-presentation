import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
const code=buildSync({entryPoints:[fileURLToPath(new URL('../src/presenter.ts',import.meta.url))],bundle:true,write:false,format:'esm',platform:'node'}).outputFiles[0].text;
const {presenterKeyboard}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

test('presenter input invokes the audience cue handlers once per action',()=>{
  const calls=[];
  const key=presenterKeyboard({advance:()=>calls.push('next'),previous:()=>calls.push('back'),jump:n=>calls.push(n)},()=>calls.push('blank'));
  for(const name of ['ArrowRight',' ','PageDown','Enter'])assert.equal(key(name),true);
  for(const name of ['ArrowLeft','Backspace','PageUp'])key(name);
  key('b');
  assert.deepEqual(calls,['next','next','next','next','back','back','back','blank']);
  assert.equal(key('s'),false);
});

test('slide number entry, editing and cancellation never accidentally advance a cue',()=>{
  const calls=[];
  const key=presenterKeyboard({advance:()=>calls.push('next'),previous:()=>calls.push('back'),jump:n=>calls.push(n)},()=>{});
  for(const name of ['2','1','Enter','1','9','Backspace','2','Enter','3','Escape','Enter','0','Enter','4','Backspace','Enter'])key(name);
  assert.deepEqual(calls,[21,12,'next']);
  key('2');key('ArrowLeft');key('Enter');
  assert.deepEqual(calls,[21,12,'next','back','next']);
});
