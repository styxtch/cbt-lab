import { useState } from 'react';
import { Activity, ArrowRight, Check, Database } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Reveal } from './Reveal';

type InspectorTab = 'idb' | 'network';
type StorePreviewKey = 'packages' | 'questions' | 'sessions' | 'backup';

const STORE_PREVIEWS: Record<
  StorePreviewKey,
  { title: string; latency: string; code: string }
> = {
  packages: {
    title: 'indexedDB.table("packages").limit(1)',
    latency: 'Read · 0.4ms',
    code: `{
  "id": "pkg-cpns-skd-2026",
  "title": "Simulasi SKD CPNS 2026",
  "domain": "CPNS_SKD",
  "questionCount": 110,
  "storedAt": "Perangkat Lokal (IndexedDB)"
}`,
  },
  questions: {
    title: 'indexedDB.table("questions").limit(1)',
    latency: 'Read · 0.5ms',
    code: `{
  "id": "q-tiu-032",
  "category": "TIU · Numerik",
  "latex": "3x + 2y = 24, x - y = 3",
  "hasLocalImage": true,
  "syncToCloud": false
}`,
  },
  sessions: {
    title: 'indexedDB.table("sessions").last()',
    latency: 'Read · 0.3ms',
    code: `{
  "id": "ses-018",
  "status": "SUBMITTED",
  "score": { "TWK": 100, "TIU": 135, "TKP": 191, "total": 426 },
  "passedPassingGrade": true,
  "savedOffline": true
}`,
  },
  backup: {
    title: 'cbt-lab-backup-2026.json (100% Portabel)',
    latency: 'Export · Lokal',
    code: `{
  "app": "CBT Lab Offline PWA",
  "schemaVersion": 4,
  "packages": [ /* 12 paket soal */ ],
  "questions": [ /* 420 butir soal */ ],
  "sessions": [ /* 18 riwayat skor */ ]
}`,
  },
};

const INITIAL_NET_LOGS = [
  '✓ [LOCAL] Sesi ujian dibuka dari IndexedDB (0 HTTP call)',
  '✓ [LOCAL] Soal & gambar dimuat dari cache PWA (0 HTTP call)',
];

interface LocalPrivacyInspectorProps {
  isReturningUser: boolean;
  onGoToDashboard: () => void;
  compact?: boolean;
}

