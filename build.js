import {readFileSync,writeFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'

// Embed the compiled local module graph so file:// needs no server.
function inline(file){
  return readFileSync(file,'utf8').replace(/from "(\.\.?\/[^"]+\.js)"/g,(_,path)=>{
    const source=inline(resolve(dirname(file),path))
    return 'from "data:text/javascript;base64,'+Buffer.from(source).toString('base64')+'"'
  })
}
for(const [page,entry] of [['index','ui'],['sandboxes','sandboxes'],['grow','grow/ui'],['pump','pump/ui'],['bed','bed/ui'],['day','day/ui'],['skill','skill/ui'],['land','land/ui'],['money','money/ui'],['food','food/ui'],['winter','winter/ui']]){
  const template=readFileSync(page+'.template.html','utf8')
  writeFileSync('dist/'+page+'.html',template.replace('/* app */',()=>inline('dist/'+entry+'.js')))
}
