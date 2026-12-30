import {existsSync,readFileSync,writeFileSync,cpSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {join,dirname,extname,normalize} from 'node:path'
import {gzipSync} from 'node:zlib'

// No run-time downloads or package installation. Assemble this project's named
// ES imports in dependency order, keeping each module in its own scope.
const types={'.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8',
 '.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff':'font/woff','.txt':'text/plain'}
const files={}
function include(path) {
 const type=types[extname(path)]
 if(!type)return
 const raw=readFileSync(path), gz=gzipSync(raw,{level:9})
 const compress=gz.length<raw.length*.95
 files['/'+path.replaceAll('\\','/')]=[type,compress,(compress?gz:raw).toString('base64')]
}
for(const dir of ['arcade','css','data','icons','js']){
 for(const item of readdirSync(dir,{recursive:true}))include(join(dir,item))
}
for(const path of ['index.html','classic.html','invitacion.html','amigo-secreto.html','texto-qr.html','sw.js','manifest.json'])include(path)

const modules=new Map()
let code='const modules=Object.create(null);\n'
function bundle(path){
 if(modules.has(path))return modules.get(path)
 const key='modules['+modules.size+']'
 modules.set(path,key)
 if(path==='hosting/assets.generated.mjs'){
   code+=key+'={files:'+JSON.stringify(files)+'};\n'
   return key
 }
 const exports=[]
 const text=readFileSync(path,'utf8').replace(/^import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"];?/gm,
    (_,items,source)=>'const {'+items+'}='+bundle(normalize(join(dirname(path),source)).replaceAll('\\','/'))+';')
    .replace(/^export (const|(?:async )?function) (\w+)/gm,(_,kind,name)=>{exports.push(name);return kind+' '+name})
 if(path==='hosting/worker.mjs')code+=text
 else code+=key+'=(()=>{\n'+text+'\nreturn {'+exports.join(',')+'};})();\n'
 return key
}
bundle('hosting/worker.mjs')
rmSync('dist',{recursive:true,force:true})
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
writeFileSync('dist/server/index.js',code)
if(existsSync('.openai/hosting.json'))cpSync('.openai/hosting.json','dist/.openai/hosting.json')
for(const path of ['audio','music'])cpSync(path,'dist/client/'+path,{recursive:true,filter:f=>!f.endsWith('.txt')})
console.log(Object.keys(files).length+' recursos · Worker de '+Math.round(gzipSync(code).length/1024)+' KiB comprimido')

