import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  FileUp,
  FolderArchive,
  FolderOpen,
  ImageIcon,
  ImagePlus,
  PlayCircle,
  UploadCloud,
} from 'lucide-react';
import { commitImport, previewImportFiles } from '../../services/importer/importService';
import {
  attachLocalImageFilesToDraft,
  collectPendingLocalImages,
  isLocalImageRef,
} from '../../services/importer/localImages';
import type { DraftImportPackage } from '../../services/importer/schemas';
import {
  downloadTemplateCsv,
  downloadTemplateJson,
  downloadTemplateXlsx,
  downloadTemplateZip,
} from '../../services/importer/templates';
import { confirmDialog } from '../../stores/useConfirmStore';
import { toast } from '../../stores/useToastStore';
import { AlertBanner } from '../../components/ui/AlertBanner';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { QuestionImage } from '../../components/ui/QuestionImage';
import { RichMathText } from '../../components/ui/RichMathText';

type Step = 1 | 2 | 3;

export function ImportWizardPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const imageFilesInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>(1);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [attachingImages, setAttachingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  const [draft, setDraft] = useState<DraftImportPackage | null>(null);
  const [packageTitle, setPackageTitle] = useState('');
  const [examGroupName, setExamGroupName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [passingGrades, setPassingGrades] = useState<Record<string, string>>({});

  const [savedResult, setSavedResult] = useState<{ packageId: string; questionCount: number; title: string } | null>(
    null
  );

  const pendingLocalImages = useMemo(
    () => (draft ? collectPendingLocalImages(draft) : []),
    [draft]
  );

  const previewQuestions = useMemo(() => {
    if (!draft) return [];
    const indexed = draft.questions.map((q, idx) => ({ q, idx }));
    const firstFive = indexed.slice(0, 5);
    const hasImgInFirstFive = firstFive.some(
      ({ q }) => Boolean(q.imageUrl) || q.options.some((o) => Boolean(o.imageUrl))
    );
    if (hasImgInFirstFive || indexed.length <= 5) return firstFive;

    const imageOnes = indexed
      .slice(5)
      .filter(({ q }) => Boolean(q.imageUrl) || q.options.some((o) => Boolean(o.imageUrl)))
      .slice(0, 2);
    if (imageOnes.length === 0) return firstFive;
    return [...indexed.slice(0, 3), ...imageOnes];
  }, [draft]);

  const processFiles = async (fileList: File[]) => {
    if (fileList.length === 0) return;
    setParsing(true);
    try {
      const preview = await previewImportFiles(fileList);
      setDraft(preview);
      setPackageTitle(preview.packageTitle);
      setExamGroupName(preview.examGroupName);
      setDurationMinutes(preview.defaultDurationMinutes);
      const pgInit: Record<string, string> = {};
      for (const cat of preview.categories) {
        pgInit[cat.code] = cat.passingGrade !== null ? String(cat.passingGrade) : '';
      }
      setPassingGrades(pgInit);
      setStep(2);

      const pending = collectPendingLocalImages(preview);
      if (preview.questions.length === 0) {
        toast.error('File tidak memiliki soal valid', 'Periksa daftar error di bawah untuk memperbaiki format file.');
      } else if (preview.errors.length > 0) {
        toast.warning(
          `Terbaca ${preview.questions.length} soal valid dengan ${preview.errors.length} peringatan`,
          'Kamu bisa memperbaiki file terlebih dahulu atau hanya menyimpan soal yang valid.'
        );
      } else if (pending.length > 0) {
        toast.info(
          `Terbaca ${preview.questions.length} soal · ${pending.length} gambar lokal perlu dilampirkan`,
          'Klik "Pilih Folder Gambar" di bawah untuk memasangkan semua gambar otomatis.'
        );
      } else {
        toast.success('File berhasil divalidasi', `${preview.questions.length} soal siap disimpan ke Bank Soal.`);
      }
    } catch (err) {
      toast.error('Gagal membaca file', err instanceof Error ? err.message : 'Format file tidak dapat diproses.');
    } finally {
      setParsing(false);
    }
  };

  const handleAttachLocalImages = async (files: File[]) => {
    if (!draft || files.length === 0) return;
    setAttachingImages(true);
    try {
      const res = await attachLocalImageFilesToDraft(draft, files);
      setDraft(res.draft);
      if (res.resolvedCount > 0 && res.remaining.length === 0) {
        toast.success(
          `Semua ${res.resolvedCount} gambar berhasil dipasangkan!`,
          'Seluruh gambar sudah dikompres dan siap tersimpan 100% offline.'
        );
      } else if (res.resolvedCount > 0) {
        toast.info(
          `${res.resolvedCount} gambar dipasangkan`,
          `Masih ada ${res.remaining.length} file gambar yang belum ditemukan.`
        );
      } else {
        toast.warning(
          'Tidak ada nama file yang cocok',
          'Pastikan nama file gambar sesuai dengan yang tertulis di file soal (contoh: fig_001_soal.png).'
        );
      }
    } catch (err) {
      toast.error('Gagal memasangkan gambar', err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setAttachingImages(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      void processFiles(files);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      void processFiles(files);
    }
  };

  const handleDownloadCsv = () => {
    downloadTemplateCsv();
    toast.success('Template CSV diunduh', 'Buka di Excel/Google Sheets, isi soalmu, lalu unggah kembali.');
  };

  const handleDownloadJson = () => {
    downloadTemplateJson();
    toast.success('Template JSON diunduh', 'Mendukung kategori TWK, TIU, TKP (bobot 1–5) & passing grade.');
  };

  const handleDownloadXlsx = () => {
    downloadTemplateXlsx();
    toast.success('Template Excel (.xlsx) diunduh', 'Isi langsung di Microsoft Excel atau Google Sheets lalu unggah kembali.');
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      await downloadTemplateZip();
      toast.success(
        'Template ZIP + Gambar diunduh',
        'Berisi soal.csv, folder images/ (.png), dan README panduan format gambar.'
      );
    } catch (err) {
      toast.error(
        'Gagal membuat template ZIP',
        err instanceof Error ? err.message : 'Terjadi kesalahan.'
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleCommit = async () => {
    if (!draft || draft.questions.length === 0) return;

    if (pendingLocalImages.length > 0) {
      const proceed = await confirmDialog({
        title: `${pendingLocalImages.length} Gambar Lokal Belum Dilampirkan`,
        description:
          'Beberapa soal masih merujuk ke nama file gambar lokal yang belum dilampirkan sehingga gambarnya tidak akan muncul saat ujian. Klik "Lampirkan Dulu" untuk memilih folder gambar, atau lanjutkan simpan sekarang.',
        variant: 'warning',
        confirmText: 'Tetap Simpan Tanpa Gambar',
        cancelText: 'Lampirkan Dulu',
      });
      if (!proceed) return;
    }

    if (draft.errors.length > 0) {
      const proceed = await confirmDialog({
        title: 'Simpan Hanya Soal yang Valid?',
        description: `Terdapat ${draft.errors.length} baris bermasalah yang akan dilewati. Sebanyak ${draft.questions.length} soal valid akan disimpan ke Bank Soal.`,
        variant: 'warning',
        confirmText: `Simpan ${draft.questions.length} Soal Valid`,
        cancelText: 'Periksa Lagi',
      });
      if (!proceed) return;
    }

    setSaving(true);
    try {
      const parsedPg: Record<string, number | null> = {};
      for (const [code, val] of Object.entries(passingGrades)) {
        const trimmed = val.trim();
        if (trimmed === '') {
          parsedPg[code] = null;
        } else {
          const num = Number(trimmed);
          parsedPg[code] = Number.isFinite(num) ? num : null;
        }
      }

      const res = await commitImport(draft, {
        packageTitle: packageTitle.trim() || draft.packageTitle,
        examGroupName: examGroupName.trim() || draft.examGroupName,
        defaultDurationMinutes: durationMinutes,
        categoryPassingGrades: parsedPg,
      });

      setSavedResult({
        packageId: res.packageId,
        questionCount: res.questionCount,
        title: packageTitle.trim() || draft.packageTitle,
      });
      setStep(3);
      toast.success('Import soal berhasil', `${res.questionCount} soal disimpan ke Bank Soal.`);
    } catch (err) {
      toast.error('Gagal menyimpan soal', err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const resetWizard = () => {
    setDraft(null);
    setSavedResult(null);
    setStep(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => navigate('/bank-soal')}
            className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Bank Soal
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text">
            Import Soal (ZIP / Excel / CSV / JSON)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-obs-text-secondary">
            Unggah file .xlsx, .csv, .json, atau arsip .zip (berisi file soal + folder gambar). Mendukung rumus LaTeX ($...$), bobot TKP 1–5, dan gambar pada soal maupun opsi A–E.
          </p>
        </div>
      </div>

      {/* Stepper — Single-row stretch on mobile, left-aligned on desktop */}
      <nav aria-label="Tahapan import soal" className="flex w-full items-center gap-1.5 sm:w-auto sm:gap-2">
        {[
          { num: 1, label: 'Pilih File', shortLabel: 'Pilih File' },
          { num: 2, label: 'Validasi & Preview', shortLabel: 'Validasi' },
          { num: 3, label: 'Selesai', shortLabel: 'Selesai' },
        ].map((item, idx) => {
          const active = step === item.num;
          const done = step > item.num;
          return (
            <div
              key={item.num}
              className={`flex items-center gap-1.5 sm:gap-2 ${idx > 0 ? 'flex-1 sm:flex-none' : ''}`}
            >
              {idx > 0 && (
                <div
                  className={`h-px min-w-[10px] flex-1 transition-colors sm:w-10 sm:flex-none ${
                    step >= item.num
                      ? 'bg-emerald-500/50 dark:bg-obs-accent/50'
                      : 'bg-slate-200 dark:bg-obs-border'
                  }`}
                />
              )}
              <div
                aria-current={active ? 'step' : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors sm:gap-2 sm:px-3 sm:text-xs ${
                  active
                    ? 'bg-brand font-semibold text-white'
                    : done
                    ? 'bg-emerald-500/11 text-emerald-700 dark:bg-[#10B981]/14 dark:text-obs-accent-tint'
                    : 'bg-light-elevated text-slate-500 dark:bg-obs-elevated dark:text-obs-text-muted'
                }`}
              >
                <span className="tabular-nums-mono font-bold">{item.num}</span>
                <span className="sm:hidden">{item.shortLabel}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </div>
            </div>
          );
        })}
      </nav>

      {/* STEP 1: Upload */}
      {step === 1 && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardContent className="p-6">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
                  dragging
                    ? 'border-brand bg-[#3B5BDB]/8 dark:border-brand dark:bg-[#3B5BDB]/14'
                    : 'border-slate-900/14 bg-light-elevated/60 hover:border-brand/60 hover:bg-[#3B5BDB]/4 dark:border-white/12 dark:bg-obs-elevated/60 dark:hover:border-brand/70 dark:hover:bg-obs-elevated'
                }`}
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#3B5BDB]/20 bg-[#3B5BDB]/10 text-brand dark:border-[#849DFF]/25 dark:bg-[#3B5BDB]/16 dark:text-brand-tint">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <p className="mt-4 text-base font-semibold text-slate-900 dark:text-obs-text">
                  {parsing
                    ? 'Memproses & memvalidasi file...'
                    : 'Seret file .zip, .xlsx, .csv, atau .json ke sini'}
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-obs-text-secondary">
                  Bisa langsung seret 1 arsip <strong>.zip</strong> (file soal + folder gambar) atau pilih file soal
                  beserta gambarnya sekaligus — diproses 100% lokal di browser.
                </p>
                <Button className="mt-5" size="sm" loading={parsing} icon={<FileUp className="h-4 w-4" />}>
                  Pilih File (ZIP / Excel / CSV / JSON)
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".zip,.xlsx,.xls,.csv,.json,application/zip,application/json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">Unduh Template Format</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary">
                Gunakan file contoh di bawah agar struktur kolom kategori, bobot opsi TKP (1–5), nilai minus, dan pembahasan langsung terbaca sempurna.
              </p>
              <div className="space-y-2.5">
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  loading={downloadingZip}
                  icon={<FolderArchive className="h-4 w-4 text-brand dark:text-brand-tint" />}
                  onClick={() => void handleDownloadZip()}
                >
                  <span className="flex-1 text-left">Unduh Template ZIP + Gambar (.zip)</span>
                  <Download className="h-3.5 w-3.5 opacity-60" />
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  icon={<FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-obs-accent-tint" />}
                  onClick={handleDownloadXlsx}
                >
                  <span className="flex-1 text-left">Unduh Template Excel (.xlsx)</span>
                  <Download className="h-3.5 w-3.5 opacity-60" />
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  icon={<FileSpreadsheet className="h-4 w-4 text-teal-600 dark:text-obs-cyan" />}
                  onClick={handleDownloadCsv}
                >
                  <span className="flex-1 text-left">Unduh Template CSV</span>
                  <Download className="h-3.5 w-3.5 opacity-60" />
                </Button>
                <Button
                  variant="secondary"
                  className="w-full justify-start"
                  icon={<FileJson className="h-4 w-4 text-blue-600 dark:text-[#60A5FA]" />}
                  onClick={handleDownloadJson}
                >
                  <span className="flex-1 text-left">Unduh Template JSON</span>
                  <Download className="h-3.5 w-3.5 opacity-60" />
                </Button>
              </div>
              <div className="rounded-lg border border-transparent bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600 dark:border-obs-border dark:bg-obs-elevated dark:text-obs-text-secondary">
                <div className="font-semibold text-slate-800 dark:text-obs-text">Panduan Format & Gambar:</div>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>
                    Soal <strong className="dark:text-obs-text">STANDARD</strong> (TWK/TIU/SKB/UTBK/Tes IQ): isi kolom{' '}
                    <code>correct_option</code> (misal <code>B</code>).
                  </li>
                  <li>
                    Soal <strong className="dark:text-obs-text">WEIGHTED_OPTION</strong> (TKP): isi kolom{' '}
                    <code>option_weights</code> dengan format <code>A:1|B:2|C:3|D:4|E:5</code>.
                  </li>
                  <li>
                    <strong className="dark:text-obs-text">Gambar Soal & Opsi A–E:</strong> isi kolom{' '}
                    <code>image_url</code> (gambar soal) atau <code>option_a_image</code>–<code>option_e_image</code>{' '}
                    (gambar tiap opsi) dengan URL <code>https://...</code> atau Data URL <code>data:image/...</code>.
                    Opsi bergambar boleh tanpa teks.
                  </li>
                  <li>
                    <strong className="dark:text-obs-text">Punya Banyak Gambar Lokal?</strong> Tulis cukup nama filenya
                    (misal <code>fig_001_soal.png</code>) di kolom <code>image_url</code> / <code>option_a_image</code>,
                    lalu unggah sebagai <strong>1 file .zip</strong> (berisi CSV/Excel + folder gambar),{' '}
                    <strong>atau</strong> pilih folder gambarnya di langkah Validasi (Step 2) untuk dipasangkan otomatis!
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* STEP 2: Validasi & Preview */}
      {step === 2 && draft && (
        <div className="space-y-5">
          {/* Summary Stats */}
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500 dark:text-obs-text-secondary">File Diproses</div>
                <div className="mt-0.5 truncate text-sm font-semibold text-slate-900 dark:text-obs-text">
                  {draft.fileName}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-obs-text-muted">
                  {draft.totalRowsParsed} baris data terbaca
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500 dark:text-obs-text-secondary">Soal Valid</div>
                <div className="tabular-nums-mono mt-0.5 text-xl font-bold text-emerald-600 dark:text-obs-accent-tint">
                  {draft.questions.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                  {draft.categories.length} kategori terdeteksi
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-xs text-slate-500 dark:text-obs-text-secondary">Baris Bermasalah</div>
                <div
                  className={`tabular-nums-mono mt-0.5 text-xl font-bold ${
                    draft.errors.length > 0
                      ? 'text-rose-600 dark:text-obs-danger'
                      : 'text-slate-900 dark:text-obs-text'
                  }`}
                >
                  {draft.errors.length}
                </div>
                <div className="text-xs text-slate-500 dark:text-obs-text-muted">
                  {draft.errors.length === 0 ? 'Semua baris lolos validasi' : 'Periksa detail error di bawah'}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Local Image Folder / Multi-File Matcher Card */}
          {pendingLocalImages.length > 0 && (
            <Card className="border-amber-300 bg-amber-50/70 dark:border-[#F59E0B]/40 dark:bg-[#F59E0B]/8">
              <CardContent className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-white text-amber-600 dark:border-[#F59E0B]/35 dark:bg-obs-card dark:text-obs-amber">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-amber-950 dark:text-obs-text">
                        Terdeteksi {pendingLocalImages.length} file gambar lokal belum terlampir
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-amber-900/80 dark:text-obs-text-secondary">
                        File soal merujuk pada nama file lokal (contoh:{' '}
                        <code className="rounded bg-white/80 px-1 py-0.5 text-[11px] dark:bg-obs-elevated dark:text-obs-text">
                          {pendingLocalImages.slice(0, 3).join(', ')}
                        </code>
                        {pendingLocalImages.length > 3 ? ` +${pendingLocalImages.length - 3} lainnya` : ''}). Pilih
                        folder gambar atau blok seluruh file gambarnya agar otomatis dipasangkan ke setiap soal & opsi.
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      loading={attachingImages}
                      icon={<FolderOpen className="h-4 w-4" />}
                      onClick={() => folderInputRef.current?.click()}
                    >
                      Pilih Folder Gambar
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={attachingImages}
                      icon={<ImagePlus className="h-4 w-4" />}
                      onClick={() => imageFilesInputRef.current?.click()}
                    >
                      Pilih File Gambar
                    </Button>
                  </div>
                </div>

                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                  onChange={(e) => {
                    const files = e.target.files ? Array.from(e.target.files) : [];
                    if (files.length > 0) void handleAttachLocalImages(files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <input
                  ref={imageFilesInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => {
                    const files = e.target.files ? Array.from(e.target.files) : [];
                    if (files.length > 0) void handleAttachLocalImages(files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </CardContent>
            </Card>
          )}

          {draft.errors.length > 0 && (
            <AlertBanner
              variant={draft.questions.length === 0 ? 'danger' : 'warning'}
              title={`Ditemukan ${draft.errors.length} kesalahan validasi`}
              description="Perbaiki baris berikut pada file sumber jika ingin semua soal masuk, atau lanjutkan menyimpan hanya soal yang valid."
            />
          )}

          {draft.errors.length > 0 && (
            <Card className="border-rose-200 dark:border-[#EF4444]/35">
              <CardHeader className="flex items-center gap-2 text-rose-700 dark:text-[#FCA5A5]">
                <AlertTriangle className="h-4 w-4" />
                <span className="text-sm font-semibold">Detail Kesalahan Baris</span>
              </CardHeader>
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50 text-slate-500 dark:bg-obs-elevated dark:text-obs-text-secondary">
                    <tr>
                      <th className="px-4 py-2 font-medium">Baris / No</th>
                      <th className="px-4 py-2 font-medium">Kolom</th>
                      <th className="px-4 py-2 font-medium">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-obs-border-subtle">
                    {draft.errors.map((err, i) => (
                      <tr key={i}>
                        <td className="tabular-nums-mono px-4 py-2 font-semibold text-rose-600 dark:text-obs-danger">
                          #{err.rowNumber}
                        </td>
                        <td className="px-4 py-2 font-mono text-slate-700 dark:text-obs-text">{err.field}</td>
                        <td className="px-4 py-2 text-slate-700 dark:text-obs-text-secondary">{err.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Metadata Form */}
          {draft.questions.length > 0 && (
            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                  Pengaturan Paket & Passing Grade
                </h2>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                      Judul Paket Soal
                    </label>
                    <input
                      type="text"
                      value={packageTitle}
                      onChange={(e) => setPackageTitle(e.target.value)}
                      className="h-10 w-full rounded-[11px] border border-slate-900/10 bg-white px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text dark:focus:border-brand"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                      Jenis Ujian (Exam Group)
                    </label>
                    <input
                      type="text"
                      value={examGroupName}
                      onChange={(e) => setExamGroupName(e.target.value)}
                      placeholder="Contoh: CPNS SKD, CPNS SKB, UTBK-SNBT, atau Tes IQ"
                      className="h-10 w-full rounded-[11px] border border-slate-900/10 bg-white px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-brand"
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
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Math.max(1, Number(e.target.value) || 1))}
                      className="tabular-nums-mono h-10 w-full rounded-[11px] border border-slate-900/10 bg-white px-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text dark:focus:border-brand"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-slate-700 dark:text-obs-text-secondary">
                    Kategori Terdeteksi & Target Passing Grade (opsional, kosongkan jika tidak perlu)
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {draft.categories.map((cat) => (
                      <div
                        key={cat.code}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 dark:border-obs-border dark:bg-obs-elevated"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-slate-900 dark:text-obs-text">
                            {cat.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-obs-text-muted">
                            <span>{cat.questionCount} soal</span>
                            <span>·</span>
                            <span>
                              {cat.defaultScoringType === 'WEIGHTED_OPTION'
                                ? 'Bobot 1–5'
                                : `+${cat.defaultCorrectScore}/${cat.defaultWrongScore}`}
                            </span>
                          </div>
                        </div>
                        <input
                          type="number"
                          placeholder="PG"
                          title={`Passing Grade untuk ${cat.name}`}
                          value={passingGrades[cat.code] ?? ''}
                          onChange={(e) =>
                            setPassingGrades((prev) => ({ ...prev, [cat.code]: e.target.value }))
                          }
                          className="tabular-nums-mono h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-center text-xs focus:border-blue-500 focus:outline-none dark:border-obs-border dark:bg-obs-card dark:text-obs-text dark:placeholder:text-obs-text-muted dark:focus:border-obs-accent"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Sample Question Preview */}
          {draft.questions.length > 0 && (
            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-obs-text">
                  Pratinjau Soal (Menampilkan {Math.min(5, draft.questions.length)} dari {draft.questions.length} soal)
                </h2>
              </CardHeader>
              <CardContent className="divide-y divide-slate-100 dark:divide-obs-border-subtle">
                {previewQuestions.map(({ q, idx }) => (
                  <div key={idx} className="space-y-2 py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums-mono text-xs font-bold text-slate-400 dark:text-obs-text-muted">
                        #{idx + 1}
                      </span>
                      <Badge variant="primary">{q.categoryName}</Badge>
                      {q.topic && <Badge variant="neutral">{q.topic}</Badge>}
                      <Badge variant={q.scoringType === 'WEIGHTED_OPTION' ? 'warning' : 'neutral'}>
                        {q.scoringType === 'WEIGHTED_OPTION'
                          ? 'Bobot Opsi (TKP)'
                          : `Benar +${q.correctScore} / Salah ${q.wrongScore}`}
                      </Badge>
                    </div>
                    <RichMathText
                      as="p"
                      text={q.stem}
                      className="text-sm font-medium text-slate-900 dark:text-obs-text"
                    />
                    {q.imageUrl &&
                      (isLocalImageRef(q.imageUrl) ? (
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-800 dark:border-[#F59E0B]/35 dark:bg-[#F59E0B]/10 dark:text-obs-amber">
                          <ImageIcon className="h-3.5 w-3.5" />
                          Menunggu file gambar: <code>{q.imageUrl}</code>
                        </div>
                      ) : (
                        <QuestionImage src={q.imageUrl} compact />
                      ))}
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
                              {opt.imageUrl &&
                                (isLocalImageRef(opt.imageUrl) ? (
                                  <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] text-amber-800 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/10 dark:text-obs-amber">
                                    <ImageIcon className="h-3 w-3" /> {opt.imageUrl}
                                  </span>
                                ) : (
                                  <img
                                    src={opt.imageUrl}
                                    alt={`Gambar opsi ${opt.label}`}
                                    className="max-h-16 rounded border border-slate-200 bg-white object-contain p-0.5 dark:border-obs-border"
                                  />
                                ))}
                              {opt.text && <RichMathText text={opt.text} />}
                            </div>
                          </div>
                          {q.scoringType === 'WEIGHTED_OPTION' && (
                            <span className="tabular-nums-mono shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-[#F59E0B]/15 dark:text-obs-amber">
                              +{opt.scoreWeight}
                            </span>
                          )}
                          {opt.isCorrect && (
                            <span className="shrink-0 font-semibold text-emerald-600 dark:text-obs-accent-tint">✓</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" onClick={resetWizard}>
              Pilih File Lain
            </Button>
            <Button
              size="lg"
              loading={saving}
              disabled={draft.questions.length === 0}
              icon={<CheckCircle2 className="h-4 w-4" />}
              onClick={handleCommit}
            >
              Simpan {draft.questions.length} Soal ke Bank Soal
            </Button>
          </div>
        </div>
      )}

      {/* STEP 3: Done */}
      {step === 3 && savedResult && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-transparent bg-emerald-50 text-emerald-600 dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-obs-accent-tint">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-obs-text">Import Berhasil!</h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-obs-text-secondary">
              Paket <strong className="dark:text-obs-text">{savedResult.title}</strong> ({savedResult.questionCount}{' '}
              soal) telah tersimpan di penyimpanan lokal dan siap dipakai latihan bahkan saat offline.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                size="lg"
                icon={<PlayCircle className="h-4 w-4" />}
                onClick={() => navigate(`/exam/setup?packageId=${savedResult.packageId}`)}
              >
                Mulai Ujian Paket Ini
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/bank-soal')}>
                Lihat Bank Soal
              </Button>
              <Button size="lg" variant="ghost" onClick={resetWizard}>
                Import File Lagi
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
