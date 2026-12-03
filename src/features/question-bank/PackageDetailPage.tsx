import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  Edit3,
  Image as ImageIcon,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/database';
import type { Question } from '../../db/types';
import { packageRepo } from '../../repositories/packageRepo';
import { questionRepo } from '../../repositories/questionRepo';
import { confirmDialog } from '../../stores/useConfirmStore';
import { toast } from '../../stores/useToastStore';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';
import { QuestionEditorModal } from './QuestionEditorModal';

export function PackageDetailPage() {
  const { packageId } = useParams<{ packageId: string }>();
  const navigate = useNavigate();

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  // Edit package metadata panel state
  const [editingMeta, setEditingMeta] = useState(false);
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDesc, setMetaDesc] = useState('');
  const [metaDuration, setMetaDuration] = useState(30);
  const [metaCumulativePg, setMetaCumulativePg] = useState('');
  const [metaPg, setMetaPg] = useState<Record<string, string>>({});
  const [savingMeta, setSavingMeta] = useState(false);

  const data = useLiveQuery(async () => {
    if (!packageId) return null;
    const pkg = await db.packages.get(packageId);
    if (!pkg) return { pkg: null, group: null, categories: [], questions: [] };
    const [group, categories, questions] = await Promise.all([
      db.examGroups.get(pkg.examGroupId),
      db.categories.where('examGroupId').equals(pkg.examGroupId).toArray(),
      questionRepo.listByPackage(pkg.id),
    ]);
    return { pkg, group: group ?? null, categories, questions };
  }, [packageId]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, { code: string; name: string }>();
    for (const c of data?.categories ?? []) {
      map.set(c.id, { code: c.code, name: c.name });
    }
    return map;
  }, [data?.categories]);

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.questions ?? []).filter((item) => {
      if (categoryFilter !== 'ALL' && item.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.stem.toLowerCase().includes(q) ||
        (item.topic?.toLowerCase().includes(q) ?? false) ||
        (item.explanation?.toLowerCase().includes(q) ?? false) ||
        item.options.some((o) => o.text.toLowerCase().includes(q))
      );
    });
  }, [data?.questions, categoryFilter, search]);

  const openMetaEditor = () => {
    if (!data?.pkg) return;
    setMetaTitle(data.pkg.title);
    setMetaDesc(data.pkg.description ?? '');
    setMetaDuration(data.pkg.defaultDurationMinutes);
    setMetaCumulativePg(
      data.pkg.cumulativePassingGrade !== undefined && data.pkg.cumulativePassingGrade !== null
        ? String(data.pkg.cumulativePassingGrade)
        : ''
    );
    const pgMap: Record<string, string> = {};
    for (const r of data.pkg.categoryRules) {
      pgMap[r.categoryId] = r.passingGrade !== null ? String(r.passingGrade) : '';
    }
    setMetaPg(pgMap);
    setEditingMeta(true);
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.pkg) return;
    setSavingMeta(true);
    try {
      const passingGradeByCategoryId: Record<string, number | null> = {};
      for (const [catId, val] of Object.entries(metaPg)) {
        const trimmed = val.trim();
        if (trimmed === '') {
          passingGradeByCategoryId[catId] = null;
        } else {
          const n = Number(trimmed);
          passingGradeByCategoryId[catId] = Number.isFinite(n) ? n : null;
        }
      }
      const cumTrim = metaCumulativePg.trim();
      const cumParsed = cumTrim === '' ? null : Number(cumTrim);

      await packageRepo.updateMetadata(data.pkg.id, {
        title: metaTitle,
        description: metaDesc,
        defaultDurationMinutes: metaDuration,
        cumulativePassingGrade: cumParsed !== null && Number.isFinite(cumParsed) ? cumParsed : null,
        passingGradeByCategoryId,
      });
      setEditingMeta(false);
      toast.success('Info paket diperbarui');
    } catch (err) {
      toast.error('Gagal memperbarui paket', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleDeleteQuestion = async (q: Question, indexNum: number) => {
    const ok = await confirmDialog({
      title: `Hapus Soal #${indexNum}?`,
      description:
        'Soal ini akan dihapus dari paket. Riwayat & review ujian terdahulu tetap aman karena menggunakan snapshot.',
      variant: 'danger',
      confirmText: 'Ya, Hapus Soal',
      cancelText: 'Batal',
    });
    if (!ok) return;

    try {
      await questionRepo.deleteQuestion(q.id);
      toast.success('Soal dihapus dari paket');
    } catch (err) {
      toast.error('Gagal menghapus soal', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    }
  };

  if (data === undefined) {
    return <div className="h-64 animate-pulse rounded-xl bg-slate-200/70 dark:bg-obs-card" />;
  }

  if (!data || !data.pkg) {
    return (
      <EmptyState
        icon={<BookOpen className="h-6 w-6" />}
        title="Paket soal tidak ditemukan"
        description="Paket mungkin sudah dihapus dari Bank Soal."
        action={<Button onClick={() => navigate('/bank-soal')}>Kembali ke Bank Soal</Button>}
      />
    );
  }

  const { pkg, group, categories, questions } = data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => navigate('/bank-soal')}
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Bank Soal
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="primary">{group?.name ?? 'Umum'}</Badge>
            <Badge variant="neutral">{pkg.sourceFormat}</Badge>
            <span className="tabular-nums-mono inline-flex items-center gap-1 text-xs text-slate-500 dark:text-obs-text-secondary">
              <Clock className="h-3.5 w-3.5" /> {pkg.defaultDurationMinutes} mnt · {questions.length} soal
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">
            {pkg.title}
          </h1>
          {pkg.description && (
            <p className="mt-1 text-sm text-slate-600 dark:text-obs-text-secondary">{pkg.description}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            icon={<Edit3 className="h-3.5 w-3.5" />}
            onClick={() => (editingMeta ? setEditingMeta(false) : openMetaEditor())}
          >
            Edit Info Paket
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Play className="h-3.5 w-3.5" />}
            disabled={questions.length === 0}
            onClick={() => navigate(`/exam/setup?packageId=${pkg.id}`)}
          >
            Mulai Ujian
          </Button>
          <Button
            size="sm"
            icon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingQuestion(null);
              setEditorOpen(true);
            }}
          >
            Tambah Soal
          </Button>
        </div>
      </div>

      {/* Collapsible Edit Package Info Panel */}
      {editingMeta && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
              Edit Informasi Paket & Passing Grade
            </h2>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveMeta} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    Judul Paket
                  </label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    Durasi Default (Menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={metaDuration}
                    onChange={(e) => setMetaDuration(Math.max(1, Number(e.target.value) || 1))}
                    className="tabular-nums-mono h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    Deskripsi (Opsional)
                  </label>
                  <input
                    type="text"
                    value={metaDesc}
                    onChange={(e) => setMetaDesc(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    PG Kumulatif / Total (Opsional)
                  </label>
                  <input
                    type="number"
                    placeholder="Contoh: 311"
                    value={metaCumulativePg}
                    onChange={(e) => setMetaCumulativePg(e.target.value)}
                    className="tabular-nums-mono h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text"
                  />
                </div>
              </div>

              {pkg.categoryRules.length > 0 && (
                <div>
                  <div className="mb-2 text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    Target Passing Grade per Kategori (kosongkan jika tidak perlu)
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {pkg.categoryRules.map((rule) => (
                      <div
                        key={rule.categoryId}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-obs-border dark:bg-obs-elevated"
                      >
                        <span className="truncate text-xs font-medium text-slate-800 dark:text-obs-text">
                          {rule.categoryName} ({rule.questionCount})
                        </span>
                        <input
                          type="number"
                          placeholder="PG"
                          value={metaPg[rule.categoryId] ?? ''}
                          onChange={(e) =>
                            setMetaPg((prev) => ({ ...prev, [rule.categoryId]: e.target.value }))
                          }
                          className="tabular-nums-mono h-8 w-20 rounded-md border border-slate-200 bg-white px-2 text-center text-xs dark:border-obs-border dark:bg-obs-card dark:text-obs-text"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setEditingMeta(false)}>
                  Batal
                </Button>
                <Button type="submit" size="sm" loading={savingMeta}>
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              categoryFilter === 'ALL'
                ? 'bg-slate-900 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
            }`}
          >
            Semua ({questions.length})
          </button>
          {pkg.categoryRules.map((rule) => (
            <button
              key={rule.categoryId}
              type="button"
              onClick={() => setCategoryFilter(rule.categoryId)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                categoryFilter === rule.categoryId
                  ? 'bg-blue-600 text-white dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover'
              }`}
            >
              {rule.categoryName} ({rule.questionCount})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-obs-text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari teks soal..."
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent"
          />
        </div>
      </div>

      {/* Question List */}
      {filteredQuestions.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={search || categoryFilter !== 'ALL' ? 'Soal tidak ditemukan' : 'Belum ada soal di paket ini'}
          description={
            search || categoryFilter !== 'ALL'
              ? 'Coba ubah filter kategori atau kata kunci pencarian.'
              : 'Klik tombol Tambah Soal untuk mulai membuat soal secara manual.'
          }
          action={
            !search &&
            categoryFilter === 'ALL' && (
              <Button
                icon={<Plus className="h-4 w-4" />}
                onClick={() => {
                  setEditingQuestion(null);
                  setEditorOpen(true);
                }}
              >
                Tambah Soal Pertama
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((q, idx) => {
            const cat = categoryMap.get(q.categoryId);
            return (
              <Card key={q.id}>
                <CardContent className="space-y-3 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums-mono text-xs font-bold text-slate-400 dark:text-obs-text-muted">
                        #{idx + 1}
                      </span>
                      <Badge variant="primary">{cat?.name ?? 'Umum'}</Badge>
                      {q.topic && <Badge variant="neutral">{q.topic}</Badge>}
                      <Badge variant={q.scoringType === 'WEIGHTED_OPTION' ? 'warning' : 'neutral'}>
                        {q.scoringType === 'WEIGHTED_OPTION'
                          ? 'Bobot 1–5 (TKP)'
                          : `Benar +${q.correctScore} / Salah ${q.wrongScore}`}
                      </Badge>
                      {(q.imageUrl || q.options.some((o) => o.imageUrl)) && (
                        <Badge variant="neutral">
                          <ImageIcon className="h-3 w-3" /> Gambar
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEditingQuestion(q);
                          setEditorOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <button
                        type="button"
                        title="Hapus soal"
                        onClick={() => handleDeleteQuestion(q, idx + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-obs-text-muted dark:hover:bg-[#EF4444]/12 dark:hover:text-obs-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <RichMathText
                    as="div"
                    text={q.stem}
                    className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-900 dark:text-obs-text"
                  />

                  {q.imageUrl && <QuestionImage src={q.imageUrl} compact />}

                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <div
                        key={opt.label}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                          opt.isCorrect
                            ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900 dark:border-[#10B981]/35 dark:bg-[#10B981]/12 dark:text-obs-accent-tint'
                            : 'border-slate-200/80 bg-slate-50/50 text-slate-700 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <strong className="shrink-0">{opt.label}.</strong>
                          <div className="min-w-0 space-y-1">
                            {opt.imageUrl && (
                              <img
                                src={opt.imageUrl}
                                alt={`Gambar opsi ${opt.label}`}
                                className="max-h-14 rounded border border-slate-200 bg-white object-contain p-0.5 dark:border-obs-border"
                              />
                            )}
                            {opt.text && <RichMathText text={opt.text} />}
                          </div>
                        </div>
                        {q.scoringType === 'WEIGHTED_OPTION' && (
                          <span className="tabular-nums-mono shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-[#F59E0B]/15 dark:text-obs-amber">
                            +{opt.scoreWeight}
                          </span>
                        )}
                        {opt.isCorrect && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-obs-accent-tint" />
                        )}
                      </div>
                    ))}
                  </div>

                  {q.explanation && (
                    <div className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-600 dark:border-obs-border-subtle dark:bg-obs-canvas dark:text-obs-text-secondary">
                      <span className="font-semibold text-slate-700 dark:text-obs-accent-tint">
                        Pembahasan:{' '}
                      </span>
                      <RichMathText text={q.explanation} />
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <QuestionEditorModal
        open={editorOpen}
        packageId={pkg.id}
        examGroupId={pkg.examGroupId}
        categories={categories}
        initialQuestion={editingQuestion}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {}}
      />
    </div>
  );
}
