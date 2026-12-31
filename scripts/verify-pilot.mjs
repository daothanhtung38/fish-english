import {readFileSync} from 'node:fs'
import {get} from 'node:https'
import {strict as assert} from 'node:assert'
const ca=readFileSync('.run/staging/tls/localhost.crt')
function request(path){
 return new Promise((resolve,reject)=>{
 get({hostname:'127.0.0.1',port:Number(process.env.PILOT_PORT||5443),ca,path,timeout:10000},r=>{
   if(r.statusCode!==200) {r.resume();reject(new Error(path+' HTTP '+r.statusCode));return}
   const chunks=[]
   r.on('data',c=>chunks.push(c))
   r.on('end',()=>resolve(Buffer.concat(chunks)))
 }).on('error',reject).on('timeout',function(){this.destroy(new Error('Timeout'))})
 })
}
assert.equal(JSON.parse(await request('/actuator/health')).status,'UP')
assert.match(String(await request('/')), /Fish English/)
assert.ok(JSON.parse(await request('/api/v1/lessons')).items.length)
const sound='coffee-with-a-friend.wav'
assert.deepEqual(await request('/media/'+sound),readFileSync((process.env.PILOT_ROOT||'.run/staging')+'/media/'+sound))
console.log('HTTPS, health, lessons and media OK')
