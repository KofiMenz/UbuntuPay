import { formatMoneyCompact } from '../lib/format';
import type { Stats } from '../lib/types';

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

function shortDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date);
}

export function TrendChart({ series }: { series: Stats['series'] }) {
  const width = 760;
  const height = 250;
  const padding = { top: 18, right: 14, bottom: 28, left: 62 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;
  const totals = series.map((point) => point.gmvPesewas + point.simulatedGmvPesewas);
  const max = niceMax(Math.max(...totals, 1));
  const x = (index: number) => padding.left + (series.length <= 1 ? innerWidth / 2 : (index / (series.length - 1)) * innerWidth);
  const y = (value: number) => padding.top + innerHeight - (value / max) * innerHeight;

  const realPath = series.map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(1)} ${y(point.gmvPesewas).toFixed(1)}`).join(' ');
  const simulatedPath = series
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(1)} ${y(point.simulatedGmvPesewas).toFixed(1)}`)
    .join(' ');
  const areaPath = `${realPath} L ${x(series.length - 1).toFixed(1)} ${padding.top + innerHeight} L ${padding.left} ${padding.top + innerHeight} Z`;
  const labelIndexes = Array.from(new Set([0, Math.floor((series.length - 1) / 2), series.length - 1]));

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Daily payment volume, real versus simulated">
        <defs>
          <linearGradient id="gmvFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6C16B8" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#6C16B8" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id="gmvStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#4B0C91" />
            <stop offset="100%" stopColor="#8C4AE0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const value = max * (1 - fraction);
          const lineY = padding.top + innerHeight * fraction;
          return (
            <g key={fraction}>
              <line x1={padding.left} x2={width - padding.right} y1={lineY} y2={lineY} stroke="#EFE9F7" strokeWidth="1" />
              <text x={padding.left - 10} y={lineY + 4} textAnchor="end" className="chart-axis-label">
                {value === 0 ? '0' : formatMoneyCompact(value)}
              </text>
            </g>
          );
        })}
        {series.some((point) => point.simulatedGmvPesewas > 0) ? (
          <path d={simulatedPath} fill="none" stroke="#F6B900" strokeWidth="2" strokeDasharray="5 5" strokeLinejoin="round" />
        ) : null}
        <path d={areaPath} fill="url(#gmvFill)" />
        <path d={realPath} fill="none" stroke="url(#gmvStroke)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {series.map((point, index) => (
          <g key={point.date}>
            <circle cx={x(index)} cy={y(point.gmvPesewas)} r="7" fill="transparent">
              <title>{`${shortDate(point.date)}: ${formatMoneyCompact(point.gmvPesewas)} real, ${formatMoneyCompact(point.simulatedGmvPesewas)} simulated`}</title>
            </circle>
            {index === series.length - 1 ? <circle cx={x(index)} cy={y(point.gmvPesewas)} r="4" fill="#4B0C91" stroke="#fff" strokeWidth="2" /> : null}
          </g>
        ))}
        {labelIndexes.map((index) => (
          <text key={index} x={x(index)} y={height - 8} textAnchor={index === 0 ? 'start' : index === series.length - 1 ? 'end' : 'middle'} className="chart-axis-label">
            {shortDate(series[index].date)}
          </text>
        ))}
        {Math.max(...totals) === 0 ? (
          <text x={width / 2} y={padding.top + innerHeight / 2} textAnchor="middle" className="chart-empty-label">
            No payments in this period yet
          </text>
        ) : null}
      </svg>
    </div>
  );
}

export function Donut({ value, label, caption }: { value: number; label: string; caption?: string }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const offset = circumference - (clamped / 100) * circumference;
  return (
    <div className="donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={`${label}: ${clamped}%`}>
        <defs>
          <linearGradient id="donutStroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F6B900" />
            <stop offset="100%" stopColor="#4B0C91" />
          </linearGradient>
        </defs>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#EFE9F7" strokeWidth="14" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke="url(#donutStroke)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 70 70)"
        />
      </svg>
      <div className="donut-center">
        <strong>{clamped.toFixed(1)}%</strong>
        <span>{label}</span>
        {caption ? <small>{caption}</small> : null}
      </div>
    </div>
  );
}
