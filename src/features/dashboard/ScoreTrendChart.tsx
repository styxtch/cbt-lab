import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { detectExamDomain, type ExamDomain } from '../../constants/examCatalog';
import type { ExamSession } from '../../db/types';
import { formatDateTimeId } from '../../utils/formatTime';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';

interface ScoreTrendChartProps {
  sessions: ExamSession[];
  compact?: boolean;
}

type DomainFilter = 'ALL' | ExamDomain;

const DOMAIN_ORDER: ExamDomain[] = ['CPNS_SKD', 'CPNS_SKB', 'UTBK', 'TES_IQ', 'OTHER'];

const DOMAIN_LABELS: Record<DomainFilter, string> = {
  ALL: 'Semua Ujian',
  CPNS_SKD: 'CPNS SKD',
  CPNS_SKB: 'CPNS SKB',
  UTBK: 'UTBK-SNBT',
  TES_IQ: 'Tes IQ',
  OTHER: 'Lainnya',
};

interface DataPoint {
  sessionId: string;
  toLabel: string;
  title: string;
  dateLabel: string;
  fullDate: string;
  score: number;
  maxScore: number;
  percent: number;
  passingGrade: number | null;
  passingGradePercent: number | null;
  isPassed: boolean | null;
}

function resolveSessionTotalPassingGrade(session: ExamSession): number | null {
  if (session.cumulativePassingGrade !== null && session.cumulativePassingGrade !== undefined) {
    return session.cumulativePassingGrade > 0 ? session.cumulativePassingGrade : null;
  }
  if (
    session.categoryResults.length > 0 &&
    session.categoryResults.every((c) => c.passingGrade !== null && c.passingGrade > 0)
  ) {
    return session.categoryResults.reduce((sum, c) => sum + (c.passingGrade ?? 0), 0);
  }
  return null;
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
  const [selectedDomain, setSelectedDomain] = useState<DomainFilter>('ALL');
  const [selectedMetric, setSelectedMetric] = useState<string>('TOTAL');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const submittedChronological = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.status === 'SUBMITTED')
        .sort((a, b) => (a.submittedAt ?? a.startedAt) - (b.submittedAt ?? b.startedAt)),
    [sessions]
  );

  const availableDomains = useMemo(() => {
    const present = new Set<ExamDomain>();
    for (const s of submittedChronological) {
      present.add(detectExamDomain(s.examGroupId, s.title));
    }
    return DOMAIN_ORDER.filter((d) => present.has(d));
  }, [submittedChronological]);

  const effectiveDomain: DomainFilter =
    selectedDomain !== 'ALL' && availableDomains.includes(selectedDomain)
      ? selectedDomain
      : availableDomains.length === 1
        ? availableDomains[0]
        : 'ALL';

  const domainSessions = useMemo(() => {
    const filtered =
      effectiveDomain === 'ALL'
        ? submittedChronological
        : submittedChronological.filter(
            (s) => detectExamDomain(s.examGroupId, s.title) === effectiveDomain
          );
    return filtered.slice(-12);
  }, [submittedChronological, effectiveDomain]);

  const availableCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of domainSessions) {
      for (const cat of s.categoryResults) {
        if (!map.has(cat.categoryCode)) {
          map.set(cat.categoryCode, cat.categoryCode);
        }
      }
    }
    return Array.from(map.keys()).slice(0, 6);
  }, [domainSessions]);

  const effectiveMetric =
    selectedMetric === 'TOTAL' || availableCategories.includes(selectedMetric)
      ? selectedMetric
      : 'TOTAL';

  const points: DataPoint[] = useMemo(() => {
    const fmtShort = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' });
    const result: DataPoint[] = [];

    for (const s of domainSessions) {
      const ts = s.submittedAt ?? s.startedAt;
      if (effectiveMetric === 'TOTAL') {
        const score = s.totalScore ?? 0;
        const maxScore = Math.max(1, s.maxPossibleScore);
        const percent = Math.max(0, Math.min(100, Math.round((score / maxScore) * 100)));
        const rawPg = resolveSessionTotalPassingGrade(s);
        const validPg = rawPg !== null && rawPg > 0 && rawPg <= maxScore ? rawPg : null;
        result.push({
          sessionId: s.id,
          toLabel: `TO ${result.length + 1}`,
          title: s.title,
          dateLabel: fmtShort.format(new Date(ts)),
          fullDate: formatDateTimeId(ts),
          score,
          maxScore,
          percent,
          passingGrade: validPg,
          passingGradePercent:
            validPg !== null ? Math.max(0, Math.min(100, Math.round((validPg / maxScore) * 100))) : null,
          isPassed: s.isPassed,
        });
      } else {
        const cat = s.categoryResults.find((c) => c.categoryCode === effectiveMetric);
        if (!cat) continue;
        const maxScore = Math.max(1, cat.maxPossibleScore);
        const percent = Math.max(0, Math.min(100, Math.round((cat.scoreEarned / maxScore) * 100)));
        const validPg =
          cat.passingGrade !== null && cat.passingGrade > 0 && cat.passingGrade <= maxScore
            ? cat.passingGrade
            : null;
        result.push({
          sessionId: s.id,
          toLabel: `TO ${result.length + 1}`,
          title: `${s.title} (${cat.categoryCode})`,
          dateLabel: fmtShort.format(new Date(ts)),
          fullDate: formatDateTimeId(ts),
          score: cat.scoreEarned,
          maxScore,
          percent,
          passingGrade: validPg,
          passingGradePercent:
            validPg !== null ? Math.max(0, Math.min(100, Math.round((validPg / maxScore) * 100))) : null,
          isPassed: cat.isPassed,
        });
      }
    }
    return result;
  }, [domainSessions, effectiveMetric]);

  if (submittedChronological.length === 0) return null;

  const isSingleScale =
    points.length > 0 &&
    (effectiveDomain !== 'ALL' || effectiveMetric !== 'TOTAL') &&
    points.every((p) => p.maxScore === points[0].maxScore);

  // Reference passing grade line: shown when viewing a specific exam domain or subtest that has a valid PG
  const pgReference = (() => {
    if (effectiveDomain === 'ALL' && effectiveMetric === 'TOTAL') return null;
    const withPg = points.filter((p) => p.passingGrade !== null && p.passingGradePercent !== null);
    if (withPg.length === 0) return null;
    const latestWithPg = withPg[withPg.length - 1];
    const uniformPg = withPg.every(
      (p) => p.passingGrade === latestWithPg.passingGrade && p.maxScore === latestWithPg.maxScore
    );
    return {
      percent: latestWithPg.passingGradePercent!,
      label: uniformPg ? `PG ${latestWithPg.passingGrade}` : `PG ${latestWithPg.passingGradePercent}%`,
    };
  })();

  const width = compact ? 340 : 640;
  const height = compact ? 196 : 228;
  const padLeft = compact ? 42 : 40;
  const padRight = compact ? 22 : 22;
  const padTop = compact ? 24 : 26;
  const padBottom = compact ? 30 : 34;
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

  const activeIdx =
    hoveredIndex !== null && coords[hoveredIndex]
      ? hoveredIndex
      : selectedIndex !== null && coords[selectedIndex]
        ? selectedIndex
        : coords.length - 1;

  const activePoint = coords[activeIdx] ?? null;

  const deltaPct =
    points.length >= 2 ? points[points.length - 1].percent - points[0].percent : null;
  const deltaRaw =
    points.length >= 2 && isSingleScale
      ? points[points.length - 1].score - points[0].score
      : null;

  const pgLineY =
    pgReference !== null ? padTop + plotH - (pgReference.percent / 100) * plotH : null;

  const handleSelectDomain = (domain: DomainFilter) => {
    setSelectedDomain(domain);
    setSelectedMetric('TOTAL');
    setSelectedIndex(null);
    setHoveredIndex(null);
  };

  const handleSelectMetric = (metric: string) => {
    setSelectedMetric(metric);
    setSelectedIndex(null);
    setHoveredIndex(null);
  };

  return (
    <Card className={`relative flex h-full min-w-0 flex-col overflow-hidden ${compact ? 'rounded-2xl' : ''}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-brand/55"
      />
      <div
        aria-hidden="true"
        className={`${compact ? 'card-motif-blueprint' : 'card-motif-blueprint-wide'} pointer-events-none absolute inset-0`}
      />
      <CardHeader
        className={`relative z-10 ${
          compact
            ? 'flex flex-col gap-2.5 px-4 py-3.5'
            : 'flex flex-col gap-3'
        }`}
      >
        {/* Row 1: Title + Delta Badge + Domain Filter */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className={`${
                compact ? 'text-sm' : 'text-[15px]'
              } font-bold tracking-tight text-slate-900 dark:text-obs-text`}
            >
              Tren Perkembangan Nilai
            </h2>
            {deltaRaw !== null ? (
              <Badge
                variant={deltaRaw > 0 ? 'success' : deltaRaw < 0 ? 'danger' : 'neutral'}
                className="tabular-nums-mono"
              >
                {deltaRaw > 0 ? `+${deltaRaw} poin` : `${deltaRaw} poin`}
              </Badge>
            ) : deltaPct !== null ? (
              <Badge
                variant={deltaPct > 0 ? 'success' : deltaPct < 0 ? 'danger' : 'neutral'}
                className="tabular-nums-mono"
              >
                {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}
              </Badge>
            ) : null}
          </div>

          {/* Exam Domain Filter (Semua / CPNS SKD / CPNS SKB / UTBK / Tes IQ) */}
          {availableDomains.length > 1 ? (
            <div
              className={
                compact
                  ? 'no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1'
                  : 'inline-flex flex-wrap items-center gap-1'
              }
            >
              {(['ALL', ...availableDomains] as DomainFilter[]).map((domain) => {
                const active = effectiveDomain === domain;
                return (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => handleSelectDomain(domain)}
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      active
                        ? 'border-brand/30 bg-brand/12 text-brand dark:border-brand/40 dark:bg-brand/20 dark:text-brand-tint'
                        : 'border-slate-900/8 bg-white text-slate-600 hover:bg-light-elevated hover:text-slate-900 dark:border-white/8 dark:bg-obs-elevated/60 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
                    }`}
                  >
                    {DOMAIN_LABELS[domain]}
                  </button>
                );
              })}
            </div>
          ) : (
            availableDomains.length === 1 && (
              <span className="inline-flex w-fit items-center rounded-full border border-brand/25 bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold text-brand dark:border-brand/35 dark:bg-brand/15 dark:text-brand-tint">
                {DOMAIN_LABELS[availableDomains[0]]}
              </span>
            )
          )}
        </div>

        {/* Row 2: Subtest / Metric Segmented Pills */}
        {availableCategories.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className={
                compact
                  ? 'no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1'
                  : 'inline-flex flex-wrap items-center gap-0.5 rounded-[10px] border border-slate-900/6 bg-light-elevated p-[3px] dark:border-white/6 dark:bg-obs-elevated'
              }
            >
              <button
                type="button"
                onClick={() => handleSelectMetric('TOTAL')}
                className={
                  compact
                    ? `shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                        effectiveMetric === 'TOTAL'
                          ? 'bg-brand text-white'
                          : 'border border-slate-900/8 bg-light-elevated text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary'
                      }`
                    : `rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold transition-all ${
                        effectiveMetric === 'TOTAL'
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
                  onClick={() => handleSelectMetric(code)}
                  className={
                    compact
                      ? `shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-all ${
                          effectiveMetric === code
                            ? 'bg-brand text-white'
                            : 'border border-slate-900/8 bg-light-elevated text-slate-600 dark:border-white/8 dark:bg-obs-elevated dark:text-obs-text-secondary'
                        }`
                      : `rounded-[7px] px-2.5 py-1 text-[11.5px] font-semibold transition-all ${
                          effectiveMetric === code
                            ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-card dark:text-obs-text'
                            : 'text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
                        }`
                  }
                >
                  {code}
                </button>
              ))}
            </div>

            {!compact && pgReference && (
              <span className="tabular-nums-mono inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-obs-accent-tint">
                <span className="h-[2px] w-3.5 border-t-2 border-dashed border-emerald-500 dark:border-obs-accent" />
                Ambang batas {pgReference.label}
              </span>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent
        className={`relative z-10 flex flex-1 flex-col justify-between ${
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
                className={compact ? 'h-48 w-full select-none' : 'h-52 w-full select-none sm:h-60'}
                role="img"
                aria-label="Grafik tren perkembangan nilai ujian"
              >
                <defs>
                  <linearGradient id="cbtTrendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B5BDB" stopOpacity="0.24" />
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
                        y={y + 4}
                        textAnchor="end"
                        className={`fill-slate-400 font-mono dark:fill-obs-text-muted ${
                          compact ? 'text-[11px]' : 'text-[10.5px]'
                        }`}
                      >
                        {val}%
                      </text>
                    </g>
                  );
                })}

                {/* Passing Grade Reference Line */}
                {pgReference && pgLineY !== null && (
                  <g>
                    <line
                      x1={padLeft}
                      x2={width - padRight}
                      y1={pgLineY}
                      y2={pgLineY}
                      stroke="#10B981"
                      strokeWidth={1.5}
                      strokeDasharray="5 5"
                      opacity={0.75}
                    />
                    <text
                      x={width - padRight}
                      y={pgLineY < padTop + 18 ? pgLineY + 14 : pgLineY - 6}
                      textAnchor="end"
                      className={`fill-emerald-600 font-mono font-bold dark:fill-obs-accent-tint ${
                        compact ? 'text-[11px]' : 'text-[10.5px]'
                      }`}
                    >
                      {pgReference.label}
                    </text>
                  </g>
                )}

                {/* Smooth Gradient Area */}
                {areaPath && <path d={areaPath} fill="url(#cbtTrendAreaGrad)" />}

                {/* Smooth Bezier Line */}
                {coords.length >= 2 && (
                  <path
                    d={linePath}
                    fill="none"
                    strokeWidth={compact ? 2.75 : 3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="stroke-brand"
                  />
                )}

                {/* Interactive Points & TO 1..N X-Axis Labels */}
                {coords.map((c, idx) => {
                  const isActive = idx === activeIdx;
                  const valueLabel = isSingleScale ? `${c.score}` : `${c.percent}%`;
                  const labelAbove = c.y >= padTop + 20;
                  const isFirst = idx === 0;
                  const isLast = idx === coords.length - 1;
                  const showXLabel =
                    !compact ||
                    coords.length <= 5 ||
                    isFirst ||
                    isLast ||
                    isActive ||
                    idx % 2 === 0;
                  const xAnchor =
                    coords.length > 1 && isFirst
                      ? 'start'
                      : coords.length > 1 && isLast
                        ? 'end'
                        : 'middle';
                  return (
                    <g
                      key={c.sessionId}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      onClick={() => setSelectedIndex(idx)}
                    >
                      <circle cx={c.x} cy={c.y} r={compact ? 18 : 16} fill="transparent" />
                      {isActive && (
                        <circle
                          cx={c.x}
                          cy={c.y}
                          r={9.5}
                          className={
                            c.isPassed === true
                              ? 'fill-emerald-500/20 dark:fill-obs-accent/25'
                              : 'fill-[#3B5BDB]/20'
                          }
                        />
                      )}
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isActive ? 5.5 : 4}
                        strokeWidth={2.5}
                        className={
                          isActive
                            ? c.isPassed === true
                              ? 'fill-emerald-500 stroke-white dark:fill-obs-accent dark:stroke-obs-card'
                              : 'fill-brand stroke-white dark:stroke-obs-card'
                            : 'fill-white stroke-brand dark:fill-obs-card'
                        }
                      />
                      {isActive && (
                        <text
                          x={c.x}
                          y={labelAbove ? c.y - 11 : c.y + 18}
                          textAnchor={xAnchor}
                          className={`font-mono font-bold ${compact ? 'text-[12px]' : 'text-[11px]'} ${
                            c.isPassed === true
                              ? 'fill-emerald-600 dark:fill-obs-accent-tint'
                              : 'fill-brand dark:fill-brand-tint'
                          }`}
                        >
                          {valueLabel}
                        </text>
                      )}
                      {showXLabel && (
                        <text
                          x={c.x}
                          y={height - 8}
                          textAnchor={xAnchor}
                          className={`font-mono ${compact ? 'text-[11px]' : 'text-[10.5px]'} ${
                            isActive
                              ? 'fill-slate-900 font-bold dark:fill-obs-text'
                              : 'fill-slate-400 dark:fill-obs-text-muted'
                          }`}
                        >
                          {c.toLabel}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {points.length === 1 && (
              <p className="text-center text-[11.5px] text-slate-500 dark:text-obs-text-muted">
                Selesaikan minimal 2 sesi pada kategori ini untuk melihat garis tren progres.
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
                  <span className="tabular-nums-mono font-bold text-slate-700 dark:text-obs-text">
                    {activePoint.toLabel}
                  </span>
                  <span className="mx-1.5">·</span>
                  {!compact && (
                    <>
                      <span>{activePoint.dateLabel}</span>
                      <span className="mx-1.5">·</span>
                    </>
                  )}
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
