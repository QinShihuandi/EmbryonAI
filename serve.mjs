import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(fileURLToPath(new URL('../dist/',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.json':'application/json'};
const port=Number(process.env.PORT)||4173;
http.createServer(async(req,res)=>{
  let pathname='/';
  try{
    pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let file=path.resolve(root,'.'+pathname);
    if(file!==root&&!file.startsWith(root+path.sep))throw new Error('path');
    if((await stat(file)).isDirectory()){
      if(!pathname.endsWith('/')){res.writeHead(302,{Location:pathname+'/'+new URL(req.url,'http://localhost').search});res.end();return;}
      file=path.join(file,'index.html');
    }
    const data=await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);
  }catch{
    const lang=pathname.split('/')[1];
    const fallback=path.join(root,...(['en','uk','sv'].includes(lang)?[lang]:[]),'404.html');
    res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});
    const page=await readFile(fallback,'utf8');
    const base=['en','uk','sv'].includes(lang)?`/${lang}/`:'/';
    res.end(page.replace('<head>',`<head><base href="${base}">`));
  }
}).on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is already in use. Set PORT to another value or stop the existing server.`:error.message);process.exitCode=1;}).listen(port,'127.0.0.1',()=>console.log(`EnbryonAI: http://127.0.0.1:${port}`));
