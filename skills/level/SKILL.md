---
description: Configure Anti-Rust Spotter level and nudge behaviour for the current project. Use when the user says their level is junior, senior, staff, or wizard, or wants tips on/off.
disable-model-invocation: true
argument-hint: "[junior|senior|staff|wizard] [on|off] [throttle seconds]"
---

# Anti-Rust Level / Config

Arguments: `$ARGUMENTS`

## Apply config

```!
node "${CLAUDE_SKILL_DIR}/../../scripts/config.js" $ARGUMENTS
```

## Response

Summarize the config result in one short sentence.

Examples:
- `/anti-rust:level staff`
- `/anti-rust:level wizard throttle 900`
- `/anti-rust:level off`
- `/anti-rust:level on`
- `/anti-rust:level show`
