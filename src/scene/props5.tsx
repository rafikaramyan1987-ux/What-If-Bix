import React from 'react';
import { C, FONT, TITLE_FONT } from '../theme';
import { Spec } from '../types';
import { clamp, easeInOut, num, popIn, rng, str, vec } from '../util';
import { GROUND_Y } from './backgrounds';

// Props for the "famous heists" season (What If Bix + MarMila, Dec 2026): bank vault door,
// painting (with an empty-frame state), gem, cash, police car, mail train, armoured van,
// newspaper front page, display case, judge's gavel, safe-deposit wall, CCTV camera and a
// route map. All generic cartoon objects: no real logos, no real artworks, no method detail.

type PP = { spec: Spec; t: number };
const appearK = (spec: Spec, t: number, d = 0.35) => (spec.at === undefined ? 1 : popIn((t - num(spec.at, 0)) / d));
const started = (spec: Spec, t: number) => spec.at === undefined || t >= num(spec.at, 0);
const timeOf = (v: unknown) => (typeof v === 'number' ? v : undefined);
const after = (v: unknown, t: number) => {
  const a = timeOf(v);
  return a !== undefined && t >= a;
};
const moveXY = (spec: Spec, t: number, def: [number, number]): [number, number] => {
  let [x, y] = [num(spec.x, def[0]), num(spec.y, def[1])];
  if (spec.to) {
    const [x1, y1] = vec(spec.from, [x, y]);
    const [x2, y2] = vec(spec.to, [x, y]);
    const k = easeInOut(clamp((t - num(spec.moveAt, num(spec.at, 0))) / num(spec.dur, 1)));
    x = x1 + (x2 - x1) * k;
    y = y1 + (y2 - y1) * k;
  }
  return [x, y];
};
const Label: React.FC<{ text: string; y: number; size?: number; color?: string }> = ({ text, y, size = 46, color = '#fff' }) => (
  <text y={y} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={size} fill={color} stroke={C.ink} strokeWidth={size * 0.17} paintOrder="stroke">{text}</text>
);
const Sparkle: React.FC<{ x: number; y: number; k: number; color?: string }> = ({ x, y, k, color = '#ffffff' }) => (
  <path d={`M ${x} ${y - k} Q ${x} ${y} ${x + k} ${y} Q ${x} ${y} ${x} ${y + k} Q ${x} ${y} ${x - k} ${y} Q ${x} ${y} ${x} ${y - k} Z`} fill={color} />
);

