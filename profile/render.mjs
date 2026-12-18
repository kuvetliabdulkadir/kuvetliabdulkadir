import fs from 'node:fs'
import {createHash} from 'node:crypto'

import sharp from 'sharp'
import * as icons from 'simple-icons'
import subset from 'subset-font'
import {XMLValidator} from 'fast-xml-parser'

const read = path => JSON.parse(fs.readFileSync('profile/'+path))
const cfg = read('config.json')
const range = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const sample = !fs.existsSync('profile/data/github.json')
const data = sample ? {
  stats:[240,18,9,32,12], followers:10,
  languages:Object.fromEntries(['Python','TypeScript','HTML','C#','CSS','Diğer'].map((name,i)=>[name,{size:[34,25,18,13,7,3][i]}])),
  days:Array.from({length:365},(_,i)=>[new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),i%17<3?0:(i*31%7)])
} : read('data/github.json')
if(!sample && data.username!==cfg.username) throw Error('Refresh GitHub data for this username')
const {days,stats}=data
// One shuffled order per UTC day, shared by both themes and both publications.
const seed=new Date().toISOString().slice(0,10)
const orderKey=name=>createHash('sha256').update(seed+':'+name).digest('hex')
const rotation=(data.projects??cfg.projects.map(([name,description])=>({name,description})))
  .map(({name,description,language,pushedAt})=>{
    const activity=pushedAt?'Son güncelleme: '+new Date(pushedAt).toLocaleDateString('tr-TR',{timeZone:'UTC'}):''
    const details=[language,activity].filter(Boolean).join(' · ')
    const text=cfg.highlights[name]||description?.replace(/\s+/g,' ').trim()||details||'Açık kaynak deposu'
    const limit=Math.max(0,75-name.length)
    const summary=limit<12?'':Array.from(text).length>limit?Array.from(text).slice(0,limit-1).join('')+'…':text
    return {name,summary,key:orderKey(name)}
  }).sort((a,b)=>a.key.localeCompare(b.key))
let run=[],best=[]
days.forEach((d,i)=>{
  if(d[1]) run.push(i)
  else if(i!==days.length-1) run=[]
  if(run.length>best.length) best=run.slice()
})
const dates = list=>list.length?[list[0],list.at(-1)].map(i=>days[i][0].slice(5).split('-').reverse().join('.')).join(' - '):'--'
const langs=Object.entries(data.languages).sort((a,b)=>b[1].size-a[1].size)
if(langs.length>6) langs.push(['Diğer',{size:langs.splice(5).reduce((n,l)=>n+l[1].size,0)}])
const bytes=langs.reduce((n,l)=>n+l[1].size,0)
let used=0,percent=0
const shares=langs.map(([name,l])=>{
  used+=l.size
  const end=Math.round(100*used/bytes), count=end-percent
  percent=end
  return {name,count,end}
})
const portrait=await sharp('profile/avatar.png').resize(640,640).png({palette:true,colours:128}).toBuffer()
const pack=async pipeline=>(await pipeline.png({palette:true,colours:128}).toBuffer()).toString('base64')

const desk=await pack(sharp('profile/desk.png').resize(1380,552))
const artNames=['anket-sistemi','url-filter-ai','MevzuatAgent','Python-Data-Science']

const monoExt=fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-ext-600-normal.woff2')
const extended=fs.readFileSync('node_modules/@fontsource/caveat/files/caveat-latin-ext-700-normal.woff2')
const handwriting=fs.readFileSync('node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2')
const font=fs.readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2')

