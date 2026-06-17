---
description: Generate tiny one-line coding quiz questions calibrated by developer level and optional topic. Use manually when the developer wants practice without spending many tokens.
disable-model-invocation: true
argument-hint: "[junior|senior|staff|wizard] [topic] [count]"
---

# Anti-Rust Quiz

Arguments from the user: `$ARGUMENTS`

Interpret arguments loosely:
- Level: `junior`, `senior`, `staff`, or `wizard`; default `senior`.
- Topic: any language/framework/design area; default to the recent coding context.
- Count: if a number is provided, use it; otherwise ask 5 questions. Maximum 10.

## Output contract

```text
Anti-rust quiz — <level> — <topic>

1. <one-line question>
2. <one-line question>
3. <one-line question>
4. <one-line question>
5. <one-line question>

Reply with answers only, then I’ll mark them.
```

## Question style

- One line each.
- No answers until the user replies.
- Mix recall, reasoning, and tradeoff questions.
- Make questions specific enough that a senior developer cannot answer by vague hand-waving.
- Avoid trivia unless the topic is syntax or runtime internals.

## Level calibration

- junior: vocabulary, simple code reading, basic debugging, obvious smells.
- senior: design tradeoffs, failure cases, tests, maintainability, framework conventions.
- staff: boundaries, scaling, ownership, observability, migrations, reliability.
- wizard: internals, performance, memory/concurrency, protocol details, undefined or surprising behaviour.
