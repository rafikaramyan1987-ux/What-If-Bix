#!/usr/bin/env node
// Builds a ready-to-upload posting folder from rendered heist videos (out/heists/<id>/).
//   node pipeline/heist-pack.mjs <destDir> <id>...      (ids in posting order)
// Each video's files are copied with a "NN-YYYY-MM-DD-HHhMM-<format>-<id>" prefix, and
// posting-schedule.csv lists channel, date, time, format, title, files and length.
// Dates come from docs/heists/plan.yaml when the id has a `planIndex` there, else from --date.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './lib/produce.mjs';

const args = process.argv.slice(2);
const [dest, ...ids] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!dest || !ids.length) {
  console.error('usage: node pipeline/heist-pack.mjs <destDir> <id>... [--schedule id=YYYY-MM-DD@HH:MM,...]');
  process.exit(2);
}
const schedArg = (args[args.indexOf('--schedule') + 1] ?? '').split(',').filter(Boolean);
const when = Object.fromEntries(schedArg.map((s) => {
  const [id, dt] = s.split('=');
  const [date, time] = dt.split('@');
  return [id, { date, time }];
}));

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
fs.mkdirSync(dest, { recursive: true });
const rows = [['n', 'channel', 'date', 'time', 'format', 'title', 'video', 'cover', 'captions', 'metadata', 'length_s']];
ids.forEach((id, i) => {
  const src = path.join(ROOT, 'out', 'heists', id);
  const meta = JSON.parse(fs.readFileSync(path.join(src, `${id}.json`), 'utf8'));
  const w = when[id] ?? { date: '', time: meta.format === 'short' ? '17:00' : '19:00' };
  const prefix = `${String(i + 1).padStart(2, '0')}-${w.date || 'date'}-${w.time.replace(':', 'h')}-${meta.format}-${id}`;
  const copy = (f, ext) => {
    const from = path.join(src, f);
    if (!fs.existsSync(from)) return '';
    const to = `${prefix}${ext}`;
    fs.copyFileSync(from, path.join(dest, to));
    return to;
  };
  const lang = meta.defaultLanguage;
  const video = copy(`${id}.mp4`, '.mp4');
  const cover = copy(meta.format === 'short' ? `${id}-cover.png` : `${id}-thumbnail.png`, meta.format === 'short' ? '-cover.png' : '-thumbnail.png');
  const captions = copy(`${id}.${lang}.srt`, `.${lang}.srt`);
  const txt = copy(`${id}.txt`, '.txt');
  rows.push([i + 1, meta.channel, w.date, w.time, meta.format, meta.title, video, cover, captions, txt, meta.duration]);
});
fs.writeFileSync(path.join(dest, 'posting-schedule.csv'), '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n');
console.log(`pack -> ${dest} (${ids.length} videos)`);
