import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as f from './logic.mjs';

const read = file => JSON.parse(readFileSync(new URL('./'+file+'.json',import.meta.url)));
const review = read('review');
const node = (flow,name) => flow.nodes.find(n=>n.name===name);
const repo = ['owner','repository'].map(k=>node(review,'GitHub').parameters[k].value).join('/');
const event = (name,body) => ({headers:{'x-github-event':name},body:{repository:{full_name:repo},...body}});
const comment = (body,author_association='OWNER') => event('issue_comment',{
  action:'created',issue:{number:18,pull_request:{}},comment:{body,author_association}});
const execute = (flow,name,json) => Function('$json',node(flow,name).parameters.jsCode)(json);

for (const flow of [review]) test(flow.name+' wiring',()=>{
  const names = new Set(flow.nodes.map(n=>n.name));
  assert.equal(names.size,flow.nodes.length);
  const connected = new Set();
  for (const [from,ports] of Object.entries(flow.connections)) {
    assert(names.has(from));
    connected.add(from);
    for(const edge of Object.values(ports).flat(2)) {
      assert(names.has(edge.node)); connected.add(edge.node);
    }
  }
  assert.deepEqual(connected,names);
  for(const n of flow.nodes) if(n.parameters.jsCode) Function(n.parameters.jsCode);
  assert.equal(flow.active,false);
});

test('PR events and commands use distinct models and one durable key',()=>{
  const opened = execute(review,'Event',event('pull_request',{action:'opened',number:18}))[0].json;
  const primary = execute(review,'Event',comment('/make_ai_review'))[0].json;
  const second = execute(review,'Event',comment('/make_other_ai_review'))[0].json;
  assert.deepEqual(primary,opened);
  assert.equal(second.key,primary.key);
  assert.notEqual(second.model,primary.model);
  assert.equal(review.connections.Command.main[0][0].node,'Only new PR');
  assert.equal(node(review,'Only new PR').parameters.operation,'rowNotExists');
  assert.equal(review.connections.Command.main[1][0].node,'PR');
  assert.equal(review.connections.Publish.main[0][0].node,'Remember PR');
});
test('unrelated events and untrusted commands are ignored',()=>{
  for (const data of [comment('/make_ai_review','NONE'),comment('please /make_ai_review'),
    event('issue_comment',{action:'created',issue:{}}),event('pull_request',{action:'synchronize'}),
    event('pull_request',{repository:{full_name:'x/y'},action:'opened',number:18})])
    assert.deepEqual(execute(review,'Event',data),[]);
});
test('one inline comment per hunk including deletion-only anchor',()=>{
  const pr={changed_files:1,head:{sha:'abcd'}};
  const patch='@@ -2,2 +2,2 @@ fn\n context\n-old\n+new\n@@ -12 +11,0 @@\n-removed';
  const blocks=f.hunks([{patch,changes:3,filename:'a.py'}],pr);
  const result=f.assemble([{json:{text:'A'}},{json:{text:'B'}}],blocks,pr,{model:'m'})[0].json;
  assert.equal(result.commit_id,'abcd');
  assert.deepEqual(result.comments.map(c=>[c.line,c.side,c.body]),[[3,'RIGHT','A'],[12,'LEFT','B']]);
  assert.throws(()=>f.assemble([],blocks,pr,{}));
  assert.throws(()=>f.hunks([{patch,changes:4}],pr));
  assert.throws(()=>f.hunks([],pr));
});
