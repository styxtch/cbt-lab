import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Reveal } from './Reveal';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'official-status',
    question: 'Apakah CBT Lab aplikasi resmi dari BKN atau lembaga ujian?',
    answer:
      'Bukan. CBT Lab adalah simulator latihan mandiri dan independen—bukan aplikasi resmi maupun bocoran dari BKN atau penyelenggara ujian tertentu. Tampilan gaya CAT BKN disediakan semata untuk membiasakan diri dengan alur ujian, dan gratis dipakai tanpa perlu akun.',
  },
  {
    id: 'question-sources',
    question: 'Dari mana saya bisa mendapatkan soal untuk latihan?',
    answer:
      'Kamu bisa langsung mencoba 4 Paket Demo bawaan, menyalin soal latihan sendiri dari buku atau internet, atau meminta bantuan AI (seperti ChatGPT/Gemini) untuk membuatkan bank soal sesuai format template Excel, CSV, atau JSON yang sudah disediakan di menu Import Bank Soal.',
  },
  {
    id: 'import-formats',
    question: 'Format file apa saja yang didukung untuk import bank soal?',
    answer:
      'Mendukung file Excel (.xlsx), CSV, JSON, serta arsip ZIP jika soalmu menyertakan gambar lokal (termasuk gambar pada tiap pilihan jawaban A–E). Rumus matematika dengan sintaks LaTeX ($...$) juga otomatis dirender secara offline.',
  },
  {
    id: 'offline-pwa',
    question: 'Apakah tetap bisa dipakai tanpa koneksi internet (offline)?',
    answer:
      'Bisa. CBT Lab adalah aplikasi PWA yang menyimpan seluruh bank soal dan riwayat ujian secara lokal di perangkat (IndexedDB). Selama ujian berlangsung, jawaban dan sisa waktu tersimpan otomatis sehingga aman meski koneksi terputus atau halaman tidak sengaja tertutup.',
  },
  {
    id: 'backup-restore',
    question: 'Bagaimana jika ganti HP/laptop atau menghapus cache browser?',
    answer:
      'Karena seluruh data disimpan lokal tanpa server cloud, menghapus data situs browser akan ikut menghapus paket soal dan riwayatmu. Gunakan fitur Backup & Restore JSON di menu Pengaturan secara berkala untuk menyimpan cadangan atau memindahkan data ke perangkat lain.',
  },
  {
    id: 'scoring-system',
    question: 'Bagaimana sistem penilaian CPNS SKD/SKB, UTBK, dan Tes IQ di sini?',
    answer:
      'Untuk CPNS SKD tersedia pembobotan TWK/TIU (+5/0), TKP (skala poin 1–5), 5 preset jalur formasi, dan evaluasi passing grade. Untuk UTBK-SNBT dan Tes IQ tersedia simulasi estimasi skor serta pembahasan lengkap di setiap nomor soal.',
  },
  {
    id: 'mobile-desktop',
    question: 'Apakah nyaman dipakai di HP maupun laptop?',
    answer:
      'Ya. Tampilan otomatis menyesuaikan ukuran layar—di HP menggunakan antarmuka khusus yang lebih ringkas dan ramah jempol, sedangkan di desktop mendukung tata letak lebar, mode layar penuh, dan pintasan keyboard saat mengerjakan soal.',
  },
];

interface LandingFaqSectionProps {
  compact?: boolean;
}

export function LandingFaqSection({ compact = false }: LandingFaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const accordionList = (
    <div className="surface-card overflow-hidden rounded-2xl border border-slate-900/8 bg-white divide-y divide-slate-900/8 dark:border-white/8 dark:bg-obs-card dark:divide-white/8">
      {FAQ_ITEMS.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleItem(item.id)}
              className={`flex w-full items-center justify-between gap-3 text-left transition-colors ${
                compact
                  ? 'px-4 py-3.5 active:bg-light-elevated/60 dark:active:bg-obs-elevated/60'
                  : 'px-5 py-4 hover:bg-light-elevated/55 dark:hover:bg-obs-elevated/45'
              }`}
            >
              <span
                className={`font-bold leading-snug text-slate-900 dark:text-obs-text ${
                  compact ? 'text-[13px]' : 'text-sm sm:text-[15px]'
                }`}
              >
                {item.question}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 dark:text-obs-text-muted ${
                  isOpen ? 'rotate-180 text-brand dark:text-brand-tint' : ''
                }`}
              />
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <p
                  className={`leading-relaxed text-slate-600 dark:text-obs-text-secondary ${
                    compact ? 'px-4 pb-3.5 text-xs' : 'px-5 pb-4 text-xs sm:text-sm'
                  }`}
                >
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  if (compact) {
    return (
      <section id="faq" className="py-5">
        <div className="mb-3">
          <div className="text-[10.5px] font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
            FAQ
          </div>
          <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 dark:text-obs-text">
            Pertanyaan yang Sering Ditanyakan
          </h2>
        </div>
        {accordionList}
      </section>
    );
  }

  return (
    <section id="faq" className="py-14 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Reveal className="mb-8 text-center">
          <div className="text-xs font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
            Pertanyaan Umum (FAQ)
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-obs-text sm:text-3xl">
            Hal yang Sering{' '}
            <span className="font-editorial text-[1.08em] text-brand dark:text-brand-tint">
              Ditanyakan
            </span>
          </h2>
        </Reveal>

        <Reveal delay={80}>{accordionList}</Reveal>
      </div>
    </section>
  );
}
