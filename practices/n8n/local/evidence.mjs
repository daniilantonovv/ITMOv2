// Redacted export of local executions. Never publish raw n8n data, headers or URLs.
import {DatabaseSync} from 'node:sqlite';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
const {parse}=createRequire(import.meta.url)(process.env.FLATTED_PATH || 'flatted');
const db = new DatabaseSync(join(process.env.LAB_DIR,'.n8n/database.sqlite'),{readOnly:true});
const executions=[];
for (const row of db.prepare(`select id,workflowId,status,startedAt,stoppedAt,data
  from execution_entity join execution_data on id=executionId
  where workflowId like 'ItmoLab%' order by id`).all()){
  const {data,...record}=row;
  const {runData:r,lastNodeExecuted}=parse(data).resultData;
  const get=(name)=>r[name]?.[0].data?.main?.[0]?.[0]?.json;
  record.nodes=Object.keys(r);
  record.lastNodeExecuted=lastNodeExecuted;
  if (get('Event')) {
    const {key,other,model}=get('Event');
    record.event={key,other,model};
  }
  if(get('Classify')) record.classifier=get('Classify');
  if(get('Decide')) record.decision=get('Decide');
  if(get('Combine')) record.review=get('Combine');
  if(get('Delta')) record.comparison=get('Delta');
  if(get('Summary')) record.summary=get('Summary').text;
  if(get('Remember PR')) record.persisted=get('Remember PR');
  if (get('Verify issue')) {
    record.repair = {
      issue:get('Verify issue').number,
      pullRequest:get('Open')?.number,
      decision:get('Check')?.text,
      reviewedCommit:get('Commit')?.commit?.sha,
      guardCommit:get('Guard')?.sha,
      merged:get('Merge')?.merged,
      mergeCommit:get('Merge')?.sha
    };
  }
  if (get('Gmail')?.id) record.gmailAccepted = true;
  executions.push(record);
}
const tables={};
for(const {id,name} of db.prepare('select id,name from data_table').all()){
  if(!['issues','weeks','reviews'].includes(name)||!/^\w+$/.test(id)) continue;
  tables[name]=db.prepare('select * from data_table_user_'+id).all();
  if(name==='weeks') for(const row of tables[name]) row.snapshot=JSON.parse(row.snapshot);
}
db.close();
writeFileSync(new URL('../evidence/executions.json',import.meta.url),JSON.stringify({executions,tables},null,2)+'\n');
