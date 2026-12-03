#!/usr/bin/env node
// "Famous heists" season (What If Bix + MarMila, Dec 2026 – Jan 2027).
//
// Each heist is ONE video: either a standalone vertical Short (format: short, ~40 s) or a long
// video (format: long, 4–8 min). Scripts live in episodes/heists/<channel>/<id>.yaml.
//
//   node pipeline/heists.mjs build <script.yaml> [--out out/heists] [--only video,cover,meta]
//   node pipeline/heists.mjs check <script.yaml>...     (TTS + timeline + checks, no render)
//
// Short = the story scenes, then a loop scene that repeats the opening picture while the
// narrator asks the end question and says the subscribe line (spoken + animated SUBSCRIBE
// button on screen). The hook banner is on screen from frame 0; the question replaces it at the end.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { loadEpisode } from './lib/script.mjs';
import { channelVoice, log, mixAudio, narrateAndTime, openRenderer, ROOT } from './lib/produce.mjs';
import { buildChapters, buildSrt, fmtTime, shortSource } from './lib/metadata.mjs';
import { showFromFrameZero } from './lib/shorts.mjs';
import { pacingBeats } from './lib/tiktok.mjs';
import { checkShort, loadShortLayout } from './lib/framing.mjs';

export const SHORT_RANGE = [32, 50]; // seconds (target ≈ 40)
export const LONG_RANGE = [300, 375]; // 5–6 min (6:15 max)
export const CTA = {
  en: 'Subscribe for more interesting videos!',
  fr: 'Abonne-toi pour plus de vidéos intéressantes !',
};
export const VOICE_CREDIT = {
  en: 'Narration voice: Piper TTS, en_US LibriTTS voice (CC BY 4.0).',
  fr: 'Voix off : Piper TTS, voix fr_FR « siwis » (SIWIS, CC BY 4.0).',
};
const L = {
  en: {
    sources: 'Sources (court records, news archives, official statements):',
    chapters: 'Chapters:',
    note: 'Facts come from the sources below. Parts introduced with "what if" are imagined for fun and clearly marked as such. Animated cartoon, not a reconstruction.',
    music: 'Animation, music and sound effects: made with code (What If Bix factory).',
  },
  fr: {
    sources: 'Sources (décisions de justice, archives de presse, communiqués officiels) :',
    chapters: 'Chapitres :',
    note: 'Les faits viennent des sources ci-dessous. Les passages « et si… » sont imaginés pour le divertissement et présentés comme tels. Dessin animé, pas une reconstitution.',
    music: 'Animation, musique et bruitages : générés par code.',
  },
};

const args = process.argv.slice(2);
const flag = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};

/** The loop scene: the opening picture again (props shown fully), narrating question + CTA. */
export const loopScene = (first, question, cta) => {
  // the opening picture: props visible at frame 0, with every word-timed change removed
  const props = (first.props ?? [])
    .filter((p) => p.at === undefined || (typeof p.at === 'number' && p.at <= 0.1))
    .map(({ at: _a, ...p }) => Object.fromEntries(Object.entries(p).filter(([, v]) => !(typeof v === 'string' && v.startsWith('@')))));
  const firstCue = (first.bix ?? [])[0] ?? { at: 0, action: 'idle' };
  return {
    id: '_loop',
    background: first.background,
    bixStart: first.bixStart,
    bixScale: first.bixScale,
    bixFacing: first.bixFacing,
    props,
    bix: [{ ...firstCue, at: 0 }, { at: '@start+0.2', action: 'think' }, { at: `@${cta.split(/\s+/)[0].replace(/[^\p{L}\p{N}'-]/gu, '')}`, action: 'point' }],
    camera: first.camera,
    narration: `${question} ${cta}`,
    lead: 0.1,
    tail: 0.6,
    transition: 'cut',
    autoSfx: false,
  };
};

export const shortEpLike = (ep) => {
  const lang = ep.language ?? 'en';
  const cta = ep.cta ?? CTA[lang];
  const scenes = ep.scenes.map((s, i) => {
    const m = { ...s, transition: i === 0 ? 'cut' : s.transition ?? 'cut' };
    delete m.chapter;
    m.lead = s.lead ?? (i === 0 ? 0.05 : 0.12);
    m.tail = s.tail ?? 0.12;
    return m;
  });
  return {
    id: ep.id,
    title: ep.title,
    voice: ep.voice,
    character: ep.character ?? 'bix2',
    ...(ep.language ? { language: ep.language } : {}),
    music: { style: 'tense', gain: 0.14, duck: 0.5, ...(ep.music ?? {}), offset: 19.2, fadeOut: 0 },
    scenes: [...scenes, loopScene(ep.scenes[0], ep.question, cta)],
  };
};