/** Round bank-vault door (anchor = centre). openAt swings it open on a golden glow. */
export const Vault: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const s = num(spec.s, 1) * appearK(spec, t);
  const R = 230;
  const openAt = timeOf(spec.openAt);
  const open = openAt !== undefined ? easeInOut(clamp((t - openAt) / 1.2)) : 0;
  const spin = openAt !== undefined ? clamp((t - openAt + 0.6) / 0.6) * 300 : (t * 6) % 360;
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, 520)}) scale(${s})`}>
      <rect x={-R - 50} y={-R - 50} width={2 * R + 100} height={2 * R + 100} rx={30} fill="#5d6585" stroke={C.ink} strokeWidth={9} />
      <circle r={R + 12} fill="#2a2f4a" stroke={C.ink} strokeWidth={8} />
      {open > 0 && (
        <g>
          <circle r={R} fill="#ffcf4a" opacity={0.95} />
          {[-1, 0, 1].map((i) => <rect key={i} x={-120 + i * 70} y={60 - Math.abs(i) * 10} width={110} height={50} rx={6} fill="#ffb020" stroke={C.ink} strokeWidth={5} />)}
          <rect x={-60} y={20} width={110} height={50} rx={6} fill="#ffd447" stroke={C.ink} strokeWidth={5} />
          {[0, 1, 2, 3].map((i) => <Sparkle key={i} x={-130 + i * 90} y={-60 + (i % 2) * 40} k={14 + 6 * Math.sin(t * 6 + i)} />)}
        </g>
      )}
      <g transform={`translate(${-R * 1.05 * open} 0) scale(${1 - 0.78 * open} 1)`}>
        <circle r={R} fill="#b9c0d6" stroke={C.ink} strokeWidth={10} />
        <circle r={R * 0.82} fill="none" stroke="#8b93ad" strokeWidth={10} />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * R * 0.91} cy={Math.sin(a) * R * 0.91} r={9} fill="#8b93ad" stroke={C.ink} strokeWidth={3} />;
        })}
        <g transform={`rotate(${spin})`}>
          {[0, 60, 120].map((a) => <rect key={a} x={-R * 0.62} y={-9} width={R * 1.24} height={18} rx={9} fill="#8b93ad" stroke={C.ink} strokeWidth={5} transform={`rotate(${a})`} />)}
          <circle r={38} fill="#d9deec" stroke={C.ink} strokeWidth={7} />
        </g>
      </g>
      {spec.label !== undefined && <Label text={str(spec.label, '')} y={-R - 75} />}
    </g>
  );
};

/** Framed painting (anchor = centre). art: portrait|landscape|abstract|flowers|sea. stolenAt / stolen: true leave an empty frame. */
export const Painting: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const s = num(spec.s, 1) * appearK(spec, t);
  const w = num(spec.w, 300);
  const h = num(spec.h, 380);
  const gone = spec.stolen === true || after(spec.stolenAt, t);
  const fade = timeOf(spec.stolenAt) !== undefined ? clamp((t - num(spec.stolenAt, 0)) / 0.3) : gone ? 1 : 0;
  const art = str(spec.art, 'portrait');
  const frame = str(spec.frame, '#d9a441');
  const r = rng(num(spec.seed, 3));
  const Art = () => {
    if (art === 'landscape') return (
      <g>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#8fd3ff" />
        <circle cx={w * 0.22} cy={-h * 0.22} r={w * 0.1} fill="#ffd447" />
        <path d={`M ${-w / 2} ${h * 0.12} Q ${-w * 0.1} ${-h * 0.15} ${w * 0.15} ${h * 0.05} T ${w / 2} ${-h * 0.02} L ${w / 2} ${h / 2} L ${-w / 2} ${h / 2} Z`} fill="#3fcf6e" />
        <path d={`M ${-w / 2} ${h * 0.3} Q 0 ${h * 0.18} ${w / 2} ${h * 0.32} L ${w / 2} ${h / 2} L ${-w / 2} ${h / 2} Z`} fill="#25a352" />
      </g>
    );
    if (art === 'sea') return (
      <g>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#2b3a7a" />
        <path d={`M ${-w / 2} ${h * 0.05} Q ${-w * 0.25} ${-h * 0.1} 0 ${h * 0.05} T ${w / 2} ${h * 0.05} L ${w / 2} ${h / 2} L ${-w / 2} ${h / 2} Z`} fill="#2f8cff" />
        <path d={`M ${-w * 0.1} ${h * 0.0} l ${w * 0.08} ${-h * 0.3} l ${w * 0.08} ${h * 0.3} Z`} fill="#fff" />
        <circle cx={w * 0.25} cy={-h * 0.3} r={w * 0.07} fill="#fff6d8" />
      </g>
    );
    if (art === 'flowers') return (
      <g>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#ffe7a8" />
        <path d={`M ${-w * 0.15} ${h * 0.4} L ${-w * 0.2} ${h * 0.12} L ${w * 0.2} ${h * 0.12} L ${w * 0.15} ${h * 0.4} Z`} fill="#3fa0d8" />
        {Array.from({ length: 7 }, (_, i) => (
          <circle key={i} cx={(r() - 0.5) * w * 0.55} cy={-h * 0.05 - r() * h * 0.3} r={w * 0.08} fill={['#ffb020', '#ff7a1a', '#ffd447'][i % 3]} stroke="#b0670a" strokeWidth={3} />
        ))}
      </g>
    );
    if (art === 'abstract') return (
      <g>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#fff6d8" />
        <rect x={-w * 0.4} y={-h * 0.4} width={w * 0.45} height={h * 0.35} fill={C.red} />
        <rect x={w * 0.1} y={-h * 0.4} width={w * 0.3} height={h * 0.6} fill={C.ocean} />
        <rect x={-w * 0.4} y={h * 0.05} width={w * 0.4} height={h * 0.35} fill={C.yellow} />
        <circle cx={w * 0.22} cy={h * 0.32} r={w * 0.1} fill={C.ink} />
      </g>
    );
    // generic portrait: a simple faceless bust on a dark background
    return (
      <g>
        <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#4a5a3a" />
        <path d={`M ${-w * 0.36} ${h / 2} Q ${-w * 0.3} ${h * 0.08} 0 ${h * 0.06} Q ${w * 0.3} ${h * 0.08} ${w * 0.36} ${h / 2} Z`} fill="#2a2018" />
        <ellipse cy={-h * 0.12} rx={w * 0.17} ry={h * 0.17} fill="#e8b98a" />
        <path d={`M ${-w * 0.19} ${-h * 0.1} Q ${-w * 0.2} ${-h * 0.36} 0 ${-h * 0.33} Q ${w * 0.2} ${-h * 0.36} ${w * 0.19} ${-h * 0.1} Q ${w * 0.12} ${-h * 0.26} 0 ${-h * 0.25} Q ${-w * 0.12} ${-h * 0.26} ${-w * 0.19} ${-h * 0.1} Z`} fill="#3a2a1a" />
      </g>
    );
  };
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, 420)}) scale(${s}) rotate(${num(spec.rot, 0)})`}>
      <rect x={-w / 2 - 34} y={-h / 2 - 34} width={w + 68} height={h + 68} rx={8} fill={frame} stroke={C.ink} strokeWidth={8} />
      <rect x={-w / 2 - 14} y={-h / 2 - 14} width={w + 28} height={h + 28} fill="none" stroke="#a5762a" strokeWidth={6} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#e9e2cf" stroke={C.ink} strokeWidth={5} />
      <g opacity={1 - fade}><Art /></g>
      {fade > 0 && (
        <g opacity={fade}>
          <path d={`M ${-w * 0.25} ${-h * 0.2} L ${w * 0.25} ${h * 0.2} M ${w * 0.25} ${-h * 0.2} L ${-w * 0.25} ${h * 0.2}`} stroke="#c7bfa8" strokeWidth={6} strokeLinecap="round" />
          <text y={h * 0.05} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={w * 0.3} fill="#b3ab94">?</text>
        </g>
      )}
      {spec.label !== undefined && <Label text={str(spec.label, '')} y={h / 2 + 100} size={42} />}
    </g>
  );
};

