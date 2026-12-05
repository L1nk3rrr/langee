import {createServer} from 'node:http';
import {createReadStream, existsSync, mkdirSync, readFileSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {openStore,fail} from './lib/store.js';
import {parseTelegram} from './lib/content.js';

const root=fileURLToPath(new URL('.',import.meta.url));
const port=Number(process.env.PORT??4173);
const dataDir=join(root,'data');
const coursePath=join(dataDir,'course.json');
const bookKeys=['manual','workbook'];
if(!process.env.CAIET_DB)mkdirSync(dataDir,{recursive:true});
const store=openStore(process.env.CAIET_DB??join(dataDir,'caiet.sqlite'),undefined,
  ()=>existsSync(coursePath)?JSON.parse(readFileSync(coursePath,'utf8')):null);
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',pdf:'application/pdf'};
const server=createServer(async(req,res)=>{
  try{
    const host=req.headers.host??'';
    if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) fail('Локальний доступ.',403);
    const url=new URL(req.url,'http://'+host), path=url.pathname;
    if(path.startsWith('/api/')){
      let body={};
      const post=req.method==='POST';
      if(post){
        if(req.headers.origin && req.headers.origin!==url.origin)fail('Доступ заборонено.',403);
        if(req.headers['content-type']?.split(';')[0]!=='application/json')fail('Потрібні дані JSON.',415);
        let chunks=[],size=0;
        for await(const c of req){size+=c.length;if(size>2_000_000)fail('Завелике повідомлення.',413);chunks.push(c);}
        try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{fail('Некоректний JSON.');}
        if(!body || typeof body!=='object')fail('Некоректні дані.');
      }else if(req.method!=='GET')fail('Невідомий метод.',405);
      const num=Number(path.split('/').pop());
      let data;
      if(!post&&path==='/api/dashboard')data={
        ...store.dashboard(),
        books:bookKeys.filter(key=>existsSync(join(dataDir,'books',key+'.pdf')))
      };
      else if(!post&&path==='/api/words')data=store.words();
      else if(!post&&/^\/api\/lesson\/\d+$/.test(path))data=store.lesson(num);
      else if(post&&/^\/api\/current\/\d+$/.test(path))data=store.setCurrent(num);
      else if(post&&path==='/api/import/preview'&&typeof body.text==='string')data=parseTelegram(body.text);
      else if(post&&path==='/api/import')data=store.saveImport(body);
      else if(post&&/^\/api\/exercise\/\d+$/.test(path))data=store.exercise(num,body);
      else if(post&&path==='/api/review')data=store.startReview(Number(body.lesson??0));
      else if(/^\/api\/review\/\d+$/.test(path))data=post?store.review(num,body):store.getSession(num);
      else fail('Не знайдено.',404);
      res.writeHead(200,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(data));return;
    }
    if(!['GET','HEAD'].includes(req.method))fail('Невідомий метод.',405);
    const asset = path==='/'?'index.html':path.slice(1);
    const book=['books/manual.pdf','books/workbook.pdf'].includes(asset);
    if(!book && !['index.html','app.js','style.css','art.js'].includes(asset))fail('Не знайдено.',404);
    const file=join(root,book?'data':'public',asset);
    if(!existsSync(file))fail('Файл не знайдено.',404);
    const size=statSync(file).size;
    const headers={'content-type':types[asset.split('.').pop()],'accept-ranges':'bytes','cache-control':'no-cache'};
    const range=req.headers.range;
    let start=0,end=size-1;
    if(range){
      const m=range.match(/^bytes=(\d+)-(\d*)$/);
      if(!m || Number(m[1])>=size || (m[2] && Number(m[2])<Number(m[1]))){res.writeHead(416,{'content-range':'bytes */'+size});res.end();return;}
      start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),size-1):size-1;
      headers['content-range']=`bytes ${start}-${end}/${size}`;
    }
    res.writeHead(range?206:200,{...headers,'content-length':end-start+1});
    if(req.method==='HEAD'){res.end();return;}
    const stream=createReadStream(file,{start,end});res.on('close',()=>stream.destroy());stream.pipe(res);
  }catch(e){
    if(!e.status)console.error(e);
    res.writeHead(e.status??500,{'content-type':'application/json; charset=utf-8'});res.end(JSON.stringify({error:e.status?e.message:'Помилка збереження даних.'}));
  }
});
server.listen(port,'127.0.0.1',()=>console.log('Caiet: http://127.0.0.1:'+server.address().port));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{store.close();process.exit();}));
