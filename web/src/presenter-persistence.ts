type StorageLike=Pick<Storage,'getItem'|'setItem'>;
type Remote={load:()=>Promise<Record<string,string>>;save:(key:string,text:string)=>Promise<void>};
type Entry={text:string;local:boolean;dirty:boolean;status:string};

// Local writes are synchronous. File saves are coalesced and serialized, and
// only acknowledge the exact text sent, never a newer edit made during a save.
export function createNoteStore(storage:StorageLike|null,prefix:string,remote:Remote|null,timing={save:350,retry:3000}){
  const entries=new Map<string,Entry>();
  let fileNotes:Record<string,string>={},connected=false,loading=remote!==null,timer:ReturnType<typeof setTimeout>|undefined;
  let saving:Promise<void>|null=null;
  const readLocal=(key:string)=>{try{return storage?.getItem(prefix+key)??null;}catch{return null;}};
  const putLocal=(key:string,text:string)=>{try{if(storage){storage.setItem(prefix+key,text);return true;}}catch{}return false;};
  let disposed=false;
  const schedule=(delay=timing.save)=>{clearTimeout(timer);if(!disposed&&remote)timer=setTimeout(()=>{void flush();},delay);};
  function get(key:string,fallback:string){
    let entry=entries.get(key);
    if(!entry){
      const local=readLocal(key),pending=readLocal(`pending:${key}`)==='1';
      const inFile=Object.hasOwn(fileNotes,key);
      const text=inFile&&!pending?fileNotes[key]:local??fallback;
      const dirty=remote!==null&&local!==null&&(pending||(!loading&&!inFile));
      entry={text,local:local!==null,dirty,status:loading?'Loading saved notes…':inFile&&!pending?'Saved to file':local!==null?'Saved in browser':'Ready to edit'};
      entries.set(key,entry);
      if(dirty){if(connected)entry.status='Saving…';schedule(connected?timing.save:timing.retry);}
    }
    return entry;
  }
  async function connect(){
    if(!remote)return;
    try{
      const loaded=await remote.load();
      if(!loaded||Array.isArray(loaded)||typeof loaded!=='object'||Object.values(loaded).some(value=>typeof value!=='string'))throw Error('Invalid notes response');
      fileNotes=loaded;connected=true;
      for(const [key,entry] of entries){
        if(entry.dirty){entry.status='Saving…';continue;}
        const pending=readLocal(`pending:${key}`)==='1';
        if(Object.hasOwn(fileNotes,key)&&!pending){entry.text=fileNotes[key];entry.local=putLocal(key,entry.text);entry.status='Saved to file';}
        else if(entry.local){entry.dirty=true;entry.status='Saving…';}
        else entry.status='Ready to edit';
      }
      if([...entries.values()].some(entry=>entry.dirty))schedule();
    }catch{
      connected=false;
      for(const entry of entries.values())entry.status=entry.local?'Saved in browser · retrying file save':entry.dirty?'Not saved · retrying':'Autosave ready · browser backup';
    }finally{loading=false;}
  }
  async function flush(){
    clearTimeout(timer);
    if(!remote)return;
    if(saving){await saving;return flush();}
    if(![...entries.values()].some(entry=>entry.dirty))return;
    if(!connected){
      await connect();
      if(!connected){schedule(timing.retry);return;}
    }
    const batch=[...entries].filter(([,entry])=>entry.dirty).map(([key,entry])=>[key,entry.text] as const);
    if(!batch.length)return;
    saving=(async()=>{
      for(const [key,text] of batch){
        try{
          await remote.save(key,text);fileNotes[key]=text;
          const entry=entries.get(key)!;
          if(entry.text===text){entry.dirty=false;entry.status='Saved to file';putLocal(`pending:${key}`,'');}
        }catch{connected=false;const entry=entries.get(key)!;entry.status=entry.local?'Saved in browser · retrying file save':'Not saved · retrying';}
      }
    })();
    try{await saving;}finally{
      saving=null;
      if([...entries.values()].some(entry=>entry.dirty))schedule(connected?timing.save:timing.retry);
    }
  }
  const ready=connect();
  return {
    ready,
    get loading(){return loading;},
    read(key:string,fallback:string){return get(key,fallback).text;},
    status(key:string){return entries.get(key)?.status??'Loading saved notes…';},
    write(key:string,text:string){
      const local=putLocal(key,text);
      if(remote)putLocal(`pending:${key}`,'1');
      const status=remote?(connected?'Saving…':local?'Saved in browser · retrying file save':'Not saved · retrying'):(local?'Saved in browser':'Not saved · browser storage unavailable');
      entries.set(key,{text,local,dirty:remote!==null,status});
      schedule();
    },
    flush,
    async retry(){await connect();await flush();},
    dispose(){disposed=true;clearTimeout(timer);},
  };
}