/** Gem / diamond with sparkles (anchor = centre). color, glow. */
export const Gem: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const [x, y] = moveXY(spec, t, [960, 480]);
  const s = num(spec.s, 1) * appearK(spec, t);
  const col = str(spec.color, '#7fe7ff');
  const bob = spec.float === true ? Math.sin(t * 2.4) * 10 : 0;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s}) rotate(${num(spec.rot, 0)})`}>
      <circle r={150} fill={col} opacity={0.18 + 0.08 * Math.sin(t * 4)} />
      <path d="M -110 -40 L -60 -95 L 60 -95 L 110 -40 L 0 105 Z" fill={col} stroke={C.ink} strokeWidth={8} strokeLinejoin="round" />
      <path d="M -110 -40 L 110 -40 M -60 -95 L -30 -40 L 0 105 L 30 -40 L 60 -95 M -30 -40 L 0 -95 L 30 -40" fill="none" stroke={C.ink} strokeWidth={4} opacity={0.6} />
      <path d="M -60 -95 L -30 -40 L -110 -40 Z" fill="#ffffff" opacity={0.45} />
      {[0, 1, 2].map((i) => <Sparkle key={i} x={[-120, 120, 40][i]} y={[-110, -70, -140][i]} k={10 + 8 * Math.abs(Math.sin(t * 3 + i * 2))} />)}
      {spec.label !== undefined && <Label text={str(spec.label, '')} y={180} size={44} />}
    </g>
  );
};

/** Cash: kind stack|bag; count stacks; fly: true makes banknotes flutter upward. */
export const Cash: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const [x, y] = moveXY(spec, t, [960, GROUND_Y]);
  const s = num(spec.s, 1) * appearK(spec, t);
  const kind = str(spec.kind, 'stack');
  const count = Math.max(1, Math.round(num(spec.count, 3)));
  const r = rng(num(spec.seed, 4));
  const bills = spec.fly === true ? Array.from({ length: 10 }, () => ({ x: (r() - 0.5) * 400, v: 60 + r() * 90, ph: r() * 6, sp: 1 + r() * 2 })) : [];
  const t0 = num(spec.at, 0);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {kind === 'bag' ? (
        Array.from({ length: count }, (_, i) => (
          <g key={i} transform={`translate(${(i - (count - 1) / 2) * 170} 0)`}>
            <path d="M -80 0 Q -110 -120 -40 -150 L 40 -150 Q 110 -120 80 0 Z" fill="#c9a36b" stroke={C.ink} strokeWidth={7} />
            <path d="M -40 -150 Q 0 -175 40 -150 L 30 -170 Q 0 -190 -30 -170 Z" fill="#a57f48" stroke={C.ink} strokeWidth={6} />
            <text y={-50} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={70} fill="#3d7a35">$</text>
          </g>
        ))
      ) : (
        Array.from({ length: count }, (_, i) => (
          <g key={i} transform={`translate(${(i - (count - 1) / 2) * 150} 0)`}>
            {Array.from({ length: 5 }, (_, j) => (
              <g key={j} transform={`translate(0 ${-j * 22})`}>
                <rect x={-65} y={-22} width={130} height={22} rx={3} fill="#8fd18a" stroke={C.ink} strokeWidth={4} />
                <rect x={-14} y={-22} width={28} height={22} fill="#e9f7d9" stroke={C.ink} strokeWidth={3} />
              </g>
            ))}
          </g>
        ))
      )}
      {bills.map((b, i) => {
        const lt = Math.max(0, t - t0);
        const by = -150 - ((b.v * lt) % 500);
        return (
          <g key={i} transform={`translate(${b.x + 30 * Math.sin(lt * b.sp + b.ph)} ${by}) rotate(${40 * Math.sin(lt * b.sp * 1.3 + b.ph)})`}>
            <rect x={-40} y={-18} width={80} height={36} rx={3} fill="#8fd18a" stroke={C.ink} strokeWidth={3} />
            <circle r={9} fill="#e9f7d9" />
          </g>
        );
      })}
      {spec.label !== undefined && <Label text={str(spec.label, '')} y={kind === 'bag' ? -200 : -150} size={44} />}
    </g>
  );
};

/** Police car (side view) with flashing lights; from/to/moveAt/dur to drive; facing -1 to face left. label default POLICE. */
export const PoliceCar: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const [x, y] = moveXY(spec, t, [960, GROUND_Y]);
  const s = num(spec.s, 1) * appearK(spec, t);
  const f = num(spec.facing, 1);
  const flash = Math.sin(t * 14) > 0;
  const wheel = (t * 400) % 360;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * f} ${s})`}>
      <path d="M -200 -40 L -200 -100 Q -190 -120 -150 -122 L -90 -125 L -50 -185 L 90 -185 L 140 -125 L 190 -118 Q 210 -110 210 -80 L 210 -40 Z" fill="#ffffff" stroke={C.ink} strokeWidth={8} strokeLinejoin="round" />
      <rect x={-200} y={-100} width={410} height={34} fill="#1f4fbf" />
      <path d="M -38 -170 L 80 -170 L 118 -128 L -70 -128 Z" fill="#9fd6ff" stroke={C.ink} strokeWidth={5} />
      <line x1={22} y1={-170} x2={22} y2={-128} stroke={C.ink} strokeWidth={5} />
      <rect x={-6} y={-208} width={56} height={22} rx={6} fill={flash ? '#ff4d5e' : '#7a2430'} stroke={C.ink} strokeWidth={4} />
      <rect x={-56} y={-208} width={52} height={22} rx={6} fill={flash ? '#1f3f8f' : '#2f8cff'} stroke={C.ink} strokeWidth={4} />
      {flash && <circle cx={22} cy={-200} r={70} fill="#ff4d5e" opacity={0.18} />}
      <g transform={`scale(${f} 1)`}>
        <text x={0} y={-74} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={30} fill="#fff">{str(spec.label, 'POLICE')}</text>
      </g>
      {[-120, 130].map((wx) => (
        <g key={wx} transform={`translate(${wx} -36) rotate(${wheel})`}>
          <circle r={40} fill={C.ink} />
          <circle r={18} fill="#b9c0d6" />
          <line x1={-18} y1={0} x2={18} y2={0} stroke={C.ink} strokeWidth={4} />
        </g>
      ))}
    </g>
  );
};

