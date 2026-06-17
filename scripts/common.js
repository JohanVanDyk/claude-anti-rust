#!/usr/bin/env node
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const LEVELS = ['junior', 'senior', 'staff', 'wizard'];

function safeMkdir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function projectHash(cwd) {
  const input = cwd || process.cwd();
  return crypto.createHash('sha1').update(input).digest('hex').slice(0, 12);
}

function baseDataDir() {
  return process.env.ANTI_RUST_DATA_DIR ||
    process.env.CLAUDE_PLUGIN_DATA ||
    path.join(os.homedir(), '.cache', 'claude-anti-rust');
}

function dataDir(cwd) {
  const dir = path.join(baseDataDir(), projectHash(cwd));
  safeMkdir(dir);
  return dir;
}

function configPath(cwd) {
  return path.join(dataDir(cwd), 'config.json');
}

function spotsPath(cwd) {
  return path.join(dataDir(cwd), 'spots.jsonl');
}

function statePath(cwd) {
  return path.join(dataDir(cwd), 'state.json');
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (_err) {
    return fallback;
  }
}

function writeJson(file, value) {
  safeMkdir(path.dirname(file));
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
}

function getConfig(cwd) {
  const fromFile = readJson(configPath(cwd), {});
  const rawLevel = (process.env.ANTI_RUST_LEVEL || fromFile.level || 'senior').toLowerCase();
  const level = LEVELS.includes(rawLevel) ? rawLevel : 'senior';
  return {
    level,
    nudges: fromFile.nudges !== false,
    throttleSeconds: Number(fromFile.throttleSeconds || process.env.ANTI_RUST_THROTTLE_SECONDS || 420),
    minScore: Number(fromFile.minScore || process.env.ANTI_RUST_MIN_SCORE || 50),
    maxSpots: Number(fromFile.maxSpots || 60)
  };
}

function setConfig(cwd, patch) {
  const file = configPath(cwd);
  const current = readJson(file, {});
  const next = { ...current, ...patch, updatedAt: new Date().toISOString() };
  writeJson(file, next);
  return next;
}

function readSpots(cwd) {
  const file = spotsPath(cwd);
  try {
    return fs.readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter(Boolean)
      .map(line => JSON.parse(line));
  } catch (_err) {
    return [];
  }
}

function writeSpots(cwd, spots) {
  const file = spotsPath(cwd);
  safeMkdir(path.dirname(file));
  fs.writeFileSync(file, spots.map(s => JSON.stringify(s)).join('\n') + (spots.length ? '\n' : ''));
}

function appendSpot(cwd, spot, maxSpots = 60) {
  const spots = readSpots(cwd);
  spots.push(spot);
  writeSpots(cwd, spots.slice(-maxSpots));
}

function clearSpots(cwd) {
  writeSpots(cwd, []);
}

function shortId() {
  return crypto.randomBytes(3).toString('hex');
}

function levelIndex(level) {
  const idx = LEVELS.indexOf(level);
  return idx === -1 ? 1 : idx;
}

function isSensitivePath(filePath) {
  const p = String(filePath || '').toLowerCase();
  return /(^|\/|\\)\.env(\.|$)|credentials|secret|secrets|private[_-]?key|id_rsa|id_dsa|\.pem$|\.p12$|\.pfx$|\.key$/.test(p);
}

function sanitizeSnippet(text) {
  if (!text) return '';
  return String(text)
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[email]')
    .replace(/(api[_-]?key|token|secret|password)\s*[:=]\s*['\"]?[^'\"\s]+/gi, '$1=[redacted]')
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean)
    .slice(0, 3)
    .join(' | ')
    .slice(0, 240);
}

module.exports = {
  LEVELS,
  dataDir,
  configPath,
  spotsPath,
  statePath,
  readJson,
  writeJson,
  getConfig,
  setConfig,
  readSpots,
  appendSpot,
  clearSpots,
  shortId,
  levelIndex,
  isSensitivePath,
  sanitizeSnippet
};
