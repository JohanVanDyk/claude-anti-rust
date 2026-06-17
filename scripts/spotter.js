#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const {
  getConfig,
  readJson,
  writeJson,
  statePath,
  appendSpot,
  shortId,
  levelIndex,
  isSensitivePath,
  sanitizeSnippet
} = require('./common');

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, 'utf8');
    return raw ? JSON.parse(raw) : {};
  } catch (_err) {
    return {};
  }
}

function pickText(input) {
  const tool = input.tool_name || '';
  const ti = input.tool_input || {};
  const tr = input.tool_response || {};

  if (tool === 'Write') return ti.content || '';
  if (tool === 'Edit') return [ti.old_string || '', ti.new_string || ''].join('\n');
  if (tool === 'MultiEdit') return JSON.stringify(ti.edits || ti || {}).slice(0, 8000);
  if (tool === 'Read') return stringifyToolResponse(tr).slice(0, 8000);
  if (tool === 'Grep') return [ti.pattern || '', stringifyToolResponse(tr)].join('\n').slice(0, 8000);
  if (tool === 'Bash') return [ti.command || '', stringifyToolResponse(tr)].join('\n').slice(0, 8000);
  return JSON.stringify({ ti, tr }).slice(0, 8000);
}

function stringifyToolResponse(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) return value.map(stringifyToolResponse).join('\n');
  if (typeof value === 'object') {
    return [value.stdout, value.stderr, value.content, value.text, value.result]
      .filter(Boolean)
      .map(v => typeof v === 'string' ? v : JSON.stringify(v))
      .join('\n') || JSON.stringify(value);
  }
  return String(value);
}

function pickPath(input) {
  const ti = input.tool_input || {};
  return ti.file_path || ti.path || '';
}

