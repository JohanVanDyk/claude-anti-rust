#!/usr/bin/env node
'use strict';

const { LEVELS, getConfig, setConfig, dataDir } = require('./common');

function main() {
  const args = process.argv.slice(2).map(a => String(a).toLowerCase());
  const cwd = process.cwd();

  if (args.includes('show') || args.length === 0) {
    const cfg = getConfig(cwd);
    console.log(`Anti-rust config: level=${cfg.level}, nudges=${cfg.nudges}, throttleSeconds=${cfg.throttleSeconds}`);
    console.log(`Data dir: ${dataDir(cwd)}`);
    return;
  }

  const patch = {};
  const level = args.find(a => LEVELS.includes(a));
  if (level) patch.level = level;

  if (args.includes('off') || args.includes('disable') || args.includes('quiet')) patch.nudges = false;
  if (args.includes('on') || args.includes('enable')) patch.nudges = true;

  const throttleIdx = args.findIndex(a => a === 'throttle' || a === 'throttle-seconds');
  if (throttleIdx !== -1 && /^\d+$/.test(args[throttleIdx + 1] || '')) {
    patch.throttleSeconds = Number(args[throttleIdx + 1]);
  }

  if (Object.keys(patch).length === 0) {
    console.log('No valid config provided. Try: junior|senior|staff|wizard, on|off, throttle 600, or show.');
    process.exit(0);
  }

  const next = setConfig(cwd, patch);
  console.log(`Anti-rust config updated: level=${next.level || getConfig(cwd).level}, nudges=${next.nudges !== false}, throttleSeconds=${next.throttleSeconds || getConfig(cwd).throttleSeconds}`);
}

main();
