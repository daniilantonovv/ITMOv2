// Functions are embedded as standalone n8n Code nodes by build.mjs.
export function reviewEvent({body, headers}, repo) {
  if (body.repository.full_name !== repo) return [];
  const event = headers['x-github-event'];
  const opened = event === 'pull_request' && body.action === 'opened';
  const comment = event === 'issue_comment' && body.action === 'created' &&
    body.issue.pull_request && ['OWNER','MEMBER','COLLABORATOR'].includes(body.comment.author_association);
  const command = comment ? body.comment.body.trim() : '';
  const other = command === '/make_other_ai_review';
  if (!opened && !other && command !== '/make_ai_review') return [];
  const number = opened ? body.number : body.issue.number;
  if (!Number.isSafeInteger(number)) return [];
  return [{json:{repo, number, other, key:repo+'#'+number,
    model:other ? 'openai/gpt-4.1-mini' : 'openai/gpt-5.2'}}];
}

export function hunks(files, pr) {
  if (pr.changed_files !== files.length) throw Error('Incomplete file list');
  const blocks = [];
  for (const {filename:path, patch, changes} of files) {
    if (!patch && changes) throw Error('Missing patch: '+path);
    let count = 0;
    for (const part of (patch || '').split(/^@@ /m).slice(1)) {
      const match = part.match(/^-(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (!match) throw Error('Invalid diff');
      let left = Number(match[1]), right = Number(match[2]), anchor;
      for (const line of part.split('\n').slice(1)) {
        if (line.startsWith('+')) {
          if (anchor?.side !== 'RIGHT') anchor = {line:right, side:'RIGHT'};
          right++; count++;
        } else if (line.startsWith('-')) {
          anchor ??= {line:left, side:'LEFT'};
          left++; count++;
        } else if (line.startsWith(' ')) { left++; right++; }
      }
      if (anchor) blocks.push({json:{path, ...anchor, patch:'@@ '+part}});
    }
    if (count !== changes) throw Error('Incomplete patch: '+path);
  }
  if (!blocks.length || blocks.length > 40 || blocks.some(b => b.json.patch.length > 24000))
    throw Error('Manual review required');
  return blocks;
}

export function assemble(results, blocks, pr, event) {
  if (results.length !== blocks.length) throw Error('Incomplete review');
  const comments = blocks.map(({json:{path,line,side}}, i) => {
    const body = results[i].json.text?.trim();
    if (!body) throw Error('Empty response');
    return {path,line,side,body:body.slice(0,3000).replaceAll('@','＠')};
  });
  return [{json:{commit_id:pr.head.sha, event:'COMMENT', body:'AI · '+event.model, comments}}];
}

export function issueEvent({body, headers}, repo) {
  if (headers['x-github-event'] !== 'issues' || body.action !== 'opened' ||
      body.repository.full_name !== repo) return [];
  const {number,title,body:description,author_association} = body.issue;
  if (!Number.isSafeInteger(number)) return [];
  return [{json:{key:repo+'#'+number, number, title, body:(description || '').slice(0,8000),
    author:body.issue.user?.login || 'deleted', created_at:body.issue.created_at,
    first:author_association === 'NONE'}}];
}

export function classify(result) {
  const {type,confidence} = result.output ?? result;
  const valid = Number.isFinite(confidence) && confidence >= 0 && confidence <= 1;
  return [{json:{type: valid && ['bug','task','feature'].includes(type) ? type : 'unknown',
    confidence:valid ? confidence : 0}}];
}

export function route({type,confidence}, event) {
  const label = ['bug','task','feature'].includes(type) && confidence >= .8 ? type : 'needs-triage';
  const labels = event.first ? [label,'first-time-contributor'] : [label];
  const text = (event.title+' '+event.body).toLowerCase();
  const complexity = label === 'needs-triage' ? 'unknown'
    : /миграци|migration|auth|авторизац|schema|схем[ау] бд/.test(text) ? 'L'
    : /readme|опечатк|typo|документац/.test(text) ? 'S' : 'M';
  return [{json:{label,labels,number:event.number,complexity,
    welcome:!!event.first && label !== 'needs-triage'}}];
}

export function weekly(responses, period) {
  const types = {bug:0,task:0,feature:0,'needs-triage':0};
  const authors = new Map(), seen = new Set();
  for (const {items,total_count,incomplete_results} of responses) {
    if (incomplete_results || items.length !== total_count) throw Error('Incomplete GitHub search');
    for (const issue of items) {
      if (seen.has(issue.id)) continue;
      seen.add(issue.id);
      const label = Object.keys(types).find(k => issue.labels.some(l => l.name === k));
      if (!label) throw Error('Unexpected labels');
      types[label]++;
      const author = issue.user?.login || 'deleted';
      authors.set(author,(authors.get(author)||0)+1);
    }
  }
  return [{json:{...period,types,authors:Object.fromEntries(authors),total:seen.size}}];
}

export function compare(current, row) {
  const old = row.snapshot ? JSON.parse(row.snapshot) : null;
  const delta = {};
  for (const key of ['types','authors']) {
    delta[key] = Object.fromEntries([...new Set([...Object.keys(current[key]),...Object.keys(old?.[key]||{})])]
      .map(k => [k,old ? (Object.hasOwn(current[key],k) ? current[key][k] : 0) -
        (Object.hasOwn(old[key],k) ? old[key][k] : 0) : null]));
  }
  delta.total = old ? current.total-old.total : null;
  // Give the model both absolute values. A delta is not a previous count.
  const describe = (name,now,previous,change) => {
    if (change === null) return name + ': ' + now + ' this week, no prior baseline.';
    const direction = change > 0 ? 'increased' : change < 0 ? 'decreased' : 'unchanged';
    return name + ': ' + direction + ' from ' + previous + ' to ' + now +
      ' (change ' + (change > 0 ? '+' : '') + change + ').';
  };
  const facts = [describe('Total',current.total,old?.total,delta.total)];
  for (const [label,count] of Object.entries(current.types))
    facts.push(describe(label,count,old?.types[label] ?? 0,delta.types[label]));
  if (old?.synthetic) facts.push('The previous week was simulated.');
  return [{json:{current,delta,facts:facts.join(' ')}}];
}

export function mail({current,delta}, annotation) {
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const change = n => n === null ? '—' : n>0 ? '+'+n : String(n);
  const table = (key,title) => '<table border="1" cellpadding="6"><tr><th>'+title+'</th><th>Issues</th><th>Δ</th></tr>'+
    Object.entries(delta[key]).map(([k,d]) => '<tr><td>'+escape(k)+'</td><td>'+
      (Object.hasOwn(current[key],k) ? current[key][k] : 0)+'</td><td>'+change(d)+'</td></tr>').join('')+'</table>';
  const html = '<h2>Новые Issues · '+current.week+' — '+current.end+'</h2><p>Всего '+current.total+
    ' (Δ '+change(delta.total)+')</p>'+table('types','Тип')+'<br>'+table('authors','Автор')+
    '<h3>AI-комментарий недели</h3><p>'+escape(annotation)+'</p>';
  return [{json:{html}}];
}

// Optional exercise. Only an owner can request the predefined regression fix.
export function fixEvent({headers,body}, repo) {
  if (headers['x-github-event'] !== 'issues' || body.action !== 'opened' ||
      body.repository.full_name !== repo || body.sender.login !== body.repository.owner.login ||
      body.issue.title !== '[autofix] average([]) must return 0' ||
      !Number.isSafeInteger(body.issue.number)) return [];
  return [{json:{branch:'codex/average-'+body.issue.number,number:body.issue.number}}];
}

export function fixFile(file) {
  const before = 'def average(prices):\n    return sum(prices) / len(prices)\n';
  const after = 'def average(prices):\n    return sum(prices) / len(prices) if prices else 0\n';
  if (file.type !== 'file' || file.path !== 'demo/average.py' ||
      Buffer.from(file.content,'base64').toString('utf8') !== before)
    throw Error('Unsupported file version');
  return [{json:{sha:file.sha,content:Buffer.from(after).toString('base64'),before,after}}];
}

export function approve(result, pr, commit) {
  if (result.text?.trim() !== 'APPROVE' || pr.head.sha !== commit.commit.sha ||
      pr.base.ref !== 'main' || pr.state !== 'open') return [];
  return [{json:{number:pr.number,sha:pr.head.sha}}];
}
