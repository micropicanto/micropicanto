// From the repo root: node scripts/render.mjs [--refresh]
// Requires only Node.js 20+. The default build is offline and reproducible.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { refresh } from './stats.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const write = (path, data) => writeFileSync(new URL(path, import.meta.url), data)
const update = process.argv.includes('--refresh')
const stats = update ? await refresh() : JSON.parse(read('stats.json'))
const portrait = read('portrait.txt').trimEnd().split(/\r?\n/)
const icons = read('icons.svg').replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')
const total = data => data.reduce((a,b) => a + b, 0)
const commits = total(stats.hours)
if (commits !== total(stats.days) || commits !== total(Object.values(stats.daily))) {
  throw Error('Inconsistent commit counts')
}
const date = new Date(stats.asOf + 'T00:00:00Z')
const shortDate = (d, year = false) => d.toLocaleDateString('en-GB',
  { day:'numeric', month:'short', year:year?'numeric':undefined, timeZone:'UTC' })
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const round = n => Math.round(n * 100) / 100
const line = (x,y,x2,y2,color,more='') =>
  '<path d="M'+round(x)+' '+round(y)+'L'+round(x2)+' '+round(y2)+'" stroke="'+color+'" '+more+'/>'
const rect = (x,y,w,h,color,r=0) =>
  '<rect x="'+round(x)+'" y="'+round(y)+'" width="'+round(w)+'" height="'+round(h)+'" rx="'+r+'" fill="'+color+'"/>'
const text = (x,y,value,size,color,anchor='start',more='') =>
  '<text x="'+round(x)+'" y="'+round(y)+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+anchor+'" '+more+'>'+esc(value)+'</text>'

function svg(w,h,title,desc,background,font,content) {
  return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="title desc" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">\n'+
    '<title id="title">'+esc(title)+'</title>\n<desc id="desc">'+esc(desc)+'</desc>\n'+
    rect(0,0,w,h,background,15)+'\n<g font-family="'+font+'">\n'+content+'\n</g>\n</svg>\n'
}

const groups = [
  [
    ['Name','Muhammed Nihal Parakkallil'],
    ['Location','Kerala, India'],
    ['Education','B.Tech CSE, MEA Engineering College'],
    ['OS','Windows 11, Kali Linux, Linux Mint'],
    ['Focus','Security operations, incident response']
  ],
  [
    ['Languages.Code','Python, C++, Java, Bash'],
    ['Languages.Web','JavaScript, TypeScript, HTML, CSS'],
    ['Languages.Data','SQL, PL/SQL'],
    ['Languages.Spoken','Malayalam, English']
  ],
  [
    ['Interests','Ethical hacking, network security'],
    ['Hobbies','Boxing, cinema']
  ],
  [
    ['Frontend','React, Vite'],
    ['Backend','FastAPI, Flask, LangGraph'],
    ['Databases','PostgreSQL, SQLite'],
    ['Security','Wazuh, MITRE ATT&CK, Defender XDR'],
    ['Cloud','Google Cloud, Vercel'],
    ['Tools','Git, GitHub, VMware, VirtualBox']
  ]
]
const mono = "Consolas, 'Liberation Mono', 'DejaVu Sans Mono', monospace"
const amber = '#efb678', ice = '#b8daf6', pale = '#d6dee7', mint = '#62da92'
function asciiRow(row, i, x, y, pitch, step) {
  // Shade by character density. Keep runs together so spacing survives font substitution.
  const palette = ['#566372','#8695a6','#b3bfce','#dbe4ed','#f0f5fb']
  const shade = ch => {
    if ('.:,~_+-'.includes(ch)) return 0
    if ("rixj|/'!;tzly".includes(ch)) return 1
    if ('bhq92mpwad4ko'.includes(ch)) return 2
    return '@#%&'.includes(ch) ? 4 : 3
  }
  const spans = []
  for (const ch of row) {
    const previous = spans.at(-1)
    const tone = ch===' ' ? previous?.tone ?? 0 : shade(ch)
    if (previous?.tone === tone) previous.chars += ch
    else spans.push({tone,chars:ch})
  }
  const glyphs = spans.map(r=>'<tspan fill="'+palette[r.tone]+'">'+esc(r.chars)+'</tspan>').join('')
  return '<text x="'+x+'" y="'+round(y+(i+1)*step)+'" font-size="'+round(pitch/0.602)+
    '" xml:space="preserve" style="white-space:pre" textLength="'+round(row.length*pitch)+
    '" lengthAdjust="spacingAndGlyphs">'+glyphs+'</text>'
}