/** Tighter pauses for Shorts (fast pacing), a little looser than the 15–25 s TikTok cuts. */
const tighten = (plan) => {
  for (const p of plan) for (const seg of p.segments) {
    seg.pause = Math.min(seg.pause * 0.7, 0.5);
    if (seg.extra) seg.extra *= 0.6;
  }
};

const finishShort = (ep, manifest, audio) => {
  const m = { ...manifest, format: 'short', width: 1080, height: 1920, timeOffset: 0, hook: String(ep.hook).toUpperCase(), scenes: showFromFrameZero(manifest.scenes) };
  if (m.captions.length) m.captions = [{ ...m.captions[0], start: 0 }, ...m.captions.slice(1)];
  const loop = m.scenes[m.scenes.length - 1];
  const { beats } = pacingBeats(m, audio.narration);
  m.tiktok = { beats, question: ep.question, questionAt: loop.start };
  const last = audio.narration[audio.narration.length - 1];
  m.subscribeAt = Math.max(loop.start + 0.5, last.at - 0.1);
  return m;
};

export const shortProblems = (m) => {
  const out = [];
  const d = m.duration;
  if (d < SHORT_RANGE[0] || d > SHORT_RANGE[1]) out.push(`length ${d.toFixed(1)} s outside ${SHORT_RANGE.join('–')} s`);
  const first = m.captions[0]?.words[0]?.start ?? Infinity;
  if (first > 0.3) out.push(`first word at ${first.toFixed(2)} s (max 0.3 s)`);
  return out;
};

const hashtagLine = (ep) => (ep.hashtags ?? []).join(' ');

/** YouTube metadata for one heist video. */
export const heistMetadata = (ep, manifest) => {
  const lang = ep.language ?? 'en';
  const t = L[lang];
  const short = ep.format === 'short';
  const chapters = short ? [] : buildChapters(manifest);
  const desc = [
    String(ep.description ?? '').trim(),
    '',
    ...(chapters.length ? [t.chapters, ...chapters.map((c) => `${fmtTime(c.time)} ${c.title}`), ''] : []),
    t.note,
    '',
    t.sources,
    ...(ep.sources ?? []).map((s) => `• ${shortSource(s)}`),
    '',
    VOICE_CREDIT[lang],
    t.music,
    '',
    `${hashtagLine(ep)}${short ? ' #Shorts' : ''}`.trim(),
  ].join('\n').replace(/\n{3,}/g, '\n\n');
  const tags = [...new Set(ep.tags ?? [])];
  let n = 0;
  return {
    id: ep.id,
    channel: ep.channel,
    format: ep.format,
    title: ep.title,
    description: desc,
    hashtags: ep.hashtags ?? [],
    tags: tags.filter((x) => (n += x.length + 1) <= 480),
    pinnedComment: ep.question ?? ep.pinnedQuestion ?? '',
    duration: Math.round(manifest.duration * 10) / 10,
    chapters: chapters.map((c) => ({ time: fmtTime(c.time), title: c.title })),
    categoryId: 27,
    madeForKids: false,
    defaultLanguage: lang,
  };
};

export const metaText = (meta, files) => [
  `TITLE: ${meta.title}`,
  '',
  'DESCRIPTION:',
  meta.description,
  '',
  `HASHTAGS: ${meta.hashtags.join(' ')}`,
  `TAGS: ${meta.tags.join(', ')}`,
  meta.pinnedComment ? `PINNED COMMENT: ${meta.pinnedComment}` : '',
  `LENGTH: ${fmtTime(meta.duration)} (${meta.duration} s)`,
  `FILES: ${files.join(', ')}`,
  '',
].filter((l) => l !== null).join('\n');

