import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {accountKey,appendPlayers,numberFor,register,sequenceNumber,sourceId} from '../players.mjs';
import {playerNumber} from '../index.mjs';

const first=[accountKey(101)];
const fork=(id,user=id,type='User',time='2026-12-21T00:00:00Z')=>({
  id,owner:{type,id:user},fork:true,private:false,created_at:time
});
const file=keys=>Response.json({encoding:'base64',type:'file',content:Buffer.from(JSON.stringify(keys)).toString('base64')});
test('001 is reserved. Older public personal forks win, including deterministic ties',()=>{
  const keys=appendPlayers(first,[fork(3),fork(8,8,'User','2026-12-20T23:10:00Z'),fork(2),fork(1,1,'Organization'),fork(9,2)]);
  assert.deepEqual(keys,[101,8,2,3].map(accountKey));
  assert.equal(numberFor(keys,101),'001');assert.equal(numberFor(keys,8),'002');
  assert.equal(numberFor(keys,2),'003');assert.equal(numberFor(keys,3),'004');
  assert.equal(numberFor(keys,1),'000');
  assert.throws(()=>appendPlayers([],[]));
  assert.throws(()=>appendPlayers([...keys,keys[0]],[]));
  assert.throws(()=>appendPlayers(first,[fork(7,NaN)]));
});
test('deletion, return and rename do not recycle an account number. The sequence grows past 999',async()=>{
  const keys=appendPlayers(first,[fork(2),fork(3)]);
  const after=appendPlayers(keys,[fork(3),fork(9)]);
  assert.equal(numberFor(after,3),'003');assert.equal(numberFor(after,9),'004');
  assert.deepEqual(appendPlayers(after,[fork(55,2)]),after);
  const request=async url=>url.endsWith('/users/new-name')?Response.json({id:2,login:'new-name'}):file(after);
  assert.equal(await playerNumber({login:'new-name'},request),'002');
  const thousand=Array.from({length:1000},(_,i)=>accountKey(i+1));
  assert.equal(numberFor(thousand,1000),'1000');
});
test('registry includes multiple pages and downstream forks. A fork can preview while registration runs',async()=>{
  const request=async url=>{
    const path=new URL(url),q=path.searchParams;
    if(path.pathname==='/repositories/'+sourceId)return Response.json({id:sourceId,private:false,fork:false,owner:{id:101,type:'User'}});
    if(path.pathname.endsWith('players.json'))return file(first);
    assert.equal(q.get('sort'),'oldest');
    if(path.pathname==='/repositories/201/forks')return Response.json([fork(400)]);
    assert.equal(path.pathname,'/repositories/'+sourceId+'/forks');
    return Response.json(q.get('page')==='1'?Array.from({length:100},(_,i)=>({...fork(201+i),forks_count:i===0?1:0})):[fork(301)]);
  };
  const keys=await register(request,first);
  assert.equal(keys.length,103);
  assert.equal(numberFor(keys,400),'103');
  assert.equal(await sequenceNumber(400,request),'103');
  assert.equal(await sequenceNumber(999,request),'000');
  await assert.rejects(sequenceNumber(301,async()=>({ok:false})));
  await assert.rejects(register(request,[accountKey(5)]));
});
test('only the trusted source updates the register and no fork event gets a private statistics credential',()=>{
  const yml=readFileSync(new URL('../.github/workflows/refresh.yml',import.meta.url),'utf8');
  assert.ok(yml.includes('github.event.repository.id == '+sourceId));
  assert.match(yml,/Render the selected statistics\s+if: github.event_name != 'fork'/);
  assert.doesNotMatch(yml,/pull_request_target|github\.event\.forkee/);
  const keys=JSON.parse(readFileSync(new URL('../players.json',import.meta.url),'utf8'));
  assert.ok(keys.length&&keys.every(s=>/^[a-f0-9]{64}$/.test(s)));
});
