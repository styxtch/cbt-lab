import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { ExamSession } from '../../db/types';
import { formatDateTimeId } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';

interface ScoreTrendChartProps {
  sessions: ExamSession[];
  compact?: boolean;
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

function buildSmoothPath(coords: Array<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function ScoreTrendChart({ sessions, compact = false }: ScoreTrendChartProps) {
  const navigate = useNavigate();
  const [selectedMetric, setSelectedMetric] = useState<string>('TOTAL');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const chronological = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.status === 'SUBMITTED')
        .sort((a, b) => (a.submittedAt ?? a.startedAt) - (b.submittedAt ?? b.startedAt))
        .slice(-12),
    [sessions]
  );

  const availableCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of chronological) {
      for (const cat of s.categoryResults) {
        if (!map.has(cat.categoryCode)) {
          map.set(cat.categoryCode, cat.categoryCode);
        }
      }
    }
    return Array.from(map.keys()).slice(0, 5);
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
  const height = 220;
  const padLeft = 40;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 32;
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

  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const activePoint =
    hoveredIndex !== null && coords[hoveredIndex]
      ? coords[hoveredIndex]
      : coords[coords.length - 1] ?? null;

  const delta =
    points.length >= 2 ? points[points.length - 1].percent - points[0].percent : null;

  return (
    <Card className={`flex h-full min-w-0 flex-col ${compact ? 'rounded-2xl' : ''}`}>
      <CardHeader
        className={
          compact
            ? 'flex flex-col gap-2.5 px-4 py-3.5'
            : 'flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'
        }
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2
              className={`${
                compact ? 'text-sm' : 'text-[15px]'
              } font-bold tracking-tight text-slate-900 dark:text-obs-text`}
            >
              Tren Perkembangan Nilai
            </h2>
            {delta !== null && (
              <Badge
                variant={delta > 0 ? 'success' : delta < 0 ? 'danger' : 'neutral'}
                className="tabular-nums-mono"
              >
                {delta > 0 ? `+${delta}%` : `${delta}%`}
              </Badge>
            )}
          </div>
        </div>

        {/* Modern Segmented Metric Pills */}
        <div
          className={
            compact
              ? 'no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1'
              : 'inline-flex flex-wrap items-center gap-0.5 rounded-[10px] border border-slate-900/6 bg-light-elevated p-[3px] dark:border-white/6 dark:bg-obs-elevated'
          }
        >
          <button
            type="button"
            onClick={() => {
              setSelectedMetric('TOTAL');
              setHoveredIndex(null);
            }}
            className={
              compact
                ? `shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                    selectedMetric === 'TOTAL'
                      ? 'bg-brand text-white'
                      : 'border border-slate-900/8 bg-light-elevated text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary'
                  }`
                : `rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold transition-all ${
                    selectedMetric === 'TOTAL'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                      : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                  }`
            }
          >
            Total
          </button>
          {availableCategories.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setSelectedMetric(code);
                setHoveredIndex(null);
              }}
              className={
                compact
                  ? `shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                      selectedMetric === code
                        ? 'bg-brand text-white'
                        : 'border border-slate-900/8 bg-light-elevated text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary'
                    }`
                  : `rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold transition-all ${
                      selectedMetric === code
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                        : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                    }`
              }
            >
              {code}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent
        className={`flex flex-1 flex-col justify-between ${
          compact ? 'space-y-3 p-4 pt-3' : 'space-y-4 p-5'
        }`}
      >
        {points.length === 0 ? (
          <p className="py-10 text-center text-xs text-slate-500 dark:text-obs-text-muted">
            Belum ada data sesi untuk kategori ini.
          </p>
        ) : (
          <>
            <div className="w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className={compact ? 'h-44 w-full select-none' : 'h-52 w-full select-none sm:h-60'}
                role="img"
                aria-label="Grafik tren perkembangan nilai ujian"
              >
                <defs>
                  <linearGradient id="cbtTrendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B5BDB" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#3B5BDB" stopOpacity="0" />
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
                        className="stroke-slate-900/8 dark:stroke-white/8"
                        strokeDasharray={val === 0 ? undefined : '4 4'}
                        strokeWidth={1}
                      />
                      <text
                        x={padLeft - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="fill-slate-400 font-mono text-[10.5px] dark:fill-obs-text-muted"
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {/* Smooth Gradient Area */}
                {areaPath && <path d={areaPath} fill="url(#cbtTrendAreaGrad)" />}

                {/* Smooth Bezier Line */}
                {coords.length >= 2 && (
                  <path
                    d={linePath}
                    fill="none"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="stroke-brand"
                  />
                )}

                {/* Interactive Points & X-Axis Labels */}
                {coords.map((c, idx) => {
                  const isActive =
                    hoveredIndex === idx || (hoveredIndex === null && idx === coords.length - 1);
                  return (
                    <g
                      key={c.sessionId}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => {
                        if (!compact) setHoveredIndex(null);
                      }}
                      onClick={() => {
                        if (compact) {
                          setHoveredIndex(idx);
                        } else {
                          navigate(`/history/${c.sessionId}`);
                        }
                      }}
                    >
                      <circle cx={c.x} cy={c.y} r={16} fill="transparent" />
                      {isActive && (
                        <circle cx={c.x} cy={c.y} r={9} className="fill-[#3B5BDB]/18" />
                      )}
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isActive ? 5.5 : 4}
                        strokeWidth={2.5}
                        className={
                          isActive
                            ? 'fill-brand stroke-white dark:stroke-obs-card'
                            : 'fill-white stroke-brand dark:fill-obs-card'
                        }
                      />
                      <text
                        x={c.x}
                        y={height - 8}
                        textAnchor="middle"
                        className={
                          isActive
                            ? 'fill-slate-900 text-[10.5px] font-bold dark:fill-obs-text'
                            : 'fill-slate-400 text-[10.5px] dark:fill-obs-text-muted'
                        }
                      >
                        {c.dateLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {points.length === 1 && (
              <p className="text-center text-[11.5px] text-slate-500 dark:text-obs-text-muted">
                Selesaikan minimal 2 sesi ujian untuk melihat garis tren progres dari waktu ke waktu.
              </p>
            )}

            {/* Bottom Active Readout Footer */}
            {activePoint && (
              <div
                className={`flex items-center justify-between gap-2 border-t border-slate-900/6 dark:border-white/6 ${
                  compact ? 'pt-2.5 text-[11.5px]' : 'flex-wrap pt-3.5 text-xs'
                }`}
              >
                <div className="min-w-0 truncate text-slate-500 dark:text-obs-text-secondary">
                  {!compact && <span>Sesi dipilih: </span>}
                  <strong className="font-semibold text-slate-900 dark:text-obs-text">
                    {activePoint.title}
                  </strong>
                  <span className="tabular-nums-mono ml-1.5 font-bold text-brand dark:text-brand-tint">
                    {activePoint.score}/{activePoint.maxScore} ({activePoint.percent}%)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/history/${activePoint.sessionId}`)}
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-brand hover:text-brand-hover dark:text-brand-tint dark:hover:text-white"
                >
                  <span>{compact ? 'Detail' : 'Lihat Detail Analisis'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