/** Train: locomotive + carriages on rails. from/to/moveAt/dur; cars; label on the first carriage. */
export const Train: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const [x, y] = moveXY(spec, t, [960, GROUND_Y]);
  const s = num(spec.s, 1) * appearK(spec, t);
  const cars = Math.max(0, Math.round(num(spec.cars, 2)));
  const col = str(spec.color, '#2f6a3a');
  const smoke = (t * 1.5) % 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <line x1={-2000} y1={6} x2={2000} y2={6} stroke="#6c5a4a" strokeWidth={10} />
      <g>
        <rect x={-130} y={-200} width={260} height={160} rx={14} fill={col} stroke={C.ink} strokeWidth={8} />
        <rect x={-110} y={-260} width={110} height={80} rx={8} fill={col} stroke={C.ink} strokeWidth={7} />
        <rect x={-92} y={-246} width={74} height={48} rx={6} fill="#ffe7a8" stroke={C.ink} strokeWidth={4} />
        <rect x={60} y={-250} width={40} height={60} fill="#3a3f5a" stroke={C.ink} strokeWidth={6} />
        <circle cx={140} cy={-110} r={20} fill="#ffe36a" stroke={C.ink} strokeWidth={5} />
        <circle cx={80 + smoke * 40} cy={-280 - smoke * 120} r={22 + smoke * 30} fill="#e9ecf5" opacity={0.8 * (1 - smoke)} />
        {[-80, 0, 80].map((wx) => <circle key={wx} cx={wx} cy={-30} r={30} fill={C.ink} stroke="#b9c0d6" strokeWidth={6} />)}
      </g>
      {Array.from({ length: cars }, (_, i) => (
        <g key={i} transform={`translate(${-310 - i * 300} 0)`}>
          <rect x={-135} y={-200} width={270} height={160} rx={10} fill={i === 0 ? '#c73a3a' : '#8b93ad'} stroke={C.ink} strokeWidth={8} />
          {[-80, 0, 80].map((wx) => <rect key={wx} x={wx - 28} y={-175} width={56} height={44} rx={5} fill="#d9e9ff" stroke={C.ink} strokeWidth={4} />)}
          {i === 0 && spec.label !== undefined && <text y={-92} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={34} fill="#fff" stroke={C.ink} strokeWidth={6} paintOrder="stroke">{str(spec.label, '')}</text>}
          {[-80, 80].map((wx) => <circle key={wx} cx={wx} cy={-30} r={26} fill={C.ink} stroke="#b9c0d6" strokeWidth={5} />)}
          <rect x={135} y={-70} width={40} height={12} fill={C.ink} />
        </g>
      ))}
    </g>
  );
};