function banner(phone) {
  const width = phone ? 458 : 930
  const right = width - (phone ? 16 : 22)
  const left = phone ? 16 : 369
  const indent = left + (phone ? 9 : 15)
  const font = phone ? 14.5 : 16
  const pitch = font * 0.602
  const leading = phone ? 20 : 19.8
  let y = phone ? 272 : 30
  const parts = [
    '<style>@keyframes blink{50%{opacity:0.14}}@media (prefers-reduced-motion:no-preference){.cursor{animation:blink 1.25s steps(1,end) infinite}}</style>'
  ]
  function heading(label, end='') {
    const start = left + label.length*pitch + 13
    const stop = right - (end ? end.length*(font-2)*0.61+14 : 0)
    parts.push(text(left,y,label,font,pale,'start','font-weight="bold"'))
    if (stop > start) parts.push(line(start,y-5,stop,y-5,'#75828f'))
    if (end) parts.push(text(right,y,end,font-2,'#a2b0be','end'))
    y+=leading
  }
  function entry(label,value,a=indent,b=right,color=ice){
    const start = a + label.length*pitch + 8
    const finish = b - value.length*pitch - 8
    if (finish < start) throw Error('Row too long: '+label+' '+value)
    parts.push(text(a,y,label,font,amber))
    parts.push(line(start,y-2.9,finish,y-2.9,'#64717d','stroke-linecap="round" stroke-width="1.9" stroke-dasharray=".1 '+round(pitch-.1)+'"'))
    parts.push(text(b,y,value,font,color,'end'))
  }
  const login='nihal@micropicanto'
  parts.push(text(left,y,login,font,pale,'start','font-weight="bold"'))
  parts.push('<g class="cursor">'+rect(left+login.length*pitch+5,y-font*.83,pitch-1,font,mint,0.6)+'</g>')
  parts.push(line(left+(login.length+1)*pitch+17,y-5,right,y-5,'#75828f'))
  y+=leading
  groups.forEach((rows,index) => {
    if (index) y += phone ? 12 : 13
    if (index===3) heading('- Tech stack')
    for (const [key,val] of rows) {
      if (phone && key==='Education') {
        entry('Degree','B.Tech CSE')
        y+=leading
        entry('College','MEA Engineering College')
      } else if (phone && key==='Languages.Web') {
        entry('Web',val)
      } else if (phone && key==='Focus') {
        entry('Focus','SOC triage, incident response')
      } else entry(phone ? key.replace('Languages.', '') : key,val)
      y+=leading
    }
  })
  y+=phone ? 12 : 13
  heading('- GitHub stats','Public · '+shortDate(date,true))
  const mid = (indent + right) / 2
  for (const [a,b,c,d] of [['Repos',stats.repos,'Stars',stats.stars],
                            ['Commits',commits,'Active days',Object.keys(stats.daily).length]]) {
    entry(a,String(b),indent,mid-20,a==='Commits'?mint:ice)
    parts.push(text(mid,y,'|',font,'#87929d','middle'))
    entry(c,String(d),mid+18,right)
    y+=leading
  }
  const height = Math.round(y+2)
  const artWidth = phone?243:338, artHeight=phone?228:height-55
  const x = phone ? (width-artWidth)/2 : 13
  const start = phone?12:21
  const columns = Math.max(...portrait.map(s=>s.length))
  // One monospace row per line keeps the silhouette aligned across platforms.
  parts.push('<g aria-hidden="true" font-weight="bold">')
  portrait.forEach((row,i)=>parts.push(asciiRow(row,i,x,start,artWidth/columns,artHeight/portrait.length)))
  parts.push('</g>')
  return svg(width,height,'Muhammed Nihal Parakkallil · @micropicanto',
    groups.flat().map(item=>item.join(' · ')).join('. ')+'. '+stats.repos+' public repositories and '+commits+' commits.',
    '#1b2027',mono,parts.join('\n'))
}

