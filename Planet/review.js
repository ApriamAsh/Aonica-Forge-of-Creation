// Produce an offline review page without a server or external dependencies.
const fs=require('node:fs')
const path=require('node:path')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const html=read('index.html').replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>'<script>\n'+read(name)+'\n</script>')
fs.writeFileSync(process.argv[2]||'Aonica-Atlas.html',html)
