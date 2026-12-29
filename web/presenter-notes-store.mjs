import fs from 'node:fs/promises';
import {randomUUID} from 'node:crypto';

// This is authored speaker text, kept outside the generated export directory.
// Serialize updates and replace atomically so overlapping saves cannot lose notes.
export function createPresenterNotesStore(file){
  let pending=Promise.resolve();
  async function read(){
    try{
      const data=JSON.parse(await fs.readFile(file,'utf8'));
      if(data.version!==1||!data.decks||typeof data.decks!=='object')throw Error('Invalid notes file');
      return data;
    }catch(error){if(error.code==='ENOENT')return {version:1,decks:{}};throw error;}
  }
  return {
    async get(deck){await pending;return (await read()).decks[deck]??{};},
    set(deck,key,text){
      const operation=pending.then(async()=>{
        const data=await read();
        data.decks[deck]={...data.decks[deck],[key]:text};
        const temporary=`${file}.${randomUUID()}.tmp`;
        try{
          await fs.writeFile(temporary,JSON.stringify(data,null,2)+'\n','utf8');
          await fs.rename(temporary,file);
        }finally{await fs.rm(temporary,{force:true});}
      });
      pending=operation.catch(()=>{});
      return operation;
    },
  };
}
