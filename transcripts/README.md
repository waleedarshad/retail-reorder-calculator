# Session transcripts

These are the full records of every AI session used to build this submission, in the order they happened. Each file is exactly as exported from its tool. Nothing has been changed, summarised or reformatted. No passwords, API keys or tokens appeared in either session, so nothing needed removing.

| File | Tool | What happens in it |
|---|---|---|
| [`session-00.md`](session-00.md) | Claude desktop app | **Planning and product documents.** Reading the assignment, choosing the calculator (a loan calculator was suggested first; I chose a retail reorder calculator because I have worked with inventory and purchase orders), then writing and approving the product spec, App Roles, Jobs To Be Done and User Stories, in that order. It ends with `CLAUDE.md` and the project scaffold being prepared, and the hand-over to Claude Code. |
| [`session-01.txt`](session-01.txt) | Claude Code (VS Code extension), Claude Opus 5.5 | **The build.** The exact-arithmetic proposal and its approval, then four reviewed steps, each test first: the calculation engine, the input schema, the explanation text and the page. Then the browser verification, story statuses, README and packaging. |

## How to read them

- **`session-00.md`** is copied from the desktop app's chat, so the prompts and replies follow each other without speaker labels. Each prompt is followed by the reply to it.
- **`session-01.txt`** is the Claude Code `/export` output, kept as plain text so it shows exactly as exported. Lines starting with `❯` are my prompts, and lines starting with `⏺` are Claude Code's replies. Lines such as "Ran 1 shell command" mark tool calls whose output is collapsed in the export.

## Points worth looking at in the build session

- The exact-arithmetic proposal (S-12: 0.07 × 100 must give 7, not 8), checked in Node before any code was written.
- Each step's tests were run and seen to fail before the code was written.
- Decisions the documents left open (field labels, how typed numbers are read, explanation wording) were raised and approved before they were built.
- Problems caught during browser checks: a page-text formatting fault fixed in the app, and two test-harness timing problems, each explained before it was fixed.
