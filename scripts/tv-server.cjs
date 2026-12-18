// The display and the phone each get a URL with its own random token. Nothing is served from disk by path.
const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),crypto=require('node:crypto')
const qr=require('qrcode-generator')
const local=process.argv.includes('--local')
const ip=local?'127.0.0.1':Object.values(os.networkInterfaces()).flat().find(x=>x.family==='IPv4'&&!x.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address))?.address
if(!ip)throw Error('Kein lokales Netzwerk gefunden. WLAN prüfen.')
const token=()=>crypto.randomBytes(16).toString('hex')
const tv='/display/'+token()+'/',remote='/phone/'+token()+'/'
const phone=fs.readFileSync(__dirname+'/../src/remote.html')
const mark=fs.readFileSync(__dirname+'/../src/assets/mark.svg')
const font=fs.readFileSync(__dirname+'/../src/assets/font/dm-sans.woff2')
const displays=new Set()
let state='',updated=0,code
const server=http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Frame-Options','DENY')
 const send=(type,body)=>res.writeHead(200,{'Content-Type':type+'; charset=utf-8'}).end(body)
 const url=req.url
 if(req.method==='GET'){
  if(url===tv)return send('text/html',fs.readFileSync(__dirname+'/../index.html'))
  if(url===remote)return send('text/html',phone)
  if(url===remote+'mark.svg')return send('image/svg+xml',mark)
  if(url===remote+'dm-sans.woff2')return res.writeHead(200,{'Content-Type':'font/woff2'}).end(font)
  if(url===tv+'qr')return send('image/svg+xml',code)
  if(url===remote+'status')return send('application/json',displays.size&&Date.now()-updated<12000?state||'null':'null')
  if(url===tv+'events'){
   res.writeHead(200,{'Content-Type':'text/event-stream','Connection':'keep-alive'})
   res.write(': ready\n\n');displays.add(res);res.on('close',()=>displays.delete(res));return
  }
 }
 if(req.method==='POST'&&url===tv+'status'){
  let text=''
  req.on('data',chunk=>{if(text.length<65536)text+=chunk})
  req.on('end',()=>{if(text.length<65536){state=text;updated=Date.now()}res.end()});return
 }
 if(req.method==='POST'&&url.startsWith(remote)){
  const cmd=url.slice(remote.length)
  if(['connect','toggle','prev','next','sound','rate0','rate1','rate2','home','resume','confirmStart','start','finish','instruction','replace'].includes(cmd)||/^(prepared|saved|remove|swap)-\d+$/.test(cmd)||/^dose-\d+-\d+$/.test(cmd)){
   for(const client of displays)client.write('data: '+cmd+'\n\n')
   res.writeHead(displays.size?204:503).end();return
  }
 }
 res.writeHead(404).end()
})
server.listen(local?0:4178,ip,()=>{
 const root='http://'+ip+':'+server.address().port
 const matrix=qr(0,'M');matrix.addData(root+remote);matrix.make()
 code=matrix.createSvgTag(5,18)
 console.log('TV-Link  '+root+tv)
 if(local)console.log('Test  '+root+remote)
 console.log('Mit Ctrl+C beenden.')
})