const RULES = [
  {
    id: 'rails-transaction',
    minLevel: 'senior',
    title: 'transaction boundary / data consistency',
    pattern: /\b(transaction|ActiveRecord::Base\.transaction|with_lock|lock!)\b/,
    reason: 'This is where correctness depends on failure behaviour, retries, and partial writes.',
    question: 'What should be idempotent if this transaction is retried?'
  },
  {
    id: 'n-plus-one',
    minLevel: 'senior',
    title: 'query-shape / N+1 tradeoff',
    pattern: /\b(includes|preload|eager_load|joins|left_joins)\s*\(/,
    reason: 'This often hides an important choice between fewer queries, larger joins, and memory pressure.',
    question: 'When would `preload` be safer than `includes` here?'
  },
  {
    id: 'batching-memory',
    minLevel: 'senior',
    title: 'batching / memory behaviour',
    pattern: /\b(find_each|in_batches|find_in_batches|pluck|select\s*\()\b/,
    reason: 'This suggests the code is controlling memory use or query payload size.',
    question: 'What changes if this relation is ordered or scoped before batching?'
  },
  {
    id: 'exception-boundary',
    minLevel: 'senior',
    title: 'exception boundary',
    pattern: /\b(rescue\s+(StandardError|Exception)?|catch\s*\(|try\s*\{|except\s+Exception|catch\s*\([^)]*Exception)/,
    reason: 'Error boundaries are design boundaries: they decide what gets retried, hidden, logged, or escalated.',
    question: 'Should this failure be swallowed, retried, or made visible to the caller?'
  },
  {
    id: 'async-concurrency',
    minLevel: 'senior',
    title: 'async/concurrency edge case',
    pattern: /\b(Promise\.all|Promise\.allSettled|async\s+function|await\s+|Thread\.|Mutex|Semaphore|Concurrent|parallel|run_in_background)\b/,
    reason: 'Concurrency usually moves bugs from syntax into ordering, cancellation, and shared state.',
    question: 'What happens if one branch fails after another branch already caused a side effect?'
  },
  {
    id: 'vue-reactivity',
    minLevel: 'senior',
    title: 'Vue reactivity detail',
    pattern: /\b(ref|reactive|computed|watch|watchEffect|toRefs|shallowRef)\s*\(/,
    reason: 'Vue reactivity is simple until identity, destructuring, and watchers enter the picture.',
    question: 'Would destructuring this value preserve reactivity?'
  },
  {
    id: 'typescript-modeling',
    minLevel: 'senior',
    title: 'TypeScript type modelling',
    pattern: /\b(type\s+[A-Z]\w*\s*=|interface\s+[A-Z]\w*|Record<|Partial<|Pick<|Omit<|Extract<|Exclude<)/,
    reason: 'This is probably shaping a domain boundary, not just satisfying the compiler.',
    question: 'Is this type describing API input, internal state, or persisted data?'
  },
  {
    id: 'service-boundary',
    minLevel: 'staff',
    title: 'service/boundary design',
    pattern: /\b(Service|Interactor|Command|Repository|Adapter|Gateway|Facade|UseCase|Policy)\b/,
    reason: 'This may be defining ownership: who coordinates work versus who owns domain rules.',
    question: 'Which part of this boundary should be stable if the UI or datastore changes?'
  },
  {
    id: 'jobs-idempotency',
    minLevel: 'staff',
    title: 'background job / idempotency',
    pattern: /\b(Sidekiq|ActiveJob|perform_async|perform_later|queue|worker|job|retry|idempotent|dedupe|deduplicate)\b/i,
    reason: 'Background work often runs at-least-once, so duplicate execution becomes part of the architecture.',
    question: 'What prevents this from doing the same side effect twice?'
  },
  {
    id: 'observability',
    minLevel: 'staff',
    title: 'observability / operational debugging',
    pattern: /\b(logger|log\.|metrics|counter|histogram|trace|span|telemetry|instrument|Sentry|Datadog|OpenTelemetry)\b/,
    reason: 'This is where future debugging is designed, not merely where messages are printed.',
    question: 'Would this signal let you distinguish user error from system failure?'
  },
  {
    id: 'feature-flag',
    minLevel: 'staff',
    title: 'feature flag / rollout path',
    pattern: /\b(feature[_-]?flag|flipper|rollout|gradual|percentage|enabled_for|toggle)\b/i,
    reason: 'Rollouts are architecture: they affect reversibility, migrations, and support risk.',
    question: 'What happens to old data if this flag is rolled back?'
  },
  {
    id: 'cache-invalidation',
    minLevel: 'staff',
    title: 'cache invalidation',
    pattern: /\b(cache|memoize|memoized|Rails\.cache|Redis|expires_in|etag|stale\?|invalidate)\b/,
    reason: 'Caching turns a data problem into a freshness and invalidation problem.',
    question: 'What event makes this cached value wrong?'
  },
  {
    id: 'runtime-internals',
    minLevel: 'wizard',
    title: 'runtime/internal behaviour',
    pattern: /\b(method_missing|define_method|Proxy|Reflect\.|Object\.defineProperty|WeakMap|WeakRef|FinalizationRegistry|ObjectSpace|GC\.|Fiber|Ractor)\b/,
    reason: 'This relies on runtime behaviour that can surprise even experienced developers.',
    question: 'What assumption does this make about identity, dispatch, or garbage collection?'
  },
  {
    id: 'advanced-ts',
    minLevel: 'wizard',
    title: 'advanced TypeScript type mechanics',
    pattern: /\b(infer\b|keyof\b|as const|satisfies\b|extends\s+keyof|readonly\s+\[|\bnever\b|unknown\b)/,
    reason: 'This is using the type system as logic, which can be powerful and opaque.',
    question: 'What exact value space is being narrowed or excluded here?'
  },
  {
    id: 'junior-syntax',
    minLevel: 'junior',
    title: 'syntax/idiom worth noticing',
    pattern: /(\?\.|\?\?|=>|\.map\(|\.filter\(|\.reduce\(|\bconst\b|\blet\b|\blambda\b|->\s*\{|do\s*\|)/,
    reason: 'There is a small language idiom here that is worth recognising quickly while reading code.',
    question: 'What value does this expression return when the left side is nil/null/undefined?'
  }
];

function bestRule(text, userLevel) {
  const userIdx = levelIndex(userLevel);
  const candidates = [];
  for (const rule of RULES) {
    if (!rule.pattern.test(text)) continue;
    const idx = levelIndex(rule.minLevel);
    // Pick at-level or one-above-level insights. Junior also gets junior syntax.
    if (idx < Math.max(0, userIdx - 1) || idx > Math.min(3, userIdx + 1)) continue;
    const score = 50 + idx * 10 + (idx === userIdx ? 20 : 0);
    candidates.push({ ...rule, score });
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0];
}

function shouldNudge(cwd, spot, config) {
  if (!config.nudges) return false;
  if (spot.score < config.minScore) return false;
  const file = statePath(cwd);
  const state = readJson(file, {});
  const now = Date.now();
  const last = Number(state.lastNudgeAt || 0);
  if (now - last < config.throttleSeconds * 1000) return false;
  writeJson(file, { ...state, lastNudgeAt: now, lastSpotId: spot.id });
  return true;
}

function main() {
  const input = readStdinJson();
  const cwd = input.cwd || process.cwd();
  const config = getConfig(cwd);
  const filePath = pickPath(input);

  if (isSensitivePath(filePath)) return;

  const text = pickText(input);
  if (!text || text.length < 20) return;

  const rule = bestRule(text, config.level);
  if (!rule) return;

  const spot = {
    id: shortId(),
    ts: new Date().toISOString(),
    session_id: input.session_id || null,
    cwd,
    userLevel: config.level,
    detectedLevel: rule.minLevel,
    score: rule.score,
    tool: input.tool_name || 'unknown',
    path: filePath ? path.relative(cwd, filePath) || filePath : '',
    title: rule.title,
    reason: rule.reason,
    question: rule.question,
    snippet: sanitizeSnippet(text)
  };

  appendSpot(cwd, spot, config.maxSpots);

  if (shouldNudge(cwd, spot, config)) {
    const where = spot.path ? ` in ${spot.path}` : '';
    const btwPrompt = [
      '/btw',
      `In 80 words, explain this Anti-rust ${spot.userLevel}-level finding: ${spot.title}${where}.`,
      `Why it matters: ${spot.reason}`,
      `Give me one one-line quiz: ${spot.question}`
    ].join(' ');

    const msg = [
      `Anti-rust: just saw something interesting for your ${spot.userLevel} level — ${spot.title}${where}.`,
      'Side lesson while work continues:',
      btwPrompt,
      `Deep dive later: /anti-rust:tips ${spot.id}`
    ].join('\n');

    process.stdout.write(JSON.stringify({ systemMessage: msg, suppressOutput: true }));
  }
}

main();
