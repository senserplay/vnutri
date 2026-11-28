import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const port=Number(process.env.PORT||4173);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json','.md':'text/plain; charset=utf-8','.pdf':'application/pdf','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf'};
http.createServer(async(req,res)=>{try{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const target=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!target.startsWith(root)||pathname.split('/').some(p=>p.startsWith('.'))){res.writeHead(403);res.end();return;}
 if(!(await stat(target)).isFile())throw Error();
 res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(await readFile(target));
}catch{res.writeHead(404);res.end('Не найдено');}}).listen(port,'127.0.0.1',()=>console.log(`Путь вещества: http://localhost:${port}`));
