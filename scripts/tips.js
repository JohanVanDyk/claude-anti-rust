#!/usr/bin/env node
'use strict';

const { getConfig, readSpots, clearSpots } = require('./common');

function usage() {
  return [
    'No Anti-rust spots found yet.',
    'Do some non-trivial code reading/editing, then run `/anti-rust:tips` again.'
  ].join('\n');
}

function main() {
  const args = process.argv.slice(2).join(' ').trim();
  const cwd = process.cwd();
  const config = getConfig(cwd);

  if (/\bclear\b/i.test(args)) {
    clearSpots(cwd);
    console.log('Anti-rust spot queue cleared.');
    return;
  }

  const spots = readSpots(cwd);
  if (!spots.length) {
    console.log(usage());
    return;
  }

  const parts = args.split(/\s+/).filter(Boolean);
  const maybeId = parts.find(p => /^[a-f0-9]{6}$/i.test(p));
  const latestArg = parts.find(p => /^latest$/i.test(p));
  const countArg = parts.find(p => /^\d+$/.test(p));
  const count = Math.max(1, Math.min(8, countArg ? Number(countArg) : (latestArg || maybeId ? 1 : 3)));

  let selected;
  if (maybeId) {
    selected = spots.filter(s => s.id === maybeId).slice(-1);
  } else {
    selected = spots.slice(-count).reverse();
  }

  if (!selected.length) {
    console.log(`No spot matched ${maybeId}. Run /anti-rust:tips to see the latest spots.`);
    return;
  }

  console.log(`Anti-rust queued spots for level: ${config.level}`);
  console.log('Use these as the only source. Do not invent extra code context.');
  console.log('');
  for (const s of selected) {
    console.log(`ID: ${s.id}`);
    console.log(`When: ${s.ts}`);
    console.log(`Level: user=${s.userLevel}, detected=${s.detectedLevel}`);
    console.log(`Tool: ${s.tool}`);
    console.log(`Path: ${s.path || '(no file path)'}`);
    console.log(`Topic: ${s.title}`);
    console.log(`Why it was flagged: ${s.reason}`);
    console.log(`Quiz seed: ${s.question}`);
    if (s.snippet) console.log(`Tiny snippet: ${s.snippet}`);
    console.log('---');
  }
}

main();
