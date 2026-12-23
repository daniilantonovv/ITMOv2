# AI engineering homework 7.1, 7.2 and 8

**Daniil Antonov · ITMO · Verification date 23 December 2026**

[Source branch](https://github.com/daniilantonovv/ITMOv2/tree/codex/homework-7-8) · [Test pull request](https://github.com/daniilantonovv/ITMOv2/pull/9) · [Issue tracker](https://github.com/daniilantonovv/ITMOv2/issues) · [Printable report](HOMEWORK_7_8.pdf)

Three assignments cover a pull request reviewer, issue triage with weekly reporting, and a working search interface. **All 15 workflow tests and five browser tests passed.** The browser mutation test also detected the deliberately removed error message.

| Assignment | Maximum | Verified outcome | Verification |
|---|---:|---|---|
| 7.1 · Review | 12 | Two distinct models posted four inline comments. A repeated primary command stopped before inference. | [Run 16](practices/n8n/evidence/screenshots/run-16.jpg) and [review key](practices/n8n/evidence/screenshots/reviews.jpg) |
| 7.2 · Support | 16 | Four correct labels, an invoked classifier, two real weeks, a saved comparison and an AI summary. The Gmail node delivered the latest report. | [Run 22](practices/n8n/evidence/screenshots/gmail-run.jpg) and [received report](practices/n8n/evidence/screenshots/message.jpg) |
| 8 · Frontend | 12 | Real API search, prototype, seven screenshots, accessibility checks, five passing tests and a mutation check. | See screen evidence and test results |
| Optional repair | +10 | One fixture repaired, reviewed and squash-merged in a private repository. | [Run 20](practices/n8n/evidence/screenshots/run-20.jpg) and four fixture checks |

The figures are rubric maxima. **No grade is claimed.** Both 7.x rubrics require real execution evidence and award points sequentially. Missing proof for one step can affect later steps. Practice 8 awards criteria separately, with passing client tests required for its test section.

## How to read the evidence

On December 19 a temporary [course webhook](https://n8n-itmo.cyrweb.ru/workflow/VtwTAQWfokO1hQ2e/executions/10259) received genuine GitHub deliveries. Authenticated GitHub CLI retrieved them for replay into local n8n 2.50.16. This kept GitHub credentials and Ollama on the Mac. The course log proves receipt. The local execution records show which nodes ran and which results reached GitHub. The temporary webhook was removed and the receiver unpublished.

The [redacted records](practices/n8n/evidence/executions.json) contain execution IDs and native Data Table rows. [Local templates](practices/n8n/local/templates) document the variants used for testing. The [course templates](practices/n8n/README.md) require credentials before activation. The [manual Gmail workflow](practices/n8n/local/templates/ItmoLabGmailTest.json) sent the report from local n8n. The course schedule remains inactive.

---

# 7.1 · Pull request review

[Practice README](practices/practice_07.1/README.md) · [Slides, PDF pages 21–24](practices/practice_07.1/presentation.pdf) · [Review JSON](practices/practice_07.1/review.json) · [Course editor](https://n8n-itmo.cyrweb.ru/workflow/ctuR9pRXyNMbfAg6)

**Goal.** Review an opened PR, support a second opinion on demand, remember completed work and put comments on the specific changed lines.

| Criterion | Points | Demonstration |
|---|---:|---|
| 1 · Second model | 2 | Opening [PR #9](https://github.com/daniilantonovv/ITMOv2/pull/9) selected Qwen 3.5 4B in run 2. [The second-model command](https://github.com/daniilantonovv/ITMOv2/pull/9#issuecomment-7866764408) selected Gemma 3 1B in run 16. |
| 2 · Persistent state | 2 | After publication, both runs wrote row 1 in reviews under the key daniilantonovv/ITMOv2#9. The upsert keeps the most recent model. |
| 3 · No repeat | 3 | [The primary command](https://github.com/daniilantonovv/ITMOv2/pull/9#issuecomment-7866738504) reached Only new PR in run 15. No file fetch, model call or publish node followed. |
| 4 · Inline feedback | 5 | Each run created one comment on line 1 of each new file. GitHub still showed all four on December 23. The draft remains unmerged. |

## How a comment reaches the correct line

The [event filter and diff parser](practices/n8n/logic.mjs) accept PR opening events and exact commands on PRs from an owner, member or collaborator. The primary path checks the table. The other-model command deliberately bypasses that check. Ordinary issues, edited comments and synchronization events do not trigger a review.

Each hunk header supplies old and new line numbers. Context advances both counters. Additions advance the new one and deletions the old one. The first addition anchors the comment on RIGHT. A deletion-only block uses LEFT. The workflow pairs model results with file paths and submits one review against the head commit. Missing results or truncated patches stop publication.

## What the two models missed

| File | Qwen | Gemma | Independent check |
|---|---|---|---|
| average.py | [Empty input](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987735227) | [Empty input](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987748812) | Both spotted division by zero. The intended empty-list result needs a product decision. |
| basket.py | [Focused on emptiness](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987735232) | [Suggested a TypeError](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987748818) | Both missed quantity. At price 5 and quantity 3 the code returns 5 instead of 15. Python sums an empty generator to 0. |

Prompts differed in wording and language. This comparison illustrates review quality on two fixtures. It cannot rank the models. The hosted template defaults to different, configurable model IDs.

---

# 7.2 · Issue triage

[Practice README](practices/practice_07.2/README.md) · [Slides, pages 17–24](practices/practice_07.2/presentation.pdf) · [Parent workflow](practices/practice_07.2/issues.json) · [Classifier](practices/practice_07.2/classifier.json)

**Goal.** Classify newly opened issues, route uncertain reports to a person and reuse the classifier independently of GitHub. The following three steps account for five points.

| Criterion | Points | Behavior |
|---|---:|---|
| 1 · Types and labels | 2 | The parent accepts issues.opened events from the configured repository. A Switch selects bug, task or feature and posts the corresponding label. |
| 2 · Escalation | 1 | Scores below 0.8, unrecognized types or invalid classifier output route to needs-triage. This branch posts no comment. A score of exactly 0.8 is accepted for a known type. |
| 3 · Reusable classifier | 2 | Execute Workflow passes title and body to the child. A Basic LLM Chain and Structured Output Parser produce type and confidence. The parent waits for completion. |

## Verified GitHub outcomes

| Test issue | Parent / child run | Type and score | GitHub label | Comments |
|---|---|---|---|---:|
| [#10 · Search returns 500](https://github.com/daniilantonovv/ITMOv2/issues/10) | 6 / 7 | bug · 1.0 | bug | 0 |
| [#11 · Refresh README](https://github.com/daniilantonovv/ITMOv2/issues/11) | 8 / 9 | task · 1.0 | task | 0 |
| [#12 · Save favorites](https://github.com/daniilantonovv/ITMOv2/issues/12) | 12 / 13 | feature · 1.0 | feature | 0 |
| [#13 · Something seems odd](https://github.com/daniilantonovv/ITMOv2/issues/13) | 10 / 11 | unknown · 0.5 | needs-triage | 0 |

The fourth report specified neither the failing action nor the expected result. The classifier lacked enough information to choose a type. The confidence scores are model outputs, not calibrated probabilities.

## Integration failure and correction

In runs 3 and 4 Qwen returned a valid bug classification, but the parser expected an enclosing output object. The fallback added needs-triage. I corrected the adapter schema, archived the first lookup under a separate audit key, removed the erroneous label and replayed the delivery. GitHub now shows only bug on #10.

The issues table stores the repository-qualified key, issue number, author, creation time and an advisory complexity estimate. The first-contributor path adds a label and, for confident cases, a [contribution guide](CONTRIBUTING.md) link. Tests cover this branch. All four live examples came from the owner, so no external welcome was demonstrated.

[Course triage editor](https://n8n-itmo.cyrweb.ru/workflow/Yh5TrEmVCACRKo16) · [Course classifier editor](https://n8n-itmo.cyrweb.ru/workflow/nBGqWpN8ZGRWG0an) · [Workflow tests](practices/n8n/test.mjs)

---

# 7.2 · Weekly statistics and email

[Weekly JSON](practices/practice_07.2/weekly.json) · [Course editor](https://n8n-itmo.cyrweb.ru/workflow/nFxUqXf0qSGtcUSR) · [Run data and tables](practices/n8n/evidence/executions.json) · [December 14–20 HTML](practices/n8n/evidence/weekly-2026-12-14.html)

**Finding.** Four new issues were opened during December 14–20, up from zero in the preceding week. All four were synthetic course examples filed by daniilantonovv. The counts measure the demo workload.

| Metric | Nov 30–Dec 6, simulated | Dec 7–13, actual | Dec 14–20, actual | Latest Δ |
|---|---:|---:|---:|---:|
| Bug | 2 | 0 | 1 | +1 |
| Task | 1 | 0 | 1 | +1 |
| Feature | 0 | 0 | 1 | +1 |
| Needs triage | 0 | 0 | 1 | +1 |
| **Total** | **3** | **0** | **4** | **+4** |

| Criterion | Points | Evidence |
|---|---:|---|
| 4 · Schedule and API | 2 | The export schedules 09:00 Monday in Europe/Moscow with `0 9 * * MON`. Runs 14 and 19 exercised the permitted manual path. Each made four live searches. No scheduled firing is claimed. |
| 5 · Grouping | 2 | Run 19 grouped four unique issue IDs by type and author. The author total was four. Its change was +4. |
| 6 · Gmail delivery | 2 | [December 7–13 HTML](practices/n8n/evidence/weekly.html) reached the connected Gmail inbox via the Gmail connector. On December 23, run 22 delivered the December 14–20 report via the n8n Gmail node. |
| 7 · Data Table | 1 | The weeks table contains three dated snapshots. Only the earliest is simulated. Recomputing December 14 updates the same row. |
| 8 · Comparison | 2 | The delivered message showed 0 versus 3, Δ −3. The second manual report shows 4 versus 0, Δ +4. The inbox copy confirms both the total and the change. |
| 9 · AI commentary | 2 | The Basic LLM Chain summarized counts and changes. Run 19 produced an accurate category breakdown. The December 23 inbox copy includes the four-category summary. |

## How to verify the result

Each request searches the fork for issues created in the previous complete week with one label. For December 14–20 the inclusive UTC range is 2026-12-13 21:00:00 through 2026-12-20 20:59:59. An issue matching several labels counts once, with priority bug, task, feature, needs-triage. Unlabeled issues are outside the metric. Incomplete searches or more than 100 matches per group stop the run.

The snapshot key combines repository and Monday date. The comparison includes authors absent this week. A missing prior snapshot displays a dash. The HTML renderer escapes the generated summary.

---

# 8 · Collection search interface

[Assignment and startup instructions](practices/practice_08/README.md) · [Prototype](practices/practice_08/prototype.md) · [Client](practices/practice_08/app/static) · [Playwright tests](practices/practice_08/test_ui.py)

**User story.** A shopper wants to compare dinner collections by price and energy. Search should return matching cards, preserve a failed query for retry and let the shopper restore the complete catalog.

| Criterion | Points | Implementation and verification |
|---|---:|---|
| 1 · AI prototype | 3 | Codex produced a text wireframe and state table. They show catalog, input, pending, results, no matches, error and recovery. The next page shows the implemented screens. |
| 2 · Components | 0.5 | Bootstrap 5.3.3 supplies form-control, buttons, cards, badges and the spinner. CSS and its license are bundled locally. |
| 3 · Theme | 0.5 | [Shared CSS](practices/practice_08/app/static/style.css) sets ink, green, spacing, responsive type, grid and focus outline. |
| 4 · Real integration | 1 | The browser calls GET /api/collections with q and limit=100. FastAPI queries SQLite and returns title, category and totals. Six demo entries narrow to two dinners. |
| 5 · Prototype match | 1 | The result keeps the wireframe’s heading, labeled search, count, category, price and energy. Cards collapse to one column on mobile. |
| 6 · Accessibility | 1 | A label identifies the input. Tab reaches it, Enter submits and the focus outline is blue. Status and alert regions announce feedback. At 360 px the page fits horizontally. |
| 7 · Duplicate prevention | 1 | Disabled controls and a busy guard block a second request. Playwright holds the response, double-clicks and presses Enter. Exactly one request is pending. |
| 8 · Interaction | 1 | Tests type, submit, reset and retry. The scenario has no dialog. |
| 9 · Validation | 1 | Whitespace-only and 121-character queries leave focus in the field and display an explanatory error. |
| 10 · Response states | 1 | Mocked delay, empty catalog, no search matches, HTTP 503 and a successful retry cover visible states. Retry data comes from the real API. |
| 11 · Complete journey | 1 | A keyboard search with mixed whitespace and uppercase Cyrillic checks two actual titles and a price of 687 ₽. Reset restores six results. |

## Design decisions

The [client](practices/practice_08/app/static/search.js) trims input, accepts up to 120 Unicode code points and times out after ten seconds. An explicit reset requests the whole catalog. API values are inserted as text. The backend comes from practice_05 at 994e7c5. Its original CRUD endpoints lack authentication, so the demo binds to loopback and uses a separate database.

---

# 8 · Screen evidence

**Real API.** The catalog starts with six synthetic collections. Entering the Russian word for dinner and pressing Enter returns two cards. The first collection costs 687 ₽ and the second 913 ₽.

| [Catalog](practices/practice_08/evidence/initial.png) | [Typing](practices/practice_08/evidence/input.png) |
|---|---|
| ![Six collections](practices/practice_08/evidence/initial.png) | ![Keyboard entry](practices/practice_08/evidence/input.png) |
| [Two real results](practices/practice_08/evidence/success.png) | [Mobile at 360 px](practices/practice_08/evidence/mobile.png) |
| ![Two matches](practices/practice_08/evidence/success.png) | ![Single column](practices/practice_08/evidence/mobile.png) |

**Controlled responses.** A held request exposes the loading state. An empty array shows a recovery action. A simulated 503 preserves the query and offers retry. Each image links to the original capture.

| [Pending](practices/practice_08/evidence/loading.png) | [No matches](practices/practice_08/evidence/empty.png) | [Retry](practices/practice_08/evidence/error.png) |
|---|---|---|
| ![Loading](practices/practice_08/evidence/loading.png) | ![Empty](practices/practice_08/evidence/empty.png) | ![Error](practices/practice_08/evidence/error.png) |

---

# Verification and reproduction

[Workflow tests](practices/n8n/tests.txt) · [Browser tests](practices/practice_08/evidence/tests.txt) · [Mutation result](practices/practice_08/evidence/mutation.txt) · [CI matrix](.github/workflows/homework-7-8.yml)

| Check | Result and scope |
|---|---|
| Node.js | 15 passed on December 23. Coverage includes graph wiring, PR events, model selection, deleted-line anchors, malformed output, confidence boundaries, author changes, summary inputs and repair guards. |
| Playwright | Five passed in Chrome using a temporary SQLite database and FastAPI server. The first journey uses no route interception. |
| Mutation | Removing the error text from a temporary copy caused test_retry to fail as expected. The original implementation stayed intact. |
| CI | [Run 50486053778](https://github.com/daniilantonovv/ITMOv2/actions/runs/50486053778) passed on Python 3.11 / Node 22 and Python 3.14 / Node 24 after deferred annotations fixed a collision with CollectionStore.list. See [current branch runs](https://github.com/daniilantonovv/ITMOv2/actions/workflows/homework-7-8.yml?query=branch%3Acodex%2Fhomework-7-8) for the later summary test. |

## Reproduce the checks

From the repository root, use Node 22+ and Python 3.11+. The first command rebuilds the exports from source. Run it with the default environment to avoid embedding a personal address.

```sh
node practices/n8n/build.mjs
node --test practices/n8n/test.mjs
cd practices/practice_08
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/playwright install chromium
.venv/bin/python -m pytest -q
.venv/bin/python mutation_check.py
.venv/bin/python demo.py
COLLECTIONS_DB=data/demo.db .venv/bin/uvicorn app.main:create_app --factory --port 8010
```

Open localhost on port 8010. Press Tab, enter ` УЖИН `, press Enter and reset. The original UI remains in Russian. For n8n, use the [course setup](practices/n8n/README.md) or [local integration instructions](practices/n8n/local/README.md). Live replays can publish comments. Keep the optional merge workflow disabled on the course fork.

## AI use and human checks

Codex drafted the wireframe, reused Bootstrap and generated Playwright checks. Example prompts for reproducing the approach include “Show all states of a meal collection search”, “Reuse Bootstrap controls and connect GET /api/collections” and “Hold the response and count submissions after a double-click and Enter”. Review added a separate empty-catalog test, preserved the original query for retry and increased capture height to avoid a repeated mobile header.

---

# Findings and submission checklist

## What the second check changed

The local CLI did not load the Data Table module in run 17. Running the local n8n server and invoking the manual path restored access. Run 18 calculated the correct totals, but Qwen described the increase as unchanged. Current counts and deltas were identical because the previous counts were zero.

The revised [comparison code](practices/n8n/logic.mjs) computes direction and supplies prior, current and delta values explicitly. The local prompt no longer assumes a simulated baseline. Run 19 correctly summarized four issues, one per category. The table shows +4. The model omitted that numerical change from its sentence, so the table remains the authoritative source. A regression test checks the facts sent to the model. Future model wording can still vary.

## Optional automatic repair · 10 points

The [disabled experiment](practices/practice_07.2/optional-fix.json) accepts one owner-reported empty-average bug. It rechecks the issue and exact file contents, builds a change on a separate branch, requests review and checks the head SHA before a squash request. The workflow rejects unsupported source versions, non-approval and changed commits. [Run 20](practices/n8n/evidence/executions.json) started manually and fetched private lab issue #1. The [local workflow](practices/n8n/local/templates/ItmoLabAutoFix.json) created PR #2. Qwen returned APPROVE as a review comment, not a GitHub approving review. The guard matched reviewed commit 6773344. GitHub confirmed squash merge ded5c78 to the private main branch and closed the issue. [The lab adapter](practices/n8n/local/repair_lab.py) checked empty, singleton, regular and negative inputs before and after the merge. The course PR #9 stayed unmerged. Arbitrary repairs were outside this test.

## Delivery verification and operating limits

Run 21 stopped at Gmail with HTTP 403. Google accepted OAuth but the project had the Gmail API disabled. After activation, run 22 retried only the failed step. Gmail returned a message ID. The inbox contained one matching HTML message with two tables and the Qwen summary.

Before unattended operation, select credentials and model IDs, import the updated weekly export and verify the welcome link. Concurrent arrivals may pass the deduplication check before the first write. The snapshot upsert also does not prevent duplicate mail on a rerun.

## Sources and interpretation

The recheck covered the [root README](README.md), the three assignment READMEs and extracted text from 16 tracked PDF/PPTX decks totaling 625 pages and slides, including alternate formats. The key rubrics are practice 7.1 page 24, practice 7.2 pages 23–24 and [lecture 8 page 53](lections/lection_8_Al%20engineering%20tools.pdf). Graphics-only material was not individually audited.

The final practice rubrics determine the checklist. The 7.2 agenda also mentions PR lifecycle workflows, which the final grading table omits. Root-level PR filtering, ticket complexity and a CI matrix are covered separately. The course upstream remained at f1fcdd2. All submission changes stay on the homework branch.

---

# Execution evidence · Review and repair

The three runs below concern PR #9. Run 15 stopped after the lookup. The alternate model in run 16 updated the same key. The repair in run 20 used a separate private repository.

| 2 · Qwen | 15 · Repeat | 16 · Gemma | 20 · Repair |
| --- | --- | --- | --- |
| ![run-2](practices/n8n/evidence/screenshots/run-2.jpg) | ![run-15](practices/n8n/evidence/screenshots/run-15.jpg) | ![run-16](practices/n8n/evidence/screenshots/run-16.jpg) | ![run-20](practices/n8n/evidence/screenshots/run-20.jpg) |

## Data Tables

| Review key | Issue keys | Weekly snapshots |
| --- | --- | --- |
| ![reviews](practices/n8n/evidence/screenshots/reviews.jpg) | ![issues](practices/n8n/evidence/screenshots/issues.jpg) | ![weeks](practices/n8n/evidence/screenshots/weeks.jpg) |

The first issue row preserves the parser failure on #10. Only the four repository-qualified rows count toward the report. The first weekly row is a simulated baseline. The other two contain live GitHub results. [Full row values and execution records](practices/n8n/evidence/executions.json) are available alongside the [original screenshots](practices/n8n/evidence/screenshots).

---

# Execution evidence · Issue classification

Each column pairs a parent workflow with its classifier. The columns follow execution order. Each classifier returns a type and confidence to the parent, which decides whether to comment.

## Parent workflows

| 6 · #10 bug | 8 · #11 task | 10 · #13 triage | 12 · #12 feature |
| --- | --- | --- | --- |
| ![run-6](practices/n8n/evidence/screenshots/run-6.jpg) | ![run-8](practices/n8n/evidence/screenshots/run-8.jpg) | ![run-10](practices/n8n/evidence/screenshots/run-10.jpg) | ![run-12](practices/n8n/evidence/screenshots/run-12.jpg) |

## Classifier sub-workflows

| 7 · Bug | 9 · Task | 11 · Unknown | 13 · Feature |
| --- | --- | --- | --- |
| ![run-7](practices/n8n/evidence/screenshots/run-7.jpg) | ![run-9](practices/n8n/evidence/screenshots/run-9.jpg) | ![run-11](practices/n8n/evidence/screenshots/run-11.jpg) | ![run-13](practices/n8n/evidence/screenshots/run-13.jpg) |

---

# Delivery evidence · Weekly report

The first two runs used the manual statistics path. The third panel shows Gmail accepting the retry after API activation. The red entry records the earlier failure.

| 14 · December 7–13 | 19 · December 14–20 | 22 · Gmail delivery |
| --- | --- | --- |
| ![run-14](practices/n8n/evidence/screenshots/run-14.jpg) | ![run-19](practices/n8n/evidence/screenshots/run-19.jpg) | ![gmail-run](practices/n8n/evidence/screenshots/gmail-run.jpg) |

## Received in Gmail

![inbox](practices/n8n/evidence/screenshots/inbox.jpg)

![message](practices/n8n/evidence/screenshots/message.jpg)

The inbox row and body show the same reporting period. The crops omit the account address and unrelated mail. Search highlights come from Gmail.