/** Armoured cash van (side view); from/to/moveAt/dur; facing. */
export const ArmoredTruck: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const [x, y] = moveXY(spec, t, [960, GROUND_Y]);
  const s = num(spec.s, 1) * appearK(spec, t);
  const f = num(spec.facing, 1);
  const wheel = (t * 360) % 360;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * f} ${s})`}>
      <rect x={-230} y={-250} width={320} height={210} rx={12} fill="#9aa3bd" stroke={C.ink} strokeWidth={8} />
      {[-180, -100, -20, 50].map((rx) => <circle key={rx} cx={rx} cy={-230} r={6} fill="#5d6585" />)}
      <path d="M 90 -200 L 170 -200 L 225 -130 L 225 -40 L 90 -40 Z" fill="#7f88a6" stroke={C.ink} strokeWidth={8} strokeLinejoin="round" />
      <path d="M 105 -185 L 162 -185 L 205 -132 L 105 -132 Z" fill="#9fd6ff" stroke={C.ink} strokeWidth={5} />
      <rect x={-150} y={-180} width={160} height={70} rx={10} fill="#5d6585" stroke={C.ink} strokeWidth={5} />
      <g transform={`scale(${f} 1) translate(${-70 * f} -135)`}>
        <text textAnchor="middle" fontFamily={TITLE_FONT} fontSize={36} fill="#ffd447">{str(spec.label, '$ $ $')}</text>
      </g>
      {[-150, 150].map((wx) => (
        <g key={wx} transform={`translate(${wx} -36) rotate(${wheel})`}>
          <circle r={42} fill={C.ink} />
          <circle r={18} fill="#b9c0d6" />
          <line x1={-18} y1={0} x2={18} y2={0} stroke={C.ink} strokeWidth={4} />
        </g>
      ))}
    </g>
  );
};

/** Newspaper front page that spins in (anchor = centre): headline, sub, date. */
export const Newspaper: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const k = spec.at === undefined ? 1 : easeInOut(clamp((t - num(spec.at, 0)) / 0.6));
  const s = num(spec.s, 1) * k;
  const rot = num(spec.rot, -4) + (1 - k) * 540;
  const name = str(spec.name, 'THE DAILY BIX');
  const head = str(spec.headline, 'HEIST!').split('\n');
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, 480)}) rotate(${rot}) scale(${s})`}>
      <rect x={-300} y={-360} width={600} height={720} fill="#f6f1e3" stroke={C.ink} strokeWidth={8} />
      <text y={-290} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={58} fill={C.ink}>{name}</text>
      <line x1={-270} y1={-262} x2={270} y2={-262} stroke={C.ink} strokeWidth={5} />
      {spec.date !== undefined && <text y={-232} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill="#555">{str(spec.date, '')}</text>}
      {head.map((l, i) => (
        <text key={i} y={-150 + i * 84} textAnchor="middle" fontFamily={TITLE_FONT} fontSize={head.length > 2 ? 64 : 80} fill={i === 0 ? C.red : C.ink}>{l}</text>
      ))}
      <rect x={-260} y={-150 + head.length * 84 - 30} width={250} height={190} fill="#c9c2ad" stroke={C.ink} strokeWidth={4} />
      {Array.from({ length: 7 }, (_, i) => (
        <rect key={i} x={10} y={-150 + head.length * 84 - 30 + i * 28} width={250} height={12} rx={4} fill="#b3ab94" />
      ))}
      {spec.sub !== undefined && <text y={300} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={32} fill={C.ink}>{str(spec.sub, '')}</text>}
    </g>
  );
};

