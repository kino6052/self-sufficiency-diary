import {readFileSync,writeFileSync} from 'node:fs'
const core = readFileSync('dist/diary.js').toString('base64')
const ui = readFileSync('dist/ui.js','utf8').replace('./diary.js','data:text/javascript;base64,'+core)
writeFileSync('dist/index.html',readFileSync('index.template.html','utf8').replace('/* app */',()=>ui))
