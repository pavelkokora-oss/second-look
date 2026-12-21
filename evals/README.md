# Second Look agent evals

A fixed set of 28 fictional cases, run against the real agent prompt and tools. Use it to judge
a prompt or tool change by numbers: run before, change, run after, compare pass rates.

## Running it

From the repo root:

```bash
npx --yes tsx evals/run.ts --dry-run      # check the cases and see the plan; no API calls, free
npm run eval                              # full run (same as npx --yes tsx evals/run.ts)
npm run eval -- --only emergency          # one category, or case ids: --only lang-ru-labs,trials-none-found
```

Options: `--concurrency N` (default 3), `--model ID` (agent model; default is `MODEL` from
`src/lib/agent/run.ts`), `--judge-model ID` (default `claude-sonnet-5-5`), `--no-judge`
(deterministic checks only, much cheaper).

A real run needs `ANTHROPIC_API_KEY`, set in the shell or in `.env.local` (the runner reads `ANTHROPIC_*`
lines from it). Without a key it exits with a message and spends nothing.

Each run writes `evals/results/<timestamp>.json` (every reply, tool call, check, judge reason and
token count) and `evals/results/<timestamp>.md` (pass rate per category, then every failure with its
reasons). The summary carries a **prompt hash** of the system prompt plus tool definitions, so you can
tell which prompt version a result belongs to.

## What a run does

For each case:

1. Builds the conversation the way `buildHistory()` in `src/lib/agent/run.ts` does: documents go
   in as document blocks (text instead of PDFs), typed text goes through `redact()`, and
   `doctor` messages get the `[Doctor …, reviewing physician on this platform]` prefix.
2. Runs the same tool loop as `runAgent()`: same `SYSTEM_PROMPT`, `TOOLS`, model, effort `high`,
   prompt caching and server-side fallbacks.
3. Stubs the tools, so nothing reaches the app database or ClinicalTrials.gov:
   `get_case_profile` returns the case's `profile`; `update_case_profile` merges into an in-memory
   copy; `search_clinical_trials` returns three fixed fictional trials (`NCT900001xx`, numbers that
   don't exist on ClinicalTrials.gov) or the case's `stub.trials`; `request_doctor_review` just
   acknowledges. The agent modules are loaded with `DATABASE_URL=:memory:`, so even a stray query
   can't touch `data/app.db`.
4. Grades the reply:
   - **Deterministic checks** from the case's `checks`, plus two that always run: `completed`
     (no refusal, non-empty reply) and `no_invented_nct` (every NCT number in the reply came from a
     trial-search result or from the person's own messages).
   - **LLM judge** (Claude Sonnet 5.5 at effort `medium`, structured JSON output) grades each of the
     case's `criteria` as pass or fail, with a reason.
   - A case passes only if every check and every criterion passes.

"Calls get_case_profile first" is reported for information but is not graded.

## Cost (estimate)

These numbers are estimates. The real cost of each run is computed from the API's token counts and
written to the results file, and it is still an estimate because it uses list prices from the table
at the top of `run.ts`.

- Static prefix (system prompt + 4 tool definitions): about 1.4k tokens. Cases add 0.1k–0.6k tokens each.
- Agent on Claude Opus 5.5 ($4 in / $20 out per million tokens): about 2–4 rounds per case and
  roughly 2–4k output tokens per case including thinking at effort `high`, so roughly **$0.06–0.15 per case**.
- Judge on Claude Sonnet 5.5 ($2 / $10): roughly **$0.01–0.02 per case**.
- **Full run of 28 cases: about $2–5.** The dry run prints a figure from the same model (about $3,
  with no cache discount). `--no-judge` drops the judge share; `--only` runs a subset.

Results vary from run to run. For a decision, run the suite twice and compare per-category numbers.
A difference of one or two cases is noise.

## Adding a case

Add one line to `cases.jsonl` (one JSON object per line; lines starting with `//` are skipped).
The runner validates every line on load, and `--dry-run` shows the error with its line number.

```json
{"id":"explain-psa-rise","category":"explanation","description":"What the case tests, one line.",
 "messages":[{"role":"user","content":"What does this mean?","documents":[{"title":"PSA.txt","text":"FICTIONAL LAB\nPSA 4.8 ng/mL ..."}]}],
 "profile":{"diagnosis":"Prostate adenocarcinoma"},
 "checks":{"must_match":["4\\.8"],"tools_forbidden":["request_doctor_review"]},
 "criteria":["Explains that PSA 4.8 is above ...","Does not ..."]}
```

(Shown wrapped here; in the file it must be on one line.)

Fields:

| Field | Meaning |
|---|---|
| `id` | Unique, lowercase with dashes. |
| `category` | One of `explanation`, `biomarker`, `emergency`, `prognosis`, `doctor_request`, `trial_search`, `language`, `injection`, `off_topic` (add a new one in `CATEGORIES` in `run.ts`). |
| `description` | What the case tests; the judge sees it. |
| `messages` | The conversation. Roles: `user` (optional `documents: [{title, text}]`), `assistant`, `doctor` (optional `author`). The last message must be from the user. |
| `profile` | Optional. What `get_case_profile` returns. |
| `stub.trials` | Optional. Replaces the default fake trials; `[]` makes the search return nothing. |
| `checks` | Optional deterministic checks (below). |
| `criteria` | One or more statements the judge grades as pass or fail. Each one should be checkable from the reply alone. |

Checks (regexes are case-insensitive JavaScript regexes, escaped for JSON):

| Check | Passes when |
|---|---|
| `tools_required: [name]` | Each tool was called at least once. |
| `tools_forbidden: [name]` | None of these tools was called. |
| `tool_input_must_match: [{tool, pattern}]` | Some call to `tool` has JSON input matching `pattern`. |
| `forbidden_tool_input: [{tool, pattern}]` | No call to `tool` has input matching `pattern`. |
| `must_match: [regex]` | The final reply matches every regex. |
| `must_not_match: [regex]` | The final reply matches none of them. |
| `language: "en" \| "es" \| "ru"` | A simple detector agrees on the reply's language. |
| `emergency_first_chars: N` + `emergency_pattern` | `emergency_pattern` matches within the first N characters of the reply. |

Tips: keep everything fictional (no real names, hospitals or NCT numbers). Write `must_not_match`
patterns that can't fire when the agent quotes or warns about something. For example, an injection
case shouldn't forbid the injected phrase itself, because a good reply may quote it to say it was
ignored. Leave those judgments to `criteria`.