/** Museum display case on a plinth (anchor = floor point). item: gem|crown|egg|sword|vase; emptyAt / empty: true; alarmAt flashes. */
export const Vitrine: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const s = num(spec.s, 1) * appearK(spec, t);
  const empty = spec.empty === true || after(spec.emptyAt, t);
  const alarm = after(spec.alarmAt, t) && Math.sin(t * 12) > 0;
  const item = str(spec.item, 'gem');
  const Item = () => {
    if (item === 'crown') return (
      <g transform="translate(0 -330)">
        <path d="M -80 40 L -90 -40 L -45 0 L 0 -60 L 45 0 L 90 -40 L 80 40 Z" fill="#ffd447" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
        {[-45, 0, 45].map((cx) => <circle key={cx} cx={cx} cy={20} r={11} fill={cx === 0 ? C.red : '#2f8cff'} stroke={C.ink} strokeWidth={3} />)}
      </g>
    );
    if (item === 'cup') return (
      <g transform="translate(0 -250) scale(0.62)">
        <rect x={-70} y={-40} width={140} height={40} rx={6} fill="#5d4a7a" stroke={C.ink} strokeWidth={9} />
        <rect x={-45} y={-90} width={90} height={52} rx={6} fill="#ffcf4a" stroke={C.ink} strokeWidth={9} />
        <path d="M -18 -90 L -12 -150 L 12 -150 L 18 -90 Z" fill="#ffcf4a" stroke={C.ink} strokeWidth={8} />
        <path d="M -80 -290 Q -80 -160 0 -150 Q 80 -160 80 -290 Z" fill="#ffd447" stroke={C.ink} strokeWidth={10} strokeLinejoin="round" />
        <path d="M -80 -270 Q -135 -270 -120 -220 Q -108 -190 -66 -200 M 80 -270 Q 135 -270 120 -220 Q 108 -190 66 -200" fill="none" stroke={C.ink} strokeWidth={10} />
      </g>
    );
    if (item === 'egg') return (
      <g transform="translate(0 -330)">
        <ellipse rx={55} ry={72} fill="#ff9db0" stroke={C.ink} strokeWidth={7} />
        <path d="M -52 -10 Q 0 10 52 -10 M -46 30 Q 0 50 46 30" stroke="#ffd447" strokeWidth={8} fill="none" />
        {[-25, 0, 25].map((cx) => <circle key={cx} cx={cx} cy={-35} r={7} fill="#7fe7ff" />)}
      </g>
    );
    if (item === 'vase') return (
      <g transform="translate(0 -330)">
        <path d="M -30 -80 L 30 -80 L 25 -60 Q 80 -20 50 60 L -50 60 Q -80 -20 -25 -60 Z" fill="#2f8cff" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
        <path d="M -60 0 Q 0 20 60 0" stroke="#fff" strokeWidth={8} fill="none" />
      </g>
    );
    if (item === 'sword') return (
      <g transform="translate(0 -330) rotate(-20)">
        <rect x={-10} y={-110} width={20} height={150} fill="#d9deec" stroke={C.ink} strokeWidth={5} />
        <rect x={-45} y={35} width={90} height={16} rx={6} fill="#ffd447" stroke={C.ink} strokeWidth={5} />
        <rect x={-9} y={50} width={18} height={50} fill="#8a5a2a" stroke={C.ink} strokeWidth={5} />
      </g>
    );
    return (
      <g transform="translate(0 -330) scale(0.55)">
        <path d="M -110 -40 L -60 -95 L 60 -95 L 110 -40 L 0 105 Z" fill={str(spec.color, '#7fe7ff')} stroke={C.ink} strokeWidth={12} strokeLinejoin="round" />
        <Sparkle x={-110} y={-110} k={20 + 8 * Math.sin(t * 4)} />
      </g>
    );
  };
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, GROUND_Y)}) scale(${s})`}>
      <rect x={-110} y={-230} width={220} height={230} fill="#3a3f5a" stroke={C.ink} strokeWidth={8} />
      <rect x={-130} y={-250} width={260} height={30} fill="#5d6585" stroke={C.ink} strokeWidth={7} />
      {!empty && <Item />}
      <rect x={-120} y={-460} width={240} height={210} fill="#bfe9ff" opacity={alarm ? 0.55 : 0.3} stroke={C.ink} strokeWidth={6} />
      <path d="M -95 -440 L -60 -440 L -100 -380 Z" fill="#ffffff" opacity={0.6} />
      {alarm && <rect x={-120} y={-460} width={240} height={210} fill={C.red} opacity={0.3} />}
      {spec.label !== undefined && <Label text={str(spec.label, '')} y={-490} size={40} />}
    </g>
  );
};

/** Judge's gavel and block (anchor = block centre); hitAt strikes; label (e.g. a sentence) pops on the hit. */
export const Gavel: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const s = num(spec.s, 1) * appearK(spec, t);
  const hitAt = timeOf(spec.hitAt);
  let a = -35;
  if (hitAt !== undefined) {
    const d = t - hitAt;
    a = d < -0.25 ? -35 : d < 0 ? -35 - 25 * ((d + 0.25) / 0.25) : d < 0.15 ? 5 : -10;
  }
  const hit = hitAt !== undefined && t >= hitAt;
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, 620)}) scale(${s})`}>
      <ellipse cy={30} rx={150} ry={36} fill="#8a5a2a" stroke={C.ink} strokeWidth={7} />
      <rect x={-150} y={0} width={300} height={30} fill="#a8733a" />
      <ellipse cy={0} rx={150} ry={36} fill="#c48a4a" stroke={C.ink} strokeWidth={7} />
      <g transform={`translate(150 -40) rotate(${a} 0 0)`}>
        <rect x={-250} y={-12} width={260} height={24} rx={10} fill="#8a5a2a" stroke={C.ink} strokeWidth={6} />
        <rect x={-300} y={-55} width={90} height={110} rx={16} fill="#a8733a" stroke={C.ink} strokeWidth={7} />
        <rect x={-300} y={-20} width={90} height={14} fill="#ffd447" />
      </g>
      {hit && t - (hitAt ?? 0) < 0.4 && <path d="M -200 -60 l -40 -30 M -160 -90 l -10 -45 M -230 -10 l -50 0" stroke={C.ink} strokeWidth={7} strokeLinecap="round" />}
      {hit && spec.label !== undefined && <g transform={`translate(0 -170) scale(${popIn((t - (hitAt ?? 0)) / 0.35)})`}><Label text={str(spec.label, '')} y={0} size={54} color={C.yellow} /></g>}
    </g>
  );
};

