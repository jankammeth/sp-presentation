import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
const code=buildSync({entryPoints:[fileURLToPath(new URL('../src/title-playback.ts',import.meta.url))],bundle:true,write:false,format:'esm',platform:'node'}).outputFiles[0].text;
const {TitlePlayback}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const model=buildSync({entryPoints:[fileURLToPath(new URL('../src/title-model.ts',import.meta.url))],bundle:true,write:false,format:'esm',platform:'node'}).outputFiles[0].text;
const {archive,position,trailPieces}=await import('data:text/javascript;base64,'+Buffer.from(model).toString('base64'));

test('fading trail pieces remain exact saved cubics in both playback directions',()=>{
  for(const i of [0,181,469,812,999])for(const [from,to] of [[0,100],[64,78],[90,10]]){
    const knots=archive.local_times.slice(archive.offsets[i]+i+1,archive.offsets[i+1]+i)
      .filter(t=>t>Math.min(from,to)&&t<Math.max(from,to));
    const times=[from,...(from<to?knots:knots.reverse()),to],pieces=trailPieces(i,from,to);
    assert.equal(pieces.length,times.length-1);
    pieces.forEach((p,j)=>{
      for(const u of [0,.17,.5,.83,1]){
        const q=[0,1,2].map(k=>(1-u)**3*p[0][k]+3*(1-u)**2*u*p[1][k]+3*(1-u)*u*u*p[2][k]+u**3*p[3][k]);
        const expected=position(i,times[j]+u*(times[j+1]-times[j]));
        assert.ok(Math.hypot(...q.map((v,k)=>v-expected[k]))<1e-7);
      }
    });
  }
});

test('title replay completes both directions and repeats without a position jump',()=>{
  const clock=new TitlePlayback(100,10,.6);
  assert.equal(clock.time,0);
  clock.resume(0);clock.update(10000);
  assert.equal(clock.time,100);
  clock.update(10300);assert.equal(clock.time,100,'Brief hold at the helix');
  clock.update(15600);assert.ok(Math.abs(clock.time-50)<1e-10,'Same archive, reverse time');
  clock.update(21000);assert.equal(clock.time,0);
  clock.update(21200);assert.equal(clock.cycle,1);assert.ok(Math.abs(clock.time)<1e-10);
  clock.update(26200);assert.ok(Math.abs(clock.time-50)<1e-10,'Second pass starts automatically');
  for(const turn of [10,10.6,20.6,21.2]){
    assert.ok(Math.abs(clock.timeAt(turn-1e-6)-clock.timeAt(turn+1e-6))<1e-3);
  }
});

test('offscreen pause freezes physical time and loop trails follow the actual turn',()=>{
  const clock=new TitlePlayback(100,10,.6);
  clock.resume(1000);clock.pause(6000);
  assert.equal(clock.time,50);
  clock.update(606000);assert.equal(clock.time,50,'Hidden time must not advance the flight');
  clock.resume(606000);clock.update(607000);assert.equal(clock.time,60);
  clock.elapsed=11;
  const trail=clock.history(1.4,8);
  assert.ok(trail.every(t=>t>=0&&t<=100));
  assert.ok(Math.max(...trail)===100&&trail.at(-1)<100,'Trail crosses the real endpoint hold');
  clock.reset();assert.equal(clock.time,0);assert.deepEqual(clock.history(1.4,8),Array(8).fill(0));
});