/** TTS + timeline (+ checks) for one heist script. */
export const prepare = async (file, build) => {
  const ep = loadEpisode(file);
  fs.mkdirSync(build, { recursive: true });
  const voice = channelVoice(ep);
  if (ep.format === 'short') {
    const epLike = shortEpLike(ep);
    const r = narrateAndTime(epLike, 'short', { build, voice, tweakPlan: tighten });
    const manifest = finishShort(ep, r.manifest, r.audio);
    const layout = await loadShortLayout(ROOT);
    const problems = [...shortProblems(manifest), ...checkShort(layout, manifest, 3)];
    return { ep, epLike, manifest, audio: r.audio, problems };
  }
  const r = narrateAndTime(ep, 'long', { build, voice });
  const d = r.manifest.duration;
  const problems = d < LONG_RANGE[0] || d > LONG_RANGE[1] ? [`length ${d.toFixed(0)} s outside ${LONG_RANGE.join('–')} s`] : [];
  return { ep, epLike: ep, manifest: r.manifest, audio: r.audio, problems };
};

export const buildOne = async (file, outRoot, only = new Set(['video', 'cover', 'meta'])) => {
  const id = loadEpisode(file).id;
  const build = path.join(ROOT, 'build', id);
  const out = path.join(outRoot, id);
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  const { ep, epLike, manifest, audio, problems } = await prepare(file, build);
  log(`${id} (${ep.format}): ${manifest.duration.toFixed(1)} s${problems.length ? `\n  PROBLEM ${problems.join('\n  PROBLEM ')}` : ' — OK'}`);
  if (problems.length && !args.includes('--force')) throw new Error(`${id}: checks failed`);
  const short = ep.format === 'short';
  const lang = ep.language ?? 'en';
  const R = await openRenderer();
  const files = [];
  if (only.has('video')) {
    const music = short ? epLike.music : { style: 'tense', ...(ep.music ?? {}) };
    const mix = mixAudio(manifest, audio, music, short ? 'short' : 'long', { build });
    let last = -1;
    await R.video(manifest, mix, path.join(out, `${id}.mp4`), path.join(build, 'silent.mp4'), ({ progress }) => {
      const p = Math.floor(progress * 10);
      if (p !== last) { last = p; log(`  render ${p * 10}%`); }
    });
    fs.writeFileSync(path.join(out, `${id}.${lang}.srt`), buildSrt(manifest.captions));
    files.push(`${id}.mp4`, `${id}.${lang}.srt`);
  }
  if (only.has('cover')) {
    if (short) {
      // cover = the hook frame (what the feed shows); 1080x1920
      await R.still(manifest, Math.round(0.6 * manifest.fps), path.join(out, `${id}-cover.png`));
      files.push(`${id}-cover.png`);
    } else if (ep.thumbnail) {
      const props = { background: { type: 'space' }, props: [], character: ep.character ?? 'bix2', lang, ...ep.thumbnail };
      await R.still(props, 0, path.join(out, `${id}-thumbnail.png`), 1, 'Thumbnail');
      files.push(`${id}-thumbnail.png`);
    }
  }
  if (only.has('meta')) {
    const meta = heistMetadata(ep, manifest);
    fs.writeFileSync(path.join(out, `${id}.json`), JSON.stringify({ ...meta, files }, null, 2));
    fs.writeFileSync(path.join(out, `${id}.txt`), metaText(meta, files));
  }
  log(`${id} done in ${((Date.now() - t0) / 60000).toFixed(1)} min -> ${path.relative(ROOT, out)}`);
  return { id, out, duration: manifest.duration };
};

const main = async () => {
  const [cmd, ...rest] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
  if (cmd === 'check') {
    let bad = 0;
    for (const f of rest) {
      const id = loadEpisode(f).id;
      const { ep, manifest, problems } = await prepare(f, path.join(ROOT, 'build', id));
      console.log(`${problems.length ? 'FAIL' : 'ok  '} ${id} (${ep.format}) ${manifest.duration.toFixed(1)} s${problems.length ? ` — ${problems.join('; ')}` : ''}`);
      if (problems.length) bad++;
    }
    process.exit(bad ? 1 : 0);
  }
  if (cmd === 'build') {
    const only = new Set(flag('only', 'video,cover,meta').split(','));
    const outRoot = path.resolve(flag('out', path.join(ROOT, 'out', 'heists')));
    for (const f of rest) await buildOne(f, outRoot, only);
    return;
  }
  console.error('usage: node pipeline/heists.mjs build|check <script.yaml>...');
  process.exit(2);
};

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  main().catch((e) => {
    console.error('[heists] ERROR', e.message);
    process.exit(1);
  });
}
export { YAML };
