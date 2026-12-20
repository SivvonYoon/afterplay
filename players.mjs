import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

// This ID follows the public source repository across renames. The only writer
// runs on that repository's trusted default branch. Forks can only read it.
export const sourceId=1504376275;
const base='https://api.github.com/repositories/';
const ledger=new URL('./players.json',import.meta.url);
const valid=n=>Number.isSafeInteger(n)&&n>0;
export function accountKey(id){
  if(!valid(id))throw Error('A numeric GitHub account ID is required');
  return createHash('sha256').update('afterplay/fork/v1/'+id).digest('hex');
}
export function checked(keys){
  if(!Array.isArray(keys)||!keys.length||keys.some(k=>typeof k!=='string'||!/^[a-f0-9]{64}$/.test(k))||
     new Set(keys).size!==keys.length)throw Error('Invalid player register');
  return keys;
}
export function appendPlayers(keys,forks){
  const result=new Set(checked(keys));
  const ordered=forks.filter(f=>f.fork===true&&f.private===false&&f.owner?.type==='User');
  for(const f of ordered)if(!valid(f.id)||!valid(f.owner.id)||!Number.isFinite(Date.parse(f.created_at)))
    throw Error('Incomplete public fork data');
  ordered.sort((a,b)=>Date.parse(a.created_at)-Date.parse(b.created_at)||a.id-b.id);
  for(const f of ordered)result.add(accountKey(f.owner.id));
  return [...result];
}
export function numberFor(keys,id){
  // 000 is a preview for a copy outside the public fork network.
  return String(checked(keys).indexOf(accountKey(id))+1).padStart(3,'0');
}
async function get(request,url){
  const response=await request(url,{redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{Accept:'application/vnd.github+json','User-Agent':'afterplay-players'}});
  if(!response.ok)throw Error('Public player lookup failed');
  return response.json();
}
export async function publicForks(request){
  const pending=[sourceId],visited=new Set(),forks=[];
  // Include forks of forks without fetching any files or running fork code.
  for(const id of pending){
    if(visited.has(id))continue;
    visited.add(id);
    for(let page=1;;page++){
      const rows=await get(request,base+id+'/forks?sort=oldest&per_page=100&page='+page);
      if(!Array.isArray(rows))throw Error('Invalid fork response');
      for(const row of rows){
        if(!valid(row.id)||row.private!==false||row.fork!==true)throw Error('Unexpected fork visibility');
        if(row.forks_count>0)pending.push(row.id);
        forks.push(row);
      }
      if(rows.length<100)break;
    }
  }
  return forks;
}
export async function sequenceNumber(id,request){
  const file=await get(request,base+sourceId+'/contents/players.json');
  if(file.encoding!=='base64'||file.type!=='file')throw Error('Invalid public player register');
  const keys=checked(JSON.parse(Buffer.from(file.content,'base64').toString('utf8')));
  const number=numberFor(keys,id);
  if(number!=='000')return number;
  // A new fork can render before the root job has committed its reservation.
  return numberFor(appendPlayers(keys,await publicForks(request)),id);
}

export async function register(request,keys){
  const root=await get(request,base+sourceId);
  if(root.id!==sourceId||root.private!==false||root.fork!==false||root.owner?.type!=='User'||
     accountKey(root.owner.id)!==checked(keys)[0])throw Error('Unexpected source repository');
  return appendPlayers(keys,await publicForks(request));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.env.GITHUB_REPOSITORY_ID!==String(sourceId)||process.env.GITHUB_ACTIONS!=='true')
    throw Error('Only the source repository can register players');
  const request=(url,opts)=>fetch(url,{...opts,headers:{...opts.headers,
    Authorization:'Bearer '+process.env.AFTERPLAY_PUBLIC_TOKEN}});
  const keys=checked(JSON.parse(readFileSync(ledger,'utf8')));
  const next=await register(request,keys);
  if(next.length!==keys.length)writeFileSync(ledger,JSON.stringify(next,null,2)+'\n');
}