export function LocalPrivacyInspector({
  isReturningUser,
  onGoToDashboard,
  compact = false,
}: LocalPrivacyInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('idb');
  const [activeStore, setActiveStore] = useState<StorePreviewKey>('packages');
  const [localWrites, setLocalWrites] = useState(3);
  const [testQuestionNum, setTestQuestionNum] = useState(18);
  const [netLogs, setNetLogs] = useState<string[]>(INITIAL_NET_LOGS);

  const previewMeta = STORE_PREVIEWS[activeStore];

  const handleTestLocalSave = () => {
    const nextNum = testQuestionNum < 20 ? testQuestionNum + 1 : 1;
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    setLocalWrites((prev) => prev + 1);
    setTestQuestionNum(nextNum);
    setNetLogs((prev) => [
      ...prev.slice(-3),
      `✓ [${ts}] Jawaban #${nextNum} → IndexedDB (0.3ms) · 0 HTTP request keluar`,
    ]);
  };

  const inspectorCard = (
    <div className="landing-elevated-card overflow-hidden rounded-[22px] border border-slate-900/10 bg-white dark:border-white/10 dark:bg-obs-card">
      {/* Inspector Header Chrome & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/8 bg-light-elevated px-3.5 py-2.5 dark:border-white/8 dark:bg-obs-elevated/90 sm:px-4">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('idb')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'idb'
                ? 'bg-brand text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
            }`}
          >
            <Database className="h-3.5 w-3.5 shrink-0" />
            <span>IndexedDB</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('network')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'network'
                ? 'bg-brand text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-obs-text-secondary dark:hover:text-obs-text'
            }`}
          >
            <Activity className="h-3.5 w-3.5 shrink-0" />
            <span>Network</span>
            <span
              className={`tabular-nums-mono rounded-full px-1.5 py-0.5 text-[10.5px] font-extrabold ${
                activeTab === 'network'
                  ? 'bg-white/20 text-white'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-obs-accent-tint'
              }`}
            >
              0 req
            </span>
          </button>
        </div>

        <span className="tabular-nums-mono hidden text-[11px] font-semibold text-emerald-600 dark:text-obs-accent-tint sm:inline">
          ● cbt-lab-db (v4)
        </span>
      </div>

      {/* TAB 1: INDEXEDDB LOKAL */}
      {activeTab === 'idb' ? (
        <div className={compact ? 'p-3.5' : 'p-4 sm:p-5'}>
          {/* Storage Breakdown Bar */}
          <div className="rounded-2xl border border-slate-900/8 bg-light-elevated/80 p-3 dark:border-white/8 dark:bg-obs-elevated/80">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 dark:text-obs-text">
                Penyimpanan Perangkat (Browser Ini)
              </span>
              <span className="tabular-nums-mono font-bold text-brand dark:text-brand-tint">
                2.4 MB / Kuota Lokal
              </span>
            </div>
            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 dark:bg-white/10">
              <div className="h-full bg-brand" style={{ width: '44%' }} title="Bank Soal" />
              <div
                className="h-full bg-emerald-500 dark:bg-obs-accent"
                style={{ width: '34%' }}
                title="Gambar Kompresi"
              />
              <div
                className="h-full bg-amber-500 dark:bg-obs-amber"
                style={{ width: '22%' }}
                title="Riwayat & Skor"
              />
            </div>
            <div className="mt-2 flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] text-slate-500 dark:text-obs-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand" />
                Soal (1.1 MB)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-obs-accent" />
                Gambar (0.8 MB)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500 dark:bg-obs-amber" />
                Riwayat (0.5 MB)
              </span>
            </div>
          </div>

          {/* Clickable Store Cards */}
          <div className="mt-3.5 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'packages' as const, name: 'packages', meta: '12 paket' },
                { id: 'questions' as const, name: 'questions', meta: '420 soal' },
                { id: 'sessions' as const, name: 'sessions', meta: '18 riwayat' },
              ] as const
            ).map((store) => {
              const selected = activeStore === store.id;
              return (
                <button
                  key={store.id}
                  type="button"
                  onClick={() => setActiveStore(store.id)}
                  className={`rounded-xl border p-2.5 text-left transition-all sm:p-3 ${
                    selected
                      ? 'border-brand bg-brand/8 ring-2 ring-brand/25 dark:border-brand-tint dark:bg-brand/14 dark:ring-brand-tint/25'
                      : 'border-slate-900/8 bg-light-elevated/70 hover:border-brand/50 dark:border-white/8 dark:bg-obs-elevated/70 dark:hover:border-brand-tint/50'
                  }`}
                >
                  <div className="tabular-nums-mono truncate text-xs font-extrabold text-slate-900 dark:text-obs-text">
                    {store.name}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500 dark:text-obs-text-secondary">
                    {store.meta}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Record / Backup JSON Console */}
          <div className="mt-3.5 rounded-2xl border border-white/10 bg-[#0F172A] p-3.5 font-mono text-[11.5px] text-slate-200">
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-white/10 pb-2 text-[11px]">
              <span className="truncate font-bold text-[#849DFF]">{previewMeta.title}</span>
              <span className="shrink-0 text-emerald-400">{previewMeta.latency}</span>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed text-slate-300">
              {previewMeta.code}
            </pre>
          </div>

          {/* Quick Actions */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveStore('backup')}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                activeStore === 'backup'
                  ? 'border-brand bg-brand/12 text-brand dark:border-brand-tint dark:bg-brand/20 dark:text-brand-tint'
                  : 'border-slate-900/10 bg-light-elevated text-slate-700 hover:border-brand/50 dark:border-white/10 dark:bg-obs-elevated dark:text-obs-text'
              }`}
            >
              {'{ }'} Lihat Struktur Backup JSON
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('network')}
              className="text-xs font-bold text-brand hover:underline dark:text-brand-tint"
            >
              Cek Tab Network (0 Request) →
            </button>
          </div>
        </div>
      ) : (
        /* TAB 2: NETWORK MONITOR (0 REQUESTS) */
        <div className={compact ? 'p-3.5' : 'p-4 sm:p-5'}>
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-slate-900/8 bg-light-elevated/80 py-3 dark:border-white/8 dark:bg-obs-elevated/80">
              <div className="tabular-nums-mono text-xl font-extrabold text-emerald-600 dark:text-obs-accent-tint">
                0
              </div>
              <div className="text-[11px] text-slate-500 dark:text-obs-text-secondary">
                HTTP Requests
              </div>
            </div>
            <div className="rounded-2xl border border-slate-900/8 bg-light-elevated/80 py-3 dark:border-white/8 dark:bg-obs-elevated/80">
              <div className="tabular-nums-mono text-xl font-extrabold text-emerald-600 dark:text-obs-accent-tint">
                0 B
              </div>
              <div className="text-[11px] text-slate-500 dark:text-obs-text-secondary">
                Data ke Server
              </div>
            </div>
            <div className="rounded-2xl border border-slate-900/8 bg-light-elevated/80 py-3 dark:border-white/8 dark:bg-obs-elevated/80">
              <div className="tabular-nums-mono text-xl font-extrabold text-brand dark:text-brand-tint">
                {localWrites}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-obs-text-secondary">
                Tulis Lokal
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-900/8 bg-light-elevated/80 p-3.5 dark:border-white/8 dark:bg-obs-elevated/80">
            <div className="text-xs">
              <div className="font-bold text-slate-900 dark:text-obs-text">
                Uji Aktivitas Jaringan
              </div>
              <div className="text-slate-500 dark:text-obs-text-secondary">
                Simulasikan simpan jawaban &amp; cek apakah ada data keluar.
              </div>
            </div>
            <button
              type="button"
              onClick={handleTestLocalSave}
              className="rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-brand-hover"
            >
              Tes Simpan Jawaban
            </button>
          </div>

          <div className="mt-3.5 rounded-2xl border border-white/10 bg-[#0F172A] p-3.5 font-mono text-[11.5px] text-slate-200">
            <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2 text-[11px] text-slate-400">
              <span>Filter: XHR / Fetch (Server Eksternal)</span>
              <span className="font-bold text-emerald-400">0 outbound</span>
            </div>
            <div className="space-y-1.5 leading-relaxed">
              <div className="text-slate-400">// Menunggu aktivitas jaringan eksternal...</div>
              {netLogs.map((line, i) => (
                <div key={`${line}-${i}`} className="text-emerald-400">
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (compact) {
    return (
      <section id="privasi" className="pt-5 pb-2">
        <div className="mb-3">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/14 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-obs-accent-tint">
            Privasi Lokal • Offline-First
          </div>
          <h2 className="mt-2 text-lg font-bold leading-snug tracking-tight text-slate-900 dark:text-obs-text">
            Semua Tersimpan di Browsermu,{' '}
            <span className="font-editorial text-[1.06em] text-emerald-600 dark:text-obs-accent-tint">
              Bukan di Server
            </span>
          </h2>
        </div>

        {inspectorCard}

        <Button
          size="lg"
          variant="primary"
          onClick={onGoToDashboard}
          className="mt-4 h-11 w-full rounded-xl text-sm"
        >
          <span>{isReturningUser ? 'Lanjut ke Dashboard' : 'Buka Dashboard Sekarang'}</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </section>
    );
  }

  return (
    <section id="privasi" className="py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* Left Pillars + Closing CTA */}
          <Reveal className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-obs-accent-tint">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-obs-accent" />
              Arsitektur Offline-First · Zero Cloud
            </div>
            <h2 className="mt-3 text-2xl font-extrabold leading-[1.12] tracking-tight text-slate-900 dark:text-obs-text sm:text-4xl">
              Semua tersimpan di browsermu.{' '}
              <span className="font-editorial text-[1.05em] text-emerald-600 dark:text-obs-accent-tint">
                Bukan di server kami.
              </span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-obs-text-secondary">
              CBT Lab berjalan 100% di perangkatmu menggunakan{' '}
              <strong className="text-slate-900 dark:text-obs-text">IndexedDB</strong> dan{' '}
              <strong className="text-slate-900 dark:text-obs-text">Service Worker (PWA)</strong>.
              Coba pindah antara tab <strong className="text-slate-900 dark:text-obs-text">IndexedDB</strong>{' '}
              dan <strong className="text-slate-900 dark:text-obs-text">Network</strong> di samping.
            </p>

            <div className="mt-5 space-y-2.5 text-xs sm:text-sm">
              {[
                {
                  title: 'IndexedDB Lokal & Instan',
                  desc: 'Paket soal, gambar kompresi, dan riwayat skor tersimpan aman di perangkatmu.',
                },
                {
                  title: 'Tanpa Akun & 0 Permintaan Jaringan',
                  desc: 'Tidak ada login, tidak ada pelacakan server, dan tetap jalan 100% offline.',
                },
                {
                  title: 'Backup & Restore 1 File JSON',
                  desc: 'Ekspor seluruh bank soal & riwayatmu kapan saja untuk dibagikan atau dipindah.',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-600 dark:text-obs-accent-tint">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-obs-text">{item.title}</div>
                    <div className="text-xs text-slate-600 dark:text-obs-text-secondary">
                      {item.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6">
              <Button size="lg" variant="primary" onClick={onGoToDashboard}>
                <span>{isReturningUser ? 'Lanjut ke Dashboard' : 'Buka Dashboard Sekarang'}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </Reveal>

          {/* Right Interactive Inspector */}
          <Reveal delay={120} className="lg:col-span-7">
            {inspectorCard}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
