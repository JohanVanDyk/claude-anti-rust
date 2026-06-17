---
description: Expand one or more Anti-Rust Spotter lesson cards that were detected by hooks during recent Claude Code tool use. Use when the user asks to see a spotted tip or runs /anti-rust:tips.
disable-model-invocation: true
argument-hint: "[latest|spot-id|count|clear]"
---

# Anti-Rust Tips

Arguments: `$ARGUMENTS`

## Spotter data

```!
node "${CLAUDE_SKILL_DIR}/../../scripts/tips.js" $ARGUMENTS
```

## Task

If the spotter data says the queue was cleared or no spots were found, report that plainly and stop.

Otherwise, explain the selected spotter card(s) using this exact compact structure:

```text
Anti-rust tip — <level> — <topic>

Why this is interesting:
- <1-2 bullets grounded only in the spotter data>

What to notice in the code:
- <1 bullet; mention file/path if present>

Tiny lesson:
- <one practical takeaway>

One-line quiz:
- <one question based on the quiz seed>
```

Rules:
- Do not invent surrounding code context.
- Do not paste long snippets.
- Keep one spot under 140 words.
- If multiple spots are shown, keep each under 90 words.
- Calibrate to the user level in the spotter data.