mkdirSync(new URL('../assets/', import.meta.url), {recursive:true})
for (const mobile of [false,true]) write('../assets/banner'+(mobile?'-mobile':'')+'.svg',banner(mobile))

const blue = '#58a6ff', grey = '#a9b6c5', muted = '#8d9bac'
const sans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Liberation Sans', sans-serif"
const symbols = {
  clock:'<circle cx="10" cy="10" r="8.3"/><path d="M10 5v5l3.7 2.2"/>',
  chart:'<path d="M2 2v16h16M6 14V9m5 5V4m5 10V7"/>',
  tools:'<path d="m6 5-5 5 5 5m8-10 5 5-5 5M12 2 8 18"/>',
  calendar:'<rect x="2" y="3.7" width="16" height="14.8" rx="2"/><path d="M2 8h16M6 1v5m8-5v5M6 12h2m4 0h2M6 15h2"/>',
  code:'<path d="M10 1.6a8.4 8.4 0 1 0 8.4 8.4H10zM13 1.6V7h5.4A8.4 8.4 0 0 0 13 1.6Z"/>'
}
function header(icon,label,y,note=''){
  return '<g transform="translate(0 '+(y-16)+')" fill="none" stroke="'+grey+
    '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">'+symbols[icon]+'</g>'+
    text(29,y,label,18,blue,'start','font-weight="600"')+text(420,y,note,13.5,grey,'end')
}

function bars(data,labels,base,height,barWidth) {
  const step=420/data.length, max=Math.max(...data,1)
  const items=[]
  for (const f of [0.5,1]) items.push(line(0,base-height*f,420,base-height*f,'#212830','stroke-dasharray="3 5"'))
  items.push(line(0,base+.5,420,base+.5,'#303842'))
  data.forEach((count,i)=>{
    const mid=step*(i+0.5)
    const h=Math.max(2,height*count/max)
    if (count) {
      const color=count===max?'#57d479':'#35a85b'
      items.push(rect(mid-barWidth/2,base-h,barWidth,h,color,Math.min(4,h/2)))
      items.push(text(mid,base-h-6,count,data.length>7?12.5:14,grey,'middle'))
    }
    items.push(text(mid,base+17,labels[i],data.length>7?11.8:14,muted,'middle'))
  })
  return items.join('\n')
}

function calendar() {
  const blocks=[]
  const step=86400000, weeks=8
  const start = new Date(date.getTime()-((date.getUTCDay()+6)%7 + 7*(weeks-1))*step)
  const colors = [
    ['#ced8e2','#647787','#869aab'], ['#96e895','#2d843d','#58ae65'],
    ['#5ad468','#157032','#289847'], ['#30b755','#0a5328','#1b7739'],
    ['#13903f','#003a20','#0d672a']
  ]
  const size=25.8, depth=10.1
  const diamond=(x,y,dx,dy) => 'M'+round(x)+' '+round(y)+'l'+dx+' '+dy+' -'+dx+' '+dy+' -'+dx+' -'+dy+'z'
  for (let col=0;col<weeks;col++) {
    for (let row=0;row<7;row++) {
      const current = new Date(start.getTime()+(7*col+row)*step)
      if (current>date) continue
      const key = current.toISOString().slice(0,10)
      const n=stats.daily[key]||0
      const tier = n===0?0:n<3?1:n<5?2:n<7?3:4
      const [top, shadow, light]=colors[tier]
      const height=3+Math.min(n*5.15, 29+(col+row)*depth)
      const x=210+(col-row-0.5)*size, y=68+(col+row)*depth-height
      const a=round(size-0.5), b=round(depth-0.2)
      const side=(sign,fill)=>'<path fill="'+fill+'" d="M'+round(x)+' '+round(y+2*b-.2)+
        'l'+round(sign*a)+' -'+round(b)+'v'+round(height+.2)+'l'+round(-sign*a)+' '+round(b)+'z"/>'
      blocks.push('<g><title>'+key+' · '+n+' commits</title>'+side(-1,shadow)+side(1,light)+
        '<path fill="'+top+'" d="'+diamond(x,y,a,round(b))+'"/></g>')
    }
  }
  blocks.push(text(0,243,shortDate(start)+' – '+shortDate(date,true),14,grey))
  blocks.push(text(264,243,'Less',13.5,grey,'end'))
  colors.forEach(([color],i)=>blocks.push(rect(276+i*20,231,15,15,color,3)))
  blocks.push(text(420,243,'More',13.5,grey,'end'))
  return blocks.join('\n')
}

