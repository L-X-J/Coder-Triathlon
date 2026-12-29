// node artwork/west-lake-dem.mjs path/to/N30E120.hgt.gz
// Bake only the resampled terrain. Runtime road and building clearances follow
// the game's own map, without writing any road data back into this file.
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const source=await readFile(process.argv[2])
if(createHash('sha256').update(source).digest('hex')!=='039632d32f2365ca52edae7fac45381e087ce2cd5383a5f4dac8af189aca76d6')throw Error('Expected pinned N30E120.hgt.gz')
const grid=gunzipSync(source)
const sample=(i,j)=>grid.readInt16BE(2*(j*3601+i))
const span=320
const target=Buffer.alloc(span*span*2)
for(let j=0;j<span;j++)for(let i=0;i<span;i++){
  const x=i*32-3648,z=j*32+3104
  const u=(.1+x/96200)*3600,v=(.69+z/110900)*3600
  const a=Math.floor(u),b=Math.floor(v),s=u-a,t=v-b
  const ll=sample(a,b)*(1-s)+sample(a+1,b)*s
  const ul=sample(a,b+1)*(1-s)+sample(a+1,b+1)*s
  const elevation=ll*(1-t)+ul*t
  if(elevation< -1000)throw Error('Invalid DEM sample')
  target.writeInt16LE(Math.round(elevation*10),2*(j*span+i))
}
await writeFile('src/scene/materials/west_lake.dem',target)
