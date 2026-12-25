import { useState } from 'react';
import { Plus } from 'lucide-react';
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
    <div className="divide-y divide-slate-900/10 border-y border-slate-900/10 dark:divide-white/10 dark:border-white/10">
      {FAQ_ITEMS.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleItem(item.id)}
              className={`group flex w-full items-center justify-between gap-4 text-left transition-colors ${
                compact ? 'py-3.5' : 'py-5'
              }`}
            >
              <span
                className={`font-bold leading-snug transition-colors ${
                  compact ? 'text-[13.5px]' : 'text-sm sm:text-[15.5px]'
                } ${
                  isOpen
                    ? 'text-brand dark:text-brand-tint'
                    : 'text-slate-900 group-hover:text-brand dark:text-obs-text dark:group-hover:text-brand-tint'
                }`}
              >
                {item.question}
              </span>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
                  isOpen
                    ? 'rotate-45 text-brand dark:text-brand-tint'
                    : 'text-slate-400 group-hover:text-slate-700 dark:text-obs-text-muted dark:group-hover:text-obs-text'
                }`}
              >
                <Plus className="h-4 w-4" />
              </span>
            </button>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <p
                  className={`leading-relaxed text-slate-600 dark:text-obs-text-secondary ${
                    compact ? 'pb-4 text-xs' : 'pb-5 pr-8 text-xs sm:text-sm'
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
      <section id="faq" className="py-6">
        <div className="mb-3.5">
          <div className="text-[10.5px] font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
            FAQ
          </div>
          <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-obs-text">
            Hal yang Sering{' '}
            <span className="font-editorial text-[1.06em] text-brand dark:text-brand-tint">
              Ditanyakan
            </span>
          </h2>
        </div>
        {accordionList}
      </section>
    );
  }

  return (
    <section id="faq" className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-start gap-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <div className="text-xs font-bold tracking-widest text-brand uppercase dark:text-brand-tint">
              Pertanyaan Umum (FAQ)
            </div>
            <h2 className="mt-2 text-2xl font-extrabold leading-[1.12] tracking-tight text-slate-900 dark:text-obs-text sm:text-4xl">
              Hal yang Sering{' '}
              <span className="font-editorial text-[1.06em] text-brand dark:text-brand-tint">
                Ditanyakan
              </span>
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-obs-text-secondary sm:text-sm">
              Jawaban singkat seputar cara kerja offline PWA, sumber &amp; import soal, hingga
              sistem penilaian ujian di CBT Lab.
            </p>
          </Reveal>

          <Reveal delay={80} className="lg:col-span-8">
            {accordionList}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