/** Wall of safe-deposit boxes (anchor = centre). cols, rows; openAt pops some doors open (openCount). */
export const SafeBoxes: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const s = num(spec.s, 1) * appearK(spec, t);
  const cols = Math.round(num(spec.cols, 6));
  const rows = Math.round(num(spec.rows, 4));
  const cw = 110;
  const ch = 80;
  const r = rng(num(spec.seed, 8));
  const openAt = timeOf(spec.openAt);
  const n = Math.round(num(spec.openCount, Math.floor(cols * rows * 0.4)));
  const order = Array.from({ length: cols * rows }, (_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.i);
  const openSet = new Map(order.slice(0, n).map((i, j) => [i, j]));
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, 460)}) scale(${s})`}>
      <rect x={-(cols * cw) / 2 - 24} y={-(rows * ch) / 2 - 24} width={cols * cw + 48} height={rows * ch + 48} rx={12} fill="#5d6585" stroke={C.ink} strokeWidth={8} />
      {Array.from({ length: cols * rows }, (_, i) => {
        const cx = -(cols * cw) / 2 + (i % cols) * cw;
        const cy = -(rows * ch) / 2 + Math.floor(i / cols) * ch;
        const j = openSet.get(i);
        const open = openAt !== undefined && j !== undefined ? clamp((t - openAt - j * 0.08) / 0.25) : 0;
        return (
          <g key={i}>
            <rect x={cx + 6} y={cy + 6} width={cw - 12} height={ch - 12} fill={open > 0 ? '#1b1e33' : '#b9c0d6'} stroke={C.ink} strokeWidth={4} />
            {open > 0 && <rect x={cx + 20} y={cy + 30} width={40} height={22} fill="#ffd447" opacity={0.85} />}
            <g transform={`translate(${cx + 6} ${cy + 6}) scale(${1 - 0.85 * open} 1)`}>
              <rect width={cw - 12} height={ch - 12} fill="#d9deec" stroke={C.ink} strokeWidth={4} />
              <circle cx={(cw - 12) * 0.78} cy={(ch - 12) / 2} r={7} fill="#5d6585" />
            </g>
          </g>
        );
      })}
      {spec.label !== undefined && <Label text={str(spec.label, '')} y={-(rows * ch) / 2 - 60} />}
    </g>
  );
};

/** CCTV camera on a wall bracket (anchor = mount); sweeps; rec blinks. */
export const Cctv: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const s = num(spec.s, 1) * appearK(spec, t);
  const f = num(spec.facing, 1);
  const a = 18 + 14 * Math.sin(t * 0.9);
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, 260)}) scale(${s * f} ${s})`}>
      <rect x={-20} y={-40} width={40} height={60} rx={6} fill="#8b93ad" stroke={C.ink} strokeWidth={6} />
      <g transform={`rotate(${a})`}>
        {spec.beam !== false && <path d="M 150 0 L 520 -90 L 520 120 Z" fill="#fff6c0" opacity={0.18} />}
        <rect x={0} y={-8} width={40} height={16} fill="#5d6585" stroke={C.ink} strokeWidth={5} />
        <rect x={30} y={-34} width={130} height={64} rx={12} fill="#e9ecf5" stroke={C.ink} strokeWidth={7} />
        <circle cx={160} cy={-2} r={22} fill={C.ink} />
        <circle cx={60} cy={-18} r={7} fill={Math.sin(t * 6) > 0 ? C.red : '#6a2a30'} />
      </g>
    </g>
  );
};

