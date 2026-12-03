import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';
import type { ExamSession } from '../../db/types';
import { formatDateTimeId } from '../../utils/formatTime';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';

interface ScoreTrendChartProps {
  sessions: ExamSession[];
}

interface DataPoint {
  sessionId: string;
  title: string;
  dateLabel: string;
  fullDate: string;
  score: number;
  maxScore: number;
  percent: number;
  isPassed: boolean | null;
}

export function ScoreTrendChart({ sessions }: ScoreTrendChartProps) {
  const navigate = useNavigate();
  const [selectedMetric, setSelectedMetric] = useState<string>('TOTAL');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Urutkan kronologis (terlama -> terbaru), maksimal 12 sesi terakhir
  const chronological = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.status === 'SUBMITTED')
        .sort((a, b) => (a.submittedAt ?? a.startedAt) - (b.submittedAt ?? b.startedAt))
        .slice(-12),
    [sessions]
  );

  // Kumpulkan kode kategori yang muncul di riwayat
  const availableCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of chronological) {
      for (const cat of s.categoryResults) {
        if (!map.has(cat.categoryCode)) {
          map.set(cat.categoryCode, cat.categoryCode);
        }
      }
    }
    return Array.from(map.keys()).slice(0, 6);
  }, [chronological]);

  const points: DataPoint[] = useMemo(() => {
    const fmtShort = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
    const result: DataPoint[] = [];

    for (const s of chronological) {
      const ts = s.submittedAt ?? s.startedAt;
      if (selectedMetric === 'TOTAL') {
        const score = s.totalScore ?? 0;
        const maxScore = Math.max(1, s.maxPossibleScore);
        const percent = Math.max(0, Math.min(100, Math.round((score / maxScore) * 100)));
        result.push({
          sessionId: s.id,
          title: s.title,
          dateLabel: fmtShort.format(new Date(ts)),
          fullDate: formatDateTimeId(ts),
          score,
          maxScore,
          percent,
          isPassed: s.isPassed,
        });
      } else {
        const cat = s.categoryResults.find((c) => c.categoryCode === selectedMetric);
        if (!cat) continue;
        const maxScore = Math.max(1, cat.maxPossibleScore);
        const percent = Math.max(0, Math.min(100, Math.round((cat.scoreEarned / maxScore) * 100)));
        result.push({
          sessionId: s.id,
          title: `${s.title} (${cat.categoryCode})`,
          dateLabel: fmtShort.format(new Date(ts)),
          fullDate: formatDateTimeId(ts),
          score: cat.scoreEarned,
          maxScore,
          percent,
          isPassed: cat.isPassed,
        });
      }
    }
    return result;
  }, [chronological, selectedMetric]);

  if (chronological.length === 0) return null;

  const width = 640;
  const height = 210;
  const padLeft = 38;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW;
    const y = padTop + plotH - (p.percent / 100) * plotH;
    return { ...p, x, y };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} ` +
        coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ') +
        ` L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const activePoint =
    hoveredIndex !== null && coords[hoveredIndex]
      ? coords[hoveredIndex]
      : coords[coords.length - 1] ?? null;

  const delta =
    points.length >= 2 ? points[points.length - 1].percent - points[0].percent : null;

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-blue-600 dark:text-obs-accent-tint" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
            Tren Perkembangan Nilai
          </h2>
          {delta !== null && (
            <span
              className={`tabular-nums-mono rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                delta > 0
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-[#10B981]/12 dark:text-obs-accent-tint'
                  : delta < 0
                  ? 'bg-rose-50 text-rose-700 dark:bg-[#EF4444]/12 dark:text-[#FCA5A5]'
                  : 'bg-slate-100 text-slate-600 dark:bg-obs-elevated dark:text-obs-text-secondary'
              }`}
            >
              {delta > 0 ? `+${delta}%` : `${delta}%`}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => {
              setSelectedMetric('TOTAL');
              setHoveredIndex(null);
            }}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              selectedMetric === 'TOTAL'
                ? 'bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
            }`}
          >
            Total (%)
          </button>
          {availableCategories.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setSelectedMetric(code);
                setHoveredIndex(null);
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                selectedMetric === code
                  ? 'bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-3 p-4 sm:p-5">
        {points.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500 dark:text-obs-text-muted">
            Belum ada data sesi untuk kategori ini.
          </p>
        ) : (
          <>
            {/* Active Point Readout Bar */}
            {activePoint && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs dark:border-obs-border dark:bg-obs-elevated">
                <div className="min-w-0 truncate">
                  <span className="font-semibold text-slate-900 dark:text-obs-text">
                    {activePoint.title}
                  </span>
                  <span className="ml-2 text-slate-500 dark:text-obs-text-muted">
                    {activePoint.fullDate}
                  </span>
                </div>
                <div className="tabular-nums-mono flex shrink-0 items-center gap-2 font-semibold">
                  <span className="text-slate-700 dark:text-obs-text">
                    {activePoint.score}/{activePoint.maxScore}
                  </span>
                  <span className="text-blue-600 dark:text-obs-accent-tint">
                    ({activePoint.percent}%)
                  </span>
                </div>
              </div>
            )}

            {/* Responsive SVG Chart */}
            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-44 w-full select-none sm:h-52"
                role="img"
                aria-label="Grafik tren perkembangan nilai ujian"
              >
                <defs>
                  <linearGradient id="cbtTrendFillLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines */}
                {[0, 25, 50, 75, 100].map((val) => {
                  const y = padTop + plotH - (val / 100) * plotH;
                  return (
                    <g key={val}>
                      <line
                        x1={padLeft}
                        x2={width - padRight}
                        y1={y}
                        y2={y}
                        className="stroke-slate-200 dark:stroke-obs-border-subtle"
                        strokeDasharray={val === 0 ? undefined : '3 3'}
                        strokeWidth={1}
                      />
                      <text
                        x={padLeft - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="fill-slate-400 text-[10px] font-mono dark:fill-obs-text-muted"
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {/* Area Gradient */}
                {areaPath && (
                  <path
                    d={areaPath}
                    fill="url(#cbtTrendFillLight)"
                    className="text-blue-600 dark:text-obs-accent"
                  />
                )}

                {/* Trend Line */}
                {coords.length >= 2 && (
                  <polyline
                    fill="none"
                    points={polylinePoints}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="stroke-blue-600 dark:stroke-obs-accent"
                  />
                )}

                {/* Interactive Points & X-Axis Labels */}
                {coords.map((c, idx) => {
                  const isHovered =
                    hoveredIndex === idx || (hoveredIndex === null && idx === coords.length - 1);
                  return (
                    <g
                      key={c.sessionId}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onClick={() => navigate(`/history/${c.sessionId}`)}
                    >
                      {/* Larger invisible hit area */}
                      <circle cx={c.x} cy={c.y} r={14} fill="transparent" />
                      {isHovered && (
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={8}
                          className="fill-blue-600/15 dark:fill-obs-accent/20"
                        />
                      )}
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isHovered ? 4.5 : 3.5}
                        strokeWidth={2}
                        className="fill-white stroke-blue-600 dark:fill-obs-card dark:stroke-obs-accent"
                      />
                      <text
                        x={c.x}
                        y={height - 8}
                        textAnchor="middle"
                        className="fill-slate-500 text-[10px] dark:fill-obs-text-muted"
                      >
                        {c.dateLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {points.length === 1 && (
              <p className="text-center text-[11px] text-slate-500 dark:text-obs-text-muted">
                Selesaikan minimal 2 sesi ujian untuk melihat garis tren progres dari waktu ke waktu.
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
