import {createServer} from 'node:http'
import fs from 'node:fs'
createServer((req,res)=>{
  const html=req.url==='/'
  const path=html?'profile/data/preview.html':req.url.slice(1)
  if((!html&&!/^profile\/cards\/[a-z0-9-]+\.svg$/.test(path))||!fs.existsSync(path)){
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type',html?'text/html; charset=utf-8':'image/svg+xml')
  res.end(fs.readFileSync(path))
}).listen(4187,'127.0.0.1',()=>console.log('http://127.0.0.1:4187/'))
