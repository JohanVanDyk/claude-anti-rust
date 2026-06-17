---
description: Explain a git working tree or branch as compact learning notes and quiz questions, calibrated by developer level. Use manually after Claude has made or reviewed changes.
disable-model-invocation: true
argument-hint: "[junior|senior|staff|wizard] [path] [branch] [focus]"
---

# Anti-Rust Explain Diff

Explain the current repository changes as a compact learning review.

Arguments from the user: `$ARGUMENTS` — free-form tokens in any order. Interpret them:

- **Level** — one of `junior`, `senior`, `staff`, `wizard`. Default: `senior`.
- **Directory** — any token that looks like a path (starts with `./`, `../`, `/`, `~`, or contains `/`), or names an existing subdirectory of the current folder. Default: the current directory. Run every git command against it with `git -C <dir> …` — do not `cd`.
- **Branch** — an optional ref to review. A bare word is ambiguous with focus, so verify it: `git -C <dir> rev-parse --verify --quiet "<token>^{commit}"`. If it resolves, treat it as the branch; otherwise treat the word as focus.
- **Focus** — leftover keywords such as `rails`, `vue`, `typescript`, `architecture`, `security`, `testing`, or `performance`.

## Current git snapshot

Gather the snapshot yourself with the Bash tool, against the resolved `<dir>`
(default: the current directory). Run these as separate calls — never one
multi-line script (that defeats permission analysis). Each is read-only and
uses `git -C <dir>`:

1. `git -C <dir> rev-parse --is-inside-work-tree` — detect a Git work tree.
   - Non-zero exit → "not a Git repository"; follow Task branch 1.
   - `git: command not found` → "git unavailable"; follow Task branch 2.
2. `git -C <dir> rev-parse --show-toplevel` — repo root. Also note the current branch with `git -C <dir> branch --show-current`.
3. **If a branch was given** — review what that branch introduced:
   - Pick a base: try `main`, then `master` (`git -C <dir> rev-parse --verify --quiet <name>`).
   - If the given branch *is* the base (e.g. user passed `main`), fall back to the working-tree review in step 4 instead.
   - Otherwise gather `git -C <dir> diff --stat <base>...<branch>` and `git -C <dir> diff --name-status <base>...<branch>` (three-dot = changes since the branch diverged from base).
4. **If no branch was given** — review the working tree of the current branch:
   - `git -C <dir> status --short`
   - `git -C <dir> diff --stat` and `git -C <dir> diff --cached --stat`
   - `git -C <dir> diff --name-status` and `git -C <dir> diff --cached --name-status`

## Task

1. If `<dir>` is not inside a Git repository, do not attempt a diff review. Tell the user the directory is not a Git repo, show its resolved path, and give the exact command pattern: `cd /path/to/project && claude --plugin-dir /path/to/claude-anti-rust`, or pass a path that is a repo, e.g. `/anti-rust:explain-diff senior ./Hermes`.
2. If git is unavailable, say Git is not available and cannot inspect the diff.
3. If inside a Git repository, inspect the changed code only as much as needed (use `git -C <dir> show` / read files under the repo root).
4. Do not paste large diffs.
5. Identify what changed, the interesting logic, the architectural tradeoff, and one syntax/idiom worth noticing.
6. Create 3 tiny quiz questions based on the actual change.
7. If the working tree is empty, say so and offer a topic quiz instead.

## Output contract

For a valid Git repo:

```text
Anti-rust diff review — <level> · <dir> · <branch or working tree>

Changed area:
- <max 2 bullets>

Interesting logic:
- <max 2 bullets>

Architecture / tradeoff:
- <max 1 bullet>

Syntax / idiom:
- <max 1 bullet>

Risk to check:
- <max 1 bullet>

Quiz:
1. <one-line question>
2. <one-line question>
3. <one-line question>
```

For a non-Git directory:

```text
Anti-rust diff review

I cannot review a diff because <dir> is not inside a Git repository.

Directory checked: <resolved dir>

Point me at a repo, for example:
/anti-rust:explain-diff senior ./Hermes
or run Claude from the project folder:
cd /path/to/project
claude --plugin-dir /path/to/claude-anti-rust
```

## Token discipline

- Target 200-300 words for a real diff review.
- For setup errors, target 60-100 words.
- No long code snippets.
- Prefer project-specific observations over generic lessons.
- If more detail is needed, ask before expanding.
