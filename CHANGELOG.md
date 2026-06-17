# Changelog

## 0.3.1

- Fixed `/anti-rust:explain-diff` so it no longer crashes when Claude Code is started outside a Git repository.
- Added a clean non-Git setup message with the current directory and a suggested launch pattern.
- Made all Git snapshot commands non-fatal.


## 0.3.0

- Changed Spotter nudges to include a ready-to-copy native Claude Code `/btw ...` prompt.
- Kept `/anti-rust:tips <spot-id>` as the deeper stored-card path.
- Updated README to explain the side-lesson workflow.

## 0.2.0

- Added passive Spotter hook.
- Added level configuration and spot queue.
- Added `/anti-rust:tips` and `/anti-rust:level`.

## 0.1.0

- Initial mentor, quiz, explain-diff skills, and optional output style.
