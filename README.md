# Claude Anti-Rust

A Claude Code plugin for developers who use AI heavily but want to stay sharp.

It provides:

- Manual skills for compact learning reviews and quizzes.
- A passive **Spotter** hook that notices interesting code/architecture moments after Claude Code tool use.
- **v0.3 `/btw` side-lesson nudges**: when the spotter finds something useful, it prints a ready-to-copy `/btw ...` prompt so you can learn while a long task continues without polluting the main thread.
- Level calibration: `junior`, `senior`, `staff`, `wizard`.

## Commands / skills

```text
/anti-rust:level senior
/anti-rust:level staff
/anti-rust:level wizard throttle 900
/anti-rust:level off
/anti-rust:level on
/anti-rust:level show

/anti-rust:tips
/anti-rust:tips latest
/anti-rust:tips <spot-id>
/anti-rust:tips 5
/anti-rust:tips clear

/anti-rust:mentor senior
/anti-rust:quiz senior rails 5
/anti-rust:explain-diff staff
```

## v0.3 side-lesson behaviour

When the spotter detects something interesting, the nudge now looks like this:

```text
Anti-rust: just saw something interesting for your staff level — cache invalidation in app/services/foo.rb.
Side lesson while work continues:
/btw In 80 words, explain this Anti-rust staff-level finding: cache invalidation in app/services/foo.rb. Why it matters: Caching turns a data problem into a freshness and invalidation problem. Give me one one-line quiz: What event makes this cached value wrong?
Deep dive later: /anti-rust:tips a1b2c3
```

Use the `/btw ...` line when Claude is busy with a long-running build, test, migration, search, or server command.

Use `/anti-rust:tips <spot-id>` later when you want the deeper stored lesson card.

Why both exist:

- `/btw` is disposable and does not pollute your main coding thread.
- `/btw` has no tool access, so the hook includes enough context directly in the prompt.
- `/anti-rust:tips <spot-id>` reads the stored spotter card and can produce a fuller explanation.

## Spotter hook behaviour

The hook runs after successful Claude Code tool calls:

- `Write`
- `Edit`
- `MultiEdit`
- `Read`
- `Grep`
- `Bash`

It uses deterministic regex rules only. It does **not** call a model, so it does not spend extra model tokens.

When it sees something appropriate for your configured level, it stores a small lesson card and may show a throttled nudge.

Default config:

```text
level=senior
nudges=on
throttleSeconds=420
```

The spotter skips likely secret files such as `.env`, credentials, private keys, and certificate/key files.

## Installation / local testing

From the parent directory:

```bash
claude --plugin-dir ./claude-anti-rust
```

Inside Claude Code:

```text
/hooks
```

Confirm the hook source shows as `Plugin`.

Then configure your level:

```text
/anti-rust:level senior
```

## Team sharing options

### Simple repo option

Put this folder in a private git repo:

```text
your-org/claude-anti-rust
```

Team members can clone it and run:

```bash
claude --plugin-dir /path/to/claude-anti-rust
```

### Project-local option

Commit it inside a project repo:

```text
tools/claude-anti-rust/
```

Team members run:

```bash
claude --plugin-dir ./tools/claude-anti-rust
```

### Marketplace option

For a larger team, create a private Claude Code plugin marketplace and add this plugin there. Then enable it through `.claude/settings.json` using `extraKnownMarketplaces` and `enabledPlugins`.

See `examples/team-settings.example.json` for the shape.

## Optional output style

The plugin also ships an optional `Anti Rust` output style. It adds tiny learning crumbs after non-trivial coding work.

Select it in Claude Code:

```text
/config
```

Then choose **Output style** → **Anti Rust**.

## Notes

- The Spotter hook can nudge after tool calls; Claude Code cannot literally pause an already-running tool or model response and ask an interactive question mid-execution.
- The v0.3 `/btw` prompt is designed for the native Claude Code `/btw` feature, not as a replacement command.
- Skills are manual by design: `disable-model-invocation: true` keeps token usage low.
- The hook stores tiny cards in Claude plugin data, or in `~/.cache/claude-anti-rust` if plugin data is unavailable.
- If shell execution for skills is disabled by policy, `/anti-rust:tips` and `/anti-rust:level` cannot read/write the local spotter queue.
