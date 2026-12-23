# Local integration lab

The [main exports](../README.md) target a server with GitHub, OpenAI-compatible and Gmail credentials. The lab runs the same workflow logic without putting GitHub credentials on the shared course host. The helper is deliberately restricted to the owner's demo PR on daniilantonovv/ITMOv2 and the listed synthetic issues. It does not merge code or send mail.

## Replay design

1. A temporary POST Webhook on the course instance received GitHub pull_request, issues and issue_comment events. The repository webhook and the active receiver were retired after the run. Keep both active until all required deliveries have arrived if repeating this procedure.
2. replay.py retrieves original deliveries from the GitHub API using authenticated gh. It checks sender, event, action and target number, then posts the original payload and event name to a local n8n Webhook. A fresh delivery is required for a new trial. Replaying a second-model command publishes another review.
3. build.py reads the four primary JSON exports. It replaces the GitHub Trigger with a local Webhook, routes requests to the loopback adapter, sets the sub-workflow ID and chooses Qwen 3.5 4B and Gemma 3 1B. A separate setup workflow creates the three native n8n tables and seeds a simulated prior week. The lab disables the timer and returns the generated HTML for manual delivery. The main export keeps the Monday schedule and the Gmail node.
4. bridge.py accepts only local requests on port 18792 with a randomly generated route. It forwards model requests to Ollama and narrowly scoped GitHub calls through gh. The GitHub CLI handles authentication. The model endpoint requires a generated local key. Do not expose either service externally or share the generated files or raw execution history.
5. The first Qwen run used the default review prompt. The second model used a shorter English prompt. The model comparison is qualitative. The adapter now explicitly requests the nested output object required by the structured parser.

## Run from the repository root

Use Node 24, n8n 2.50.16, Python 3.11+, gh and Ollama with both models installed. Start with a new isolated LAB_DIR. The local n8n editor must stay bound to loopback. Keep the same environment in each terminal.

```sh
export LAB_DIR="$(mktemp -d)"
export N8N_USER_FOLDER="$LAB_DIR" N8N_LISTEN_ADDRESS=127.0.0.1 N8N_HOST=127.0.0.1
export N8N_PORT=18793 N8N_RUNNERS_BROKER_PORT=18794 N8N_DIAGNOSTICS_ENABLED=false
python3 practices/n8n/local/build.py
n8n import:credentials --input="$LAB_DIR/credentials.json"
n8n import:workflow --input="$LAB_DIR/workflows.json"
for name in Setup Classifier Issues Review Weekly; do
  n8n publish:workflow --id="ItmoLab$name"
done
n8n start
```

In a second terminal with the same LAB_DIR, run `python3 practices/n8n/local/bridge.py`. In a third, set LAB_HOOK to the numeric GitHub webhook ID and put the allowlist in LAB_DIR/targets.json. Format example for a new demo

```json
{"pr":9,"head":"exact head SHA for the demo PR","issues":[10,11,12,13]}
```

Run `python3 practices/n8n/local/replay.py setup` once. Pass issue/PR numbers or the exact comment command as arguments to replay matching deliveries. Use `weekly` to write the HTML result to LAB_DIR/report.json. Check the execution list and GitHub before retrying. An empty webhook body can mean a skipped branch. For the evidence export install flatted 3.6.1 or point FLATTED_PATH at its package directory, then run `node practices/n8n/local/evidence.mjs`. Inspect the redacted file before publishing.

The [saved evidence](../evidence/executions.json) includes the first parser error and the corrected replay of #10. The initial local lookup was archived under attempt1:ITMOv2#10 before replay to keep the duplicate gate active. The first manual delivery had an empty last node, which led to an HTTP 500 after a successful label write. The local webhooks now return all entries, including an empty array when the final branch stops.

[Sanitized local exports](templates) show the integration variant. The path is deliberately replaced with LOCAL_ROUTE_PLACEHOLDER. Regenerate with build.py to generate matching local routes and credential material. Never upload the generated credentials or unredacted variants.

## December 23 live repair demonstration

The isolated GitHub lab contained one synthetic function and an owner-created bug report. [The sanitized local workflow](templates/ItmoLabAutoFix.json) was started manually. It reads the live issue and uses the same repair, review and SHA check as the optional export. [Run 20](../evidence/executions.json) records the node sequence, PR, verdict, reviewed commit and merge SHA. The private repo is intentionally separate from the public assignment.

[The repair adapter](repair_lab.py) only accepts the private lab, open issue 1, the original source bytes and a predefined edit. It verifies all four cases against the exact allowlisted function before and after the merge. A second run against the repaired main branch fails the original-file check. The model verdict is recorded as a COMMENT. It cannot grant an independent GitHub review approval or override required branch protections.

[The Gmail demonstration template](templates/ItmoLabGmailTest.json) uses a Manual Trigger and a real Gmail node. The sanitized export omits the personal recipient, client secret and local route. Use an OAuth credential configured inside n8n. The non-mailing weekly replay remains separate.

Enable Gmail API in the Google Cloud project that issued the OAuth client. Register the exact redirect URI shown by n8n, add the sender as a test user if required, and authorize the Gmail account inside n8n. Set the recipient and select the credential in the Gmail node. Run manually once and verify the inbox before retrying. [Execution 22](../evidence/screenshots/gmail-run.jpg) retried the failed send from run 21 after API activation. [Inbox proof](../evidence/screenshots/inbox.jpg) and [received HTML](../evidence/screenshots/message.jpg) show the December 14–20 report.