const paths={
 GitHub:'M8 21v-3q-4 1-5-3m5 6v-5C1 15 1 9 4 6L4 2l5 2q3-1 6 0l5-2v4c4 5 1 10-5 10q1 2 1 5',
 Git:'M11 2L2 12l10 10 10-10L12 2m-4 5 8 8m-5-5v7',
 TypeScript:'M2 2l20 .5-.5 19L2 22Z M5 9h7m-3.5 0v9M19 10q-5-3-5 1t3 3q5 2 0 4l-3-1',
 Vite:'M3 5l9 16 9-17-8 3m1-6-5 10h5l-3 7',
 HTML5:'M3 2h18l-2 18-7 2-7-2Z M16 7H8l1 5h7l-1 4-3 1-3-1',

 Portfolio:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M2 12h20M12 2q-9 10 0 20q9-10 0-20',
 Email:'M2 4h20v16H2zM2 5l10 8 10-8',
 LinkedIn:'M3 9v12M3 4v1M9 21V9m0 6c0-8 11-8 11 0v6',
 Nmap:'M1 12Q12-4 23 12Q12 28 1 12ZM8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 'C#':'M11 6Q2 1 2 12T11 18M15 6l-2 12m7-12-2 12M12 10h10m-11 4h10',
 'SQL Server':'M3 5a9 3 0 1 0 18 0a9 3 0 1 0-18 0v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0'
}
const logos=Object.fromEntries(Object.values(icons).map(i=>[i.slug,i.path]))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const out='profile/cards/'
fs.mkdirSync(out,{recursive:true})
const cards=[]
for(const theme of ['dark','light']){
 const dark=theme==='dark'
 const suffix=dark?'':'-light'
 const city=await pack(sharp('profile/city'+suffix+'.png').resize(1280,428))
const covers={}
for(const [i,name] of artNames.entries()){
 covers[name]=await pack(sharp('profile/covers'+suffix+'.png').extract({left:i%2*768+3,top:Math.floor(i/2)*512+3,width:762,height:506}).resize(600,398))
}
 const [bg,line,fg,muted,...violet]=dark?
 ['#0D0B14','#352B50','#FAF8FF','#B9AFD1','#191528','#3D3064','#69519F','#986DE8','#BFA2FF']:
 ['#FFFFFF','#E4DCF8','#21153B','#67587F','#F4F0FF','#E3D6FF','#BEA2FC','#9469E0','#6541B1']
 const accent=violet[4]
 const colors=dark?['#CEB3FF','#9468E9','#F9F6FF','#8191EE','#69528C','#BCBBD8']:['#7443C0','#AB80EB','#DCC8FF','#596BC4','#402A65','#A69EBD']
 const rect=(x,y,w,h,c,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
 const txt=(x,y,s,size=24,c=fg,a='start')=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${a}">${esc(s)}</text>`
 const anim=(s,t=0,k='pop')=>`<g style="animation-name:${k};animation-delay:${Math.round(t)-12000}ms">${s}</g>`
 const sq=(x,y,w,c,t,k)=>anim(rect(x,y,w,w,c,Math.max(1,w*.16)),t,k)
 const logo=(key,x,y,w,c)=>{
   const path=paths[key]?null:logos[key.toLowerCase().replace('.','dot')]
   if(!path&&!paths[key]) throw Error('Missing logo '+key)
   const mark=`<path transform="translate(${x} ${y}) scale(${w/24})" ${path?'fill="'+c+'"':'fill="none" stroke="'+c+'" stroke-width="2" stroke-linecap="round"'} d="${path||paths[key]}"/>`
   return `<g transform="rotate(-5 ${x+w/2} ${y+w/2})"><g opacity=".35" transform="translate(1.7 1)">${mark}</g>${mark}</g>`
 }
 const title=(n,label)=>txt(38,54,'/'+n,21,accent)+display(100,60,label,45,fg)
 const badge=w=>sample?txt(w-36,54,'Örnek veri',20,accent,'end'):''
 async function card(id,w,h,body,alt,url=''){
   const chars=[...body.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map(m=>m[1].replaceAll('&amp;','&').replaceAll('&gt;','>')).join('')
   const tr=/[şŞğĞİı]/.test(chars)?await subset(extended,'şŞğĞİı',{targetFormat:'woff2'}):null
   const jbTr=tr?await subset(monoExt,'şŞğĞİı',{targetFormat:'woff2'}):null
   const face=await subset(font,chars,{targetFormat:'woff2'})
   const hand=body.includes('Hand,cursive')?await subset(handwriting,chars,{targetFormat:'woff2'}):null
   const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${esc(alt)}</title>
<style>
${hand?'@font-face{font-family:Hand;src:url(data:font/woff2;base64,'+hand.toString('base64')+') format(\'woff2\')}':''}
${tr?'@font-face{font-family:Hand;unicode-range:U+015F,U+015E,U+011F,U+011E,U+0130;src:url(data:font/woff2;base64,'+tr.toString('base64')+') format(\'woff2\')}':''}
${jbTr?'@font-face{font-family:JB;unicode-range:U+015F,U+015E,U+011F,U+011E,U+0130;src:url(data:font/woff2;base64,'+jbTr.toString('base64')+') format(\'woff2\')}':''}
@font-face{font-family:JB;src:url(data:font/woff2;base64,${face.toString('base64')}) format('woff2')}
text{font-family:JB,monospace}
g{animation-duration:12s;animation-iteration-count:infinite;transform-box:fill-box;transform-origin:center}
g[transform]{transform-box:view-box;transform-origin:0 0}
@keyframes pop{0%,96%,100%{opacity:0;transform:scale(.35)}4%,92%{opacity:1;transform:scale(1)}}
@keyframes sweep{0%,96%,100%{opacity:0}4%,14%,92%{opacity:1;filter:brightness(1)}9%{filter:brightness(1.65)}}
@keyframes drop{0%,96%,100%{opacity:0;transform:translateY(-32px)}4%,92%{opacity:1;transform:none}}
@keyframes flip{0%,96%,100%{opacity:0;transform:scaleX(0)}5%,92%{opacity:1;transform:scaleX(1)}}
@keyframes meteor{0%,45%{opacity:0;transform:translate(130px,-78px)}50%{opacity:1}57%,100%{opacity:0;transform:translate(-140px,84px)}}
@keyframes drift{0%,100%{transform:translateY(0)}50%{transform:translateY(-9px)}}
@keyframes glint{0%,50%,100%{opacity:.45;transform:scale(.65)}25%,75%{opacity:1;transform:scale(1.12) rotate(90deg)}}
@keyframes trace{from{stroke-dashoffset:0}to{stroke-dashoffset:-100}}
@keyframes slide{0%,100%{opacity:.25;transform:translateX(-15px)}6%,95%{opacity:1;transform:none}}
@keyframes pulse{0%,30%,100%{opacity:.4}15%,65%{opacity:1}}
@keyframes meter{0%,50%,100%{transform:scaleY(.4)}20%,80%{transform:scaleY(1)}}
@keyframes reveal{0%,100%{clip-path:inset(0 100% 0 0)}15%,94%{clip-path:inset(0)}}
@keyframes tilt{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}


@keyframes cloud{0%,100%{transform:translateX(-85px)}50%{transform:translateX(55px)}}
@keyframes window{0%,100%{opacity:.1}50%{opacity:1}}
@keyframes typing{0%,100%{clip-path:inset(0 100% 0 0)}5%,98%{clip-path:inset(0)}}
@keyframes count{0%{transform:translateY(400px)}15%,100%{transform:none}}



@keyframes hop{0%,100%{transform:translateY(2px) rotate(-5deg)}32%{transform:translateY(-12px) rotate(6deg) scale(1.12)}55%{transform:translateY(3px) rotate(-3deg)}76%{transform:translateY(-4px) rotate(2deg)}}
@keyframes inkline{0%,100%{stroke-dashoffset:110}26%,90%{stroke-dashoffset:0}}

@keyframes scan{0%,100%{transform:translateY(-70px);opacity:0}50%{transform:translateY(70px);opacity:.55}}
.tool{transition:transform .25s;cursor:pointer}
.tool:is(:hover,:focus)>rect{fill:${violet[1]}}
.tool:is(:hover,:focus)>g{animation:none!important;transform:scale(1.18) rotate(-9deg)}
.tool:is(:hover,:focus)>path{animation:none!important;stroke:${accent}}
@keyframes cinema{0%,100%{transform:scale(1)}50%{transform:scale(1.095)}}
@keyframes beam{0%,100%{opacity:0;transform:translateY(-90px)}20%,75%{opacity:.85}90%{transform:translateY(90px);opacity:0}}
@keyframes petal{0%{opacity:0;transform:translate(0,-15px)}15%,75%{opacity:1}100%{opacity:0;transform:translate(94px,185px) rotate(200deg)}}
@media(prefers-reduced-motion:reduce){.tool:is(:hover,:focus)>g{transform:none}}
@media(prefers-reduced-motion:reduce){g,path{animation:none!important}}
</style>${rect(0,0,w,h,line,24)}${rect(2,2,w-4,h-4,bg,22)}${body}</svg>`
   const valid=XMLValidator.validate(svg)
   if(valid!==true)throw Error(id+JSON.stringify(valid))
   fs.writeFileSync(out+id+'-'+theme+'.svg',svg)
   if(dark)cards.push({id,alt,url,width:w===1280?100:w===630?49:23})
 }

 const display=(x,y,text,size,color,a="start")=>`<text x="${x}" y="${y}" fill="${color}" text-anchor="${a}" style="font-family:Hand,cursive" font-size="${size}">${esc(text)}</text>`
 const path=(d,c=accent,w=3)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
 const white='#FAF8FF', lilac='#E4D8FF'
 const bitmap=(src,x,y,w,h)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" href="data:image/png;base64,${src}"/>`
 const cityscape=bitmap(city,0,0,1280,428)+(dark?range(52,i=>anim(rect(20+(i*181)%1240,10+i*67%164,2,2,white,0),i*370,'pulse'))+
 range(3,i=>`<g transform="translate(${445+i*300} ${38+i*78})" opacity=".22">${anim(`<path fill="${lilac}" d="M0 16h22V9h20V4h12V0h23v6h12v6h25v5h23v4H0Z"/>`,i*2600,'cloud')}</g>`)+
 range(48,i=>anim(rect(242+i*113%874,341+i*29%58,4,5,white,0),i*229,'window'))+
 anim(path('M770 94l132 -79',lilac,2),0,'meteor'):'')
 const clip=(h,content)=>`<clipPath id="scene"><rect width="1280" height="${h}" rx="24"/></clipPath><g clip-path="url(#scene)">${content}</g>`


 const face=`<circle cx="110" cy="110" r="114" fill="${white}"/><clipPath id="portrait"><circle cx="110" cy="110" r="110"/></clipPath><g clip-path="url(#portrait)">${bitmap(portrait.toString('base64'),0,0,220,220)}</g>`
 const hero=cityscape+(dark?`<defs><linearGradient id="shade"><stop stop-color="#0D0B14" stop-opacity=".63"/><stop offset=".8" stop-color="#0D0B14" stop-opacity=".01"/></linearGradient></defs>`+rect(0,0,1280,428,'url(#shade)'):'')+
 `<g transform="translate(46 54)">${face}</g>`+
 txt(308,86,'@'+cfg.username,23,dark?lilac:accent)+display(297,168,cfg.name,91,dark?white:fg)+path("M308 182Q530 168 735 181",dark?lilac:accent,2)+txt(308,219,cfg.role,25,dark?white:fg)+txt(308,265,cfg.location,22,dark?lilac:accent)
 await card('header',1280,428,clip(428,hero),cfg.name+' / '+cfg.role+' / '+cfg.location,cfg.links.Portfolio)

 let about=rect(2,2,1276,62,violet[0],20)+range(3,i=>rect(33+i*27,25,14,14,violet[i+2],7))+txt(640,41,'abdulkadir  ~  bash',21,muted,'middle')
 const type=(s,n,t)=>`<g style="animation:typing 12s steps(${n},end) ${t-12000}ms infinite">${s}</g>`
 const period=Math.max(1,rotation.length)*5
 const step=500/period
 about+=`<style>@keyframes projectLine{
   0%{opacity:1;clip-path:inset(0 100% 0 0)}
   ${step*.17}%,${step*.94}%{opacity:1;clip-path:inset(0)}
   ${step}%,100%{opacity:0;clip-path:inset(0)}
 }</style>`
 cfg.about.forEach(([cmd,msg,label],i)=>{
   const y=118+i*57
   about+=txt(34,y,'$',24,accent)+txt(66,y,cmd,23,accent)
   if(cmd==='proje'){
     if(!rotation.length) about+=txt(245,y,'Henüz herkese açık proje yok.',22,muted)
     rotation.forEach(({name,summary},j)=>{
       const size=Math.min(22,1480/(name.length+summary.length+3))
       const content=txt(245,y,name,size,accent)+(summary?txt(245+name.length*size*.605,y,' — '+summary,size):'')+txt(1244,y,`${j+1}/${rotation.length}`,19,muted,'end')
       about+=`<g style="opacity:${j===0?1:0};animation:projectLine ${period}s steps(65,end) ${j*5-period}s infinite">${content}</g>`
     })
   }else{
     about+=type(txt(245,y,msg,22),msg.length,i*370)+txt(1244,y,label,19,muted,'end')
   }
 })
 about+=txt(34,346,'$',24,accent)+`<g style="animation:window 1.1s steps(1) infinite">${rect(65,326,12,24,accent,1)}</g>`
 await card('about',1280,380,about,cfg.about.map(([cmd,msg])=>cmd==='proje'?`${rotation.length} herkese açık proje, 5 saniyede bir değişir.`:msg).join(' '))
 let toolkit=title('03','Teknolojiler')
 const groups=[['Ağ ve güvenlik',0,1,2,3],['Sunucu tarafı',4,5,6,7],['Veri ve araçlar',8,9,10,15],['Ön yüz',11,12,13,14]]
 groups.forEach(([label,...ids],j)=>{
   const x=28+j%2*624,y=83+Math.floor(j/2)*195
   toolkit+=rect(x,y,600,177,violet[0],18)+display(x+24,y+40,label,36,fg)
   ids.forEach((id,k)=>{
     const key=cfg.stack[id],cx=x+75+k*150
     toolkit+=`<g class="tool" tabindex="0" role="img" aria-label="${esc(key)}">${rect(cx-63,y+52,126,114,"transparent",16)}<g style="animation:hop 3.6s ease-in-out ${-id*.31}s infinite">${logo(key,cx-23,y+70,46,accent)}</g>`+display(cx,y+151,key,28,fg,"middle")+`<path d="M${cx-49} ${y+160}q45 -6 98 -1" fill="none" stroke="${violet[2]}" stroke-width="2.5" stroke-dasharray="110" style="animation:inkline 4s ${-id*.3}s infinite"/></g>`
   })
 })
 await card('stack',1280,484,toolkit,cfg.stack.join(', '))
 const counter=(v,x,y,i)=>{
   const frames=range(11,j=>txt(x,y+40*(j-10),Math.round(v*j/10),25,fg,'end'))
   return `<clipPath id="num${i}"><rect x="${x-125}" y="${y-29}" width="130" height="36"/></clipPath><g clip-path="url(#num${i})"><g style="animation:count 12s steps(10,end) ${i*110-12000}ms infinite">${frames}</g></g>`
 }
 const labels=['Commit','PR','Konu','Yıldız','Depo']
 let chart=title('04','GitHub')+badge(630)
 stats.forEach((v,i)=>{
   const y=119+i*56,n=318*Math.log1p(v)/Math.log1p(Math.max(1,...stats))
   chart+=txt(36,y,labels[i],23,muted)+rect(165,y-16,318,12,violet[0],6)+anim(rect(165,y-16,n,12,i? violet[3]:accent,6),i*110,'reveal')+counter(v,593,y,i)
 })
 chart+=txt(36,397,'Son 12 ay: commit, PR, konu',18,muted)+txt(594,397,data.followers+' takipçi',18,accent,'end')
 await card('stats',630,430,chart,(sample?'Örnek veri. ':'')+labels.map((l,i)=>l+' '+stats[i]).join(', '))
 let grid=title('05','Diller')+badge(630)
 grid+=`<circle cx="166" cy="235" r="106" fill="none" stroke="${violet[0]}" stroke-width="36"/>`
 if(shares.length)grid+=txt(166,235,'%'+shares[0].count,44,fg,'middle')+txt(166,268,shares[0].name,Math.min(21,242/shares[0].name.length),accent,'middle')
 shares.forEach(({name,count},i)=>{
   const y=135+i*43
   const arc=Math.max(0,count-.65)
   if(arc)grid+=anim(`<circle cx="166" cy="235" r="106" fill="none" stroke="${colors[i]}" stroke-width="36" pathLength="100" stroke-dasharray="${arc} ${100-arc}" transform="rotate(${(shares[i].end-count)*3.6-90} 166 235)"/>`,i*200,'pop')
   grid+=rect(318,y-15,15,15,colors[i])+txt(345,y,name,Math.min(21,299/name.length))+txt(596,y,'%'+count,21,muted,'end')
 })
 grid+=txt(38,399,'Açık depolarda bayt bazında dağılım',19,muted)
 await card('languages',630,430,grid,(sample?'Örnek veri. ':'')+shares.map(l=>l.name+' %'+l.count).join(', '))
 const total=days.reduce((a,d)=>a+d[1],0)
 let streak=title('06','Katkılarım')+badge(1280)
 const offset=new Date(days[0][0]).getUTCDay()
 const route=[[0,3]], visits=new Map()
 const cols=Math.ceil((days.length+offset)/7)
 for(let col=0;col<cols;col++){
   let row=route.at(-1)[1]
   if(col)route.push([col,row])
   const food=Array.from({length:7},(_,r)=>r).filter(r=>days[col*7+r-offset]?.[1])
   if(!food.length)continue
   if(row-food[0]>food.at(-1)-row)food.reverse()
   for(const r of food){
     while(row!==r){
       row+=Math.sign(r-row)
       route.push([col,row])
     }
     visits.set(col*7+r-offset,route.length-1)
   }
 }
 const tick=0.125, duration=(route.length+23)*tick
 const frames=route.map(([x,y],i)=>`${(100*i*tick/duration).toFixed(3)}%{transform:translate(${39+x*16}px,${131+y*16}px)}`).join('')
 streak+=`<style>@keyframes slither{${frames}100%{transform:translate(${39+(cols-1)*16}px,${131+route.at(-1)[1]*16}px)}}
 @keyframes eat{0%,19%{opacity:.08}35%,100%{opacity:1}}
 @keyframes appear{0%,99%,100%{opacity:0}1%,88%{opacity:1}}</style>`
 let last=-5
 days.forEach(([date,n],i)=>{
   const col=Math.floor((i+offset)/7), x=39+col*16,y=131+(i+offset)%7*16
   if(date.endsWith('-01')&&col-last>=3&&col<50){
     streak+=txt(x,111,new Date(date).toLocaleString('tr-TR',{month:'short',timeZone:'UTC'}),18,muted)
     last=col
   }
   const fill=best.includes(i)?fg:violet[n?Math.min(4,Math.ceil(Math.log2(n+1))):0]
   const cell=rect(x,y,13,13,fill,3)
   streak+=n?`<g style="animation:eat ${duration}s linear ${(visits.get(i)+4)*tick-duration}s infinite">${cell}</g>`:cell
 })
 streak+=range(9,i=>{
   const k=8-i
   const delay=(k+4)*tick-duration
   const segment=k?rect(k*.38,k*.38,13-k*.76,13-k*.76,k>4?violet[3]:accent,4):
     rect(-3,-3,19,19,fg,6)+rect(6,1,4,4,bg,2)+rect(6,8,4,4,bg,2)
   return `<g style="opacity:0;animation:appear ${duration}s linear ${delay}s infinite"><g style="animation:slither ${duration}s linear ${delay}s infinite">${segment}</g></g>`
 })
 streak+=txt(39,295,days[0][0]+'  /  '+days.at(-1)[0],21,muted)+rect(642,278,16,16,fg)+txt(672,294,'En uzun seri',21,muted)
 ;[['Toplam',total,'katkı'],['Güncel',run.length,dates(run)],['Rekor',best.length,dates(best)]].forEach(([s,v,d],i)=>{
   const y=109+78*i
   streak+=txt(931,y,s,23)+txt(1236,y,v+(i===0?'':' gün'),24,accent,'end')+txt(1236,y+28,d,19,muted,'end')
 })
 await card('streak',1280,338,streak,(sample?'Örnek veri. ':'')+total+' katkı, güncel seri '+run.length+' gün, en uzun seri '+best.length+' gün')
 await card('projects',1280,94,display(35,64,'Seçili projeler',49,fg)+path('M470 50H1236',violet[2],2),'Seçili projeler')
 function illustration(name){
   const art=covers[name]||city
   let fx=''
   if(name==='anket-sistemi')fx=range(4,i=>`<g style="animation:reveal 4s ${-i*.55}s infinite">${path(`M${310-i*25} ${110+i*57}l95 10`, '#E4D8FF',6)}</g>`)
   if(name==='url-filter-ai')fx=`<g style="animation:beam 3s linear infinite">${rect(216,154,196,5,white,3)}</g>`
   if(name==='MevzuatAgent')fx=range(12,i=>`<g style="animation:petal 4s ease-in ${-i*.33}s infinite">${rect(22+i*39,24+i*47%130,12,7,"#ffd5fa",5)}</g>`)
   if(name==='Python-Data-Science')fx=`<g style="animation:cloud 2s ease-in-out infinite">${rect(258,128,4,122,"#E4D8FF",2)}</g>`
   return '<clipPath id="cover"><rect x="15" y="15" width="600" height="328" rx="16"/></clipPath><g clip-path="url(#cover)">'+'<g style="animation:cinema 9s ease-in-out infinite">'+bitmap(art,15,-12,600,398)+fx+'</g>'+'</g>'
 }
 for(const [i,[name,description,language,...tags]] of cfg.projects.entries()){
   const lines=['']
   for(const word of description.split(' ')){
     if(lines.at(-1).length+word.length>40)lines.push('')
     lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
   }
   let p=illustration(name)+display(30,400,name,46,fg)
   lines.forEach((s,j)=>p+=txt(34,441+33*j,s,22,muted))
   p+=rect(34,537,17,17,accent,9)+txt(64,553,language,20)
   let x=598
   tags.reverse().forEach((s,j)=>{
     const w=28+12*s.length
     x-=w
     p+=rect(x,522,w,44,violet[0],20)+txt(x+w/2,551,s,19,accent,'middle')
     x-=10
   })
   await card('project-'+i,630,593,p,name+' / '+description,cfg.links.GitHub+'/'+name)
 }
 for(const [key,url] of Object.entries(cfg.links)){
   await card(key.toLowerCase(),300,98,logo(key,40,29,40,accent)+display(98,63,({Portfolio:'Portföy',Email:'E-posta'}[key]||key),39,fg),({Portfolio:'Portföy',Email:'E-posta'}[key]||key),url)
 }
 const ink='#211331'

 const lines=[
   ['dev','Localde çalışıyordu...',15,39,414],
   ['cat','Burada da çalışsın kardeşim.',28,46,535],
   ['dev','Bismillah...',43,61,278],
   ['cat','Neydi hata?',65,97,298],
   ['dev','Kurcalama.',79,98,265]
 ]
 const timing=lines.map(([, ,start,end],i)=>`@keyframes line${i}{0%,${start-1}%,${end+1}%,100%{opacity:0;transform:translateY(6px)}${start}%,${end}%{opacity:1;transform:none}}`).join('')
 function bubble([speaker,msg,,,w],i){
   const tip=speaker==='dev'?366:956,y=speaker==='dev'?8:104,x=tip-w/2
   return `<g style="opacity:${i<2?1:0};animation:line${i} 18s infinite"><path fill="${white}" stroke="${ink}" stroke-width="4" stroke-linejoin="round" d="M${x+25} ${y}h${w-50}q25 0 25 25v30q0 25-25 25H${tip+18}l-16 23-6-23H${x+25}q-25 0-25-25v-30q0-25 25-25Z"/>${display(tip,y+53,msg,40,ink,'middle')}</g>`
 }
 let street=`<style>${timing}
 @keyframes retry{0%,51%,100%{opacity:0}52%,99%{opacity:1}}
 @keyframes result{0%,57%,100%{opacity:0}58%,99%{opacity:1}}
 @keyframes steam{0%{opacity:0;transform:translateY(6px)}45%{opacity:.8}100%{opacity:0;transform:translateY(-16px)}}
 </style><g transform="scale(1 1.09)">${cityscape}</g>`
 street+=bitmap(desk,-50,114,1380,552)
 const terminal=txt(683,248,'$ npm test',31,lilac,'middle')
 const status=(label,color)=>rect(547,263,269,65,'#2C0D4A',6)+txt(681,309,label,38,color,'middle')
 street+=`<g transform="skewY(-2) translate(0 24)">${terminal}${status('FAIL','#FBC2DB')}
 <g style="opacity:0;animation:retry 18s infinite">${status('... ',white)}</g>
 <g style="opacity:0;animation:result 18s infinite">${status('PASS','#B3FFDB')}</g></g>`
 street+=range(2,i=>`<g style="opacity:0;animation:steam 3s ${-i*1.5}s infinite">${path(`M${873+i*12} 359q-9-10 0-18t0-17`,dark?white:accent,3)}</g>`)
 street+=lines.map(bubble).join('')
 street+=rect(0,454,1280,46,bg,0)+txt(640,486,cfg.links.Portfolio.replace('https://',''),21,fg,'middle')
 const caption=lines.map(([speaker,msg],i)=>(i===3?'Test bu kez geçer. ':'')+(speaker==='dev'?'Abdulkadir: ':'Kedi: ')+msg).join(' ')
 await card('footer',1280,500,clip(500,street),caption,cfg.links.Portfolio)
}
const order=['header','portfolio','github','linkedin','email','projects','project-0','project-1','project-2','project-3','about','stack','stats','languages','streak','footer']
cards.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
const rows=[]
for(const c of cards){
 if(!rows.length||rows.at(-1)[0].width!==c.width||rows.at(-1).length*c.width+c.width>100)rows.push([])
 rows.at(-1).push(c)
}
function layout(theme){
 return rows.map(row=>'<p align="center">\n'+row.map(({id,alt,url,width})=>{
   const src=out+id+'-'
   const project=id.startsWith('project-')?cfg.projects[Number(id.slice(8))]:null
   const hint=project?project[0]+' · '+project.slice(2).join(' / ')+' — Depoyu aç':({
     header:'Kişisel sitemi aç',portfolio:'Portföyümü incele',github:'GitHub profilimi aç',linkedin:'LinkedIn profilimi aç',email:'Bana e-posta gönder',stack:cfg.stack.join(' · '),footer:'Kişisel sitemi aç'
   })[id]
   const img=`<img width="${width}%" src="${src}${theme||'light'}.svg" alt="${esc(alt)}"${hint&&!theme?` title="${esc(hint)}"`:''}>`
   if(theme&&id==="stack")return `<object type="image/svg+xml" data="${src}${theme}.svg" aria-label="Teknolojiler">${img}</object>`
   if(theme&&url)return `<a data-size="${width}" style="flex-basis: auto;width:var(--w,${width}%)" href="${esc(url)}">${img}</a>`
   const tag=theme?img:`<picture><source media="(prefers-color-scheme: dark)" srcset="${src}dark.svg">${img}</picture>`
   return url?`<a href="${esc(url)}">${tag}</a>`:tag
 }).join('\n')+'\n</p>').join('\n\n')
}
const readme=layout().replace('</p>',`</p>\n\n<p align="center"><a href="${cfg.pages}">Etkileşimli profili aç ↗</a></p>`)
fs.writeFileSync('README.md',readme+'\n')
fs.mkdirSync('profile/data',{recursive:true})
const html=`<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><base href="../../"><title>${esc(cfg.name)} | Etkileşimli profil</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0d0b14;color:#e4d8ff;font:16px system-ui}body.light{background:#faf8ff;color:#321c58}
main,nav{max-width:880px;margin:auto;padding:0 14px}nav{display:flex;align-items:center;justify-content:space-between;padding-block:16px}button{background:transparent;color:inherit;border:1px solid #9878c6;border-radius:18px;padding:7px 14px;cursor:pointer;font:inherit}
p{display:flex;align-items:start;gap:1.4%;justify-content:center;margin:0 auto 14px}a{color:inherit;display:block;transition:transform .25s,filter .25s;border-radius:15px;min-width:0}a img{width:100%}img,object{display:block;max-width:100%;height:auto}object{width:100%;aspect-ratio:1280/484}
a:is(:hover,:focus-visible,:active){transform:translateY(-6px) scale(1.025);filter:drop-shadow(0 9px 10px #916ad65c) brightness(1.09);z-index:1}
a:focus-visible,button:focus-visible{outline:3px solid #ab83ff}
@media(max-width:600px){p{flex-wrap:wrap;gap:8px}a[data-size="49"],img[width="49%"]{width:100%!important}a[data-size="23"]{width:47%!important}nav{font-size:14px}}
@media(prefers-reduced-motion:reduce){a:is(:hover,:focus-visible,:active){transform:none;transition:none}}
</style>
<nav><a href="${cfg.links.GitHub}">@${cfg.username}</a><button type="button">Tema değiştir</button></nav>
<main>${['dark','light'].map(t=>`<section id="${t}">${layout(t)}</section>`).join('')}</main>
<script>
const button=document.querySelector('button')
function show(light){
 document.body.classList.toggle('light',light)
 document.getElementById('light').hidden=!light
 document.getElementById('dark').hidden=light
 button.textContent=light?'Koyu tema':'Açık tema'
}
show(matchMedia('(prefers-color-scheme: light)').matches)
button.onclick=()=>show(!document.body.classList.contains('light'))
</script></html>`
fs.writeFileSync('profile/data/preview.html',html)
fs.mkdirSync('profile/data/site',{recursive:true})
fs.writeFileSync('profile/data/site/index.html',html.replace('<base href="../../">',''))
fs.cpSync('profile/cards','profile/data/site/profile/cards',{recursive:true})
console.log(cards.length*2+' SVGs validated. '+(sample?'Örnek veri':'GitHub data'))
