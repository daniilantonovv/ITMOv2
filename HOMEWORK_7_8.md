# ITMO homework 7.1, 7.2 and 8

**19 December 2026** · [Source branch](https://github.com/daniilantonovv/ITMOv2/tree/codex/homework-7-8) · [Test PR #9](https://github.com/daniilantonovv/ITMOv2/pull/9) · [Issue tracker](https://github.com/daniilantonovv/ITMOv2/issues)

The three practice READMEs specify 12, 16 and 12 points. The two automation rubrics award points in order and require live evidence. The tests below establish particular behaviors. They do not predict a grade.

## What ran

The local checkout advanced 22 course commits to f1fcdd2. The public fork's main branch was left unchanged. Issues were enabled for grading. A draft PR contains two intentionally incorrect Python functions. Four synthetic issues cover all routes.

The course n8n account had no configured credentials. I imported four workflows and created reviews, issues and weeks there. A temporary [course webhook](https://n8n-itmo.cyrweb.ru/workflow/VtwTAQWfokO1hQ2e/executions/10259) received genuine GitHub events. Its history records receipt only. I retrieved the deliveries through GitHub CLI and replayed them into an isolated n8n 2.50.16 instance using local Ollama. The local workflows performed the actual reviews, classifier calls, label writes and weekly aggregation. The temporary GitHub webhook was removed and the course receiver unpublished.

[Redacted execution data and native Data Table records](practices/n8n/evidence/executions.json) · [How to reproduce](practices/n8n/local/README.md) · [Workflow setup](practices/n8n/README.md) · [14 local workflow tests](practices/n8n/tests.txt)

**Evidence still needed for a strict submission.** The course templates are inactive. They require credentials and a choice of compatible model IDs before unattended use. The weekly workflow produced HTML and the connected Gmail account received it through the Gmail connector. The n8n Gmail node itself has not demonstrated delivery. Screenshots of the n8n Executions tab, native tables and received email are outstanding. The public JSON contains no personal recipient address or secret.

## 7.1 · Review assistant

[Specification](practices/practice_07.1/README.md) · [JSON](practices/practice_07.1/review.json) · [Course editor](https://n8n-itmo.cyrweb.ru/workflow/ctuR9pRXyNMbfAg6)

| Requirement | Implementation and evidence |
|---|---|
| Second model, 2 | The opening event selected Qwen 3.5 4B. [Second command](https://github.com/daniilantonovv/ITMOv2/pull/9#issuecomment-7866764408) selected Gemma 3 1B. Executions 2 and 16 both posted reviews. |
| Persist reviewed PRs, 2 | The reviews table stores repository#number and model only after a successful GitHub response. Both executions updated the same row for #9. |
| Skip duplicates, 3 | [Repeated primary command](https://github.com/daniilantonovv/ITMOv2/pull/9#issuecomment-7866738504) stopped at Only new PR in execution 15. No model or publish step ran. |
| Inline comments, 5 | Each diff hunk yields one anchor, first new line on RIGHT or first removed line on LEFT. The review carries the head SHA. Qwen commented on [average](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987735227) and [basket](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987735232). Gemma commented on [average](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987748812) and [basket](https://github.com/daniilantonovv/ITMOv2/pull/9#discussion_r4987748818). |

Both models identified division by zero for an empty list. Both missed that the basket calculation discards quantity. A useful counterexample is one item priced at 5 with quantity 3. The submitted fixture returns 5 instead of 15. Gemma incorrectly suggested that summing an empty generator would raise TypeError. The review prompts differed in language and detail, so this is a qualitative comparison.

The filter accepts new PRs and exact commands on PRs from an owner, member or collaborator. Commands on ordinary issues and unrelated events are ignored. The read and write are separate, so simultaneous duplicate events can race. Truncated patches, over 100 files, more than 40 hunks or a hunk longer than 24,000 characters require manual review.

## 7.2 · Issue triage and weekly analytics

[Specification](practices/practice_07.2/README.md) · [Triage](practices/practice_07.2/issues.json) · [Classifier](practices/practice_07.2/classifier.json) · [Weekly](practices/practice_07.2/weekly.json)

Course editors for [triage](https://n8n-itmo.cyrweb.ru/workflow/Yh5TrEmVCACRKo16), [classification](https://n8n-itmo.cyrweb.ru/workflow/nBGqWpN8ZGRWG0an) and [statistics](https://n8n-itmo.cyrweb.ru/workflow/nFxUqXf0qSGtcUSR).

| Requirement | Implementation and evidence |
|---|---|
| Types, 2 | [#10](https://github.com/daniilantonovv/ITMOv2/issues/10) bug, [#11](https://github.com/daniilantonovv/ITMOv2/issues/11) task and [#12](https://github.com/daniilantonovv/ITMOv2/issues/12) feature. All three returned confidence 1.0. |
| Escalation, 1 | [#13](https://github.com/daniilantonovv/ITMOv2/issues/13) returned unknown at 0.5. GitHub confirmed needs-triage and zero comments. Invalid types and scores below 0.8 also escalate. |
| Sub-workflow, 2 | Parent/child execution pairs 6/7, 8/9, 10/11 and 12/13 exchanged title and body for type and confidence. Switch selected the label. |
| Cron and four searches, 2 | Monday 09:00 Europe/Moscow, expression `0 9 * * MON`. Execution 14 used the manual path. One search per label for Dec 7–13, the previous completed week, returned zero matches for each. The four demo issues opened Dec 19. |
| Grouping, 2 | Stats deduplicates IDs and counts by type and author. Label priority is bug, task, feature, needs-triage. Unlabeled issues are outside this metric. Incomplete searches and groups over 100 fail closed. Nonempty examples are covered in the tests. |
| Gmail HTML, 2 | [Delivered report content](practices/n8n/evidence/weekly.html). The Gmail connector sent the English version to the connected inbox. Direct Gmail-node delivery remains unverified. |
| Persistence, 1 | Two native weeks records. The Nov 30 baseline is explicitly synthetic. Dec 7 is the actual snapshot. |
| Weekly change, 2 | Total 0 versus 3, Δ −3. Bugs −2, tasks −1, other types unchanged. A missing baseline displays a dash. |
| AI annotation, 2 | Qwen summarized the aggregate changes in the Basic LLM Chain. The HTML step escapes the output and renders the annotation below the tables. |

The initial parser test for #10 escalated a valid bug report because the structured parser expected an output wrapper. The first attempt is preserved under a separate audit key. I removed the mistaken test label, corrected the schema and replayed the delivery. GitHub confirmed exactly one correct label on each issue.

The slide exercises add a first-contributor label, a welcome message only on confident results, and deduplication. No external contributor account was used. Complexity is an advisory S/M/L heuristic stored in issues, with unknown for escalations. It does not assign good first issue.

**Optional 10-point exercise.** The [disabled sandbox workflow](practices/practice_07.2/optional-fix.json) handles one predefined empty-average bug, checks the owner and file, creates a branch and PR, and requires exact approval and matching SHA before requesting a squash merge. Only local logic tests ran. No automated merge or general-purpose bug repair is claimed.

## 8 · Collection search

[Specification and run commands](practices/practice_08/README.md) · [Prototype](practices/practice_08/prototype.md) · [Client](practices/practice_08/app/static) · [Tests](practices/practice_08/test_ui.py)

A shopper compares meal collections by title, total price and energy. The FastAPI and SQLite code comes from practice_05 at 994e7c5. Six synthetic collections use a separate demo database. Serve only on loopback because the original CRUD API has no authentication.

| Rubric | Evidence |
|---|---|
| 1 · Prototype | [Initial catalog](practices/practice_08/evidence/initial.png), [typing](practices/practice_08/evidence/input.png), [waiting](practices/practice_08/evidence/loading.png), [success](practices/practice_08/evidence/success.png), [empty](practices/practice_08/evidence/empty.png), [error](practices/practice_08/evidence/error.png). |
| 2–3 · Components and theme | Bootstrap 5.3.3 fields, buttons, badges, cards and spinner. Shared colors, typography, spacing and focus are in style.css. |
| 4–6 · Working interface | Tab to search, enter УЖИН with surrounding spaces, press Enter and compare two real API results. The Italian dinner costs 687 ₽. Reset returns six cards. [360 px layout](practices/practice_08/evidence/mobile.png). |
| 7–11 · Tests | [Five passed](practices/practice_08/evidence/tests.txt). Playwright checks real search, required and overlong input, empty catalog, delay, double-click plus Enter, empty results and retry after 503. Disabled controls and a busy guard prevent repeat requests. [Mutation check](practices/practice_08/evidence/mutation.txt) caught deletion of the error message in a temporary copy. |

Codex produced the text prototype, Bootstrap implementation and browser tests. Example prompts for reproducing the approach include “Show all states of a meal collection search”, “Reuse Bootstrap controls and connect GET /api/collections”, and “Delay the response and count submissions after a double-click and Enter”. Review added a separate empty-catalog test, preserved the original query for retry and fixed a stitched mobile capture. Delayed, empty and error screenshots use mocked responses. The primary journey uses FastAPI.

## Cross-check against the slides and root README

I scanned extracted text across 16 tracked decks, 625 pages/slides including PDF and PPTX variants. This was a requirements review. Graphics-only examples were not individually audited. The decisive pages are practice 7.1 PDF page 24, practice 7.2 pages 18 and 22–24, and lecture 8 page 53. The agenda mentions PR lifecycle workflows, while the final homework slides and folder rubrics specify triage, a classifier and weekly statistics. The practice rubrics govern the three deliverables.

The root README also mentions PR filtering, ticket complexity and a build matrix. The [GitHub Actions workflow](.github/workflows/homework-7-8.yml) pairs Python 3.11 with Node 22 and Python 3.14 with Node 24, checks reproducible workflow generation, and runs browser and mutation tests. The first run exposed a Python 3.11 annotation collision between CollectionStore.list and the built-in list type. Postponing annotation evaluation fixes it. [Latest CI runs](https://github.com/daniilantonovv/ITMOv2/actions/workflows/homework-7-8.yml?query=branch%3Acodex%2Fhomework-7-8).