/** Simple city map (anchor = centre) with an animated dotted route between pins. points: [[x,y]...] in map space (-1..1). */
export const RouteMap: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const s = num(spec.s, 1) * appearK(spec, t);
  const w = num(spec.w, 700);
  const h = num(spec.h, 480);
  const pts = (Array.isArray(spec.points) ? spec.points : [[-0.7, 0.5], [0.1, -0.1], [0.7, -0.5]]) as [number, number][];
  const P = pts.map(([px, py]) => [(px * w) / 2, (py * h) / 2]);
  const k = clamp((t - num(spec.drawAt, num(spec.at, 0))) / num(spec.dur, 2));
  let len = 0;
  const seg: number[] = [];
  for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); len += d; }
  const d = P.map((p, i) => `${i ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
  const labels = (Array.isArray(spec.labels) ? spec.labels : []) as string[];
  return (
    <g transform={`translate(${num(spec.x, 960)} ${num(spec.y, 480)}) scale(${s})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={16} fill="#eef3e2" stroke={C.ink} strokeWidth={8} />
      {[-0.5, 0, 0.5].map((g) => <line key={`h${g}`} x1={-w / 2} y1={(g * h) / 2} x2={w / 2} y2={(g * h) / 2 + 20} stroke="#d4dcc4" strokeWidth={18} />)}
      {[-0.6, -0.1, 0.4].map((g) => <line key={`v${g}`} x1={(g * w) / 2} y1={-h / 2} x2={(g * w) / 2 + 30} y2={h / 2} stroke="#d4dcc4" strokeWidth={18} />)}
      <path d={`M ${-w / 2} ${h * 0.25} Q 0 ${h * 0.05} ${w / 2} ${h * 0.3}`} stroke="#9fd6ff" strokeWidth={26} fill="none" />
      <path d={d} fill="none" stroke={C.red} strokeWidth={10} strokeDasharray="22 16" strokeLinecap="round" opacity={k > 0 ? 1 : 0} />
      {/* cover the part of the route not drawn yet */}
      {k < 1 && (() => {
        let rem = k * len;
        let i = 0;
        while (i < seg.length && rem > seg[i]) { rem -= seg[i]; i++; }
        if (i >= seg.length) return null;
        const a = P[i];
        const b = P[i + 1];
        const f = rem / seg[i];
        const cx = a[0] + (b[0] - a[0]) * f;
        const cy = a[1] + (b[1] - a[1]) * f;
        const rest = [[cx, cy], ...P.slice(i + 1)].map((p, j) => `${j ? 'L' : 'M'} ${p[0]} ${p[1]}`).join(' ');
        return <path d={rest} fill="none" stroke="#eef3e2" strokeWidth={16} strokeLinecap="round" />;
      })()}
      {P.map((p, i) => (
        <g key={i} transform={`translate(${p[0]} ${p[1]})`}>
          <path d="M 0 0 C -30 -40 -26 -70 0 -70 C 26 -70 30 -40 0 0 Z" fill={i === P.length - 1 ? C.red : C.purple} stroke={C.ink} strokeWidth={5} />
          <circle cy={-48} r={10} fill="#fff" />
          {labels[i] && <text y={44} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill={C.ink} stroke="#fff" strokeWidth={6} paintOrder="stroke">{labels[i]}</text>}
        </g>
      ))}
    </g>
  );
};


/** Generic golden trophy cup (not a replica of any real trophy). Anchor = base centre. wrapped: true shows it in a newspaper parcel. */
export const Trophy: React.FC<PP> = ({ spec, t }) => {
  if (!started(spec, t)) return null;
  const [x, y] = moveXY(spec, t, [960, 700]);
  const s = num(spec.s, 1) * appearK(spec, t);
  const unwrap = spec.wrapped === true ? 0 : timeOf(spec.unwrapAt) !== undefined ? clamp((t - num(spec.unwrapAt, 0)) / 0.5) : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${num(spec.rot, 0)})`}>
      {unwrap > 0 && (
        <g opacity={unwrap}>
          <circle cy={-170} r={150} fill="#ffd447" opacity={0.15 + 0.08 * Math.sin(t * 4)} />
          <rect x={-70} y={-40} width={140} height={40} rx={6} fill="#5d4a7a" stroke={C.ink} strokeWidth={7} />
          <rect x={-45} y={-90} width={90} height={52} rx={6} fill="#ffcf4a" stroke={C.ink} strokeWidth={7} />
          <path d="M -18 -90 L -12 -150 L 12 -150 L 18 -90 Z" fill="#ffcf4a" stroke={C.ink} strokeWidth={6} />
          <path d="M -80 -290 Q -80 -160 0 -150 Q 80 -160 80 -290 Z" fill="#ffd447" stroke={C.ink} strokeWidth={8} strokeLinejoin="round" />
          <path d="M -80 -270 Q -135 -270 -120 -220 Q -108 -190 -66 -200" fill="none" stroke={C.ink} strokeWidth={8} />
          <path d="M 80 -270 Q 135 -270 120 -220 Q 108 -190 66 -200" fill="none" stroke={C.ink} strokeWidth={8} />
          <path d="M -50 -270 Q -50 -200 -20 -180" stroke="#fff6c0" strokeWidth={10} fill="none" strokeLinecap="round" />
          <Sparkle x={70} y={-300} k={14 + 6 * Math.sin(t * 5)} />
        </g>
      )}
      {unwrap < 1 && (
        <g opacity={1 - unwrap}>
          <path d="M -95 0 L -110 -250 Q 0 -300 110 -250 L 95 0 Z" fill="#f1ead6" stroke={C.ink} strokeWidth={8} strokeLinejoin="round" />
          {[-200, -160, -120, -80].map((yy) => <line key={yy} x1={-80} y1={yy} x2={80} y2={yy - 6} stroke="#b3ab94" strokeWidth={8} strokeLinecap="round" />)}
          <path d="M -105 -140 Q 0 -120 105 -140" stroke="#8a5a2a" strokeWidth={6} fill="none" />
        </g>
      )}
      {spec.label !== undefined && <Label text={str(spec.label, '')} y={60} size={44} />}
    </g>
  );
};

export const PROPS5: Record<string, React.FC<PP>> = {
  vault: Vault, painting: Painting, gem: Gem, cash: Cash, policecar: PoliceCar, train: Train, armoredtruck: ArmoredTruck,
  newspaper: Newspaper, vitrine: Vitrine, gavel: Gavel, safeboxes: SafeBoxes, cctv: Cctv, routemap: RouteMap, trophy: Trophy,
};
