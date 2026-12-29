import {readFileSync,writeFileSync} from 'node:fs'
import {initWasm,Resvg} from '@resvg/resvg-wasm'

await initWasm(readFileSync(new URL(import.meta.resolve('@resvg/resvg-wasm/index_bg.wasm'))))
const svg=readFileSync(new URL('../design/icon.svg',import.meta.url),'utf8')

// The OS supplies its own corner mask for iOS and maskable icons.
const rounded=svg.replace('<rect width="512"','<rect rx="115" width="512"')
// The appearance controls use the same geometric mark as the trailer.
const mark=svg.match(/<path id="company-mark" [^>]+\/>/)?.[0]
if(!mark)throw Error('Missing company mark')
writeFileSync(new URL('../design/company-mark.svg',import.meta.url),
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26">'+mark+'</svg>\n')
// Keep the sign within the central 80% diameter safe circle.
const maskable=svg.replace('<g id="symbol">','<g transform="translate(256 256) scale(.78) translate(-256 -256)">')
if(rounded===svg||maskable===svg)throw Error('Missing icon background or symbol')

for(const [name,size,art] of [
  ['apple-touch-icon',180,svg],
  ['icon-192',192,rounded],
  ['icon-512',512,rounded],
  ['maskable-512',512,maskable]
]){
  const renderer=new Resvg(art,{fitTo:{mode:'width',value:size}})
  const image=renderer.render()
  writeFileSync(new URL('../public/'+name+'.png',import.meta.url),image.asPng())
  image.free()
  renderer.free()
}
