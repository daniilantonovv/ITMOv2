import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as f from './logic.mjs';

const read = file => JSON.parse(readFileSync(new URL('../practice_07.'+file+'.json',import.meta.url)));
const review = read('1/review'), issues = read('2/issues'), classifier = read('2/classifier'), weekly = read('2/weekly');
const node = (flow,name) => flow.nodes.find(n=>n.name===name);
const repo = ['owner','repository'].map(k=>node(review,'GitHub').parameters[k].value).join('/');
const event = (name,body) => ({headers:{'x-github-event':name},body:{repository:{full_name:repo},...body}});
const comment = (body,author_association='OWNER') => event('issue_comment',{
  action:'created',issue:{number:18,pull_request:{}},comment:{body,author_association}});
const execute = (flow,name,json) => Function('$json',node(flow,name).parameters.jsCode)(json);

for (const flow of [review,issues,classifier,weekly,read('2/optional-fix')]) test(flow.name+' wiring',()=>{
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
test('issue opened, first contributor and confidence boundary',()=>{
  const payload=event('issues',{action:'opened',issue:{number:2,title:'x',author_association:'NONE'}});
  const issue=execute(issues,'Event',payload)[0].json;
  assert.equal(issue.body,'');
  for(const type of ['bug','task','feature']) {
    const normalized=execute(classifier,'Normalize',{type,confidence:.8})[0].json;
    assert.deepEqual(f.route(normalized,issue)[0].json.labels,[type,'first-time-contributor']);
  }
  payload.body.action='edited';
  assert.deepEqual(execute(issues,'Event',payload),[]);
});
test('invalid, uncertain or missing output escalates',()=>{
  for(const output of [{type:'bug',confidence:.79},{type:'task',confidence:1.1},{type:'other',confidence:1},
    {type:'bug',confidence:'1'},{}]) {
    const result=execute(classifier,'Normalize',{output})[0].json;
    assert.equal(f.route(result,{})[0].json.label,'needs-triage');
  }
});
test('weekly totals count unique issues and flag truncated pages',()=>{
  const a={id:1,user:{login:'u'},labels:[{name:'bug'},{name:'task'}]};
  const page={items:[a],total_count:1};
  const stats=f.weekly([page,page],{})[0].json;
  assert.equal(stats.total,1);
  assert.equal(stats.authors.u,1);
  assert.equal(stats.types.bug,1);
  assert.throws(()=>f.weekly([{...page,incomplete_results:true}],{}));
  assert.throws(()=>f.weekly([{...page,total_count:101}],{}));
  assert.equal(weekly.nodes.filter(n=>n.type.endsWith('httpRequest')).length,4);
  assert.equal(node(weekly,'Monday').parameters.rule.interval[0].expression,'0 9 * * MON');
});
test('delta includes disappearing authors, first week has no baseline, HTML escapes text',()=>{
  const current={types:{bug:2},authors:{a:2},total:2};
  const row={snapshot:JSON.stringify({types:{bug:1},authors:{b:1},total:1})};
  const diff=f.compare(current,row)[0].json;
  assert.deepEqual(diff.delta,{types:{bug:1},authors:{a:2,b:-1},total:1});
  assert.equal(f.compare(current,{})[0].json.delta.total,null);
  const html=f.mail(diff,'<img>')[0].json.html;
  assert.match(html,/&lt;img&gt;/);
  assert.match(html,/AI-комментарий недели/);
});

test('optional sandbox fix accepts only the expected source and reviewed SHA',()=>{
  const original='def average(prices):\n    return sum(prices) / len(prices)\n';
  const file={type:'file',path:'demo/average.py',content:Buffer.from(original).toString('base64')};
  assert.match(f.fixFile(file)[0].json.after,/if prices else 0/);
  assert.throws(()=>f.fixFile({...file,path:'app/main.py'}));
  const pr={number:1,head:{sha:'a'},base:{ref:'main'},state:'open'};
  const commit={commit:{sha:'a'}};
  assert.equal(f.approve({text:'APPROVE'},pr,commit).length,1);
  assert.equal(f.approve({text:'REJECT'},pr,commit).length,0);
  assert.equal(f.approve({text:'APPROVE'},pr,{commit:{sha:'b'}}).length,0);
});

test('welcome only for confident first reports, estimates complexity separately',()=>{
  const decide=(title,confidence,first=true)=>f.route({type:'task',confidence},{title,first,body:''})[0].json;
  assert.equal(decide('README',1).complexity,'S');
  assert.equal(decide('Миграция БД',.9).complexity,'L');
  assert.equal(decide('Миграция БД',.9).welcome,true);
  assert.equal(decide('New form',1,false).welcome,false);
  assert.equal(decide('?',.3).welcome,false);
  assert.equal(decide('?',.3).complexity,'unknown');
});

test('weekly AI input distinguishes the previous count from an equal-sized increase',()=>{
  const current={types:{bug:1,task:1,feature:1,'needs-triage':1},authors:{demo:4},total:4};
  const previous={types:{bug:0,task:0,feature:0,'needs-triage':0},authors:{},total:0};
  const diff=f.compare(current,{snapshot:JSON.stringify(previous)})[0].json;
  assert.match(diff.facts,/Total: increased from 0 to 4/);
  assert.match(diff.facts,/bug: increased from 0 to 1/);
  assert.doesNotMatch(diff.facts,/simulated/);
  assert.match(f.compare(current,{} )[0].json.facts,/no prior baseline/);
  assert.match(f.compare(previous,{snapshot:JSON.stringify({...current,synthetic:true})})[0].json.facts,/decreased from 4 to 0.*simulated/);
  assert.match(node(weekly,'Summary').parameters.text,/\$json.facts/);
});