function languages(){
  const colors={Python:'#66b9e8',TypeScript:'#3861b9',JavaScript:'#f1e05a',CSS:'#aa72d6',
    Java:'#e88237',HTML:'#f06443',SQL:'#66d4d2',Shell:'#8ade74','C++':'#ed6496',Other:'#8d96a0'}
  const list=Object.entries(stats.bytes).sort((a,b)=>b[1]-a[1])
  if (list.length>8) list.push(['Other',total(list.splice(7).map(([,b])=>b))])
  const size=total(Object.values(stats.bytes))
  const segments=['<defs><clipPath id="strip"><rect x="0" y="302" width="420" height="11" rx="5.5"/></clipPath></defs>']
  let start=0
  list.forEach(([language,bytes],i)=>{
    const width=bytes/size*420
    const labelX=i<4?6:229
    const y=341+23.5*(i%4)
    const color=colors[language]||['#f291af','#a1ec83','#fcb45c','#ca93fb'][i%4]
    segments.push('<g clip-path="url(#strip)">'+rect(start,302,width+.12,11,color)+'</g>')
    start+=width
    const percent=bytes/size*100
    segments.push('<circle cx="'+labelX+'" cy="'+(y-5)+'" r="4.7" fill="'+color+'"/>')
    segments.push(text(labelX+14,y,language,15,pale))
    segments.push(text(labelX+184,y,percent<0.05?'<0.1%':percent.toFixed(1)+'%',14.5,grey,'end'))
  })
  return segments.join('\n')
}

function activity(phone){
  const left=[
    header('clock','Commits by hour',30,'IST · UTC+5:30'),
    bars(stats.hours,stats.hours.map((_,h)=>String(h).padStart(2,'0')),131,75,10),
    header('chart','Commits by weekday',185,commits+' commits'),
    bars(stats.days,['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],279,66,18),
    header('tools','Languages & tools',334),
    '<g transform="translate(0 350)">'+icons+'</g>'
  ]
  const right=[
    header('calendar','Commit calendar',30,'Last 8 weeks'),calendar(),
    header('code','Source languages',286,'By file size'),languages()
  ]
  const desc='Public commits by local time in India and language shares by project file size. '+
    'Weekday totals from Sunday to Saturday: '+stats.days.join(', ')+'. '+
    'Source files in bytes: '+Object.entries(stats.bytes).map(([k,v])=>k+' '+v).join(', ')+'.'
  const column=(x,y,items)=>'<g transform="translate('+x+' '+y+')">\n'+items.join('\n')+'\n</g>'
  return svg(phone?458:930,phone?875:441,'Public GitHub activity · '+shortDate(date,true),desc,
    '#0d1117',sans,column(phone?19:24,0,left)+'\n'+column(phone?19:486,phone?434:0,right))
}
for (const mobile of [false,true]) write('../assets/activity'+(mobile?'-mobile':'')+'.svg',activity(mobile))
if (update) write('stats.json', JSON.stringify(stats,null,2)+'\n')
