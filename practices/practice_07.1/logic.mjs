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
