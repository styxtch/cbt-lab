import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { TOPICS_BY_CATEGORY_CODE } from '../../constants/examCatalog';
import type { Category, Question, QuestionOption, ScoringType } from '../../db/types';
import { categoryRepo } from '../../repositories/categoryRepo';
import { questionRepo } from '../../repositories/questionRepo';
import { toast } from '../../stores/useToastStore';
import { processQuestionImageFile } from '../../utils/imageHelper';
import { Button } from '../../components/ui/Button';
import { RichMathText } from '../../components/ui/RichMathText';

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'] as const;

interface QuestionEditorModalProps {
  open: boolean;
  packageId: string;
  examGroupId: string;
  categories: Category[];
  initialQuestion?: Question | null;
  onClose: () => void;
  onSaved: () => void;
}

interface EditableOption {
  label: string;
  text: string;
  imageUrl?: string;
  isCorrect: boolean;
  scoreWeight: number;
}

export function QuestionEditorModal({
  open,
  packageId,
  examGroupId,
  categories,
  initialQuestion,
  onClose,
  onSaved,
}: QuestionEditorModalProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const optionImageInputRef = useRef<HTMLInputElement>(null);
  const [optionImageTargetIdx, setOptionImageTargetIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const [categoryId, setCategoryId] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [newCatCode, setNewCatCode] = useState('');
  const [newCatName, setNewCatName] = useState('');

  const [scoringType, setScoringType] = useState<ScoringType>('STANDARD');
  const [topic, setTopic] = useState('');
  const [correctScore, setCorrectScore] = useState(5);
  const [wrongScore, setWrongScore] = useState(0);
  const [stem, setStem] = useState('');
  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  const [options, setOptions] = useState<EditableOption[]>([]);
  const [explanation, setExplanation] = useState('');

  useEffect(() => {
    if (!open) return;

    if (initialQuestion) {
      setCategoryId(initialQuestion.categoryId);
      setCreatingCategory(false);
      setScoringType(initialQuestion.scoringType);
      setTopic(initialQuestion.topic ?? '');
      setCorrectScore(initialQuestion.correctScore);
      setWrongScore(initialQuestion.wrongScore);
      setStem(initialQuestion.stem);
      setImageUrl(initialQuestion.imageUrl);
      setOptions(
        initialQuestion.options.map((o, i) => ({
          label: o.label,
          text: o.text,
          imageUrl: o.imageUrl,
          isCorrect: Boolean(o.isCorrect),
          scoreWeight: o.scoreWeight ?? i + 1,
        }))
      );
      setExplanation(initialQuestion.explanation ?? '');
    } else {
      const defaultCat = categories[0];
      setCategoryId(defaultCat?.id ?? '');
      setCreatingCategory(categories.length === 0);
      setNewCatCode('');
      setNewCatName('');
      setScoringType(defaultCat?.defaultScoringType ?? 'STANDARD');
      setTopic('');
      setCorrectScore(defaultCat?.defaultCorrectScore ?? 5);
      setWrongScore(defaultCat?.defaultWrongScore ?? 0);
      setStem('');
      setImageUrl(undefined);
      setOptions([
        { label: 'A', text: '', isCorrect: true, scoreWeight: 1 },
        { label: 'B', text: '', isCorrect: false, scoreWeight: 2 },
        { label: 'C', text: '', isCorrect: false, scoreWeight: 3 },
        { label: 'D', text: '', isCorrect: false, scoreWeight: 4 },
        { label: 'E', text: '', isCorrect: false, scoreWeight: 5 },
      ]);
      setExplanation('');
    }
  }, [open, initialQuestion, categories]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  const handleImageFile = async (file: File) => {
    try {
      const dataUrl = await processQuestionImageFile(file);
      setImageUrl(dataUrl);
      toast.success('Gambar soal ditambahkan');
    } catch (err) {
      toast.error('Gagal memuat gambar', err instanceof Error ? err.message : 'File tidak valid.');
    }
  };

  const handleOptionImageFile = async (idx: number, file: File) => {
    try {
      const dataUrl = await processQuestionImageFile(file);
      setOptions((prev) =>
        prev.map((item, i) => (i === idx ? { ...item, imageUrl: dataUrl } : item))
      );
      toast.success(`Gambar opsi ${options[idx]?.label ?? ''} ditambahkan`);
    } catch (err) {
      toast.error('Gagal memuat gambar opsi', err instanceof Error ? err.message : 'File tidak valid.');
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleImageFile(file);
          return;
        }
      }
    }
  };

  const handleCategoryChange = (nextCatId: string) => {
    if (nextCatId === '__NEW__') {
      setCreatingCategory(true);
      setCategoryId('');
      return;
    }
    setCreatingCategory(false);
    setCategoryId(nextCatId);
    const cat = categories.find((c) => c.id === nextCatId);
    if (cat && !initialQuestion) {
      setScoringType(cat.defaultScoringType);
      setCorrectScore(cat.defaultCorrectScore);
      setWrongScore(cat.defaultWrongScore);
    }
  };

  const handleAddOption = () => {
    if (options.length >= OPTION_LABELS.length) return;
    const nextLabel = OPTION_LABELS[options.length];
    setOptions((prev) => [
      ...prev,
      { label: nextLabel, text: '', isCorrect: false, scoreWeight: prev.length + 1 },
    ]);
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => {
      const next = prev
        .filter((_, i) => i !== idx)
        .map((o, i) => ({ ...o, label: OPTION_LABELS[i] ?? o.label }));
      if (scoringType === 'STANDARD' && !next.some((o) => o.isCorrect) && next.length > 0) {
        next[0].isCorrect = true;
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanStem = stem.trim();
    if (!cleanStem) {
      toast.warning('Teks soal wajib diisi');
      return;
    }

    const filledOptions = options.filter((o) => o.text.trim() !== '' || Boolean(o.imageUrl));
    if (filledOptions.length < 2) {
      toast.warning('Minimal isi 2 opsi jawaban (teks atau gambar)');
      return;
    }

    if (scoringType === 'STANDARD' && !filledOptions.some((o) => o.isCorrect)) {
      toast.warning('Pilih 1 kunci jawaban yang benar');
      return;
    }

    setSaving(true);
    try {
      let targetCategoryId = categoryId;
      if (creatingCategory) {
        const cleanCode = newCatCode.trim().toUpperCase();
        if (!cleanCode) {
          toast.warning('Kode kategori baru wajib diisi');
          setSaving(false);
          return;
        }
        const created = await categoryRepo.findOrCreateCategory({
          examGroupId,
          code: cleanCode,
          name: newCatName.trim() || cleanCode,
          defaultScoringType: scoringType,
          defaultCorrectScore: correctScore,
          defaultWrongScore: wrongScore,
          defaultPassingGrade: null,
        });
        targetCategoryId = created.id;
      }

      if (!targetCategoryId) {
        toast.warning('Pilih kategori soal terlebih dahulu');
        setSaving(false);
        return;
      }

      const normalizedOptions: QuestionOption[] = filledOptions.map((o, idx) =>
        scoringType === 'WEIGHTED_OPTION'
          ? {
              label: OPTION_LABELS[idx] ?? o.label,
              text: o.text.trim(),
              ...(o.imageUrl ? { imageUrl: o.imageUrl } : {}),
              scoreWeight: Number.isFinite(o.scoreWeight) ? o.scoreWeight : 0,
            }
          : {
              label: OPTION_LABELS[idx] ?? o.label,
              text: o.text.trim(),
              ...(o.imageUrl ? { imageUrl: o.imageUrl } : {}),
              isCorrect: o.isCorrect,
            }
      );

      const questionRecord: Question = {
        id: initialQuestion?.id ?? crypto.randomUUID(),
        packageId,
        categoryId: targetCategoryId,
        topic: topic.trim() || undefined,
        stem: cleanStem,
        imageUrl,
        scoringType,
        correctScore: Number.isFinite(correctScore) ? correctScore : 5,
        wrongScore: Number.isFinite(wrongScore) ? wrongScore : 0,
        emptyScore: 0,
        options: normalizedOptions,
        explanation: explanation.trim() || undefined,
        createdAt: initialQuestion?.createdAt ?? Date.now(),
      };

      await questionRepo.saveQuestion(questionRecord);
      toast.success(
        initialQuestion ? 'Soal berhasil diperbarui' : 'Soal baru ditambahkan'
      );
      onSaved();
      onClose();
    } catch (err) {
      toast.error('Gagal menyimpan soal', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setSaving(false);
    }
  };

  const hasMathSyntax = stem.includes('$') || stem.includes('\\(') || stem.includes('\\[');
  const selectedCategoryCode =
    (creatingCategory
      ? newCatCode.trim().toUpperCase()
      : categories.find((c) => c.id === categoryId)?.code.toUpperCase()) ?? '';
  const topicSuggestions = TOPICS_BY_CATEGORY_CODE[selectedCategoryCode] ?? [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={initialQuestion ? 'Edit Soal' : 'Tambah Soal Baru'}
      onPaste={handlePaste}
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs dark:bg-black/70"
        onClick={() => !saving && onClose()}
      />

      <form
        onSubmit={handleSubmit}
        className="animate-modal-enter obs-overlay-shadow relative z-10 flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-obs-border dark:bg-obs-card"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-obs-border-subtle">
          <h2 className="text-base font-semibold text-slate-900 dark:text-obs-text">
            {initialQuestion ? 'Edit Soal' : 'Tambah Soal Baru'}
          </h2>
          <button
            type="button"
            onClick={() => !saving && onClose()}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-obs-text-muted dark:hover:bg-obs-elevated dark:hover:text-obs-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Category & Scoring Type */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                Kategori
              </label>
              <select
                value={creatingCategory ? '__NEW__' : categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:focus:border-obs-accent"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.code})
                  </option>
                ))}
                <option value="__NEW__">+ Buat Kategori Baru...</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                Tipe Penilaian
              </label>
              <div className="grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-obs-border dark:bg-obs-canvas">
                <button
                  type="button"
                  onClick={() => setScoringType('STANDARD')}
                  className={`rounded-md py-2 text-xs font-medium transition-colors ${
                    scoringType === 'STANDARD'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold dark:shadow-none'
                      : 'text-slate-600 dark:text-obs-text-secondary'
                  }`}
                >
                  Benar / Salah
                </button>
                <button
                  type="button"
                  onClick={() => setScoringType('WEIGHTED_OPTION')}
                  className={`rounded-md py-2 text-xs font-medium transition-colors ${
                    scoringType === 'WEIGHTED_OPTION'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-obs-accent dark:text-obs-canvas dark:font-semibold dark:shadow-none'
                      : 'text-slate-600 dark:text-obs-text-secondary'
                  }`}
                >
                  Bobot Opsi (TKP)
                </button>
              </div>
            </div>
          </div>

          {creatingCategory && (
            <div className="grid gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 sm:grid-cols-2 dark:border-[#10B981]/30 dark:bg-obs-elevated">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                  Kode Kategori Baru
                </label>
                <input
                  type="text"
                  value={newCatCode}
                  onChange={(e) => setNewCatCode(e.target.value)}
                  placeholder="Contoh: TIU, SKB-TI, PK, atau IQ-FIG"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm uppercase dark:border-obs-border dark:bg-obs-card dark:text-obs-text"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Contoh: Pengetahuan Kuantitatif"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-obs-border dark:bg-obs-card dark:text-obs-text"
                />
              </div>
            </div>
          )}

          {scoringType === 'STANDARD' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                  Poin Benar
                </label>
                <input
                  type="number"
                  step="any"
                  value={correctScore}
                  onChange={(e) => setCorrectScore(Number(e.target.value))}
                  className="tabular-nums-mono h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                  Poin Salah (boleh negatif, misal -1)
                </label>
                <input
                  type="number"
                  step="any"
                  value={wrongScore}
                  onChange={(e) => setWrongScore(Number(e.target.value))}
                  className="tabular-nums-mono h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text"
                />
              </div>
            </div>
          )}

          {/* Sub-Materi / Kisi-Kisi */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
              Sub-Materi / Kisi-Kisi (Opsional)
            </label>
            <input
              type="text"
              list="cbt-topic-suggestions"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={
                topicSuggestions.length > 0
                  ? `Contoh: ${topicSuggestions[0]}`
                  : 'Contoh: Silogisme, Penalaran Induktif, Dinamika Newton...'
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent"
            />
            {topicSuggestions.length > 0 && (
              <datalist id="cbt-topic-suggestions">
                {topicSuggestions.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            )}
          </div>

          {/* Question Stem */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                Pertanyaan Soal
              </label>
              <span className="text-[11px] text-slate-400 dark:text-obs-text-muted">
                Rumus LaTeX: <code>$x^2 + 1$</code> atau <code>$$\frac&#123;a&#125;&#123;b&#125;$$</code>
              </span>
            </div>
            <textarea
              rows={3}
              value={stem}
              onChange={(e) => setStem(e.target.value)}
              placeholder="Tulis teks soal di sini... (kamu juga bisa Ctrl+V untuk menempel gambar)"
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm leading-relaxed focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent"
            />
            {hasMathSyntax && (
              <div className="mt-2 rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-xs dark:border-obs-border dark:bg-obs-canvas">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-obs-text-muted">
                  Pratinjau Rumus (KaTeX)
                </div>
                <RichMathText
                  as="div"
                  text={stem}
                  className="whitespace-pre-line text-sm text-slate-800 dark:text-obs-text"
                />
              </div>
            )}
          </div>

          {/* Optional Image Upload */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
              Gambar Soal (Opsional — cocok untuk TIU Figural, Tes IQ & Grafik UTBK)
            </label>
            {imageUrl ? (
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-obs-border dark:bg-obs-elevated">
                <img
                  src={imageUrl}
                  alt="Preview gambar soal"
                  className="max-h-32 max-w-[200px] rounded-lg border border-slate-200 object-contain bg-white dark:border-obs-border"
                />
                <div className="flex flex-col gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    Ganti Gambar
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setImageUrl(undefined)}
                  >
                    Hapus Gambar
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-xs font-medium text-slate-600 transition-colors hover:border-blue-400 hover:text-blue-600 dark:border-obs-border dark:bg-obs-elevated/60 dark:text-obs-text-secondary dark:hover:border-obs-accent dark:hover:text-obs-accent-tint"
              >
                <ImagePlus className="h-4 w-4" />
                Unggah Gambar (PNG / JPG / WebP / SVG) atau tempel dengan Ctrl+V
              </button>
            )}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageFile(file);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          {/* Options Editor */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                {scoringType === 'STANDARD'
                  ? 'Pilihan Jawaban (klik huruf untuk memilih kunci benar)'
                  : 'Pilihan Jawaban & Bobot Poin (1–5)'}
              </label>
              {options.length < OPTION_LABELS.length && (
                <button
                  type="button"
                  onClick={handleAddOption}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-obs-accent-tint"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Opsi
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {options.map((opt, idx) => (
                <div key={opt.label} className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    {scoringType === 'STANDARD' ? (
                      <button
                        type="button"
                        title={`Tandai ${opt.label} sebagai jawaban benar`}
                        onClick={() =>
                          setOptions((prev) =>
                            prev.map((item, i) => ({ ...item, isCorrect: i === idx }))
                          )
                        }
                        className={`tabular-nums-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${
                          opt.isCorrect
                            ? 'border-emerald-600 bg-emerald-600 text-white dark:border-obs-accent dark:bg-obs-accent dark:text-obs-canvas'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-400 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary'
                        }`}
                      >
                        {opt.isCorrect ? <Check className="h-4 w-4" /> : opt.label}
                      </button>
                    ) : (
                      <span className="tabular-nums-mono flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text">
                        {opt.label}
                      </span>
                    )}

                    <input
                      type="text"
                      value={opt.text}
                      onChange={(e) =>
                        setOptions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, text: e.target.value } : item
                          )
                        )
                      }
                      placeholder={`Teks opsi ${opt.label} (opsional jika pakai gambar)...`}
                      className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent"
                    />

                    <button
                      type="button"
                      title={
                        opt.imageUrl
                          ? `Ganti gambar opsi ${opt.label}`
                          : `Tambah gambar untuk opsi ${opt.label}`
                      }
                      aria-label={`Unggah gambar opsi ${opt.label}`}
                      onClick={() => {
                        setOptionImageTargetIdx(idx);
                        optionImageInputRef.current?.click();
                      }}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        opt.imageUrl
                          ? 'border-blue-400 bg-blue-50 text-blue-600 dark:border-obs-accent dark:bg-[#10B981]/12 dark:text-obs-accent-tint'
                          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary dark:hover:bg-obs-hover dark:hover:text-obs-text'
                      }`}
                    >
                      <ImagePlus className="h-4 w-4" />
                    </button>

                    {scoringType === 'WEIGHTED_OPTION' && (
                      <input
                        type="number"
                        step="any"
                        title={`Bobot poin opsi ${opt.label}`}
                        value={opt.scoreWeight}
                        onChange={(e) =>
                          setOptions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, scoreWeight: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="tabular-nums-mono h-9 w-16 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs font-semibold dark:border-obs-border dark:bg-obs-elevated dark:text-obs-amber"
                      />
                    )}

                    {options.length > 2 && (
                      <button
                        type="button"
                        title="Hapus opsi"
                        onClick={() => handleRemoveOption(idx)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:text-obs-text-muted dark:hover:bg-[#EF4444]/12 dark:hover:text-obs-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {opt.imageUrl && (
                    <div className="ml-11 flex items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-2 dark:border-obs-border dark:bg-obs-elevated/70">
                      <img
                        src={opt.imageUrl}
                        alt={`Preview gambar opsi ${opt.label}`}
                        className="max-h-16 max-w-[140px] rounded border border-slate-200 bg-white object-contain p-0.5 dark:border-obs-border"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setOptions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, imageUrl: undefined } : item
                            )
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-obs-danger dark:hover:bg-[#EF4444]/12"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus gambar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <input
              ref={optionImageInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && optionImageTargetIdx !== null) {
                  void handleOptionImageFile(optionImageTargetIdx, file);
                }
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          {/* Explanation */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
              Pembahasan (Opsional — mendukung rumus LaTeX)
            </label>
            <textarea
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Tulis penjelasan atau langkah penyelesaian untuk Mode Review..."
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm leading-relaxed focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5 dark:border-obs-border-subtle">
          <Button variant="secondary" onClick={() => !saving && onClose()}>
            Batal
          </Button>
          <Button type="submit" loading={saving}>
            {initialQuestion ? 'Simpan Perubahan' : 'Tambah Soal'}
          </Button>
        </div>
      </form>
    </div>
  );
}
