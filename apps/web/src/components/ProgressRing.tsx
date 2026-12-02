import type { ProgressRingResult } from '@habit/core/streakVisuals';
import type { Hue } from '@habit/core/repo';

const hueColors: Record<Hue, string> = {
  green: '#20a878', teal: '#38b6d6', blue: '#6c8cf0', purple: '#a37cf0',
  pink: '#f06aa8', red: '#f0675f', orange: '#f39a3c', yellow: '#c99f00',
};
const tierColors: Record<ProgressRingResult['tier'], string> = {
  perfect: '#16835d', high: '#20a878', moderate: '#d49a12', slip_warning: '#df766d', rest: '#aab2bd',
};
const maturityColors = ['#a7d7c1', '#84c7a8', '#5bb48f', '#339b76', '#16835d', '#08694b'];

export function ProgressRing({
  result,
  color = 'green',
  size = 58,
  center,
  onClick,
}: {
  result: ProgressRingResult;
  color?: Hue;
  size?: number;
  center?: string;
  onClick?(): void;
}) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const progress = result.tier === 'rest' ? 0 : Math.max(0, Math.min(100, result.percentage));
  const accent = hueColors[color];
  const stroke = result.tier === 'rest' || result.tier === 'moderate' || result.tier === 'slip_warning'
    ? tierColors[result.tier]
    : maturityColors[Math.max(0, Math.min(maturityColors.length - 1, result.maturityLevel))];
  const chart = (
    <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
      <circle cx="26" cy="26" r={radius} fill="none" stroke={`${accent}35`} strokeWidth="4" />
      <circle cx="26" cy="26" r={radius} fill="none" stroke={stroke} strokeWidth="4" strokeLinecap="round"
        strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress / 100)} transform="rotate(-90 26 26)"
        style={{ transition: 'stroke-dashoffset 320ms ease' }} />
      <text x="26" y="29" textAnchor="middle" fontSize={center ? 15 : 13} fontWeight="700" fill="currentColor">{center ?? `${progress}%`}</text>
    </svg>
  );
  const title = result.tier === 'rest'
    ? `วันพักตามกำหนด · สตรีค ${result.currentStreak} วัน`
    : `ทำสำเร็จ ${progress}% · สตรีค ${result.currentStreak} วัน · ดีที่สุด ${result.bestStreak} วัน`;
  return onClick ? (
    <button type="button" onClick={onClick} title={title} aria-label={title} style={{ border: 0, background: 'transparent', color: 'inherit', padding: 0, cursor: 'pointer', borderRadius: '50%' }}>{chart}</button>
  ) : <span role="img" aria-label={title} title={title}>{chart}</span>;
}
