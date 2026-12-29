import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createPresenterNotesStore} from './presenter-notes-store.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../output/reveal-template');
const port=Number(process.env.PRESENTATION_PORT||4173);
const notes=createPresenterNotesStore(path.join(path.dirname(fileURLToPath(import.meta.url)),'presenter-notes.json'));
http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/api/presenter-notes'){
      const host=req.headers.host;
      const sameOrigin=!req.headers.origin||req.headers.origin===`http://${host}`;
      if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(host)||!sameOrigin){res.writeHead(403);res.end();return;}
      const deck=url.searchParams.get('deck');
      if(!['/Opening.html','/Cornell.html','/Template.html','/SCP.html'].includes(deck)){res.writeHead(400);res.end('Unknown presentation');return;}
      if(req.method==='GET'){
        res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
        res.end(JSON.stringify(await notes.get(deck)));return;
      }
      if(req.method==='PUT'&&req.headers['content-type']?.startsWith('application/json')){
        let size=0;const chunks=[];
        for await(const chunk of req){size+=chunk.length;if(size>256*1024){res.writeHead(413);res.end();return;}chunks.push(chunk);}
        let data;try{data=JSON.parse(Buffer.concat(chunks).toString());}catch{res.writeHead(400);res.end();return;}
        if(typeof data.key!=='string'||data.key.length>1000||typeof data.text!=='string'||['__proto__','constructor','prototype'].includes(data.key)){res.writeHead(400);res.end();return;}
        await notes.set(deck,data.key,data.text);
        res.writeHead(204);res.end();return;
      }
      res.writeHead(405);res.end();return;
    }
    const pathname=decodeURIComponent(url.pathname==='/'?'/Opening.html':url.pathname);
    const target=path.resolve(root,'.'+pathname);
    if(!target.startsWith(root+path.sep)) {res.writeHead(403);res.end();return;}
    const mime=target.endsWith('.html')?'text/html; charset=utf-8':target.endsWith('.png')?'image/png':'text/plain; charset=utf-8';
    const content=await fs.readFile(target);res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'});res.end(content);
  }catch{res.writeHead(req.url?.startsWith('/api/')?500:404);res.end('Could not read or save the requested file');}
}).listen(port,'127.0.0.1',()=>console.log(`Presentation: http://127.0.0.1:${port}/`));
