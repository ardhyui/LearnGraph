# State otomasi LearnGraph — dibaca & diperbarui setiap sesi

Terakhir diperbarui: 2026-12-29 (PR #505 — umumkan hasil muat ulang
kartu **My learning** saat selesai di `/profile`; berikutnya: umumkan hasil
simpan konsep saat selesai di `/admin/concepts`.)

## Tugas berikutnya

Poles aksesibilitas terlihat admin: **umumkan hasil simpan konsep saat selesai
di `/admin/concepts`**. `src/routes/admin/concepts.tsx` (UI bahasa Inggris, D2)
merender region status `sr-only` `role="status"` `aria-live="polite"` di
dalam form simpan konsep (baris ~499) yang saat ini hanya berisi
`{saving ? 'Saving the concept…' : ''}`, sehingga pembaca layar mendengar
fase "Saving the concept…" lalu senyap — tidak pernah diumumkan bahwa
penyimpanan selesai maupun hasilnya (WCAG 4.1.3); hasilnya hanya terlihat
di tabel/notifikasi. Kini ekspresinya menjadi tiga cabang
`{saving ? 'Saving the concept…' : !error ? 'Concept saved.' : ''}`
(copy bahasa Inggris, D2; cabang `saving` mengambil alih saat proses
berjalan sehingga hasil basi tidak diumumkan; tetap kosong saat `error`
terisi). `submit`/`handleSubmit`, `saveConcept`, tombol **Create**/**Update**
(`disabled`/`aria-busy`), form field, banner galat `role="alert"`, tabel,
dan copy tidak berubah; tidak ada state/handler/live region/pemindahan fokus
baru, migrasi, atau dependensi; kontrak Michi (`src/components/michi/`)
tidak disentuh. Hitungan berkas: `role="status"` tetap 2 di komponen ini;
`aria-live="polite"` tetap 2; `Saving the concept…` tetap 1.

Langkah:

1. Ubah ekspresi region status menjadi tiga cabang di atas (satu baris).
2. Jangan menambah state, handler, live region, atau pemindahan fokus baru;
   `submit`/`handleSubmit`/`saveConcept` tetap.
3. **Test** — buat
   `tests/admin-concept-save-result-announcement.test.ts` (penjaga statis
   mengikuti pola `tests/study-today-result-announcement.test.ts` PR #502:
   ekspresi lengkap cabang busy/result/kosong, `role="status"` +
   `aria-live="polite"` + `sr-only` tetap, hitungan `role="status"` berkas
   tetap 2 dan `aria-live` 2, tanpa state/handler/fokus/live region baru —
   `useState`/`useRef`/`.focus(` tetap — serta tanpa
   `createServerFn`/`graphCall`/`rpc-schemas`/migrasi); serta sesuaikan
   literal di `tests/admin-concepts-save-status.test.ts` bila mengunci
   ekspresi lama.
4. **Smoke** — tidak ada cek baru (region sr-only tidak terlihat smoke);
   penjaga baris smoke 2758 tetap.
5. **Dokumentasi** — satu entri log bertanggal di `docs/ROADMAP.md`; tidak
   menandai milestone.

Gerbang: `npm run ci` utuh hijau sebelum PR (`TMPDIR` ke subdirektori
tulis-able di `$HOME`, port bebas — jangan pakai port sesi paralel; lint 0
warning); commit bahasa Indonesia `feat:`.

## Catatan lingkungan

- Jalankan `npm run ci` dengan `TMPDIR=/tmp/opencode` (bukan `/home`): banyak
  test membuat direktori `learngraph-*` di `os.tmpdir()`, dan `/home` milik root
  sehingga seluruh test gagal `EACCES`. Percobaan 2026-11-25 dengan
  `TMPDIR=/home` gagal di tahap tests karena alasan ini, bukan kode. Namun
  tmpfs `/tmp` bisa penuh: percobaan 2026-12-02 dengan `TMPDIR=/tmp/opencode`
  gagal hanya di smoke (unduhan workspace "no file", outbox reset tak
  tertulis, `errno: -122`) walau semua tahap lain hijau; mengulang dengan
  `TMPDIR=$HOME/.cache/learngraph-ci-tmp` (disk `/home` lega) hijau utuh.
  Arahkan `TMPDIR` ke subdirektori tulis-able di `/home`, jangan ke `/home`
  itu sendiri.
- Smoke memilih port bebas; `CI_PORT`/`CI_PREVIEW_PORT` eksplisit membantu bila
  port default dipakai proses lain. Jangan memakai port yang mungkin dipakai
  sesi paralel: percobaan 2026-12-01 dengan `CI_PORT=9641` gagal di smoke
  (`Port 9641 is already in use`) padahal semua tahap lain hijau; ulang dengan
  `CI_PORT=9701 CI_PREVIEW_PORT=9703` hijau utuh.
- Bila tahap tests CI gagal dengan `errno: -122`/`errno: 28` (EDQUOT/ENOSPC)
  saat menulis DB sementara atau `copyfile` ke `os.tmpdir()`, itu tmpfs `/tmp`
  yang penuh oleh sisa sesi-sesi sebelumnya — bukan kode. Percobaan 2026-11-27:
  `/tmp/opencode/node-compile-cache` (1,9G) + 158 direktori `learngraph-*`
  (242M) + log `ci-*.log` lama memenuhi tmpfs 4,9G; membersihkannya
  (`rm -rf /tmp/opencode/node-compile-cache /tmp/opencode/learngraph-*
  /tmp/opencode/ci-*.log`) membebaskan ~2,2G dan CI berikutnya hijau utuh.
  `/tmp/node-compile-cache` (default, ~1,8G) dibiarkan karena bisa dipakai
  proses lain.
- Mesin ini dipakai banyak sesi paralel (worktree opencode lain): percobaan
  pertama PR #290 (2026-12-04, `TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f`,
  port 9821/9823) gagal **hanya di smoke** — tiga cek kartu rekomendasi
  `/recommendations` gagal race (kartu belum termuat: "no recommendation
  cards", "0 item(s)")) padahal cek `each recommendation card opens its
  lesson` PASS di run yang sama, dan log dev server penuh `Failed to fetch` —
  karena sesi paralel lain menjalankan `vite build` (CPU ±194%) saat smoke
  berjalan. Bukan kode (perubahan hanya dua kelas CSS tautan di `/profile`).
  Setelah build paralel selesai, mengulang `npm run ci` utuh di port yang sama
  → hijau utuh. Bila smoke gagal dengan pola race serupa, cek dulu
  `ps aux | grep vite` / `uptime` sebelum menyimpulkan kode; jangan menunggu
  di tengah smoke — tunggu sesi paralel reda lalu ulangi gerbang utuh.
- PR #487 (2026-12-26): race smoke kedua yang terdokumentasi — cek
  `returning-learner dashboard has no page errors` gagal karena hydration
  mismatch `<details open>` dashboard saat mesin load 7+ (suite test repo
  Michi paralel, 4 core): klik Playwright pada `summary` kartu About mendarat
  sebelum hidrasi React selesai, jadi React menganggap atribut `open` berasal
  dari SSR. Bukan kode (perubahan hanya di `/recommendations`); setelah beban
  reda gerbang utuh hijau. Pola yang sama: tunggu load turun lalu ulangi.
- Jangan menjalankan `npm run ci` latar belakang dengan timeout eksplisit
  (percobaan 2026-12-26 ter-SIGTERM di menit 10 oleh batas 600 dtk alat shell
  — gerbang wajib ±25 menit); biarkan tanpa timeout dan tunggu notifikasi
  selesainya.

## Kandidat fitur (untuk siklus-siklus berikutnya, pilih satu per sesi)

Semua tanpa migrasi skema, terlihat pelajar/admin, dan bisa diverifikasi
otomatis; baca kodenya dulu lalu tulis spek konkret seperti tugas di atas.

1. Setelah form simpan knowledge state `/admin/states` (PR #193), tombol
   **Refresh** grafik `/domains` (PR #194), form **Create learner**
   `src/routes/data-entry.tsx` (PR #195), form **Create concept** di file
   yang sama (PR #196), form **Create prerequisite** (PR #197), form
   **Create knowledge state** (PR #198), tombol keputusan draf
   **Approve/Discard** `AiQuestionDrafts.tsx` (PR #199), tombol **Try
   again** `LearningOverview.tsx` (PR #200), tombol per-baris **Delete**
   halaman admin Quiz Questions (PR #201), dan tombol per-baris **Delete**
   halaman admin Lesson Content (PR #202), tombol per-baris **Delete**
   halaman admin Concepts (PR #203), tombol per-baris **Delete**
   halaman admin Learners (PR #204), tombol per-baris **Delete**
   halaman admin Knowledge States (PR #205), tombol per-baris **Delete**
   halaman admin Prerequisites (PR #206), dan tombol per-key **Revoke**
   panel **Connect an AI assistant** `src/components/ApiAccess.tsx`
   (PR #207), serta tombol **Sign out** footer sidebar
   `src/components/Sidebar.tsx` (PR #208), **ThemeToggle** (PR #209), serta
   fokus keyboard kedua `<Link>` sidebar (PR #211) dan fokus keyboard tombol
   **Close details** panel detail grafik (PR #213) selesai. Audit 2026-11-27: berkas
   ber-`<button>` yang belum punya `aria-busy` tinggal `ErrorPages.tsx`
   (tombol **Try again** boundary galat), `GraphDetailPanel.tsx` (tombol
   tutup), `theme-toggle.tsx`, dan `edu-psychology.tsx` (tombol akordeon) —
   semuanya tombol sinkron/UI, bukan operasi async; jangan menambah
   `aria-busy` palsu. Fokus keyboard + `type="button"` kedua tombol
    `src/routes/edu-psychology.tsx` selesai (PR #214), lalu fokus keyboard
    enam elemen tiga halaman auth `/sign-in`, `/forgot-password`,
    `/reset-password` selesai (PR #216), lalu fokus keyboard delapan tombol
    `/admin/concepts` selesai (PR #218), lalu fokus keyboard delapan tombol
    `/admin/learners` selesai (PR #219), lalu fokus keyboard tujuh tombol
    `/admin/prerequisites` selesai (PR #220), fokus keyboard lima tombol
    `/admin/psychometrics` selesai (PR #222), dan fokus keyboard tujuh tombol
    `/admin/states` selesai (PR #223), fokus keyboard + `type` dua tombol
    `/tests` selesai (PR #225), fokus keyboard + `type` sepuluh tombol
    serta tiga tautan `/japanese` lewat dua konstanta kelas selesai (PR #226),
    dan fokus keyboard + `type` enam belas tombol alur asesmen `/profile`
    selesai (PR #227), lalu fokus keyboard + `type` empat tombol terakhir
    `/profile` selesai (PR #228), lalu fokus keyboard + `type` sembilan tombol
     `/data-entry` selesai (PR #229), lalu fokus keyboard lima tombol
     terakhir `/status`/`DownloadWorkspace`/`RefreshExampleData` selesai
     (PR #230), lalu fokus keyboard + `type` delapan `<motion.button>`
     toolbar `/graph`/`/domains`/`/combined-graph` selesai (PR #231).
     Audit 2026-11-29 (PR #230): seluruh `<button>` biasa di
     `src/**/*.tsx` kini sudah punya gaya fokus (kelas `btn` dari
     `src/styles.css` memberi `focus:ring`, atau pasangan `focus-visible:`
     eksplisit) kecuali kontrak Michi
     `src/components/michi/SkillEvidence.tsx` — jangan disentuh. Tombol
     per-draf **Approve**/**Edit first**/**Discard**
     `AiQuestionDrafts.tsx` selesai (PR #232), dan tiga tombol panel
     **Connect an AI assistant** (`Create a read-only key`/**Copy**/**Revoke**)
     `ApiAccess.tsx` selesai (PR #233), lalu fokus keyboard lima tombol panel
     **Ask an AI tutor** `TutorContext.tsx` (PR #234), tiga tombol halaman
     pelajaran `learn.$conceptId` (PR #235), tombol **Try again** kartu
     **My learning** `LearningOverview.tsx` (PR #236), dan empat tombol
     literal halaman admin Quiz Questions `src/routes/admin/questions.tsx`
     (PR #237), dan dua tombol per-item **Edit**/**Delete** halaman admin
     Lesson Content `src/routes/admin/content.tsx` (PR #238), tombol
     **Keep my account** `DeleteAccount.tsx` (PR #239), dan tombol
     **Sign out** footer sidebar `Sidebar.tsx` (PR #240), dan tujuh tautan
     halaman `/privacy` `src/routes/privacy.tsx` (PR #241). Audit
     2026-11-30 (setelah PR #238): `DownloadMyData.tsx` (konstanta
     `button`) dan `ErrorPages.tsx` (konstanta `btn`) memang sudah
     berfokus. Audit 2026-12-01 (setelah PR #239 + PR #240): antrean
     tombol `<button>` tanpa fokus yang diketahui kosong; lima
     `<motion.button>` `/data-entry` (template tab `TAB_CONFIG.map` ~508
     + empat kartu ringkasan ~627/646/665/684) selesai lewat PR #242.
     Kandidat fokus berikutnya (audit 2026-12-01 setelah PR #242, semua
     `<motion.button>` tanpa pasangan fokus yang tersisa selain kontrak
     Michi): template tab `/recommendations`
     `src/routes/recommendations.tsx` selesai lewat PR #243, lalu tiga
     `<motion.button>` `/profile` `src/routes/profile.tsx` (kartu mode
     ~908, **Surprise Me!** ~1655, submit **Save** ~1664) selesai lewat
     PR #244 — tidak ada lagi tombol/`<motion.button>` tanpa pasangan
     fokus di luar kontrak Michi, dan catatan: tombol **Refresh** `/gaps`
     (~432) memakai kelas `btn` sehingga sudah berfokus — jangan diulang;
     empat `<motion.button>` `combined-graph`/tiga `domains`/satu `graph`
     (PR #231) dan **Run All Tests** `tests.tsx` (PR #225) sudah
     berfokus. Kandidat poles setelah antrean fokus habis (audit
     2026-12-01): ikon lucide dekoratif tanpa `aria-hidden="true"` —
     `recommendations.tsx` (~12) selesai lewat PR #245, `gaps.tsx` (~6)
     lewat PR #246, `domains.tsx` (3) lewat PR #247, dan `graph.tsx` (9)
     lewat PR #248, lima ikon `Sidebar.tsx` lewat PR #250, empat ikon
      `edu-psychology.tsx` lewat PR #251, delapan ikon
      `combined-graph.tsx` lewat PR #252, dan sebelas ikon `profile.tsx`
      (10 literal + template Mode Description) lewat PR #253. Sisa lain:
       `about.tsx` selesai lewat PR #264 (audit ikon About tertutup: seluruh
      55 pemakaian lucide tersembunyi — 53 literal + dua template `<Icon>`),
      `data-entry.tsx` (32 pemakaian ikon; pecahan pertama empat ikon atas
      lewat PR #266, pecahan kedua delapan ikon empat kartu ringkasan lewat
      PR #267, pecahan ketiga delapan ikon `FileText`/`Plus` heading empat
      seksi lewat PR #268, pecahan keempat empat ikon dekoratif (`Sparkles`
      intro, kedua ikon toggle Form/JSON, `Brain` heading psikometrik) lewat
      PR #269, dan penutupnya `aria-expanded` header akordeon kategori
      psikometrik + dua chevronnya `ChevronDown`/`ChevronRight` ~1086/~1088
      lewat PR #270 — sisa satu kini selesai lewat PR 2026-12-07:
      `ChevronDown w-6 h-6 animate-bounce` ~1521 (konektor "leads to"
      antar field prerequisite, di atas teks "leads to") disembunyikan
      setelah audit menyetujui teks terlihat sebagai penggantinya;
      akordeon serupa `admin/psychometrics.tsx`
      ~574–582 selesai lewat PR #272 — `aria-expanded` + dua chevron
      tersembunyi — dan 11 ikon dekoratif lain berkas itu selesai lewat
      PR #273, lalu dua `<X>` tombol tutup banner diberi `aria-label` +
      disembunyikan lewat PR #274 — audit ikon `admin/psychometrics`
      tertutup 15/15), dan
      satu `AlertCircle` galat DB di masing-masing
      `admin/questions.tsx` (~186) dan `admin/content.tsx` (~178) selesai
      lewat PR #265; `Network` brand `/sign-in` (~100) selesai lewat
      PR #249. Audit 2026-12-03 (setelah PR #274): berkas admin yang
      belum punya `aria-hidden` sama sekali — `admin/concepts.tsx`
      (14 pemakaian ikon; 9 dekoratif selesai lewat PR #275, 4 ikon
      tombol ikon-only selesai lewat PR #276, dan `Filter` ikut
      disembunyikan lewat PR #277 setelah select filter domainnya
      diberi label — audit ikon berkas itu tertutup 14/14),
      `admin/prerequisites.tsx` (14 pemakaian: 11 dekoratif — lihat
      Tugas berikutnya — dan 3 ikon tombol ikon-only), dan
      `admin/states.tsx` (~12); `admin/learners.tsx` (~14 pemakaian,
      1 sudah tersembunyi). Kandidat audit ikon berikutnya setelah
      Prerequisites: berkas-berkas itu, dengan pola pecahan sama (ikon
      dekoratif dulu, tombol ikon-only menyusul pola PR #274) — semua
      kini selesai: Concepts 14/14 (PR #275–#277), Prerequisites 14/14
      (PR #278–#279), States 13/13 (PR #280–#281), Learners 14/14
      (PR #282–#283).
     Kandidat terpisah (perubahan perilaku, butuh teks bukan
     `aria-hidden`): lima ikon status kartu/baris `profile.tsx`
     (~1352/~1354/~1517/~1519/~1521) diberi `<span className="sr-only">`
     lewat PR #285, lalu ikonnya sendiri disembunyikan lewat PR 2026-12-07
     karena status sudah diumumkan teks itu. Satu `progress.tsx`
     (`BarChart3` ~135) berada di dalam pembungkus gradien yang sudah
     `aria-hidden` — tidak perlu diubah. Jangan mengulang
     `/recommendations` dan `/gaps` (ikon literalnya sudah seluruhnya
     tersembunyi); `/domains` tertutup 11/11 lewat PR #284. Progress bar
     kartu **Today** `src/components/StudyToday.tsx` (~632) selesai lewat
     PR #286 (`aria-valuetext`), dan tujuh tautan teks kartu yang sama
     selesai lewat PR #287, lalu tujuh tautan halaman pelajaran
     `src/routes/learn.$conceptId.tsx` selesai lewat PR #288, lalu dua
     tautan panel **About LearnGraph & your data** `src/routes/index.tsx`
     selesai lewat PR #289. Kandidat tautan tanpa fokus berikutnya (audit
     2026-12-04 setelah PR #289 — semua `<Link>`/`<a>` tanpa pasangan fokus
     di luar kontrak Michi; kelas `btn`/konstanta `outline` sudah berfokus,
     jangan diulang): dua tautan **How your data is handled**
     `ApiAccess.tsx`/`DeleteAccount.tsx` di `/profile` selesai lewat PR
     #290, lalu tiga tautan auth `forgot-password.tsx` (~91) dan
     `reset-password.tsx` (~51/~59) selesai lewat PR #291, lalu tautan TOC
     `about.tsx` (~158, template `sections.map`) selesai lewat PR #292, lalu
     tiga tautan quick actions `status.tsx` (~593/~600/~607) selesai lewat
     PR #293, lalu tautan **Set up my learning plan** `profile.tsx` (~830)
     selesai lewat PR #294, lalu tautan `/gaps` `edu-psychology.tsx` (~715)
     dan **Review di Michi** `japanese.tsx` (~128) selesai lewat PR #295 —
     antrean fokus tautan habis; nama aksesibel tiga slider `type="range"`
     `/profile` selesai lewat PR #297, tiga slider form konsep
     `/admin/concepts` lewat PR #298 (lihat Riwayat); label enam
     field teks form konsep yang sama lewat PR #301, slider skor domain
     `admin/psychometrics.tsx` lewat PR #302, slider **Mastery Level**
     `admin/states.tsx` lewat PR #303, lima select `/admin/states` lewat
     PR #304, tiga field `/admin/learners` lewat PR #305, dan tiga field
     `/admin/prerequisites` (From/To/Reason) lewat PR #306, lalu select
     **Select Learner:** `admin/psychometrics.tsx` lewat PR #307. Audit
     2026-12-05 (setelah PR #307, skrip pencari kontrol tanpa nama
     aksesibel): hanya satu kontrol tersisa di luar kontrak Michi — input
     angka psikometrik per domain `data-entry.tsx`
     (~1109; label {domain.name} + elemen p deskripsi adalah saudara yang
     menutup sebelum input, satu template melayani ~39 domain — lihat
     Tugas berikutnya; useId tak boleh dipanggil dalam loop, jadi pakai
     id statis bermesin domain seperti
     data-entry-psychometric-{domain.id}), sedangkan
     **View in Graph**
     `data-entry.tsx` (~684) bersarang di dalam `<motion.button>` (nested
     interactive) dan dikecualikan sampai ada keputusan desain.
   Tombol **Try again**
   `StudyToday.tsx` sengaja dibiarkan tanpa penanda oleh PR #183 dan dikunci
   `tests/study-today-refresh-status.test.ts`; `src/components/michi/`
   adalah kontrak Michi — jangan disentuh. Baris "Lanjutan:"
   yang belum dicoret saat ini hanya butuh keputusan pemilik, error SSR langka,
   atau migrasi data — jangan dipilih tanpa perubahan kondisi.
2. Audit 2026-11-25: pemilih learner di `/progress`, `/gaps`,
   `/recommendations` ternyata sudah memakai pola yang sama (`useId` + `<label
   htmlFor>` + `<select>`); kandidat "pemilih learner yang lebih ringkas"
   digugurkan — jangan diulang.
3. Pola `aria-busy` + status `sr-only` sudah dipakai di `/sign-in`,
   `/forgot-password`, `/reset-password`, `/learn/$conceptId` (laporan diri dan
   kuis konsep), `DownloadMyData`, `DownloadWorkspace`,
   `RefreshExampleData`, `DeleteAccount`, kedua tombol panel **Ask an AI
   tutor** (`TutorContext`: **Prepare the context** PR #161, **Ask Claude**
   PR #162), tombol ringkasan **Review them now** (PR #164), tombol per-item
   **Review it now** (PR #165), tombol **Create a read-only key** di
   `ApiAccess.tsx` (PR #166), tombol **Save subjects** di `FocusEditor.tsx`
   (PR #167), tombol **Simpan praktik** di `/japanese` (PR #168), tombol
   **Nilai jawaban** di `/japanese` (PR #169), tombol **Mulai kuis yang
   disarankan** di `/japanese` (PR #170), tombol **Perbarui progres** di
   `/japanese` (PR #171), tombol **Latihan kuis** di `/japanese` (PR #172),
   tombol **Start learning** `Onboarding.tsx` (PR #173), tombol **Draft 4
   questions** `AiQuestionDrafts.tsx` (PR #174), dan tombol **Draft with
   Claude**/**Save what I kept** di `src/routes/admin/curriculum.tsx` (PR
   #175), tombol **Save item** di `src/routes/admin/content.tsx` (PR #176),
   tombol **Save question** di `src/routes/admin/questions.tsx` (PR #177), dan
   tombol **Compute Profiles**/**Save Scores** di
   `src/routes/admin/psychometrics.tsx` (PR #178), tombol **Refresh** di
   `src/routes/gaps.tsx` (PR #179), kedua tombol simpan kuis asesmen
   `src/routes/profile.tsx` (PR #180), ketiga tombol simpan batch asesmen
   `src/routes/profile.tsx` (PR #181), tombol **Save Profile**
   `src/routes/profile.tsx` (PR #182), tombol **Refresh study plan** kartu
   Today `src/components/StudyToday.tsx` (PR #183), tombol **Refresh**
   grafik `/graph` (PR #184), tombol **Refresh** grafik `/combined-graph`
   (PR #185), tombol **Refresh** halaman `/progress` (PR #186), tombol
   **Refresh** halaman `/recommendations` (PR #187), tombol **Refresh**
   halaman `/status` (PR #188), tombol **Run All Tests** `/tests` (PR #189),
   **Import from a file** `/admin/learners` (PR #190), form
   **Create**/**Update** konsep `/admin/concepts` (PR #191), form
   **Create** prerequisite `/admin/prerequisites` (PR #192), form simpan
   knowledge state `/admin/states` (PR #193), tombol **Refresh** grafik
   `/domains` (PR #194), form **Create learner** `/data-entry` (PR #195), form
   **Create concept** `/data-entry` (PR #196), dan form **Create prerequisite**
   `/data-entry` (PR #197), form **Create knowledge state** `/data-entry`
   (PR #198), tombol keputusan draf **Approve/Discard**
   `src/components/AiQuestionDrafts.tsx` (PR #199), tombol **Try again**
   `src/components/LearningOverview.tsx` (PR #200), dan tombol per-baris
   **Delete** halaman admin Quiz Questions (PR #201), serta tombol per-baris
   **Delete** halaman admin Lesson Content (PR #202), Concepts (PR #203),
   Learners (PR #204), Knowledge States (PR #205), Prerequisites (PR #206),
   dan tombol per-key **Revoke** panel **Connect an AI assistant**
   `src/components/ApiAccess.tsx` (PR #207), serta tombol **Sign out** footer
   sidebar `src/components/Sidebar.tsx` (PR #208), serta **ThemeToggle**
   `src/components/ui/theme-toggle.tsx`, serta fokus keyboard kedua `<Link>`
   sidebar `src/components/Sidebar.tsx` (PR #211), serta fokus keyboard tombol
   **Close details** panel detail grafik
   `src/components/GraphDetailPanel.tsx` (PR #213), serta fokus keyboard kedua tombol
   `src/routes/edu-psychology.tsx` (PR #214), serta fokus keyboard enam elemen
   tiga halaman auth `/sign-in`/`/forgot-password`/`/reset-password` (PR #216),
   serta fokus keyboard delapan tombol `/admin/concepts` (PR #218),
   `/admin/learners` (PR #219), tujuh tombol `/admin/prerequisites`
   (PR #220), lima tombol `/admin/psychometrics` (PR #222), tujuh tombol
   `/admin/states` (PR #223), dua tombol `/tests` (PR #225), sepuluh tombol
   dan tiga tautan `/japanese` (PR #226), serta enam belas tombol alur
   asesmen `/profile` (PR #227), lalu empat tombol terakhir `/profile`
   (PR #228), lalu sembilan tombol `/data-entry` (PR #229), lalu lima
   tombol `status`/`DownloadWorkspace`/`RefreshExampleData` (PR #230), lalu
   tiga tombol per-draf **Approve**/**Edit first**/**Discard**
   `AiQuestionDrafts.tsx` (PR #232), serta tiga tombol panel **Connect an AI
   assistant** `ApiAccess.tsx` (PR #233), lima tombol panel **Ask an AI
   tutor** `TutorContext.tsx` (PR #234), tiga tombol halaman pelajaran
   `learn.$conceptId` (PR #235), tombol **Try again** kartu
   **My learning** `LearningOverview.tsx` (PR #236), empat tombol
   literal `admin/questions.tsx` (PR #237), serta dua tombol per-item
   **Edit**/**Delete** `admin/content.tsx` (PR #238), tujuh tautan halaman
   pelajaran `learn.$conceptId` (PR #288), dan dua tautan panel About
   dashboard `src/routes/index.tsx` (PR #289), serta dua tautan **How your
   data is handled** `ApiAccess.tsx`/`DeleteAccount.tsx` di `/profile`
   (PR #290).
   Kandidat berikutnya: slider skor domain `/admin/psychometrics` sudah
   selesai (PR #302), slider **Mastery Level** `/admin/states` juga selesai
   (PR #303), dan antrean label form admin ditutup oleh PR #304/#305/#306;
   landmark `<main>` `/sign-in` selesai lewat PR #340, tautan tab baru
   `/japanese` selesai lewat PR #343, dan pesan galat tiga halaman auth
   dikaitkan ke field lewat PR #345; kandidat aksesibilitas berikutnya
   (`aria-controls` akordeon `/data-entry` dan tiga tombol disclosure) sudah
   selesai; deskripsi input skor psikometrik `/data-entry` juga selesai;
   dua paragraf metadata pada slider skor `/admin/psychometrics` juga selesai;
   skala ujung slider **Mastery Level** `/admin/states` selesai lewat PR #354,
   dan skala ujung slider **Mastery Level** `/data-entry` selesai lewat
   PR #355; skala ujung slider skor dan keyakinan `/profile` selesai lewat
   PR #358, deskripsi subscale `/profile` selesai lewat PR #361, petunjuk blok
   **Show first** `/learn/$conceptId` selesai lewat PR #364, pilihan jawaban
   kuis `/japanese` selesai lewat PR #365, dua field form praktik `/japanese`
   selesai lewat PR #366, tiga slider `/profile` selesai lewat PR #367, dan
   slider skor `/admin/psychometrics` selesai lewat PR #368, tiga slider form
   konsep `/admin/concepts` selesai lewat PR #369, dan tiga slider form konsep
   `/data-entry` selesai lewat PR #371, slider **Mastery Level**
   `/admin/states` selesai lewat PR #372, dan slider **Mastery Level**
   `/data-entry` selesai lewat PR #373, dan `aria-describedby` dua petunjuk
   field prerequisite `/data-entry` selesai lewat PR #375, serta
   `aria-describedby` penjelasan blok **Check yourself** `/learn/$conceptId`
   selesai lewat PR #376; `aria-describedby` petunjuk ambang lulus kuis
   `ConceptQuiz` selesai lewat PR #378, dan `aria-describedby` petunjuk panel
   **Ask an AI tutor** ke input **Your question** selesai lewat PR #379;
   `aria-describedby` petunjuk panel chat ke input **Anthropic API key**
   selesai lewat PR #385, `aria-describedby` penjelasan panel
   **Connect an AI assistant** ke input **Key name** selesai lewat PR #386,
   dan `aria-describedby` penjelasan panel **Draft questions with Claude**
   ke input **Anthropic API key** selesai lewat PR #389, serta
   `aria-describedby` paragraf instruksi halaman **Curriculum Import**
   `admin/curriculum.tsx` ke form drafnya selesai lewat PR #390, serta
   `aria-describedby` paragraf instruksi halaman **Lesson Content**
   `admin/content.tsx` ke form itemnya selesai lewat PR #391, serta
   `aria-describedby` paragraf instruksi halaman **Quiz Questions**
   `admin/questions.tsx` ke form pertanyaannya selesai lewat PR #392; lalu
   `aria-describedby` pesan galat kuis konsep `ConceptQuiz.tsx` selesai lewat
   PR #401, pesan galat editor subjek `FocusEditor.tsx` lewat PR #402, kedua
   pesan galat panel **Ask an AI tutor** `TutorContext.tsx` lewat PR #403,
   pesan galat panel **Connect an AI assistant** `ApiAccess.tsx` lewat PR
   #406, dan pesan galat panel **Draft questions with Claude**
   `src/components/AiQuestionDrafts.tsx` lewat PR #410, pesan galat panel
   **Your data** `DownloadMyData.tsx` lewat PR #411, dan pesan galat tombol
   **Download workspace (JSON)** `DownloadWorkspace.tsx` lewat PR #412, dan
   `role="alert"` banner galat simpan/hapus empat halaman admin CRUD
   (`admin/concepts.tsx`, `admin/learners.tsx`, `admin/states.tsx`,
   `admin/prerequisites.tsx`) lewat PR #413, `role="alert"` banner galat simpan
   `/admin/psychometrics` lewat PR #414, dan `role="status"` banner sukses
   `/admin/psychometrics` lewat PR #416, dan fokus kembali ke judul setelah
   menutup banner galat empat halaman admin CRUD lewat PR #417, serta fokus ke
   judul form saat form tambah/edit dibuka `/admin/concepts` dan
   `/admin/learners` lewat PR #418, fokus setelah mencabut API key di panel
   **Connect an AI assistant** `ApiAccess.tsx` lewat PR #451, fokus keyboard
   setelah **Try again** kartu **My learning** `LearningOverview.tsx` berhasil
   memuat ulang lewat PR #452, fokus keyboard setelah menyimpan form learner
   `/admin/learners` kembali ke tombol pemicu lewat PR #453, form concept
   `/admin/concepts` lewat PR #455, form knowledge state `/admin/states`
   lewat PR #456, form prerequisite `/admin/prerequisites` lewat PR #457,
   dan form lesson content `/admin/content` lewat PR #458, dan form
   pertanyaan `/admin/questions` lewat PR #459, lalu fokus setelah menilai
   jawaban panel **Ask an AI tutor** `TutorContext.tsx` lewat PR #460 —
   antrean fokus-setelah-simpan form admin CRUD tertutup; kandidat
   berikutnya (umumkan hasil pemuatan di region status halaman pelajar —
   `/recommendations` selesai lewat PR #487, `/progress` PR #488, `/gaps`
   PR #489, `/graph` PR #490, dan `/domains` PR #491; `/combined-graph`
   menyusul) ada di Tugas berikutnya.

Jangan mengulang pekerjaan yang sudah dicoret di `docs/ROADMAP.md`, dan
jangan membuat PR test-only (lihat `TASK_PROMPT.md`).

## Riwayat

- 2026-12-29: PR #505 — **Umumkan hasil muat ulang kartu "My learning"
  saat selesai di `/profile`** — region status `sr-only` `role="status"`
  `aria-live="polite"` di akhir `src/components/LearningOverview.tsx` kini
  mengumumkan `{retrying ? 'Retrying…' : data && !error ? `${data.progress.mastered}
  of ${data.progress.total} concepts mastered, ${data.reviewsDue} reviews due` :
  ''}` saat muat ulang selesai; cabang `retrying` mengambil alih saat proses
  berjalan sehingga data basi tidak diumumkan dan tetap kosong saat `!data`
  atau `error`. `load`, `retry`, `headingRef`/`errorRef`, tombol **Try again**
  (`disabled`/`aria-busy`), kartu progres, dan copy tidak berubah; tanpa
  state/handler/live region/pemindahan fokus baru, migrasi, atau dependensi;
  kontrak Michi (`src/components/michi/`) tidak disentuh. Hitungan berkas:
  `role="status"` tetap 3; `aria-live="polite"` tetap 2; `Retrying…` tetap 1.
  Test baru `tests/learning-overview-result-announcement.test.ts` (penjaga
  statis); `tests/learning-overview-retry-status.test.ts`,
  `tests/learning-overview-retry-focus.test.ts`, dan
  `tests/learning-overview-retry-success-focus.test.ts` hanya menyesuaikan
  literal ekspresi lama. Tidak ada cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge. Berikutnya: umumkan hasil simpan konsep saat selesai di
  `/admin/concepts` (lihat Tugas berikutnya).


- 2026-12-29: PR #502 — **Umumkan hasil pemuatan rencana belajar saat
  selesai di panel Today** — region status `sr-only` `role="status"`
  `aria-live="polite"` di baris pemilih learner `src/components/StudyToday.tsx`
  kini mengumumkan `{loading ? 'Refreshing your study plan…' : data && !error ?
  `${data.reviewsDue} ${data.reviewsDue === 1 ? 'review due' : 'reviews due'},
  ${data.next.length} to learn next` : ''}` (jumlah review jatuh tempo +
  konsep siap dipelajari) saat pemuatan selesai; cabang `loading` mengambil
  alih saat muat berjalan sehingga data basi tidak diumumkan dan tetap kosong
  saat `!data` atau `error`. `load`, `requestSeq`, `setData`/`setLoading`/
  `setError`, tombol **Refresh study plan** (`disabled`/`aria-busy`), pemilih
  learner, kartu progres, daftar review/Learn next, dan copy tidak berubah;
  tanpa state/handler/live region/pemindahan fokus baru, migrasi, atau
  dependensi; kontrak Michi `src/components/michi/` tidak disentuh. Hitungan
  berkas: `role="status"` tetap 5; `aria-live="polite"` tetap 4;
  `Refreshing your study plan…` tetap 1. Test baru
  `tests/study-today-result-announcement.test.ts` (penjaga statis);
  `tests/study-today-refresh-status.test.ts` hanya menyesuaikan literal
  ekspresi status menjadi ekspresi baru tanpa melonggarkan penjaga lain.
  Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.
  Berikutnya: umumkan hasil muat ulang kartu **My learning** saat selesai di
  `/profile` (lihat Tugas berikutnya).

- 2026-12-29: PR #500 — **Umumkan hasil simpan profil saat selesai di
  `/profile`** — region status `sr-only` `role="status"` `aria-live="polite"`
  di kartu **My learning** `src/routes/profile.tsx` (bawah tombol **Save
  Profile**) kini mengumumkan `{saving ? 'Saving your profile…' : success ?
  'Profile saved.' : ''}` dengan penanda `success` (string dari
  `persistScores`/`savedMessage`) saat penyimpanan selesai; cabang `saving`
  mengambil alih saat proses berjalan sehingga hasil basi tidak diumumkan dan
  tetap kosong saat `!success`. `saveProfile`, `persistScores`, tombol
  **Save Profile** (`disabled`/`aria-busy`), **Surprise Me!**, banner
  `data-testid="profile-success"`, dan copy tidak berubah; tanpa
  state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan
  berkas: `role="status"` tetap 4; `aria-live` tetap 3; `Saving your
  profile…` 1; `Profile saved.` 1. Test baru
  `tests/profile-save-result-announcement.test.ts` (penjaga statis);
  `tests/profile-save-status.test.ts`,
  `tests/profile-motion-button-focus.test.ts`, dan
  `tests/profile-assessment-status-sr-only.test.ts` menyesuaikan literal
  status menjadi ekspresi baru tanpa melonggarkan penjaga lain. Tidak ada
  cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau
  sebelum merge. Berikutnya: `aria-invalid` pada input **Anthropic API key**
  panel **Draft questions with Claude** (lihat Tugas berikutnya).

- 2026-12-28: PR #499 — **Umumkan hasil simpan jawaban kuis tunggal saat
  selesai di `/profile`** — region status `sr-only` `role="status"`
  `aria-live="polite"` di dialog kuis tunggal `src/routes/profile.tsx`
  (~1170, mode assessment) kini mengumumkan
  `{saving ? 'Saving your quiz result…' : success ? 'Quiz result saved.' : ''}`
  dengan penanda `success` (string dari `persistScores`/`savedMessage`) saat
  penyimpanan selesai; cabang `saving` mengambil alih saat proses berjalan
  sehingga hasil basi tidak diumumkan dan tetap kosong saat `!success`.
  `submitAssessment`, `persistScores`, tombol **Save my answers**/**Save quiz
  result** (`disabled`/`aria-busy`), dialog kuis, dan copy tidak berubah;
  tanpa state/handler/live region/fokus baru, migrasi, atau dependensi.
  Hitungan berkas: `role="status"` tetap 4; `aria-live` tetap 3;
  `Saving your quiz result…` 1; `Quiz result saved.` 1. Test baru
  `tests/profile-quiz-result-result-announcement.test.ts` (penjaga statis);
  `tests/profile-assessment-save-status.test.ts`,
  `tests/profile-assessment-status-sr-only.test.ts`,
  `tests/profile-batch-save-status.test.ts`, dan
  `tests/profile-save-status.test.ts` menyesuaikan literal status menjadi
  ekspresi baru tanpa melonggarkan penjaga lain. Tidak ada cek smoke baru;
  penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge.
  Berikutnya: umumkan hasil simpan profil saat selesai di `/profile` (lihat
  Tugas berikutnya).

- 2026-12-28: PR (sesi ini) — **Umumkan hasil simpan jawaban kuis saat
  selesai di `/profile` (batch)** — region status `sr-only` `role="status"`
  `aria-live="polite"` di kartu batch **All questions on one page**
  `src/routes/profile.tsx` kini mengumumkan `{saving ? 'Saving your quiz
  results…' : success ? 'Quiz results saved.' : ''}` dengan penanda
  `success` (string dari `persistScores`/`savedQuizzesLine`) saat
  penyimpanan selesai; cabang `saving` mengambil alih saat proses berjalan
  sehingga hasil basi tidak diumumkan dan tetap kosong saat `!success`.
  `submitBatchAssessments`, `persistScores`, tombol **Save answers**
  (`disabled`/`aria-busy`), progres batch, dan copy tidak berubah; tanpa
  state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan
  berkas: `role="status"` tetap 4; `aria-live` tetap 3; `Saving your quiz
  results…` 1; `Quiz results saved.` 1. Test baru
  `tests/profile-quiz-results-result-announcement.test.ts` (penjaga statis);
  `tests/profile-batch-save-status.test.ts` menyesuaikan literal status
  menjadi ekspresi baru tanpa melonggarkan penjaga lain. Tidak ada cek
  smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau
  sebelum merge. Berikutnya: umumkan hasil simpan jawaban kuis tunggal saat
  selesai di `/profile` (lihat Tugas berikutnya).


- 2026-12-28: PR (sesi ini) — **Umumkan hasil simpan skor saat selesai di
  `/admin/psychometrics`** — region status `sr-only` `role="status"`
  `aria-live="polite"` kartu **Score Progress**
  `src/routes/admin/psychometrics.tsx` kini mengumumkan
  `{computing ? 'Computing profiles…' : savingScores ? 'Saving scores…' : psychometricData && !error ? `${psychometricData.scoreCount} of ${psychometricData.totalDomains} domains scored` : ''}`
  dengan hitungan `psychometricData.scoreCount`/`psychometricData.totalDomains`
  saat penyimpanan selesai; cabang `computing`/`savingScores` mengambil alih
  saat proses berjalan dan `!error` mencegah pengumuman hitungan basi saat
  banner galat tampil; tetap kosong saat `!psychometricData`. `computeProfiles`,
  `saveScores`, tombol **Compute Profiles**/**Save Scores**
  (`disabled`/`aria-busy`), kartu "Scores", banner galat/sukses, dan copy
  tidak berubah; tanpa state/handler/live region/fokus baru, migrasi, atau
  dependensi. Hitungan berkas: `role="status"` tetap 2; `aria-live` tetap 1;
  `useState` 10; `useCallback` 1; `useRef` 1; `.focus(` 1; `Computing
  profiles…` 1; `Saving scores…` 1. Test baru
  `tests/psychometrics-result-announcement.test.ts` (penjaga statis);
  `tests/psychometrics-save-status.test.ts` dan
  `tests/admin-psychometrics-button-focus.test.ts` menyesuaikan literal status
  menjadi ekspresi baru tanpa melonggarkan penjaga lain. Tidak ada cek smoke
  baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge.
  Berikutnya: umumkan hasil simpan jawaban kuis saat selesai di `/profile`
  (lihat Tugas berikutnya).

- 2026-12-28: PR (sesi ini) — **Umumkan hasil System Status saat refresh
  selesai di `/status`** — region status `sr-only` `role="status"`
  `aria-live="polite"` di pembungkus judul + tombol **Refresh**
  `src/routes/status.tsx` kini mengumumkan
  `{loading ? 'Refreshing the system status…' : statusData && !error ? `System status: ${statusData.status}` : ''}`
  dengan status keseluruhan dari `statusData.status` (`healthy`/`degraded`/
  `error`) saat refresh selesai; tetap kosong saat `!statusData` karena state
  awal `null` dan jalur awal `useEffect` ~331 yang memanggil
  `buildStatusData()` tanpa mengubah region sebelum selesai, cabang `loading`
  mengambil alih saat refresh berjalan sehingga data basi tidak diumumkan,
  dan penanda `!error` mencegah pengumuman status basi saat banner galat
  tampil (karena `statusData` tidak di-reset di jalur `catch`
  `buildStatusData`). `fetchStatus`, `buildStatusData` (guard
  `!db || !isReady || !stats`, `setLoading`, `setError`, `setStatusData`,
  `setLastRefresh`, `finally` `setLoading`), tombol **Refresh**
  (`disabled={loading}`/`aria-busy={loading}`, label **Refresh**), loader,
  blok galat, banner **Overall Status**, kartu data/algoritma/fase,
  auto-refresh 30 detik, dan copy tidak berubah; tanpa state, handler, live
  region baru, atau pemindahan fokus; kontrak Michi
  `src/components/michi/` tidak disentuh. Hitungan berkas: `role="status"`
  tetap 1; `aria-live` tetap 1; `useState` 4; `useCallback` 2; `useRef` 0;
  `.focus(` 0; `Refreshing the system status…` tetap 1. Test baru
  `tests/status-result-announcement.test.ts` (penjaga statis); `tests/
  status-refresh-status.test.ts` menyesuaikan literal status lama menjadi
  ekspresi baru tanpa melonggarkan penjaga lain. Tidak ada cek smoke baru;
  penjaga baris smoke 2758 tetap. `README.md` dan `Roadmap.md` tidak
  diubah (tidak ada klaim/milestone berubah). `npm run ci` utuh hijau
  sebelum merge. Berikutnya: umumkan hasil simpan skor saat selesai di
  `/admin/psychometrics` (lihat Tugas berikutnya).

- 2026-12-28: PR #494 — **Umumkan hasil Run All Tests saat selesai di `/tests`** — region status `sr-only` `role="status"` `aria-live="polite"` di pembungkus tombol **Run All Tests** `src/routes/tests.tsx` kini mengumumkan `{isRunning ? 'Running your tests…' : summary.total ? `${summary.passed} of ${summary.total} tests passed${summary.failed ? `, ${summary.failed} failed` : ''}` : ''}` dengan hitungan `summary.passed`/`summary.total` (gagal bila ada) saat run selesai; tetap kosong saat `summary.total === 0` karena state awal dan reset awal `runAllTests` `setSummary({ total: 0, passed: 0, failed: 0 })`, cabang `isRunning` mengambil alih saat run berjalan sehingga hasil basi tidak diumumkan, dan `setSummary({ total, passed, failed }); setIsRunning(false);` di akhir `runAllTests` satu batch React. `runAllTests`, tombol **Run All Tests**, kartu ringkasan, grup/toggle coverage, dan alur per-baris tidak berubah; tanpa state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan berkas: `role="status"` tetap 1; `aria-live` tetap 1; `useState` 4; `useCallback` 0; `useRef` 0; `.focus(` 0; `Running your tests…` 1. Test baru `tests/tests-run-result-announcement.test.ts` (penjaga statis); `tests/tests-run-status.test.ts` dan `tests/tests-page-button-focus.test.ts` menyesuaikan literal status menjadi ekspresi baru (elemen status diratakan whitespace) tanpa melonggarkan penjaga lain. Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge. Berikutnya: umumkan hasil System Status saat refresh selesai di `/status` (lihat Tugas berikutnya).

- 2026-12-26: PR #492 — **Umumkan hasil Combined Graph saat pemuatan selesai di `/combined-graph`** — region status `sr-only` `role="status"` `aria-live="polite"` (~534, kini satu baris mengikuti gaya PR #490/#491) `src/routes/combined-graph.tsx` kini mengumumkan `{loading ? 'Refreshing the combined graph…' : nodes.length ? `${nodes.length} ${nodes.length === 1 ? 'node' : 'nodes'} in the graph` : ''}` dengan hitungan `nodes.length` (node learner/domain/konsep/bridge, tunggal/jamak) saat pemuatan selesai; tetap kosong saat `!selectedLearnerData` karena cabang awal `buildGraph` me-reset `nodes` ke `[]` (cabang `loading` mengambil alih saat muat berjalan, sehingga data basi tidak diumumkan; `setNodes(newNodes)`/`setEdges(newEdges)`/`setLoading(false)` di akhir `buildGraph` satu batch React). `buildGraph`, `fetchLearnerData`, tombol **Refresh** (`disabled`/`aria-busy`), pemilih learner, tiga toggle tampilan, `loading`, `setNodes`/`setEdges`, panel detail, dan baris muat tidak berubah; tanpa state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan berkas: `role="status"` tetap 1; `aria-live` tetap 1; `Refreshing the combined graph…` tetap 1. Test baru `tests/combined-graph-result-announcement.test.ts` (penjaga statis; elemen status diperiksa dengan whitespace diratakan, plus guard `setNodes([]);` untuk cabang kosong); `tests/combined-graph-refresh-status.test.ts` hanya menyesuaikan literal ekspresi lama → baru (elemen status kini diratakan; penjaga hitungan copy 1 dan penjaga lain tetap) dan `tests/combined-graph-icon-aria-hidden.test.ts` (ternyata juga mengunci literal ekspresi lama di penjaga "keeps the learner selector and its status announcement") hanya menyesuaikan literalnya tanpa melonggarkan penjaga lain. Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge. Berikutnya: umumkan hasil **Run All Tests** saat selesai di `/tests` (lihat Tugas berikutnya).

- 2026-12-26: PR #491 — **Umumkan hasil Domain Graph saat pemuatan selesai di `/domains`** — region status `sr-only` `role="status"` `aria-live="polite"` (~630, satu baris di baris kontrol `<div className="flex flex-wrap items-center gap-4">` ~612) `src/routes/domains.tsx` kini mengumumkan `{loading ? 'Refreshing the domain graph…' : stats.domains ? `${stats.domains} ${stats.domains === 1 ? 'domain' : 'domains'} in the graph` : ''}` dengan hitungan `stats.domains` (tunggal/jamak) saat pemuatan selesai; tetap kosong saat belum ada domain (cabang `loading` mengambil alih saat muat berjalan, sehingga data basi tidak diumumkan; `loading` mulai `true` sehingga pengumuman hanya muncul setelah build pertama selesai). `buildGraph`, tombol **Refresh** (`disabled`/`aria-busy`), toggle Correlations/Subscales, pemilih learner, `loading`, `setNodes`/`setEdges`, kartu statistik, panel detail, dan baris muat tidak berubah; tanpa state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan berkas: `role="status"` tetap 1; `aria-live` tetap 1; `Refreshing the domain graph…` tetap 1. Test baru `tests/domains-result-announcement.test.ts` (penjaga statis; ekspresi tetap satu baris gaya PR #490 sehingga elemen status diperiksa langsung); `tests/domains-refresh-status.test.ts` hanya menyesuaikan literal status menjadi ekspresi baru (penjaga hitungan copy 1 dan penjaga lain tetap). Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge (TMPDIR `$HOME/.cache/learngraph-ci-tmp-cfe24f-1226-domains`, port 19901/19903). Berikutnya: umumkan hasil Combined Graph saat pemuatan selesai di `/combined-graph` (lihat Tugas berikutnya).

- 2026-12-26: PR #490 — **Umumkan hasil Knowledge Graph saat pemuatan selesai di `/graph`** — region status `sr-only` `role="status"` `aria-live="polite"` (~564, satu baris di baris kontrol `<div className="flex flex-wrap items-center gap-4">` ~540) kini mengumumkan `{loading ? 'Refreshing the knowledge graph…' : concepts.length ? `${concepts.length} ${concepts.length === 1 ? 'concept' : 'concepts'} in the graph` : ''}` dengan hitungan `concepts.length` (tunggal/jamak) saat pemuatan selesai; tetap kosong saat belum ada konsep (cabang `loading` mengambil alih saat muat berjalan, sehingga data basi tidak diumumkan). `buildGraph`, tombol **Refresh** (`disabled`/`aria-busy`), pemilih learner, `loading`, `buildSeq`, `nodes`/`edges`, kartu statistik, panel detail, dan baris muat tidak berubah; tanpa state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan berkas: `role="status"` tetap 1; `aria-live` tetap 1; `Refreshing the knowledge graph…` tetap 1. Test baru `tests/graph-result-announcement.test.ts`; `tests/graph-refresh-status.test.ts` hanya menyesuaikan literal status menjadi ekspresi baru (elemen status diperiksa dengan whitespace diratakan karena ekspresi multi-baris; penjaga hitungan copy 1 dan penjaga lain tetap). Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge. Berikutnya: umumkan hasil Domains saat pemuatan selesai di `/domains` (lihat Tugas berikutnya).


- 2026-12-26: PR #489 — **Mengumumkan hasil Gap Analysis saat pemuatan selesai di `/gaps`** — region status `sr-only` `role="status"` `aria-live="polite"` kartu pemilih learner kini mengumumkan `{loading ? 'Refreshing gaps…' : gaps ? `${gaps.summary.total} ${gaps.summary.total === 1 ? 'gap' : 'gaps'} to review` : ''}` dengan hitungan `gaps.summary.total` (tunggal/jamak) saat pemuatan selesai; tetap kosong saat belum ada `gaps` (cabang `loading` mengambil alih saat muat berjalan); `fetchGapData`, tombol **Refresh** (`disabled`/`aria-busy`), pemilih learner, `loading`, `requestSeq`, `loadedFor`, seksi ringkasan gap, dan baris muat `Checking what needs attention…` tidak berubah; tanpa state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan berkas: `role="status"` tetap 3; `aria-live` tetap 2; `Refreshing gaps…` tetap 1. Test baru `tests/gaps-result-announcement.test.ts`; `tests/gaps-refresh-status.test.ts` hanya menyesuaikan literal status menjadi ekspresi baru (elemen status diperiksa dengan whitespace diratakan karena ekspresi multi-baris; penjaga hitungan copy 1 dan penjaga lain tetap). Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge. Berikutnya: umumkan hasil Knowledge Graph saat pemuatan selesai di `/graph` (lihat Tugas berikutnya).


- 2026-12-26: PR #488 — **Mengumumkan hasil progres saat pemuatan selesai di `/progress`** — region status `sr-only` `role="status"` `aria-live="polite"` kartu pemilih learner kini mengumumkan `{loading ? 'Refreshing your progress…' : data && !error ? ... : ''}` dengan hitungan `data.totalEvents` (tunggal/jamak) saat pemuatan selesai; tetap kosong saat belum ada `data` atau terjadi `error`; `getLearnerProgress`, tombol **Refresh**, pemilih learner, `busy`, `refreshKey`, seksi "This week"/"Streaks", dan baris muat `Loading your progress…` tidak berubah; tanpa state/handler/live region/fokus baru, migrasi, atau dependensi. Hitungan berkas: `role="status"` tetap 2; `aria-live` tetap 1; `Refreshing your progress…` tetap 1. Test baru `tests/progress-result-announcement.test.ts`; `tests/progress-refresh-status.test.ts` hanya menyesuaikan literal status menjadi ekspresi baru. Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge. Berikutnya: umumkan hasil Gap Analysis saat pemuatan selesai di `/gaps` (lihat Tugas berikutnya).

- 2026-12-26: PR #487 — **Umumkan hasil rekomendasi saat pemuatan selesai di `/recommendations`** — region status `sr-only` `role="status"` `aria-live="polite"` (~352) kartu pemilih learner `src/routes/recommendations.tsx` kini memakai ekspresi tiga cabang `{loading ? 'Refreshing your recommendations…' : zpd && !error ? `${zpd.recommendations.length} ${zpd.recommendations.length === 1 ? 'recommendation' : 'recommendations'} ready to learn` : ''}`, jadi setelah fase "Refreshing your recommendations…" pembaca layar mendengar berapa rekomendasi siap dipelajari (WCAG 4.1.3) — jumlah itu sebelumnya hanya terlihat di label tab `Recommendations ({zpd.recommendations.length})`. Penanda `!error` penting karena `zpd` tidak di-reset di jalur `catch` `computeZPD`, jadi tanpa itu region bisa mengumumkan hitungan basi saat kartu galat tampil. Tanpa state/handler/live region/pemindahan fokus baru; `computeZPD`, tombol **Refresh** (`disabled`/`aria-busy`), pemilih learner, `AnimatePresence`, tab, dan kartu tetap. Hitungan berkas sesudah: `role="status"` 2, `aria-live` 1. Test baru `tests/recommendations-result-announcement.test.ts` (penjaga statis); `tests/recommendations-refresh-status.test.ts` hanya menyesuaikan literal ekspresi lama → baru (elemen status diperiksa dengan whitespace diratakan karena ekspresi multi-baris; penjaga hitungan copy 1 dan penjaga lain tetap). Catatan lingkungan: gerbang utuh pertama terhenti di menit 10 karena timeout eksplisit background shell (SIGTERM saat smoke, bukan kode) — jalankan CI latar belakang TANPA timeout; run kedua gagal hanya di satu cek smoke `returning-learner dashboard has no page errors` (hydration mismatch `<details open>` di dashboard) — race klik summary sebelum hidrasi selesai karena sesi paralel menjalankan suite test Michi (load 7+ di 4 core), bukan kode (perubahan hanya di `/recommendations`); setelah beban reda, run ketiga utuh hijau. `npm run ci` utuh hijau sebelum merge (TMPDIR `$HOME/.cache/learngraph-ci-tmp-cfe24f-1226`, port 20301/20303). Berikutnya: umumkan hasil progres saat pemuatan selesai di `/progress` (lihat Tugas berikutnya).

- 2026-12-26: PR #486 — **`role="progressbar"` + nilai ARIA pada bar skor `/admin/psychometrics`** — track `w-48 h-2 bg-muted rounded-full mt-2` pada kartu "Scores: X / Y domains" kini memasang `role="progressbar"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={(psychometricData.scoreCount / psychometricData.totalDomains) * 100}`, `aria-label="Scores"`, dan `aria-valuetext={`${psychometricData.scoreCount} of ${psychometricData.totalDomains} domains`}`; div isi (kelas, gradien, `style`), teks "Scores:", dan logika tidak berubah; tidak ada state/handler/live region/pemindahan fokus baru. Hitungan berkas: `role="progressbar"` 1, `aria-valuenow` 1, `aria-valuetext` 1. Test baru `tests/admin-psychometrics-score-progressbar.test.ts`; 18 guard lama `admin/psychometrics` menyesuaikan hitungan file-wide `aria-label=` 3 → 4 dan `role=` 3 → 4 tanpa melonggarkan penjaga lain. **Perbaikan suite:** gerbang CI pertama sesi ini gagal di tahap tests karena PR #483/#484 ternyata ter-merge meninggalkan 21 penjaga usang — `/profile` `aria-label=` 7 → 11 dan `role=` 10 → 14, `/admin/states` `aria-label=` 4 → 5 dan `role=`/spec `roles` 20 → 21 (13+8 berkas test) — semuanya hanya angka hitungan ke nilai aktual kode, tanpa perubahan produk tambahan; suite 4052/4052 hijau setelahnya. Pelajaran: sebelum merge, pastikan `npm run ci` UTUH benar-benar dijalankan setelah perubahan terakhir (klaim "hijau" PR #483/#484 tidak sesuai kenyataan). Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge (TMPDIR `$HOME/.cache/learngraph-ci-tmp-cfe24f-1225`, port 20901/20903). Berikutnya: umumkan hasil rekomendasi saat pemuatan selesai `/recommendations` (lihat Tugas berikutnya).

- 2026-12-25: PR #485 — **`role="progressbar"` + nilai ARIA pada bar mastery panel Knowledge Graph** — track `bg-secondary rounded-full h-3 overflow-hidden` pada panel detail konsep terpilih kini memasang `role="progressbar"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={selectedConcept.mastery}`, `aria-label="Learner progress"`, dan `aria-valuetext={`${selectedConcept.mastery} out of 100`}`; `motion.div` isi, animasi, `className`, teks `{mastery}%`, dan logika tidak berubah; tidak ada state/handler/live region/pemindahan fokus baru. Hitungan berkas: `role="progressbar"` 1, `aria-valuenow` 1, `aria-valuetext` 1, `aria-label` 3 (dua label daftar + bar). Test baru `tests/graph-mastery-progressbar.test.ts`; `tests/graph-refresh-status.test.ts` menyesuaikan hitungan `aria-label` 2 → 3. Test yang sudah usang akibat progressbar sebelumnya turut disesuaikan: `tests/profile-batch-save-status.test.ts` (7 → 11) dan `tests/admin-states-icon-aria-hidden.test.ts` (aria-label 4 → 5, `role=` 20 → 21). Tidak ada cek smoke baru. `npm run ci` utuh hijau sebelum merge. Berikutnya: `role="progressbar"` pada bar skor `src/routes/admin/psychometrics.tsx` (lihat Tugas berikutnya).

- 2026-12-25: PR #484 — **`role="progressbar"` + nilai ARIA pada bar mastery `/admin/states`** — track `w-24 h-2 bg-muted rounded-full overflow-hidden` pada tabel knowledge states kini memasang `role="progressbar"`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={state.mastery}`, `aria-label="Mastery"`, dan `aria-valuetext={`${state.mastery} out of 100`}`; div isi (`className`, `style={{ width: ... }}`), teks `{state.mastery}%`, dan logika tabel tidak berubah; tidak ada state/handler/live region/pemindahan fokus baru. Hitungan berkas: `role="progressbar"` 1, `aria-valuenow` 1, `aria-valuetext` 1. Test baru `tests/admin-states-mastery-progressbar.test.ts` (penjaga statis: track memuat `role="progressbar"` + `aria-valuenow` + `aria-label`, div isi tetap tanpa role, hitungan `role="progressbar"` 1, serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi); `tests/admin-states-button-focus.test.ts` dan `tests/knowledge-state-save-status.test.ts` tidak mengunci bar sehingga tidak diubah. Tidak ada cek smoke baru (smoke tidak membuka `/admin/states`); penjaga baris smoke 2758 tetap. `npm run ci` utuh hijau sebelum merge. Berikutnya: `aria-invalid` pada input **Key name** panel **Connect an AI assistant** (lihat Tugas berikutnya).

- 2026-12-25: PR #483 — **`role="progressbar"` + nilai ARIA pada empat bar progres visual `/profile`** — empat track bar progres di `src/routes/profile.tsx` (asesmen aktif ~1097, ringkasan topik batch ~1292, batch ~1434, skor read-only ~1918) kini memasang `role="progressbar"` + `aria-valuemin={0}` + `aria-valuemax={100}` + `aria-valuenow` (persentase yang sama dengan lebarnya) + `aria-label` deskriptif ("Assessment progress", "Topics completed", "Batch progress", "Domain score") + `aria-valuetext` manusiawi. `motion.div` isi, animasi, `className`, teks di sekitar, dan logika tidak berubah; slider mode sunting (~1900) dan teks skor tetap. Hitungan berkas: `role="progressbar"` 4, `aria-valuenow` 4, `aria-valuetext` 4. Test baru `tests/profile-progressbar-semantics.test.ts`; `tests/profile-slider-focus.test.ts` menyesuaikan hitungan `aria-label` 7 → 11 dan literal bar read-only (kelas tetap sama). `npm run ci` utuh hijau sebelum merge. Berikutnya: `role="progressbar"` pada bar mastery `src/routes/admin/states.tsx` (lihat Tugas berikutnya).

- 2026-12-25: PR (edu-psychology svg) — **`role="img"` + `aria-label` pada tiga svg grafik `/edu-psychology`** — tag `<svg>` diagram ZPD (~28), kurva forgetting (~136), dan contoh graf konsep (~816) di `src/routes/edu-psychology.tsx` kini memuat `role="img"` dan `aria-label` deskriptif mengikuti pola `gaps.tsx`, tanpa mengubah `viewBox`, `className`, `defs`, marker, atau isi grafik; tidak ada `aria-hidden`/state/handler baru. Hitungan berkas: `<svg` 3 dengan `role="img"` 3 dan `aria-label=` 3. Test baru `tests/edu-psychology-chart-svg-accessible.test.ts` (penjaga statis, termasuk tag pembuka persis); `tests/edu-psychology-a11y.test.ts`, `tests/edu-psychology-icon-aria-hidden.test.ts`, `tests/edu-psychology-button-focus.test.ts`, dan `tests/edu-psychology-gaps-link-focus.test.ts` hanya menyesuaikan penjaga `role=`/`aria-label=` 0 → 3 tanpa melonggarkan penjaga lain. `npm run ci` utuh hijau sebelum merge. Berikutnya: `role="progressbar"` pada empat bar progres visual `/profile` (lihat Tugas berikutnya).

- 2026-12-25: PR (ethereal-shadow) — **`aria-hidden="true"` pada `<svg>` dekoratif `EtherealShadow`** — `src/components/ui/ethereal-shadow.tsx` kini memasang `aria-hidden="true"` tepat sesudah `style={{ position: 'absolute' }}` pada satu-satunya `<svg>` filter backdrop, tanpa mengubah `style`, `id` filter, `defs`, animasi, `children`, atau perilaku komponen; tidak ada `role`/`tabIndex`/state/handler baru. Test baru `tests/ethereal-shadow-svg-aria-hidden.test.ts` (penjaga statis). `npm run ci` utuh hijau sebelum merge. Berikutnya: `role="img"` + `aria-label` pada tiga svg grafik `src/routes/edu-psychology.tsx`.

- 2026-12-24: PR #478 — **Audit `aria-hidden` pada ikon dekoratif di
  `src/components/`** — penjaga statis baru
  `tests/component-decorative-icon-aria-hidden.test.ts` mengunci inventaris 18
  berkas / 71 ikon lucide (semuanya sudah `aria-hidden="true"`), tanpa perubahan
  kode produk. Sekalian memperbaiki lint: menghapus `const count` tak terpakai
  pada `tests/route-decorative-icon-aria-hidden.test.ts`. `npm run ci` utuh hijau
  sebelum merge. Berikutnya: `aria-hidden` pada `<svg>` dekoratif
  `EtherealShadow`.


- 2026-12-24: PR #477 — **Audit `aria-hidden` pada ikon dekoratif di `src/routes/`**
  (poles aksesibilitas terlihat pelajar; tanpa migrasi skema/dependensi/server
  function/RPC/state/handler baru). Skrip pencari ikon lucide tanpa `aria-hidden`
  pada level tag menemukan satu kandidat — `BarChart3` di
  `src/routes/progress.tsx` (~135) — tetapi ikon itu sudah berada di dalam
  `<div aria-hidden="true">`, sehingga tidak perlu menambah atribut. Seluruh 354
  ikon lucide lain di `src/routes/` (25 berkas) sudah membawa
  `aria-hidden="true"` pada tag-nya. Penjaga baru
  `tests/route-decorative-icon-aria-hidden.test.ts` mengunci inventaris itu:
  tepat satu ikon tanpa `aria-hidden` tag-level (BarChart3 di progress.tsx,
  tetap di dalam kontainer aria-hidden), hitungan per berkas (progress 8 tag / 7
  aria-hidden; 24 berkas lain semuanya hidden), serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi. Tidak ada cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-23: PR #476 — **Audit `aria-label` pada tombol ikon-only yang
  tersisa di `src/routes/`** (poles aksesibilitas terlihat pelajar, lanjutan
  audit komponen PR #475 dan per-halaman `admin/concepts`/`learners`/
  `prerequisites`/`states`, tugas dari `automation/state.md`; tanpa migrasi
  skema/dependensi/server function/RPC/state/handler baru). Audit 2026-12-23
  (skrip pencari `<button>`/`<motion.button>` tanpa teks terlihat dan tanpa
  `aria-label`/`aria-labelledby` pada `src/routes/**/*.tsx` di luar kontrak
  Michi) menemukan tujuh berkas dengan tombol ikon-only — `admin/content`,
  `admin/psychometrics`, `admin/questions`, serta `admin/concepts`,
  `admin/learners`, `admin/prerequisites`, `admin/states` yang sudah terkunci
  per-halaman — dan seluruhnya sudah membawa `aria-label`/`aria-labelledby`
  (di antaranya **Edit**/`Delete` per baris `admin/content`
  (`aria-label={`Edit ${c.title}`}`/`{`Delete ${c.title}`}`), **Dismiss error/
  success message** `admin/psychometrics`, serta **Remove option**/**Edit
  question**/**Delete question** `admin/questions`), sehingga tidak ada
  perubahan perilaku/kode produk. Penjaga statis baru
  `tests/route-icon-button-aria-label.test.ts` mengunci inventaris ketiga
  berkas yang belum terkunci beserta labelnya, hitungan `aria-label=` per
  berkas (`content` 3, `psychometrics` 3, `questions` 6), dan tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi. Tidak ada cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-23: PR #475 — **Audit `aria-label` pada tombol ikon-only di
  `src/components/`** — audit 2026-12-23 (setelah PR #474): seluruh
  `<button>` di `src/components/**/*.tsx` (di luar kontrak Michi) yang hanya
  berisi ikon dekoratif tanpa teks terlihat sudah membawa `aria-label`/
  `aria-labelledby` (tombol **Close details** `GraphDetailPanel.tsx`,
  **Open menu**/**Close menu** `Sidebar.tsx`, **Refresh study plan**
  `StudyToday.tsx`, serta kedua state `ThemeToggle`). Tidak ada tombol
  ikon-only tanpa nama yang ditemukan, jadi tidak ada perubahan perilaku/kode
  produk; penjaga statis baru
  `tests/component-icon-button-aria-label.test.ts` mengunci inventaris (keempat
  berkas + labelnya), hitungan `aria-label=` per berkas
  (`GraphDetailPanel` 1, `Sidebar` 5, `StudyToday` 10, `ThemeToggle` 2), dan
  tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi. Tidak ada cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-23: PR #474 — **`aria-label` pada tombol placeholder pre-mount
  `ThemeToggle`** — `src/components/ui/theme-toggle.tsx` (dipakai di seluruh
  aplikasi) kini memasang `aria-label="Toggle theme"` tepat sesudah
  `type="button"` dan sebelum `className={cn(...)}` pada tombol placeholder
  sebelum mount, sehingga pembaca layar tidak mendengar tombol tanpa nama
  (WCAG 4.1.2); ikon `Sun` tetap `aria-hidden="true"`, mount guard, kelas,
  handler, dan tombol nyata tidak berubah. Hitungan berkas sesudah:
  `aria-label="Toggle theme"` 2. Test `tests/theme-toggle-button.test.ts`
  menyesuaikan hitungan 1 → 2 dan penjaga placeholder (type lalu aria-label);
  penjaga lain tetap. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge.


- 2026-12-23: PR #473 — **`aria-invalid` pada tombol "Download workspace
  (JSON)"** — `src/components/DownloadWorkspace.tsx` (dipakai di Admin →
  Learners) kini memasang `aria-invalid={error ? true : undefined}` sebagai
  atribut tepat sesudah `aria-describedby={error ? 'download-workspace-error' :
  undefined}` (PR #412), sehingga pembaca layar yang kembali ke tombol
  setelah unduhan gagal mendengar penanda bahwa tombol sedang galat (WCAG
  3.3.1). Paragraf galat `role="alert"` + `id="download-workspace-error"`,
  status `sr-only`, tombol, handler `download`, `aria-busy`, `disabled`,
  `data-testid`, dan `className` tidak berubah; tidak ada
  `aria-errormessage`, live region, state, handler, atau pemindahan fokus
  baru; kontrak Michi tetap. Hitungan per berkas: `aria-invalid=` 1,
  `aria-errormessage` 0. Test baru
  `tests/download-workspace-input-invalid.test.ts` (penjaga statis);
  `tests/workspace-download-error-description.test.ts` menyesuaikan penjaga
  "no invalid state is introduced" menjadi mengunci satu baris `aria-invalid`
  serta penjaga `undefined` agar memeriksa ekspresi `aria-describedby` saja.
  Tidak ada cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.


- 2026-12-23: PR #471 — **`aria-invalid` pada `<fieldset>` panel
  **FocusEditor**** — fieldset subjek `src/components/FocusEditor.tsx`
  (dipakai kartu **My learning** `LearningOverview.tsx` dan kartu **Today**
  `StudyToday.tsx`) kini memasang `aria-invalid={error ? true : undefined}`
  sebagai atribut tepat sesudah `aria-describedby` kondisionalnya (PR #402),
  jadi penanda galat hanya aktif saat pesan galat tampil (WCAG 3.3.1). Tanpa
  `aria-errormessage`/live region/state/handler/pemindahan fokus baru;
  paragraf galat `role="alert"` + id, petunjuk, legend `sr-only`, tombol
  **Save subjects**, `SubjectChoices`, dan handler `submit` tetap. Hitungan
  per berkas: `aria-invalid=` 1, `aria-errormessage` 0. Test baru
  `tests/focus-editor-input-invalid.test.ts`; penyesuaian penjaga hanya di
  `tests/focus-editor-error-description.test.ts` (penjaga "no invalid state
  is introduced" menjadi mengunci satu baris `aria-invalid`, dan penjaga
  `undefined` kini memeriksa ekspresi `aria-describedby` saja). Tanpa cek
  smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.
- 2026-12-22: PR #470 — **`aria-invalid` pada form kuis `ConceptQuiz`** —
  form jawaban `src/components/ConceptQuiz.tsx` (dipakai `/learn/$conceptId`)
  kini memasang `aria-invalid={error ? true : undefined}` sebagai atribut
  tepat sesudah `aria-describedby` kondisionalnya, jadi penanda galat hanya
  aktif saat pesan galat tampil (WCAG 3.3.1). Tanpa
  `aria-errormessage`/live region/state/handler/pemindahan fokus baru;
  paragraf galat `role="alert"` + id, petunjuk, judul `<h4>`,
  fieldset/legend/opsi, tombol, dan handler tidak berubah. Hitungan per
  berkas: `aria-invalid=` 1, `aria-errormessage` 0. Test baru
  `tests/concept-quiz-input-invalid.test.ts`; penyesuaian penjaga hanya di
  `tests/concept-quiz-error-description.test.ts`,
  `tests/concept-quiz-hint-description.test.ts`, dan
  `tests/concept-quiz-pending-status.test.ts` (literal tag form +
  penjaga `aria-invalid`). Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-22: PR #468 — **`aria-invalid` pada input Anthropic API key
  panel "Draft questions with Claude"** — input **Anthropic API key**
  `src/components/AiQuestionDrafts.tsx` kini memasang
  `aria-invalid={error ? true : undefined}` tepat sesudah `aria-describedby`
  kondisionalnya (WCAG 3.3.1). Tanpa `aria-errormessage`/live region/state/
  handler/pemindahan fokus baru; paragraf galat `role="alert"` + id, hint
  `id="ai-drafts-key-hint"`, label `htmlFor`, `type`, `autoComplete`,
  `value`/`onChange`, `placeholder`, kelas, tombol **Draft 4 questions**
  `disabled`/`aria-busy`, tombol per-draf, wadah draf `aria-live="polite"`,
  kedua status `role="status"`, select **Kind**, dan section
  `aria-label` tetap. Hitungan per berkas: `aria-invalid=` 1,
  `aria-errormessage` 0. Test baru
  `tests/ai-question-drafts-input-invalid.test.ts` (penjaga statis);
  `tests/ai-question-drafts-error-description.test.ts` dan
  `tests/ai-question-drafts-key-hint-description.test.ts` hanya menyesuaikan
  penjaga "no aria-invalid" dan `undefined`. Tanpa cek smoke baru; penjaga
  baris smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.


- 2026-12-22: PR #466 — **`aria-invalid` pada kedua input panel "Ask an AI
  tutor"** — `src/components/TutorContext.tsx` (dipakai `/learn/$conceptId`)
  kini memasang `aria-invalid={error ? true : undefined}` (input **Your
  question**) dan `aria-invalid={chatError ? true : undefined}` (input
  **Anthropic API key**) sebagai baris tepat sesudah `aria-describedby`
  kondisionalnya (PR #379/#385), jadi penanda galat hanya aktif saat pesan
  galat tampil (WCAG 3.3.1). Tanpa `aria-errormessage`/live region/state/
  handler/pemindahan fokus baru; paragraf galat `role="alert"` +
  `id="tutor-prepare-error"`/`id="tutor-chat-error"`, hint `id={ids.hint}` dan
  `id="tutor-api-key-hint"`, label `htmlFor`, `type`, `autoComplete`,
  `placeholder`, `maxLength`, kelas, `value`/`onChange`, kedua tombol
  `disabled`/`aria-busy`, status `sr-only`, dan kontrak Michi tetap. Hitungan
  per berkas: `aria-invalid=` 2, `aria-errormessage` 0. Test baru
  `tests/tutor-context-input-invalid.test.ts` (penjaga statis); penyesuaian
  penjaga di `tests/tutor-context-error-description.test.ts`,
  `tests/tutor-context-key-hint-description.test.ts`, dan
  `tests/tutor-context-hint-description.test.ts` (penjaga "no aria-invalid"
  menjadi mengunci baris `aria-invalid` baru; penjaga `undefined` kini
  memeriksa ekspresi `aria-describedby` saja) tanpa melonggarkan penjaga
  lain. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.


- 2026-12-22: PR #464 — **`aria-invalid` pada input Key name panel "Connect
  an AI assistant"** — `src/components/ApiAccess.tsx` (dipakai `/profile`)
  kini memasang `aria-invalid={error ? true : undefined}` sebagai baris tepat
  sesudah `aria-describedby` kondisionalnya (PR #386/#406), jadi penanda galat
  hanya aktif saat pesan galat tampil (WCAG 3.3.1). Tanpa
  `aria-errormessage`/live region/state/handler/pemindahan fokus baru;
  paragraf galat `role="alert"` + `id="api-access-error"`, hint
  `id="api-access-hint"`, `value`/`maxLength`/`onChange`/`placeholder`/kelas
  input, label `htmlFor={ids.name}`, tombol **Create a read-only key**
  `disabled`/`aria-busy`, status `sr-only`, tautan **How your data is
  handled**, blok secret, daftar kunci, dan kontrak Michi tetap. Hitungan
  berkas: `aria-invalid=` 1, `aria-errormessage` 0. Test baru
  `tests/api-access-input-invalid.test.ts`; `tests/api-access-key-name-description.test.ts`
  menyesuaikan penjaga "no invalid state" → satu baris `aria-invalid`, dan
  `tests/api-access-error-description.test.ts` menyesuaikan penjaga
  `undefined` ke ekspresi `aria-describedby`; `tests/api-access-create-status.test.ts`
  dan `tests/api-access-button-focus.test.ts` tidak diubah. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-22: PR #462 — **`aria-invalid` pada kedua input form konfirmasi
  panel "Your account"** — input **Your password**
  (`id={ids.password}`, `ref={passwordRef}`) dan **Type DELETE to confirm**
  (`id={ids.confirm}`) di `src/components/DeleteAccount.tsx` (dipakai
  `/profile`) kini memasang `aria-invalid={error ? true : undefined}` sebagai
  baris tepat sesudah `aria-describedby` kondisionalnya (PR #394/#395), jadi
  penanda galat hanya aktif saat pesan galat tampil (WCAG 3.3.1). Tanpa
  `aria-errormessage`/live region/state/handler/pemindahan fokus baru;
  paragraf galat `role="alert"` + id, label, tombol, busy wiring, hint,
  `aria-labelledby`, dan kontrak Michi tetap. Hitungan berkas: `aria-invalid=` 2,
  `aria-errormessage` 0. Test baru `tests/delete-account-input-invalid.test.ts`;
  `tests/delete-account-error-description.test.ts` dan
  `tests/delete-account-hint-description.test.ts` hanya menyesuaikan literal
  tag input + penjaga hitungan. Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-19: PR #461 — **`aria-invalid` pada keenam input form tiga
  halaman auth** — input **Name** (`id="name"`), **Email**
  (`id="email"`), dan **Password** (`id="password"`) di
  `src/routes/sign-in.tsx`, **Email** (`id="reset-email"`) di
  `src/routes/forgot-password.tsx`, serta **New password**
  (`id="new-password"`) dan **New password again**
  (`id="confirm-password"`) di `src/routes/reset-password.tsx` kini
  memasang `aria-invalid={error ? true : undefined}` sebagai baris tepat
  sesudah `aria-describedby` kondisionalnya (PR #345), jadi penanda galat
  hanya aktif saat pesan galat tampil dan pembaca layar yang kembali ke
  field mendengar status fieldnya (WCAG 3.3.1) — bukan hanya pesannya.
  Tanpa `aria-errormessage`/live region/state/handler/pemindahan fokus
  baru; paragraf galat `role="alert"` + id, label `htmlFor`, `type`,
  `autoComplete`, kelas, tombol submit `disabled`/`aria-busy`, status
  `sr-only`, dan copy tetap. Hitungan per berkas: `aria-invalid=` 3/1/2,
  `aria-errormessage` 0. Test baru
  `tests/auth-input-invalid.test.ts` (penjaga statis);
  `tests/auth-form-error-association.test.ts` hanya mengganti penjaga
  "adds no aria-invalid" menjadi hitungan baru per berkas (penjaga
  no-`aria-errormessage` dan asosiasi lama tetap), dan
  `tests/forgot-password-help-description.test.ts` (terlewat dari spek)
  menyesuaikan dua penjaganya: penjaga "hint selalu diumumkan" kini
  memeriksa ekspresi `aria-describedby` saja (bukan seluruh tag, karena
  `aria-invalid` memuat `undefined`) dan penjaga "no aria-invalid"
  menjadi mengunci baris `aria-invalid` tepat satu. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-19: PR #460 — **Menilai jawaban panel "Ask an AI tutor"
  memindahkan fokus keyboard ke ucapan terima kasih** —
  `src/components/TutorContext.tsx` kini mendeklarasikan `ratedRef =
  useRef<HTMLParagraphElement>(null)` tepat sesudah `textRef`,
  menjadwalkan `requestAnimationFrame(() => ratedRef.current?.focus());` di
  `rate` tepat sesudah `setRated(...)` ditutup dan sebelum `} catch (err)`,
  serta merender paragraf status penilaian sebagai `<p ref={ratedRef}
  role="status" tabIndex={-1} className="text-xs text-emerald-700
  dark:text-emerald-400 focus:outline-none">` — jadi saat grup tombol
  penilaian (**Answer {i + 1}**/**About the same**) diganti paragraf ucapan
  terima kasih, fokus pindah ke paragraf itu (WCAG 2.4.3), bukan jatuh ke
  `<body>`; jalur galat `catch` (`setChatError`) tidak memindahkan fokus.
  Handler, template pesan `setRated`, kedua tombol penilaian,
  `ask`/`prepare`/`copy`, dan struktur panel tidak berubah; tanpa migrasi
  skema/dependensi/server function/RPC/state baru. Test baru
  `tests/tutor-context-rate-focus.test.ts` (penjaga statis); penyesuaian
  penjaga hanya di `tests/tutor-context-button-focus.test.ts` (penjaga
  `tabIndex` dipersempit dari seluruh berkas ke kelima tombol — kini tepat
  satu `tabIndex={-1}` di berkas, milik paragraf status — tanpa
  melonggarkan penjaga lain); `tests/tutor-context-ask-status.test.ts` dan
  `tests/tutor-context-prepare-status.test.ts` tidak mengunci bagian yang
  berubah sehingga tidak diubah. `npm run ci` utuh hijau sebelum merge.

- 2026-12-19: PR #459 — **Menyimpan form pertanyaan `/admin/questions`
  mengembalikan fokus keyboard ke tombol pemicunya** — blok sukses `submit`
  `src/routes/admin/questions.tsx` kini menambahkan tepat satu baris
  `requestAnimationFrame(() => formTriggerRef.current?.focus());` sesudah
  `setNotice(draft.id ? 'Question updated.' : 'Question added.');
  setDraft(null);` dan sebelum `await load();`, sehingga tombol **Add
  question** toolbar atau pensil **Edit** per baris yang membuka form kembali
  menerima fokus setelah form ditutup (WCAG 2.4.3). Jalur galat tidak
  memindahkan fokus; `setSaving(false)` tetap di `finally`; cabang draf AI
  (`reviewQuestionDraft` decision `'edited'`) tetap; tanpa migrasi
  skema/dependensi/server function/RPC baru. Test baru
  `tests/admin-questions-save-focus.test.ts`; penyesuaian penjaga hanya di
  `tests/admin-questions-form-close-focus.test.ts` (jalur sukses kini tepat
  satu pemindahan fokus ke `formTriggerRef`; hitungan `requestAnimationFrame`
  2 → 3, `formTriggerRef` 3 → 4; penjaga concept select dan `remove` tetap
  melarang); `tests/question-save-status.test.ts`,
  `tests/question-delete-status.test.ts`, dan
  `tests/admin-questions-button-focus.test.ts` tidak mengunci baris baru
  sehingga tidak diubah. `npm run ci` utuh hijau sebelum merge.

- 2026-12-19: PR #458 — **Menyimpan form lesson content `/admin/content`
  mengembalikan fokus keyboard ke tombol pemicunya** — blok sukses `submit`
  `src/routes/admin/content.tsx` kini menambahkan tepat satu baris
  `requestAnimationFrame(() => formTriggerRef.current?.focus());` sesudah
  `setNotice(draft.id ? 'Item updated.' : 'Item added.'); setDraft(null);`
  dan sebelum `await load();`, sehingga tombol **Add item** toolbar atau
  pensil **Edit** per baris yang membuka form kembali menerima fokus setelah
  form ditutup (WCAG 2.4.3). Jalur galat tidak memindahkan fokus;
  `setSaving(false)` tetap di `finally`; tanpa migrasi
  skema/dependensi/server function/RPC baru. Test baru
  `tests/admin-content-save-focus.test.ts`; penyesuaian penjaga hanya di
  `tests/admin-content-form-close-focus.test.ts` (jalur sukses kini tepat
  satu pemindahan fokus ke `formTriggerRef`; hitungan `requestAnimationFrame`
  2 → 3, `formTriggerRef` 3 → 4, `formTriggerRef.current?.focus()` 1 → 2;
  penjaga concept select dan `remove` tetap melarang);
  `tests/content-save-status.test.ts`, `tests/content-delete-status.test.ts`,
  `tests/admin-content-button-focus.test.ts`,
  `tests/admin-db-error-icon-aria-hidden.test.ts`,
  `tests/content-intro-description.test.ts`, dan
  `tests/remaining-link-focus.test.ts` tidak mengunci baris baru sehingga
  tidak diubah. `npm run ci` utuh hijau sebelum merge.

- 2026-12-19: PR #457 — **Menyimpan form prerequisite `/admin/prerequisites`
  mengembalikan fokus keyboard ke tombol pemicunya** — blok sukses
  `handleSubmit` `src/routes/admin/prerequisites.tsx` kini menambahkan tepat
  satu baris `requestAnimationFrame(() => formTriggerRef.current?.focus());`
  sesudah `setShowForm(false); setFormData({ from: '', to: '', strength:
  'required', reason: '' });` dan sebelum `} catch`, sehingga tombol **Add
  Prerequisite** header/empty state yang membuka form kembali menerima fokus
  setelah form ditutup (WCAG 2.4.3). Jalur galat tidak memindahkan fokus;
  `setSaving(false)` tetap di `finally`; tanpa migrasi
  skema/dependensi/server function/RPC baru. Test baru
  `tests/admin-prerequisite-save-focus.test.ts`; penyesuaian penjaga hanya di
  `tests/admin-form-close-heading-focus.test.ts` (anchor sukses kini per
  halaman `saveFocusAfter`; penjaga `states` tetap seperti PR #456),
  `tests/admin-form-new-heading-focus.test.ts`, dan
  `tests/admin-error-banner-dismiss-focus.test.ts`;
  `tests/prerequisite-save-status.test.ts`,
  `tests/prerequisite-delete-status.test.ts`, dan
  `tests/admin-prerequisites-button-focus.test.ts` tidak mengunci baris baru
  sehingga tidak diubah. `npm run ci` utuh hijau sebelum merge.

- 2026-12-18: PR #456 — **Menyimpan form knowledge state `/admin/states`
  mengembalikan fokus keyboard ke tombol pemicunya** — blok sukses
  `handleSubmit` `src/routes/admin/states.tsx` kini menambahkan tepat satu
  baris `requestAnimationFrame(() => formTriggerRef.current?.focus());`
  sesudah `setShowForm(false); setFormData({ userId: '', conceptId: '',
  mastery: 50, bloomLevel: 'understand' }); fetchStates();` dan sebelum
  `} catch`, sehingga tombol **Add Knowledge State** header/empty state yang
  membuka form kembali menerima fokus setelah form ditutup (WCAG 2.4.3). Jalur
  galat tidak memindahkan fokus; `setSaving(false)` tetap di `finally`; tanpa
  migrasi skema/dependensi/server function/RPC baru. Test baru
  `tests/admin-state-save-focus.test.ts`; penyesuaian penjaga hanya di
  `tests/admin-form-close-heading-focus.test.ts`,
  `tests/admin-form-new-heading-focus.test.ts`, dan
  `tests/admin-error-banner-dismiss-focus.test.ts` (ketiganya kini
  parametrik per halaman; penjaga `prerequisites` tetap melarang);
  `tests/knowledge-state-save-status.test.ts` dan
  `tests/admin-states-button-focus.test.ts` tidak mengunci baris baru
  sehingga tidak diubah. `npm run ci` utuh hijau sebelum merge.

- 2026-12-16: PR #455 — **Menyimpan form concept `/admin/concepts`
  mengembalikan fokus keyboard ke tombol pemicunya** — `handleSubmit` kini
  menjadwalkan `requestAnimationFrame(() => formTriggerRef.current?.focus())`
  tepat sesudah `resetForm();` di blok sukses dan sebelum `catch`, sehingga
  tombol **Add Concept** header/empty state atau **Edit** baris yang membuka
  form kembali menerima fokus setelah form ditutup (WCAG 2.4.3). Jalur galat
  tidak memindahkan fokus; `setSaving(false)` tetap di `finally`; tanpa
  migrasi skema/dependensi/server function/RPC baru. Test baru
  `tests/admin-concept-save-focus.test.ts`; penyesuaian penjaga hanya di
  `tests/admin-form-close-focus.test.ts`, `tests/admin-form-heading-focus.test.ts`,
  dan `tests/admin-error-banner-dismiss-focus.test.ts`; `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-16: PR #453 — **Fokus keyboard setelah menyimpan form learner
  `/admin/learners`** — blok sukses `handleSubmit`
  `src/routes/admin/learners.tsx` kini menambahkan tepat satu baris
  `requestAnimationFrame(() => formTriggerRef.current?.focus());` sesudah
  `setShowForm(false); setEditingLearner(null); setFormData({ userId: '',
  name: '', email: '' });` dan sebelum `} catch`, sehingga fokus kembali ke
  tombol **Add Learner**/**Edit** pemicu alih-alih jatuh ke `<body>` (WCAG
  2.4.3). Jalur `catch` tidak memindahkan fokus; `closeForm()`, kedua opener,
  `formHeadingRef`, tombol, field, label, kelas, copy, dan ARIA tetap.
  Hitungan berkas: `requestAnimationFrame` 5, `formTriggerRef` 5,
  `formTriggerRef.current?.focus()` 2, `formHeadingRef` 4, `tabIndex={-1}` 2,
  `focus:outline-none` 1, `focus-visible` 16, `<button` 8, `type="button"` 7,
  `type="submit"` 1, `aria-busy` 2, `role=` 19, `aria-live` 3, `useRef` 4.
  Test baru `tests/admin-learner-save-focus.test.ts`;
  `tests/admin-form-close-focus.test.ts`,
  `tests/admin-form-heading-focus.test.ts`, dan
  `tests/admin-error-banner-dismiss-focus.test.ts` hanya menyesuaikan
  penjaga/hitungan khusus learners (percobaan CI pertama gagal hanya di
  hitungan `requestAnimationFrame` `focusFrames` learners 4 → 5 pada berkas
  terakhir; diperbaiki lalu gerbang diulang). Tanpa cek smoke baru; penjaga
  baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge.

- 2026-12-16: PR #452 — **Tombol Try again kartu "My learning" memindahkan
  fokus keyboard setelah memuat ulang** — `src/components/LearningOverview.tsx`
  kini mendeklarasikan `headingRef` dan `errorRef` tepat sesudah
  `changeRef`; `load()` mengembalikan `true` hanya setelah `setData(...)`
  di blok sukses dan `false` pada guard `!db || !isReady`, kedua guard
  `seq !== requestSeq.current` dan `catch`; `retry()` menyimpan hasil
  `await load()` (`let ok = false; ... ok = await load();`),
  mempertahankan `setRetrying(false)` di `finally`, lalu setelah blok
  `try`/`finally` menjadwalkan `requestAnimationFrame` fokus
  `headingRef` bila sukses atau `errorRef` bila gagal; `useEffect` memanggil
  `void load();`; judul menjadi `<h2 id="my-learning-heading" ref={headingRef}
  tabIndex={-1} className="text-lg font-semibold text-foreground
  focus:outline-none">` dan paragraf galat menjadi `<p ref={errorRef}
  role="alert" tabIndex={-1} className="mt-4 text-sm text-red-600
  dark:text-red-400 focus:outline-none">`. Tombol **Try again** (`type="button"`,
  handler, `disabled={retrying}`, `aria-busy={retrying}`, kelas, label),
  notice, baris loading, progress bar, `dl`/daftar mastery, tautan langkah
  berikutnya, `FocusEditor`, `DownloadMyData`, `closeEditor`, `saved`, dan
  `onSubjectsSaved` tidak berubah; UI bahasa Inggris (D2). Hitungan berkas
  sesudah: `useRef` 6, `headingRef` 3, `errorRef` 3,
  `requestAnimationFrame` 3, `.focus(` 3, `tabIndex={-1}` 2,
  `focus:outline-none` 4, `focus-visible` 7, `role="alert"` 1, `<h2` 1,
  `aria-live` 2, `<button` 2, `type="button"` 2. Test baru
  `tests/learning-overview-retry-success-focus.test.ts` (penjaga statis
  kedua ref, boolean `load`, fokus judul/galat, markup persis, tombol
  **Try again** utuh, hitungan, tanpa jalur data baru; nama berkas memakai
  akhiran `-success-focus` karena `tests/learning-overview-retry-focus.test.ts`
  sudah ada untuk fokus tombol **Try again**); `tests/learning-overview-retry-status.test.ts`
  hanya menyesuaikan literal guard `return false` dan paragraf error
  ber-`ref={errorRef}`; `tests/learning-overview-retry-focus.test.ts` hanya
  menyesuaikan literal paragraf error ber-`ref={errorRef}`. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (percobaan pertama
  gagal hanya di satu cek smoke race `recommendations: each recommendation card
  opens its lesson`; percobaan kedua utuh hijau).
- 2026-12-16: PR #451 — **Mencabut API key di panel "Connect an AI
  assistant" memindahkan fokus keyboard** — `src/components/ApiAccess.tsx`
  kini mengimpor `useRef`, mendeklarasikan `keysListRef` dan
  `createButtonRef` tepat sesudah `ids`, menyimpan `index` baris yang dicabut
  sesudah konfirmasi dan sebelum `setError(null)` di `revoke()`, dan setelah
  `await load()` sukses menjadwalkan `requestAnimationFrame` yang memilih
  tombol `button:not([disabled])` dalam daftar lewat
  `keysListRef.current?.querySelectorAll(...)` untuk memfokuskan tombol
  **Revoke** terdekat (`min(max(index, 0), buttons.length - 1)`), atau
  `createButtonRef.current` (**Create a read-only key**) bila daftar kosong.
  `<ul>` kunci memakai `ref={keysListRef}` sebagai atribut pertama dan tombol
  submit memakai `ref={createButtonRef}` sebelum `type="submit"`. Jalur
  `create`/`copy`/`catch`/`finally` tanpa fokus baru, label/copy Inggris, ikon,
  handler, `disabled`/`aria-busy`, kedua status `sr-only`, banner galat
  `role="alert"`, blok `secret`, tautan privasi, dan `data-testid` tetap.
  Hitungan berkas: `useRef` 3, `keysListRef` 3 (deklarasi + query + `ref`),
  `createButtonRef` 3, `requestAnimationFrame` 1, `.focus(` 2 (dua cabang),
  `querySelectorAll` 1, `tabIndex` 0, `aria-pressed` 0, `aria-busy` 2,
  `aria-live` 2, `role="status"` 2, `role="alert"` 1, `<button` 3,
  `type="button"` 2, `type="submit"` 1, `focus-visible` 10. Test baru
  `tests/api-access-revoke-focus.test.ts` (penjaga statis); 
  `tests/api-access-button-focus.test.ts` dan
  `tests/privacy-explainer-link-focus.test.ts` hanya menyesuaikan atribut
  pertama tombol Create (kini `ref` lalu `type`) dan hitungan `.focus(` 0 → 2
  tanpa melonggarkan penjaga `tabIndex`/`aria-pressed`/lainnya. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-16: PR #449 — **Fokus keyboard saat draf "Draft questions with Claude"
  muncul dan diputuskan** — `src/components/AiQuestionDrafts.tsx` kini
  mengimpor `useRef`, mendeklarasikan `draftsRegionRef` tepat sesudah `ids`,
  meminta fokus ke wadah draf lewat `requestAnimationFrame` sesudah
  `setRejected(result.rejected);` di blok sukses `draft()` dan sesudah
  `if (decision === 'approved') onSaved();` di blok sukses `decide()`, serta
  menjadikan wadah draf `<div ref={draftsRegionRef} tabIndex={-1}
  className="mt-3 space-y-2 focus:outline-none" aria-live="polite">`. Jalur
  **Edit first** (`edit` → `onEdit` → `openForm`), handler, label/copy Inggris,
  ikon, `disabled`/`aria-busy`, dua status `sr-only`, banner galat
  `role="alert"` (`ai-drafts-error`), hint/key input/select Kind, dan
  `data-testid="ai-question-drafts"` tidak berubah; kontrak Michi tidak
  disentuh. Hitungan berkas sesudah: `useRef` 2, `draftsRegionRef` 4,
  `requestAnimationFrame` 2, `tabIndex={-1}` 1, `focus:outline-none` 2,
  `aria-live` 3, `role="status"` 2, `role="alert"` 1, `<button` 4,
  `type="button"` 4, `focus-visible` 8. Test baru
  `tests/ai-question-drafts-focus.test.ts` (penjaga statis); test lama
  `tests/ai-question-drafts-decide-focus.test.ts` hanya mengganti larangan
  `tabIndex`/`.focus(` menjadi hitungan tepat satu wadah fokus dan dua
  pemindahan fokus, serta literal wadah draf di
  `tests/ai-question-drafts-status.test.ts`,
  `tests/ai-question-drafts-decide-status.test.ts`, dan
  `tests/ai-question-drafts-error-description.test.ts` disesuaikan tanpa
  melonggarkan penjaga lain. Satu entri log bertanggal di `docs/ROADMAP.md`;
  tanpa cek smoke baru (penjaga baris 2758 tetap). `npm run ci` utuh hijau
  sebelum merge (install, typecheck, lint 0/0, tests, build, bundle budget, CSP
  build produksi, smoke Playwright + PGlite).

- 2026-12-16: PR #448 — **Fokus keyboard saat membuka dan menutup panel detail
  grafik `/graph` dan `/domains`** — `src/components/GraphDetailPanel.tsx` kini
  mengimpor `useRef`, mendeklarasikan `headingRef` tepat sesudah `headingId`,
  memfokuskan `headingRef` lewat `requestAnimationFrame` di dalam efek `open`
  sebelum listener Escape, dan menjadikan judul `<h3 id={headingId}
  ref={headingRef} tabIndex={-1} className="text-lg font-bold text-foreground
  focus:outline-none">`; `src/routes/graph.tsx` dan `src/routes/domains.tsx`
  mendeklarasikan `detailTriggerRef = useRef<HTMLElement | null>(null)`
  (`useRef` ditambahkan ke impor React `domains.tsx`), menyimpan
  `event.currentTarget` di awal `onNodeClick` (sebelum cabang `subscale` di
  `/domains`), dan memfokuskan `detailTriggerRef` lewat `requestAnimationFrame`
  di `closeDetails` sesudah reset state/pemetaan `isSelected: false`. Tombol
  **Close details**/Escape/`motionProps`/`data-testid`/isi panel serta logika
  node/edge React Flow tetap utuh; kontrak Michi tidak disentuh. Hitungan
  berkas sesudah: `GraphDetailPanel.tsx` `useRef` 2, `headingRef` 3,
  `requestAnimationFrame` 1, `tabIndex={-1}` 1, `focus:outline-none` 1;
  `graph.tsx` `detailTriggerRef` 3, `requestAnimationFrame` 1; `domains.tsx`
  `useRef` 2, `detailTriggerRef` 3, `requestAnimationFrame` 1. Test baru
  `tests/graph-detail-panel-focus.test.ts`;
  `tests/graph-detail-panel-close-focus.test.ts` hanya menyesuaikan literal
  judul, dan `tests/graph-toolbar-button-focus.test.ts`/
  `tests/domains-toolbar-button-focus.test.ts` mengganti larangan `.focus(`
  menjadi hitungan tepat satu panggilan. Tanpa cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-16: PR #447 — **Fokus keyboard saat panel praktik `/japanese`
  dibuka dan ditutup** — `src/routes/japanese.tsx` (UI bahasa Indonesia, D2)
  kini mendeklarasikan `practiceHeadingRef` dan `practiceTriggerRef` sesudah
  `quizTriggerRef`, menambahkan helper `openPractice(id, trigger)` yang
  menyimpan trigger lalu memfokuskan judul panel lewat `requestAnimationFrame`,
  mengubah tombol **Catat praktik** menjadi
  `onClick={(e) => openPractice(m.id, e.currentTarget)}`, memberi judul panel
  `ref={practiceHeadingRef} tabIndex={-1}` dengan `focus:outline-none`, dan
  mengembalikan fokus ke `practiceTriggerRef` sesudah `setPractice('')` sebelum
  `await refresh()` pada sukses simpan. Fokus kuis PR #443/#446, seluruh
  alur/ARIA/copy Indonesia/Michi tetap utuh. Test baru
  `tests/japanese-practice-focus.test.ts`; empat test `/japanese` lama hanya
  menyesuaikan literal handler/hitungan. Tanpa cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f-1216`,
  `CI_PORT=19801 CI_PREVIEW_PORT=19803`).

- 2026-12-16: PR #446 — **Fokus keyboard saat kuis `/japanese` ditutup
  mengembalikan fokus ke tombol pemicunya** — `src/routes/japanese.tsx` (UI
  bahasa Indonesia, D2) kini mendeklarasikan `quizTriggerRef` tepat sesudah
  `quizResultRef`, `begin(id: string, trigger: HTMLButtonElement)` menyimpan
  trigger sebelum `void run(...)`, kedua pemicu (**Mulai kuis yang disarankan**
  dan **Latihan kuis**) memakai `onClick={(e) => begin(..., e.currentTarget)}`,
  helper `closeQuiz()` menjalankan `setQuiz(null)` → `setResult(null)` →
  `requestAnimationFrame` fokus ke `quizTriggerRef`, dan tombol **Selesai
  membahas**/**Tutup tanpa menilai** memakai `onClick={closeQuiz}`. Fokus judul
  kuis dan hasil PR #443, seluruh alur/ARIA/copy Indonesia/Michi tetap utuh.
  Test baru `tests/japanese-quiz-close-focus.test.ts`; delapan test `/japanese`
  lama hanya menyesuaikan literal signature/handler/hitungan. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-16: PR #443 — **Fokus keyboard saat kuis `/japanese` dimulai dan
  saat hasilnya muncul** — `src/routes/japanese.tsx` (UI bahasa Indonesia, D2)
  kini mengimpor `useRef` (`import { useEffect, useRef, useState } from
  'react';`), mendeklarasikan `quizHeadingRef` dan `quizResultRef` tepat
  sesudah state `refreshing`, memfokuskan `quizHeadingRef` lewat
  `requestAnimationFrame` sesudah `setQuiz(await startJapaneseQuiz(...))` di
  dalam blok `try` `begin`, memfokuskan `quizResultRef` lewat
  `requestAnimationFrame` sesudah `setResult(await submitJapaneseQuiz(...))`
  dan sebelum `await refresh()` di `onSubmit` form kuis, serta mengubah judul
  panel kuis menjadi `<h2 id="quiz-title" ref={quizHeadingRef} tabIndex={-1}
  className="text-xl font-semibold focus:outline-none">` dan paragraf hasil
  menjadi `<p ref={quizResultRef} role="status" tabIndex={-1}
  className="my-4 text-xl font-semibold focus:outline-none">` (`id="quiz-title"`
  tetap atribut pertama judul; kedua elemen memakai persis pasangan
  `ref`/`tabIndex` dan kelas lama + `focus:outline-none`). Alur
  `begin`/`run`/`refresh`/`recordJapanesePractice`, validasi `required`,
  jalur galat, penutupan kuis (**Selesai membahas**/**Tutup tanpa menilai**),
  label/copy Indonesia, ikon, `disabled`/`aria-busy` (`startingQuiz`/
  `gradingQuiz`), `aria-pressed`, tombol pemicu, dan `MichiSkillEvidence`
  tetap; kontrak Michi `src/components/michi/` tidak disentuh. Hitungan
  berkas: `useRef` 3, `quizHeadingRef` 3, `quizResultRef` 3,
  `requestAnimationFrame` 2, `tabIndex={-1}` 2, `focus:outline-none` 4, `<h2`
  4, `role="status"` 7, `role="alert"` 1, `aria-live` 4, `id="quiz-title"` 1,
  `aria-labelledby="quiz-title"` 1. Test baru `tests/japanese-quiz-focus.test.ts`
  (penjaga statis impor/ref/urutan fokus/atribut kelas persis/copy Indonesia/
  alur/ARIA/Michi/hitungan/tanpa jalur data baru); lima test lama hanya
  menyesuaikan literal paragraf hasil (`tests/japanese-module-quiz-status.test.ts`,
  `tests/japanese-quiz-grading-status.test.ts`,
  `tests/japanese-quiz-option-focus.test.ts`,
  `tests/japanese-quiz-start-status.test.ts`,
  `tests/japanese-refresh-status.test.ts`) dan `tests/japanese-lists.test.ts`
  mengganti larangan `tabIndex|.focus()` menjadi hitungan tepat dua target
  `tabIndex={-1}`/dua `.focus()`; test `/japanese` lain tidak diubah. Tanpa
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. Percobaan CI pertama gagal hanya di `tests/japanese-lists.test.ts`
  (penjaga lama melarang semua `tabIndex`/`.focus()`); setelah penjaga
  disesuaikan, `npm run ci` utuh hijau sebelum merge (`TMPDIR=
  $HOME/.cache/learngraph-ci-tmp-cfe24f-1216`, `CI_PORT=18731
  CI_PREVIEW_PORT=18733`).

- 2026-12-16: PR #440 — **Membuka draft kurikulum `/admin/curriculum`
  memindahkan fokus ke judul draft dan menyimpannya mengembalikan fokus ke
  pesan hasil** — `src/routes/admin/curriculum.tsx` kini mengimpor `useRef`,
  mendeklarasikan `draftHeadingRef` dan `noticeRef` sesudah `ids`, memfokuskan
  judul **Review the draft** sesudah `setKeepEdges(...)` di blok sukses `draft`,
  menjadikan judul itu `ref={draftHeadingRef} tabIndex={-1}` dengan kelas persis
  + `focus:outline-none`, menjadikan paragraf notice `ref={noticeRef}
  role="status" aria-live="polite" tabIndex={-1}` dengan `focus:outline-none`
  hanya di cabang terlihat, dan memfokuskan `noticeRef` sesudah `setPlan(null)`
  sebelum `await loadAi()` di blok sukses `save`. Validasi, panggilan server,
  jalur galat, `toggleAi`/`pickFile`/`toggle`/`loadAi`, ikon, `disabled`/
  `aria-busy`, `type`, copy, checkbox, fieldset, dan `aria-describedby` utuh.
  Hitungan berkas sesudah: `useRef` 3, `draftHeadingRef` 3, `noticeRef` 3,
  `requestAnimationFrame` 2, `tabIndex={-1}` 2, `focus:outline-none` 3 (kelas
  `field` lama + judul + notice terlihat), `<h2` 1, `role="status"` 3,
  `role="alert"` 1, `aria-live` 3, `<form` 1, id statis baru 0. Test baru
  `tests/admin-curriculum-draft-focus.test.ts`; `tests/curriculum-draft-status.test.ts`
  hanya menyesuaikan literal paragraf notice; `tests/curriculum-intro-description.test.ts`
  tidak diubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. Percobaan CI pertama gagal hanya
  di test baru (hitungan `<h2` dikira 2 padahal berkas hanya punya 1) —
  diperbaiki lalu `npm run ci` utuh hijau sebelum merge.

- 2026-12-16: PR #439 — **Membuka dan menutup form "Your account"
  `DeleteAccount.tsx` memindahkan fokus keyboard** — tombol pemicu **Delete my
  account…** kini menyimpan `ref={triggerRef}` sesudah `type="button"` dan
  `onClick` membuka form lalu `requestAnimationFrame` memfokuskan input
  password (`ref={passwordRef}` tepat sesudah `id={ids.password}`), sedangkan
  **Keep my account** mempertahankan keempat reset lama lalu memfokuskan
  kembali `triggerRef` lewat `requestAnimationFrame`; kedua ref
  dideklarasikan sesudah `ids` dan sebelum guard akun lokal
  (`LOCAL_OWNER_ID`). `submit`, validasi, `role="alert"`, status `sr-only`,
  tautan privasi, kelas, dan `data-testid` tidak berubah. Hitungan berkas
  sesudah: `useRef` 3, `triggerRef` 3, `passwordRef` 3,
  `requestAnimationFrame` 2, `setOpen(true)` 1, `setOpen(false)` 1, `<button`
  3, `type="button"` 2, `type="submit"` 1, `aria-busy` 1, `disabled=` 2,
  `role="alert"` 1, `role="status"` 1, `aria-live` 1, `focus-visible` 13,
  `data-testid="delete-account"` 1. Test baru
  `tests/delete-account-form-focus.test.ts`; `tests/delete-account-error-description.test.ts`
  dan `tests/delete-account-hint-description.test.ts` hanya menyesuaikan
  literal `PASSWORD_TAG` dengan `ref={passwordRef}`; `tests/privacy-explainer-link-focus.test.ts`
  hanya mempersempit penjaga `DeleteAccount` agar mengizinkan dua panggilan
  `.focus(` baru (tetap melarang `tabIndex`/`aria-pressed`, dan `ApiAccess`
  tetap tanpa `.focus(`). Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-15: PR #434 — **Menutup form tambah/edit `/admin/questions`
  mengembalikan fokus ke tombol pemicunya** — `src/routes/admin/questions.tsx`
  kini mendeklarasikan `formTriggerRef` dan `addButtonRef` tepat sesudah
  `formHeadingRef`, `openForm(next, trigger)` menyimpan pemicu sebelum
  memindahkan fokus ke judul form lewat `requestAnimationFrame`, `edit(q,
  trigger)` meneruskan pemicu ke `openForm`, dan `closeForm()` mempertahankan
  perilaku Cancel lama (discard draf AI lewat `reviewQuestionDraft(...discarded)`
  lalu `.then(loadAi, () => {})`, `setAiOriginal(null)`, `setDraft(null)`) lalu
  memfokuskan `trigger` bila masih `isConnected`, atau fallback ke
  `addButtonRef.current?.focus()`. Tombol **Add question** memakai
  `ref={addButtonRef}` dan `onClick={(e) => openForm({ ...EMPTY_DRAFT, options:
  [...EMPTY_DRAFT.options] }, e.currentTarget)}`, **Edit** per baris memakai
  `onClick={(e) => edit(q, e.currentTarget)}`, prop `onEdit` di
  `src/components/AiQuestionDrafts.tsx` menerima `(draft, trigger)` dan **Edit
  first** memakai `onClick={(e) => edit(d, e.currentTarget)}`, serta **Cancel**
  memakai `onClick={closeForm}`; jalur sukses `submit`, `onChange` pemilih
  konsep, dan penutupan draf di `remove` tetap `setDraft(null)` tanpa
  perpindahan fokus. Hitungan berkas sesudah: `questions.tsx` `formTriggerRef`
  3, `addButtonRef` 3 (deklarasi + `ref` + fallback), `openForm` 4, `edit` 2,
  `closeForm` 2, `onClick={closeForm}` 1, `onClick={() => setDraft(null)}` 0,
  `requestAnimationFrame` 2, `formHeadingRef` 3, `tabIndex={-1}` 1, `<button`
  7, `type="button"` 6, `type="submit"` 1, `aria-busy` 2, `disabled=` 5,
  `role=` 5, `focus-visible` 10, `setDraft(null)` 4; `AiQuestionDrafts.tsx`
  `onEdit` 3, `edit` 2, `<button` 4, `type="button"` 4, `focus-visible` 8.
  Test baru `tests/admin-questions-form-close-focus.test.ts` (penjaga statis);
  literal handler/prop disesuaikan di
  `tests/admin-questions-button-focus.test.ts`,
  `tests/question-save-status.test.ts`, `tests/question-delete-status.test.ts`,
  `tests/questions-intro-description.test.ts`,
  `tests/ai-question-drafts-decide-focus.test.ts`,
  `tests/ai-question-drafts-decide-status.test.ts`,
  `tests/ai-question-drafts-error-description.test.ts`,
  `tests/ai-question-drafts-key-hint-description.test.ts`, dan
  `tests/ai-question-drafts-status.test.ts`. Tanpa cek smoke baru; penjaga
  baris smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f-questions`, `CI_PORT=12841
  CI_PREVIEW_PORT=12843`: install 133s, typecheck 39s, lint 0 warning, tests
  519s, build 32s, bundle budget, CSP, smoke Playwright + PGlite 647s).

- 2026-12-15: PR #428 — **Menutup form tambah/edit `/admin/content`
  mengembalikan fokus ke tombol pemicunya** — `src/routes/admin/content.tsx`
  kini mendeklarasikan `formTriggerRef` tepat sesudah `formHeadingRef`,
  `openForm(next, trigger)` menyimpan pemicu sebelum memindahkan fokus ke judul
  form lewat `requestAnimationFrame`, `edit(c, trigger)` meneruskan pemicu ke
  `openForm`, `closeForm()` memanggil `setDraft(null)` lalu memfokuskan
  `formTriggerRef.current` lewat `requestAnimationFrame`, tombol **Add item**
  memakai `onClick={(e) => openForm({ ...EMPTY }, e.currentTarget)}`, tombol
  pensil **Edit** per baris memakai
  `onClick={(e) => edit(c, e.currentTarget)}`, dan **Cancel** memakai
  `onClick={closeForm}`; jalur sukses `submit`, `onChange` pemilih konsep, dan
  penutupan draf di `remove` tetap `setDraft(null)` tanpa perpindahan fokus.
  Hitungan berkas sesudah: `formTriggerRef` 3, `openForm` 3, `edit` 2,
  `closeForm` 2, `onClick={closeForm}` 1, `onClick={() => setDraft(null)}` 0,
  `requestAnimationFrame` 2, `formHeadingRef` 3, `tabIndex={-1}` 1, `<button`
  5, `type="button"` 4, `type="submit"` 1, `aria-busy` 2, `disabled=` 4,
  `role=` 5, `focus-visible` 8. Test baru
  `tests/admin-content-form-close-focus.test.ts` (penjaga statis); literal
  handler/pemanggil disesuaikan di `tests/admin-content-button-focus.test.ts`,
  `tests/content-save-status.test.ts`, dan `tests/content-delete-status.test.ts`.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-mighty-harbor`, `CI_PORT=9871
  CI_PREVIEW_PORT=9873`: install 117s, typecheck 47s, lint 0 warning, tests
  454s, build 29s, bundle budget, CSP, smoke Playwright + PGlite 800s).

- 2026-12-15: PR #426 — **Menutup form tambah/edit `/admin/concepts` dan
  `/admin/learners` mengembalikan fokus ke tombol pemicunya** — tombol
  per-baris **Edit** dan dua tombol **Add Concept**/**Add Learner** (header +
  empty state) kini meneruskan `e.currentTarget` ke `openEditForm`/
  `openNewForm`; kedua opener menyimpan `formTriggerRef.current = trigger;`
  sebelum `setShowForm(true)` lalu tetap memindahkan fokus ke judul form lewat
  `requestAnimationFrame(() => formHeadingRef.current?.focus())`; tombol tutup
  **X** dan **Cancel** memakai helper baru `closeForm()` yang memanggil
  `setShowForm(false)` lalu `requestAnimationFrame(() =>
  formTriggerRef.current?.focus())`. Jalur sukses `handleSubmit` tetap
  `setShowForm(false);` tanpa perpindahan fokus, dan judul form
  `ref`/`tabIndex`/`focus:outline-none`, label, ikon, `aria-label`, `title`,
  `disabled`/`aria-busy`, banner galat `role="alert"`, tabel/kartu, label impor
  `focus-within`, kelas tombol, dan copy tidak berubah. Hitungan berkas sesudah
  (concepts/learners): `formTriggerRef` 4 (deklarasi + dua opener + fokus),
  `openNewForm(` 3, `openEditForm(` 2, `onClick={closeForm}` 2,
  `onClick={() => setShowForm(false)}` 0, `requestAnimationFrame` 4 (banner +
  dua opener + penutup), `formHeadingRef` 4, `tabIndex={-1}` 2,
  `focus:outline-none` 1, `<button` 8/8, `role=` 3/19, `aria-live` 2/3,
  `focus-visible` 25/16. Test baru `tests/admin-form-close-focus.test.ts`
  (penjaga statis kedua berkas), serta penyesuaian literal handler/anchor di
  `tests/admin-form-heading-focus.test.ts`,
  `tests/admin-concepts-button-focus.test.ts`,
  `tests/admin-learners-button-focus.test.ts`,
  `tests/admin-concepts-icon-button-aria.test.ts`,
  `tests/admin-learners-icon-button-aria.test.ts`,
  `tests/admin-learners-icon-aria-hidden.test.ts`,
  `tests/concept-save-status.test.ts`, `tests/concept-delete-status.test.ts`,
  `tests/learner-delete-status.test.ts`, dan
  `tests/admin-error-banner-dismiss-focus.test.ts` (`focusFrames` concepts +
  learners 3 → 4); `tests/admin-concepts-icon-aria-hidden.test.ts` dan
  `tests/learners-import-status.test.ts` tidak berubah dan tetap hijau. Tanpa
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f-lucky`, `CI_PORT=11701
  CI_PREVIEW_PORT=11703`: install 25s, typecheck 48s, lint 0 warning, tests
  494s, build 28s, bundle budget, CSP, smoke Playwright + PGlite 840s).

- 2026-12-14: PR #420 — **Menutup form tambah `/admin/states` dan
  `/admin/prerequisites` mengembalikan fokus ke tombol pemicunya** — tombol
  **X** dan **Cancel** sebelumnya memanggil `setShowForm(false)` langsung,
  sehingga kartu form tempat fokus berada dilepas dari DOM dan fokus jatuh ke
  `<body>` (WCAG 2.4.3). Kedua berkas kini punya
  `formTriggerRef = useRef<HTMLButtonElement | null>(null)` tepat sesudah
  `formHeadingRef`; `openNewForm(trigger: HTMLButtonElement)` menyimpan
  `formTriggerRef.current = trigger;` sebelum `setShowForm(true)` lalu tetap
  memindahkan fokus ke judul form; kedua pemicu Add (header dan empty state)
  memakai `onClick={(e) => openNewForm(e.currentTarget)}`; dan helper baru
  `closeForm()` melakukan `setShowForm(false);` lalu
  `requestAnimationFrame(() => formTriggerRef.current?.focus())`, dipakai oleh
  X dan Cancel (`onClick={closeForm}`). Jalur sukses `handleSubmit` tetap
  `setShowForm(false);` tanpa memindahkan fokus, dan `formHeadingRef`/
  `tabIndex={-1}`/`focus:outline-none`/teks judul, `type="button"`, label,
  ikon, `disabled={!canCreateState}`/`disabled={concepts.length < 2}`, submit
  **Save**/**Create**, `disabled`/`aria-busy`, banner galat `role="alert"`,
  tabel/kartu, kelas tombol, dan copy tidak berubah; tanpa
  `id`/`aria-labelledby`/`role`/`aria-live`/state/handler lain atau `useId`
  baru; kontrak Michi `src/components/michi/` tidak disentuh. Hitungan berkas
  sesudah (states/prerequisites): `formTriggerRef` 3, `openNewForm(` 3,
  `closeForm` 3, `onClick={closeForm}` 2,
  `onClick={() => setShowForm(false)}` 0, `requestAnimationFrame` 3,
  `formHeadingRef` 3, `tabIndex={-1}` 2, `focus:outline-none` 1, `<button` 7,
  `role=` 20/18, `aria-live` 2. Test baru
  `tests/admin-form-close-heading-focus.test.ts` (penjaga statis: urutan
  deklarasi ref, badan `openNewForm`/`closeForm`, handler kedua pemicu dan X/
  Cancel, jalur sukses `handleSubmit`, hitungan berkas, serta tanpa jalur data
  baru); `tests/admin-form-new-heading-focus.test.ts` memperluas penjaga
  pembukaan (trigger disimpan, `requestAnimationFrame` 2 → 3, literal handler)
  dan delapan test lain hanya menyesuaikan literal handler
  `openNewForm`/`setShowForm(false)` tanpa melonggarkan penjaga label/ikon/
  kelas/urutan/fokus, plus
  `tests/admin-error-banner-dismiss-focus.test.ts` menaikkan `focusFrames`
  states+prerequisites 2 → 3 (banner + pembuka + penutup). Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge.

- 2026-12-14: PR #419 — **Fokus ke judul form saat form tambah dibuka di
  `/admin/states` dan `/admin/prerequisites`** — dua halaman admin CRUD terakhir
  yang memunculkan kartu form lewat `AnimatePresence` kini memindahkan fokus
  keyboard dari tombol pemicu ke judul form, mengikuti pola PR #418. Di
  `src/routes/admin/states.tsx` dan `src/routes/admin/prerequisites.tsx` ada
  `formHeadingRef` tepat sesudah `bannerHeadingRef`, helper `openNewForm()` yang
  `setShowForm(true)` lalu `requestAnimationFrame(() =>
  formHeadingRef.current?.focus())`, kedua tombol pemicu (**Add Knowledge
  State**/**Add Prerequisite** di header dan empty state) memakai
  `onClick={openNewForm}`, dan `<h2 ref={formHeadingRef} tabIndex={-1}
  className="text-lg font-semibold text-foreground focus:outline-none">`
  dengan teks **Track Knowledge State**/**New Prerequisite**. Label, ikon
  `Plus`, `type="button"`, `disabled={!canCreateState}`/
  `disabled={concepts.length < 2}`, tombol tutup/Cancel/submit, banner galat
  `role="alert"`, dan copy tetap. Hitungan per berkas: `useRef<HTMLHeadingElement>`
  2, `formHeadingRef` 3, `tabIndex={-1}` 2, `requestAnimationFrame` 2,
  `focus:outline-none` 1, `onClick={openNewForm}` 2, `<button` 7,
  `type="button"` 6, `type="submit"` 1, `aria-busy` 2, `aria-live` 2,
  `role=` 20/18, `disabled=` 4/5, `focus-visible` 17/14. Test baru
  `tests/admin-form-new-heading-focus.test.ts`; `tests/admin-states-button-focus.test.ts`
  dan `tests/admin-prerequisites-button-focus.test.ts` hanya menyesuaikan
  literal handler pemicu; dua test icon-button-aria menyesuaikan `tabIndex`
  1 → 2; `tests/admin-error-banner-dismiss-focus.test.ts` menyesuaikan
  `headingRefs`/`focusFrames`/`tabIndexes` states+prerequisites 1/1/1 → 2/2/2.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-14: PR #418 — **Fokus ke judul form saat form tambah/edit dibuka di
  `/admin/concepts` dan `/admin/learners`** — kedua halaman kini punya
  `const formHeadingRef = useRef<HTMLHeadingElement>(null);` sesudah
  `bannerHeadingRef`; `openEditForm`/`openNewForm` mengakhiri badannya dengan
  `setShowForm(true);` lalu `requestAnimationFrame(() =>
  formHeadingRef.current?.focus());`, dan `<h2>` judul form menjadi
  `<h2 ref={formHeadingRef} tabIndex={-1} className="text-lg font-semibold
  text-foreground focus:outline-none">` dengan teks kondisional **Edit/New
  Concept**/**Edit/New Learner** tetap. Pengguna keyboard kini dibawa ke form
  baru alih-alih tertinggal di tombol pemicu (WCAG 2.4.3).
  `onClick={openNewForm}`/`onClick={() => openEditForm(concept)}`/
  `onClick={() => openEditForm(learner)}`, tombol tutup form, **Cancel**,
  submit, `disabled`/`aria-busy`, banner `role="alert"`, tabel/kartu, dan copy
  tetap; tanpa `id`/`aria-*`/live region/state/handler/`useId` baru; tanpa
  query/RPC/migrasi/dependensi; kontrak Michi tidak disentuh. Test baru
  `tests/admin-form-heading-focus.test.ts`;
  `tests/admin-error-banner-dismiss-focus.test.ts` memakai hitungan per
  halaman, dan tiga test hitungan `tabIndex` naik 1 → 2. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-14: PR #417 — **Fokus kembali ke judul setelah menutup banner galat
  empat halaman admin CRUD** — tombol tutup banner galat
  `aria-label="Dismiss error message"` di `src/routes/admin/concepts.tsx`
  (~248), `learners.tsx` (~201), `states.tsx` (~241), dan `prerequisites.tsx`
  (~173) kini memanggil satu helper `dismissBanner()` yang `setError('')` lalu
  memindahkan fokus ke `<h1>` halaman lewat `requestAnimationFrame`, sehingga
  pengguna keyboard/pembaca layar tidak kehilangan posisi saat banner dilepas
  dari DOM (WCAG 2.4.3). Keempat `<h1>` — **Concepts**/**Learners**/**Knowledge
  States**/**Prerequisites** — diberi `ref={bannerHeadingRef} tabIndex={-1}`
  sebelum kelas literal yang tidak berubah; `type`/`aria-label` tombol, ikon
  `AlertCircle`/`X`, `role="alert"` banner, prop animasi/kelas banner, baris
  status `sr-only`, form, tabel, akordeon, dan copy tetap. Tanpa
  `role`/`aria-live`/`aria-label`/`tabIndex`/state/handler lain, id,
  query/RPC/migrasi, atau dependensi baru; kontrak Michi tidak disentuh. Test
  baru `tests/admin-error-banner-dismiss-focus.test.ts`; test yang mengunci
  literal/anchor handler, `<h1>`, impor React, dan hitungan `tabIndex` hanya
  disesuaikan tanpa melonggarkan penjaga label/ikon/kelas/urutan/fokus. Tanpa
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-14: PR #416 — **Fokus kembali ke judul setelah menutup banner
  `/admin/psychometrics`** — kedua tombol tutup banner galat/sukses kini
  memanggil satu helper `dismissBanner(kind)` yang membersihkan pesan yang
  tepat lalu memindahkan fokus ke `<h1>` **Psychometric Profiles** lewat
  `requestAnimationFrame`, sehingga pengguna keyboard/pembaca layar tidak
  kehilangan posisi saat banner dilepas dari DOM (WCAG 2.4.3). `<h1>` diberi
  `ref={bannerHeadingRef} tabIndex={-1}` sebelum kelas literal yang tidak
  berubah; `aria-label` kedua tombol, ikon `X`/`AlertCircle`/`CheckCircle2`,
  `role="alert"` banner galat, `role="status"` banner sukses, prop
  animasi/kelas kedua banner, baris status `sr-only`, form, tabel skor,
  akordeon, dan copy tetap. Test baru
  `tests/admin-psychometrics-banner-dismiss-focus.test.ts`; empat test yang
  mengunci literal/anchor handler hanya menyesuaikan pemanggilan helper, dan
  dua test yang mengunci literal `<h1>`/impor React hanya menyesuaikan
  atribut/hook baru. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (install, typecheck, lint 0 warning, tests, build, bundle
  budget, CSP produksi, smoke Playwright + PGlite).

- 2026-12-14: PR #415 — **Banner sukses `/admin/psychometrics` diumumkan lewat
  `role="status"`** — `<motion.div>` sukses `src/routes/admin/psychometrics.tsx`
  (~357) kini memakai `role="status"` sebagai atribut pertama sebelum
  `initial`, jadi keberhasilan **Compute Profiles**/**Save Scores** diumumkan
  ke pembaca layar (WCAG 4.1.3) — tanpa `aria-live`/`aria-atomic`/
  `aria-labelledby`/`aria-describedby`/`tabIndex`/state/handler/`useId`/id
  baru. Ikon `CheckCircle2` (`aria-hidden="true"`), teks sukses, tombol tutup
  beserta `aria-label="Dismiss success message"`/`onClick={() => setSuccess('')}`
  /kelas fokus, prop animasi/kelas banner, banner galat (`role="alert"`), baris
  status `sr-only`, form, tabel skor, dan akordeon tetap; kontrak Michi
  `src/components/michi/` tidak disentuh. Hitungan berkas: `role="status"` 2
  (baris `sr-only` + banner sukses), `role=` 3 (dari 2), `aria-live` 1,
  `<motion.div` 12, `aria-label="Dismiss success message"` 1. Test baru
  `tests/admin-psychometrics-success-banner-status.test.ts` (penjaga statis
  kelas/atribut, kedua banner, hitungan, tanpa jalur data baru);
  `tests/admin-psychometrics-error-banner-role.test.ts` menyesuaikan penjaga
  banner sukses dan `role=` 2 → 3, empat test hitungan `role=` naik 2 → 3, dan
  `tests/psychometrics-save-status.test.ts` menaikkan `role="status"` 1 → 2.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/lg-ci-tmp-cfe24f`; preview port 8083 dipakai sesi
  paralel sehingga CI memilih port bebas).

- 2026-12-14: PR #414 — **Banner galat simpan `/admin/psychometrics` diumumkan
  lewat `role="alert"`** — `<motion.div>` galat `src/routes/admin/psychometrics.tsx`
  (~333) kini memakai `role="alert"` sebagai atribut pertama sebelum `initial`,
  jadi kegagalan **Compute Profiles**/**Save Scores** diumumkan ke pembaca layar
  (WCAG 4.1.3) — tanpa `aria-live`/`aria-atomic`/`aria-labelledby`/
  `aria-describedby`/`tabIndex`/state/handler/`useId`/id baru. Ikon
  `AlertCircle`, `<span className="text-destructive">{error}</span>`, tombol
  tutup beserta label/handler/kelas fokus, prop animasi/kelas banner, banner
  sukses, form, tabel, dan copy tetap. Hitungan berkas: `role="alert"` 1,
  `role=` 2 (dari 1), `aria-live` 1, `<motion.div` 12,
  `aria-label="Dismiss error message"` 1. Test baru
  `tests/admin-psychometrics-error-banner-role.test.ts` (penjaga statis);
  `tests/admin-psychometrics-accordion-a11y.test.ts`,
  `banner-close-aria`, `button-focus`, dan `icon-aria-hidden` hanya menaikkan
  `role=` 1 → 2; `tests/psychometrics-save-status.test.ts` menaikkan
  `role="alert"` 0 → 1. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f`,
  `CI_PORT=9931 CI_PREVIEW_PORT=9933`).

- 2026-12-14: PR #413 — **Banner galat simpan/hapus empat halaman admin CRUD
  diumumkan lewat `role="alert"`** — `<motion.div>` galat
  `src/routes/admin/concepts.tsx` (~231), `learners.tsx` (~184), `states.tsx`
  (~224), dan `prerequisites.tsx` (~156) kini memakai `role="alert"` sebagai
  atribut pertama sebelum `initial`, jadi kegagalan simpan/hapus diumumkan ke
  pembaca layar (WCAG 4.1.3) — tanpa `aria-live`/`aria-atomic`/
  `aria-labelledby`/`aria-describedby`/`tabIndex`/state/handler/`useId`/id
  baru. Ikon `AlertCircle`, `<span className="text-destructive">{error}</span>`,
  tombol tutup beserta label/handler/kelas fokus, prop animasi/kelas banner,
  form, tabel, dan copy tetap. Hitungan per berkas: `role="alert"` 1 dan
  `role=` 3/19/20/18 (dari 2/18/19/17); `aria-live` 2/3/2/2, `<motion.div`
  8/7/8/8, `aria-label="Dismiss error message"` 1. Test baru
  `tests/admin-error-banner-role.test.ts` (penjaga statis); 17 test penjaga
  hitungan `role=`/`role="alert"` hanya menyesuaikan angka dan pesan
  (`admin-{concepts,learners,states,prerequisites}-{icon-button-aria,
  button-focus,icon-aria-hidden}`, `admin-concepts-domain-filter-label`,
  `learners-import-status`, keenam `concept-*`/`knowledge-state-*`/
  `learner-delete`/`prerequisite-*` status). Tanpa cek smoke baru; penjaga
  baris smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-14: PR #412 — **Pesan galat tombol "Download workspace (JSON)"
  dikaitkan ke tombolnya lewat `aria-describedby`** — paragraf galat
  `role="alert"` `src/components/DownloadWorkspace.tsx` kini diawali
  `id="download-workspace-error"` sebagai atribut pertama, dan tombol
  **Download workspace (JSON)** memakai `aria-describedby={error ?
  'download-workspace-error' : undefined}` tepat sesudah `aria-busy={busy}` dan
  sebelum `data-testid="download-workspace"`, jadi pembaca layar yang kembali
  ke tombol mendengar pesan galat yang terlihat saat unduhan gagal (WCAG
  3.3.1/3.3.3) — tanpa `aria-errormessage`/`aria-invalid`/`aria-labelledby`/
  live region/role/state/handler/`useId`/id lain. Teks/kelas paragraf galat,
  label kondisional **Preparing workspace…**/**Download workspace (JSON)**,
  handler `download`, `disabled={!isReady || busy}`, `aria-busy`, ikon
  `Loader2`/`Download`, kelas `btn btn-secondary` beserta pasangan fokus,
  baris status `role="status"`, `data-testid`, dan kontrak Michi tetap.
  Hitungan berkas: `aria-describedby` 1, `download-workspace-error` 2,
  ` id="` 1, ` id=` 1, `focus-visible` 2, `<button` 1, `type="button"` 1,
  `aria-busy` 1, `disabled=` 1, `role="alert"` 1, `role="status"` 1,
  `data-testid=` 1, `aria-label` 0. Test baru
  `tests/workspace-download-error-description.test.ts` (penjaga statis);
  `tests/workspace-download-focus.test.ts` (urutan `aria-busy` →
  `data-testid` → `className` serta hitungan tombol/fokus),
  `tests/workspace-export.test.ts`, `tests/workspace-loading.test.ts`, dan
  `tests/workspace-ready.test.ts` tidak diubah dan tetap hijau. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-14: PR #411 — **Pesan galat panel "Your data" dikaitkan ke grup
  tombol unduh lewat `aria-describedby`** — paragraf galat `role="alert"`
  `src/components/DownloadMyData.tsx` kini diawali `id="your-data-error"`
  sebagai atribut pertama, dan grup `role="group"` memakai
  `aria-describedby={error ? 'your-data-hint your-data-error' :
  'your-data-hint'}` tepat sesudah `aria-labelledby="your-data-heading"` dan
  sebelum `className`, jadi petunjuk selalu diumumkan dan galat menyusul saat
  ada (WCAG 3.3.1/3.3.3) — tanpa `aria-errormessage`/`aria-invalid`/
  `aria-labelledby`/live region/role/state/handler/`useId`/id lain. Heading,
  petunjuk `your-data-hint`, kedua tombol unduh beserta label/`onClick`/
  `disabled`/`aria-busy`/ikon, baris status, kelas `button`, handler `download`,
  `data-testid`, dan kontrak Michi tetap. Hitungan berkas: `aria-describedby` 1,
  `your-data-hint` 3, `your-data-error` 2, ` id="` 3, ` id=` 3, `<button` 1,
  `type="button"` 1, `aria-busy` 1, `disabled=` 1, `role="alert"` 1,
  `role="status"` 1, `aria-labelledby` 1. Test baru
  `tests/download-my-data-error-description.test.ts` (penjaga statis);
  `tests/learning-overview-retry-focus.test.ts`,
  `tests/learning-overview-retry-status.test.ts`, dan
  `tests/about-privacy-icon-aria-hidden.test.ts` tidak diubah dan tetap hijau.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-14: PR #410 — **Pesan galat panel "Draft questions with Claude"
  dikaitkan ke input Anthropic API key lewat `aria-describedby`** — paragraf
  galat `role="alert"` `src/components/AiQuestionDrafts.tsx` kini diawali
  `id="ai-drafts-error"` sebagai atribut pertama, dan input **Anthropic API
  key** memakai `aria-describedby={error ? 'ai-drafts-key-hint
  ai-drafts-error' : 'ai-drafts-key-hint'}` tepat sesudah `id={ids.key}` dan
  sebelum `type="password"`, jadi petunjuk panel selalu diumumkan dan galat
  menyusul saat ada (WCAG 3.3.1/3.3.3) — tanpa `aria-errormessage`/
  `aria-invalid`/`aria-labelledby`/live region/role/state/handler/`useId`/
  entri `ids`/id lain. Teks/kelas paragraf galat dan petunjuk
  (`ai-drafts-key-hint`), heading **Draft questions with Claude** beserta ikon
  `Sparkles`, label **Anthropic API key**/**Kind**, `<select>` kind beserta
  opsi `QUESTION_DRAFT_KINDS`, tombol **Draft 4 questions** beserta
  `disabled`/`aria-busy`/spinner, ketiga tombol keputusan per-draf
  (**Approve**/**Edit first**/**Discard**) beserta `disabled`/`aria-busy`/
  ikon/kelas fokus, daftar draf `aria-live="polite"`, kedua `role="status"`
  `sr-only`, `data-testid="ai-question-drafts"`, handler
  (`draft`/`edit`/`decide`), dan kontrak Michi tetap. Hitungan berkas:
  `aria-describedby` 1, `ai-drafts-key-hint` 3, `ai-drafts-error` 2,
  ` id="` 2, ` id=` 4, `id={ids.` 2, `useId` 3, `<input` 1, `<select` 1,
  `<button` 4, `type="button"` 4, `type="submit"` 0, `aria-busy` 3,
  `aria-live` 3, `disabled=` 3, `aria-pressed` 0, `role="alert"` 1,
  `role="status"` 2. Test baru
  `tests/ai-question-drafts-error-description.test.ts`; test lama hanya
  menyesuaikan literal/ekspresi id (`ai-question-drafts-key-hint-description`,
  `ai-question-drafts-status`, `ai-question-drafts-decide-status`,
  `ai-question-drafts-decide-focus`), sementara `ai-drafts` tidak berubah.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (install 31s, typecheck 75s, lint 0 warning, 437 test, build, bundle
  budget, CSP, smoke Playwright + PGlite; `TMPDIR=$HOME/.cache/
  learngraph-ci-cfe24f-1214`, `CI_PORT=9761 CI_PREVIEW_PORT=9763`).

- 2026-12-13: PR #406 — **Pesan galat panel "Connect an AI assistant"
  dikaitkan ke input Key name lewat `aria-describedby`** — paragraf galat
  `role="alert"` `src/components/ApiAccess.tsx` kini diawali
  `id="api-access-error"` sebagai atribut pertama, dan input **Key name**
  memakai `aria-describedby={error ? 'api-access-hint api-access-error' :
  'api-access-hint'}` tepat sesudah `id={ids.name}` dan sebelum
  `value={name}`, jadi petunjuk panel selalu diumumkan dan galat menyusul saat
  ada (WCAG 3.3.1/3.3.3) — tanpa `aria-errormessage`/`aria-invalid`/
  `aria-labelledby`/live region/role/state/handler/`useId`/entri `ids`/id
  lain. Teks/kelas paragraf galat dan petunjuk (`api-access-hint`,
  `<strong>read</strong>`, tautan `/privacy`), label,
  `value`/`maxLength`/`onChange`/`placeholder`/kelas input, form, tombol
  **Create a read-only key**, status, blok secret (`data-testid="new-api-key"`,
  **Copy**/**Copied**, `curl`), daftar kunci **Revoke**, heading, dan kontrak
  Michi tetap. Hitungan berkas: `aria-describedby` 1, `api-access-hint` 3,
  `api-access-error` 2, ` id="` 2, ` id=` 5, `id={ids.` 3, `useId` 4,
  `<input` 2, `<button` 3, `type="submit"` 1, `type="button"` 2,
  `aria-busy` 2, `aria-live` 2, `disabled=` 2, `aria-pressed` 0,
  `role="alert"` 1, `role="status"` 2. Test baru
  `tests/api-access-error-description.test.ts`; test lama hanya menyesuaikan
  literal/ekspresi id (`api-access-key-name-description`,
  `api-access-create-status`, `api-access-button-focus`), sementara
  `api-access-revoke-status` dan `privacy-explainer-link-focus` tidak
  berubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-13: PR #403 — **Kedua pesan galat panel "Ask an AI tutor"
  `TutorContext.tsx` dikaitkan ke input yang memicunya lewat
  `aria-describedby`** — paragraf galat **Prepare the context** kini
  ber-`id="tutor-prepare-error"` dan paragraf galat **Ask Claude** kini
  ber-`id="tutor-chat-error"`, keduanya sebagai atribut pertama sebelum
  `role`/`className`; input pertanyaan memasang ekspresi kondisional yang
  menyertakan `tutor-prepare-error` sesudah `ids.hint`, dan input API key
  memasang ekspresi kondisional yang menyertakan `tutor-chat-error` sesudah
  `tutor-api-key-hint`, jadi petunjuk selalu diumumkan dan galat menyusul
  saat ada. Teks/kelas kedua paragraf galat dan kedua paragraf petunjuk,
  heading, label, form, kedua tombol (**Prepare the context**/**Ask Claude**)
  beserta `disabled`/`aria-busy`, textarea **What the tutor will read**,
  tombol **Copy context for AI tutor** dan label **Copied**, kedua checkbox,
  panel jawaban/grup penilaian, keempat `role="status"`/`aria-live`,
  handler, `data-testid`, dan kontrak Michi tetap. Hitungan berkas:
  `aria-describedby` 2, `tutor-prepare-error` 2, `tutor-chat-error` 2,
  `ids.hint` 3, `tutor-api-key-hint` 3, ` id="` 3, ` id=` 9,
  `id={ids.` 6, `useId` 7, `<input` 4, `<textarea` 1, `<button` 5,
  `type="submit"` 1, `type="button"` 4, `aria-busy` 2, `aria-live` 4,
  `disabled=` 2, `aria-pressed` 0, `role="alert"` 2, `role="status"` 4.
  Test baru `tests/tutor-context-error-description.test.ts` (penjaga statis);
  `tests/tutor-context-hint-description.test.ts`,
  `tests/tutor-context-key-hint-description.test.ts`,
  `tests/tutor-context-prepare-status.test.ts`, dan
  `tests/tutor-context-ask-status.test.ts` hanya menyesuaikan literal/ekspresi
  baru. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-13: PR #402 — **Pesan galat editor subjek `FocusEditor.tsx`
  dikaitkan ke kelompok pilihan subjeknya lewat `aria-describedby`** — paragraf
  galat `role="alert"` kini ber-`id="focus-editor-error"` sebagai atribut
  pertama sebelum `role`/`className`, dan fieldset subjek memasang ekspresi
  kondisional `aria-describedby` yang menyertakan `focus-editor-error` sesudah
  `ids.hint`, sehingga petunjuk selalu diumumkan dan galat simpan/muat
  menyusul saat ada. Teks/kelas paragraf galat, paragraf petunjuk, heading,
  `SubjectChoices`, baris **Loading subjects…**, tombol **Save
  subjects**/**Cancel** beserta `disabled`/`aria-busy`, status **Saving your
  subjects…**, handler, `panelId`, dan `data-testid` tetap. Hitungan:
  `aria-describedby` 1, `focus-editor-error` 2, `ids.hint` 3, ` id="` 1,
  ` id=` 4, `id={ids.` 2, `useId` 3, `<form` 1, `<input` 0, `<button` 2,
  `type="submit"` 1, `type="button"` 1, `aria-busy` 1, `aria-live` 1,
  `disabled=` 3, `aria-pressed` 0, `role="alert"` 1, `role="status"` 2. Test
  baru `tests/focus-editor-error-description.test.ts`; satu test lama hanya
  menyesuaikan literal paragraf galat. Tanpa cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-13: PR #401 — **Pesan galat kuis konsep `ConceptQuiz.tsx` dikaitkan
  ke form jawabannya lewat `aria-describedby`** — paragraf galat `role="alert"`
  kini ber-`id="concept-quiz-error"` sebagai atribut pertama sebelum
  `role`/`className`, dan form jawaban memasang ekspresi kondisional
  `aria-describedby` yang menyertakan `concept-quiz-error` sesudah
  `concept-quiz-hint` tepat sesudah `noValidate`; petunjuk selalu diumumkan,
  galat menyusul saat ada. Teks/kelas paragraf galat dan petunjuk, heading,
  loop pertanyaan/opsi/`fieldset`/`legend`, ketiga tombol, `disabled`/
  `aria-busy`, status **Preparing questions…**/**Checking your answers…**,
  cabang hasil, dan handler tetap. Hitungan: `aria-describedby` 1,
  `concept-quiz-hint` 3, `concept-quiz-error` 2, ` id="` 2, ` id=` 4,
  `id={ids.` 2, `useId` 3, `<form` 1, `<input` 1, `<button` 3,
  `type="submit"` 1, `type="button"` 2, `aria-busy` 1, `aria-live` 1,
  `disabled=` 2, `aria-pressed` 0, `role="alert"` 1, `role="status"` 2. Test
  baru `tests/concept-quiz-error-description.test.ts`;
  `tests/concept-quiz-hint-description.test.ts` dan
  `tests/concept-quiz-pending-status.test.ts` hanya menyesuaikan literal yang
  berubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-12: PR #396 — **Pesan galat nama form onboarding `Onboarding.tsx`
  dikaitkan ke input nama lewat `aria-describedby`** — paragraf galat
  `role="alert"` kini ber-`id="onboarding-error"` sebagai atribut pertama
  sebelum `role`/`className`, dan input **1. What should we call you?**
  memasang ekspresi kondisional `aria-describedby` yang menyertakan
  `onboarding-error` sesudah `ids.nameHint` tepat sesudah `aria-invalid`;
  petunjuk selalu diumumkan, galat nama menyusul saat ada, sedangkan galat
  server dan empty-workspace sengaja tidak dikaitkan. Teks/kelas paragraf,
  paragraf petunjuk, label, `type`/`value`/`onChange`/`autoComplete`/
  `required`/`maxLength`/kelas input, `aria-invalid`, kedua fieldset/legend,
  `SubjectChoices`, ketiga tombol, `disabled`/`aria-busy`, status `sr-only`,
  `startEmpty`/`submit`, dan kontrak Michi tetap. Hitungan: `aria-describedby`
  2, `onboarding-error` 2, `ids.nameHint` 3, ` id="` 1, ` id=` 5,
  `id={ids.` 4, `useId` 5, `<form` 1, `<input` 2, `<label` 2, `<button` 3,
  `type="submit"` 1, `type="button"` 2, `aria-busy` 1, `aria-live` 1,
  `disabled=` 3, `aria-pressed` 0. Test baru
  `tests/onboarding-error-description.test.ts`;
  `tests/onboarding-start-status.test.ts` hanya menyesuaikan literal paragraf
  galat dan `aria-describedby` input nama. Tanpa cek smoke baru; penjaga
  baris smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-12: PR #395 — **Pesan galat form konfirmasi hapus akun
  `DeleteAccount.tsx` dikaitkan ke kedua input lewat `aria-describedby`** —
  paragraf galat `role="alert"` kini ber-`id="delete-account-error"` sebagai
  atribut pertama sebelum `role`/`className`, dan input **Your password** serta
  **Type DELETE to confirm** memasang ekspresi kondisional
  `aria-describedby` yang menyertakan `delete-account-error` sesudah
  `ids.hint` tepat sesudah id masing-masing; hint selalu diumumkan, galat
  menyusul saat ada. Teks/kelas paragraf galat dan hint (termasuk tautan
  **How your data is handled**), label, `autoComplete`, `value`/`onChange`,
  kelas input, ketiga tombol, `disabled={busy}`/`aria-busy={busy}`,
  `aria-labelledby={ids.heading}`, `data-testid="delete-account"`, guard
  `LOCAL_OWNER_ID`, handler `submit`, dan status `sr-only` tetap. Hitungan:
  `aria-describedby` 2, `delete-account-error` 3, `ids.hint` 5, ` id="` 1,
  ` id=` 5, `id={ids.` 4, `useId` 5, `<form` 1, `<input` 2, `<label` 2,
  `<button` 3, `type="submit"` 1, `type="button"` 2, `aria-busy` 1,
  `aria-live` 1, `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/delete-account-error-description.test.ts`;
  `tests/delete-account-hint-description.test.ts` menyesuaikan kedua literal
  input + hitungan, dan `tests/delete-account-pending-status.test.ts` serta
  `tests/delete-account-keep-focus.test.ts` ternyata juga mengunci paragraf
  galat sehingga hanya menyesuaikan id barunya. Tanpa cek smoke baru; penjaga
  baris smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-12: PR #394 — **Paragraf penjelas panel "Your account"
  `DeleteAccount.tsx` dikaitkan ke kedua input form konfirmasinya lewat
  `aria-describedby`** — paragraf "Deleting your account removes your
  sign-in and everything in this workspace: learners, concepts, progress,
  quiz results, lessons and the activity log. This cannot be undone." kini
  ber-`id={ids.hint}` sebagai atribut pertama sebelum `className`, dan
  input **Your password** serta **Type DELETE to confirm** memasang
  `aria-describedby={ids.hint}` tepat sesudah `id={ids.password}`/
  `id={ids.confirm}` dan sebelum `type="password"`/`value={confirmText}`;
  `ids.hint` yang sudah dideklarasikan dipakai tanpa `useId`/entri `ids`
  baru. Teks/kelas paragraf, tautan **How your data is handled**, label
  `htmlFor`, `autoComplete`, `value`/`onChange`, kelas kedua input, tombol
  **Delete my account…**/**Delete my account and all data**/**Keep my
  account**, `disabled={busy}`/`aria-busy={busy}`,
  `aria-labelledby={ids.heading}`, `data-testid="delete-account"`, guard
  `LOCAL_OWNER_ID`, handler `submit`, paragraf galat `role="alert"` (tanpa
  id/asosiasi galat baru), status `sr-only`, dan kontrak Michi tetap.
  Hitungan berkas: `aria-describedby` 2, `ids.hint` 3 + satu deklarasi
  `hint: useId()`, `id={ids.` 4, ` id=` 4, `useId` 5, `<form` 1, `<input`
  2, `<label` 2, `<button` 3, `type="submit"` 1, `type="button"` 2,
  `aria-busy` 1, `aria-live` 1, `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/delete-account-hint-description.test.ts` (penjaga statis kelas/
  atribut/urutan/hitungan, tanpa jalur data baru);
  `tests/privacy-explainer-link-focus.test.ts` hanya menyesuaikan literal
  paragraf intro `DeleteAccount`; `tests/delete-account-pending-status.test.ts`
  dan `tests/delete-account-keep-focus.test.ts` tidak diubah. Tanpa cek
  smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (TMPDIR
  `$HOME/.cache/learngraph-ci-tmp-cfe24f`; install 149,7 dtk, typecheck
  58,0 dtk, lint 0 warning, 380,4 dtk tests, build, bundle budget, CSP,
  smoke Playwright + PGlite 720,4 dtk).

- 2026-12-12: PR #393 — **Petunjuk "We will email you a link…" form
  `/forgot-password` dikaitkan ke input email lewat `aria-describedby`** —
  paragraf "We will email you a link to choose a new password." di
  `src/routes/forgot-password.tsx` kini ber-`id="forgot-password-help"`
  sebagai atribut pertama sebelum `className`, dan input email memasang
  `aria-describedby={error ? 'forgot-password-help forgot-password-error' :
  'forgot-password-help'}` — petunjuk selalu diumumkan pembaca layar saat
  masuk field email, pesan galat menyusul saat ada (WCAG 1.3.1/3.3.2); id
  statis tanpa `useId`/state baru. `id="reset-email"`, `type="email"`,
  `className="form-input"`, `value={email}`/`onChange`, `autoComplete="email"`,
  urutan atribut input (`id` → `type` → `className` → `value` → `onChange` →
  `autoComplete` → `aria-describedby`), teks/kelas paragraf, label
  `htmlFor="reset-email"`, paragraf galat `role="alert"
  id="forgot-password-error"`, tombol submit **Send the reset link**,
  status `sr-only`, tautan **Back to sign in**, heading **Reset your
  password**, cabang `!features.passwordReset`/`sent`, dan kontrak Michi
  tidak berubah. Hitungan berkas: `aria-describedby` 1 (tetap satu ekspresi,
  kini memuat dua id), ` id="` 3 (2 lama + 1), `<form` 1, `<input` 1,
  `<label` 1, `<button` 1, `type="submit"` 1, `type="button"` 0, `aria-busy`
  1, `aria-live` 1, `disabled=` 1, `aria-pressed` 0. Test baru
  `tests/forgot-password-help-description.test.ts` (penjaga statis: id
  sebagai atribut pertama & sekali, posisi paragraf di dalam form di atas
  label Email, ekspresi kondisional dengan help sebelum error tanpa
  `undefined`, urutan atribut input, struktur sekitar, hitungan berkas, tanpa
  jalur data baru); `tests/auth-form-error-association.test.ts` hanya
  menyesuaikan literal `aria-describedby` forgot-password (hitungan tetap 1).
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (TMPDIR `$HOME/.cache/learngraph-ci-tmp-gentle-moon`, port 9761/9763).

- 2026-12-11: PR #392 — **Paragraf instruksi halaman "Quiz Questions"
  dikaitkan ke form pertanyaan lewat `aria-describedby`** — paragraf "A
  concept with questions is quiz-checked: learners pass a
  {QUIZ_LENGTH}-question quiz (80% correct) to master and review it, instead
  of marking it as known. Add at least {QUIZ_LENGTH + 1} so a retake can ask
  something new." di `src/routes/admin/questions.tsx` kini ber-`id="quiz-questions-intro"`
  sebagai atribut pertama, dan `<form>` pertanyaan memuat
  `aria-describedby="quiz-questions-intro"` tepat sesudah
  `aria-labelledby={ids.form}` dan sebelum `className`, sehingga pembaca layar
  mendengar aturan kuis saat membuka form **New question**/**Edit question**
  (WCAG 1.3.1/3.3.2). Teks/kelas paragraf beserta template `{QUIZ_LENGTH}`/
  `{QUIZ_LENGTH + 1}`, heading **Quiz Questions** + ikon `ListChecks`, select
  **Concept**, panel **Draft questions with Claude** (`AiQuestionDrafts`),
  field **Question**/**Options — pick the correct one**/**Explanation (shown
  after answering)** beserta label/fieldset/opsi + tombol Remove, tombol
  **Add question**/**Save question**, status simpan/hapus, empty state, daftar
  pertanyaan, dan kontrak Michi tidak berubah. Hitungan berkas: `aria-describedby`
  1, ` id="` 1, ` id=` 5, `aria-labelledby` 1, `<form` 1, `<input` 3,
  `<textarea` 2, `<select` 1, `<label` 4, `<button` 7, `type="submit"` 1,
  `type="button"` 6, `aria-busy` 2, `aria-live` 3, `disabled=` 5,
  `aria-pressed` 0. Test baru `tests/questions-intro-description.test.ts`
  (penjaga statis kelas/posisi atribut, copy, struktur form, hitungan, tanpa
  jalur data baru); `tests/question-save-status.test.ts` tidak diubah dan tetap
  hijau. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-11: PR #391 — **Paragraf instruksi halaman "Lesson Content"
  dikaitkan ke form item lewat `aria-describedby`** — paragraf "What
  learners read and practise on a concept’s lesson page. Text supports blank
  lines between paragraphs, “- ” for bullet points, **bold** and `code`.
  Links must start with https://." di `src/routes/admin/content.tsx` kini
  ber-`id="lesson-content-intro"` sebagai atribut pertama, dan `<form>` item
  memuat `aria-describedby="lesson-content-intro"` tepat sesudah
  `aria-labelledby={ids.form}` dan sebelum `className`, sehingga pembaca layar
  mendengar aturan format teks saat masuk form **New item**/**Edit item**
  (WCAG 1.3.1/3.3.2). Teks/kelas paragraf, heading + ikon `FileText`, select
  **Concept** + tautan **Open the lesson page**, field
  **Type**/**Title**/**Address (https://…)**/**Note (optional)**/**Task**/
  **Text**/**Solution**/**Minutes**/**Order**/**Source** beserta
  `id={ids.*}`/label, tombol **Save item**/**Cancel**, status simpan/hapus,
  empty state, daftar materi, dan kontrak Michi tidak berubah; tanpa
  `useId`/id/state/handler baru. Hitungan berkas: `aria-describedby` 1,
  ` id="` 1, ` id=` 11, `aria-labelledby` 1, `<form` 1, `<input` 5,
  `<textarea` 2, `<select` 2, `<label` 9, `<button` 5, `type="submit"` 1,
  `type="button"` 4, `aria-busy` 2, `aria-live` 3, `disabled=` 4,
  `aria-pressed` 0. Test baru `tests/content-intro-description.test.ts`
  (penjaga statis); `tests/content-save-status.test.ts` tidak diubah. Tanpa
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-11: PR #390 — **Paragraf instruksi halaman "Curriculum Import"
  dikaitkan ke form draf lewat `aria-describedby`** — paragraf "Describe a
  course; Claude drafts its concepts and prerequisites. You review every one,
  and only what you keep is saved. Existing concepts are never changed." di
  `src/routes/admin/curriculum.tsx` kini ber-`id="curriculum-intro"` sebagai
  atribut pertama, dan `<form>` draf memuat
  `aria-describedby="curriculum-intro"` tepat sesudah `noValidate` dan sebelum
  tag ditutup, sehingga pembaca layar mendengar aturan tinjau-simpan saat
  masuk form (WCAG 1.3.1/3.3.2). Teks/kelas paragraf, heading + ikon `Wand2`,
  checkbox **Let Claude draft …**, notice/galat, field **Subject**/**Anthropic
  API key**/**Course description or syllabus**/file PDF beserta
  `id={ids.*}`/label, tombol **Draft with Claude**, status **Drafting your
  curriculum…**, section **Review the draft**, tombol **Save what I kept**, dan
  kontrak Michi tidak berubah; tanpa `useId`/id/state/handler baru. Hitungan
  berkas: `aria-describedby` 1, ` id="` 1, ` id=` 5, `<form` 1, `<input` 6,
  `<textarea` 1, `<label` 7, `<button` 2, `type="submit"` 1, `type="button"`
  1, `aria-busy` 2, `aria-live` 3, `disabled=` 3, `aria-pressed` 0. Test baru
  `tests/curriculum-intro-description.test.ts` (penjaga statis);
  `tests/curriculum-draft-status.test.ts` tidak diubah. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-11: PR #389 — **Penjelasan panel "Draft questions with Claude"
  dikaitkan ke input Anthropic API key lewat `aria-describedby`** — paragraf
  "Uses your own Anthropic API key. Nothing is added to the bank until you
  approve it." di `src/components/AiQuestionDrafts.tsx` (dipakai
  `/admin/questions`) kini ber-`id="ai-drafts-key-hint"` sebagai atribut
  pertama, dan input **Anthropic API key** memuat
  `aria-describedby="ai-drafts-key-hint"` tepat sesudah `id={ids.key}` dan
  sebelum `type="password"`, sehingga pembaca layar mendengar penjelasan
  kunci-pribadi/persetujuan draf saat fokus masuk ke field kunci (WCAG
  1.3.1/3.3.2). Teks/kelas paragraf, heading + ikon `Sparkles`,
  `type`/`autoComplete`/`value`/`onChange`/`placeholder`/kelas input, label
  `htmlFor={ids.key}`, select **Kind** (`ids.kind`) beserta opsinya, tombol
  **Draft 4 questions**, tombol per-draf **Approve**/**Edit first**/**Discard**,
  wadah draf `aria-live="polite"`, kedua status `role="status"`, banner
  `role="alert"`, `aria-label="Draft questions with Claude"`,
  `data-testid="ai-question-drafts"`, dan kontrak Michi tidak berubah; tanpa
  `useId`/id/state/handler baru. Hitungan berkas: `aria-describedby` 1,
  ` id="` 1, `ids.key` 2, `ids.kind` 2, `<input` 1, `id={ids.key}` 1,
  `<select` 1, `<button` 4, `type="submit"` 0, `type="button"` 4,
  `aria-busy` 3, `aria-live` 3, `disabled=` 3, `aria-pressed` 0. Test baru
  `tests/ai-question-drafts-key-hint-description.test.ts` (penjaga statis);
  tiga test `ai-question-drafts-*` lama tidak mengunci paragraf intro ini dan
  tidak diubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (TMPDIR `$HOME/.cache/learngraph-ci-tmp-glowing-eagle`; port preview
  default 8083 dipakai sesi lain sehingga CI memilih 40655 otomatis; install,
  typecheck, lint 0 warning, tests, build, bundle budget, CSP produksi, smoke
  Playwright + PGlite).

- 2026-12-11: PR #386 — **Penjelasan panel "Connect an AI assistant"
  dikaitkan ke input Key name lewat `aria-describedby`** — paragraf penjelas
  "A key lets an assistant or tool you trust <strong>read</strong> the same
  brief … you can revoke it at any time." di `src/components/ApiAccess.tsx`
  (dipakai `/profile`) kini ber-`id="api-access-hint"` sebagai atribut
  pertama, dan input **Key name** memuat
  `aria-describedby="api-access-hint"` tepat sesudah `id={ids.name}` dan
  sebelum `value={name}`, sehingga pembaca layar mendengar penjelasan izin
  baca-saja/privasi saat fokus masuk ke field nama kunci (WCAG
  1.3.1/3.3.2). Teks/kelas paragraf, `<strong>read</strong>`, tautan **How
  your data is handled** beserta kelas fokusnya,
  `value`/`maxLength={100}`/`onChange`/`placeholder`/kelas input, label
  `htmlFor={ids.name}`, tombol **Create a read-only key**, blok kunci baru
  (`ids.secret`, `data-testid="new-api-key"`), tombol **Copy**/**Revoke**,
  daftar `aria-label="Your API keys"`, status `role="status"`, banner
  `role="alert"`, dan kontrak Michi tidak berubah; tanpa
  `useId`/id/state/handler baru. Hitungan berkas: `aria-describedby` 1,
  ` id="` 1, `ids.name` 2, `<input` 2, `id={ids.name}` 1, `<button` 3,
  `type="submit"` 1, `type="button"` 2, `aria-busy` 2, `aria-live` 2,
  `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/api-access-key-name-description.test.ts` (penjaga statis);
  `tests/privacy-explainer-link-focus.test.ts` hanya menyesuaikan penjaga
  paragraf intro menjadi literal per-panel (ApiAccess kini ber-id,
  DeleteAccount tetap polos) tanpa melonggarkan penjaga lain. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (TMPDIR
  `$HOME/.cache/learngraph-ci-tmp-happy-orchid`; `CI_PORT=9861
  CI_PREVIEW_PORT=9863`; run pertama gagal hanya karena test penjaga lama
  `privacy-explainer-link-focus` mengunci literal paragraf intro —
  disesuaikan, bukan masalah kode produk). Catatan lingkungan: nama branch
  sederhana sudah dipakai worktree sesi paralel lain, jadi branch ini memakai
  suffix `-happy-orchid`.

- 2026-12-11: PR #385 — **Petunjuk panel chat "Ask an AI tutor" dikaitkan ke
  input API key lewat `aria-describedby`** — paragraf penjelas biaya/
  penyimpanan di `src/components/TutorContext.tsx` kini ber-`id="tutor-api-key-hint"`
  sebagai atribut pertama, dan input **Anthropic API key** memuat
  `aria-describedby="tutor-api-key-hint"` tepat sesudah `id={ids.key}` dan
  sebelum `type="password"`, sehingga pembaca layar mendengar penjelasan panel
  saat fokus masuk ke field kunci (WCAG 1.3.1/3.3.2). Teks/kelas paragraf,
  `type`/`autoComplete`/`value`/`onChange`/`placeholder`/kelas input, label
  `htmlFor={ids.key}`, referensi `aria-describedby={ids.hint}` pada input
  **Your question** (PR #379) beserta paragraf hint, kedua checkbox, tombol
  **Ask Claude**, grup penilaian, `role="status"`/`role="alert"`, `ids.chat`,
  dan kontrak Michi tidak berubah; tanpa `useId`/id/state/handler baru.
  Hitungan berkas: `aria-describedby` 2, ` id="` 1, `ids.hint` 2, `ids.key` 2,
  `useId` 7, `<input` 4, `id={ids.key}` 1, `<button` 5, `type="submit"` 1,
  `type="button"` 4, `aria-busy` 2, `aria-live` 4, `disabled=` 2,
  `aria-pressed` 0. Test baru `tests/tutor-context-key-hint-description.test.ts`;
  `tests/tutor-context-hint-description.test.ts` hanya menyesuaikan hitungan
  `aria-describedby` 1 → 2. Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-11: PR #379 — **Petunjuk panel "Ask an AI tutor" dikaitkan ke input
  pertanyaan lewat `aria-describedby`** — input **Your question**
  `src/components/TutorContext.tsx` kini memuat `aria-describedby={ids.hint}`
  tepat sesudah `id={ids.query}` dan sebelum `value={query}`, merujuk paragraf
  penjelas/privasi ("LearnGraph prepares a short brief … nothing is sent from
  here.") yang sudah ber-`id={ids.hint}`, memakai `useId` yang ada (tanpa
  id/`useId` baru). `value`/`maxLength={1000}`/`onChange`/`placeholder`/kelas
  input, label `htmlFor={ids.query}`, teks hint, form `onSubmit={prepare}`,
  tombol **Prepare the context**/**Copy context for AI tutor**, textarea brief,
  panel chat (**Ask Claude**, input key, dua checkbox, grup penilaian,
  `role="status"`/`role="alert"`, `ids.key`/`ids.chat`) tetap; tanpa
  `aria-labelledby`/`aria-invalid`/`role`/`aria-live`/state/handler baru.
  Hitungan berkas: `aria-describedby` 1, `ids.hint` 2, `useId` 7, `<input` 4,
  `<button` 5, `type="submit"` 1, `type="button"` 4, `aria-busy` 2, `aria-live`
  4, `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/tutor-context-hint-description.test.ts` (penjaga statis). Tanpa cek
  smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (TMPDIR
  `$HOME/.cache/learngraph-ci-tmp-cfe24f`; `CI_PORT=9751`,
  `CI_PREVIEW_PORT=9753`; 408 tests, lint 0 warning).

- 2026-12-10: PR #378 — **Petunjuk ambang lulus kuis `ConceptQuiz` dikaitkan ke
  form kuisnya lewat `aria-describedby`** — paragraf "Get {…} of {…} right to
  pass. Your answers are checked on the server." di
  `src/components/ConceptQuiz.tsx` kini ber-`id="concept-quiz-hint"` sebagai
  atribut pertama, dan `<form onSubmit={submit} noValidate>` merujuknya dengan
  `aria-describedby="concept-quiz-hint"` tepat sesudah `noValidate` (id statis
  cukup karena satu kuis dirender pada satu waktu; tanpa `useId` baru). Copy
  ambang + ekspresi `Math.ceil(quiz.questions.length * 0.8)`, judul
  `<h4 id={ids.heading} ref={headingRef} tabIndex={-1}>`, status **Preparing
  questions…**, fieldset/legend/opsi radio, tombol **Check my answers**/**Not
  now**/**Done**, live region `role="status"`, banner galat `role="alert"`,
  cabang `result`/`resultRef`, dan handler `submit`/`onCancel`/`onFinished`
  tetap; form tanpa `aria-labelledby`/`aria-invalid`/`role` baru. Hitungan
  berkas: `aria-describedby` 1, ` id="` 1, `<form` 1, `id={ids.` 2, `<button`
  3, `type="submit"` 1, `type="button"` 2, `aria-busy` 1, `aria-live` 1,
  `disabled=` 2, `aria-pressed` 0, `useId` 3. Test baru
  `tests/concept-quiz-hint-description.test.ts` (penjaga statis);
  `tests/concept-quiz-pending-status.test.ts` hanya menyesuaikan literal tag
  `<form>` pembuka. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f`; `CI_PORT=9861
  CI_PREVIEW_PORT=9863`; install 214s, typecheck 83s, lint 0 warning, tests
  378s, build, bundle budget, CSP, smoke 876s). Catatan lingkungan: isi
  kode/test diambil dari perubahan belum ter-commit di worktree `nimble-canyon`
  (branch `feat/concept-quiz-hint-description`) yang sesi sebelumnya terputus,
  tanpa mengubah logika.

- 2026-12-10: PR #376 — **`aria-describedby` penjelasan blok "Check yourself"
  `/learn/$conceptId`** — blok itu merender dua paragraf penjelas tanpa `id`
  ("Pass a short quiz to mark …" di atas **Take the quick quiz**, dan "This
  concept has no quiz yet…" di atas **I've got it**/**Still learning**),
  sehingga pembaca layar yang menekan Tab langsung ke tombol tidak mendengar
  penjelasannya. Kedua paragraf kini ber-`id` statis sebagai atribut pertama
  (`lesson-quiz-hint`/`lesson-self-report-hint`), dan ketiga tombol memuat
  `aria-describedby` yang cocok — quiz tepat sesudah `type="button"` sebelum
  `onClick`, kedua tombol laporan diri tepat sesudah `aria-busy={busy}` sebelum
  `className`; `ref`, handler, `type`, `disabled`, kelas persis, label, ikon,
  section/heading, live region, banner **Try again**, tombol **Show/Hide the
  solution**, fieldset **Show first**, dan kontrak Michi tetap. Hitungan:
  `aria-describedby` 4, ` id="` 5, `id="lesson` 7, ` id=` 8, `<button` 5,
  `type="button"` 5, `type="submit"` 0, `aria-busy` 2, `aria-live` 2,
  `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/learn-check-yourself-hint-description.test.ts`;
  `tests/learn-format-hint-description.test.ts` hanya menyesuaikan hitungan
  `aria-describedby` 1 → 4, ` id="` 3 → 5, ` id=` 6 → 8. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-10: PR #375 — **`aria-describedby` dua petunjuk field form Create
  prerequisite `/data-entry`** — form **Add Prerequisite Edge** di
  `src/routes/data-entry.tsx` merender select **From (Prerequisite)** dan **To
  (Dependent)** yang masing-masing diikuti paragraf petunjuk terlihat ("The
  concept that should be learned FIRST" / "The concept that requires the
  prerequisite") tanpa `id` dan tanpa rujukan, sehingga pembaca layar yang
  masuk select hanya mendengar label + opsi. Kedua paragraf kini ber-`id`
  statis sebagai atribut pertama (`data-entry-prereq-from-hint`/
  `data-entry-prereq-to-hint`), dan kedua select memuat `aria-describedby`
  yang cocok tepat sesudah `id` dan sebelum `required`; `required`/`value`/
  `onChange`/kelas `form-input`, label `htmlFor`, teks petunjuk, blok "leads
  to", fieldset **Strength**, field **Reason**, tombol submit, dan copy tetap,
  tanpa `aria-invalid`/`aria-labelledby`/`role`/state baru. Test baru
  `tests/data-entry-prerequisite-hint-description.test.ts`; lima test
  menyesuaikan `\bid=` 36 → 38, `tests/data-entry-psychometric-score-label`
  juga `id="data-entry-` 32 → 34, `tests/data-entry-state-mastery-range-
  description` juga `id="` 32 → 34, tiga test menyesuaikan `aria-describedby`
  2 → 4, dan `tests/data-entry-form-labels` mengecualikan kedua id petunjuk
  dari daftar id kontrol. Hitungan: `aria-describedby` 4, `\bid=` 38,
  `id="data-entry-prereq` 5, `id="data-entry-` 34, `<select` 13, `htmlFor` 27.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (percobaan pertama
  gagal hanya di smoke karena `net::ERR_NAME_NOT_RESOLVED` aset eksternal
  `framerusercontent.com`; ulang penuh hijau).

- 2026-12-10: PR #374 — **Fokus keyboard pada tiga kartu opsi Strength form
  "New Prerequisite" `/admin/prerequisites`** — template `<label
  key={option.value}>` (~291) di `src/routes/admin/prerequisites.tsx`
  membungkus radio `className="sr-only"` dan memakai `cn(...)` tanpa
  `focus-within`, sehingga pengguna keyboard tidak melihat indikator fokus
  sama sekali. Kini `cn(...)` mengakhiri argumennya dengan
  `'focus-within:ring-2 focus-within:ring-primary',` sesudah kondisional warna
  (cabang fallback `'bg-transparent border-border hover:bg-muted/50'` diberi
  koma penutup), tanpa menghapus/mengurutkan ulang kelas dasar atau kedua
  cabang warna. Kelas dasar `flex items-center gap-2 px-4 py-2 rounded-xl
  border cursor-pointer transition-all`, cabang `option.color`/fallback, radio
  beserta `name="strength"`/`value`/`checked`/`onChange`/`className="sr-only"`,
  `<span className="text-sm font-medium">{option.label}</span>`,
  `<fieldset>`/`<legend>`/pembungkus `flex gap-4`, label/select From/To, input
  Reason, blok ringkasan, dan tombol **Create**/**Cancel** tetap. Hitungan
  berkas: `focus-within` 2 okurensi (satu pasangan), `focus-visible` 14,
  `<label` 4, `<input` 2, `type="radio"` 1, `className="sr-only"` 4,
  `className={cn(` 2. Test baru `tests/admin-prerequisites-strength-focus.test.ts`
  (penjaga statis); `tests/admin-prerequisites-strength-group-label.test.ts`
  hanya menambah penjaga pasangan `focus-within`. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-10: PR #373 — **Fokus keyboard pada slider Mastery Level form
  `/data-entry`** — slider `type="range"` (~1758) di `src/routes/data-entry.tsx`
  kini mengakhiri `cn(...)` dengan baris string
  `'focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-primary',` sesudah ekspresi kondisional warna (cabang
  terakhir `accent-red-500` diberi koma penutup), jadi pengguna keyboard
  melihat cincin fokus saat menekan Tab dari label ke slider. `'w-full'` dan
  ketiga cabang `accent-emerald-500`/`accent-amber-500`/`accent-red-500` tetap
  berurutan; `id="data-entry-state-mastery"`,
  `aria-describedby="data-entry-state-mastery-hints"`, `type`/`min`/`max`/
  `value`/`onChange`, label + persentase + kata status
  **Mastered**/**Partial**/**Gap**, teks `0 (No knowledge)`/`100 (Full
  mastery)`, dan baris hint ber-`id` tetap; tanpa atribut/`aria-*`/state baru.
  Hitungan berkas: `focus-visible` 44 (41 lama + 3 baru), `<input` 13,
  `type="range"` 4, `htmlFor` 27, `aria-label=` 5, `aria-describedby` 2,
  `className={cn(` 9. Test baru
  `tests/data-entry-state-mastery-slider-focus.test.ts` (penjaga statis baris
  fokus sebagai argumen terakhir `cn(...)`, kelas dasar + tiga cabang warna,
  wiring/label/hints, tanpa atribut baru, tiga slider konsep tetap, hitungan,
  tanpa jalur data baru); sembilan test hanya menyesuaikan hitungan
  `focus-visible` 41 → 44 (`data-entry-button-focus`,
  `data-entry-concept-slider-focus`, `data-entry-motion-button-focus`,
  `data-entry-psychometric-accordion-a11y`,
  `data-entry-psychometric-accordion-controls`,
  `data-entry-psychometric-clear-scores`,
  `data-entry-state-mastery-range-description`,
  `data-entry-strength-group-label`, `remaining-link-focus`), dan
  `tests/data-entry-concept-slider-focus.test.ts` juga mengganti penjaga
  "Mastery Level tidak tersentuh" dengan penjaga baris fokus `cn(...)`-nya.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; 421 test, lint 0 warning, smoke
  Playwright + PGlite).

- 2026-12-10: PR #372 — **Fokus keyboard pada slider Mastery Level form
  `/admin/states`** — slider `type="range"` (~393) di
  `src/routes/admin/states.tsx` kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-primary` (kelas dasar `w-full h-2 bg-muted rounded-lg
  appearance-none cursor-pointer accent-amber-500` tidak dihapus/diurutkan
  ulang), jadi pengguna keyboard melihat cincin fokus saat menekan Tab dari
  label ke slider. `type`/`min`/`max`/`value`/`onChange`/`aria-label`/
  `aria-describedby`, label + badge mastery, dan teks `0% (No Knowledge)`/
  `100% (Mastered)` tetap; tanpa atribut/`aria-*`/state baru. Hitungan
  berkas: `focus-visible` 17 (14 lama + 3 baru), `<input` 1, `type="range"`
  1, `htmlFor` 5, `aria-label=` 4. Test baru
  `tests/admin-states-mastery-slider-focus.test.ts` (penjaga statis kelas
  persis + urutan, perilaku, label/hints, hitungan, tanpa jalur data baru);
  hitungan `focus-visible` 14 → 17 disesuaikan di empat test dan literal
  kelas persis slider diperbarui (tetap ketat) di
  `tests/admin-states-mastery-range-description.test.ts` serta
  `tests/admin-states-range-slider-labels.test.ts`. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-10: PR #371 — **Fokus keyboard pada tiga slider form konsep
  `/data-entry`** — slider **Difficulty** (~1340), **Cognitive Load** (~1356),
  dan **Abstractness** (~1372) di `src/routes/data-entry.tsx` kini mengakhiri
  kelas literalnya dengan `focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-primary` (kelas dasar `w-full accent-purple-500` tidak
  dihapus/diurutkan ulang), jadi pengguna keyboard melihat cincin fokus saat
  menekan Tab dari label ke slider. `id`/`type`/`min`/`max`/`step`/`value`/
  `onChange`, sibling `<label htmlFor>`, dan nilai teks tetap; tanpa
  `aria-*`/`tabIndex`/state baru. Slider **Mastery Level** `/data-entry` (kelas
  `cn(...)`) dan slider `/admin/states` tidak disentuh. Hitungan berkas:
  `focus-visible` 41 (32 lama + 9 baru), `<input` 13, `type="range"` 4,
  `htmlFor` 27, `aria-label=` 5. Test baru
  `tests/data-entry-concept-slider-focus.test.ts` (penjaga statis kelas persis +
  urutan, perilaku, label sekitar, Mastery Level tak tersentuh, hitungan, tanpa
  jalur data baru); tujuh test hanya menyesuaikan hitungan `focus-visible`
  32 → 41: `tests/data-entry-button-focus.test.ts`,
  `tests/data-entry-motion-button-focus.test.ts`,
  `tests/data-entry-psychometric-accordion-a11y.test.ts`,
  `tests/data-entry-psychometric-accordion-controls.test.ts`,
  `tests/data-entry-psychometric-clear-scores.test.ts`,
  `tests/data-entry-state-mastery-range-description.test.ts`, dan
  `tests/data-entry-strength-group-label.test.ts`, dan
  `tests/remaining-link-focus.test.ts`. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-10: PR #369 — **Fokus keyboard pada tiga slider form konsep
  `/admin/concepts`** — slider **Difficulty** (~396), **Cognitive Load**
  (~416), dan **Abstractness** (~436) di `src/routes/admin/concepts.tsx` kini
  mengakhiri kelas literalnya dengan `focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-primary` (kelas dasar
  `w-full accent-emerald-500` tidak dihapus/diurutkan ulang), jadi pengguna
  keyboard melihat cincin fokus saat menekan Tab dari label ke slider.
  `aria-label` (PR #298), label terlihat beserta nilai teks, `type`/`min`/
  `max`/`value`/`onChange` (parseInt, atau parseInt/100 untuk load/abstractness),
  grid, form, dan copy tetap; tanpa `id`/`htmlFor`/`aria-describedby`/`aria-*`/
  state baru; tiga slider form konsep `/data-entry` dan slider `/admin/states`
  tidak disentuh. Hitungan berkas: `focus-visible` 25 (16 lama + 9 baru),
  `<input` 7, `type="range"` 3, `aria-label=` 7. Test baru
  `tests/admin-concepts-slider-focus.test.ts` (penjaga statis kelas persis +
  urutan, perilaku, label sekitar, hitungan, tanpa jalur data baru);
  `tests/admin-concepts-slider-labels.test.ts` hanya menyesuaikan literal
  kelas ketiga slider, dan `tests/admin-concepts-button-focus.test.ts`,
  `tests/admin-concepts-domain-filter-label.test.ts`,
  `tests/admin-concepts-icon-aria-hidden.test.ts`, serta
  `tests/admin-concepts-icon-button-aria.test.ts` hanya menyesuaikan hitungan
  `focus-visible` 16 → 25. Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge. Catatan lingkungan: percobaan CI pertama gagal hanya di
  smoke pada cek "example data refresh has no page errors" dengan empat
  `net::ERR_NAME_NOT_RESOLVED` saat memuat gambar dekoratif
  `framerusercontent.com` (bukan kode; DNS sempat gagal); mengulang gerbang
  utuh dengan port baru hijau.

- 2026-12-10: PR #368 — **Fokus keyboard pada slider skor panel Domain Scores
  by Category `/admin/psychometrics`** — satu `<input type="range">` per domain
  di `src/routes/admin/psychometrics.tsx` kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
  (kelas dasar `flex-1 h-2 bg-muted … accent-pink-500`, `type`/`min`/`max`/
  `value`/`onChange`, `aria-label`, `aria-describedby`, baris skor, metadata,
  dan akordeon tetap; tanpa atribut/state baru). Hitungan berkas:
  `focus-visible` 13 (10 + 3), `<input` 1, `type="range"` 1, `aria-label=` 3,
  `aria-describedby` 1. Test baru
  `tests/admin-psychometrics-slider-focus.test.ts`; enam test psikometrik lain
  hanya menyesuaikan literal kelas slider atau hitungan `focus-visible` 10 → 13.
  Tanpa cek smoke baru (penjaga baris smoke 2758 tetap). Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-10: PR #367 — **Fokus keyboard pada tiga slider `/profile`** —
  slider **skor domain** biru, **keyakinan** amber, dan **subscale** ungu di
  `src/routes/profile.tsx` kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`
  (kelas dasar/thumb/`style` gradien, `aria-label`/`aria-describedby`, nilai,
  handler, cabang baca-saja, dan deskripsi subscale tetap; tanpa atribut/state
  baru). Hitungan berkas: `focus-visible` 60 (51 + 9), `<input` 3,
  `type="range"` 3, `aria-describedby` 3, `aria-label=` 7. Test baru
  `tests/profile-slider-focus.test.ts`; delapan test lain yang mengunci
  hitungan berkas hanya menyesuaikan `focus-visible` 51 → 60. Tanpa cek smoke
  baru (penjaga 2758 tetap).
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge.

- 2026-12-10: PR #366 — **Fokus keyboard pada dua field form praktik
  `/japanese`** — input **Menit belajar nyata** (~403) dan textarea **Bukti
  dan catatan** (~415) di `src/routes/japanese.tsx` kini mengakhiri kelas
  literalnya dengan `focus:outline-none focus-visible:ring-2
  focus-visible:ring-primary`, jadi pengguna keyboard melihat cincin fokus
  saat menekan Tab ke field yang sebelumnya hanya memakai cincin bawaan
  browser (keduanya sudah dibungkus `<label>`, dan `src/styles.css` tidak
  punya aturan global untuk input/textarea polos). Kelas lama
  (`mx-3 rounded border border-border bg-background p-2` pada input;
  `mt-2 block w-full rounded-xl border border-border bg-background p-3` pada
  textarea) dipertahankan dan tidak diurutkan ulang; `<label>` pembungkus,
  `type="number"`/`min`/`max`/`required`/`value`/`onChange` input,
  `required`/`minLength`/`maxLength`/`value`/`onChange` textarea, tombol
  **Simpan praktik** (`className={button + ' mt-3'}`, `disabled={busy}`,
  `aria-busy={savingPractice}`), status **Menyimpan praktik…**, handler form,
  dan copy tetap; tanpa `id`/`htmlFor`/`aria-*`/state baru; kedua konstanta
  `button`/`outline` (PR #226) tetap. Hitungan berkas: `focus-visible` 10
  (6 lama + 4 baru; tiap field menambah dua utilitas `focus-visible`), `<label`
  3, `<input` 2, `<textarea` 1, `type="number"` 1, `className={outline}` 7,
  `aria-busy` 5, `aria-live` 4, `disabled=` 5. Test baru
  `tests/japanese-practice-field-focus.test.ts` (penjaga statis kelas persis +
  urutan atribut, label/atribut perilaku, tombol/status, konstanta fokus lama,
  hitungan berkas, tanpa jalur data baru);
  `tests/japanese-button-focus.test.ts`,
  `tests/japanese-quiz-option-focus.test.ts`, dan
  `tests/japanese-michi-review-link-focus.test.ts` hanya menyesuaikan hitungan
  `focus-visible` 6 → 10. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge.

- 2026-12-10: PR #365 — **Fokus keyboard pada pilihan jawaban kuis `/japanese`**
  — label kartu setiap opsi (~258) di `src/routes/japanese.tsx` kini
  mengakhiri kelas literalnya dengan `focus-within:ring-2
  focus-within:ring-primary` tanpa menghapus/mengurutkan ulang
  `cursor-pointer rounded-xl border border-border p-3`, jadi pengguna keyboard
  yang menekan Tab ke opsi melihat cincin fokus yang jelas (sebelumnya hanya
  cincin bawaan browser yang tipis). `<fieldset>`/`<legend>`,
  `q.options.map`, radio beserta `type="radio"`/`name={q.id}`/`value={o}`/
  `checked`/`onChange`/`required`/`className="mr-2"`, teks opsi `{o}`, tombol
  **Nilai jawaban**/**Tutup tanpa menilai**, status, dan copy tetap; tanpa
  `type`/`aria-*`/`tabIndex`/`useId`/live region baru. Konstanta
  `button`/`outline` (PR #226) dan `focus-visible` 6 tidak berubah. Hitungan
  berkas: `focus-within:ring-2` 1, `focus-visible` 6, `<label` 3, `<input` 2,
  `type="radio"` 1, `<fieldset` 1, `<legend` 1, `cursor-pointer` 1,
  `className={outline}` 7, `aria-busy` 5, `aria-live` 4, `disabled=` 5. Test
  baru `tests/japanese-quiz-option-focus.test.ts` (penjaga statis kelas persis,
  urutan atribut radio, struktur fieldset/legend, hitungan, tanpa jalur data
  baru); test Japanese lama tidak diubah dan tetap hijau. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-10: PR #364 — **Petunjuk blok "Show first" halaman pelajaran
  `/learn/$conceptId` dikaitkan ke fieldset lewat `aria-describedby`** —
  paragraf petunjuk (~330) kini diawali `id="lesson-format-hint"` sebagai
  atribut pertama sebelum `className`, dan `<fieldset className="mt-6"
  data-testid="format-choice">` (~308) memasang
  `aria-describedby="lesson-format-hint"` tepat sesudah
  `data-testid="format-choice"` dan sebelum `>`, jadi pembaca layar yang masuk
  grup radio mendengar penjelasan ("Pick the order that works for you…" /
  "Suggested from your profile…" / "Your choice, saved for every lesson.")
  setelah legend **Show first** (WCAG 1.3.1/3.3.2). Id statis dipakai karena
  halaman hanya merender satu blok format — tanpa `useId` baru. `<legend>`,
  label ketiga radio, `FORMAT_PREFERENCES`/`FORMAT_LABELS`, `name={ids.format}`,
  `checked`/`onChange`, kelas `cn(...)` label beserta `focus-within`, handler
  `chooseFormat`, ketiga cabang teks petunjuk, banner galat, laporan diri,
  tombol, dan atribut lain tidak berubah; tidak ada
  `aria-labelledby`/`role`/id radio/live region baru; kontrak Michi
  `src/components/michi/` tidak disentuh. Hitungan berkas sesudah:
  `aria-describedby` 1, `lesson-format-hint` 2 (paragraf + fieldset), `id="`
  3, ` id=` 6, `id={` 3, `<fieldset` 1, `<legend` 1, `data-testid` 5,
  `aria-label=` 2, `<button` 5, `type="button"` 5, `aria-busy` 2, `aria-live`
  2, `disabled=` 2, `aria-pressed` 0, `useId` 4 (import + tiga pemanggilan).
  Test baru `tests/learn-format-hint-description.test.ts` (penjaga statis:
  paragraf memuat id persis sebagai atribut pertama dan sekali, fieldset
  memuat `aria-describedby` yang cocok tepat sesudah `data-testid` dan sebelum
  tag ditutup, legend/label radio/`name`/`checked`/`onChange`/tiga cabang
  petunjuk utuh, radio tidak mendapat id/`aria-labelledby`/`role`, hitungan
  berkas, serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi).
  Tidak ada cek smoke baru (smoke tidak masuk blok format lewat Tab); penjaga
  baris smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-09: PR #361 — **Deskripsi subscale `/profile` dikaitkan ke slider
  lewat `aria-describedby`** — paragraf deskripsi per subscale di blok
  **Parts** `src/routes/profile.tsx` (~2022) kini diawali
  ``id={`profile-subscale-desc-${domain.id}-${subscale.id}`}`` sebagai atribut
  pertama, dan slider subscale ungu memasang
  ``aria-describedby={subscale.description ? `profile-subscale-desc-${domain.id}-${subscale.id}` : undefined}``
  tepat sesudah ``aria-label={`${subscale.label} in ${domain.name}`}`` dan
  sebelum `className`, jadi pembaca layar mendengar penjelasan setelah nama
  slider hanya saat deskripsi benar-benar dirender (WCAG 1.3.1/3.3.2). Id dan
  rujukannya dibangun dari `domain.id`/`subscale.id` yang sama, tanpa `useId`
  baru. `type`/`min`/`max`/`value`/`onChange`/`aria-label`/`className`/`style`
  ketiga slider, label/deskripsi subscale, kedelapan field psikometrik,
  heading/copy, handler `setEditedScores`, rujukan skala ujung slider
  skor/keyakinan, dan `data-testid` tidak berubah; slider tetap tanpa
  `id`/`aria-labelledby`/`role`/`name`/`tabIndex` baru; kontrak Michi
  `src/components/michi/` tidak disentuh. Hitungan berkas sesudah:
  `aria-describedby` 3, template
  `profile-subscale-desc-${domain.id}-${subscale.id}` 2 (paragraf + slider),
  `profile-domain-score-hints` 2, `profile-domain-confidence-hints` 2,
  `id={` 8, ` id=` 8, `aria-label=` 7, `<input` 3, `type="range"` 3, `htmlFor`
  1, `useId` 3, `focus-visible` 51, `aria-busy` 6, `aria-live` 3, `disabled=`
  9. Test baru `tests/profile-subscale-description.test.ts` (penjaga statis:
  paragraf memuat id template persis sebagai atribut pertama dan sekali,
  slider subscale memuat `aria-describedby` kondisional yang cocok tepat
  sesudah `aria-label` dan sebelum `className` sekali, label subscale serta
  dua kondisi `subscale.description && (`/`{subscale.description}` utuh,
  perilaku `type`/`min`/`max`/`value`/`onChange`/`aria-label`/kelas utuh,
  slider skor/keyakinan tetap memakai rujukan skala ujung masing-masing dan
  tidak mendapat id baru, hitungan berkas, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/profile-domain-score-hints-description.test.ts` menyesuaikan hitungan
  `aria-describedby` 2→3 dan `id={`/` id=` 7→8 serta mengganti penjaga
  "subscale tanpa rujukan" menjadi pasangan kondisional baru;
  `tests/profile-range-slider-labels.test.ts` mengizinkan `aria-describedby`
  pada ketiga slider (tetap menolak `id=` pada slider) dan menjaga urutan
  `aria-label` → `aria-describedby` → `className`; test profile lain tidak
  diubah. Tidak ada cek smoke baru (smoke tidak membuka editor skor
  `/profile`); penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`, `CI_PORT=9761
  CI_PREVIEW_PORT=9763`; lint 0 warning, smoke Playwright + PGlite).

- 2026-12-09: PR #358 — **Skala ujung slider skor dan keyakinan `/profile`
  dikaitkan ke slider lewat `aria-describedby`** — baris skor (~1932) kini
  diawali ``id={`profile-domain-score-hints-${domain.id}`}`` dan baris
  keyakinan (~1993) diawali
  ``id={`profile-domain-confidence-hints-${domain.id}`}`` sebagai atribut
  pertama, lalu slider skor (~1883) dan keyakinan (~1953) memasang
  `aria-describedby` yang cocok tepat sesudah `aria-label` dan sebelum
  `className`, sehingga pembaca layar mengumumkan ketiga span ujung skala
  setelah nama slider (id dan rujukan dibangun dari `domain.id` yang sama,
  tanpa literal per domain dan tanpa `useId` di dalam loop). Slider subscale
  (purple) sengaja tidak disentuh — `subscale.description` kandidat terpisah.
  Heading/copy, ketiga span ujung skala, `type`/`min`/`max`/`value`/
  `onChange`/`aria-label`/`className`, cabang read-only, handler, dan
  `data-testid` tetap; slider tanpa `id`/`aria-labelledby`/`role`/`name`/
  `tabIndex` baru. Hitungan berkas: `aria-describedby` 2, kedua template hints
  2 (baris + slider), `id={` 7, ` aria-label=` 7, `<input` 3, `type="range"`
  3, `htmlFor` 1, `useId` 3, `focus-visible` 51, `aria-busy` 6, `aria-live`
  3, `disabled=` 9. Test baru
  `tests/profile-domain-score-hints-description.test.ts` (penjaga statis
  id/rujukan/urutan, perilaku, slider subscale tanpa rujukan, hitungan, tanpa
  jalur data baru); `tests/profile-range-slider-labels.test.ts` mengizinkan
  `aria-describedby` sebagai satu-satunya wiring baru; test profile lain tidak
  diubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f`; `CI_PORT=9831
  CI_PREVIEW_PORT=9833`; install 159s, typecheck 39s, lint 0 warning, 3357
  test, build, bundle budget, CSP, smoke Playwright + PGlite).

- 2026-12-09: PR #355 — **Skala ujung slider Mastery Level `/data-entry`
  dikaitkan ke slider lewat `aria-describedby`** — baris keterangan ujung skala
  `src/routes/data-entry.tsx` (~1771) kini diawali
  `id="data-entry-state-mastery-hints"` sebagai atribut pertama, dan slider
  `type="range"` **Create Knowledge State** (~1758) memasang
  `aria-describedby="data-entry-state-mastery-hints"` tepat sesudah `id` dan
  sebelum `type`, sehingga pembaca layar mengumumkan `<span>0 (No
  knowledge)</span>`/`<span>100 (Full mastery)</span>` setelah label slider
  (id statis karena halaman hanya merender satu slider knowledge state; tanpa
  `useId`). `htmlFor`/label, persentase, kata status, `type`/`min`/`max`/
  `value`/`onChange`/`className` (termasuk `cn(...)` warna kondisional), kedua
  span ujung skala, tiga slider form konsep, `aria-describedby` input skor
  psikometrik, select lain, tombol, copy, dan `data-testid` tetap; slider tanpa
  `aria-label`/`aria-labelledby`/`role`/`name`/`tabIndex` baru. Hitungan berkas:
  `aria-describedby` 2 (satu lama + satu baru), `data-entry-state-mastery-hints`
  2 (div + slider), `id="` 32, `\bid=` 36, `aria-label=` 5, `<input` 13,
  `htmlFor` 27, `type="range"` 4, `type="button"` 11, `type="submit"` 4,
  `aria-busy` 4, `aria-live` 5, `disabled=` 4, `focus-visible` 32. Test baru
  `tests/data-entry-state-mastery-range-description.test.ts` (penjaga statis:
  baris skala memuat id persis sebagai atribut pertama dan sekali, slider
  memuat `aria-describedby` yang cocok tepat sesudah `id` dan sebelum `type`
  sekali, kedua span ujung skala serta label/persentase/kata status utuh,
  perilaku `type`/`min`/`max`/`value`/`onChange`/kelas `cn(...)` utuh, slider
  tetap tanpa atribut penamaan lain, tiga slider form konsep dan deskripsi skor
  psikometrik tidak berubah, hitungan berkas, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/data-entry-psychometric-score-label.test.ts` menyesuaikan hitungan
  `\bid=` 35→36 dan `id="data-entry-` 31→32,
  `tests/data-entry-psychometric-clear-scores.test.ts`,
  `tests/data-entry-psychometric-score-description.test.ts`,
  `tests/data-entry-strength-group-label.test.ts` menyesuaikan `\bid=` 35→36,
  dan `tests/data-entry-form-labels.test.ts` mengecualikan baris skala dari
  daftar id kontrol. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge. Catatan lingkungan: PR #355 sudah dibuka sesi sebelumnya dengan commit
  kode + test + roadmap (tanpa pembaruan `state.md` dan tanpa gerbang penuh);
  siklus ini melanjutkan commit itu, menambahkan pembaruan state, dan
  menjalankan gerbang tanpa mengubah logika produk.

- 2026-12-09: PR #354 — **Skala ujung slider Mastery Level `/admin/states`
  dikaitkan ke slider lewat `aria-describedby`** — baris keterangan ujung skala
  `src/routes/admin/states.tsx` (~401) kini diawali `id="mastery-range-hints"`
  sebagai atribut pertama, dan slider `type="range"` (~392) memasang
  `aria-describedby="mastery-range-hints"` tepat sesudah `aria-label` dan
  sebelum `className`, sehingga pembaca layar mengumumkan `<span>0% (No
  Knowledge)</span>`/`<span>100% (Mastered)</span>` setelah nama slider (id
  statis karena halaman hanya merender satu slider; tanpa `useId`). `aria-label`,
  `type`/`min`/`max`/`value`/`onChange`/`className`, label `Mastery Level:
  {formData.mastery}%`, badge `getMasteryBadgeStyle`/`getMasteryLabel`, kedua
  span ujung skala, lima select beserta `htmlFor`/id, tombol, copy, dan
  `data-testid` tetap; slider tanpa `aria-labelledby`/`role`/`name`/`tabIndex`/
  `id` baru. Hitungan berkas: `aria-describedby` 1, `mastery-range-hints` 2,
  `id="` 1, `\bid=` 6, `aria-label=` 4, `<input` 1, `htmlFor` 5,
  `type="range"` 1, `type="button"` 6, `aria-busy` 2, `aria-live` 2,
  `disabled=` 4, `focus-visible` 14. Test baru
  `tests/admin-states-mastery-range-description.test.ts` (penjaga statis kelas
  persis + urutan atribut, perilaku, struktur, hitungan, tanpa jalur data baru);
  `tests/admin-states-range-slider-labels.test.ts` hanya mengizinkan
  `aria-describedby` pada penjaga "tanpa atribut wiring lain" dan menaikkan
  `\bid=` 5→6, dan `tests/admin-states-select-field-labels.test.ts` menaikkan hitungan
` id=` 5→6. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-09: PR #353 — **Dua paragraf metadata domain slider skor
  `/admin/psychometrics` dikaitkan ke slider lewat `aria-describedby`** —
  paragraf `{metadata.description}` kini diawali
  `id={`psychometrics-score-desc-${domain}`}` dan paragraf
  `{metadata.educationalRelevance}` diawali
  `id={`psychometrics-score-relevance-${domain}`}` di
  `src/routes/admin/psychometrics.tsx`, lalu slider skor memasang
  `aria-describedby={metadata ? `psychometrics-score-desc-${domain} psychometrics-score-relevance-${domain}` : undefined}`
  tepat sesudah `aria-label` dan sebelum `className`, sehingga pembaca layar
  mengumumkan kedua penjelasan setelah nama slider untuk semua domain dari
  satu template `domains.map` (tanpa literal per domain, tanpa `useId` di
  loop). Atribut hanya terpasang saat `metadata` ada karena kedua paragraf
  juga hanya dirender saat itu. Nama domain, tampilan skor, kedua span
  `scoreInterpretation.low`/`.high`, akordeon kategori beserta `aria-controls`,
  perilaku `type`/`min`/`max`/`value`/`onChange`/kelas, copy, dan `data-testid`
  tetap. Hitungan berkas: `aria-describedby` 1, template
  `psychometrics-score-desc-${domain}` 2, template
  `psychometrics-score-relevance-${domain}` 2, `id={` 3, `\bid=` 4, `<input` 1,
  `htmlFor=` 1, `type="range"` 1, `aria-label=` 3, `focus-visible` 10. Test
  baru `tests/admin-psychometrics-score-description.test.ts` (penjaga statis);
  `tests/admin-psychometrics-range-slider-labels.test.ts` menyesuaikan
  literal paragraf deskripsi dan hitungan page-wide ` id=` 2→4;
  `tests/admin-psychometrics-learner-select-label.test.ts` menyesuaikan
  hitungan ` id=` 2→4. Tanpa cek
  smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-09: PR #352 — **Deskripsi domain baris skor psikometrik `/data-entry`
  dikaitkan ke input lewat `aria-describedby`** — paragraf `{domain.desc}`
  `src/routes/data-entry.tsx` kini diawali
  `id={`data-entry-psychometric-desc-${domain.id}`}`, dan input skor
  memasang `aria-describedby={`data-entry-psychometric-desc-${domain.id}`}`
  tepat sesudah `id` dan sebelum `type`, sehingga pembaca layar mengumumkan
  deskripsi domain sesudah label pada ~39 baris dari satu template
  `domains.map` (tanpa literal per domain, tanpa `useId` di loop). Label/
  `htmlFor`/`title`, teks nama/deskripsi, perilaku nilai/`onChange`/batas/
  kelas/placeholder, akordeon kategori beserta `aria-controls`, copy, dan
  `data-testid` tetap. Hitungan berkas: `aria-describedby` 1, template
  `data-entry-psychometric-desc-${domain.id}` 2 (paragraf + input), `id={` 4,
  `\bid=` 35, `htmlFor=` 27, `<input` 13, `<label` 28, `aria-label` 0 di
  baris. Test baru `tests/data-entry-psychometric-score-description.test.ts`
  (penjaga statis); `tests/data-entry-psychometric-score-label.test.ts`
  menyesuaikan urutan `id`→`aria-describedby`→`type`, hitungan per baris dan
  page-wide, serta regex id hard-code; `tests/data-entry-psychometric-clear-scores.test.ts`
  dan `tests/data-entry-strength-group-label.test.ts` menyesuaikan `\bid=`.
  Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-09: PR #351 — **Akordeon kategori psikometrik `/data-entry` menunjuk
  panel skornya lewat `aria-controls`** — peta kategori
  `src/routes/data-entry.tsx` kini menerima `index`, tombol header memasang
  `aria-controls={expandedCategories.includes(category) ? `data-entry-psychometric-panel-${index}` : undefined}`
  tepat sesudah `aria-expanded` dan sebelum `className`, dan `motion.div` panel
  isi memakai `id={`data-entry-psychometric-panel-${index}`}` sebagai atribut
  pertama. Id dibangun dari `index` (bukan nama ber-spasi) dan `aria-controls`
  hanya ada saat panel dirender. Handler, `aria-expanded`, kedua chevron
  `aria-hidden`, label, hitungan skor, `AnimatePresence`, kelas, copy, dan
  `aria-controls` tablist tetap. Test baru
  `tests/data-entry-psychometric-accordion-controls.test.ts`; test
  accordion-a11y mengganti penjaga "tanpa `aria-controls`", sedangkan
  score-label/clear-scores/strength-group menyesuaikan hitungan `\bid=` 33→34
  dan `id={` 2→3 serta mempersempit regex template. `npm run ci` utuh hijau
  sebelum merge (TMPDIR `$HOME/.cache/learngraph-ci-tmp-cfe24f`, port
  9765/9767).

- 2026-12-09: PR #350 — **Akordeon kategori admin Psychometrics menunjuk panel
  skornya lewat `aria-controls`** — tombol header kategori di
  `src/routes/admin/psychometrics.tsx` kini memasang
  `aria-controls={expandedCategories.has(category) ? `psychometrics-category-${index}` : undefined}`
  tepat sesudah `aria-expanded` dan sebelum `className`, dan pembungkus isi
  `<div className="p-6 space-y-6">` di dalam `motion.div` kondisional memakai
  `id={`psychometrics-category-${index}`}` sebagai atribut pertama. Id dibangun
  dari `index` peta kategori (bukan nama ber-spasi seperti "Big Five"), dan
  `aria-controls` hanya ada saat panel dirender. Handler, `aria-expanded`,
  kedua chevron `aria-hidden`, label/`(N domains)`, titik skor,
  `motion.div`/`AnimatePresence`, kelas, dan copy tetap. Test baru
  `tests/admin-psychometrics-accordion-controls.test.ts`; test accordion-a11y
  mengganti penjaga "tanpa `aria-controls`", sedangkan banner-close,
  button-focus, learner-select, dan range-slider hanya menyesuaikan hitungan
  `aria-controls`/`id=`. `npm run ci` utuh hijau sebelum merge (TMPDIR
  `$HOME/.cache/learngraph-ci-tmp`, port 9735/9737).

- 2026-12-09: PR #348 — **Tiga tombol disclosure menunjuk panel yang dikontrol
  lewat `aria-controls`** — tombol header kategori `/profile`, tombol **Change
  subjects**/**Choose subjects** kartu **My learning** dan **Today** kini
  memasang `aria-controls` hanya saat panelnya dirender (id panel
  `profile-category-panel-${category.id}`, `my-learning-focus-editor`,
  `study-today-focus-editor`); `FocusEditor` mendapat prop opsional `panelId`
  dan memasang `id={panelId}` pada `<form>` sesudah `aria-labelledby`. Handler,
  `aria-expanded`, fokus balik, label, ikon, kelas, dan copy tetap. Test baru
  `tests/disclosure-panel-controls.test.ts`; `npm run ci` utuh hijau sebelum
  merge (TMPDIR `$HOME/.cache/learngraph-ci-tmp-cfe24f`, port 9871/9873).

- 2026-12-08: PR #345 — **Pesan galat tiga halaman auth dikaitkan ke field
  input-nya** — paragraf galat `/sign-in`, `/forgot-password`, dan
  `/reset-password` kini ber-`id` stabil (`sign-in-error`,
  `forgot-password-error`, `reset-password-error`), dan keenam input terkait
  memakai `aria-describedby={error ? '<id>' : undefined}` tepat sesudah
  `autoComplete` (tiga input `/sign-in` termasuk `password` dengan
  `autoComplete` kondisional mode; satu input `/forgot-password`; dua input
  `/reset-password`), sehingga pembaca layar yang kembali ke field setelah
  gagal submit mendengar pesan galatnya (WCAG 3.3.1). `role="alert"`,
  `className="form-error"`, label/`htmlFor`/`id` input, `autoComplete`,
  `type`, `disabled={pending}`/`aria-busy={pending}`, tombol submit, toggle
  mode, status `sr-only`, tautan, copy, dan pesan tautan kedaluwarsa
  `/reset-password` (`linkError`/`!token`) tetap. Tanpa
  `aria-invalid`/`aria-errormessage`, live region, state, handler, query, RPC,
  migrasi, atau dependensi baru; kontrak Michi tidak disentuh. Hitungan:
  `aria-describedby` 6 (3 + 1 + 2), `id="sign-in-error"` 1,
  `id="forgot-password-error"` 1, `id="reset-password-error"` 1, `<input`
  tetap 3/1/2, `role="alert"` tetap 1/1/2, `form-error` tetap 1/1/1. Test baru
  `tests/auth-form-error-association.test.ts` (penjaga statis id/asosiasi
  kondisional/hitungan/struktur, tanpa `aria-invalid`/`aria-errormessage`,
  serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/sign-in-pending-status.test.ts`,
  `tests/password-reset-pending-status.test.ts`, dan
  `tests/sign-in-main-landmark.test.ts` hanya menyesuaikan literal paragraf
  galat. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-misty-wolf`;
  `CI_PORT=9761 CI_PREVIEW_PORT=9763`).

- 2026-12-08: PR #343 — **Dua tautan eksternal `/japanese` mengumumkan bahwa
  mereka membuka tab baru** — **Materi Irodori** (~168) dan tautan sumber
  per-modul (~353, label kondisional **Latihan di Michi**/**Buka sumber**) di
  `src/routes/japanese.tsx` kini menutup isi anchor dengan
  `<span className="sr-only"> (terbuka di tab baru)</span>` tepat sesudah label
  terlihat, satu span per tautan, sehingga pengguna keyboard dan pembaca layar
  tahu tautan membuka tab kedua; `href`, `target="_blank"`,
  `rel="noreferrer"`, `className={outline}`, label kondisional, dan tautan
  **Buka Michi** (tetap tab yang sama) tidak berubah. Tanpa `aria-label`/
  `title`/ikon/state/query/RPC/migrasi/dependensi baru; kontrak Michi tidak
  disentuh; UI halaman tetap bahasa Indonesia (D2). Hitungan berkas:
  `target="_blank"` 2, `rel="noreferrer"` 2, `<a ` 3 (anchor Materi Irodori
  dimulai `<a` + baris baru), `className="sr-only"` 6, `terbuka di tab baru` 2,
  `aria-live` 4, `className={outline}` 7. Test baru
  `tests/japanese-external-link-new-tab.test.ts` (penjaga statis dengan parser
  anchor brace-aware: dua anchor eksternal, satu catatan masing-masing sesudah
  label, Buka Michi tanpa catatan, hitungan, serta tanpa jalur data baru);
  `tests/japanese-button-focus.test.ts` dan `tests/japanese-page-lang.test.ts`
  tidak diubah dan tetap hijau. Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-08: PR #340 — **Kartu `/sign-in` menjadi landmark `<main>`** —
  `SkipLink` (`src/components/SkipLink.tsx`) memindahkan fokus dengan
  `document.querySelector('main')`, dan seluruh rute sudah punya satu `<main>`
  kecuali `/sign-in`, satu-satunya halaman yang bisa dibuka tanpa akun; tautan
  **Skip to content** (Tab pertama) di sana tidak menemukan target dan kartu
  login berada di luar landmark mana pun. Kartu
  `<div className="w-full max-w-sm glass-card p-8">` (anak wadah luar
  `<div className="min-h-screen flex items-center justify-center bg-background
  px-4">`) kini menjadi `<main className="w-full max-w-sm glass-card p-8">`
  dengan penutup `</main>`; kelas literal, wadah luar, dan urutan anak tidak
  berubah. Tidak ada `id`, `tabIndex`, `aria-*`, state, atau dependensi baru —
  `SkipLink` tetap menambahkan `tabindex="-1"` saat runtime. Label, ketiga
  `id`/`name` input, `type`, handler, mode toggle, ikon `Network`, banner
  `role="alert"`, status `role="status"`, `aria-busy`/`disabled`, kedua
  `<Link>`, copy, dan `focus-visible` tidak berubah; kontrak Michi tidak
  disentuh. Hitungan berkas: `<main` 1, `</main>` 1, `<div` 7, `</div>` 7,
  `glass-card` 1, `focus-visible` 8, `<button` 2, `type="submit"` 1,
  `type="button"` 1, `aria-busy` 1, `aria-live` 1, `role=` 2, `disabled=` 1,
  `className="sr-only"` 1, `<Link` 2, `<input` 3. Test baru
  `tests/sign-in-main-landmark.test.ts` (penjaga statis struktur, `SkipLink`
  tetap menargetkan `main` dan dirender sekali dari `__root.tsx`, hitungan,
  tanpa jalur data baru); `tests/auth-button-focus.test.ts` dan
  `tests/sign-in-pending-status.test.ts` tidak diubah. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-08: PR #338 — **Animasi JS `framer-motion` menghormati
  `prefers-reduced-motion`** — `src/routes/__root.tsx` mengimpor `MotionConfig`
  dari `framer-motion` dan membungkus `children` dengan
  `<MotionConfig reducedMotion="user">{children}</MotionConfig>` di dalam
  `<ThemeProvider>`, jadi drawer sidebar, panel detail grafik, `EtherealShadow`,
  dan semua `motion.div`/`motion.button` mengikuti preferensi kurangi gerak OS
  tanpa satu komponen `motion.*` disentuh. `SkipLink`, `RouteAnnouncer`,
  `Scripts`, `NO_FLASH_SCRIPT`, atribut `<html>`/`<body>`, `RootComponent`/
  `DBProvider`, dan kontrak Michi tetap; tanpa `useReducedMotion`, state,
  provider, atau dependensi baru. Hitungan `__root.tsx`: baris ber-`MotionConfig`
  2 (impor + pemakaian), `reducedMotion="user"` 1, `framer-motion` 1,
  `<ThemeProvider>` 1. Test baru `tests/reduced-motion-motion-config.test.ts`
  (penjaga statis impor/tag/urutan root, tanpa wiring ganda di `src/` lain atau
  Michi, tanpa jalur data baru); `tests/skip-link.test.ts` hanya menyesuaikan
  urutan provider dan jumlah baris 90→93. Tanpa cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-08: PR #337 — **Animasi CSS menghormati `prefers-reduced-motion`** —
  satu blok `@media (prefers-reduced-motion: reduce)` di akhir
  `src/styles.css`, sesudah blok `.stack-table` dan di luar seluruh `@layer`,
  dengan selector `*`/`::before`/`::after` dan empat deklarasi
  `animation-duration: 0.01ms !important`,
  `animation-iteration-count: 1 !important`,
  `transition-duration: 0.01ms !important`, dan
  `scroll-behavior: auto !important`, didahului komentar rationale; spinner
  `animate-spin`, chevron `animate-bounce`, `animate-pulse`, dan `scroll-smooth`
  kini berhenti/melompat bagi pelajar yang memilih kurangi gerak di OS, tanpa
  menyembunyikan indikator status. Blok `.stack-table`, `scroll-smooth`,
  `@theme`, `@custom-variant`, seluruh `@layer`, komentar lama, dan
  `src/**/*.tsx` tidak berubah. Hitungan: `prefers-reduced-motion` 1,
  `animation-duration` 1, `animation-iteration-count` 1, `transition-duration`
  1, `scroll-behavior: auto` 1, `!important` 4, `.stack-table` 12, `@layer ` 4.
  Test baru `tests/reduced-motion.test.ts` (penjaga statis) adalah satu-satunya
  test yang berubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap.
  Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-07: PR #329 — **Enam ikon status dekoratif terakhir `/profile` dan
  `/data-entry` disembunyikan dari pembaca layar** — lima penanda status kartu
  kuis cepat/baris batch `src/routes/profile.tsx` (`CheckCircle`/`Circle` di
  samping `sr-only` **Completed**/**Not started**/**All questions answered**)
  dan `ChevronDown` konektor "leads to" `src/routes/data-entry.tsx` kini
  memuat `aria-hidden="true"` sebagai atribut terakhir, jadi pembaca layar
  mendengar status sekali, bukan nama ikon lucide di atasnya — tanpa
  mengubah kelas, animasi, teks, kondisional, handler, `role`, `aria-label`,
  tombol, atau copy. Hitungan: `profile.tsx` `aria-hidden` 35 (32 literal + 3
  template `<Icon>`) dan 0 ikon literal terlihat; `data-entry.tsx`
  `aria-hidden` 32 dan 0 terlihat. Test baru `tests/status-icon-aria-hidden.test.ts`;
  `tests/profile-icon-aria-hidden.test.ts` dan
  `tests/data-entry-intro-toggle-icon-aria-hidden.test.ts` menyesuaikan daftar
  tersembunyi serta hitungan; empat penjaga inventaris `/data-entry` lain
  (`data-entry-psychometric-accordion-a11y`,
  `data-entry-section-heading-icon-aria-hidden`,
  `data-entry-summary-card-icon-aria-hidden`,
  `data-entry-top-icon-aria-hidden`) dan
  `tests/profile-assessment-status-sr-only.test.ts` ikut menyesuaikan daftar
  `LEFT_VISIBLE`/`STATUS_ICONS` dan hitungan, sedangkan
  `tests/profile-motion-button-focus.test.ts` hanya hitungan `aria-hidden`
  30→35. Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge.

- 2026-12-07: PR #327 — **Fokus keyboard pada dua tautan teks terakhir yang
  belum punya `:focus-visible`** — tautan **Open the lesson page**
  `src/routes/admin/content.tsx` (~232) dan **View in Graph**
  `src/routes/data-entry.tsx` (~684) kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-2 focus-visible:outline-primary`, jadi pengguna
  keyboard melihat indikator fokus saat menekan Tab ke keduanya. `to`/`params`
  (`to="/learn/$conceptId"`, `params={{ conceptId: concept.conceptId }}`,
  `to="/graph"`), label, handler, `aria-*`, `role`, `tabIndex`, dan kelas lain
  tetap; tanpa elemen/state/query/RPC/migrasi/dependensi baru. Hitungan:
  `admin/content.tsx` `focus-visible` 8, `<Link` 1, `<button` 5;
  `data-entry.tsx` `focus-visible` 32, `<Link` 1, `<button` 10. Test baru
  `tests/remaining-link-focus.test.ts` (penjaga statis kelas persis + urutan,
  tujuan/teks utuh, tanpa atribut baru, hitungan berkas, tanpa jalur data
  baru); `tests/admin-content-button-focus.test.ts` dan
  `tests/data-entry-button-focus.test.ts` hanya menyesuaikan hitungan
  `focus-visible` 6→8 dan 30→32, empat penjaga total `/data-entry` lain
  (`data-entry-motion-button-focus` — sekaligus `tail` kartu Prerequisites dan
  2→4 pasangan fokus kartu itu karena tautan bersarang —
  `data-entry-psychometric-accordion-a11y`,
  `data-entry-psychometric-clear-scores`, `data-entry-strength-group-label`)
  menyesuaikan 30→32, dan `data-entry-summary-card-icon-aria-hidden` hanya
  menyesuaikan `tail` tautan. Tanpa cek smoke baru; penjaga baris smoke
  2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci`
  utuh hijau sebelum merge.

- 2026-12-07: PR #325 — **Dua sel identitas setiap baris tabel admin
  Knowledge States menjadi nama baris** — dua ujung identitas
  **Learner**/**Concept** di `src/routes/admin/states.tsx` kini
  `<th scope="row" role="rowheader" …>` (Concept tetap ber-`data-label`) dengan
  `scope`/`role` sebelum `data-label`/`className`; isi avatar/nama dan nama
  konsep tetap. Empat sel lain tetap `<td role="cell">` (Mastery/Bloom/Last
  accessed ber-`data-label`, Actions tanpa), tombol Delete beserta
  `aria-label`/`disabled`/`aria-busy`/ikon, caption, enam header kolom,
  `motion.tr`/`key`, dan copy tidak berubah. `src/styles.css` tidak diubah
  karena aturan `th[data-label]::before` dari PR #320 sudah ada. Hitungan:
  `<th` 8, `scope="col"` 6, `scope="row"` 2, `role="rowheader"` 2, `<td` 4,
  `role="cell"` 4, `data-label` 4; total empat tabel `<th` 23,
  `scope="col"` 17, `scope="row"` 6, `role="rowheader"` 6. Test baru
  `tests/admin-states-row-header.test.ts` (penjaga statis);
  `tests/table-header-scope.test.ts` menyesuaikan headers 6→8/rowHeaders 0→2,
  `tests/admin-learners-row-header.test.ts` menyesuaikan tabel lain (total
  `scope="row"` 4→6), dan `tests/admin-prerequisites-row-header.test.ts`
  menyesuaikan total empat tabel. Tanpa cek smoke baru; penjaga baris smoke
  2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci`
  utuh hijau sebelum merge (`TMPDIR` di
  `$HOME/.cache/learngraph-ci-tmp-cfe24f-20261207`; `CI_PORT=9981
  CI_PREVIEW_PORT=9983`).

- 2026-12-06: PR #320 — **Dua sel identitas setiap baris tabel admin
  Prerequisites menjadi nama baris** — dua ujung relasi
  **Prerequisite**/**Dependent** di `src/routes/admin/prerequisites.tsx` kini
  `<th scope="row" role="rowheader" data-label="…" className="px-6 py-4
  whitespace-nowrap">` dengan `scope`/`role` sebelum `data-label`/`className`
  dan isi `getConceptName`/`<code>` tetap; tiga sel lain tetap
  `<td role="cell">` (Relationship/Reason ber-`data-label`, Actions tanpa),
  tombol Delete beserta `aria-label`/`disabled`/`aria-busy`/ikon, caption,
  lima header kolom, `motion.tr`/`key`, dan copy tidak berubah.
  `src/styles.css` aturan `data-label::before` ponsel kini mencakup
  `th[data-label]` dengan deklarasi yang sama sehingga label tetap tampil di
  kartu ponsel. Hitungan: `<th` 7, `scope="col"` 5, `scope="row"` 2,
  `role="rowheader"` 2, `<td` 3, `role="cell"` 3, `data-label` 4; total empat
  tabel `<th` 21, `scope="col"` 17, `scope="row"` 4, `role="rowheader"` 4.
  Test baru `tests/admin-prerequisites-row-header.test.ts` (penjaga statis);
  `tests/table-header-scope.test.ts` menyesuaikan headers 5→7/rowHeaders 0→2,
  `tests/admin-learners-row-header.test.ts` menyesuaikan tabel lain (total
  `scope="row"` 2→4) dan hitungan selector `th` CSS 2→3. Tanpa cek smoke
  baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (`TMPDIR` di
  `$HOME/.cache/learngraph-ci-tmp-cfe24f-20261206`; `CI_PORT=9971
  CI_PREVIEW_PORT=9973`).

- 2026-12-06: PR #319 — **Sel pertama setiap baris tabel `/about` menjadi
  nama baris** — template baris komponen `Table` `src/routes/about.tsx` kini
  memakai ternary `j === 0 ? (...) : (...)` di dalam `row.map`; sel pertama
  menjadi `<th key={j} scope="row" role="rowheader" className="border
  border-border/50 px-4 py-2 text-left font-normal">…</th>` dengan
  `scope`/`role` sebelum `className` dan `font-normal` menjaga bobot visual
  seperti `<td>` semula, sel lain tetap `<td key={j} className="border
  border-border/50 px-4 py-2">`. Header kolom `key={i} scope="col"`,
  caption ketiga tabel, data/teks/kelas sel lain, wrapper, dan copy tidak
  berubah; tanpa `aria-label`/`aria-labelledby`/`role`/`tabIndex` baru pada
  `<table>`/`<td>`, tanpa query/RPC/migrasi/dependensi baru. Hitungan
  `/about`: `<th>` 2, `scope="col"` 1, `scope="row"` 1, `role="rowheader"`
  1, `<td>` 1, `<caption>` 1; total empat berkas tabel `<th>` 19,
  `scope="col"` 17, `scope="row"` 2, `role="rowheader"` 2. Test baru
  `tests/about-table-row-header.test.ts` (penjaga statis lengkap);
  `tests/table-header-scope.test.ts` menyesuaikan About `headers` 1→2 +
  `rowHeaders` 0→1 dan dua template header; sepuluh test ikon About hanya
  menyesuaikan penjaga `role=` 0→1 agar satu `role="rowheader"` diizinkan;
  `tests/admin-learners-row-header.test.ts` menyesuaikan row scope About dan
  total 1→2. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-06: PR #318 — **Halaman `/japanese` menandai bahasanya sebagai
  Indonesia** — satu-satunya `<main>` `src/routes/japanese.tsx` kini `<main
  lang="id" className="mx-auto w-full max-w-5xl space-y-6 p-5 sm:p-9">`
  (`lang="id"` sebelum `className`), sehingga pembaca layar melafalkan copy
  Indonesia (keputusan D2) dengan aturan bahasa Indonesia alih-alih mewarisi
  `<html lang="en">` dari `src/routes/__root.tsx`. Wadah luar, Sidebar (UI
  Inggris), `<html lang="en" suppressHydrationWarning>`, kedua kutipan Jepang
  `lang="ja"` (`<p lang="ja">{f.prompt}</p>` dan `<span
  lang="ja">{q.prompt}</span>`), komponen kontrak Michi `MichiSkillEvidence`,
  handler, tombol, status `aria-live`, dan copy tidak berubah. Hitungan:
  `japanese.tsx` `lang="id"` 1, `lang="ja"` 2, `<main` 1, `<Sidebar` 1,
  `<MichiSkillEvidence` 1; `__root.tsx` `<html lang="en"` 1. Test baru
  `tests/japanese-page-lang.test.ts` (penjaga statis: tag main persis,
  urutan atribut, wadah/root/dua kutipan/Sidebar/Michi/copy/handler utuh,
  hitungan, tanpa jalur data baru); test Japanese lain tidak diubah. Tanpa
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-06: PR #317 — **Sel pertama setiap baris tabel admin Learners
  menjadi nama baris** — sel pertama template `learners.map` di
  `src/routes/admin/learners.tsx` kini `<th scope="row" role="rowheader"
  className="px-6 py-4 whitespace-nowrap">…</th>` (atribut `scope`/`role`
  sebelum `className`), sehingga pembaca layar mengumumkan nama learner
  sebagai nama baris, bukan data biasa (WCAG 1.3.1). Isi sel (avatar
  `User` `aria-hidden` + `{learner.name}`), empat `<td role="cell">` lain
  beserta `data-label` User ID/Email/Created, caption **Learners**, dan lima
  header kolom tidak berubah. `src/styles.css` di blok `@media (max-width:
  639.98px)` kini menyertakan `.stack-table > tbody > tr > th` pada dua
  selector bertumpuk (`display: block; width: 100%` dan flex), tanpa
  mengubah aturan `td`/`thead`/`[data-label]`/`last-child`. Tiga tabel lain
  (prerequisites/states/about) tidak berubah, jadi `scope="col"` total tetap
  17 dan `scope="row"` total 1. Hitungan learners: `<th` 6, `scope="col"` 5,
  `scope="row"` 1, `<td` 4, `role="cell"` 4, `role="rowheader"` 1. Test baru
  `tests/admin-learners-row-header.test.ts` (penjaga statis lengkap);
  `tests/table-header-scope.test.ts` hanya menyesuaikan learners
  `headers` 5→6 + `rowHeaders` 1 dan penjaga scope per tag;
  `tests/table-caption.test.ts`/`tests/admin-learners-button-focus.test.ts`
  tidak diubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge.

- 2026-12-06: PR #315 — **`<caption className="sr-only">` pada empat tabel
  yang dirender** — `src/routes/admin/learners.tsx` (**Learners**),
  `src/routes/admin/prerequisites.tsx` (**Prerequisites**), dan
  `src/routes/admin/states.tsx` (**Knowledge States**) kini memulai `<table
  className="stack-table w-full" role="table">` dengan caption sebagai anak
  pertama sebelum `<thead role="rowgroup">`; komponen `Table`
  `src/routes/about.tsx` menerima prop wajib `caption: string` dan merender
  `<caption className="sr-only">{caption}</caption>` sebagai anak pertama,
  dengan ketiga pemakaian mengirim caption unik **How psychometric traits
  adjust recommendations**, **Traditional assessment compared with
  LearnGraph**, dan **Server entry points** sebagai atribut pertama.
  `<thead>`/`<tbody>`/`<tr>`/`<th>`/`<td>`, template `headers.map`/
  `rows.map`, `key={i}`, `scope="col"`, `role`, kelas, isi tabel, dan copy
  tidak berubah; tanpa `aria-label`/`aria-labelledby`/`role`/`tabIndex`
  baru pada `<table>`; kontrak Michi tidak disentuh. Hitungan berkas:
  `<caption` 4 (3 literal admin + 1 template About), `caption="` 3,
  `<table` 4, tag `<th>` 17, `scope="col"` 17. Test baru
  `tests/table-caption.test.ts` (penjaga statis: caption anak pertama tiap
  `<table>`, teks persis, prop `caption` wajib dan tiga nilai unik sebelum
  `headers`, template header/row tetap, hitungan, tanpa
  `aria-label`/`aria-labelledby` pada `<table>`, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/table-header-scope.test.ts` tidak diubah dan tetap hijau; lima belas
  test penjaga hitungan `className="sr-only"` di tiga halaman admin
  (`admin-learners-*`, `admin-prerequisites-*`, `admin-states-*`,
  `knowledge-state-*`, `learner-delete-status`, `learners-import-status`,
  `prerequisite-*`) hanya menyesuaikan hitungan 2→3/3→4 dan pesannya agar
  menyebut caption. Tidak ada
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-06: PR #314 — **`scope="col"` pada tujuh belas header tabel empat
  halaman** — seluruh `<th>` di `<thead>` `src/routes/admin/learners.tsx` (5),
  `src/routes/admin/prerequisites.tsx` (5), `src/routes/admin/states.tsx` (6),
  dan template `headers.map` `src/routes/about.tsx` (1) kini diawali
  `scope="col"` sebagai atribut pertama sesudah `<th` (di About: sesudah
  `key={i}` dan sebelum `className`), sehingga pembaca layar tidak lagi
  menebak header mana yang menamai kolomnya (WCAG 1.3.1). `<td>`, `<thead
  role="rowgroup">`, `<table>`, `role="columnheader"`, `key={i}`, kelas,
  urutan kolom, isi header, dan copy tidak berubah; tombol/`type`/
  `aria-busy`/`disabled=` tidak tersentuh; kontrak Michi tidak disentuh.
  Hitungan berkas: `scope="col"` 17 (5 + 5 + 6 + 1), tag `<th>` 17,
  `role="columnheader"` 16, `<td>` 17 tanpa `scope`. Test baru
  `tests/table-header-scope.test.ts` (penjaga statis: setiap tag `<th>`
  memuat `scope="col"` tepat sekali dan sebelum `role`/`className`, `key={i}`
  pada template About tetap, hitungan per berkas, tidak ada `scope` pada
  `<td>`, wrapper tabel/rowgroup tetap, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi); tidak ada test lama
  yang mengunci `<th>` sehingga tidak diubah. Tidak ada cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-06: PR #313 — **Tombol Refresh `/gaps` diberi `type="button"`** —
  `<motion.button>` **Refresh** di kartu pemilih learner
  `src/routes/gaps.tsx` (~432) kini diawali `type="button"` sebagai atribut
  pertama sebelum `whileHover={{ scale: 1.02 }}`/`whileTap={{ scale: 0.98 }}`/
  `onClick={() => fetchGapData(selectedLearnerId)}`/`disabled={loading}`/
  `aria-busy={loading}`/`className="btn btn-primary flex items-center gap-2"`,
  jadi tombol tidak lagi berperilaku sebagai submit default bila toolbar kelak
  dibungkus `<form>` dan konsisten dengan tombol non-Michi lain. Handler,
  animasi, kelas `btn` (sudah berfokus), ikon `<RefreshCw size={16}
  className={loading ? 'animate-spin' : ''} aria-hidden="true" />`, label
  **Refresh**, status `Refreshing gaps…`, tombol per-review, select learner,
  dan copy lain tidak berubah; kontrak Michi tidak disentuh. Hitungan berkas:
  `type="button"` 2 (tombol per-review + Refresh), `<button` 1,
  `<motion.button` 1, `type="submit"` 0, `focus-visible` 28, `aria-busy` 1,
  `aria-label=` 4, `disabled=` 2. Test baru
  `tests/gaps-refresh-button-type.test.ts` (penjaga statis: `<motion.button>`
  dimulai `type="button"` sebelum motion props/handler/`disabled`/
  `aria-busy`/`className`, handler/animasi/kelas/ikon/label/busy utuh, tombol
  per-review tetap `type="button"` beserta handler/`disabled`/`aria-label`,
  hitungan berkas, serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/
  migrasi); `tests/gaps-icon-aria-hidden.test.ts` hanya menyesuaikan hitungan
  `type="button"` 1 → 2 dan pesannya. Tidak ada cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/
  learngraph-ci-tmp-cfe24f`, `CI_PORT=9961 CI_PREVIEW_PORT=9963`; 448 test).

- 2026-12-05: PR #311 — **Nama kelompok untuk grup radio Strength form New
  Prerequisite `/admin/prerequisites`** — pembungkus luar grup radio
  `name="strength"` (`STRENGTH_OPTIONS` = Required/Recommended/Helpful) kini
  `<fieldset>` dan judul **Strength** (`<span className="text-destructive">*</span>`
  tetap) kini `<legend className="form-label">`, jadi pembaca layar
  mengumumkan nama kelompok untuk ketiga radio (WCAG 1.3.1/4.1.2). Tanpa
  kelas/atribut/elemen/state/handler/query/RPC/migrasi/dependensi baru;
  `<div className="flex gap-4">`, template `<label key={option.value}
  className={cn(...)}>`, radio `type="radio"`/`name="strength"`/
  `value={option.value}`/`checked={formData.strength === option.value}`/
  `onChange`/`className="sr-only"`, `<span className="text-sm
  font-medium">{option.label}</span>`, dan warna kondisional `option.color`/
  `bg-transparent border-border hover:bg-muted/50` tetap; label/select
  From/To, input Reason, blok ringkasan, tombol, tabel, dan copy lain tidak
  berubah; kontrak Michi `src/components/michi/` tidak disentuh. Hitungan
  berkas: `<label` 4, `<legend` 1, `<fieldset` 1, `<input` 2, `type="radio"`
  1, `name="strength"` 1, `htmlFor` 3, `id=` 3, `focus-visible` 14,
  `<button` 7, `type="button"` 6, `aria-label=` 3. Test baru
  `tests/admin-prerequisites-strength-group-label.test.ts` (penjaga statis:
  tepat satu fieldset/legend, legend sesudah `<fieldset>` dan sebelum
  `div.flex gap-4`, template label pembungkus + radio beserta atribut/kelas/
  warna utuh, grup tanpa `aria-label`/`aria-labelledby`/`role`/`tabIndex`/
  `id`/`htmlFor` baru, form sekitar tetap, hitungan berkas, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/admin-prerequisites-form-field-labels.test.ts` memeriksa
  `<fieldset>`/`<legend>` alih-alih bare label grup dan menyesuaikan `<label`
  5 → 4 plus `<legend`/`<fieldset` 1. Tidak ada cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-05: PR #310 — **Nama kelompok untuk grup radio Strength form
  Create prerequisite `/data-entry`** — pembungkus luar grup radio
  `name="strength"` (`required`/`recommended`/`helpful`) kini `<fieldset>`
  dan judul **Strength** kini `<legend className="form-label">Strength
  </legend>`, jadi pembaca layar mengumumkan nama kelompok untuk ketiga
  radio (WCAG 1.3.1/4.1.2). Tanpa kelas/atribut/elemen/state/handler baru;
  `<div className="flex gap-4">`, tiga label pembungkus radio, `type`,
  `name`, `value`, `checked`, `onChange`, `className="mr-2
  accent-amber-500"`, teks `{s}`, dan warna kondisional tetap; label/select
  From/To, input Reason, tombol submit, label psikometrik PR #308, dan
  tombol **Clear scores** PR #309 tidak berubah. Hitungan berkas: `<label`
  28, `<legend` 1, `<fieldset` 1, `<input` 13, `type="radio"` 1,
  `name="strength"` 1, `htmlFor` 27, `id=` 33, `focus-visible` 30,
  `<button` 10, `type="button"` 11. Test baru
  `tests/data-entry-strength-group-label.test.ts` (penjaga statis: satu
  fieldset/legend, posisi legend sebelum `div.flex gap-4`, atribut radio dan
  kelas kondisional utuh, grup tanpa label ARIA/role/id baru, hitungan
  berkas, tanpa jalur data baru); `tests/data-entry-form-labels.test.ts`
  memeriksa `<fieldset>`/`<legend>` dan menyesuaikan `<label` 29 → 28;
  `tests/data-entry-psychometric-score-label.test.ts` hanya `<label` 29 →
  28. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f`, `CI_PORT=9941
  CI_PREVIEW_PORT=9943`; lint sempat 6 error `no-useless-escape` di regex
  test baru, diperbaiki sebelum gerbang penuh).

- 2026-12-05: PR #309 — **Tombol Clear scores mengosongkan draf skor
  psikometrik `/data-entry`** — blok ringkasan `{n} score(s) set` (~1137)
  di seksi **Psychometric Scores (Optional) — 39 Domains** form **Create
  learner** kini menjadi satu baris flex yang memuat teks hitungan tetap
  sama dan tombol baru **Clear scores** (`type="button"` sebagai atribut
  pertama, `onClick={() => setPsychometricScores({})}`, kelas literal
  berakhir pasangan fokus). Tombol hanya muncul di dalam kondisi
  `Object.keys(psychometricScores).length > 0`, hanya mengosongkan draf
  form di state sebelum **Add Learner** (tidak menghapus data tersimpan),
  tanpa `aria-busy`/live region/`role`/`aria-label`/`confirm`/state/handler
  baru. Label/input psikometrik PR #308, `handleAddLearner`, tombol header
  kategori, akordeon, dan copy lain tidak berubah. Hitungan berkas:
  `focus-visible` 30 (28 + 2), `<button` 10 (9 + 1), `type="button"` 11
  (10 + 1), `aria-busy` 4, `aria-live` 5, `disabled=` 4, `<motion.button`
  5, `type="submit"` 4, `htmlFor` 27, `id=` 33. Test baru
  `tests/data-entry-psychometric-clear-scores.test.ts`; tujuh penjaga
  hitungan menyesuaikan `<button` 9 → 10, `type="button"` 10 → 11, dan
  `focus-visible` 28 → 30 (termasuk `data-entry-motion-button-focus` di
  luar daftar spek semula). Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-05: PR #308 — **Input skor psikometrik per domain `/data-entry`
  dihubungkan ke label terlihatnya** — label nama domain (~1104) kini diawali
  ``htmlFor={`data-entry-psychometric-${domain.id}`}`` dan input skor
  (~1109) diawali ``id={`data-entry-psychometric-${domain.id}`}`` dengan
  mesin `domain.id` yang sama, satu template untuk seluruh ~39 domain (tanpa
  `useId` di dalam loop), sehingga pembaca layar mengumumkan nama domain
  sebagai nama spin button dan mengeklik label memfokuskan input
  (WCAG 1.3.1/4.1.2). `type="number"`/`min="0"`/`max="100"`/`value`/
  `onChange` (termasuk cabang kosong dan `updatePsychometricScore`)/kelas/
  `placeholder`/`{domain.name}`/`title={domain.desc}`/paragraf
  `{domain.desc}`, tombol header kategori + `aria-expanded` + kelas fokus,
  akordeon `AnimatePresence`, dan copy lain tidak berubah; tanpa
  `aria-label`/`aria-labelledby`/`role`/`name`/`tabIndex`/`useId` baru.
  Hitungan berkas: `htmlFor` 27 (26 statis + 1 template), `htmlFor="data-entry-`
  26 tetap, `htmlFor={` 1, `id=` 33 (32 + 1), `id="data-entry-` 31 tetap,
  `id={` 2, `<input` 13, `<label` 29, `type="number"` 1, `useId` 0. Test
  baru `tests/data-entry-psychometric-score-label.test.ts` (penjaga statis:
  kedua template sebagai atribut pertama, satu template di dalam
  `domains.map` tanpa 39 literal, inti input/perilaku/teks sekitar utuh,
  tanpa atribut nama pengganti, hitungan, tanpa jalur data baru);
  `tests/data-entry-form-labels.test.ts` menyesuaikan `<label htmlFor=`
  26 → 27, mengganti nama blok penjaga psikometrik menjadi "keeps the
  Strength title unpaired and the psychometric labels paired", dan
  memperbarui literal label menjadi tag ber-`htmlFor`. Tanpa cek smoke baru;
  penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-playful-comet`, port 9971/9973).

- 2026-12-05: PR #307 — **Select learner toolbar `/admin/psychometrics`
  dihubungkan ke label terlihatnya** — label **Select Learner:** (~385) dan
  select learner (~387) di `src/routes/admin/psychometrics.tsx` kini ter-wire
  lewat satu baris `const learnerSelectId = useId();` sesudah state terakhir
  `editedScores` sebelum `const fetchPsychometricData` (import `useId`
  ditambahkan ke baris `react`): label mendapat `htmlFor={learnerSelectId}`
  sebagai atribut pertama sebelum `className` dan select mendapat
  `id={learnerSelectId}` sebagai atribut pertama sebelum `value`, sehingga
  pembaca layar mengumumkan nama select dan mengeklik label memfokuskan
  select (WCAG 1.3.1/4.1.2). `value`/`onChange`/`className`/opsi
  `Choose a learner...` + `learners.map` dengan `{l.name || l.userId}`, kotak
  ikon `User` (`aria-hidden`, PR #273), teks label, slider **Save Scores**
  (`aria-label`, PR #302), banner, header akordeon kategori, tombol, dan copy
  tetap; tanpa `aria-label`/`aria-labelledby`/`role`/`name`/`tabIndex` baru.
  Hitungan berkas: `htmlFor` 1, `id=` 1, `useId` 2 (1 import + 1 panggilan),
  `useId()` 1, `<label` 1, `<select` 1, `<input` 1, `type="range"` 1,
  `type="button"` 5, `type="submit"` 0, `aria-busy` 2, `aria-live` 1,
  `disabled=` 2, `aria-label=` 3. Test baru
  `tests/admin-psychometrics-learner-select-label.test.ts` (penjaga statis
  pasangan label/select, posisi `learnerSelectId`, perilaku select, slider
  tak berubah, hitungan, tanpa jalur data baru);
  `tests/admin-psychometrics-range-slider-labels.test.ts` hanya menyesuaikan
  `htmlFor`/` id=` 0 → 1, dan
  `tests/admin-psychometrics-icon-aria-hidden.test.ts` hanya literal label
  **Select Learner:**. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge.

- 2026-12-05: PR #306 — **Tiga field form `/admin/prerequisites` dihubungkan
  ke label terlihatnya** — select **From (Prerequisite)** (~234), select
  **To (Dependent)** (~260), dan input **Reason (optional)** (~321) di form
  **New Prerequisite** `src/routes/admin/prerequisites.tsx` kini ter-wire
  lewat satu baris `const ids = { from: useId(), to: useId(), reason:
  useId() };` sesudah state `deleting` sebelum `const loading` (import
  `useId` ditambahkan ke baris `react`): ketiga label mendapat
  `htmlFor={ids.x}` sebagai atribut pertama sebelum `className` dan ketiga
  kontrol mendapat `id={ids.x}` sebagai atribut pertama sebelum
  `value`/`type`, sehingga pembaca layar mengumumkan nama field dan
  mengeklik label memfokuskan field (WCAG 1.3.1/4.1.2). `value`/`onChange`/
  `required`/`className`/`placeholder`, opsi + filter To
  (`concepts.filter((c) => c.conceptId !== formData.from)`), blok ringkasan
  "must be learned before", grup radio **Strength** yang sudah implisit
  (label grup + tiga `<label>` pembungkus `<input type="radio"
  name="strength" className="sr-only">`), tombol, tabel, notice, dan copy
  tetap utuh. Hitungan berkas: `htmlFor` 3, `id=` 3, `useId` 4 (1 import +
  3 panggilan), `useId()` 3, `<label` 5, `<input` 2, `<select` 2,
  `type="radio"` 1, `type="text"` 1, `type="button"` 6, `type="submit"` 1,
  `aria-busy` 2, `aria-live` 2, `disabled=` 5, `aria-label=` 3. Test baru
  `tests/admin-prerequisites-form-field-labels.test.ts` (penjaga statis:
  pasangan label/kontrol memakai kunci `ids` yang sama dengan `htmlFor`/
  `id` sebagai atribut pertama, satu baris `const ids` tepat tiga
  `useId()` di posisi yang dikunci, inti perilaku + opsi + filter per
  field, label terlihat termasuk `*`, blok ringkasan, dan grup radio
  Strength tak tersentuh, ketiga field tanpa `aria-label`/`aria-labelledby`/
  `role`/`name`/`tabIndex` baru, hitungan berkas, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi); test prerequisites
  lain (`admin-prerequisites-button-focus`, `prerequisite-save-status`,
  `prerequisite-delete-status`, `admin-prerequisites-icon-*`) tidak mengunci
  `htmlFor`/`id=`/`useId` sehingga tetap hijau tanpa perubahan. Tanpa cek
  smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-05: PR #305 — **Tiga field form `/admin/learners` dihubungkan ke
  label terlihatnya** — field **User ID** (~279), **Name** (~293), dan
  **Email** (~305) di `src/routes/admin/learners.tsx` kini memakai satu baris
  `const ids = { userId: useId(), name: useId(), email: useId() }` sesudah
  state `deleting` sebelum `handleImport`, dengan `htmlFor={ids.x}` sebagai
  atribut pertama label dan `id={ids.x}` sebagai atribut pertama input,
  sehingga pembaca layar mengumumkan nama bidang dan mengeklik label
  memfokuskan input. `type`/`value`/`onChange`/`required`/`disabled`/
  `className`/`placeholder`, teks label termasuk `*` dan petunjuk
  auto-generated, kontrol impor berkas yang sudah terhubung implisit, tombol,
  tabel, notice, dan copy tetap; tanpa `aria-label`/`aria-labelledby`/`role`/
  `name`/`tabIndex` baru. Hitungan berkas: `htmlFor` 3, `id=` 3, `useId` 4,
  `useId()` 3, `<label` 4, `<input` 4, `type="file"` 1, `type="text"` 2,
  `type="email"` 1, `type="button"` 7, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 3, `disabled=` 3, `aria-label=` 4. Test baru
  `tests/admin-learners-form-field-labels.test.ts` (penjaga statis wiring +
  urutan atribut, perilaku field, kontrol impor, hitungan, tanpa jalur data
  baru); `tests/admin-learners-button-focus.test.ts`,
  `tests/learner-delete-status.test.ts`, dan
  `tests/learners-import-status.test.ts` tidak mengunci atribut itu sehingga
  tidak diubah. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f`; `CI_PORT=9861
  CI_PREVIEW_PORT=9863`; lint 0 warning, smoke Playwright + PGlite).

- 2026-12-05: PR #304 — **Lima select `/admin/states` dihubungkan ke label
  terlihatnya** — dua filter toolbar (**Learner:**, **Concept:**) dan tiga
  field form **Track Knowledge State** (**Learner**, **Concept**, **Bloom
  Level**) di `src/routes/admin/states.tsx` kini memakai satu baris
  `const ids = { filterLearner, filterConcept, learner, concept, bloomLevel }`
  berisi lima `useId()`, dengan `htmlFor={ids.x}` sebagai atribut pertama
  label dan `id={ids.x}` sebagai atribut pertama setiap `<select>`, sehingga
  pembaca layar mengumumkan nama bidang dan mengeklik label memfokuskan
  select (WCAG 1.3.1/4.1.2). `value`/`onChange`/`required`/`className`/
  `<option>`, teks label (termasuk `*` dan titik dua), slider **Mastery
  Level** `aria-label="Mastery level"` PR #303, tombol, tabel, dan copy tetap.
  Hitungan berkas: `htmlFor` 5, `id=` 5, `useId` 6 (1 import + 5 panggilan),
  `aria-label=` 4, `<select` 5, `type="button"` 6, `type="submit"` 1,
  `aria-busy` 2, `aria-live` 2, `disabled=` 4. Test baru
  `tests/admin-states-select-field-labels.test.ts`;
  `tests/admin-states-range-slider-labels.test.ts` menyesuaikan hitungan
  `htmlFor`/`id=`/`useId` dan literal label Bloom Level;
  `tests/admin-states-icon-aria-hidden.test.ts` menyesuaikan literal label
  filter. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-admin-states-select`,
  `CI_PORT=9931 CI_PREVIEW_PORT=9933`).

- 2026-12-05: PR #303 — **Nama aksesibel slider Mastery Level
  `/admin/states`** — satu-satunya `<input type="range">` (~387, form
  **Track Knowledge State**) di `src/routes/admin/states.tsx` kini membawa
  tepat satu `aria-label="Mastery level"` di antara `onChange` dan
  `className`, jadi pembaca layar mengumumkan "slider" bersama nama bidang
  (WCAG 4.1.2). `type`/`min`/`max`/`value`/`onChange`/`className`, label
  terlihat + badge `getMasteryBadgeStyle`/`getMasteryLabel`, teks
  `0% (No Knowledge)`/`100% (Mastered)`, select Concept/Bloom, form, tabel,
  tombol, dan copy tetap; tanpa `id`/`htmlFor`/`aria-labelledby`/`role`/
  `name`/`tabIndex` baru. Hitungan berkas: `aria-label=` 4 (3 tombol tutup
  ikon-only + slider), `type="range"` 1, `<input` 1, `htmlFor` 0, `id=` 0,
  `type="button"` 6, `type="submit"` 1, `aria-busy` 2, `aria-live` 2,
  `disabled=` 4. Test baru `tests/admin-states-range-slider-labels.test.ts`
  (penjaga statis ekspresi persis + posisi, inti slider, label/badge/metadata,
  hitungan, tanpa jalur data baru); lima test penjaga hitungan hanya
  menyesuaikan `aria-label=` 3 → 4 (`admin-states-button-focus`,
  `admin-states-icon-aria-hidden`, `admin-states-icon-button-aria`,
  `knowledge-state-delete-status`, `knowledge-state-save-status`). Tanpa cek
  smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-05: PR #302 — **Nama aksesibel slider skor domain
  `/admin/psychometrics`** — satu-satunya `<input type="range">` (~633, di
  dalam `domains.map` seksi **Save Scores**) di
  `src/routes/admin/psychometrics.tsx` kini membawa tepat satu
  `aria-label={`${getDomainName(domain)} score`}` di antara `onChange` dan
  `className`, jadi pembaca layar mengumumkan "slider" bersama nama domain
  yang sudah terlihat (WCAG 4.1.2). `type`/`min`/`max`/`value`/`onChange`/
  `className`, nama domain `<span>`, metadata (`description`,
  `scoreInterpretation.low/high`, `educationalRelevance`), lima tombol, dan
  copy tetap; tanpa `id`/`htmlFor`/`aria-labelledby`/`role`/`name`/`tabIndex`
  baru. Hitungan berkas: `aria-label=` 3 (2 tombol tutup banner + slider),
  `type="range"` 1, `<input` 1, `htmlFor` 0, `id=` 0, `type="button"` 5,
  `type="submit"` 0, `aria-busy` 2, `aria-live` 1, `disabled=` 2. Test baru
  `tests/admin-psychometrics-range-slider-labels.test.ts` (penjaga statis
  ekspresi persis + posisi, inti slider, metadata, hitungan, tanpa jalur data
  baru); lima test penjaga hitungan hanya menyesuaikan `aria-label=` 2 → 3
  (`admin-psychometrics-accordion-a11y`, `admin-psychometrics-banner-close-aria`
  dua penjaga, `admin-psychometrics-button-focus`,
  `admin-psychometrics-icon-aria-hidden`, `psychometrics-save-status`). Tanpa
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-05: PR #301 — **Enam field teks form konsep `/admin/concepts`
  dihubungkan ke label terlihatnya** — field **Concept ID** (~316), **Name**
  (~331), **Domain** (~347), **Subdomain** (~363), **Description** (~375), dan
  **Tags** (~445) di `src/routes/admin/concepts.tsx` kini memakai satu objek
  `const ids = { conceptId: useId(), name: useId(), domain: useId(),
  subdomain: useId(), description: useId(), tags: useId() };` tepat sesudah
  `filterSelectId`; setiap `<label className="form-label">` mendapat
  `htmlFor={ids.x}` sebagai atribut pertama dan setiap field mendapat
  `id={ids.x}` sebagai atribut pertama (input Concept ID/Name/Subdomain/Tags,
  select Domain, textarea Description), jadi pembaca layar mengumumkan nama
  bidang dan mengeklik label memfokuskan field (WCAG 1.3.1/4.1.2), pola rumah
  `admin/questions.tsx`. `value`/`onChange`/`required`/`disabled`/`className`/
  placeholder, label terlihat termasuk `*`, struktur form/grid, tiga slider
  PR #298, label + select filter (`filterSelectId`), tombol, dan copy tetap;
  tanpa `aria-label`/`aria-labelledby`/`role`/`name`/`tabIndex` baru; kontrak
  Michi tidak disentuh. Hitungan berkas: `htmlFor` 7, `id=` 7, `useId()` 7,
  `aria-label=` 7, `type="range"` 3, `<input` 7, `type="button"` 7,
  `type="submit"` 1, `aria-busy` 2, `aria-live` 2, `disabled=` 4. Test baru
  `tests/admin-concepts-form-field-labels.test.ts` (penjaga statis);
  `tests/admin-concepts-slider-labels.test.ts` mengganti penjaga "field lain
  tanpa wiring" menjadi "field lain berlabel `<label htmlFor>` tanpa
  `aria-label`" serta `htmlFor`/` id=` 1 → 7;
  `tests/admin-concepts-domain-filter-label.test.ts` hanya menyesuaikan
  `useId()` 1 → 7, `<label htmlFor=` 1 → 7, dan `htmlFor` 1 → 7. Tanpa cek
  smoke baru; penjaga baris smoke 2758 tetap. Satu entri log di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-05: PR #298 — **Nama aksesibel untuk tiga slider rentang form
  konsep `/admin/concepts`** — slider **Difficulty** (~389), **Cognitive
  Load** (~408), dan **Abstractness** (~427) di `src/routes/admin/concepts.tsx`
  kini masing-masing membawa tepat satu `aria-label` statis —
  `Difficulty (1-10)`, `Cognitive load`, dan `Abstractness` — ditempatkan
  sesudah `onChange` dan sebelum `className` (posisi rumah label input, pola
  PR #297), jadi pembaca layar mengumumkan nama bidang alih-alih hanya
  "slider" (WCAG 4.1.2). `type`/`min`/`max`/`value`/`onChange`/`className`,
  label terlihat beserta `<span>` nilainya, struktur form, dan copy tetap;
  tanpa `id`/`htmlFor`/`aria-labelledby`/`<label>`/`role`/`name`/`tabIndex`
  baru; keenam field teks/select/textarea form sengaja ditunda ke siklus
  berikutnya (lihat Tugas berikutnya). Hitungan berkas: `aria-label=` 7
  (4 lama + 3 baru), `type="range"` 3, `<input` 7, `htmlFor` 1, `id=` 1,
  `type="button"` 7, `type="submit"` 1, `aria-busy` 2, `aria-live` 2,
  `disabled=` 4. Test baru `tests/admin-concepts-slider-labels.test.ts`
  (penjaga statis); enam test penjaga hitungan menyesuaikan `aria-label=`
  4 → 7 (`admin-concepts-button-focus`,
  `admin-concepts-domain-filter-label`, `admin-concepts-icon-button-aria`,
  `admin-concepts-icon-aria-hidden`, `concept-save-status`,
  `concept-delete-status` — dua terakhir di luar daftar spek semula karena
  juga mengunci hitungan itu). Tanpa cek smoke baru; penjaga baris smoke
  2758 tetap. Satu entri log di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (TMPDIR subdirektori `/home`; port bebas sesi).

- 2026-12-05: PR #297 — **Nama aksesibel untuk tiga slider rentang
  `/profile`** — slider **skor** domain (~1888), slider **keyakinan** blok
  "How sure you are" (~1958), dan slider **subskala** blok "Parts" (~2057) di
  `src/routes/profile.tsx` kini masing-masing membawa tepat satu `aria-label`
  — `` `${domain.name} score` ``, `` `Confidence in ${domain.name}` ``, dan
  `` `${subscale.label} in ${domain.name}` `` — ditempatkan sesudah
  `onChange` dan sebelum `className` (posisi rumah label input), jadi
  pembaca layar mengumumkan nama domain/aspek alih-alih hanya "slider 50"
  (WCAG 4.1.2). `type`/`min`/`max`/`value`/`onChange`/`className`/`style`,
  teks terlihat, struktur kartu, dan copy tetap; tanpa
  `id`/`htmlFor`/`aria-labelledby`/`<label>`/`role`/`name` baru. Hitungan
  berkas: `aria-label=` 7 (4 lama + 3 baru), `type="range"` 3, `<input` 3,
  `type="button"` 23, `type="submit"` 0, `aria-labelledby` 3, `aria-busy` 6,
  `aria-live` 3, `aria-pressed` 7, `disabled=` 9. Test baru
  `tests/profile-range-slider-labels.test.ts` (penjaga statis); lima test
  penjaga hitungan menyesuaikan `aria-label=` 4 → 7
  (`profile-assessment-save-status`, `profile-assessment-status-sr-only`,
  `profile-batch-save-status`, `profile-icon-aria-hidden`,
  `profile-save-status`). Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-shiny-wizard`;
  `CI_PORT=9841 CI_PREVIEW_PORT=9843`; 3030 test, lint 0 warning).

- 2026-12-04: PR #295 — **Fokus keyboard pada tautan `/gaps` dan Review di
  Michi** — `/gaps` di `src/routes/edu-psychology.tsx` (~715) dan **Review di
  Michi** di `src/routes/japanese.tsx` (~128) kini mengakhiri kelas literalnya
  dengan `focus-visible:outline-2 focus-visible:outline-primary`, jadi pengguna
  keyboard melihat cincin fokus pada dua tautan literal terakhir di luar
  kontrak Michi. `href`, label, paragraf/kartu, ikon, kontrol lain yang sudah
  berfokus, dan `MichiSkillEvidence` tetap; tanpa atribut/state/handler baru.
  Hitungan berkas: `edu-psychology.tsx` `focus-visible` 6, `<a` 1, `<button` 2,
  `type="button"` 2, `aria-expanded` 2, `aria-controls` 2; `japanese.tsx`
  `focus-visible` 6, `<a` 4, `<button` 10, `type="button"` 8, `type="submit"` 2,
  `aria-busy` 5, `aria-pressed` 1, `disabled=` 5. Test baru
  `tests/edu-psychology-gaps-link-focus.test.ts` dan
  `tests/japanese-michi-review-link-focus.test.ts`; tiga penjaga hitungan
  menyesuaikan `focus-visible` 4 → 6. Tanpa cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-04: PR #294 — **Fokus keyboard pada tautan "Set up my learning
  plan" halaman `/profile`** — satu-satunya `<Link>` `src/routes/profile.tsx`
  (~830) di kartu empty state `{hasNoUsers && (...)}` **No learner yet** kini
  mengakhiri kelas literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard melihat indikator
  saat menekan Tab ke satu-satunya langkah setup di kartu itu. `to="/"`,
  label, heading, paragraf "Set up your learning plan first — it takes less
  than a minute.", ikon `AlertCircle` (`aria-hidden`), kartu, dan kontrol lain
  yang sudah berfokus tetap; tanpa atribut/state/handler baru. Hitungan berkas:
  `focus-visible` 51, pasangan utuh 24, `<Link` 1, `<a` 0, `<button` 20,
  `<motion.button` 3, `type="button"` 23, `type="submit"` 0, `aria-busy` 6,
  `aria-live` 3, `aria-pressed` 7, `disabled=` 9. Test baru
  `tests/profile-setup-plan-link-focus.test.ts`; lima test penjaga hitungan
  `focus-visible` 49 → 51 (dua juga menyesuaikan pasangan utuh 23 → 24). Tanpa
  cek smoke baru; penjaga baris smoke 2758 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp-cfe24f`; `CI_PORT=9931
  CI_PREVIEW_PORT=9933`).

- 2026-12-04: PR #293 — **Fokus keyboard pada tiga tautan quick actions
  halaman `/status`** — ketiga `<a>` literal di blok `{/* Quick Actions */}`
  `src/routes/status.tsx` (~593/~600/~607: **Run Functional Tests**,
  **View Gap Analysis**, **View Recommendations**) kini mengakhiri kelas
  literalnya dengan `focus-visible:outline-2 focus-visible:outline-primary`
  (kelas lama utuh, tanpa `focus:outline-none`), jadi pengguna keyboard
  melihat indikator fokus saat menekan Tab ke pintasan itu — `src/styles.css`
  tidak punya aturan `:focus-visible` global dan satu-satunya tombol halaman
  ini (**Refresh**, PR #230) sudah berfokus. `href` (`/tests`/`/gaps`/
  `/recommendations`), label, ikon `Activity`/`AlertTriangle`/`Sparkles`
  (`size={16}` + `aria-hidden`), pembungkus `<div className="mt-8 flex
  flex-wrap gap-4">`, urutan tautan, tombol **Refresh**
  (`type="button"`/`onClick={fetchStatus}`/`disabled={loading}`/`aria-busy=
  {loading}`), kartu status, baris `role="status"`, interval 30 detik, dan
  copy tetap. Hitungan berkas sesudah: `focus-visible` 8 (2 lama + 6 baru),
  `<a` 3, `<Link` 0, `<button` 1, `type="button"` 1, `aria-busy` 1,
  `aria-live` 1, `disabled=` 1. Test baru
  `tests/status-quick-actions-link-focus.test.ts` (penjaga statis kelas
  persis + urutan atribut, `href`/label/ikon, urutan tautan, tombol Refresh
  yang sudah berfokus, hitungan, tanpa jalur data baru);
  `tests/status-refresh-focus.test.ts` hanya menyesuaikan penjaga hitungan
  `focus-visible` 2 → 8. Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-04: PR #292 — **Fokus keyboard pada tautan daftar isi (Table of
  Contents) halaman `/about`** — template kelas literal `<a
  href={`#${section.id}`} …>` di dalam `sections.map` komponen
  `TableOfContents` `src/routes/about.tsx` (~158) kini diakhiri pasangan
  `focus-visible:outline-2 focus-visible:outline-primary` (kelas lama utuh,
  tanpa `focus:outline-none`), satu perubahan melayani kelima belas tautan,
  jadi pengguna keyboard melihat indikator fokus saat menekan Tab menuruni
  daftar isi — tautan TOC adalah satu-satunya elemen fokus di halaman itu
  (seluruh ikon About sudah `aria-hidden` PR #264; berkas tanpa
  `<Link>`/`<button>`) dan `src/styles.css` tanpa aturan `:focus-visible`
  global. Tanpa perubahan `href`, label `{section.label}`, daftar `sections`
  (15 entri), struktur nav/ul/li, ikon `ChevronRight`, atau copy. Hitungan
  berkas sesudah: `focus-visible` 2 (0 lama + 2 baru), `<a` 1 (template; 15
  tautan saat render), `<Link` 0, `<button` 0. Test baru
  `tests/about-toc-link-focus.test.ts` (penjaga statis);
  `tests/about-toc.test.ts` hanya menyesuaikan literal kelas tautan. Tanpa
  query/RPC/migrasi/dependensi baru. `npm run ci` utuh hijau sebelum merge.
  Catatan lingkungan: commit feat awal berasal dari sesi otomasi yang
  terputus di worktree lain (`crisp-knight`, branch lokal
  `feat/about-toc-link-focus-2`: `about.tsx` + dua test + draft entri
  `docs/ROADMAP.md` uncommitted, belum ter-push, tanpa PR — CI-nya terputus
  di tengah smoke meninggalkan `vite dev` yatim port 9841); siklus ini
  melanjutkannya tanpa mengubah isi kode, hanya melengkapi entri
  `docs/ROADMAP.md` dan badan pesan commit, lewat branch baru
  `feat/about-toc-link-focus-3`.

- 2026-12-04: PR #291 — **Fokus keyboard pada tiga tautan footer halaman
  password `/forgot-password` dan `/reset-password`** — **Back to sign in**
  (`forgot-password.tsx` ~91), **Ask for a new one** (~51), dan **Sign in**
  (~59, `reset-password.tsx`) kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-2 focus-visible:outline-primary` (kelas lama utuh,
  tanpa `focus:outline-none`), jadi pengguna keyboard melihat indikator fokus.
  Tanpa perubahan `to`, label, paragraf `role="alert"`/`role="status"`,
  tombol submit, handler, atau struktur. Hitungan sesudah: forgot
  `focus-visible` 4, `<Link` 1, `<button` 1; reset 6, `<Link` 2, `<button` 1.
  Test baru `tests/auth-footer-link-focus.test.ts`;
  `tests/auth-button-focus.test.ts` hanya menyesuaikan dua hitungan
  (forgot 2→4, reset 2→6). Tanpa query/RPC/migrasi/dependensi baru.
  `npm run ci` hijau (install, typecheck, lint 0/0, tests, build, anggaran
  bundel, CSP, smoke Playwright + PGlite).
- 2026-12-04: PR #290 — **Fokus keyboard pada dua tautan "How your data is
  handled" panel akun `/profile`** — tautan `<Link to="/privacy"
  className="font-medium text-primary hover:underline">` (kelas literal
  identik) di `src/components/ApiAccess.tsx` (~89, panel **Connect an AI
  assistant**) dan `src/components/DeleteAccount.tsx` (~57, panel **Your
  account**) kini mengakhiri kelasnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard melihat indikator
  fokus saat menekan Tab dari paragraf pendamping ke satu-satunya penjelasan
  privasi di panel itu. Tanpa perubahan `to="/privacy"`, label, paragraf,
  tombol, handler, `data-testid`, atau struktur panel; tanpa
  `focus:outline-none`; tautan `/privacy` di `sign-in.tsx` dan
  `src/routes/privacy.tsx` (PR #216/#241) tidak disentuh; kontrak Michi
  tidak disentuh. Hitungan berkas: `ApiAccess.tsx` `focus-visible` 10
  (8 lama + 2 baru), `<Link` 1, `<button` 3; `DeleteAccount.tsx`
  `focus-visible` 13 (11 lama + 2 baru), `<Link` 1, `<button` 3. Test baru
  `tests/privacy-explainer-link-focus.test.ts` (penjaga statis kelas persis +
  satu atribut kelas + perilaku + struktur + hitungan, tanpa jalur data
  baru); `tests/api-access-button-focus.test.ts` hanya menyesuaikan penjaga
  hitungan `focus-visible` 8 → 10; `tests/delete-account-keep-focus.test.ts`
  hanya 11 → 13. Tanpa cek smoke baru; penjaga baris smoke 2758 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (run pertama gagal hanya di smoke karena sesi paralel lain menjalankan
  `vite build` — lihat Catatan lingkungan; diulang utuh dan hijau).

- 2026-12-04: PR #289 — **Fokus keyboard pada dua tautan panel "About
  LearnGraph & your data" dashboard `/`** — tautan **Learn what makes
  LearnGraph different** (~139, `to="/about"`) dan lima tautan **Manage
  data** yang dirender `MANAGE_LINKS.map` (~155, satu kelas template dengan
  `to={l.href as any}` + `title={l.description}`) di `src/routes/index.tsx`
  kini mengakhiri kelas literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary` (tanpa `focus:outline-none`), jadi pengguna
  keyboard melihat indikator fokus saat menekan Tab melalui panel About yang
  terlipat. `to`/`title`, label, ikon `aria-hidden` (`ArrowRight`/`Info`/
  `ChevronDown`), data `MANAGE_LINKS` (`src/lib/dashboard.ts`), kelas kartu
  shortcut dan `<summary>` yang sudah berfokus, struktur panel
  `<details>`/`aria-labelledby="manage-heading"`, dan copy tetap. Hitungan
  berkas: `focus-visible` 10 (6 lama + 4 baru), `<Link` 3, `<summary` 1,
  `MANAGE_LINKS.map` 1, `focus-visible:ring-2` 2,
  `focus-visible:outline-none` 2, `<button` 0. Test baru
  `tests/dashboard-link-focus.test.ts` (penjaga statis kelas persis + satu
  atribut kelas, `to`/`title`/label/ikon/struktur panel, elemen yang sudah
  berfokus, `MANAGE_LINKS` lima entri, hitungan berkas, tanpa jalur data
  baru); `tests/dashboard-direct.test.ts`/`tests/dashboard.test.ts` tidak
  mengunci kelas tautan dan tidak diubah. Tanpa cek smoke baru; penjaga
  baris smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`;
  `CI_PORT=9791 CI_PREVIEW_PORT=9793`).

- 2026-12-04: PR #288 — **Fokus keyboard pada tujuh tautan halaman pelajaran
  `/learn/$conceptId`** — **Back to Today** atas (~177), **dashboard** (~191),
  tautan prasyarat **Builds on** (~286), tautan materi eksternal `<a>` (~370),
  **open the Japanese page** (~424), **Back to Today** di
  `<nav aria-label="Next step">` (~466), dan **Next: {lesson.next.name}**
  (~470) di `src/routes/learn.$conceptId.tsx` kini mengakhiri kelas literalnya
  dengan `focus-visible:outline-2 focus-visible:outline-primary`, jadi pengguna
  keyboard melihat indikator fokus saat menekan Tab melalui halaman pelajaran.
  `to`/`params`/`href`/`target`/`rel`, label/kondisional, ikon `aria-hidden`,
  penyerta `sr-only`, handler, kondisi render, serta ketiga tombol dan select
  learner yang sudah berfokus (pasangan `focus-visible:ring-2
  focus-visible:ring-primary`) tetap. Hitungan berkas: `focus-visible` 26 (12
  lama + 14 baru), `<Link` 6, `<a` 1, `<button` 5, `type="button"` 5,
  `type="submit"` 0, `aria-busy` 2, `aria-live` 2, `disabled=` 2. Test baru
  `tests/learn-lesson-link-focus.test.ts` (penjaga statis kelas persis +
  destinasi/params/href/target/rel + label/sr-only/ikon, tombol/select berfokus
  lama, hitungan, tanpa jalur data baru);
  `tests/learn-lesson-button-focus.test.ts` hanya menyesuaikan hitungan
  `focus-visible` 12 → 26. Tanpa cek smoke baru; penjaga baris smoke 2758
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9941
  CI_PREVIEW_PORT=9943`).

- 2026-12-04: PR #287 — **Fokus keyboard pada tujuh tautan teks kartu
  **Today** `StudyToday.tsx`** — **See snoozed reviews** (~788), **Add your
  first concept** (~838), **full learning path** (~849), **Open the lesson
  page/Open the lesson (N min)** (~876), **Why these? See the full learning
  path** (~934), **Review/Learn {step.name}** (~1154), dan **open the Japanese
  page** (~1183) kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-2 focus-visible:outline-primary`, jadi pengguna
  keyboard melihat indikator fokus saat menekan Tab melalui kartu Today. Kedua
  tautan yang sudah berfokus (**Continue your last lesson** ~991 dan chip
  **Most reviewed this week** ~1052) tidak disentuh. Destinasi
  (`/gaps`/`/admin/concepts`/`/recommendations`/`/learn/$conceptId` dua
  kali/`/japanese`), `params`, label/kondisional, `sr-only`, ikon `aria-hidden`,
  handler, dan kondisi render tetap; tanpa `focus:outline-none`,
  atribut/state/handler/query/RPC/migrasi/dependensi baru. Hitungan berkas:
  `focus-visible` 37, `<Link` 9, `aria-valuetext` 1, `role="progressbar"` 1.
  Test baru `tests/study-today-link-focus.test.ts` (penjaga statis kelas
  persis + atribut/destinasi, kedua tautan lama, hitungan, tanpa jalur data
  baru); `tests/study-today-unsnooze-status.test.ts` hanya menyesuaikan
  literal kelas **See snoozed reviews**. Tanpa cek smoke baru; penjaga baris
  smoke 2758 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run
  ci` utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`;
  `CI_PORT=9931 CI_PREVIEW_PORT=9933`).

- 2026-12-04: PR #286 — **Progress bar "Concepts mastered" kartu **Today**
  mengumumkan jumlah konsep yang dikuasai ke pembaca layar lewat
  `aria-valuetext`** — bar `role="progressbar"` `StudyToday.tsx` (~633) kini
  memuat `aria-valuetext={progress ? masteredLine(progress) : 'Progress'}`
  tepat sesudah `aria-valuenow` dan sebelum `className`, memakai helper
  `masteredLine` yang sama dengan dua bar `LearningOverview`/`/profile`
  (satu import baru dari `@/lib/profile`), sehingga pembaca layar mendengar
  "X of Y concepts mastered" alih-alih persen mentah; cabang null `'Progress'`
  mencerminkan placeholder baris terlihat. Semua atribut lama (`aria-label`,
  `aria-valuemin`/`aria-valuemax`/`aria-valuenow`, kelas, div lebar dalam),
  baris terlihat `data-testid="mastered-count"`, sub-baris, placeholder, dan
  struktur blok Progress tetap; tanpa handler/state/variabel/`role`/`aria-label`
  baru. Hitungan berkas: `role="progressbar"` 1, `aria-valuetext=` 1,
  `aria-label=` 10, `role="status"` 5, `masteredLine(` 1. Test baru
  `tests/study-today-progress-valuetext.test.ts` (penjaga statis cermin
  `tests/profile-progress-valuetext.test.ts`); `tests/study-today-refresh-status.test.ts`
  dan `tests/study-today-unsnooze-status.test.ts` tidak berubah dan tetap
  hijau. Cek smoke baru membaca `aria-valuetext` bar (bentuk
  `/^\d+ of \d+ concepts? mastered$/` dan diawali jumlah terlihat); penjaga
  baris `tests/skip-link.test.ts` disesuaikan 2748 → 2758. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-04: PR #285 — **Status selesai/belum kartu asesmen `/profile`
  diumumkan ke pembaca layar lewat teks `sr-only`** — kartu kuis
  per-domain tampilan **Cards** (~1353) kini diikuti `<span
  className="sr-only">{isCompleted ? 'Completed' : 'Not started'}</span>`
  tepat sesudah `)}` penutup blok ikon dua-keadaan dan sebelum `<div
  className="flex-1 min-w-0">`, dan baris asesmen batch tampilan **All
  questions** (~1522) diikuti `<span className="sr-only">{isCompleted ?
  'Completed' : allAnswered ? 'All questions answered' : 'Not started'}
  </span>` tepat sesudah `)}` penutup blok ikon tiga-keadaan dan
  sebelum `<div>` yang memuat `<h5>` — keduanya dibangun dari flag yang
  sama dengan yang menggerakkan ikonnya (`isCompleted`/`allAnswered`
  tanpa variabel baru) sehingga teks yang diumumkan tidak bisa
  melenceng dari yang terlihat; pembaca layar kini mendengar status
  kartu, bukan nama ikon tanpa makna. Kelima ikon status TETAP terlihat
  tanpa `aria-hidden` (penanda visual satu-satunya bagi pengguna lihat);
  tanpa `role`/`aria-live`/`aria-label`/`type`/handler/kelas baru.
  Handler/kelas/kondisi ikon, `data-testid={`quiz-card-${domainId}`}`/
  `data-done`, struktur kartu (`{assessment.shortName}`/
  `quizLengthLine`/skor/interpretasi), tombol **Save answers**/
  `submitBatchAssessments`, `motion.div` baris batch, dan tiga
  `className="sr-only"` lama (status saving ~1169/~1627/~1681) tidak
  berubah. Hitungan berkas: `className="sr-only"` 5 (3 lama + 2 baru),
  lima ikon status tetap tanpa `aria-hidden` (inventaris 32 ikon literal
  profile tidak berubah), `type="button"` 23, `focus-visible` 49,
  `aria-live` 3, `<button` 20, `role=` 10, `aria-label=` 4. Test baru
  `tests/profile-assessment-status-sr-only.test.ts` (penjaga statis:
  kedua span dengan ekspresi persis tepat sekali, posisi tepat sesudah
  blok ikon sebelum konten, teks persis hanya di kedua span, tiga
  sr-only lama, lima ikon tetap tanpa `aria-hidden`, hitungan berkas,
  tanpa jalur data baru); `tests/profile-icon-aria-hidden.test.ts`
  hanya menyesuaikan komentar `STATUS_ICONS`;
  `tests/profile-assessment-button-focus.test.ts` dan
  `tests/profile-quiz-toggles.test.ts` tetap hijau tanpa perubahan.
  Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (install, typecheck, lint 0 warning, tests, build, bundle
  budget, CSP, smoke; `TMPDIR=$HOME/.cache/learngraph-ci-tmp`,
  `CI_PORT=9891 CI_PREVIEW_PORT=9893` — tmpfs `/tmp/opencode` hanya
  2,1G bebas sehingga `$HOME/.cache` dipakai).

- 2026-12-04: PR #284 — **Dua ikon dekoratif terakhir `/domains`
  disembunyikan dari pembaca layar** — penutup audit ikon
  `src/routes/domains.tsx` setelah PR #247 (cermin PR #282 pada
  `admin/learners.tsx`, PR #280 pada `admin/states.tsx`). Audit lama PR
  #247 hanya mencari ikon literal bernama, jadi dua pola lolos: ikon kartu
  statistik `<Icon className="w-5 h-5" style={{...}} />` (dirender 4×
  lewat `statCards.map` — ikon `Brain`/`Layers`/`Link2`/`Zap` dari
  konfigurasi `icon`, di atas `{card.value}`/`{card.label}`) dan `<Layers
  size={16} className="text-muted-foreground" />` di samping teks
  **Category:** pada `GraphDetailPanel`. Keduanya kini memuat
  `aria-hidden="true"` sebagai atribut **terakhir** sebelum `/>`
  (sesudah `style` pada ikon kartu, sesudah `className` pada Layers)
  tanpa mengubah `className`/`style`/`size`/nama komponen; konfigurasi
  `statCards`, baris nilai/label kartu, panel **Category:** +
  `CATEGORY_COLORS`, tombol, dan copy tidak berubah. Hitungan berkas:
  11 pemakaian ikon lucide JSX (11 tersembunyi, 0 belum — audit ikon
  berkas tertutup), `aria-hidden` 11 okurensi (9 lama + 2 baru; 9 baris
  — baris mata ~588/~606 masing-masing memuat dua ikon), `focus-visible`
  6, `<button` 0, `<motion.button` 3, `type="button"` 3, `type="submit"`
  0, `aria-busy` 1, `aria-live` 1, `aria-pressed` 2. Test baru
  `tests/domains-stats-detail-icon-aria-hidden.test.ts` (penjaga statis:
  tag persis + atribut terakhir + versi tanpa atribut hilang, konteks
  `statCards`/nilai-label/**Category:**/`GraphDetailPanel` tetap, sembilan
  ikon tersembunyi lama tidak berubah, inventaris 11/11/0, hitungan
  berkas, tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/domains-icon-aria-hidden.test.ts` menyesuaikan hitungan
  `aria-hidden` 9 → 11 okurensi serta komentar header;
  `tests/domains-toolbar.test.ts` menyesuaikan satu penjaga hitungan
  `aria-hidden="true"` seluruh halaman 9 → 11 beserta komentarnya (spek
  semula menyebut test toolbar tak berubah, tetapi penjaga hitungan per
  halaman wajib ikut bergeser — cermin PR #283); test domains lain tetap
  hijau tanpa perubahan. Catatan: branch `feat/domains-icon-aria-hidden`
  sampai `-3` sudah dipakai/tergabung dari sesi-sesi sebelumnya, jadi
  siklus ini memakai `feat/domains-icon-aria-hidden-4`. Dengan ini
  antrean ikon dekoratif non-Michi seluruh repo kosong (sisa "leads to"
  `data-entry.tsx` dikunci sengaja terlihat oleh lima test; ikon status
  `profile.tsx` sengaja terlihat — lihat Tugas berikutnya). `npm run ci`
  utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9851
  CI_PREVIEW_PORT=9853`).

- 2026-12-04: PR #283 — **Nama aksesibel empat tombol ikon-only halaman
  admin Learners + ikonnya disembunyikan** — pecahan kedua sekaligus
  penutup audit ikon `src/routes/admin/learners.tsx` setelah PR #282
  (cermin PR #281 pada `admin/states.tsx`, PR #279 pada
  `admin/prerequisites.tsx`, PR #276 pada `admin/concepts.tsx`, PR #274
  pada `admin/psychometrics.tsx`). Tombol tutup banner galat kini
  `aria-label="Dismiss error message"` (persis PR #274), tombol tutup
  form `aria-label="Close the form"` (persis PR #276), tombol per-baris
  **Edit** `aria-label={`Edit ${learner.name}`}`, dan tombol per-baris
  **Delete** `aria-label={`Delete ${learner.name}`}` (`learner.name` =
  teks sel Learner tabel) — masing-masing tepat sesudah `type="button"`
  dan sebelum `onClick` — lalu keempat ikonnya (`X` ×2, `Edit`,
  `Trash2`) mendapat `aria-hidden="true"` sebagai atribut terakhir
  sebelum `/>`. `title="Edit"`/`title="Delete"` tetap; handler,
  `disabled`/`aria-busy`, kelas, banner, form, tabel, filter, dan copy
  tidak berubah. Hitungan berkas: 14 pemakaian ikon lucide (14
  tersembunyi, 0 belum), `aria-hidden` 14 okurensi (14 baris),
  `aria-label=` 4, `title="Edit"` 1, `title="Delete"` 1,
  `focus-visible` 16, `<button` 8, `type="button"` 7, `type="submit"` 1,
  `aria-busy` 2, `aria-live` 3, `role=` 18, `className="sr-only"` 3,
  `disabled=` 3. Test baru
  `tests/admin-learners-icon-button-aria.test.ts` (penjaga statis);
  `tests/admin-learners-icon-aria-hidden.test.ts` menyesuaikan inventaris
  14/10/4 → 14/14/0 serta `aria-hidden` 10 → 14 okurensi dan
  `aria-label=` 0 → 4; `tests/admin-learners-button-focus.test.ts` dan
  `tests/learner-delete-status.test.ts` menyesuaikan literal ikon menjadi
  versi ber-`aria-hidden` serta `aria-label=` 0 → 4;
  `tests/learners-import-status.test.ts` menyesuaikan satu penjaga
  `aria-label=` 0 → 4 (spek semula menyebut test itu tak diubah, tetapi
  penjaga hitungan `aria-label=` per halaman wajib ikut bergeser —
  cermin `tests/knowledge-state-save-status.test.ts` pada PR #281). Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9841
  CI_PREVIEW_PORT=9843`).

- 2026-12-04: PR #282 — **Sembilan ikon dekoratif halaman admin Learners
  disembunyikan dari pembaca layar** — pecahan pertama audit ikon
  `src/routes/admin/learners.tsx` (cermin PR #280 pada `admin/states.tsx`;
  satu-satunya ikon yang sudah tersembunyi adalah `Upload` di label
  **Import from a file**, PR #219). `AlertCircle` layar galat DB (~140),
  `Users` header (~171), `AlertCircle` banner galat (~189), `Plus` tombol
  toolbar **Add Learner** (~214), `Save` tombol submit kondisional
  **Create**/**Update** (~314), `Loader2` spinner (~337), `Users` empty
  state **No learners yet** (~347), `Plus` empty state **Add Learner**
  (~354), dan `User` avatar sel tabel (~399) kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa mengubah
  `className`/ukuran/warna/nama komponen, jadi pembaca layar tidak lagi
  membacakan nama ikon di samping teks pendampingnya. Empat ikon tombol
  ikon-only (`X` w-4 tutup banner ~196, `X` w-5 tutup form ~265, `Edit`
  ~425 ber-`title="Edit"`, `Trash2` ~435 ber-`title="Delete"`/
  `disabled`/`aria-busy`) sengaja dibiarkan terlihat untuk pecahan
  berikutnya (pola PR #274/#279/#281: beri nama lalu sembunyikan); handler,
  `type`, `disabled`/`aria-busy`, `title`, kelas, banner, form, tabel,
  filter, struktur, dan copy tetap. Hitungan berkas: 14 pemakaian ikon
  lucide (10 tersembunyi, 4 belum), `aria-hidden` 10 (10 baris),
  `aria-label=` 0, `title="Edit"` 1, `title="Delete"` 1, `focus-visible` 16,
  `<button` 8, `type="button"` 7, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 3, `role=` 18, `className="sr-only"` 3, `disabled=` 3. Test
  baru `tests/admin-learners-icon-aria-hidden.test.ts` (penjaga statis:
  kesembilan tag memuat atribut terakhir tepat sekali dan versi tanpa
  atribut hilang, empat ikon tombol tetap terlihat di dalam tombolnya yang
  utuh beserta handler/title/disabled/aria-busy/kelas persis, `Upload` lama
  tidak berubah, inventaris 14/10/4, teks pendamping, hitungan berkas, tanpa
  jalur data baru); `tests/admin-learners-button-focus.test.ts` hanya
  menyesuaikan literal `Plus` ×2 dan `Save` menjadi versi ber-`aria-hidden`;
  `tests/learner-delete-status.test.ts` dan
  `tests/learners-import-status.test.ts` tidak diubah (keduanya mengunci
  `Trash2`/`Upload` yang tetap). Tanpa cek smoke baru; penjaga baris smoke
  2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci`
  utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`;
  `CI_PORT=9821 CI_PREVIEW_PORT=9823`).

- 2026-12-04: PR #281 — **Tiga tombol ikon-only halaman admin Knowledge
  States diberi nama aksesibel dan ikonnya disembunyikan dari pembaca
  layar** — tombol tutup banner galat (~231), tombol tutup form (~324), dan
  tombol **Delete** per baris (~551) di `src/routes/admin/states.tsx` kini
  memuat `aria-label` tepat sesudah `type="button"` dan sebelum
  `onClick` — `"Dismiss error message"`, `"Close the form"`, dan
  `Delete the knowledge state for ${getLearnerName(state.userId)} on
  ${getConceptName(state.conceptId)}` (kedua helper sudah ada) — lalu ikon
  `X` ×2 dan `Trash2` mendapat `aria-hidden="true"` sebagai atribut
  terakhir, jadi pembaca layar tidak lagi hanya mengumumkan "button" tanpa
  konteks. `title="Delete"`, `disabled={deleting !== null}`,
  `aria-busy`, kelas persis ketiga tombol, banner/form/tabel/filter, dan
  sepuluh ikon dekoratif PR #280 tetap. Hitungan berkas: 13 pemakaian ikon
  lucide (13 tersembunyi, 0 belum — audit tertutup), `aria-hidden` 13 (13
  baris), `aria-label=` 3, `title="Delete"` 1, `focus-visible` 14,
  `<button` 7, `type="button"` 6, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 2, `role=` 19, `className="sr-only"` 2, `disabled=` 4.
  Test baru `tests/admin-states-icon-button-aria.test.ts`;
  `tests/admin-states-icon-aria-hidden.test.ts` menyesuaikan inventaris
  13/10/3 → 13/13/0, hitungan `aria-hidden` 10 → 13, dan `aria-label=`
  0 → 3; `tests/admin-states-button-focus.test.ts` serta dua test status
  hanya menyesuaikan literal ikon/`aria-label`. Tanpa cek smoke baru;
  penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-04: PR #280 — **Sepuluh ikon dekoratif halaman admin Knowledge
  States disembunyikan dari pembaca layar** — pecahan pertama audit ikon
  `src/routes/admin/states.tsx` (cermin PR #278 pada
  `admin/prerequisites.tsx`). Berkas ini merender 13 pemakaian ikon lucide
  tanpa `aria-hidden` sama sekali; sepuluh di antaranya dekoratif karena teks
  pendampingnya sudah menyampaikan maknanya: `AlertCircle` layar galat DB di
  atas `Database error: {dbError.message}`, `BarChart3` header di samping
  `<h1>` **Knowledge States**, `AlertCircle` banner galat di samping
  `{error}`, `AlertTriangle` banner peringatan "at least 1 learner and 1
  concept", `Plus` di dalam kedua tombol berlabel **Add Knowledge State**
  (toolbar dan empty state), `Save` di dalam tombol submit **Save**,
  `Loader2` spinner di atas **Loading knowledge states...**, `BarChart3`
  empty state di atas **No knowledge states yet**, dan `User` avatar gradien
  sel tabel di samping `{getLearnerName(state.userId)}`. Kesepuluh tag kini
  memuat `aria-hidden="true"` sebagai atribut **terakhir** sebelum `/>`
  tanpa mengubah `className`/nama komponen. Tiga ikon tombol ikon-only
  sengaja tetap terlihat dan dikunci test — dua `X` (tutup banner galat,
  tutup form) dan `Trash2` (**Delete** per baris ber-`title="Delete"`) —
  karena menyembunyikannya butuh `aria-label` tombol dulu (tugas siklus
  berikutnya). Tidak ada `type`/`aria-busy`/live region/`aria-label`/`role`/
  `tabIndex`/handler baru; tombol, banner, form, tabel, filter
  learner/concept, empty state, spinner, struktur, dan copy tidak berubah;
  kontrak Michi `src/components/michi/` tidak disentuh. Hitungan berkas
  sesudah: 13 pemakaian ikon lucide (10 tersembunyi, 3 belum), `aria-hidden`
  10 (10 baris), `aria-label=` 0, `title="Delete"` 1, `focus-visible` 14,
  `<button` 7, `type="button"` 6, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 2, `role=` 19, `className="sr-only"` 2, `disabled=` 4. Test
  baru `tests/admin-states-icon-aria-hidden.test.ts` (penjaga statis:
  kesepuluh tag memuat `aria-hidden="true"` tepat sekali dengan atribut
  terakhir dan versi tanpa atribut hilang, tiga ikon tombol ikon-only tetap
  tanpa atribut di dalam tombolnya yang utuh, inventaris 13/10/3, teks
  pendamping layar galat/heading/banner/label tombol/empty state/avatar
  tetap, hitungan berkas, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/admin-states-button-focus.test.ts` dan
  `tests/knowledge-state-save-status.test.ts` hanya menyesuaikan literal
  ikon `Save` menjadi versi ber-`aria-hidden`;
  `tests/knowledge-state-delete-status.test.ts` tidak diubah. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-04: PR #279 — **Nama aksesibel tiga tombol ikon-only halaman admin
  Prerequisites + ikonnya disembunyikan** — pecahan kedua sekaligus penutup
  audit ikon `src/routes/admin/prerequisites.tsx` (cermin PR #274 pada
  `admin/psychometrics.tsx` dan PR #276 pada `admin/concepts.tsx`). Setelah
  PR #278 menyembunyikan sebelas ikon dekoratif, tiga ikon tersisa duduk di
  tombol yang hanya berisi ikon tanpa teks: tutup banner galat
  (`onClick={() => setError('')}`), tutup form
  (`onClick={() => setShowForm(false)}`), dan **Delete** per baris
  (`onClick={(e) => handleDelete(edge.from, edge.to, e.currentTarget)}`,
  `title="Delete"`, `disabled`/`aria-busy`). Ketiganya kini memuat
  `aria-label` tepat sesudah `type="button"` dan sebelum `onClick` —
  `aria-label="Dismiss error message"` (persis PR #274), `aria-label="Close
  the form"` (persis PR #276), dan `aria-label={`Delete
  ${getConceptName(edge.from)} to ${getConceptName(edge.to)}`}` (baris =
  relasi prerequisite from → to; `getConceptName` sudah ada) — lalu ikon
  `<X className="w-4 h-4" />`, `<X className="w-5 h-5
  text-muted-foreground" />`, dan `<Trash2 className="w-4 h-4" />` menjadi
  versi ber-`aria-hidden="true"` sebagai atribut **terakhir** sebelum `/>`.
  `title="Delete"` tetap; handler, `disabled`/`aria-busy`, kelas, banner,
  form, tabel, struktur, dan copy tidak berubah; tanpa live
  region/`role`/`tabIndex`/`type` baru; kontrak Michi tidak disentuh.
  Hitungan berkas: 14 pemakaian ikon lucide (14 tersembunyi, 0 belum —
  audit ikon berkas tertutup), `aria-hidden` 14 (11 lama + 3 baru; 14
  baris), `aria-label=` 3, `title="Delete"` 1, `focus-visible` 14,
  `<button` 7, `type="button"` 6, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 2, `role=` 17, `className="sr-only"` 3, `disabled=` 5. Test
  baru `tests/admin-prerequisites-icon-button-aria.test.ts`; empat test lama
  (`admin-prerequisites-icon-aria-hidden`, `admin-prerequisites-button-focus`,
  `prerequisite-save-status`, `prerequisite-delete-status`) hanya
  menyesuaikan inventaris/literal ikon/hitungan `aria-label`. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9761
  CI_PREVIEW_PORT=9763`; 361 test). Catatan lingkungan: branch
  `feat/admin-prerequisites-icon-button-aria` sudah dipakai worktree lain,
  jadi siklus ini memakai `feat/admin-prerequisites-icon-button-aria-2`.

- 2026-12-04: PR #278 — **Sebelas ikon dekoratif halaman admin Prerequisites
  disembunyikan dari pembaca layar** — pecahan pertama audit ikon
  `src/routes/admin/prerequisites.tsx` (cermin PR #273 pada
  `admin/psychometrics.tsx` dan PR #275 pada `admin/concepts.tsx`). Berkas
  ini merender 14 pemakaian ikon lucide tanpa `aria-hidden` sama sekali;
  sebelas di antaranya dekoratif karena teks pendampingnya sudah
  menyampaikan maknanya: `AlertCircle` layar galat DB (di atas `Database
  error: {dbError.message}`), `GitBranch` header (di samping `<h1>`
  **Prerequisites**), `AlertCircle` banner galat (di samping `{error}`),
  `AlertTriangle` banner peringatan konsep < 2 (di samping teksnya),
  `Plus` di kedua tombol berlabel **Add Prerequisite** (toolbar dan empty
  state), `ArrowRight` konektor antar select berlabel **From
  (Prerequisite)**/**To (Dependent)**, `Save` di tombol submit **Create**,
  `Loader2` spinner (di atas **Loading prerequisites...**), `GitBranch`
  empty state (di atas **No prerequisites defined**), dan `ArrowRight`
  indikator relasi sel tabel (di samping badge `{edge.strength}`). Tag
  kini memuat `aria-hidden="true"` sebagai atribut terakhir sebelum `/>`
  tanpa mengubah `className`/ukuran/warna/nama komponen. Tiga pemakaian
  tersisa sengaja dibiarkan terlihat dan dikunci test (dua `X` — tombol
  tutup banner galat ~168 dan tutup form ~222 — serta `Trash2` tombol
  **Delete** per baris ~462, ber-`title="Delete"`) karena duduk di tombol
  ikon-only yang butuh `aria-label` dulu (pola PR #274/#276) — pecahan
  kedua siklus berikutnya (lihat Tugas berikutnya). Tanpa
  `type`/`aria-busy`/live region/`aria-label`/`role`/`tabIndex`/handler
  baru; tombol (termasuk pasangan fokus tujuh tombol dan `aria-busy`
  Create/Delete), banner, heading, tabel, empty state, spinner, struktur,
  dan copy tetap; kontrak Michi `src/components/michi/` tidak disentuh.
  Hitungan berkas: 14 pemakaian ikon lucide (11 tersembunyi, 3 belum),
  `aria-hidden` 11 (11 baris), `aria-label=` 0, `title="Delete"` 1,
  `focus-visible` 14, `<button` 7, `type="button"` 6, `type="submit"` 1,
  `aria-busy` 2, `aria-live` 2, `role=` 17, `className="sr-only"` 3,
  `disabled=` 5. Test baru
  `tests/admin-prerequisites-icon-aria-hidden.test.ts` (penjaga statis:
  kesebelas tag ber-atribut terakhir tepat sekali dan versi tanpa atribut
  hilang, tiga ikon tombol ikon-only tetap tanpa atribut di dalam
  tombolnya yang utuh, inventaris 14/11/3, teks pendamping tetap,
  hitungan berkas, tanpa `createServerFn`/`graphCall`/`rpc-schemas`/
  migrasi); `tests/admin-prerequisites-button-focus.test.ts` hanya
  menyesuaikan literal `Plus` ×2 dan `Save` versi ber-`aria-hidden`;
  `tests/prerequisite-save-status.test.ts` hanya literal `Save`;
  `tests/prerequisite-delete-status.test.ts` tidak diubah (mengunci
  `Trash2` yang masih terlihat). Tanpa cek smoke baru; penjaga baris
  smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/
  learngraph-ci-tmp`, CI_PORT=9751 CI_PREVIEW_PORT=9753).

- 2026-12-03: PR #277 — **Label aksesibel pemilih filter domain halaman
  admin Concepts + ikonnya disembunyikan** — pecahan ketiga penutup
  audit ikon `src/routes/admin/concepts.tsx` (setelah PR #275 dan
  #276). `<select>` filter domain toolbar sebelumnya tanpa nama
  aksesibel — satu-satunya penandanya ikon `Filter`, sehingga pembaca
  layar mengumumkan pemilih tanpa konteks apa yang difilter. Select kini
  berlabel nyata mengikuti pola pemilih learner `/progress` (`useId` +
  `<label htmlFor>` + `<select id>`): import `useId`
  (`import { useState, useMemo, useId } from 'react';`), `const
  filterSelectId = useId();` tepat sesudah state `filterDomain`,
  `<label htmlFor={filterSelectId} className="text-sm font-medium
  text-foreground">Domain</label>` sebelum `<select>`, dan
  `id={filterSelectId}` sebagai atribut pertama `<select>` sebelum
  `value={filterDomain}` — lalu ikon `Filter` menjadi `<Filter
  className="w-4 h-4 text-muted-foreground" aria-hidden="true" />`
  (atribut terakhir) karena label teks kini penandanya, menutup audit
  ikon: seluruh 14 pemakaian ikon lucide berkas ini tersembunyi.
  Handler `onChange={(e) => setFilterDomain(e.target.value)}`, kelas
  select persis `form-input py-2 min-w-[180px]`, opsi `<option
  value="">All Domains</option>` + `DOMAINS.map(...)`, logika
  `filteredConcepts` (`useMemo`), tombol (termasuk pasangan fokus
  delapan tombol dan `aria-label` keempat tombol ikon-only), form,
  banner, heading, empty state, struktur, dan copy tetap; tanpa live
  region/`role`/`tabIndex`/`type`/`aria-label`/`aria-busy` baru (label
  bukan `aria-label`); kontrak Michi `src/components/michi/` tidak
  disentuh. Hitungan berkas: 14 pemakaian ikon lucide (14 tersembunyi,
  0 belum), `aria-hidden` 14 (13 lama + 1 baru; 14 baris),
  `aria-label=` 4, `htmlFor=` 1, `<label htmlFor` 1, `useId` 1
  pemanggilan (plus import), `id={filterSelectId}` 1, `focus-visible`
  16, `<button` 8, `type="button"` 7, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 2, `role=` 2, `className="sr-only"` 2, `disabled=` 4.
  Test baru `tests/admin-concepts-domain-filter-label.test.ts` (penjaga
  statis: label ber-`htmlFor` + kelas persis + teks **Domain** tepat
  sekali dan berada di antara ikon Filter dan `<select
  id={filterSelectId}`, urutan select id → value → handler → kelas
  serta opsi dan logika filter, `useId` diimpor dan dipanggil tepat
  sekali sesudah state `filterDomain`, ikon `Filter` ber-`aria-hidden`
  tepat sekali dengan atribut terakhir dan versi tanpa atribut hilang,
  13 ikon tersembunyi lama tidak berubah, inventaris 14/14/0, hitungan
  berkas, tanpa live region/`role`/`tabIndex` baru, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/admin-concepts-icon-aria-hidden.test.ts` menyesuaikan
  inventaris 14/13/1 → 14/14/0 (`Filter` ber-`aria-hidden` pindah ke
  `HIDDEN_ICONS`, daftar `VISIBLE_ICONS` dihapus, penjaga "select tanpa
  label" diganti penjaga select berlabel, hitungan `aria-hidden` 13 →
  14 okurensi dan 14 baris); `tests/admin-concepts-icon-button-aria.
  test.ts` menyesuaikan inventaris hidden 13 → 14/unhidden 1 → 0,
  penjaga `Filter` terlihat menjadi versi tersembunyi di samping select
  berlabel, serta hitungan `aria-hidden` 13 → 14 okurensi dan 14 baris;
  test lain tidak diubah. Tanpa cek smoke baru; penjaga baris smoke
  2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run
  ci` utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`;
  `CI_PORT=9731 CI_PREVIEW_PORT=9733`). Catatan lingkungan: HEAD worktree
  sesi ini tertinggal di PR #234, jadi tugas diambil dari `automation/
  state.md` versi `origin/main` (e4ace4f) setelah fetch; branch dibuat
  dari sana.

- 2026-12-03: PR #276 — **Nama aksesibel empat tombol ikon-only halaman
  admin Concepts + ikonnya disembunyikan** — pecahan kedua audit ikon
  `src/routes/admin/concepts.tsx`, pola PR #274 (nama tombol dulu, baru
  sembunyikan ikonnya): tombol tutup banner galat (~237) kini
  `aria-label="Dismiss error message"` (persis PR #274), tombol tutup
  form (~294) `aria-label="Close the form"`, tombol **Edit** per kartu
  (~543) ``aria-label={`Edit ${concept.name}`}``, dan tombol **Delete**
  per kartu (~551) ``aria-label={`Delete ${concept.name}`}`` (pola
  template per-baris `src/routes/admin/questions.tsx` ~430/~438) —
  masing-masing tepat sesudah `type="button"` dan sebelum `onClick` —
  lalu keempat ikonnya (`<X className="w-4 h-4" />`, `<X
  className="w-5 h-5 text-muted-foreground" />`, `<Edit
  className="w-4 h-4" />`, `<Trash2 className="w-4 h-4" />`) kini
  ber-`aria-hidden="true"` sebagai atribut terakhir. `title="Edit"`/
  `title="Delete"` tetap; handler, `disabled`/`aria-busy` Delete, kelas
  (termasuk pasangan fokus), label, form, banner, struktur, dan copy
  tetap; tanpa live region/`role`/`tabIndex`/`type` baru. `Filter`
  (~266) sengaja tetap terlihat untuk pecahan ketiga (label select
  filter domain — lihat Tugas berikutnya). Hitungan berkas: 14 pemakaian
  ikon lucide (13 tersembunyi, 1 belum), `aria-hidden` 13 (9 lama + 4
  baru; 13 baris), `aria-label=` 4, `focus-visible` 16, `<button` 8,
  `type="button"` 7, `type="submit"` 1, `aria-busy` 2, `aria-live` 2,
  `role=` 2, `className="sr-only"` 2, `disabled=` 4. Test baru
  `tests/admin-concepts-icon-button-aria.test.ts` (penjaga statis:
  urutan atribut type → aria-label → onClick sebelum kelas, ikon
  ber-`aria-hidden` tepat sekali dan hidup di dalam tombolnya, sembilan
  ikon tersembunyi PR #275 tidak berubah, `Filter` tetap tanpa atribut,
  inventaris 14/13/1, hitungan berkas, tanpa jalur data baru);
  `tests/admin-concepts-icon-aria-hidden.test.ts` menyesuaikan inventaris
  14/9/5 → 14/13/1 (empat ikon pindah dari `VISIBLE_ICONS` ke
  tersembunyi), `aria-hidden` 13 okurensi/13 baris, `aria-label=` 4;
  `tests/admin-concepts-button-focus.test.ts` menyesuaikan empat literal
  ikon menjadi versi ber-`aria-hidden` serta `aria-label=` 0 → 4;
  `tests/concept-delete-status.test.ts` literal `Trash2` versi
  ber-`aria-hidden` serta `aria-label=` 0 → 4;
  `tests/concept-save-status.test.ts` hanya `aria-label=` 0 → 4. Tanpa
  cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9711
  CI_PREVIEW_PORT=9713`).

- 2026-12-03: PR #275 — **Sembilan ikon dekoratif halaman admin Concepts
  disembunyikan dari pembaca layar** — pecahan pertama audit ikon
  `src/routes/admin/concepts.tsx` (cermin PR #273): `<AlertCircle
  className="w-8 h-8 mx-auto mb-3" />` layar galat DB (~129), `<BookOpen
  className="w-6 h-6 text-emerald-500" />` header (~217), `<AlertCircle
  className="w-5 h-5 text-destructive" />` banner galat (~235), `<Plus
  className="w-4 h-4" />` tombol **Add Concept** toolbar (~260), `<Save
  className="w-4 h-4" />` submit **Create/Update** (~451), `<Loader2
  className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-3" />`
  spinner (~476), `<BookOpen className="w-8 h-8 text-muted-foreground" />`
  empty state (~486), `<Plus className="w-4 h-4 mr-2" />` tombol **Add
  Concept** empty state (~497), dan `<BookOpen className="w-6 h-6
  text-white" />` kartu konsep (~519) kini memuat `aria-hidden="true"`
  sebagai atribut **terakhir** sebelum `/>` tanpa mengubah `className`/
  nama komponen — pembaca layar tidak lagi membacakan nama ikon di samping
  teks pendampingnya. Lima pemakaian tersisa sengaja terlihat dan dikunci
  test: `Filter` (~265, select domain belum berlabel) dan empat ikon tombol
  ikon-only (`X` w-4 h-4 ~242, `X` w-5 h-5 ~299, `Edit` ~549, `Trash2`
  ~559) — pecahan berikutnya memberi `aria-label` lalu menyembunyikan
  ikonnya (pola PR #274). Tanpa `type`/`aria-busy`/live region/
  `aria-label` baru; tombol, form, banner, heading, empty state, spinner,
  struktur, dan copy tetap. Hitungan berkas: 14 pemakaian ikon lucide
  (9 tersembunyi, 5 belum), `aria-hidden` 9 (0 lama + 9 baru; 9 baris),
  `focus-visible` 16, `<button` 8, `type="button"` 7, `type="submit"` 1,
  `aria-busy` 2, `aria-live` 2, `role=` 2, `className="sr-only"` 2,
  `disabled=` 4, `aria-label=` 0. Test baru
  `tests/admin-concepts-icon-aria-hidden.test.ts` (penjaga statis:
  inventaris 14/9/5, atribut tepat sekali dan terakhir, lima ikon
  tersisa tanpa atribut, select domain tetap tanpa label, teks
  pendamping tetap, hitungan berkas, tanpa jalur data baru);
  `tests/admin-concepts-button-focus.test.ts`,
  `tests/concept-save-status.test.ts`, dan
  `tests/concept-delete-status.test.ts` hanya menyesuaikan literal ikon
  `Plus`/`Save`. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`;
  `CI_PORT=9881 CI_PREVIEW_PORT=9883`).

- 2026-12-03: PR #274 — **Nama aksesibel dua tombol tutup banner halaman
  admin Psychometrics** — setelah PR #273 menyembunyikan sebelas ikon
  dekoratif, dua `<X className="w-4 h-4" />` yang tersisa di
  `src/routes/admin/psychometrics.tsx` duduk di tombol tutup banner
  galat/sukses yang hanya berisi ikon tanpa teks, sehingga tombolnya tidak
  punya nama aksesibel sama sekali (pembaca layar hanya mengumumkan
  "button"). Tombol tutup banner galat kini memuat
  `aria-label="Dismiss error message"` dan tombol tutup banner sukses
  `aria-label="Dismiss success message"`, keduanya tepat sesudah
  `type="button"` dan sebelum `onClick`, dan kedua ikonnya menjadi
  `<X className="w-4 h-4" aria-hidden="true" />` (`aria-hidden` atribut
  terakhir) karena nama tombolnya sudah menggantikannya — menutup audit
  ikon berkas itu: seluruh 15 pemakaian ikon lucide tersembunyi (13 lama +
  2 baru; 15 baris). `type="button"`, `className` persis (termasuk
  pasangan `focus-visible`), handler `setError('')`/`setSuccess('')`,
  banner `AnimatePresence`/`motion.div` beserta ikon `AlertCircle`/
  `CheckCircle2` ber-`aria-hidden` dan teks `{error}`/`{success}`, state,
  dan copy tetap; tanpa live region/`role`/`tabIndex`/`aria-controls`/
  handler baru, `aria-label=` hanya 2 (kedua tombol tutup). Hitungan
  berkas: `aria-hidden` 15, `aria-label=` 2, `aria-expanded` 1,
  `focus-visible` 10, `<button` 5, `type="button"` 5, `type="submit"` 0,
  `aria-busy` 2, `aria-live` 1, `role=` 1, `disabled=` 2. Test baru
  `tests/admin-psychometrics-banner-close-aria.test.ts` (penjaga statis
  urutan atribut + kelas persis + ikon ber-`aria-hidden` + banner tetap +
  hitungan + tanpa jalur data baru);
  `tests/admin-psychometrics-icon-aria-hidden.test.ts` menyesuaikan
  inventaris 15/13/2 → 15/15/0 dan mengganti penjaga X terlihat menjadi
  penjaga X tersembunyi; `tests/admin-psychometrics-button-focus.test.ts`
  menyesuaikan dua literal ikon X;
  `tests/admin-psychometrics-accordion-a11y.test.ts` menyesuaikan hitungan
  `aria-hidden` 13 → 15 dan `aria-label=` 0 → 2;
  `tests/psychometrics-save-status.test.ts` menyesuaikan penjaga
  "no extra aria-label" menjadi memperbolehkan dua nama tombol tutup.
  Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9741
  CI_PREVIEW_PORT=9743`; 2816 test).

- 2026-12-03: PR #273 — **Sebelas ikon dekoratif halaman admin
  Psychometrics disembunyikan dari pembaca layar** — setelah PR #272
  menyembunyikan dua chevron akordeon, `src/routes/admin/psychometrics.tsx`
  masih merender 15 pemakaian ikon lucide dengan 13 belum `aria-hidden`.
  Sebelas ikon dekoratif yang teks pendampingnya sudah menyampaikan makna
  kini memuat `aria-hidden="true"` sebagai atribut terakhir sebelum `/>`
  tanpa mengubah `className`/ukuran/warna/nama komponen: `AlertCircle`
  layar galat DB (~289), `Brain` header (~320), `AlertCircle` banner galat
  (~338), `CheckCircle2` banner sukses (~360), `User` label learner
  (~382), `Loader2` spinner (~406), `Brain` empty state (~416), `Brain`
  kartu **Learning Style** (~441), `Brain` kartu **Cognitive Profile**
  (~486), serta `RefreshCw` (~544) dan `Save` (~554) di dalam tombol
  **Compute Profiles**/**Save Scores**. Dua chevron akordeon yang sudah
  tersembunyi tidak berubah; dua `<X className="w-4 h-4" />` tombol tutup
  banner sengaja tetap terlihat (tombolnya hanya berisi ikon, butuh
  `aria-label` — tugas berikutnya) dan dikunci test. Tombol (termasuk
  `aria-expanded` akordeon dan pasangan fokus kelima tombol), banner,
  heading, label, empty state, spinner, struktur, dan copy tidak berubah.
  Hitungan berkas: 15 pemakaian ikon lucide (13 tersembunyi, 2 belum),
  `aria-hidden` 13 (2 lama + 11 baru; 13 baris), `aria-expanded` 1,
  `focus-visible` 10, `<button` 5, `type="button"` 5, `type="submit"` 0,
  `aria-busy` 2, `aria-live` 1, `role=` 1, `disabled=` 2, `aria-label=` 0.
  Test baru `tests/admin-psychometrics-icon-aria-hidden.test.ts` (penjaga
  statis + inventaris + teks pendamping + hitungan + tanpa jalur data
  baru); `tests/admin-psychometrics-button-focus.test.ts` dan
  `tests/psychometrics-save-status.test.ts` hanya menyesuaikan literal
  ikon `RefreshCw`/`Save`; `tests/admin-psychometrics-accordion-a11y.test.ts`
  hanya menyesuaikan hitungan `aria-hidden` 2 → 13 okurensi dan 13 baris
  serta komentar header. Tanpa cek smoke baru; penjaga baris smoke 2748
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. Gerbang
  `npm run ci` dijalankan sebelum merge.

- 2026-12-03: PR #272 — **Akordeon kategori domain halaman admin
  Psychometrics mengumumkan keadaan bentang dan menyembunyikan
  chevronnya** — tombol header akordeon kategori domain
  `src/routes/admin/psychometrics.tsx` (~572, `<button type="button"
  onClick={() => toggleCategory(category)}` dalam
  `Object.entries(DOMAIN_CATEGORIES).map` pada kartu **Domain Scores by
  Category**) kini memuat `aria-expanded={expandedCategories.has(category)}`
  sebagai baris tepat sesudah `onClick` dan sebelum `className`
  (mengikuti pola `profile.tsx` ~1771 dan `data-entry.tsx` ~1079; di
  berkas ini `expandedCategories` adalah `Set`, jadi `.has(category)`
  bukan `.includes`; tanpa `aria-controls` karena panel skor belum
  ber-`id`), sehingga pembaca layar tahu kategori sedang bentang atau
  tidak. Kedua indikator chevron kini tersembunyi karena redundan dengan
  atribut tersebut: `<ChevronDown className="w-5 h-5
  text-muted-foreground" aria-hidden="true" />` (~579, cabang benar) dan
  `<ChevronRight className="w-5 h-5 text-muted-foreground"
  aria-hidden="true" />` (~581, cabang salah) — `aria-hidden="true"`
  sebagai atribut terakhir sebelum `/>`. `className` header, handler,
  `type`, kedua cabang, pembungkus `<div className="flex items-center
  gap-3">`, kedua `<span>` label (`{category}` dan `({domains.length}
  domains)`), baris titik skor per-domain, `motion.div` kartu
  `glass-card overflow-hidden`, `AnimatePresence`/panel skor, dan copy
  tidak berubah; 11 ikon lain berkas itu (Brain×4, X×2, AlertCircle×2,
  CheckCircle2, User, Loader2, RefreshCw, Save) sengaja dibiarkan
  terlihat — tugas berikutnya. Hitungan berkas: `aria-hidden` 2 (0 lama
  + 2 baru; 2 baris), `aria-expanded` 1, `focus-visible` 10 (tetap —
  lima tombol), `<button` 5, `type="button"` 5, `type="submit"` 0,
  `aria-busy` 2, `aria-live` 1, `role=` 1, `disabled=` 2, `aria-label=`
  0. Test baru `tests/admin-psychometrics-accordion-a11y.test.ts`
  (penjaga statis + struktur + hitungan + tanpa jalur data baru);
  `tests/admin-psychometrics-button-focus.test.ts` mengubah dua penjaga
  `aria-expanded` (false/0 → true/1), dua literal chevron menjadi versi
  ber-`aria-hidden`, judul satu kasus, dan komentar header;
  `tests/data-entry-psychometric-accordion-a11y.test.ts` mengubah penjaga
  "admin accordion" (hitungan `aria-expanded` 0 → 1, wiring `Set.has`
  sendiri) dan komentarnya; `tests/psychometrics-save-status.test.ts`
  tidak terpengaruh. Tanpa cek smoke baru; penjaga baris smoke 2748
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci`
  utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`;
  `CI_PORT=9721 CI_PREVIEW_PORT=9723`; 2796 test, lint 0 warning, smoke
  53 PASS).

- 2026-12-03: PR #270 — **Akordeon kategori psikometrik Data Entry
  mengumumkan keadaan bentang dan menyembunyikan chevronnya** — tombol
  header akordeon kategori psikometrik `src/routes/data-entry.tsx`
  (~1076, `<button type="button" onClick={() => toggleCategory(category)}`
  dalam `Object.entries(PSYCHOMETRIC_CATEGORIES).map`) kini memuat
  `aria-expanded={expandedCategories.includes(category)}` sebagai baris
  tepat sesudah `onClick` dan sebelum `className` (mengikuti pola
  `profile.tsx` ~1771; tanpa `aria-controls` karena panel belum
  ber-`id`), sehingga pembaca layar tahu kategori sedang bentang atau
  tidak. Kedua indikator chevron kini tersembunyi karena redundan dengan
  atribut tersebut: `<ChevronDown className="w-4 h-4"
  aria-hidden="true" />` (~1086, cabang benar) dan `<ChevronRight
  className="w-4 h-4" aria-hidden="true" />` (~1088, cabang salah) —
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>`.
  `className` header, handler, `type`, kedua cabang, jumlah skor
  `{domains.filter(…)}/{domains.length}`, `<span>` label,
  `AnimatePresence`/panel skor, dan copy tidak berubah; 29 pemakaian
  tersembunyi lama utuh; ikon sisa `ChevronDown w-6 h-6 animate-bounce`
  (~1510, konektor "leads to") sengaja tetap terlihat dan dikunci test;
  akordeon serupa `admin/psychometrics.tsx` (~574) tidak disentuh
  (tugas berikutnya). Hitungan berkas: 32 pemakaian ikon (31
  tersembunyi, 1 belum), `aria-hidden` 31 (29 lama + 2 baru; 31 baris),
  `aria-expanded` 1, `aria-label` 5, `role` 12, `tabIndex` 6,
  `aria-busy` 4, `aria-live` 5, `<button` 9, `<motion.button` 5,
  `type="button"` 10, `type="submit"` 4. Test baru
  `tests/data-entry-psychometric-accordion-a11y.test.ts` (penjaga statis
  + struktur + hitungan + tanpa jalur data baru; juga mengunci akordeon
  admin tidak tersentuh); `tests/data-entry-button-focus.test.ts`
  mengubah dua penjaga `aria-expanded` (false/0 → true/1) dan dua literal
  chevron menjadi versi ber-`aria-hidden`; keempat test
  `tests/data-entry-*-icon-aria-hidden.test.ts` hanya menghapus dua
  chevron dari `LEFT_VISIBLE` (3 → 1), inventaris 32/29/3 → 32/31/1,
  hitungan `aria-hidden` 29 → 31 okurensi dan 31 baris. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-03: PR #269 — **Empat ikon intro, toggle Form/JSON, dan heading
  psikometrik halaman Data Entry disembunyikan dari pembaca layar** —
  keempat tag lucide `src/routes/data-entry.tsx` kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa
  mengubah kelas/ukuran/warna/nama komponen: `<Sparkles className="w-6
  h-6 text-white" aria-hidden="true" />` (~562, di dalam pembungkus
  gradien intro di samping `<h2>` **Welcome to LearnGraph Data Entry**),
  `<FileText className="w-3 h-3 inline mr-1" aria-hidden="true" />`
  (~868, tombol toggle **Form**) dan `<Code className="w-3 h-3 inline
  mr-1" aria-hidden="true" />` (~882, tombol toggle **JSON**), serta
  `<Brain className="w-4 h-4" aria-hidden="true" />` (~1068, heading
  `<h3>` **Psychometric Scores (Optional) — 39 Domains**) — sehingga
  pembaca layar tidak lagi membacakan nama ikon ("sparkles",
  "file-text", "code", "brain") di samping teks pendamping yang sudah
  menyampaikan maknanya. 25 pemakaian tersembunyi lama tidak berubah;
  kartu intro, pembungkus gradien, tombol toggle (type/`onClick`/
  `cn(...)`/pasangan fokus), heading psikometrik, form, dan copy tidak
  disentuh. Tiga ikon sisa sengaja dibiarkan dan dikunci test: dua
  chevron akordeon psikometrik (menunggu `aria-expanded` — jadi tugas
  berikutnya) dan konektor `ChevronDown w-6 h-6 animate-bounce` (~1510).
  Hitungan berkas sesudah: 32 pemakaian ikon (29 tersembunyi, 3 belum),
  `aria-hidden` 29 (25 lama + 4 baru; 29 baris), `aria-expanded` 0. Test
  baru `tests/data-entry-intro-toggle-icon-aria-hidden.test.ts` (penjaga
  statis: keempat tag beratribut tepat sekali + versi tanpa atribut
  hilang, 25 pemakaian lama tidak berubah, inventaris 32/29/3, struktur
  kartu intro/gradient/heading/toggle/psikometrik tetap, hitungan berkas,
  tanpa jalur data baru); `tests/data-entry-top-icon-aria-hidden.test.ts`,
  `tests/data-entry-summary-card-icon-aria-hidden.test.ts`, dan
  `tests/data-entry-section-heading-icon-aria-hidden.test.ts` hanya
  menghapus empat ikon ini dari LEFT_VISIBLE (7 → 3), inventaris
  32/25/7 → 32/29/3, hitungan `aria-hidden` 25 → 29 okurensi dan 29
  baris, serta menyesuaikan literal ikon toggle di penjaga toggle
  Form/JSON; `tests/data-entry-button-focus.test.ts` hanya menyesuaikan
  literal ikon toggle; empat test save-status tidak diubah. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9811
  CI_PREVIEW_PORT=9813`; install 163s, typecheck 50s, lint 0 warning,
  tests 413s, build 93s, bundle budget, CSP, smoke Playwright + PGlite).

- 2026-12-03: PR #268 — **Delapan ikon heading empat seksi halaman Data
  Entry disembunyikan dari pembaca layar** — kedelapan tag lucide
  `FileText`/`Plus` `w-5 h-5` heading `<h2>` empat seksi
  `src/routes/data-entry.tsx` (~803, ~852, ~1196, ~1237, ~1421, ~1480,
  ~1634, ~1687 — empat warna: emerald/purple/amber/cyan) kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa
  mengubah kelas/ukuran/warna/nama komponen, sehingga pembaca layar tidak
  lagi membacakan nama ikon ("file-text", "plus") sebelum heading
  **Learner Data Structure**/**Add New Learner**/**Concept Data
  Structure**/**Add New Concept**/**Prerequisite Edge Structure**/**Add
  Prerequisite Edge**/**Knowledge State Structure**/**Add/Update
  Knowledge State** yang sudah menyampaikan maknanya. Heading Form
  learners tetap bersarang di pembungkus `flex items-center justify-between
  mb-4` bersama toggle Form/JSON. 17 pemakaian tersembunyi lama (banner,
  layar galat DB, header, kartu overview, template tab, dua `Plus w-3
  h-3`, delapan ikon kartu ringkasan) tidak berubah; tujuh ikon sisa
  (`Sparkles`, `FileText w-3 h-3`, `Code w-3 h-3`, `Brain`, dua chevron
  akordeon psikometrik, `ChevronDown w-6 h-6 animate-bounce`) sengaja
  dibiarkan dan dikunci test. Hitungan berkas sesudah: 32 pemakaian ikon
  (25 tersembunyi, 7 belum), `aria-hidden` 25 (25 baris). Test baru
  `tests/data-entry-section-heading-icon-aria-hidden.test.ts` (penjaga
  statis kelas persis + struktur kartu Documentation/Form + heading/teks
  pendamping + Required Fields + toggle Form/JSON + inventaris + hitungan
  berkas, tanpa jalur data baru);
  `tests/data-entry-summary-card-icon-aria-hidden.test.ts` dan
  `tests/data-entry-top-icon-aria-hidden.test.ts` hanya menghapus delapan
  ikon heading dari LEFT_VISIBLE (15 → 7), inventaris 32/17/15 → 32/25/7,
  serta hitungan `aria-hidden` 17 → 25 okurensi dan 25 baris. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9791
  CI_PREVIEW_PORT=9793`; install 21s, typecheck 44s, lint 0 warning, 2763
  test, build, bundle budget, CSP, smoke Playwright + PGlite).

- 2026-12-03: PR #267 — **Delapan ikon empat kartu Data Type Summary Cards
  halaman Data Entry disembunyikan dari pembaca layar** — kedelapan tag
  lucide kartu ringkasan `src/routes/data-entry.tsx` kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa
  mengubah kelas/ukuran/warna/nama komponen: `<Users className="w-5 h-5
  text-emerald-500" aria-hidden="true" />` (~638) dan `<ArrowRight
  className="w-4 h-4 text-muted-foreground group-hover:text-emerald-500
  group-hover:translate-x-1 transition-all" aria-hidden="true" />` (~645,
  baris jumlah `{learners.length}`) kartu **Learners**, `<BookOpen
  className="w-5 h-5 text-purple-500" aria-hidden="true" />` (~658) dan
  `ArrowRight` ungu (~665) kartu **Concepts**, `<GitBranch className="w-5
  h-5 text-amber-500" aria-hidden="true" />` (~678) dan `ArrowRight` amber
  (~685, baris tautan **View in Graph**) kartu **Prerequisites**, serta
  `<BarChart3 className="w-5 h-5 text-cyan-500" aria-hidden="true" />`
  (~698) dan `ArrowRight` cyan (~705) kartu **Knowledge States** — empat
  varian `ArrowRight` dibedakan hanya warna `group-hover:text-…`.
  Kedelapanannya dekoratif: ikon kategori duduk di dalam pembungkus warna
  (`p-2.5 rounded-xl bg-<warna>-500/10 …`) di samping heading kartu,
  `ArrowRight` di baris bawah di samping jumlah/tautan. Sembilan
  `aria-hidden` lama tetap persis (banner, layar galat DB, header,
  `Info`/`Network` overview, template `<Icon>` tab, dua `Plus w-3 h-3`);
  `<motion.button>` pembungkus kartu (type/`onClick`/`whileHover`/
  `whileTap`/kelas `glass-card`/pasangan fokus), heading, deskripsi,
  jumlah, dan tautan tidak disentuh. Hitungan berkas: `aria-hidden` 17
  (9 lama + 8 baru; 17 baris), 32 pemakaian ikon (17 tersembunyi, 15
  sengaja terlihat untuk pecahan berikutnya), `aria-label` 5, `role` 12,
  `tabIndex` 6, `aria-busy` 4, `aria-live` 5, `<button` 9,
  `<motion.button` 5, `type="button"` 10, `type="submit"` 4. Test baru
  `tests/data-entry-summary-card-icon-aria-hidden.test.ts` (penjaga
  statis: kedelapan tag beratribut tepat satu kali, versi tanpa atribut
  hilang, 9 pemakaian lama tidak berubah, inventaris 32/17/15, struktur
  kartu/`motion.button`/heading/ekor tetap, hitungan berkas, tanpa jalur
  data baru); `tests/data-entry-motion-button-focus.test.ts` hanya
  menyesuaikan anchor `motionButtonAt('<Users … />')` dll. dan field
  `icon` array CARDS menjadi versi ber-`aria-hidden` (hitungan
  `/ArrowRight/` per kartu tetap 1); `tests/data-entry-top-icon-
  aria-hidden.test.ts` hanya menghapus delapan ikon kartu dari
  `LEFT_VISIBLE` dan penjaga panah yang masih terlihat, inventaris
  32/9/23 → 32/17/15, hitungan `aria-hidden` 9 → 17 okurensi dan 17
  baris, serta mengganti judul penjaga kartu ringkasan; test data-entry
  lain tidak berubah (tidak ada yang mengunci ikon kartu). Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9801
  CI_PREVIEW_PORT=9803`; install, typecheck, lint 0 warning, tests, build,
  bundle budget, CSP, smoke Playwright + PGlite). Catatan lingkungan:
  branch `feat/data-entry-summary-card-icon-aria-hidden` sudah dicek-out
  worktree lain (`sunny-star`), jadi siklus ini memakai branch baru
  `feat/data-entry-summary-card-icon-aria-hidden-2` dari commit yang sama.

- 2026-12-03: PR #266 — **Empat ikon atas halaman Data Entry disembunyikan
  dari pembaca layar** — empat tag lucide bagian atas
  `src/routes/data-entry.tsx` kini memuat `aria-hidden="true"` sebagai atribut
  terakhir sebelum `/>` tanpa mengubah kelas/ukuran/nama komponen:
  `<AlertCircle className="w-8 h-8 mx-auto mb-3" aria-hidden="true" />`
  (~421, layar galat DB `dbError` di atas teks `Database error:
  {dbError.message}` — urutan kelas literal berbeda dari pola halaman admin
  `mx-auto mb-3 h-8 w-8`), `<Database className="w-6 h-6 text-white"
  aria-hidden="true" />` (~457, pembungkus gradien header di samping `<h1>`
  **Data Entry**), `<Info className="w-4 h-4 text-primary" aria-hidden="true"
  />` (~576, heading **How It Works**), dan `<Network className="w-4 h-4
  text-emerald-500" aria-hidden="true" />` (~600, heading **Key Data
  Types**). Keempatnya dekoratif — teks di sampingnya sudah menyampaikan
  maknanya; sebelumnya pembaca layar membacakan nama ikon di samping teks
  pendampingnya. Lima `aria-hidden` lama tetap persis (`Check`/`AlertCircle
  w-5 h-5` banner, `<Icon>` template tab kategori, dua `Plus w-3 h-3`);
  `Database w-6 h-6 text-white` tidak tertukar dengan `Sparkles w-6 h-6
  text-white` yang sengaja dibiarkan. Hitungan berkas: `aria-hidden` 9
  (5 lama + 4 baru; 9 baris), 32 pemakaian ikon (9 tersembunyi, 23 sengaja
  terlihat untuk pecahan berikutnya), `aria-label` 5, `role` 12, `tabIndex`
  6, `aria-busy` 4, `aria-live` 5, `<button` 9, `<motion.button` 5,
  `type="button"` 10, `type="submit"` 4. Test baru
  `tests/data-entry-top-icon-aria-hidden.test.ts` (penjaga statis: keempat
  tag memuat atribut tepat satu kali dan versi tanpa atribut hilang, lima
  pemakaian tersembunyi lama tidak berubah, inventaris 32/9/23, ikon sisa
  tetap terlihat, blok layar galat DB dan teksnya, pembungkus gradien header
  dan heading Data Entry, kedua heading kartu overview, hitungan berkas,
  serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi); tidak ada
  test lama yang perlu disesuaikan (test data-entry lama tidak mengunci
  hitungan `aria-hidden` seluruh-berkas). Tanpa cek smoke baru; penjaga baris
  smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`;
  `CI_PORT=9711 CI_PREVIEW_PORT=9713`; install, typecheck, lint 0 warning,
  tests, build, bundle budget, CSP, smoke Playwright + PGlite).

- 2026-12-03: PR #265 — **Dua ikon layar galat DB halaman admin Quiz
  Questions dan Lesson Content disembunyikan dari pembaca layar** — dua tag
  `<AlertCircle className="mx-auto mb-3 h-8 w-8" />` di layar galat DB
  (`dbError`) `src/routes/admin/questions.tsx` (~186) dan
  `src/routes/admin/content.tsx` (~178) kini memuat `aria-hidden="true"`
  sebagai atribut terakhir sebelum `/>`; kelas, ukuran, nama komponen,
  pembungkus layar (`flex min-h-screen items-center justify-center
  bg-background`), blok `text-center text-destructive`, teks `Database
  error: {dbError.message}`, dan copy tetap. Paragraf galat sudah membawa
  seluruh maknanya, jadi ikon dekoratif; sebelumnya pembaca layar membacakan
  nama ikon ("alert-circle") di atas teks galat. Varian banner
  `<AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />` dan
  seluruh 11/8 pemakaian tersembunyi lama lainnya di kedua berkas tidak
  berubah. Hitungan berkas: `questions.tsx` `aria-hidden` 12 (11 lama + 1
  baru; 11 baris), 12 pemakaian ikon lucide (12 tersembunyi, 0 belum),
  `aria-label` 6, `role` 5, `tabIndex` 1, `<button` 7, `type="button"` 6,
  `type="submit"` 1; `content.tsx` `aria-hidden` 9 (8 lama + 1 baru; 8
  baris), 9 pemakaian ikon lucide (9 tersembunyi, 0 belum), `aria-label` 3,
  `role` 5, `tabIndex` 1, `<button` 5, `type="button"` 4, `type="submit"`
  1. Test baru `tests/admin-db-error-icon-aria-hidden.test.ts` (penjaga
  statis per berkas: tag memuat `aria-hidden="true"` tepat satu kali dan
  versi tanpa atribut hilang, varian `h-4 w-4 shrink-0` banner tetap
  tersembunyi, seluruh pemakaian tersembunyi lama tidak berubah, inventaris
  12/12/0 dan 9/9/0, blok layar galat DB dan teksnya tetap, hitungan berkas,
  serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi); tidak ada
  test lama yang perlu disesuaikan (test status simpan/hapus kedua berkas
  tidak mengunci hitungan `aria-hidden`). Tanpa cek smoke baru; penjaga baris
  smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-02: PR #264 — **Tiga ikon kartu "The Bottom Line" `/about`
  disembunyikan dari pembaca layar** — `<Fingerprint className="w-8 h-8
  text-white" />` (~1599, kartu **Deeply Personal**, gradien
  indigo-purple), `<ShieldCheck className="w-8 h-8 text-white" />` (~1606,
  kartu **100% Private**, emerald-green), dan `<BrainCircuit
  className="w-8 h-8 text-white" />` (~1613, kartu **Scientifically
  Grounded**, amber-orange) di `src/routes/about.tsx` kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>`; kelas, ukuran,
  nama komponen, pembungkus gradien, heading, paragraf, dan copy tetap.
  Audit ikon About tertutup: seluruh 55 pemakaian ikon lucide (53 literal +
  2 template `<Icon>`) kini tersembunyi; ikon tersembunyi lama dan varian
  lookalike (`ShieldCheck w-4 h-4` badge hero, `ShieldCheck w-5 h-5
  text-emerald-500` Privacy First, `Bot`/`GraduationCap`/`Users`/`Database`
  `w-6 h-6 text-white` Who Benefits) tidak berubah. Hitungan berkas:
  `aria-hidden` 55 (52 lama + 3 baru; 55 baris), ikon tanpa `aria-hidden` 0,
  `aria-label` 0, `role` 0, `tabIndex` 0, `<button` 0. Test baru
  `tests/about-bottom-line-icon-aria-hidden.test.ts` (penjaga statis:
  ketiga tag memuat `aria-hidden="true"` tepat satu kali dan versi tanpa
  atribut hilang, seluruh 52 pemakaian tersembunyi lainnya (39 tag berbeda)
  serta varian lookalike tetap, inventaris 55/55/0, pembungkus
  gradien/heading/paragraf ketiga kartu dan teks banner tetap, hitungan
  berkas, serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  sembilan test about lama (`about-icon`, `about-privacy-icon`,
  `about-chevron-icon`, `about-lightbulb-icon`, `about-gap-icon`,
  `about-scaffold-icon`, `about-benefits-icon`, `about-magic-moments-icon`,
  `about-technical-icon`) hanya menyesuaikan inventaris 52/3→55/0, hitungan
  `aria-hidden` 52→55, serta mengosongkan daftar masih-terlihat. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9721
  CI_PREVIEW_PORT=9723`).

- 2026-12-02: PR #262 — **Lima ikon dekoratif heading teknis halaman `/about`
  disembunyikan dari pembaca layar** — lima ikon lucide di samping heading
  seksi **Technical Deep Dive** `src/routes/about.tsx` (`Database` heading
  **Custom Dual-Graph Database Layer** ~1428, `Layers` heading kartu **Key
  Prefix Schema** ~1461, `GitBranch` heading kartu **BFS Graph Traversal**
  ~1477, `Search` heading kartu **Secondary Indexes** ~1492, `Zap` heading
  kartu **Atomic Batch Operations** ~1507) kini memuat `aria-hidden="true"`
  sebagai atribut terakhir sebelum `/>`; kelas, ukuran, nama komponen,
  heading, paragraf teknis, kartu statistik, butir daftar, dan `CodeBlock`
  tetap. Ikon yang sudah tersembunyi dan varian lookalike (`Database w-5 h-5
  text-primary` Privacy First, `Zap w-5 h-5 text-amber-500` ZPD Bridge,
  `Database w-6 h-6 text-white` Who Benefits) tidak berubah; tiga ikon kartu
  **The Bottom Line** (`Fingerprint`/`ShieldCheck`/`BrainCircuit` `w-8 h-8
  text-white`) sengaja tetap terlihat dan menjadi tugas siklus berikutnya.
  Hitungan berkas: 55 pemakaian ikon lucide (52 tersembunyi, 3 belum),
  `aria-hidden` 52 (47 lama + 5 baru; 52 baris), `aria-label` 0, `role` 0,
  `tabIndex` 0, `<button` 0. Test baru
  `tests/about-technical-icon-aria-hidden.test.ts` (penjaga statis: kelima
  tag memuat `aria-hidden="true"` tepat satu kali, versi tanpa atribut hilang,
  ikon tersembunyi dan varian lookalike tetap, tiga ikon Bottom Line tetap
  tanpa atribut, inventaris 55/52/3, heading/paragraf teknis tetap, hitungan
  berkas, tanpa jalur data baru); delapan test about lama (`about-icon`,
  `about-privacy-icon`, `about-chevron-icon`, `about-lightbulb-icon`,
  `about-gap-icon`, `about-scaffold-icon`, `about-benefits-icon`,
  `about-magic-moments-icon`) hanya menyesuaikan inventaris 47/8→52/3,
  hitungan `aria-hidden` 47→52, dan menghapus kelima tag dari daftar
  masih-terlihat. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`).

- 2026-12-02: PR #261 — **Lima ikon dekoratif kartu Magic Moments halaman
  `/about` disembunyikan dari pembaca layar** — `Target` (kutipan "How did it
  know I'd struggle with that?"), `Clock` ("I would have completely forgotten
  that!"), `Heart` ("This explanation actually makes sense to me!"),
  `AlertTriangle` ("I didn't even know I had that misconception!"), dan
  `RouteIcon` ("The path to my goal is actually achievable!") di
  `src/routes/about.tsx` kini memuat `aria-hidden="true"` sebagai atribut
  terakhir sebelum `/>`. Kelima pembungkus gradien, heading kutipan, paragraf
  deskripsi, kelas, dan ukuran tetap; ikon sisa (lima heading teknis dan tiga
  kartu Bottom Line) tetap terlihat. Hitungan berkas: 55 pemakaian ikon
  lucide, 47 tersembunyi, 8 belum; `aria-hidden` 47 (42 lama + 5 baru; 47
  baris), `aria-label` 0, `role` 0, `tabIndex` 0, `<button` 0. Test baru
  `tests/about-magic-moments-icon-aria-hidden.test.ts` (penjaga statis tag,
  lookalike berwarna, inventaris, heading/copy, hitungan berkas, tanpa jalur
  data baru); tujuh test about lama hanya menyesuaikan inventaris 42/13→47/8,
  hitungan `aria-hidden` 42→47, dan menghapus kelima ikon dari daftar
  masih-terlihat. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge.

- 2026-12-02: PR #260 — **Lima ikon dekoratif kartu Why This Matters dan
  Who Benefits halaman `/about` disembunyikan dari pembaca layar** —
  `<Zap className="w-5 h-5 text-blue-500" />` heading **Why This Matters**
  kartu biru seksi spaced repetition (~1144), `<GraduationCap
  className="w-6 h-6 text-white" />` kartu **Self-Directed Learners**
  (~1234), `<Users className="w-6 h-6 text-white" />` kartu **Teachers &
  Tutors** (~1244), `<Bot className="w-6 h-6 text-white" />` kartu **AI
  Application Builders** (~1254), dan `<Database className="w-6 h-6
  text-white" />` kartu **Curriculum Designers** (~1264) di
  `src/routes/about.tsx` kini memuat `aria-hidden="true"` sebagai atribut
  **terakhir** sebelum `/>` tanpa mengubah `className`/ukuran/nama
  komponen. Ikon yang sudah tersembunyi (ChevronRight TOC + sembilan
  butir, tujuh kartu Privacy First, tiga Lightbulb, delapan ikon How It
  Works/Knowledge Gap Detection, tiga heading kartu scaffold) tidak
  berubah; varian lookalike `Database w-5 h-5 text-indigo-500` dan `Zap
  w-4 h-4 text-pink-500` dari heading teknis, `Fingerprint`/
  `ShieldCheck`/`BrainCircuit` `w-8 h-8 text-white` Bottom Line, dan lima
  kartu Magic Moments tetap terlihat untuk siklus berikutnya. Tanpa
  `type`/`aria-busy`/live region/`aria-label`/`role`/`tabIndex`/handler
  baru; heading kartu, paragraf deskripsi, pembungkus gradien (`w-12 h-12
  rounded-xl bg-gradient-to-br …`), `CodeBlock` ASCII spaced repetition,
  teks, dan copy tidak berubah; kontrak Michi tidak disentuh. Hitungan
  berkas: 55 pemakaian ikon lucide (42 tersembunyi, 13 belum),
  `aria-hidden` 42 (37 lama + 5 baru; 42 baris), `aria-label` 0, `role`
  0, `tabIndex` 0, `<button` 0. Test baru
  `tests/about-benefits-icon-aria-hidden.test.ts` (penjaga statis); enam
  test about lama hanya menyesuaikan inventaris 37/18→42/13, hitungan
  `aria-hidden` 37→42, dan menghapus `Zap w-5 h-5 text-blue-500`/
  `Users w-6 h-6 text-white`/`Database w-6 h-6 text-white` dari daftar
  masih-terlihat. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9711
  CI_PREVIEW_PORT=9713`; install 164.9s, typecheck 42.5s, lint 0 warning,
  tests 465.7s, build, bundle budget, CSP, smoke Playwright + PGlite
  824.3s).
- 2026-12-02: PR #259 — **Tiga ikon dekoratif heading kartu strategi
  scaffold halaman `/about` disembunyikan dari pembaca layar** — `<Brain
  className="w-5 h-5 text-indigo-500" />` heading **Cognitive Scaffolds**
  (~971), `<ClipboardList className="w-5 h-5 text-emerald-500" />` heading
  **Procedural Scaffolds** (~1019), dan `<Users className="w-5 h-5
  text-pink-500" />` heading **Social Scaffolds** (~1041) di
  `src/routes/about.tsx` kini memuat `aria-hidden="true"` sebagai atribut
  **terakhir** sebelum `/>` tanpa mengubah `className`/ukuran/nama
  komponen; kartu keempat (Metacognitive Scaffolds) sudah tersembunyi
  sejak PR #257. Ikon yang sudah tersembunyi (ChevronRight TOC + sembilan
  butir, tujuh kartu Privacy First, tiga Lightbulb, delapan ikon How It
  Works/Knowledge Gap Detection) tidak berubah; varian lookalike `Users
  w-6 h-6 text-white` (Teachers & Tutors ~1244) dan `BrainCircuit w-8 h-8
  text-white` (Bottom Line ~1613, komponen berbeda dari `Brain`) tetap
  terlihat untuk siklus berikutnya. Tanpa `type`/`aria-busy`/live region/
  `aria-label`/`role`/`tabIndex`/handler baru; heading, paragraf
  deskripsi, butir `code` (mis. `CHECKLIST`, `WORKED_EXAMPLES`), teks, dan
  copy tidak berubah; kontrak Michi tidak disentuh. Hitungan berkas: 55
  pemakaian ikon lucide (37 tersembunyi, 18 belum), `aria-hidden` 37 (34
  lama + 3 baru; 37 baris), `aria-label` 0, `role` 0, `tabIndex` 0,
  `<button` 0. Test baru `tests/about-scaffold-icon-aria-hidden.test.ts`
  (penjaga statis); lima test about lama hanya menyesuaikan inventaris
  34/21→37/18, hitungan `aria-hidden` 34→37, dan menghapus `Users w-5 h-5
  text-pink-500` dari daftar masih-terlihat. Tanpa cek smoke baru; penjaga
  baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`; `CI_PORT=9721
  CI_PREVIEW_PORT=9723`). Catatan lingkungan: branch
  `feat/about-scaffold-icon-aria-hidden` sudah dicek-out worktree lain
  (`lucky-circuit`) tanpa commit, jadi siklus ini memakai branch baru
  `feat/about-scaffold-icon-aria-hidden-2` dari commit yang sama.

- 2026-12-02: PR #258 — **Delapan ikon dekoratif seksi How It Works dan
  Knowledge Gap Detection halaman `/about` disembunyikan dari pembaca
  layar** — `src/routes/about.tsx` merender delapan literal di samping
  heading/teks yang sudah bermakna: `<Users className="w-5 h-5
  text-indigo-500" />` heading **Graph A: The Learner Model** (~451),
  `<BookOpen className="w-5 h-5 text-purple-500" />` heading **Graph B: The
  Knowledge Model** (~468), `<Zap className="w-5 h-5 text-amber-500" />`
  heading **The ZPD Bridge: Where Magic Happens** (~486), `<XCircle
  className="w-5 h-5 text-red-500" />` kartu **Missing Gaps** (~517), `<Meh
  className="w-5 h-5 text-amber-500" />` kartu **Partial Gaps** (~539),
  `<Clock className="w-5 h-5 text-blue-500" />` kartu **Forgotten Gaps**
  (~561), `<AlertTriangle className="w-5 h-5 text-purple-500" />` kartu
  **Misconception Gaps** (~583), dan `<Heart className="w-5 h-5
  text-green-500" />` heading **Why This Matters** (~631); kedelapan kini
  mengakhiri tag dengan `aria-hidden="true"` sebagai atribut terakhir tanpa
  menghapus/mengubah `className`, ukuran, atau nama komponen. Ikon yang
  sudah tersembunyi (`ChevronRight` TOC + sembilan butir, tujuh kartu
  Privacy First, tiga `Lightbulb`) tidak berubah; sepuluh varian lookalike
  sengaja tetap terlihat untuk siklus berikutnya dan dikunci test
  (`ShieldCheck w-8 h-8 text-white`, `Database w-6 h-6 text-white`,
  `Database w-5 h-5 text-indigo-500`, `Users w-5 h-5 text-pink-500`,
  `Users w-6 h-6 text-white`, `Zap w-5 h-5 text-blue-500`, `Zap w-4 h-4
  text-pink-500`, `Clock w-5 h-5 text-white`, `Heart w-5 h-5 text-white`,
  `AlertTriangle w-5 h-5 text-white`). Hitungan berkas: 55 pemakaian ikon
  lucide (34 tersembunyi, 21 belum), `aria-hidden` 34 (34 baris),
  `aria-label` 0, `role` 0, `tabIndex` 0, `<button` 0. Test baru
  `tests/about-gap-icon-aria-hidden.test.ts` (penjaga statis tag persis,
  inventaris, heading/teks, hitungan, tanpa jalur data baru); empat test
  ikon `/about` lain hanya menyesuaikan inventaris 26/29→34/21, hitungan
  `aria-hidden` 26→34, dan memindahkan `XCircle w-5 h-5 text-red-500` ke
  daftar tersembunyi. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=$HOME/.cache/learngraph-ci-tmp`,
  `CI_PORT=9817 CI_PREVIEW_PORT=9819`).

- 2026-12-02: PR #257 — **Tiga ikon dekoratif `Lightbulb` halaman `/about`
  disembunyikan dari pembaca layar** — `src/routes/about.tsx` merender tiga
  `Lightbulb` di samping heading yang sudah bermakna (**Why Two Graphs?**
  `text-primary`, **Why This is Revolutionary** dan **Metacognitive
  Scaffolds** `text-amber-500`); ketiganya kini mengakhiri tag dengan
  `aria-hidden="true"` sebagai atribut terakhir tanpa menghapus/mengubah
  `className`, ukuran, atau nama komponen. `ChevronRight` TOC dan sembilan
  `ChevronRight` butir daftar yang sudah tersembunyi tidak berubah; varian
  lookalike (`ShieldCheck w-8 h-8 text-white`, `XCircle w-5 h-5 text-red-500`)
  serta ikon seksi lain tetap terlihat untuk siklus berikutnya. Hitungan
  berkas: 55 pemakaian ikon lucide (26 tersembunyi, 29 belum), `aria-hidden` 26
  (26 baris), `aria-label` 0, `role` 0, `tabIndex` 0, `<button` 0. Test baru
  `tests/about-lightbulb-icon-aria-hidden.test.ts` (penjaga statis tag persis,
  inventaris, heading/teks, hitungan, tanpa jalur data baru); tiga test ikon
  `/about` lain hanya menyesuaikan inventaris 23/32→26/29, hitungan
  `aria-hidden` 23→26, dan memindahkan ketiga `Lightbulb` ke daftar
  tersembunyi. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge; percobaan pertama gagal hanya di smoke karena tmpfs `/tmp` penuh
  (`errno -122`), ulang dengan `TMPDIR=$HOME/.cache/learngraph-ci-tmp` hijau
  utuh (`CI_PORT=9811 CI_PREVIEW_PORT=9813`).

- 2026-12-02: PR #256 — **Sembilan `ChevronRight` dekoratif daftar halaman
  `/about` disembunyikan dari pembaca layar** — lima butir **Technical
  Implementation** (~371–387: PostgreSQL, Better Auth, No server calls, Open
  source, Custom Graph DB) dan empat butir **How LearnGraph Uses This Data**
  (~941–953: neuroticism, visual learner, self-efficacy, extraversion) di
  `src/routes/about.tsx` kini mengakhiri tag
  `<ChevronRight className="w-4 h-4 text-primary mt-0.5 shrink-0"
  aria-hidden="true" />`, sehingga nama ikon tidak lagi dibacakan sebelum
  setiap butir. Kelas, ukuran, nama komponen, heading, butir, dan copy tetap;
  `ChevronRight w-3 h-3` daftar isi serta tiga `Lightbulb` dan ikon seksi lain
  sengaja belum disentuh. Hitungan berkas: 55 pemakaian ikon lucide (23
  tersembunyi, 32 belum), `aria-hidden` 23, `aria-label`/`role`/`tabIndex`/
  `<button` 0. Test baru `tests/about-chevron-icon-aria-hidden.test.ts`;
  `tests/about-icon-aria-hidden.test.ts` dan
  `tests/about-privacy-icon-aria-hidden.test.ts` hanya menyesuaikan inventaris
  14/41→23/32 dan hitungan `aria-hidden` 14→23. Satu entri log bertanggal di
  `docs/ROADMAP.md`; tanpa cek smoke baru, penjaga baris smoke 2748 tetap.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`;
  `CI_PORT=9751 CI_PREVIEW_PORT=9753`).

- 2026-12-02: PR #255 — **Tujuh ikon dekoratif kartu Privacy First halaman
  About disembunyikan dari pembaca layar** — `ShieldCheck w-5 h-5
  text-emerald-500` heading **What This Means For You** (~337), lima
  `CheckCircle2 w-4 h-4 text-emerald-500 mt-0.5 shrink-0` butir checklist
  (~342–358), dan `Database w-5 h-5 text-primary` heading **Technical
  Implementation** (~366) di `src/routes/about.tsx` kini mengakhiri tag-nya
  dengan `aria-hidden="true"`, sehingga nama ikon tidak lagi dibacakan di
  samping heading dan teks yang sudah bermakna. Kelas, ukuran, nama
  komponen, heading, butir checklist, dan copy tetap; varian lookalike
  (`ShieldCheck w-8`, `Database` putih/indigo, `CheckCircle` hijau) serta
  sembilan `ChevronRight w-4 h-4` dan tiga `Lightbulb` sengaja belum
  disentuh. Hitungan berkas: 55 pemakaian ikon lucide (14 tersembunyi, 41
  belum), `aria-hidden` 14, `aria-label`/`role`/`tabIndex`/`<button` 0.
  Test baru `tests/about-privacy-icon-aria-hidden.test.ts`;
  `tests/about-icon-aria-hidden.test.ts` hanya menyesuaikan inventaris
  7/48→14/41. Satu entri log bertanggal di `docs/ROADMAP.md`; tanpa cek
  smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9707
  CI_PREVIEW_PORT=9709`).

- 2026-12-02: PR #254 — **Enam ikon dekoratif puncak halaman About
  disembunyikan dari pembaca layar** — dua template `<Icon>`
  (`Section` ~73, `ValueCard` ~121) dan empat literal (`BookMarked` TOC
  ~152, hero `ShieldCheck w-4 h-4` ~187, `XCircle w-6 h-6` ~268,
  `CheckCircle w-6 h-6` ~291) di `src/routes/about.tsx` kini mengakhiri
  tag-nya dengan `aria-hidden="true"`, sehingga nama ikon tidak lagi
  dibacakan di samping heading/badge yang sudah bermakna. Kelas, ukuran,
  nama komponen, heading, badge, dan copy tetap; varian lookalike
  (`ShieldCheck w-5`/`w-8`, `XCircle w-5`, lima `CheckCircle2 w-4`,
  sembilan `ChevronRight w-4`) sengaja belum disentuh. Hitungan berkas: 55
  pemakaian ikon lucide (7 tersembunyi, 48 belum), `aria-hidden` 7,
  `aria-label`/`role`/`tabIndex`/`<button` 0. Test baru
  `tests/about-icon-aria-hidden.test.ts`; `tests/about-toc.test.ts` hanya
  menyesuaikan literal `BookMarked`. Satu entri log bertanggal di
  `docs/ROADMAP.md`; tanpa cek smoke baru, penjaga baris smoke 2748 tetap.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`;
  `CI_PORT=9811 CI_PREVIEW_PORT=9813`). Catatan: hitungan di spek lama
  (44 → 38) meleset dari inventaris nyata (54 → 48); siklus ini memakai
  hitungan nyata dan mengoreksinya di state.

- 2026-12-02: PR #253 — **Ikon dekoratif halaman Assessment & Profile
  disembunyikan dari pembaca layar** — sebelas ikon lucide dekoratif
  `src/routes/profile.tsx` (sepuluh literal + satu template `<Icon>` Mode
  Description) kini memuat `aria-hidden="true"` sebagai atribut terakhir:
  `AlertCircle` layar galat DB (~793), `Lock` penanda kartu mode terkunci
  (~928), `AlertCircle` banner galat `role="alert"` (~976), `CheckCircle2`
  banner sukses `role="status"` (~989), `ClipboardCheck` heading **Short
  questionnaires** (~1189), `List` heading **All questions on one page**
  (~1404), `Wand2` heading **Automatic: on** (~1641), `Info` heading **How
  to read this** (~1703), `Play` tombol inline **Quick quiz**/**Full quiz**
  (~1821), `Brain` heading **Learning-style summary** (~2192), dan
  `return <Icon className="w-5 h-5 text-primary mt-0.5" aria-hidden="true" />`
  di IIFE Mode Description (~945). Kelima ikon status kartu kuis/baris batch
  (~1352/~1354/~1516/~1518/~1520) sengaja TIDAK disembunyikan — mereka
  satu-satunya penanda selesai/belum tanpa teks pendamping (kandidat
  terpisah "umumkan status via teks sr-only", jangan dicampur). Sembilan
  belas `aria-hidden` lama tidak berubah; tanpa `type`/`aria-busy`/live
  region/`aria-label`/`role`/`tabIndex`/handler baru; hitungan berkas:
  `aria-hidden` 30 (19 lama + 11 baru; 30 baris), ikon lucide literal
  tanpa `aria-hidden` 5 (dari 15; 32 literal total), `focus-visible` 49,
  `<button` 20, `type="button"` 23, `aria-busy` 6, `aria-pressed` 7,
  `aria-expanded` 1, `aria-live` 3, `disabled=` 9. Test baru
  `tests/profile-icon-aria-hidden.test.ts` (penjaga statis: target
  ber-`aria-hidden` tepat sekali + versi lama hilang, 19 lama utuh, lima
  ikon status dijaga eksplisit tetap terlihat, banner/teks pendamping/
  hitungan tetap, tanpa `createServerFn`/`graphCall`/`rpc-schemas`/
  migrasi); `tests/profile-motion-button-focus.test.ts` hanya menyesuaikan
  literal `<Lock className="w-3 h-3 text-muted-foreground" aria-hidden="true" />`
  (~132) dan hitungan `aria-hidden` 19→30 beserta komentarnya;
  `tests/profile-remaining-button-focus.test.ts` hanya menyesuaikan literal
  `<Play className="w-3 h-3" aria-hidden="true" />` (~160). Tanpa cek smoke
  baru (smoke tidak memeriksa ikon); penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`; tidak menandai milestone.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`;
  `CI_PORT=9721 CI_PREVIEW_PORT=9723`).

- 2026-12-02: PR #252 — **Delapan ikon dekoratif `combined-graph.tsx`
  disembunyikan dari pembaca layar** — tujuh ikon audit setelah PR #251
  (**User** simpul `LearnerNode` ~135, **AlertCircle** keadaan galat basis
  data ~440, **Layers** header ~476, **User** empty state **Select a
  Learner** ~609, **RefreshCw** spinner ~621, **Brain**/**Graph A: Learner
  Model** ~678, **Network**/**Graph B: Knowledge Model** ~697) plus satu
  ikon legenda yang terlewat audit (**ArrowRight size={16}** di samping
  **Knowledge State Bridge** ~713, pola PR #245) kini memuat
  `aria-hidden="true"` sebagai atribut **terakhir** sebelum `/>` tanpa
  mengubah `className`, `size`, animasi, atau nama komponen. Sebelas
  `aria-hidden` lama tetap persis (`RefreshCw` multi-baris tombol
  **Refresh**, `User size={18}` label, tiga pasangan `Eye`/`EyeOff` +
  `Brain`/`Network`/`ArrowRight size={14}` milik toggle); komponen React
  Flow `Handle`/`Background`/`Controls`/`MiniMap` bukan ikon lucide — tidak
  disentuh. Tanpa `type`/`aria-busy`/live region/`aria-label`/`role`/
  `tabIndex`/handler baru; tombol toolbar + toggle (`onClick`/`disabled`/
  `aria-busy`/`aria-pressed`/`focus-visible`), pemilih learner, status
  `aria-live`, diagram, dan copy tidak berubah. Hitungan berkas:
  `aria-hidden` 19 (11 lama + 8 baru; 16 baris), ikon lucide literal tanpa
  `aria-hidden` 0 (19 literal, semuanya tersembunyi), `focus-visible` 8,
  `<motion.button` 4, `<button` 0, `type="button"` 4, `aria-pressed` 3,
  `aria-busy` 1, `aria-live` 1. Test baru
  `tests/combined-graph-icon-aria-hidden.test.ts` (penjaga statis: delapan
  literal + sebelas lama + tanpa ikon lucide literal tanpa `aria-hidden` +
  tombol/pemilih/diagram + hitungan + tanpa jalur data baru);
  `tests/combined-graph-toolbar.test.ts` hanya menyesuaikan hitungan
  `aria-hidden` seluruh halaman 11→19. Tanpa cek smoke baru; penjaga baris
  smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm
  run ci` utuh hijau sebelum merge. Catatan lingkungan: sesi sebelumnya
  terputus setelah membuat commit lokal `033efcc` (branch
  `feat/combined-graph-icon-aria-hidden-3` di worktree lama, belum
  ter-push, tanpa uncommitted); siklus ini melanjutkan commit itu tanpa
  mengubah isi sebagai branch `feat/combined-graph-icon-aria-hidden-4`.

- 2026-12-02: PR #251 — **Empat ikon dekoratif `edu-psychology.tsx`
  disembunyikan dari pembaca layar** — **ArrowRight** di samping **Higher-order
  thinking** dalam `BloomsPyramid` (~99), **Code** di samping **Where it lives
  in LearnGraph** dalam `CodeLocation` (~452), **Brain** di samping
  `<h1>Educational Psychology</h1>` (~548), dan **RefreshCw** di samping
  **✓ Implemented in Phase 5** (~711) kini memuat `aria-hidden="true"`
  sebagai atribut **terakhir** sebelum `/>` tanpa mengubah `className`,
  `size`, atau nama komponen, sehingga pembaca layar tidak lagi membacakan
  nama ikon berulang di samping teks pendampingnya. Enam `aria-hidden` lama
  tetap persis (dua span emoji kategori, dua titik warna `div`, `Icon` prop
  `ExpandableSection`, `ChevronDown`); ikon non-literal (`Layers`, `Clock`,
  `BookOpen`, `Target`) tetap hanya menjadi prop `icon`. Tanpa
  `type`/`aria-busy`/live region/`aria-label`/`role`/`tabIndex`/handler baru;
  tombol akordeon + `aria-expanded`/`aria-controls`, `PsychometricWheel`,
  tautan `/gaps`, visual diagram, dan copy tetap; kontrak Michi tidak
  disentuh. Hitungan berkas: `aria-hidden` 10 (6 lama + 4 baru), ikon lucide
  literal tanpa `aria-hidden` 0, `focus-visible` 4, `<button` 2,
  `type="button"` 2, `aria-busy` 0, `aria-live` 0, `role=` 0. Test baru
  `tests/edu-psychology-icon-aria-hidden.test.ts` (penjaga statis);
  penjaga hitungan `aria-hidden` seluruh-berkas di
  `tests/edu-psychology-a11y.test.ts` dan
  `tests/edu-psychology-button-focus.test.ts` hanya disesuaikan 6→10
  beserta komentarnya — spek tugas menyebut keduanya "tidak diubah", tetapi
  penjaga lama mengunci 6 sementara spek "Setelah" mensyaratkan 10 (pola
  penyesuaian hitungan PR #244–#250); klaim lain tidak berubah. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (`TMPDIR=
  /tmp/opencode`, `CI_PORT=9721 CI_PREVIEW_PORT=9723`; install 19.6s,
  typecheck 39.2s, lint 0 warning, tests 480.8s, build 26.9s, bundle, CSP,
  smoke 889.1s). Catatan lingkungan: branch `feat/edu-psychology-icon-
  aria-hidden`{,-2,-3} sudah ter-checkout di tiga worktree lain pada commit
  `origin/main` tanpa commit, jadi siklus ini memakai branch baru
  `feat/edu-psychology-icon-aria-hidden-4` dari commit yang sama.

- 2026-12-01: PR #250 — **Lima ikon dekoratif `Sidebar.tsx` disembunyikan dari
  pembaca layar** — ikon **Menu** (~189) pada tombol **Open menu**, **Brain**
  brand top bar mobile (~197), **Brain** brand drawer (~236), **X** (~259) pada
  tombol **Close menu**, dan **LogOut** (~377) pada tombol **Sign out** kini
  memuat `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa
  mengubah kelas/ukuran/nama komponen, jadi pembaca layar tidak lagi
  membacakan "menu"/"brain"/"x"/"log-out" di samping label atau `aria-label`
  yang sudah menjelaskan kontrolnya. Tiga `aria-hidden` lama (backdrop drawer,
  `ChevronRight` header grup, `<Icon size={18}>` item navigasi) tetap persis;
  tanpa `type`/`aria-busy`/live region/`aria-label`/`role`/`tabIndex`/handler
  baru; focus-trap Tab + Escape, pengembalian fokus, status **Signing you
  out…**, tombol/tautan, dan copy tetap. Hitungan berkas: `aria-hidden` 8
  (3 lama + 5 baru), ikon lucide literal tanpa `aria-hidden` 0 (6 literal),
  `focus-visible` 12, `<button` 4, `type="button"` 4, `<Link` 2, `aria-busy` 1,
  `aria-live` 1, `aria-pressed` 0. Test baru
  `tests/sidebar-icon-aria-hidden.test.ts`;
  `tests/sidebar-nav-focus.test.ts`, `tests/sidebar-sign-out-focus.test.ts`,
  dan `tests/sidebar-sign-out-status.test.ts` hanya menyesuaikan literal ikon
  **Brain**/**LogOut**. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=/tmp/opencode`).

- 2026-12-01: PR #249 — **Ikon brand `Network` `/sign-in` disembunyikan dari
  pembaca layar** — `src/routes/sign-in.tsx` merender dua ikon lucide literal:
  ikon brand `Network` di kotak gradien samping `<h1>LearnGraph</h1>` dan
  spinner submit `Loader2` yang sudah `aria-hidden`. Ikon brand kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa mengubah
  kelas/ukuran, jadi pembaca layar tidak lagi membacakan "network" sebelum nama
  produk. Heading/subjudul, tiga input beserta `htmlFor`, tombol submit/toggle,
  kedua tautan footer, galat `role="alert"`, dan baris status `sr-only` tetap;
  tanpa `type`/`aria-busy`/live region/`aria-label`/`role`/handler baru. Hitungan
  berkas: `aria-hidden` 2 (1 lama + 1 baru), ikon lucide literal tanpa
  `aria-hidden` 0, `focus-visible` 8, `<button` 2, `type="button"` 1,
  `type="submit"` 1, `aria-busy` 1, `aria-live` 1, `aria-pressed` 0. Test baru
  `tests/sign-in-brand-icon-aria-hidden.test.ts`; `tests/auth-button-focus.test.ts`
  hanya menyesuaikan hitungan `aria-hidden` 1→2, `tests/sign-in-pending-status.test.ts`
  tidak berubah. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9711 CI_PREVIEW_PORT=9713`).

- 2026-12-01: PR #248 — **Ikon dekoratif `/graph` disembunyikan dari pembaca
  layar** — sembilan ikon lucide `src/routes/graph.tsx` kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa mengubah
  kelas/ukuran/animasi: `AlertCircle` galat DB (~474), `Network` header
  **Knowledge Graph** (~510, pembungkus gradien tidak disentuh), `User` label
  **Show progress of** (~545), `Icon` kartu ringkasan dinamis (~626,
  `aria-hidden` sesudah `style`), `RefreshCw` pemuat (~642), `Layers` empty
  state (~651), `BookOpen size={16}` baris **Domain:** (~724), `GitBranch`
  heading **Prerequisites** (~805), dan `Clock` heading **Unlocks** (~830).
  Empat ikon literal yang sudah tersembunyi (`RefreshCw` tombol Refresh ~540
  dan tiga `BookOpen className="h-3 w-3"` ~733/~816/~841) tetap; komponen
  React Flow `Handle`/`Background`/`Controls`/`MiniMap` tidak disentuh. Hitungan
  berkas: `aria-hidden` 13 (4 lama + 9 baru), ikon lucide literal tanpa
  `aria-hidden` 0 (12 literal), `focus-visible` 11, `<button` 0,
  `<motion.button` 1, `type="button"` 1, `type="submit"` 0, `aria-busy` 1,
  `aria-live` 1, `aria-pressed` 0. Test baru
  `tests/graph-icon-aria-hidden.test.ts` (penjaga statis); test graph lama
  tidak diubah dan tetap hijau. Tanpa cek smoke baru; penjaga baris smoke 2748
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-12-01: PR #247 — **Ikon dekoratif halaman `/domains` disembunyikan
  dari pembaca layar** — tiga ikon lucide di `src/routes/domains.tsx` kini
  memuat `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa
  mengubah `className`, animasi, ukuran ikon, atau nama komponen:
  `AlertCircle` keadaan galat basis data (~504, di samping teks **Database
  error:**), `Brain` header **Psychometric Domain Graph** (~540, di dalam
  pembungkus gradien yang sendiri tidak `aria-hidden` — hanya ikonnya yang
  disembunyikan, berbeda dari `/gaps`/`/progress`), dan `RefreshCw` spinner
  keadaan memuat (~670, di samping **Building domain graph...**). Lima ikon
  yang sudah tersembunyi (`RefreshCw` tombol **Refresh** ~570 dengan
  `loading ? 'animate-spin' : ''`, dua `Eye`/dua `EyeOff` toggle, dan
  `Users`) tetap persis; `RefreshCw` tombol Refresh tidak tertukar dengan
  spinner pemuat. Tidak ada `type`/`aria-busy`/live region/`aria-label`/
  `role`/handler baru, dan tombol, toggle, select, teks, serta copy tidak
  berubah; kontrak Michi `src/components/michi/` tidak disentuh. Hitungan
  berkas sesudah: `aria-hidden` 9 (6 lama + 3 baru), ikon lucide literal
  tanpa `aria-hidden` 0 (9 literal, semuanya tersembunyi), `focus-visible`
  6, `<button` 0, `<motion.button` 3, `type="button"` 3, `type="submit"` 0,
  `aria-busy` 1, `aria-live` 1, `aria-pressed` 2. Test baru
  `tests/domains-icon-aria-hidden.test.ts` (penjaga statis: ketiga elemen
  memuat `aria-hidden="true"` sebelum `/>` masing-masing tepat satu kali,
  lima ikon yang sudah tersembunyi tidak berubah termasuk pemisahan ikon
  Refresh tombol vs pemuat, tidak ada ikon lucide literal tanpa
  `aria-hidden`, kelas/teks pendamping tetap, hitungan berkas, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/domains-toolbar.test.ts` hanya menyesuaikan hitungan `aria-hidden`
  seluruh halaman 6→9 beserta komentarnya;
  `tests/domains-toolbar-button-focus.test.ts` dan
  `tests/domains-refresh-status.test.ts` tidak berubah dan tetap hijau.
  Tidak ada cek smoke baru (smoke tidak memeriksa ikon); penjaga baris smoke
  2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`; `README.md`
  dan `Roadmap.md` tidak diubah (tidak ada klaim/milestone berubah).
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`;
  `CI_PORT=9701 CI_PREVIEW_PORT=9703`). Catatan lingkungan: percobaan CI
  pertama (`CI_PORT=9641`) gagal hanya di smoke karena `Port 9641 is
  already in use` (sesi paralel) — seluruh tahap lain hijau; ulang dengan
  `CI_PORT=9701` hijau utuh. Commit `edc8f86` dari branch lokal
  `feat/domains-icon-aria-hidden-2` (sesi sebelumnya, belum di-push, tanpa
  PR) dipakai ulang apa adanya sebagai branch `feat/domains-icon-aria-hidden-3`
  lalu dilengkapi pembaruan state ini.

- 2026-12-01: PR #246 — **Ikon dekoratif halaman `/gaps` disembunyikan dari
  pembaca layar** — enam ikon lucide di `src/routes/gaps.tsx` kini memuat
  `aria-hidden="true"` sebagai atribut terakhir sebelum `/>` tanpa mengubah
  `className`, ekspresi kondisional, ukuran ikon, atau nama komponen:
  `AlertCircle` keadaan galat basis data (~381, di samping teks **Database
  error:**), `AlertTriangle` header **Gap Analysis** (~401, di dalam
  pembungkus gradien yang sudah `aria-hidden`), `RefreshCw` ikon tombol
  **Refresh** yang berlabel teks (~440, `loading ? 'animate-spin' : ''`),
  `RefreshCw` spinner keadaan memuat (~468, di samping **Checking what
  needs attention…**), `CheckCircle` empty state **No shaky spots right
  now — nice work!** (~542, literal yang kini terbagi dengan empty state
  review ~688 yang sudah tersembunyi), dan `Brain` empty state **No
  learner yet** (~881). Tanpa `type`/`aria-busy`/live region/`aria-label`/
  `role`/handler baru; ikon yang sudah tersembunyi (23), tombol, tab,
  select, teks, dan copy tidak berubah; kontrak Michi tidak disentuh.
  Hitungan berkas: `aria-hidden` 29 (23 + 6), ikon lucide literal tanpa
  `aria-hidden` 0 (25 literal, semuanya tersembunyi), `focus-visible` 28,
  `<button` 1, `<motion.button` 1, `type="button"` 1, `type="submit"` 0,
  `aria-busy` 1, `aria-live` 2. Test baru
  `tests/gaps-icon-aria-hidden.test.ts` (penjaga statis: keenam elemen
  memuat `aria-hidden="true"` tepat satu kali — literal `CheckCircle`
  besar tepat dua kali karena terbagi dengan empty state review yang sudah
  tersembunyi, ikon yang sudah tersembunyi tidak berubah, tidak ada ikon
  lucide literal tanpa `aria-hidden`, hitungan berkas, tanpa jalur data
  baru); `tests/gaps-refresh-status.test.ts` hanya menyesuaikan literal
  ikon **Refresh**; tujuh test gaps lain tidak diubah. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`; lint 0 warning; 223 smoke PASS, 0 FAIL).

- 2026-12-01: PR #245 — **Ikon dekoratif halaman `/recommendations`
  disembunyikan dari pembaca layar** — dua belas ikon lucide di
  `src/routes/recommendations.tsx` kini memuat `aria-hidden="true"` sebagai
  atribut terakhir sebelum `/>`: ikon header **What Should I Learn Next?**,
  heading **Your Learning Profile**, empty state **All caught up!**, ketiga
  metrik (**Readiness**/**Est. time**/**Profile match**), butir **Why this
  concept?**, kedua heading zona (**Mastered**/**Ready to Learn**), keadaan
  galat basis data (`AlertCircle`), heading **Not yet** (`AlertTriangle`),
  dan **Suggested Learning Path** (`RouteIcon`). Audit awal menyebut sembilan
  ikon; tiga ikon dekoratif lain ditemukan di berkas yang sama agar tidak ada
  ikon lucide literal tanpa `aria-hidden`. Ikon yang sudah tersembunyi
  (`RefreshCw`, `tab.icon`, tiga `BookOpen`, emoji scaffolding, panah `↓`)
  tetap; tanpa `type`/`aria-busy`/live region/`aria-label`/`role`/handler
  baru, tombol/tab/teks/copy tidak berubah. Hitungan berkas: `aria-hidden`
  19, ikon lucide literal tanpa `aria-hidden` 0, `focus-visible` 11,
  `<button` 1, `<motion.button` 1, `type="button"` 2, `aria-busy` 1,
  `aria-live` 1. Test baru `tests/recommendations-icon-aria-hidden.test.ts`;
  `tests/recommendations-tab-focus.test.ts` hanya menyesuaikan hitungan
  `aria-hidden` 7→19. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge. Catatan lingkungan: sesi sebelumnya terputus setelah
  membuat commit lokal `e00dce6` (branch
  `feat/recommendations-icon-aria-hidden` di worktree lain, belum ter-push,
  tanpa PR); siklus ini memakai ulang commit itu tanpa perubahan isi sebagai
  branch `feat/recommendations-icon-aria-hidden-2`.

- 2026-12-01: PR #244 — **Fokus keyboard + `type="button"` + `aria-hidden`
  ikon pada tiga `<motion.button>` `/profile`** — kartu pemilih mode
  pengisian profil (`modeOptions.map`, ~908), tombol **Surprise Me!**
  (~1655), dan **Save Profile** (~1664) di `src/routes/profile.tsx` kini
  membawa `type="button"` (kartu mode tepat sesudah `key={mode}`, kedua
  tombol lain sebagai atribut pertama sebelum `whileHover`). Kartu mode
  memakai baris string `'focus-visible:outline-2
  focus-visible:outline-primary',` sebagai argumen terakhir `cn(...)`
  sesudah kondisional (cabang `'bg-secondary/50 hover:bg-secondary
  border-border'` diberi koma penutup); **Surprise Me!** dan **Save
  Profile** mengakhiri kelas literal gradiennya dengan pasangan fokus
  tanpa menghapus kelas lama. Kedua ikon kini
  `<Shuffle className="w-5 h-5" aria-hidden="true" />` dan
  `<Save className="w-5 h-5" aria-hidden="true" />`. Handler
  (`setActiveMode(mode)` dengan guard `!isLocked`/`handleSurpriseMe`/
  `saveProfile`), `whileHover`/`whileTap`, `disabled={!!isLocked}` kartu
  terkunci, `aria-pressed={isActive}`, `disabled={saving}`/
  `aria-busy={saving}` Save, label, penanda `Lock`, dan baris status
  **Saving your profile…** tetap; **Surprise Me!** tanpa `disabled`/
  `aria-busy` baru. Hitungan berkas: `focus-visible` 49, `<button` 20,
  `<motion.button` 3, `type="button"` 23, `type="submit"` 0,
  `aria-busy=` 6, `aria-hidden` 19, `aria-pressed` 7. Test baru
  `tests/profile-motion-button-focus.test.ts` (penjaga statis urutan
  `type`, pasangan fokus sebagai argumen terakhir `cn(...)`/akhir kelas
  literal, `aria-hidden` ikon, handler/aria/label utuh, hitungan berkas,
  tanpa jalur data baru); `tests/profile-save-status.test.ts` hanya
  menyesuaikan literal kelas **Save Profile** dan ikonnya. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-12-01: PR #243 — **Fokus keyboard + `type="button"` + `aria-hidden`
  ikon pada template tab `/recommendations`** — satu template
  `<motion.button key={tab.id}>` di peta tab
  `src/routes/recommendations.tsx` (~464–489, tiga tab
  **Recommendations (n)**/**Ready / not yet**/**Learning Path**) kini
  membawa `type="button"` tepat sesudah `key` sebelum `ref` serta baris
  string `'focus-visible:outline-2 focus-visible:outline-primary',`
  sebagai argumen terakhir `cn(...)` sesudah ekspresi kondisional dengan
  koma penutup pada cabang terakhir, dan ikon
  `<tab.icon className="w-4 h-4" aria-hidden="true" />` — pengguna
  keyboard kini melihat indikator fokus saat menekan Tab melalui toolbar
  tab, tombol tidak lagi berpotensi men-submit, dan screen reader tidak
  membaca nama ikon di samping label. Handler
  (`setActiveTab(tab.id)`/`handleTabKeyDown(event, index)`), `ref` roving
  (`tabRefs`), `role="tab"`/`id`/`aria-selected`/`aria-controls`/
  `tabIndex`, `variants`/`animate`, `whileHover`/`whileTap`, label, panel
  `role="tabpanel"`, tombol **Refresh** (kelas `btn`), tiga tautan
  pelajaran **Open the lesson** (ring violet), dan copy tetap. Hitungan
  berkas: `focus-visible` 11, `<button` 1, `<motion.button` 1,
  `type="button"` 2, `type="submit"` 0, `aria-busy` 1, `aria-live` 1,
  `aria-hidden` 7. Test baru `tests/recommendations-tab-focus.test.ts`
  (penjaga statis: urutan atribut, pasangan fokus argumen terakhir
  `cn(...)`, `aria-hidden` ikon, handler/roving/animasi/label utuh,
  Refresh dan tautan pelajaran tidak berubah, hitungan, tanpa jalur data
  baru); `tests/recommendations-tabs.test.ts` dan sembilan test
  recommendations lain tidak diubah. Tanpa cek smoke baru; penjaga baris
  smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-12-01: PR #242 — **Fokus keyboard + `type="button"` pada lima
  `<motion.button>` `/data-entry`** — template tab `TAB_CONFIG.map`
  (~508) kini membawa `type="button"` tepat sesudah `key={tab.id}`
  sebelum `ref` (pola PR #214/#226) dan baris string
  `'focus-visible:outline-2 focus-visible:outline-primary',` sebagai
  argumen **terakhir** `cn(...)` sesudah ekspresi kondisional dengan koma
  penutup pada cabang terakhir (pola PR #231), serta empat kartu
  ringkasan **Learners** (~627), **Concepts** (~646), **Prerequisites**
  (~665), **Knowledge States** (~684) kini membawa `type="button"`
  sebagai atribut **pertama** sebelum `onClick` dan pasangan
  `focus-visible:outline-2 focus-visible:outline-primary` di **akhir**
  kelas literal `glass-card p-5 text-left group …` — jadi pengguna
  keyboard yang menekan Tab melalui toolbar tab atau kartu ringkasan
  melihat indikator fokus (sebelumnya tidak sama sekali; tanpa `type`,
  kelimanya juga bisa ikut men-submit bila kelak dipindah ke dalam
  `<form>`). Handler (`setActiveTab`), `ref` roving (`tabRefs`),
  `role="tab"`/`aria-selected`/`aria-controls`/`tabIndex`, `onKeyDown`,
  `whileHover`/`whileTap`, animasi `initial`/`animate`/`transition`,
  isi kartu (ikon berwarna, judul, deskripsi, jumlah/tautan **View in
  Graph**, `ArrowRight` `group-hover`), panel `role="tabpanel"`, dan
  copy tetap. Hitungan berkas: `focus-visible` 28 (18 lama + 10 baru),
  `<button` 9, `<motion.button` 5, `type="button"` 10 (5 lama + 1
  template + 4 kartu), `type="submit"` 4, `aria-busy` 4, `aria-live` 5.
  Test baru `tests/data-entry-motion-button-focus.test.ts` (penjaga
  statis: kelas persis + urutan atribut, perilaku, hitungan, tanpa jalur
  data baru); `tests/data-entry-button-focus.test.ts` hanya menyesuaikan
  hitungan `focus-visible` 18→28 dan `type="button"` 5→10 beserta
  komentarnya; `tests/data-entry-tabs.test.ts` tidak diubah. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`, `CI_PORT=9615 CI_PREVIEW_PORT=9617`: install,
  typecheck, lint 0 warning, 398 test, build, bundle budget, CSP, smoke
  Playwright + PGlite). Catatan lingkungan: branch
  `feat/data-entry-motion-button-focus` sudah ada dari sesi sebelumnya
  yang terputus (menunjuk `origin/main` tanpa commit), jadi siklus ini
  memakai branch `feat/data-entry-motion-button-focus-2` dari commit
  yang sama.

- 2026-12-01: PR #241 — **Fokus keyboard pada tujuh tautan halaman
  `/privacy`** — tautan back `<Link to="/">` **← LearnGraph** (~26) dan
  keenam tautan daftar isi `<a href="#privacy-what-is-stored">`,
  `#privacy-who-can-see-it`, `#privacy-cookies-and-tracking`,
  `#privacy-ai-services`, `#privacy-personal-topics`,
  `#privacy-deleting-your-data` (label **What is stored**, **Who can see
  it**, **Cookies and tracking**, **AI services**, **Personal topics**,
  **Deleting your data**) di dalam `<nav
  aria-labelledby="privacy-toc-title">` pada `src/routes/privacy.tsx`
  kini mengakhiri kelas literalnya (`text-sm font-medium text-primary
  hover:underline`) dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard yang menekan Tab
  melalui halaman publik itu (dibaca sebelum sign-up) melihat indikator
  fokus pada ketujuh tautan — sebelumnya tidak sama sekali (tanpa kelas
  `:focus-visible`, tanpa kelas `btn`, dan `src/styles.css` tanpa aturan
  global). Tanpa penambahan `tabIndex`/`role`/live region/`aria-label`/
  `aria-current`; `to="/"` tetap sebelum `className`, `href` tetap sebelum
  `className`, label, copy kebijakan, urutan bagian, struktur
  `<nav>`/`<ul>`/`<li>`/komponen `Section`, dan `pageHead('/privacy')`
  tetap. Hitungan berkas: `focus-visible` 14 (7 pasang), `<a ` 6,
  `<Link` 1, `<nav` 1, `<li>` 6 dalam TOC, `role=` 0, `aria-live` 0,
  `tabIndex` 0. Test baru `tests/privacy-link-focus.test.ts` (penjaga
  statis: kelas persis + pasangan fokus tepat satu kali, `to`/`href`
  sebelum kelas, label utuh, nav kartu/grid/template `Section` tetap,
  kelas lama tanpa pasangan fokus hilang, hitungan berkas, tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi);
  `tests/privacy-toc.test.ts` hanya menyesuaikan regex kelas enam tautan
  TOC agar menerima kelas yang berakhir pasangan fokus. Tanpa cek smoke
  baru (smoke membuka `/privacy` dan mengecek TOC tanpa menekan Tab);
  penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`, `CI_PORT=9611 CI_PREVIEW_PORT=9613`: install,
  typecheck, lint 0 warning, 2540 test, build, bundle budget, CSP, smoke).
  Catatan lingkungan: sesi sebelumnya terputus setelah membuat commit
  lokal `4b71130` (branch `feat/privacy-link-focus` dipegang worktree
  lain `swift-island`, belum ter-push, tanpa uncommitted; log CI
  sesi itu berhenti di tengah smoke); siklus ini melanjutkan commit itu
  tanpa mengubah isi sebagai branch `feat/privacy-link-focus-2`, lalu
  menjalankan gerbang penuh dari awal.

- 2026-12-01: PR #240 — **Fokus keyboard pada tombol Sign out footer
  sidebar** — tombol **Sign out** (~369) di `src/components/Sidebar.tsx`
  kini mengakhiri kelas literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard yang menekan Tab
  turun ke footer sidebar melihat indikator fokus; tombol menu mobile,
  tutup drawer, header grup collapsible, dan kedua `<Link>` (brand/nav)
  sudah lama memakai pasangan fokus. Urutan atribut `type` → `onClick` →
  `className` → `disabled` → `aria-busy` → `aria-label` tetap; tanpa
  penambahan `type`/`aria-busy`/live region/`tabIndex`/`aria-pressed`.
  Handler `handleSignOut` (guard re-entry, tiga `await`, `finally` tanpa
  `catch`), `disabled={signingOut}`, `aria-busy={signingOut}`,
  `aria-label="Sign out"`, ikon `LogOut` `h-3.5 w-3.5`, label, baris
  status `sr-only` **Signing you out…** (anak terakhir footer, PR #208),
  focus-trap drawer Tab/Escape beserta pemulihan fokusnya, ThemeToggle
  ganda, blok `{user && (…)}`, dan copy tetap. Hitungan berkas:
  `focus-visible` 12, `<button` 4, `type="button"` 4, `type="submit"` 0,
  `aria-busy=` 1, `aria-live=` 1, `disabled=` 2 (satu
  `disabled={signingOut}` + satu substring `aria-disabled` milik header
  grup), `aria-pressed` 0. Test baru `tests/sidebar-sign-out-focus.test.ts`
  (penjaga statis kelas persis + urutan atribut, status `sr-only` anak
  terakhir footer, tombol menu/tutup/header grup dan kedua `<Link>` berfokus
  lama, hitungan, tanpa jalur data baru);
  `tests/sidebar-sign-out-status.test.ts` hanya menyesuaikan literal kelas
  tombol; `tests/sidebar-nav-focus.test.ts` hanya menyesuaikan hitungan
  `focus-visible` 10→12 beserta komentarnya;
  `tests/navigation-direct.test.ts` tidak diubah. Tanpa cek smoke baru;
  penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

  konfirmasi hapus akun** — tombol batal **Keep my account** (~112) di
  `src/components/DeleteAccount.tsx` kini mengakhiri kelas literalnya
  dengan `focus-visible:outline-2 focus-visible:outline-primary`, jadi
  pengguna keyboard yang menekan Tab dari input konfirmasi kata DELETE ke
  tombol batal melihat indikator fokus; pemicu **Delete my account…**,
  submit **Delete my account and all data**, dan kedua input sudah lama
  memakai `focus-visible:ring-2`. Tanpa penambahan `type`/`aria-busy`/
  live region/`tabIndex`/`aria-pressed` — tombol tetap tanpa `aria-busy`.
  Handler reset (`setOpen(false)`/`setPassword('')`/`setConfirmText('')`/
  `setError(null)`), `disabled={busy}`, urutan atribut `type` → `onClick`
  → `disabled` → `className`, label, spinner `Loader2`, kedua input
  beserta `htmlFor`/`useId`, tautan **How your data is handled**, galat
  `role="alert"`, baris status `sr-only` **Deleting your account…**, dan
  `data-testid="delete-account"` tetap. Hitungan berkas: `focus-visible`
  11, `<button` 3, `type="button"` 2, `type="submit"` 1, `aria-busy=` 1,
  `aria-live=` 1, `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/delete-account-keep-focus.test.ts` (penjaga statis kelas persis +
  urutan atribut, perilaku, struktur, hitungan, tanpa jalur data baru);
  `tests/delete-account-pending-status.test.ts` hanya menyesuaikan
  literal kelas tombol. Tanpa cek smoke baru; penjaga baris smoke 2748
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci`
  utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9621
  CI_PREVIEW_PORT=9623`; install 27s, typecheck 47s, lint 0 warning,
  2522 test, build, bundle budget, CSP, smoke Playwright + PGlite 893s).
  Catatan lingkungan: salinan `state.md` di worktree sesi ini tertinggal
  di PR #234 saat sesi mulai (tugas "learn.$conceptId" sudah selesai lewat
  PR #235–#238 di `origin/main`), jadi tugas diambil dari `state.md`
  terbaru `origin/main` (tombol **Keep my account**) dan branch dibuat
  dari sana sebagai `feat/delete-account-keep-focus-5` (varian -1 s/d -4
  sudah dipegang worktree lain tanpa commit).

- 2026-11-30: PR #238 — **Fokus keyboard pada dua tombol per-baris
  halaman admin Lesson Content** — tombol **Edit ${c.title}** (~368) dan
  **Delete ${c.title}** (~376) di daftar konten
  `src/routes/admin/content.tsx` kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-2 focus-visible:outline-primary`, jadi pengguna
  keyboard melihat indikator fokus saat menekan Tab ke tombol per-baris.
  Keduanya mempertahankan `type="button"` sebagai atribut pertama —
  tanpa penambahan `type`/`aria-busy`/`disabled`/live region/
  `tabIndex`/`aria-pressed` baru. Handler (`edit(c)`/
  `remove(c, e.currentTarget)`), `aria-label`
  (`Edit ${c.title}`/`Delete ${c.title}`), `disabled={deleting !==
  null}`/`aria-busy={deleting === c.id}` pada Delete, ikon
  `Pencil`/`Trash2`, tiga tombol kelas `btn` (**Add item** toolbar,
  **Save item**, **Cancel**), konstanta `field`, form draf, pemilih
  konsep, tautan **Open the lesson page**, baris status `sr-only`
  **Saving the item…**/**Deleting the item…**, pratinjau `RichText`
  ringkas, `c.url`, alur fokus hapus
  (`rememberRowFocus`/`restoreRowFocus`), dan copy tetap. Hitungan
  berkas: `focus-visible` 6 (2 milik konstanta `field` + 4 baru),
  `<button` 5, `type="button"` 4, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 3, `disabled=` 4, `aria-label=` 3, `aria-pressed` 0.
  Test baru `tests/admin-content-button-focus.test.ts` (penjaga statis
  kelas persis + urutan atribut, perilaku, struktur form dan daftar,
  hitungan, tanpa jalur data baru); `tests/content-delete-status.test.ts`
  hanya menyesuaikan literal kelas **Delete ${c.title}**. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge. Catatan
  lingkungan: commit `feat` (kode + test + ROADMAP) dibuat sesi
  sebelumnya di worktree `swift-panda` (branch
  `feat/admin-content-button-focus-5`) sebelum sesi itu terputus —
  belum ter-push, tanpa PR; beberapa siklus lanjutan (-6 s.d. -11)
  juga terputus sebelum PR, jadi siklus ini melanjutkan commit
  `e64db22` + pembaruan `state.md` itu tanpa mengubah isi sebagai
  branch `feat/admin-content-button-focus-12`, lalu menjalankan
  gerbang penuh.

- 2026-11-30: PR #237 — **Fokus keyboard pada empat tombol literal halaman
  admin Quiz Questions** — tombol **Remove option {i + 1}** (~348) dan
  **Add an option** (~367) di dalam form draf, serta **Edit question
  {n + 1}** (~427) dan **Delete question {n + 1}** (~435) di daftar
  pertanyaan `src/routes/admin/questions.tsx` kini mengakhiri kelas
  literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard melihat indikator
  fokus saat menekan Tab dari radio jawaban benar atau input opsi ke
  tombol-tombol itu. Keempatnya mempertahankan `type="button"` sebagai
  atribut pertama — tanpa penambahan `type`/`aria-busy`/`disabled`/live
  region/`tabIndex`/`aria-pressed` baru. Handler (remove-option
  `setDraft({...draft, options: filter, correct: ...})`, add-option
  `setDraft({ ...draft, options: [...draft.options, ''] })`, `edit(q)`,
  `remove(q, e.currentTarget)`), `disabled={draft.options.length <=
  MIN_OPTIONS}` pada Remove option,
  ``aria-label={`Remove option ${i + 1}`}``/`{`Edit question ${n + 1}`}``/
  `{`Delete question ${n + 1}`}`, `disabled={deleting !== null}`/
  `aria-busy={deleting === q.id}` pada Delete, ikon `X`/`Plus`/`Pencil`/
  `Trash2` `aria-hidden`, form draf beserta `fieldset` opsi dan radio
  jawaban benar, pemilih konsep, panel **AiQuestionDrafts** (PR #232),
  baris status `sr-only` **Saving the question…**/**Deleting the
  question…**, dan copy tetap. Hitungan berkas: `focus-visible` 10 (2
  milik konstanta `field` + 8 baru), `<button` 7, `type="button"` 6,
  `type="submit"` 1, `aria-busy` 2, `aria-live` 3, `disabled=` 5,
  `aria-pressed` 0. Test baru `tests/admin-questions-button-focus.test.ts`
  (penjaga statis kelas persis + urutan atribut, perilaku, form draf dan
  daftar tetap, `tabIndex` tetap hanya milik heading form, hitungan,
  tanpa jalur data baru); `tests/question-delete-status.test.ts` hanya
  menyesuaikan literal kelas **Delete question**. Tanpa cek smoke baru;
  penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge (install,
  typecheck, lint 0 warning, tests, build, bundle budget, CSP, smoke
  Playwright + PGlite). Kandidat lama `DeleteAccount`/`DownloadMyData`/
  `ErrorPages` ternyata sudah berfokus saat diaudit ulang — dicatat di
  bagian kandidat.

- 2026-11-30: PR #236 — **Fokus keyboard pada tombol "Try again" kartu
  "My learning"** — tombol **Try again** (~167) di dalam banner galat
  `role="alert"` `src/components/LearningOverview.tsx` kini mengakhiri kelas
  literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard melihat indikator
  fokus saat menekan Tab ke tombol itu setelah muat kartu gagal (toggle
  **Change subjects**/**Choose subjects** dan tautan langkah berikutnya
  sudah memakai `focus-visible:ring-2 focus-visible:ring-primary`).
  `type="button"` tetap atribut pertama — tanpa penambahan `type`/
  `aria-busy`/live region/`tabIndex`/`aria-pressed` baru. Handler
  `onClick={() => void retry()}`, urutan atribut `className` →
  `disabled={retrying}` → `aria-busy={retrying}` tetap. Galat
  `role="alert"`, notice `role="status"`, baris **Loading your
  progress…**, baris status `sr-only` **Retrying…** (PR #200),
  `FocusEditor`, blok progres, `DownloadMyData`, dan copy lain tetap.
  Hitungan berkas: `focus-visible` 7 (5 lama + 2 baru), `<button` 2,
  `type="button"` 2, `type="submit"` 0, `aria-busy` 1, `aria-live` 2,
  `role="status"` 3, `disabled=` 1, `aria-pressed` 0. Test baru
  `tests/learning-overview-retry-focus.test.ts` (penjaga statis kelas
  persis + urutan atribut, struktur sekitar, hitungan, tanpa jalur data
  baru); `tests/learning-overview-retry-status.test.ts` hanya menyesuaikan
  literal kelas **Try again**. Tanpa cek smoke baru; penjaga baris smoke
  2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci`
  utuh hijau sebelum merge.

- 2026-11-30: PR #235 — **Fokus keyboard pada tiga tombol terakhir halaman
  pelajaran `/learn/$conceptId`** — tombol **Try again** (~203, banner galat
  muat pelajaran), **I've got it** (~433), dan **Still learning** (~442, blok
  laporan diri tanpa kuis) di `src/routes/learn.$conceptId.tsx` kini
  mengakhiri kelas literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard melihat indikator
  fokus saat menekan Tab (dua kontrol lain — select learner dan tombol
  **Show the solution**/**Hide the solution** serta **Take the quick quiz** —
  sudah memakai `focus-visible:ring-2 focus-visible:ring-primary`). Ketiganya
  mempertahankan `type="button"` sebagai atribut pertama — tanpa penambahan
  `type`/`aria-busy`/live region/`aria-pressed` baru. Handler
  (`load()`/`selfReport('got-it')`/`selfReport('started')`), `disabled={busy}`/
  `aria-busy={busy}` pada kedua tombol laporan diri, label, baris status
  `sr-only` **Saving…**, banner galat `role="alert"`, blok laporan diri, dan
  copy lain tetap. Hitungan berkas: `focus-visible` 12 (6 lama + 6 baru),
  `<button` 5, `type="button"` 5, `type="submit"` 0, `aria-busy` 2,
  `aria-live` 2, `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/learn-lesson-button-focus.test.ts` (penjaga statis kelas persis +
  urutan atribut, perilaku, struktur, hitungan, tanpa jalur data baru);
  `tests/learn-self-report-status.test.ts` hanya menyesuaikan literal kelas
  **I've got it**/**Still learning**. Tanpa cek smoke baru; penjaga baris
  smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-11-30: PR #234 — **Fokus keyboard pada lima tombol panel "Ask an AI
  tutor"** — tombol **Prepare the context** (~146), **Copy context for AI
  tutor** (~178), **Ask Claude** (~216), **Answer {i + 1}** (~262), dan
  **About the same** (~271) di `src/components/TutorContext.tsx` kini
  mengakhiri kelas literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, jadi pengguna keyboard melihat indikator
  fokus saat menekan Tab dari ketiga input ke tombol panel. Kelimanya
  mempertahankan `type` yang benar (`type="submit"` Prepare; `type="button"`
  empat lainnya) sebagai atribut pertama — tanpa penambahan `type`/`aria-busy`/
  live region/`aria-pressed` baru. Handler (`prepare`/`copy()`/`ask()`/
  `rate(a.kind)`/`rate('same')`), `disabled`/`aria-busy` Prepare dan Ask
  Claude, ikon `Loader2`/`Check`/`Copy`, label kondisional **Copied**, form,
  ketiga input beserta `htmlFor`/`useId`, blok brief (`ref={textRef}`), keempat
  `aria-live`/`role="status"`, kedua `role="alert"`, kedua checkbox,
  `data-testid`, dan grup penilaian **Which answer helped more?** tetap.
  Hitungan berkas: `focus-visible` 16, `<button` 5, `type="button"` 4,
  `type="submit"` 1, `aria-busy` 2, `aria-live` 4, `role="status"` 4,
  `role="alert"` 2, `className="sr-only"` 2, `disabled=` 2, `aria-pressed` 0.
  Test baru `tests/tutor-context-button-focus.test.ts` (penjaga statis kelas
  persis + urutan atribut, perilaku, struktur panel, hitungan, tanpa jalur data
  baru); `tests/tutor-context-prepare-status.test.ts` dan
  `tests/tutor-context-ask-status.test.ts` hanya menyesuaikan literal kelas
  tombol. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-11-30: PR #233 — **Fokus keyboard pada tiga tombol panel "Connect an
  AI assistant"** — tombol **Create a read-only key** (~108), **Copy** (~141),
  dan **Revoke** (~169) di `src/components/ApiAccess.tsx` kini mengakhiri kelas
  literalnya dengan `focus-visible:outline-2 focus-visible:outline-primary`,
  jadi pengguna keyboard melihat indikator fokus saat menekan Tab ke tombol
  panel (input **Key name** sudah punya pasangan `focus-visible:ring`). Ketiganya
  mempertahankan `type` yang benar sebagai atribut pertama
  (`type="submit"`/`type="button"` ×2) — tanpa penambahan `type`/`aria-busy`/
  live region/`aria-pressed` baru. Handler (`create`/`copy()`/`revoke(k)`),
  `disabled`/`aria-busy` Create dan Revoke, ikon `Loader2`/`Check`/`Copy`,
  label kondisional **Copied**/**Copy**, form/input/blok `secret`
  (`data-testid="new-api-key"` + perintah `curl`), daftar kunci
  `aria-label="Your API keys"`, kedua status `sr-only`, dan banner
  `role="alert"` tetap. Hitungan berkas: `focus-visible` 8, `<button` 3,
  `type="button"` 2, `type="submit"` 1, `aria-busy` 2, `aria-live` 2,
  `disabled=` 2, `aria-pressed` 0. Test baru
  `tests/api-access-button-focus.test.ts` (penjaga statis kelas persis + urutan
  atribut, perilaku, struktur panel, hitungan, tanpa jalur data baru);
  `tests/api-access-create-status.test.ts` dan
  `tests/api-access-revoke-status.test.ts` hanya menyesuaikan literal kelas
  tombol. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.
  Catatan lingkungan: branch `feat/api-access-button-focus` sudah dicek-out
  worktree lain (`quick-harbor`), jadi siklus ini memakai branch baru
  `feat/api-access-button-focus-2` dari commit yang sama; commit lokal awal
  sempat ter-push ke `origin/feat/api-access-button-focus` dari detached HEAD
  (tanpa PR) — PR resmi memakai branch `-2`.

- 2026-11-30: PR #232 — **Fokus keyboard pada tiga tombol keputusan draf
  panel "Draft questions with Claude"** — tombol per-draf **Approve**
  (~152), **Edit first** (~155), dan **Discard** (~158) di
  `src/components/AiQuestionDrafts.tsx` kini mengakhiri kelas literalnya
  dengan `focus-visible:outline-2 focus-visible:outline-primary`, jadi
  pengguna keyboard melihat indikator fokus saat menekan Tab ke tombol
  keputusan (pemicu **Draft 4 questions** tetap memakai kelas `btn` dan tidak
  disentuh). Ketiganya sudah `type="button"` sebagai atribut pertama — tanpa
  penambahan `type`/`aria-busy`/live region/`aria-pressed` baru. Handler
  (`decide(d, 'approved')`/`edit(d)`/`decide(d, 'discarded')`),
  `disabled={deciding !== null}`/`aria-busy={deciding === d}` pada
  Approve/Discard, ikon `Check`/`Pencil`/`X`, label, kedua status `sr-only`,
  `data-testid="ai-question-drafts"`, daftar `aria-live="polite"`, banner
  `role="alert"`, dan input key/kind tetap. Hitungan file: `focus-visible`
  8 (2 input + 3 pasangan), `<button` 4, `type="button"` 4, `aria-busy` 3,
  `aria-live` 3, `disabled=` 3, `aria-pressed` 0. Test baru
  `tests/ai-question-drafts-decide-focus.test.ts` (penjaga statis kelas
  persis + urutan atribut, perilaku, pemicu tanpa pasangan fokus, hitungan,
  tanpa jalur data baru); `tests/ai-question-drafts-decide-status.test.ts`
  hanya menyesuaikan literal kelas ketiga tombol; test status draf lain tidak
  diubah. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge.

- 2026-11-29: PR #231 — **Fokus keyboard + `type` pada delapan
  `<motion.button>` toolbar tiga halaman grafik** — tombol **Refresh**
  `src/routes/graph.tsx`, **Refresh** + toggle **Correlations**/**Subscales**
  `src/routes/domains.tsx`, dan **Refresh** + toggle **Domains (Graph A)**/
  **Concepts (Graph B)**/**Knowledge States (Bridge)**
  `src/routes/combined-graph.tsx` kini terlihat saat difokus lewat keyboard:
  tiga tombol Refresh (sudah `type="button"`/`disabled={loading}`/
  `aria-busy={loading}` dari PR #184/#194/#185) mengakhiri kelas
  literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary` (per halaman tetap tidak diseragamkan),
  dan lima toggle kini diawali `type="button"` sebagai atribut pertama
  dengan baris string `'focus-visible:outline-2
  focus-visible:outline-primary',` sebagai argumen terakhir `cn(...)`
  sesudah ekspresi kondisional (cabang terakhir diberi koma penutup;
  urutan atribut Refresh `domains.tsx` — `onClick` sebelum `type` —
  tetap). Handler, `whileHover`/`whileTap`, `aria-pressed`, `disabled`,
  `aria-busy`, ikon (`RefreshCw` spin kondisional, `Eye`/`EyeOff`
  ukuran 16/18, `Brain`/`Network`/`ArrowRight` ukuran 14), label, pemilih
  learner + pasangan `htmlFor`/`id`, dan copy tetap. Hitungan file:
  `graph.tsx` `focus-visible` 11 (9 milik tiga tautan materi lama + 2
  baru), `<motion.button` 1, `<button` 0, `type="button"` 1, `aria-busy`
  1, `aria-live` 1, `disabled=` 1, `aria-pressed` 0; `domains.tsx`
  `focus-visible` 6, `<motion.button` 3, `<button` 0, `type="button"` 3,
  `aria-busy` 1, `aria-live` 1, `disabled=` 1, `aria-pressed` 2;
  `combined-graph.tsx` `focus-visible` 8, `<motion.button` 4, `<button` 0,
  `type="button"` 4, `aria-busy` 1, `aria-live` 1, `disabled=` 1,
  `aria-pressed` 3. Test baru `tests/graph-toolbar-button-focus.test.ts`,
  `tests/domains-toolbar-button-focus.test.ts`, dan
  `tests/combined-graph-toolbar-button-focus.test.ts` (penjaga statis per
  berkas: tombol memuat `type="button"` sebelum handler/kelas — Refresh
  `domains.tsx` tetap mempertahankan urutan `onClick` → `type` →
  `disabled` → `aria-busy`, kelas literal Refresh berakhir pasangan fokus,
  `cn(...)` toggle memakai pasangan fokus sebagai argumen terakhir
  sesudah kondisional, handler/`aria-pressed`/`disabled`/`aria-busy`/
  ikon/label utuh, hitungan berkas, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi); tiga test
  `*-refresh-status.test.ts` hanya menyesuaikan literal kelas **Refresh**;
  `tests/domains-toolbar.test.ts` dan `tests/combined-graph-toolbar.test.ts`
  tidak diubah dan tetap hijau. Tanpa cek smoke baru; penjaga baris smoke
  2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci`
  utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9601
  CI_PREVIEW_PORT=9603`).

- 2026-11-29: PR #230 — **Fokus keyboard pada lima tombol terakhir tanpa
  `focus-visible` (`/status`, `DownloadWorkspace`, `RefreshExampleData`)**
  — tombol **Refresh** `src/routes/status.tsx` (~372), tombol **Download
  workspace (JSON)** `src/components/DownloadWorkspace.tsx` (~68), dan
  tiga tombol `src/components/RefreshExampleData.tsx` (pemicu **Refresh
  example data** ~100, konfirmasi **Refresh dates** ~132, **Cancel**
  ~142) kini mengakhiri kelas literalnya dengan
  `focus-visible:outline-2 focus-visible:outline-primary`; kelima tombol
  sudah `type="button"` — tanpa penambahan `type`/`aria-busy`/live
  region/`aria-expanded`. Handler (`onClick={fetchStatus}`,
  `onClick={() => void download()}`, onClick inline pemicu yang
  membersihkan notice/error lalu `setConfirming(true)`,
  `onClick={() => void refresh()}`, `onClick={cancel}`), `ref`
  (`triggerRef`/`confirmRef`), `disabled` (`{loading}`/`{!isReady ||
  busy}`/`{busy || confirming}`/`{busy}`), `aria-busy`, `data-testid`
  (`download-workspace`/`refresh-example-dates`), ikon
  (`RefreshCw`/`Loader2`/`Download`/`CalendarClock`), label kondisional,
  `role="group"`/`aria-label`, alur fokus ref (confirming → confirm,
  cancel → trigger, gagal/sukses → alert/status), `tabIndex={-1}`, dan
  copy tetap. Hitungan file: `status.tsx` `focus-visible` 2, `<button` 1,
  `type="button"` 1, `aria-busy` 1, `aria-live` 1, `disabled=` 1;
  `DownloadWorkspace.tsx` `focus-visible` 2, `<button` 1,
  `type="button"` 1, `aria-busy` 1, `aria-live` 1, `disabled=` 1;
  `RefreshExampleData.tsx` `focus-visible` 6, `<button` 3,
  `type="button"` 3, `aria-busy` 1, `aria-live` 1, `disabled=` 3,
  `aria-label=` 1. Test baru `tests/status-refresh-focus.test.ts`,
  `tests/workspace-download-focus.test.ts`, dan
  `tests/refresh-example-data-focus.test.ts` (penjaga statis);
  `tests/status-refresh-status.test.ts` hanya menyesuaikan literal kelas
  **Refresh**. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9591
  CI_PREVIEW_PORT=9593`).

- 2026-11-29: PR #229 — **Fokus keyboard + `type` pada sembilan tombol
  `/data-entry`** — dua tautan empty state (**Add your first learner**,
  **Add your first concept**) kini `type="button"` sebagai atribut pertama dan
  mengakhiri kelas literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`; header akordeon kategori psikometrik
  (`toggleCategory(category)`) dan keempat submit form (kelas
  `btn btn-success w-full`, `bg-purple-600`, `bg-amber-600`, `bg-cyan-600`)
  juga mengakhiri kelas literalnya dengan pasangan fokus; kedua toggle
  **Form**/**JSON** memakai baris string `'focus-visible:outline-2
  focus-visible:outline-primary',` sebagai argumen **terakhir** `cn(...)`
  sesudah kondisional (cabang terakhir diberi koma). Handler
  `setActiveTab`/`setLearnerInputMode`/`toggleCategory`, `type="submit"`
  keempat form, `disabled`/`aria-busy` (`savingLearner`/`savingConcept`/
  `savingPrerequisite`/`savingKnowledgeState`), label kondisional **Submit
  JSON**/**Add Learner**, ikon `Plus`/`FileText`/`Code`/`ChevronDown`/
  `ChevronRight`, `role="tabpanel"`/`aria-labelledby`/`tabIndex`, empat baris
  status `sr-only`, struktur form, dan copy tetap; keempat kartu ringkasan
  `<motion.button>` di luar lingkup. Hitungan file: `focus-visible` 18,
  `<button` 9, `type="button"` 5, `type="submit"` 4, `aria-busy` 4,
  `aria-live` 5, `aria-expanded` 0, `disabled=` 4. Test baru
  `tests/data-entry-button-focus.test.ts` (penjaga statis); empat test
  `tests/data-entry-*-save-status.test.ts` hanya menyesuaikan literal kelas
  submit. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`; `CI_PORT=9581 CI_PREVIEW_PORT=9583`).

- 2026-11-29: PR #228 — **Fokus keyboard + `type` pada empat tombol terakhir
  `/profile`** — header akordeon kategori (`toggleCategory(category.id)`),
  tombol inline **Quick quiz**/**Full quiz** (`startAssessment(domain.id)`,
  kini `type="button"`), dan dua tombol consent topik
  (`setMoreTopicsConsent(!moreTopicsConsent)`/`removeMoreTopicAnswers()`) kini
  mengakhiri kelas literalnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`; `aria-expanded={isExpanded}`,
  `disabled={saving}`, label kondisional, ikon `ChevronRight`/`Play`, panel
  kategori, `<summary>`, dan copy tetap. Hitungan file: `focus-visible` 43,
  `<button` 20, `type="button"` 20, `aria-busy` 6, `aria-pressed` 7,
  `aria-expanded` 1, `aria-live` 3, `disabled=` 9. Test baru
  `tests/profile-remaining-button-focus.test.ts` (penjaga statis);
  `tests/profile-assessment-button-focus.test.ts` hanya menyesuaikan bagian
  empat tombol yang tadinya "out of scope" dan hitungan `type`/`focus-visible`
  yang bergeser. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=/tmp/opencode`; `CI_PORT=9571 CI_PREVIEW_PORT=9573`).

- 2026-11-29: PR #227 — **Fokus keyboard + `type` pada enam belas tombol alur
  asesmen `/profile`** — sembilan tombol kelas literal (**Use this option**,
  kedua **Go back**, **Save quiz result**, **Cancel**, **Save my answers**,
  **Save answers** batch, **Save quiz results**, **Save answers** mengambang)
  kini mengakhiri kelasnya dengan `focus-visible:outline-2
  focus-visible:outline-primary`, dan tujuh tombol `cn(...)` (dua skala
  jawaban, **Quick**, **Full**, **Cards**, **All questions**, kartu kategori)
  memakai baris fokus sebagai argumen terakhir sesudah kondisional dengan koma
  penutup; `type="button"` ditambahkan sebagai atribut pertama pada tiga belas
  tombol (tiga skala/kartu sudah ada). Handler (`handleConfirmMode`/
  `setAssessmentAnswers`/`setOverwriteAtRisk([])`/`submitAssessment(true)`/
  `setActiveAssessment(null)`/`submitAssessment()`/`setAssessmentType`/
  `setAssessmentViewMode`/`startAssessment(domainId)`/`submitBatchAssessments`/
  `cancelBatchOverwrite`/`handleBatchAnswer`), `disabled`/`aria-busy`/
  `aria-pressed`/`aria-label`/`title`, `data-testid`/`data-done`,
  `ref={batchSubmitRef}`, ikon, label, dan kelas kondisional tetap. Empat
  tombol luar lingkup (akordeon kategori, **Quick quiz** inline, dua consent
  topik) dan `<summary>` tidak disentuh. Hitungan file: `focus-visible` 35,
  `<button` 20, `type="button"` 19, `aria-busy` 6, `aria-pressed` 7,
  `aria-expanded` 1, `aria-live` 3, `disabled=` 9. Test baru
  `tests/profile-assessment-button-focus.test.ts` (penjaga statis);
  `tests/profile-assessment-save-status.test.ts` dan
  `tests/profile-batch-save-status.test.ts` hanya menyesuaikan literal kelas
  tombol simpan, `tests/profile-quiz-toggles.test.ts` tidak diubah. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`; install 20s, typecheck 42s, lint 0 warning, 397
  test, build, bundle budget, CSP, smoke Playwright + PGlite).

- 2026-11-29: PR #226 — **Fokus keyboard pada sepuluh tombol dan tiga tautan
  `/japanese`** — kedua konstanta kelas di awal `src/routes/japanese.tsx`
  (`button`, `outline`) kini diakhiri pasangan `focus-visible:outline-2
  focus-visible:outline-primary`, sehingga empat tombol
  `className={button}`/`className={button + ' mt-3'}`/ternary level dan tiga
  `<a>` (`Buka Michi`, `Materi Irodori`, sumber modul) ikut mendapat cincin
  fokus; `type="button"` ditambahkan sebagai atribut pertama pada delapan
  tombol non-submit (Tutup tanpa menilai sudah ada; tombol level sesudah
  `key={l}`) dan `type="submit"` pada dua tombol di dalam `<form>` (**Nilai
  jawaban**, **Simpan praktik**). Handler (`run(refresh)`/`begin(...)`/
  `setQuiz(null)`/`setResult(null)`/`setLevel(l)`/`setPractice(m.id)`/
  `setNote('')`), `disabled`/`aria-busy`/`aria-pressed`, label Indonesia,
  ketiga `<a>` beserta `href`/`target`/`rel`, `role=`/`aria-live`/`sr-only`,
  dan `MichiSkillEvidence` tetap. Hitungan file: `focus-visible` 4, `<button`
  10, `type="button"` 8, `type="submit"` 2, `aria-busy` 5, `aria-live` 4,
  `role=` 9, `aria-pressed` 1, `disabled=` 5, `className={outline}` 7. Test
  baru `tests/japanese-button-focus.test.ts` (penjaga statis); delapan test
  Japanese lama tidak diubah dan tetap hijau. Tanpa cek smoke baru; penjaga
  baris smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`,
  `CI_PORT=9561 CI_PREVIEW_PORT=9563`).

- 2026-11-29: PR #225 — **Fokus keyboard pada kedua tombol halaman Functional
  Tests `/tests`** — tombol **Run All Tests** (`<motion.button>`) kini memakai
  `type="button"` sebagai atribut pertama sebelum `whileHover`/`whileTap`/
  `onClick`, dan baris string `'focus-visible:outline-2
  focus-visible:outline-primary',` sebagai argumen terakhir di dalam `cn(...)`
  sesudah ekspresi kondisional `isRunning ? 'bg-muted …' : 'bg-emerald-600 …'`
  (cabang idle kini diakhiri koma), serta header grup tes (`<button>`) memakai
  `type="button"` sebagai atribut pertama dan kelas persis `w-full px-5 py-4
  flex items-center justify-between hover:bg-secondary/30 transition-colors
  focus-visible:outline-2 focus-visible:outline-primary`; handler
  `runAllTests`/`toggleGroup(groupIndex)`, animasi `whileHover`/`whileTap`,
  ikon `Play`/`ChevronRight`, label, `disabled={isRunning}`/
  `aria-busy={isRunning}`, `aria-expanded={isExpanded}`/
  ``aria-controls={`tests-group-${groupIndex}`}``, badge passed/failed, dan
  status **Running your tests…** tetap. Hitungan file: `focus-visible` 4,
  `<button` 1, `<motion.button` 1, `type="button"` 2, `type="submit"` 0,
  `aria-busy` 1, `aria-live` 1, `role=` 1, `className="sr-only"` 2,
  `disabled=` 1, `aria-label=` 0, `aria-expanded` 1, `aria-controls` 1. Test
  baru `tests/tests-page-button-focus.test.ts` (penjaga statis);
  `tests/tests-run-status.test.ts` dan `tests/tests-page-a11y.test.ts` tidak
  diubah. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log
  bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`, `CI_PORT=9551 CI_PREVIEW_PORT=9553`). Catatan
  lingkungan: sesi sebelumnya terputus setelah menyelesaikan kode + test +
  dokumentasi sebagai perubahan belum ter-commit di worktree `tidy-sailor`;
  siklus ini memakai ulang isi itu tanpa perubahan logika (hanya memperbaiki
  atribusi `aria-expanded`/`aria-controls` di entri roadmap) lalu menjalankan
  gerbang penuh.

- 2026-11-29: PR #223 — **Fokus keyboard pada tujuh tombol halaman admin
  Knowledge States** — ketujuh tombol `src/routes/admin/states.tsx` (tutup
  banner galat, **Add Knowledge State** toolbar, tutup form, **Save**,
  **Cancel**, **Add Knowledge State** empty state, **Delete** per baris) kini
  memakai pasangan `focus-visible:outline-2 focus-visible:outline-primary` di
  akhir kelas persis masing-masing, dan `type="button"` ditambahkan sebagai
  atribut pertama pada lima tombol (Cancel sudah ada; submit tetap
  `type="submit"`); handler `setError('')`/`setShowForm(true)`/
  `setShowForm(false)`/`handleDelete`, ikon `X`/`Plus`/`Save`/`Trash2`, label
  **Add Knowledge State**/**Save**/**Cancel**, `title="Delete"`, serta
  `disabled={!canCreateState}`/`disabled={saving}`/`aria-busy={saving}` dan
  `disabled={deleting !== null}`/`aria-busy={deleting ===
  `${state.userId}:${state.conceptId}`}` tetap utuh; kedua tombol Add dan
  Cancel tanpa `aria-busy` baru. Hitungan file: `focus-visible` 14,
  `<button` 7, `type="button"` 6, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 2, `role=` 19, `className="sr-only"` 2, `disabled=` 4,
  `aria-label=` 0. Test baru `tests/admin-states-button-focus.test.ts`
  (penjaga statis); `tests/knowledge-state-save-status.test.ts` hanya
  menyesuaikan literal kelas submit **Save** dan **Cancel**,
  `tests/knowledge-state-delete-status.test.ts` hanya literal kelas
  **Delete**. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=/tmp/opencode`). Catatan lingkungan: sesi sebelumnya
  terputus setelah membuat commit lokal `d2691ce` (branch
  `feat/admin-states-button-focus-2` di worktree lama, belum ter-push, tanpa
  uncommitted); siklus ini melanjutkan commit itu tanpa mengubah isi sebagai
  branch `feat/admin-states-button-focus-3`.

- 2026-11-28: PR #222 — **Fokus keyboard pada lima tombol halaman admin
  Psychometrics** — kelima tombol `src/routes/admin/psychometrics.tsx` (tutup
  banner galat, tutup banner sukses, **Compute Profiles**, **Save Scores**,
  header kategori domain) kini memakai pasangan `focus-visible:outline-2
  focus-visible:outline-primary` di akhir kelas persis masing-masing, dan
  `type="button"` ditambahkan sebagai atribut pertama pada kelima tombol;
  handler `setError('')`/`setSuccess('')`/`handleComputeProfiles`/
  `handleSaveScores`/`toggleCategory(category)`, ikon `X`/`RefreshCw`
  (spin `saving && 'animate-spin'`)/`Save`/`ChevronDown`/`ChevronRight`,
  label **Compute Profiles**/**Save Scores**, serta
  `disabled={saving || !hasScores}`/`aria-busy={computing}` dan
  `disabled={saving || Object.keys(editedScores).length === 0}`/
  `aria-busy={savingScores}` tetap utuh; header kategori sengaja tanpa
  `aria-expanded`/`aria-controls` baru. Hitungan file: `focus-visible` 10,
  `<button` 5, `type="button"` 5, `type="submit"` 0, `aria-busy` 2,
  `aria-expanded` 0, `aria-live` 1, `role=` 1, `className="sr-only"` 1,
  `disabled=` 2, `aria-label=` 0. Test baru
  `tests/admin-psychometrics-button-focus.test.ts` (penjaga statis);
  `tests/psychometrics-save-status.test.ts` hanya menyesuaikan literal kelas
  **Compute Profiles** dan **Save Scores**. Tanpa cek smoke baru; penjaga
  baris smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`).

- 2026-11-28: PR #220 — **Fokus keyboard pada tujuh tombol halaman admin
  Prerequisites** — ketujuh tombol `src/routes/admin/prerequisites.tsx` (tutup
  banner galat, **Add Prerequisite** toolbar, tutup form, **Create**,
  **Cancel**, **Add Prerequisite** empty state, **Delete** per baris) kini
  memakai pasangan `focus-visible:outline-2 focus-visible:outline-primary` di
  akhir kelas persis masing-masing, dan `type="button"` ditambahkan sebagai
  atribut pertama pada lima tombol (Cancel sudah ada; submit tetap
  `type="submit"`); handler, ikon, label, `title="Delete"`, serta
  `disabled={concepts.length < 2}`/`disabled={saving}`/`aria-busy={saving}`
  dan `disabled={deleting !== null}`/`aria-busy={deleting ===
  `${edge.from}:${edge.to}`}` tetap utuh; kedua tombol Add dan Cancel tanpa
  `aria-busy` baru. Hitungan file: `focus-visible` 14, `<button` 7,
  `type="button"` 6, `type="submit"` 1, `aria-busy` 2, `aria-live` 2,
  `role=` 17, `className="sr-only"` 3, `title="Delete"` 1. Test baru
  `tests/admin-prerequisites-button-focus.test.ts` (penjaga statis);
  `tests/prerequisite-delete-status.test.ts` hanya menyesuaikan literal kelas
  Delete, `tests/prerequisite-save-status.test.ts` hanya menyesuaikan literal
  kelas submit dan **Cancel**. Tanpa cek smoke baru; penjaga baris smoke 2748
  tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge (`TMPDIR=/tmp/opencode`).

- 2026-11-28: PR #219 — **Fokus keyboard pada delapan tombol halaman admin
  Learners** — kedelapan tombol `src/routes/admin/learners.tsx` (tutup banner
  galat, **Add Learner** toolbar, tutup form, **Create**/**Update**,
  **Cancel**, **Add Learner** empty state, **Edit**, **Delete**) kini memakai
  pasangan `focus-visible:outline-2 focus-visible:outline-primary` di akhir
  kelas persis masing-masing, dan `type="button"` ditambahkan sebagai
  atribut pertama pada tujuh tombol (submit tetap `type="submit"`); handler,
  ikon, label, `title`, `disabled={deleting !== null}`/`aria-busy={deleting
  === learner.userId}` pada Delete, label impor `focus-within`, status
  **Importing the learner file…**/**Deleting the learner…**, dan notice
  `import-notice` tetap utuh; submit/Cancel tanpa `disabled`/`aria-busy`
  baru. Hitungan file: `focus-visible` 16, `<button` 8, `type="button"` 7,
  `type="submit"` 1, `aria-busy` 2, `aria-live` 3, `role=` 18,
  `className="sr-only"` 3, `focus-within` 2. Test baru
  `tests/admin-learners-button-focus.test.ts` (penjaga statis);
  `tests/learner-delete-status.test.ts` hanya menyesuaikan literal kelas
  Delete, `tests/learners-import-status.test.ts` tidak diubah. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`).

- 2026-11-28: PR #218 — **Fokus keyboard pada delapan tombol halaman admin
  Concepts** — kedelapan tombol `src/routes/admin/concepts.tsx` (tutup banner
  galat, **Add Concept** toolbar, tutup form, **Create**/**Update**,
  **Cancel**, **Add Concept** empty state, **Edit**, **Delete**) kini memakai
  pasangan `focus-visible:outline-2 focus-visible:outline-primary` di akhir
  kelas persis masing-masing, dan `type="button"` ditambahkan sebagai
  atribut pertama pada tujuh tombol (submit tetap `type="submit"`); handler,
  ikon, label, `title`, `disabled={saving}`/`aria-busy={saving}` pada submit,
  serta `disabled={deleting !== null}`/`aria-busy={deleting ===
  concept.conceptId}` pada Delete tetap utuh. Hitungan file: `focus-visible`
  16, `<button` 8, `type="button"` 7, `type="submit"` 1, `aria-busy` 2,
  `aria-live` 2, `role=` 2, `className="sr-only"` 2. Test baru
  `tests/admin-concepts-button-focus.test.ts` (penjaga statis);
  `tests/concept-save-status.test.ts` dan
  `tests/concept-delete-status.test.ts` hanya menyesuaikan literal kelas
  submit/Cancel/Delete. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=/tmp/opencode`).

- 2026-11-28: PR #216 — **Fokus keyboard pada tombol dan tautan tiga halaman
  auth** — tombol submit `/sign-in` kini memakai `cn('btn btn-primary w-full
  flex items-center justify-center gap-2 focus-visible:outline-2
  focus-visible:outline-primary')`, tombol toggle mode kelas persis
  `text-foreground font-medium hover:underline focus-visible:outline-2
  focus-visible:outline-primary`, kedua tautan footer kelas persis
  `hover:underline focus-visible:outline-2 focus-visible:outline-primary`,
  serta tombol submit `/forgot-password` dan `/reset-password` kelas persis
  `btn btn-primary flex w-full items-center justify-center gap-2
  focus-visible:outline-2 focus-visible:outline-primary` (dua kelas fokus di
  akhir tiap kelas; `type="submit"` tetap di tiga tombol submit,
  `type="button"` tetap di toggle, `disabled={pending}`/`aria-busy={pending}`,
  label, handler, `to`, kondisi `mode === 'sign-in' &&`, pemisah `{' · '}`,
  ikon `Loader2` `aria-hidden`, dan status `sr-only` utuh). Hitungan file:
  `sign-in.tsx` `focus-visible` 8, `<button` 2, `type="submit"` 1,
  `type="button"` 1, `className={cn(` 1, `<Link` 2, `aria-hidden` 1,
  `aria-busy` 1, `aria-live` 1, `role=` 2, `className="sr-only"` 1;
  `forgot-password.tsx` dan `reset-password.tsx` `focus-visible` 2,
  `<button` 1, `type="submit"` 1 (role 3/4). Test baru
  `tests/auth-button-focus.test.ts` (penjaga statis);
  `tests/password-reset-pending-status.test.ts` hanya menyesuaikan
  `BUTTON_CLASS`, `tests/sign-in-pending-status.test.ts` hanya literal
  `className={cn(...)}`. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge (`TMPDIR=/tmp/opencode`).

- 2026-11-28: PR #214 — **Fokus keyboard + `type="button"` pada kedua tombol
  halaman Educational Psychology** — tombol akordeon `ExpandableSection`
  `src/routes/edu-psychology.tsx` kini memakai `type="button"` sebagai atribut
  pertama sebelum `onClick` dan kelas string persis `w-full flex items-center
  justify-between p-6 hover:bg-muted/50 transition-colors
  focus-visible:outline-2 focus-visible:outline-primary` (dua kelas fokus di
  akhir; `aria-expanded={isOpen}`, `aria-controls={contentId}`,
  `useId`/`contentId`, handler `setIsOpen`, ikon `Icon size={24}`
  `aria-hidden` dan `ChevronDown` rotasi kondisional utuh), dan tombol
  kategori `PsychometricWheel` kini membawa `type="button"` tepat sesudah
  `key={categoryName}` sebelum `onClick` dengan pasangan fokus
  `focus-visible:outline-2 focus-visible:outline-primary` di akhir bagian
  statis template kelas (sesudah `duration-200`, sebelum `${`) — kedua cabang
  kondisional (`border-pink-500 ...` aktif / `border-border ...` tidak aktif),
  handler `setExpandedCategory`,
  `aria-controls="psychometric-category-detail"`, panel detail kategori,
  `AnimatePresence`/`motion.div`, `ALL_PSYCHOMETRIC_DOMAINS`, komponen visual
  lain di berkas, `Sidebar`/`EtherealShadow`, dan `pageHead` tetap utuh.
  Hitungan file: `focus-visible` 4, `<button` 2, `type="button"` 2,
  `aria-expanded` 2, `aria-controls` 2, `aria-hidden` 6, `aria-busy` 0,
  `aria-live` 0, `role=` 0. Test baru
  `tests/edu-psychology-button-focus.test.ts` (penjaga statis);
  `tests/edu-psychology-a11y.test.ts` hanya menyesuaikan kunci kelas tombol
  akordeon. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`). Catatan lingkungan: sesi sebelumnya terputus
  setelah membuat commit lokal (branch `feat/edu-psychology-button-focus` di
  worktree lama, belum ter-push, tanpa uncommitted); siklus ini melanjutkan
  dari commit itu sebagai branch `feat/edu-psychology-button-focus-2` tanpa
  mengubah isi.

- 2026-11-28: PR #213 — **Fokus keyboard pada tombol Close details panel
  detail grafik** — tombol tutup `<button>` di `src/components/GraphDetailPanel.tsx`
  kini memakai kelas string persis `rounded-lg p-1.5 text-muted-foreground
  transition-colors hover:bg-secondary hover:text-foreground
  focus-visible:outline-2 focus-visible:outline-primary` (dua kelas fokus di
  akhir; `type="button"`, `onClick={onClose}`, `aria-label="Close details"`,
  dan ikon `<X size={18} aria-hidden="true" />` utuh). Handler Escape
  (`useEffect` + `onKey`), `useWide`/`WIDE`, `motionProps` (side/sheet),
  `headingId`/`aria-labelledby`, `data-testid="graph-detail-panel"`/
  `data-layout`, handle grab sheet `aria-hidden`, `children`, dan pemakaian
  komponen di `src/routes/graph.tsx` dan `src/routes/domains.tsx` tetap utuh.
  Hitungan file: `focus-visible` 2, `<button` 1, `type="button"` 1,
  `aria-label=` 1, `aria-hidden` 2, `className="sr-only"` 0, `aria-busy` 0,
  `aria-live` 0, `role=` 0, `className={cn(` 0. Test baru
  `tests/graph-detail-panel-close-focus.test.ts` (penjaga statis);
  `tests/graph-detail-lesson-link.test.ts` tidak diubah. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. Catatan lingkungan: percobaan CI pertama gagal hanya di
  tahap lint (0 error, 1 warning `no-unused-vars` — konstanta `FOCUS_PAIR`
  di test baru belum terpakai; diperbaiki dengan memakainya sebagai penjaga
  "kelas fokus di akhir", bukan masalah kode produk) — setelah perbaikan,
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`).

- 2026-11-28: PR #211 — **Fokus keyboard pada kedua tautan sidebar (brand dan
  item navigasi)** — tautan brand **LearnGraph** di top bar mobile
  `src/components/Sidebar.tsx` kini memakai kelas string persis
  `flex min-w-0 items-center gap-2 focus-visible:outline-2
  focus-visible:outline-primary` (dua kelas fokus di akhir; `to="/"` dan
  `activeOptions={{ exact: true }}` utuh, atribut hanya dilipat multi-baris
  oleh panjang baris), dan tautan item navigasi mendapat baris kelas
  `'focus-visible:outline-2 focus-visible:outline-primary',` sebagai argumen
  **terakhir** di dalam `cn(...)` sesudah ekspresi kondisional
  `isActive ? ... : ...` — baris kelas dasar, kedua cabang aktif/tidak aktif,
  `to={item.href as any}`, `onClick={() => setOpen(false)}`,
  `activeOptions={{ exact: item.href === '/' }}`, `aria-current` bawaan
  router, ikon `Icon size={18} aria-hidden="true"`, label/description, dan
  indikator aktif `layoutId` tidak berubah. Focus-trap drawer, status **Sign
  out** (PR #208), **ThemeToggle** (PR #209), `isNavItemActive`/
  `isSectionOpen`, grup collapsible, dan fokus balik ke tombol menu tetap
  utuh. Hitungan file: `focus-visible` 10, `<Link` 2, `className={cn(` 5,
  `type="button"` 4, `className="sr-only"` 1, `aria-busy` 1, `aria-live` 1,
  `role="` 1. Test baru `tests/sidebar-nav-focus.test.ts` (penjaga statis);
  `tests/navigation-direct.test.ts` dan
  `tests/sidebar-sign-out-status.test.ts` tidak diubah. Tanpa cek smoke baru;
  penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`).

- 2026-11-27: PR #209 — **Tombol tema jadi tombol biasa dengan fokus keyboard
  dan ikon dekoratif tersembunyi** — kedua `<button>` di
  `src/components/ui/theme-toggle.tsx` (placeholder pra-mount + tombol asli)
  kini diawali `type="button"` dan memuat baris kelas
  `'focus-visible:outline-2 focus-visible:outline-primary'` sebagai baris
  terakhir sebelum `className` di dalam `cn(...)`; tombol asli mempertahankan
  `onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}` dan
  `aria-label="Toggle theme"`, dan ketiga ikon (`Sun` placeholder, `Sun` +
  `Moon` asli) mendapat `aria-hidden="true"` tanpa mengubah kelas/`style`/
  animasi. Hitungan file: `type="button"` 2, `aria-label=` 1, `aria-hidden` 3,
  `focus-visible` 4, `<button` 2, `className={cn(` 4 (dua tombol + dua ikon),
  `className="sr-only"` 0, `aria-busy` 0, `aria-live` 0, `role=` 0. Test baru
  `tests/theme-toggle-button.test.ts` (penjaga statis); tidak ada test lain
  yang diubah. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge (`TMPDIR=/tmp/opencode`).

- 2026-11-27: PR #208 — **Status proses tombol Sign out footer sidebar** —
  tombol **Sign out** `src/components/Sidebar.tsx` kini membawa
  `disabled={signingOut}` dan `aria-busy={signingOut}` tepat sesudah
  `className` (`type="button"`, `onClick={handleSignOut}`, kelas persis, ikon
  `LogOut` dan label `Sign out` utuh, `aria-label="Sign out"` tetap setelahnya);
  state baru `signingOut` sesudah `open`, `handleSignOut` diawali guard
  `if (signingOut) return;` lalu `setSigningOut(true);` sebelum `try`, ketiga
  `await` lama (`authClient.signOut`, `router.invalidate`,
  `router.navigate({ to: '/sign-in', search: {} })`) utuh di dalam `try`,
  **tanpa `catch` baru** (rejection tak tertangani dipertahankan), dan
  `finally { setSigningOut(false); }` membersihkan. Satu pengumuman baru
  `<p role="status" aria-live="polite" className="sr-only">{signingOut ?
  'Signing you out…' : ''}</p>` sebagai anak terakhir footer sesudah `)}`
  penutup blok `{user && (...)}`. Hitungan file: `aria-busy` 1, `aria-busy=`
  1, `aria-live` 1, `role="status"` 1, `role="alert"` 0, `aria-label=` 5,
  `aria-labelledby` 1, `aria-atomic` 0, `className="sr-only"` 1, `role="` 1.
  Test baru `tests/sidebar-sign-out-status.test.ts` (penjaga statis);
  `tests/navigation-direct.test.ts` tidak diubah. Tanpa cek smoke baru; smoke
  lama tetap mengklik **Sign out** lalu menunggu `/sign-in`, penjaga baris
  smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge (`TMPDIR=/tmp/opencode`).

- 2026-11-27: PR #207 — **Status proses tombol per-key Revoke panel "Connect
  an AI assistant"** — tombol **Revoke** per kunci kini membawa
  `disabled={revoking !== null}` dan `aria-busy={revoking === k.id}` tepat
  sesudah `className` (`type="button"`, `onClick={() => void revoke(k)}`,
  kelas persis, dan label `Revoke<span className="sr-only"> {k.name}</span>`
  utuh); state baru `revoking` sesudah `busy`, `revoke` diawali guard
  `if (revoking) return;` sebelum `window.confirm(...)`, `setRevoking(key.id)`
  disetel sesudah `setError(null)` dan sebelum `try`, serta `finally {
  setRevoking(null); }` membersihkan — isi `try` (`revokeMyApiKey`,
  `load()`)/`catch` (`Could not revoke the key.`) lama utuh. Satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{revoking ?
  'Revoking the key…' : ''}</p>` sebagai anak terakhir `<section>` sesudah
  `)}` penutup kondisi daftar kunci, di luar `<ul>` agar paragraf tetap sah.
  Tombol **Create a read-only key** + status **Creating your key…** (PR #166)
  serta tombol **Copy** dan blok kunci baru tetap. Hitungan file: `aria-busy`
  2, `aria-busy=` 2, `aria-live` 2, `role="status"` 2, `role="alert"` 1,
  `aria-label=` 1, `aria-labelledby` 1, `aria-atomic` 0,
  `className="sr-only"` 3, `role="` 3. Test baru
  `tests/api-access-revoke-status.test.ts` (penjaga statis);
  `tests/api-access-create-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy=` 1→2) dan mempersempit penjaga "Copy dan Revoke tanpa
  aria-busy" menjadi **Copy** saja, tanpa melonggarkan penjaga posisi/kunci.
  Tanpa cek smoke baru; penjaga baris smoke 2748 tetap, dan smoke lama tetap
  mengklik **Revoke** lalu memeriksa kunci yang dicabut berhenti bekerja
  (`api: a revoked key stops working at once`). Satu entri log bertanggal di
  `docs/ROADMAP.md`. Catatan lingkungan: percobaan CI pertama gagal di tahap
  tests karena tmpfs `/tmp` penuh sisa sesi lama (node-compile-cache 1,9G +
  158 direktori `learngraph-*` 242M; `errno -122/-28`, bukan kode) —
  dibersihkan lalu `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`).

- 2026-11-27: PR #206 — **Status proses tombol per-baris Delete halaman admin
  Prerequisites** — tombol **Delete** per baris kini membawa
  `disabled={deleting !== null}` dan
  ``aria-busy={deleting === `${edge.from}:${edge.to}`}`` tepat sesudah
  `className` (handler/`title`/kelas/ikon `Trash2` utuh); state baru `deleting`
  sesudah `saving`, kunci baris `${from}:${to}` dihitung sekali, `handleDelete`
  diawali guard `if (deleting) return;` sebelum `confirm`, penanda disetel
  sesudah `rememberRowFocus` dan sebelum `try`, serta `finally {
  setDeleting(null); }` membersihkan — isi `try` (`deleteEdge`,
  `restoreRowFocus`)/`catch` (`An error occurred`) lama utuh. Satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{deleting ?
  'Deleting the prerequisite…' : ''}</p>` sebagai anak terakhir kartu tabel (di
  luar `<table>`). Halaman ini tidak punya tombol **Edit** per baris; kedua
  tombol **Add Prerequisite** header/empty state serta status **Saving the
  prerequisite…** (PR #192) tetap. Hitungan file: `aria-busy` 2, `aria-busy=` 2,
  `aria-live` 2, `role="status"` 2, `role="alert"` 0, `aria-label=` 0,
  `aria-labelledby` 0, `aria-atomic` 0, `className="sr-only"` 3, `role="` 17.
  Test baru `tests/prerequisite-delete-status.test.ts` (penjaga statis);
  `tests/prerequisite-save-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy=` 1→2, `aria-live="polite"` 1→2, `role="status"` 1→2,
  `className="sr-only"` 2→3) tanpa melonggarkan penjaga posisi/kunci. Tanpa
  cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`, `CI_PORT=9441 CI_PREVIEW_PORT=9443`; percobaan
  pertama gagal hanya pada satu cek smoke rekomendasi yang flaky, lolos saat
  dijalankan ulang utuh).

- 2026-11-27: PR #205 — **Status proses tombol per-baris Delete halaman
  admin Knowledge States** — tombol **Delete** per baris kini membawa
  `disabled={deleting !== null}` dan
  ``aria-busy={deleting === `${state.userId}:${state.conceptId}`}`` tepat
  sesudah `className` (handler/`title`/kelas/ikon `Trash2` utuh); state baru
  `deleting` sesudah `saving`, kunci baris `${userId}:${conceptId}` dihitung
  sekali, `handleDelete` diawali guard `if (deleting) return;` sebelum
  `confirm`, penanda disetel sesudah blok `if (!db)` + `rememberRowFocus` dan
  sebelum `try`, serta `finally { setDeleting(null); }` membersihkan — isi
  `try` (`deleteKnowledgeState`, `fetchStates`, `restoreRowFocus`)/`catch`
  (`An error occurred`) lama utuh. Satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{deleting ? 'Deleting the knowledge
  state…' : ''}</p>` sebagai anak terakhir kartu tabel (di luar `<table>`).
  Tombol **Add Knowledge State** header/empty state serta status **Saving the
  knowledge state…** (PR #193) tetap. Hitungan file: `aria-busy` 2,
  `aria-busy=` 2, `aria-live` 2, `role="status"` 2, `role="alert"` 0,
  `aria-label=` 0, `aria-labelledby` 0, `aria-atomic` 0,
  `className="sr-only"` 2, `role="` 19. Test baru
  `tests/knowledge-state-delete-status.test.ts` (penjaga statis);
  `tests/knowledge-state-save-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy=` 1→2, `aria-live="polite"` 1→2, `role="status"` 1→2,
  `className="sr-only"` 1→2) tanpa melonggarkan penjaga posisi/kunci. Tanpa
  cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`, `CI_PORT=9331 CI_PREVIEW_PORT=9333`).

- 2026-11-27: PR #204 — **Status proses tombol per-baris Delete halaman
  admin Learners** — tombol **Delete** per baris kini membawa
  `disabled={deleting !== null}` dan `aria-busy={deleting === learner.userId}`
  tepat sesudah `className` (handler/`title`/kelas/ikon `Trash2` utuh); state
  baru `deleting` sesudah `importNotice`, `handleDelete` diawali guard
  `if (deleting) return;` sebelum `confirm`, `setDeleting(userId)` sesudah
  `confirm` dan sebelum `rememberRowFocus`, serta `finally { setDeleting(null); }`
  membersihkan — isi `try` (`deleteLearner`, `restoreRowFocus`)/`catch`
  (`An error occurred`) lama utuh. Satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{deleting ? 'Deleting the learner…' :
  ''}</p>` sebagai anak terakhir kartu tabel (di luar `<table>`). Tombol **Edit**
  per baris tetap tanpa penanda; label **Import from a file** + status
  **Importing the learner file…** + notice `import-notice` (PR #190) tetap.
  Hitungan file: `aria-busy` 2, `aria-busy=` 2, `aria-live` 3, `role="status"`
  3, `role="alert"` 0, `aria-label=` 0, `aria-labelledby` 0, `aria-atomic` 0,
  `className="sr-only"` 3, `role="` 18 (semantik tabel + tiga baris status).
  Test baru `tests/learner-delete-status.test.ts` (penjaga statis);
  `tests/learners-import-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy=` 1→2, `aria-live="polite"` 2→3, `role="status"` 2→3,
  `className="sr-only"` 2→3) tanpa melonggarkan penjaga posisi/kunci. Tanpa
  cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`, `CI_PORT=9321 CI_PREVIEW_PORT=9323`).

- 2026-11-27: PR #203 — **Status proses tombol per-baris Delete halaman
  admin Concepts** — tombol **Delete** per kartu kini membawa
  `disabled={deleting !== null}` dan `aria-busy={deleting ===
  concept.conceptId}` tepat sesudah `className` (handler/`title`/kelas/ikon
  `Trash2` utuh); state baru `deleting` sesudah `saving`, `handleDelete`
  diawali guard `if (deleting) return;` sebelum `confirm`,
  `setDeleting(conceptId)` sesudah `confirm` dan sebelum
  `rememberRowFocus`, serta `finally { setDeleting(null); }` membersihkan —
  isi `try` (`deleteConcept`, `restoreRowFocus`)/`catch` (`An error
  occurred`) lama utuh. Satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{deleting ? 'Deleting the
  concept…' : ''}</p>` sebagai anak terakhir grid daftar konsep; tombol
  **Edit** per kartu tetap tanpa penanda; tombol **Create**/**Update**/
  *Cancel* serta status **Saving the concept…** (PR #191) tetap. Hitungan
  file: `aria-busy` 2, `aria-busy=` 2, `aria-live` 2, `role="status"` 2,
  `role="alert"` 0, `aria-label=` 0, `aria-labelledby` 0, `aria-atomic` 0,
  `className="sr-only"` 2, `role="` 2. Test baru
  `tests/concept-delete-status.test.ts` (penjaga statis);
  `tests/concept-save-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy=` 1→2, `aria-live="polite"` 1→2, `role="status"` 1→2,
  `className="sr-only"` 1→2) tanpa melonggarkan penjaga posisi/kunci. Tanpa
  cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal
  di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge
  (`TMPDIR=/tmp/opencode`, `CI_PORT=9201 CI_PREVIEW_PORT=9203`).

- 2026-11-27: PR #202 — **Status proses tombol per-baris Delete halaman
  admin Lesson Content** — tombol **Delete** per item kini membawa
  `disabled={deleting !== null}` dan `aria-busy={deleting === c.id}` tepat
  sesudah `className` (type/handler/`aria-label`/kelas/ikon `Trash2`
  `aria-hidden` utuh); state baru `deleting` sesudah `notice`, `remove`
  diawali guard `if (deleting) return;` sebelum `confirm`, `setDeleting(c.id)`
  sesudah `setError(null)`, dan `finally { setDeleting(null); }` membersihkan
  — isi `try`/`catch` lama utuh. Satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{deleting ? 'Deleting the item…' :
  ''}</p>` sebagai anak terakhir `<ol>` daftar item; tombol **Edit** per baris
  tetap tanpa penanda. Hitungan file: `aria-busy` 2, `aria-live` 3,
  `role="status"` 4, `role="alert"` 1, `aria-label=` 3, `aria-labelledby` 1,
  `aria-atomic` 0, `className="sr-only"` 2, `role="` 5. Test baru
  `tests/content-delete-status.test.ts` (penjaga statis);
  `tests/content-save-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy=` 1→2, `aria-live="polite"` 2→3, `role="status"` 3→4) dan
  mempersempit penjaga "Add item, Edit dan Delete tanpa aria-busy" menjadi Add
  item + Edit, tanpa melonggarkan penjaga lain. Tanpa cek smoke baru; penjaga
  baris smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-11-27: PR #201 — **Status proses tombol per-baris Delete halaman
  admin Quiz Questions** — tombol **Delete** per soal kini membawa
  `disabled={deleting !== null}` dan `aria-busy={deleting === q.id}` tepat
  sesudah `className` (type/handler/`aria-label`/kelas/ikon `Trash2`
  `aria-hidden` utuh); state baru `deleting` sesudah `notice`, `remove`
  diawali guard `if (deleting) return;` sebelum `confirm`, `setDeleting(q.id)`
  sesudah `setError(null)`, dan `finally { setDeleting(null); }` membersihkan
  — isi `try`/`catch` lama utuh. Satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{deleting ? 'Deleting the
  question…' : ''}</p>` sebagai anak terakhir `<ol>` daftar soal; tombol
  **Edit** per baris tetap tanpa penanda. Hitungan file: `aria-busy` 2,
  `aria-live` 3, `role="status"` 4, `role="alert"` 1, `aria-label=` 6,
  `aria-labelledby` 1, `aria-atomic` 0, `className="sr-only"` 3, `role="` 5.
  Test baru `tests/question-delete-status.test.ts` (penjaga statis);
  `tests/question-save-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy=` 1→2, `aria-live="polite"` 2→3, `role="status"` 3→4) dan
  mempersempit penjaga "Add question, Edit dan Delete tanpa aria-busy"
  menjadi Add question + Edit, tanpa melonggarkan penjaga lain. Tanpa cek
  smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-11-27: PR #200 — **Status proses tombol Try again kartu "My learning"**
  — tombol di dalam galat `role="alert"` `src/components/LearningOverview.tsx`
  kini membawa `onClick={() => void retry()}`, `disabled={retrying}`, dan
  `aria-busy={retrying}` tepat sesudah `className` (kelas persis `font-medium
  underline`, label **Try again** utuh), dengan fungsi baru `retry` sesudah
  `load` (guard `if (retrying) return;`, `setRetrying(true)`,
  `try { await load(); } finally { setRetrying(false); }`) dan state
  `retrying` sesudah `notice`. Satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{retrying ? 'Retrying…' : ''}</p>`
  sebagai anak terakhir section sesudah `<DownloadMyData />`. `load`, notice,
  status **Loading your progress…**, galat `role="alert"`, tombol **Change
  subjects**/**Choose subjects**, `FocusEditor`, dan blok progres utuh.
  Hitungan file: `aria-busy` 1, `aria-live` 2, `role="status"` 3,
  `role="alert"` 1, `aria-label=` 3, `aria-labelledby` 1, `aria-atomic` 0,
  `className="sr-only"` 1, `role="` 6. Test baru
  `tests/learning-overview-retry-status.test.ts` (penjaga statis); tidak ada
  test lain yang diubah. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. Tanpa
  query/RPC/migrasi/dependensi/server function baru.

- 2026-11-27: PR #199 — **Status proses tombol keputusan draf
  Approve/Discard panel "Draft questions with Claude"** — kedua tombol aksi
  per-draf `src/components/AiQuestionDrafts.tsx` kini membawa
  `disabled={deciding !== null}` lalu `aria-busy={deciding === d}` tepat
  sesudah `className` (handler `decide(d, 'approved'|'discarded')`, kelas
  persis, ikon `Check`/`X` `aria-hidden`, dan label **Approve**/**Discard**
  utuh), dan satu pengumuman baru `<p role="status" aria-live="polite"
  className="sr-only">{deciding ? 'Saving your decision…' : ''}</p>` sebagai
  anak terakhir section sesudah baris status **Drafting questions…**.
  State baru `deciding` sesudah `busy`; `decide` diawali guard `if (deciding)
  return;`, `setDeciding(d)` disetel tepat sebelum `await reviewQuestionDraft`,
  dan `finally { setDeciding(null); }` membersihkan — isi `try`/`catch` lama
  utuh. **Edit first** (sinkron) dan **Draft 4 questions** tetap tanpa
  penanda baru; wadah draf `aria-live="polite"` dan galat `role="alert"`
  dipertahankan. Hitungan file: `aria-busy` 3, `aria-live` 3, `role="status"`
  2, `role="alert"` 1, `aria-label=` 1, `aria-labelledby` 0, `aria-atomic` 0,
  `className="sr-only"` 2. Test baru
  `tests/ai-question-drafts-decide-status.test.ts` (penjaga statis);
  `tests/ai-question-drafts-status.test.ts` hanya menyesuaikan hitungan
  (`aria-busy` 1→3, `aria-live` 2→3, `role="status"` 1→2,
  `className="sr-only"` 1→2) dan mempersempit penjaga per-draf menjadi hanya
  **Edit first** tanpa melonggarkan penjaga posisi/kunci lain. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. Tanpa migrasi skema/dependensi/server function/RPC baru.

- 2026-11-27: PR #198 — **Status proses tombol simpan form knowledge state
  `/data-entry`** — tombol submit kini membawa `disabled={savingKnowledgeState}`
  lalu `aria-busy={savingKnowledgeState}` tepat sesudah `className` (urutan
  `type`, `className`, `disabled`, `aria-busy`; kelas `btn w-full bg-cyan-600
  text-white hover:bg-cyan-700 shadow-lg shadow-cyan-600/20` dan label
  `Save Knowledge State` utuh), dan satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{savingKnowledgeState ? 'Saving the
  knowledge state…' : ''}</p>` sebagai anak terakhir form knowledge state
  sesudah `</button>` submit. State baru `savingKnowledgeState` sesudah
  `savingPrerequisite`; `handleAddKnowledgeState` diawali `e.preventDefault()`
  lalu guard `if (savingKnowledgeState) return;`, penanda disetel tepat sebelum
  `await setKnowledgeState`, dan dibersihkan lewat `finally` pada `try/catch`
  yang sudah ada — isi `try` dan `catch` tidak berubah. Banner hasil
  `role={message.type === 'success' ? 'status' : 'alert'}` serta status learner
  (PR #195), concept (PR #196), prerequisite (PR #197), dan blok **Preview**
  knowledge state tetap. Hitungan file: `aria-busy` 4, `aria-live` 5,
  `role="status"` 4, `role="alert"` 0, `aria-label=` 5, `aria-labelledby` 5,
  `aria-atomic` 0, `className="sr-only"` 4, `role="` 11. Test baru
  `tests/data-entry-knowledge-state-save-status.test.ts` (penjaga statis);
  `tests/data-entry-message-banner.test.ts`, `tests/data-entry-tabs.test.ts`,
  `tests/data-entry-data-lists.test.ts`,
  `tests/data-entry-learner-save-status.test.ts`,
  `tests/data-entry-concept-save-status.test.ts`, dan
  `tests/data-entry-prerequisite-save-status.test.ts` hanya menyesuaikan
  hitungan `aria-busy`/`aria-live`/`role`/`sr-only` dan menghapus penjaga "form
  knowledge state tanpa penanda baru" (kini form itu memang membawa penanda;
  di file prerequisite penjaga itu diganti loop positif yang memverifikasi
  status knowledge state) tanpa melonggarkan penjaga posisi/kunci lain. Tanpa
  cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-11-26: PR #197 — **Status proses tombol simpan form prerequisite
  `/data-entry`** — tombol submit kini membawa `disabled={savingPrerequisite}`
  lalu `aria-busy={savingPrerequisite}` tepat sesudah `className` (urutan
  `type`, `className`, `disabled`, `aria-busy`; kelas `btn w-full bg-amber-600
  text-white hover:bg-amber-700 shadow-lg shadow-amber-600/20` dan label
  `Add Prerequisite Edge` utuh), dan satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{savingPrerequisite ? 'Adding the
  prerequisite…' : ''}</p>` sebagai anak terakhir form prerequisite sesudah
  `</button>` submit. State baru `savingPrerequisite` sesudah `savingConcept`;
  `handleAddPrerequisite` diawali `e.preventDefault()` lalu guard
  `if (savingPrerequisite) return;`, penanda disetel tepat sebelum
  `await createEdge`, dan dibersihkan lewat `finally` pada `try/catch` yang
  sudah ada — isi `try` dan `catch` tidak berubah. Banner hasil
  `role={message.type === 'success' ? 'status' : 'alert'}` serta status learner
  PR #195 dan concept PR #196 tetap; form knowledge state tanpa penanda baru.
  Hitungan file: `aria-busy` 3, `aria-live` 4, `role="status"` 3,
  `role="alert"` 0, `aria-label=` 5, `aria-labelledby` 5, `aria-atomic` 0,
  `className="sr-only"` 3, `role="` 10. Test baru
  `tests/data-entry-prerequisite-save-status.test.ts` (penjaga statis);
  `tests/data-entry-concept-save-status.test.ts`,
  `tests/data-entry-learner-save-status.test.ts`,
  `tests/data-entry-message-banner.test.ts`, `tests/data-entry-tabs.test.ts`,
  dan `tests/data-entry-data-lists.test.ts` hanya menyesuaikan hitungan
  `aria-busy`/`aria-live`/`role`/`sr-only` dan mempersempit penjaga "dua form
  lain" menjadi form knowledge state. Tanpa cek smoke baru; penjaga baris smoke
  2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh
  hijau sebelum merge.

- 2026-11-26: PR #196 — **Status proses tombol simpan form concept
  `/data-entry`** — tombol submit kini membawa `disabled={savingConcept}` lalu
  `aria-busy={savingConcept}` tepat sesudah `className` (urutan `type`,
  `className`, `disabled`, `aria-busy`; kelas `btn w-full bg-purple-600
  text-white hover:bg-purple-700 shadow-lg shadow-purple-600/20` dan label
  `Add Concept` utuh), dan satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{savingConcept ? 'Adding the
  concept…' : ''}</p>` sebagai anak terakhir form concept sesudah `</button>`
  submit. State baru `savingConcept` sesudah `savingLearner`;
  `handleAddConcept` diawali `e.preventDefault()` lalu guard
  `if (savingConcept) return;`, penanda disetel tepat sebelum
  `await createConcept`, dan dibersihkan lewat `finally` pada `try/catch` yang
  sudah ada — isi `try` dan `catch` tidak berubah. Banner hasil
  `role={message.type === 'success' ? 'status' : 'alert'}` serta status learner
  PR #195 tetap; dua form lain (prerequisite, knowledge state) tanpa
  `aria-busy`/status baru. Hitungan file: `aria-busy` 2, `aria-live` 3,
  `role="status"` 2, `role="alert"` 0, `aria-label=` 5, `aria-labelledby` 5,
  `aria-atomic` 0, `className="sr-only"` 2, `role="` 9. Test baru
  `tests/data-entry-concept-save-status.test.ts` (penjaga statis);
  `tests/data-entry-learner-save-status.test.ts`,
  `tests/data-entry-message-banner.test.ts`, `tests/data-entry-tabs.test.ts`,
  dan `tests/data-entry-data-lists.test.ts` hanya menyesuaikan hitungan
  `aria-busy`/`aria-live`/`role`/`sr-only` dan mempersempit penjaga "tiga form
  lain" menjadi dua form prerequisite/state. Tanpa cek smoke baru; penjaga
  baris smoke 2748 tetap. Satu entri log bertanggal di `docs/ROADMAP.md`.
  `npm run ci` utuh hijau sebelum merge.

- 2026-11-26: PR #195 — **Status proses tombol simpan form learner
  `/data-entry`** — tombol submit kini membawa `disabled={savingLearner}` lalu
  `aria-busy={savingLearner}` tepat sesudah `className` (urutan `type`,
  `className`, `disabled`, `aria-busy`; kelas `btn btn-success w-full` dan label
  `{learnerInputMode === 'json' ? 'Submit JSON' : 'Add Learner'}` utuh), dan satu
  pengumuman baru `<p role="status" aria-live="polite" className="sr-only">
  {savingLearner ? 'Adding the learner…' : ''}</p>` sebagai anak terakhir form
  learner sesudah `</button>` submit. State baru `savingLearner` sesudah
  `learnerJson`; `handleAddLearner` diawali `e.preventDefault()` lalu guard
  `if (savingLearner) return;`, jalur `return` JSON rusak tetap sebelum
  `setSavingLearner(true)`, penanda disetel tepat sebelum `await createLearner`,
  dan dibersihkan lewat `finally` pada `try/catch` yang sudah ada — isi `try`
  dan `catch` tidak berubah. Banner hasil
  `role={message.type === 'success' ? 'status' : 'alert'}` tetap; tiga form lain
  tanpa `aria-busy`/status. Hitungan file: `aria-busy` 1, `aria-live` 2,
  `role="status"` 1, `role="alert"` 0, `aria-label=` 5, `aria-labelledby` 5,
  `aria-atomic` 0, `className="sr-only"` 1. Test baru
  `tests/data-entry-learner-save-status.test.ts` (13 penjaga statis);
  `tests/data-entry-message-banner.test.ts`, `tests/data-entry-tabs.test.ts`,
  dan `tests/data-entry-data-lists.test.ts` hanya menyesuaikan hitungan
  `aria-live`/`role="` dan mempersempit penjaga "hanya banner". Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-11-26: PR #194 — **Status proses tombol Refresh grafik `/domains`** —
  tombol kini membawa `type="button"`, `disabled={loading}`, dan
  `aria-busy={loading}` tepat sesudah `onClick={buildGraph}` (urutan `onClick`,
  `type`, `disabled`, `aria-busy`; `whileHover`/`whileTap`, kelas persis, ikon
  `RefreshCw` `size={18}` + spin + `aria-hidden`, dan label **Refresh** utuh),
  plus satu pengumuman baru `<p role="status" aria-live="polite"
  className="sr-only">{loading ? 'Refreshing the domain graph…' : ''}</p>`
  sebagai anak terakhir baris kontrol `<div className="flex flex-wrap
  items-center gap-4">` sesudah wadah pemilih learner. `loading` hanya dipakai
  tombol, ikonnya, dan blok loading, jadi tidak ada state baru. `buildGraph`
  serta efek/pemilih learner tidak berubah, kedua tombol
  **Correlations**/**Subscales** tetap `aria-pressed` tanpa
  `disabled`/`aria-busy`. Hitungan file: `aria-busy` 1, `aria-live="polite"`
  1, `role="status"` 1, `role="alert"` 0, `aria-label` 0, `aria-labelledby` 0,
  `aria-atomic` 0, `className="sr-only"` 1. Test baru
  `tests/domains-refresh-status.test.ts` (10 penjaga statis); tidak ada test
  lain yang dilonggarkan. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge.

- 2026-11-26: PR #193 — **Status proses tombol simpan form knowledge state
  `/admin/states`** — tombol submit kini membawa `disabled={saving}` lalu
  `aria-busy={saving}` tepat sesudah `className` (urutan `type`, `className`,
  `disabled`, `aria-busy`; kelas `btn btn-success flex items-center gap-2`,
  ikon `<Save className="w-4 h-4" />`, dan label `Save` utuh), tombol
  **Cancel** `disabled={saving}` tanpa `aria-busy` (`type="button"`,
  `onClick={() => setShowForm(false)}`, kelas persis), dan satu pengumuman baru
  `<p role="status" aria-live="polite" className="sr-only">{saving ? 'Saving the
  knowledge state…' : ''}</p>` sebagai anak terakhir form sesudah wadah dua
  tombol. State baru `saving` sesudah `error`; `handleSubmit` diawali guard
  `if (saving) return;`, blok `if (!db)` tetap sebelum `setSaving(true)`,
  `setSaving(true)` tepat sebelum `try`, dan pembersihan lewat `finally` pada
  `try/catch` yang sudah ada — isi `try` (`setKnowledgeState`, penutupan form,
  reset `formData`, `fetchStates`) dan `catch` tidak berubah. Hitungan file:
  `aria-busy` 1, `aria-live="polite"` 1, `role="status"` 1, `role="alert"` 0,
  `aria-label` 0, `aria-labelledby` 0, `aria-atomic` 0,
  `className="sr-only"` 1. Test baru `tests/knowledge-state-save-status.test.ts`
  (14 penjaga statis); tidak ada test lain yang dilonggarkan. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-11-26: PR #192 — **Status proses tombol Create form prerequisite
  `/admin/prerequisites`** — tombol submit kini membawa `disabled={saving}` lalu
  `aria-busy={saving}` tepat sesudah `className` (urutan `type`, `className`,
  `disabled`, `aria-busy`; kelas `btn btn-success flex items-center gap-2`,
  ikon `<Save className="w-4 h-4" />`, dan label `Create` utuh), tombol
  **Cancel** `disabled={saving}` tanpa `aria-busy` (`type="button"`,
  `onClick={() => setShowForm(false)}`, kelas persis), dan satu pengumuman baru
  `<p role="status" aria-live="polite" className="sr-only">{saving ? 'Saving the
  prerequisite…' : ''}</p>` sebagai anak terakhir form sesudah wadah dua tombol.
  State baru `saving` sesudah `error`; `handleSubmit` diawali guard
  `if (saving) return;`, blok validasi diri tetap sebelum `setSaving(true)`,
  `setSaving(true)` tepat sebelum `try`, dan pembersihan lewat `finally` pada
  `try/catch` yang sudah ada — isi `try` (`createEdge`, penutupan form, reset
  `formData`) dan `catch` tidak berubah. Hitungan file: `aria-busy` 1,
  `aria-live="polite"` 1, `role="status"` 1, `role="alert"` 0, `aria-label` 0,
  `aria-labelledby` 0, `aria-atomic` 0, `className="sr-only"` 2 (radio
  **Strength** + baris status baru). Test baru
  `tests/prerequisite-save-status.test.ts` (13 penjaga statis); tidak ada test
  lain yang dilonggarkan. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap.
  Satu entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau
  sebelum merge.

- 2026-11-26: PR #191 — **Status proses tombol simpan form konsep
  `/admin/concepts`** — tombol submit **Create**/**Update** kini membawa
  `disabled={saving}` lalu `aria-busy={saving}` tepat sesudah `className`
  (urutan `type`, `className`, `disabled`, `aria-busy`; kelas
  `btn btn-success flex items-center gap-2`, ikon `<Save className="w-4 h-4" />`,
  dan label `{editingConcept ? 'Update' : 'Create'}` utuh), tombol **Cancel**
  `disabled={saving}` tanpa `aria-busy` (`type="button"`,
  `onClick={() => setShowForm(false)}`, kelas persis), dan satu pengumuman baru
  `<p role="status" aria-live="polite" className="sr-only">{saving ?
  'Saving the concept…' : ''}</p>` sebagai anak terakhir form sesudah wadah dua
  tombol. State baru `saving` sesudah `error`; `handleSubmit` diawali guard
  `if (saving) return;`, menyetel `setSaving(true)` sesudah `setError('')`, dan
  membersihkan lewat `finally` pada `try/catch` yang sudah ada — isi `try`
  (perakitan `conceptData`, `updateConcept`/`createConcept`, penutupan form,
  `resetForm()`) dan `catch` tidak berubah. Hitungan file: `aria-busy` 1,
  `aria-live="polite"` 1, `role="status"` 1, `role="alert"` 0, `aria-label` 0,
  `aria-labelledby` 0, `aria-atomic` 0, `className="sr-only"` 1. Test baru
  `tests/concept-save-status.test.ts` (12 penjaga statis); tidak ada test lain
  yang dilonggarkan. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu
  entri log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum
  merge.

- 2026-11-26: PR #190 — **Tombol "Import from a file" + status proses halaman
  `/admin/learners`** — label pembungkus impor kini membawa
  `aria-busy={importing}` tepat sesudah `className`
  (`btn btn-secondary flex cursor-pointer items-center gap-2
  focus-within:ring-2 focus-within:ring-primary`; ikon `Upload`
  `aria-hidden="true"`, teks **Importing…**/**Import from a file**, input file
  `sr-only` `disabled={importing}`, dan handler `onChange` yang mereset
  `e.target.value` lalu `void handleImport(file)` utuh) dan satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{importing ?
  'Importing the learner file…' : ''}</p>` sebagai anak terakhir baris aksi
  sesudah `<RefreshExampleData />`. Tanpa state baru; notice hasil
  `data-testid="import-notice"` tetap tepat sesudah baris aksi, `handleImport`
  (guard `MAX_IMPORT_BYTES`, `setError('')`, `setImportNotice('')`,
  `setImporting(true)`, `importLearner`, `refresh`, pesan notice, `finally`),
  `handleSubmit`/`handleDelete`, daftar learner, tombol
  **Add Learner**/**Edit**/**Delete**, `DownloadWorkspace`, dan copy lain utuh.
  Hitungan file: `aria-busy` 1, `aria-live="polite"` 2, `role="status"` 2,
  `role="alert"` 0, `aria-label` 0, `aria-labelledby` 0, `aria-atomic` 0,
  `className="sr-only"` 2. Test baru `tests/learners-import-status.test.ts`
  (7 penjaga statis); tidak ada test lain yang dilonggarkan. Tanpa cek smoke
  baru; penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-11-26: PR #189 — **Tombol "Run All Tests" + status proses halaman
  `/tests`** — tombol di wadah `<motion.div className="mb-6">` kini membawa
  `aria-busy={isRunning}` tepat sesudah `disabled={isRunning}`
  (`whileHover`/`whileTap`/`onClick`/`className` termasuk percabangan
  `isRunning`, ikon `Play` `size={20}` + `animate-pulse` + `aria-hidden="true"`,
  dan label **Running Tests...**/**Run All Tests** utuh) dan satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{isRunning ?
  'Running your tests…' : ''}</p>` sebagai anak terakhir wadah tombol. Tanpa
  state baru; `runAllTests`, `runTest`, `statusLabel`/`getStatusIcon`, definisi
  grup, toggle grup (`aria-expanded`/`aria-controls`), summary **Total Tests**/
  **Passed**/**Failed**, **Test Coverage**, dan copy lain utuh. Hitungan file:
  `aria-busy` 1, `aria-live="polite"` 1, `role="status"` 1, `role="alert"` 0,
  `aria-label` 0, `aria-labelledby` 0, `aria-atomic` 0, `className="sr-only"`
  2. Test baru `tests/tests-run-status.test.ts`; `tests/tests-page-a11y.test.ts`
  hanya menyesuaikan hitungan `sr-only` dan mempersempit penjaga "tanpa live
  region/role" menjadi tepat satu baris status baru. Tanpa cek smoke baru;
  penjaga baris smoke 2748 tetap. Satu entri log bertanggal di
  `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.

- 2026-11-26: PR #188 — **Tombol Refresh manual + status proses halaman
  `/status`** — tombol **Refresh** header `src/routes/status.tsx` kini membawa
  `type="button"` dan `aria-busy={loading}` tepat sesudah `disabled={loading}`
  (urutan `onClick`/`disabled`/`aria-busy`; kelas persis, ikon `RefreshCw`
  `size={16}` + spin + `aria-hidden="true"`, label **Refresh** utuh) dan satu
  pengumuman baru `<p role="status" aria-live="polite" className="sr-only">
  {loading ? 'Refreshing the system status…' : ''}</p>` sebagai anak terakhir
  header `<motion.div className="mb-8">`. Tanpa state baru; `fetchStatus`
  (`refreshStats` lalu `buildStatusData`), `buildStatusData` (guard,
  `setLoading`/`setError`, kartu metrik, `finally`), efek pemuat, interval 30
  detik, blok loading + `Loader2`, blok galat, kartu status, dan copy lain utuh.
  Hitungan file: `aria-busy` 1, `aria-live="polite"` 1, `role="status"` 1,
  `role="alert"` 0, `aria-label` 0, `aria-labelledby` 0, `aria-atomic` 0,
  `className="sr-only"` 3. Test baru `tests/status-refresh-status.test.ts` (12
  penjaga statis); `tests/status-a11y.test.ts` hanya menyesuaikan hitungan
  `sr-only` dan mempersempit penjaga "tanpa live region/role" ke satu baris
  status baru. Tanpa cek smoke baru; penjaga baris smoke 2748 tetap. Satu entri
  log bertanggal di `docs/ROADMAP.md`. `npm run ci` utuh hijau sebelum merge.
- 2026-11-26: PR #187 — **Tombol Refresh manual + status proses halaman
  `/recommendations`** — kartu pemilih learner `src/routes/recommendations.tsx`
  kini memuat tombol **Refresh** di dalam baris pemilih, sesudah `</select>`
  (`type="button"`, `onClick={() => void computeZPD()}`,
  `disabled={loading || !selectedLearner}`, `aria-busy={loading}`; urutan
  click/disabled/aria-busy, kelas `btn btn-secondary inline-flex items-center
  gap-2`, ikon `RefreshCw` `size={16}` + spin + `aria-hidden="true"`, label
  **Refresh**) dan satu pengumuman baru `<p role="status" aria-live="polite"
  className="sr-only">{loading ? 'Refreshing your recommendations…' : ''}</p>`
  sebagai anak terakhir kartu. Tanpa state baru; `computeZPD` (guard,
  `requestSeq`, `Promise.all` ZPD + konsep, `generateLearningPath`, `finally`)
  dan efek pemuatnya utuh. Hitungan file: `aria-busy` 1, `aria-live="polite"`
  1, `role="status"` 2, `role="alert"` 0, `aria-label` 3, `aria-labelledby` 6,
  `aria-atomic` 0. Pemilih learner, baris **Finding what you're ready to
  learn…**, `ConceptSearch`, tablist **Recommendation views**, kartu
  rekomendasi/zonas/jalur, empty state, dan copy lain tidak berubah; tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/recommendations-refresh-status.test.ts` (13 penjaga statis);
  `tests/recommendations-learning-path.test.ts` dan
  `tests/recommendations-zones.test.ts` hanya mempersempit penjaga "tanpa
  `aria-live`" dari seluruh halaman ke blok jalur/zonas masing-masing tanpa
  melonggarkan penjaga lain. Tanpa cek smoke baru, penjaga baris smoke 2748
  tetap. `npm run ci` utuh hijau sebelum merge.
- 2026-11-26: PR #186 — **Tombol Refresh manual + status proses halaman
  `/progress`** — kartu pemilih learner `src/routes/progress.tsx` kini memuat
  tombol **Refresh** (`type="button"`, `onClick={() => setRefreshKey((n) => n
  + 1)}`, `disabled={loading || !selectedLearnerId}`, `aria-busy={loading}`;
  urutan click/disabled/aria-busy, kelas `btn btn-secondary inline-flex
  items-center gap-2 mt-3`, ikon `RefreshCw` `size={16}` + spin +
  `aria-hidden="true"`, label **Refresh**) dan satu pengumuman baru `<p
  role="status" aria-live="polite" className="sr-only">{loading ? 'Refreshing
  your progress…' : ''}</p>` sebagai anak terakhir kartu. State baru
  `refreshKey` sesudah `requestSeq`; efek pemuatan tetap satu dengan dependensi
  `[selectedLearnerId, refreshKey]` dan isi lama utuh (`getLearnerProgress`
  yang sama). Hitungan file: `aria-busy` 1, `aria-live="polite"` 1,
  `role="status"` 2, `role="alert"` 1, `aria-label` 2, `aria-labelledby` 4,
  `aria-atomic` 0. Pemilih learner, baris **Loading your progress…**, kartu
  This week/Streaks/**Week by week**/**Recent activity**, empty state, `busy`,
  `noLearner`, dan copy lain tidak berubah; tanpa query/RPC/migrasi/dependensi
  baru. Test baru `tests/progress-refresh-status.test.ts` (12 penjaga statis);
  tanpa cek smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh
  hijau sebelum merge.
- 2026-11-26: PR #185 — **Status proses tombol "Refresh" grafik
  `/combined-graph`** — tombol di kartu kontrol `src/routes/combined-graph.tsx`
  kini membawa `type="button"`, `disabled={loading}`, dan `aria-busy={loading}`
  tepat sesudah `onClick={buildGraph}` (urutan click/disabled/aria-busy;
  `whileHover`/`whileTap`/kelas/label **Refresh** utuh, ikon `RefreshCw` tetap
  `size={18}` + spin + `aria-hidden="true"`), dengan satu pengumuman baru
  `<p role="status" aria-live="polite" className="sr-only">{loading ?
  'Refreshing the combined graph…' : ''}</p>` sebagai anak terakhir baris
  kontrol pertama, sesudah wadah pemilih learner dan sebelum blok **View
  Toggles**. Hitungan file: `aria-busy` 1, `aria-live="polite"` 1,
  `role="status"` 1, `role="alert"` 0, `aria-label` 0, `aria-labelledby` 0,
  `aria-atomic` 0. `buildGraph`, efeknya, `selectedLearner`, ketiga **View
  Toggles** (`aria-pressed`, tanpa `aria-busy`), pemilih learner, dan copy lain
  tidak berubah; tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/combined-graph-refresh-status.test.ts` (10 penjaga statis); tanpa cek
  smoke baru. `npm run ci` utuh hijau sebelum merge.
- 2026-11-26: PR #184 — **Status proses tombol "Refresh" grafik `/graph`** —
  tombol di kartu kontrol `src/routes/graph.tsx` kini membawa `type="button"`,
  `disabled={loading}`, dan `aria-busy={loading}` tepat sesudah
  `onClick={buildGraph}` (urutan click/disabled/aria-busy; `whileHover`/
  `whileTap`/kelas/label **Refresh** utuh, ikon `RefreshCw` tetap
  `size={18}` + spin dan kini `aria-hidden="true"`), dengan satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{loading ?
  'Refreshing the knowledge graph…' : ''}</p>` sebagai anak terakhir baris
  kontrol sesudah wadah pemilih learner (hitungan file: `aria-busy` 1,
  `aria-live="polite"` 1, `role="status"` 1, `role="alert"` 0, `aria-label` 2,
  `aria-labelledby` 0, `aria-atomic` 0). `buildGraph` (guard, `buildSeq`,
  `setLoading`, loop knowledge states, overlay), efek, pemilih learner, kartu
  statistik/grafik/panel detail, dan copy lain tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/graph-refresh-status.test.ts` (9 penjaga statis); tidak ada test lain
  yang berubah. Tanpa cek smoke baru, penjaga baris smoke 2748 tetap.
  `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`).

- 2026-11-26: PR #183 — **Status proses tombol "Refresh study plan" kartu
  Today** — tombol ikon di baris pemilih learner `src/components/StudyToday.tsx`
  kini membawa `aria-busy={loading}` tepat sesudah `disabled={loading}`
  (`type="button"`, `onClick={() => load()}`, `aria-label="Refresh study
  plan"`, kelas persis, dan ikon `RefreshCw` utuh), dengan satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{loading ?
  'Refreshing your study plan…' : ''}</p>` sebagai anak terakhir baris pemilih
  learner sesudah `</button>` Refresh (hitungan file: `aria-busy` 3,
  `aria-live="polite"` 4, `role="status"` 5, `role="alert"` 1). Kedua tombol
  snooze beserta statusnya, notice lama, tombol **Try again**, `load`, dan
  `Placeholder` tidak berubah; tanpa `aria-label`/`aria-labelledby`/
  `aria-atomic` baru. Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/study-today-refresh-status.test.ts` (10 penjaga statis);
  `tests/study-today-unsnooze-status.test.ts` tidak berubah. Tanpa cek smoke
  baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`).

- 2026-11-26: PR #182 — **Status proses tombol "Save Profile" halaman
  profil** — tombol **Save Profile** di blok **Save Button & Surprise Me**
  `src/routes/profile.tsx` kini membawa `aria-busy={saving}` tepat sesudah
  `disabled={saving}` (handler `onClick={saveProfile}`, kelas persis, ikon
  `Save`, dan label `Saving...`/`Save Profile` utuh), dengan satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{saving ?
  'Saving your profile…' : ''}</p>` sebagai anak terakhir blok sesudah
  `</motion.button>` Save Profile (hitungan halaman: `aria-busy` 6,
  `aria-live` 3, `role="status"` 4, `role="alert"` 1). Tombol **Surprise
  Me!** tetap tanpa `disabled`/`aria-busy`; status kuis asesmen/batch dan
  notice galat/sukses lama, serta alur `saveProfile`/`persistScores`/
  `handleSurpriseMe` tidak berubah; tanpa `aria-label`/`aria-labelledby`/
  `aria-atomic` baru. Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/profile-save-status.test.ts` (13 penjaga statis);
  `tests/profile-assessment-save-status.test.ts` dan
  `tests/profile-batch-save-status.test.ts` hanya menyesuaikan hitungan
  halaman tanpa melonggarkan penjaga posisi/kunci. Tanpa cek smoke baru,
  penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`).

- 2026-11-26: PR #181 — **Status proses tombol simpan batch asesmen halaman
  profil** — ketiga tombol di kartu **All questions on one page**
  `src/routes/profile.tsx` (tombol header `ref={batchSubmitRef}`
  `onClick={() => submitBatchAssessments()}` dengan `disabled={saving ||
  getBatchProgress().answered === 0}`, **Save quiz results** di blok
  `data-testid="batch-overwrite-confirm"` `onClick={() =>
  submitBatchAssessments(true)}`, dan **Save answers** di panel lengket bawah
  `onClick={() => submitBatchAssessments()}`) kini membawa
  `aria-busy={saving}` tepat sesudah `disabled` miliknya (handler, ref,
  kelas persis, ikon `Send`/`CheckCircle` `aria-hidden`, dan label
  `Saving…`/`Save answers`/`Save quiz results` utuh), dengan satu pengumuman
  baru `<p role="status" aria-live="polite" className="sr-only">{saving ?
  'Saving your quiz results…' : ''}</p>` sebagai anak terakhir kartu batch
  sesudah `)}` penutup kondisi panel lengket (hitungan halaman: `aria-busy`
  5, `aria-live` 2, `role="status"` 3, `role="alert"` 1). **Go back** tetap
  tanpa `disabled`/`aria-busy`; blok konfirmasi timpa, daftar soal per
  kategori, progres, status kuis asesmen (PR #180) dan notice galat/sukses
  lama, serta alur `submitBatchAssessments`/`cancelBatchOverwrite` tidak
  berubah; tanpa `aria-label`/`aria-labelledby`/`aria-atomic` baru. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/profile-batch-save-status.test.ts` (14 penjaga statis);
  `tests/profile-assessment-save-status.test.ts` hanya menyesuaikan hitungan
  halaman (`aria-busy` kini lima, `aria-live` dua, `role="status"` tiga)
  tanpa melonggarkan penjaga posisi/kunci. Tanpa cek smoke baru (menyimpan
  batch butuh menjawab banyak soal dan status pending hanya sesaat), penjaga
  baris smoke 2748 tetap. `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`,
  `CI_PORT=9201 CI_PREVIEW_PORT=9203`: install, typecheck, lint 0/0, tests,
  build, anggaran bundel, CSP produksi, smoke Playwright + PGlite).

- 2026-11-26: PR #180 — **Status proses tombol simpan kuis asesmen halaman
  profil** — kedua tombol simpan di kartu soal asesmen `src/routes/profile.tsx`
  (**Save quiz result** `onClick={() => submitAssessment(true)}` dan **Save my
  answers** `onClick={() => submitAssessment()}`) kini membawa
  `aria-busy={saving}` tepat sesudah `disabled` miliknya (handler, kelas
  persis, ikon `CheckCircle` `aria-hidden`, dan label
  `Saving…`/`Save quiz result`/`Save my answers` utuh), dengan satu
  pengumuman baru `<p role="status" aria-live="polite" className="sr-only">
  {saving ? 'Saving your quiz result…' : ''}</p>` sebagai anak terakhir kartu
  soal sesudah baris dua tombol (hitungan halaman: `aria-busy` 2,
  `aria-live` 1, `role="status"` 2, `role="alert"` 1). **Go back**/**Cancel**
  tetap tanpa `disabled`/`aria-busy`; blok konfirmasi timpa
  (`data-testid="quiz-overwrite-confirm"`), daftar soal/Progres, notice
  galat/sukses lama, dan alur `submitAssessment`/`persistScores` tidak
  berubah; tanpa `aria-label`/`aria-labelledby`/`aria-atomic` baru. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/profile-assessment-save-status.test.ts` (12 penjaga statis); tidak
  ada test lain yang dilonggarkan. Tanpa cek smoke baru (menyimpan hasil kuis
  butuh menjawab soal dan status pending hanya sesaat), penjaga baris smoke
  2748 tetap. `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`: install,
  typecheck, lint 0/0, tests, build, anggaran bundel, CSP produksi, smoke
  Playwright + PGlite).

- 2026-11-26: PR #179 — **Status proses tombol "Refresh" halaman
  `/gaps`** — tombol di kartu pemilih learner kini membawa
  `aria-busy={loading}` tepat sesudah `disabled={loading}`
  (`whileHover`/`whileTap`/`onClick`/kelas/ikon/label utuh), dengan satu
  pengumuman baru `<p role="status" aria-live="polite" className="sr-only">
  {loading ? 'Refreshing gaps…' : ''}</p>` sebagai anak terakhir kartu pemilih
  learner sesudah baris pemilih + tombol (hitungan halaman: `aria-busy` 1,
  `aria-live` 2, `role="status"` 3, `role="alert"` 0). Status **Checking what
  needs attention…** dan notice snooze tetap; tombol per-review **Review it
  now** tetap tanpa `aria-busy`; alur `fetchGapData`/`handleLearnerChange`/
  `reviewNow`, daftar/panel lain, dan copy tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/gaps-refresh-status.test.ts` (10 penjaga statis); tidak ada test lain
  yang dilonggarkan. Tanpa cek smoke baru (status pending hanya sesaat),
  penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`).
- 2026-11-26: PR #178 — **Status proses tombol "Compute Profiles" dan "Save
  Scores" halaman admin Psychometrics** — kedua tombol di kartu **Score
  Progress** kini membawa `aria-busy={computing}`/`aria-busy={savingScores}`
  tepat sesudah `disabled` (onClick/kelas/ikon/label utuh), dengan dua penanda
  baru sesudah `saving` yang disetel tepat sesudah `setSaving(true)` dan
  dibersihkan tepat sesudah `setSaving(false)` di `finally` yang sudah ada
  (tanpa `finally` baru; guard tetap). Satu pengumuman baru `<p role="status"
  aria-live="polite" className="sr-only">{computing ? 'Computing profiles…' :
  savingScores ? 'Saving scores…' : ''}</p>` sebagai anak terakhir kartu
  **Score Progress** sesudah baris header dua tombol (hitungan halaman:
  `aria-busy` 2, `aria-live` 1, `role="status"` 1, `role="alert"` 0). Alur
  `handleSaveScores`/`handleComputeProfiles`, kartu **Learning
  Style**/**Cognitive Profile**, bar progres, akordeon skor, pilihan learner,
  blok galat/sukses, dan copy lain tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/psychometrics-save-status.test.ts` (13 penjaga statis); tidak ada
  test lain yang dilonggarkan. Tanpa cek smoke baru (menyimpan skor butuh
  mengisi input dan memilih learner), penjaga baris smoke 2748 tetap.
  `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`: 1874/1874 test, 515 suite,
  lint 0/0, build, anggaran bundel, CSP produksi, smoke Playwright + PGlite).
- 2026-11-26: PR #177 — **Status proses tombol "Save question" form soal
  halaman admin Quiz Questions** — tombol submit kini membawa
  `aria-busy={saving}` tepat sesudah `disabled={saving}`
  (type/handler/kelas/ikon/label utuh), dengan satu pengumuman baru `<p
  role="status" aria-live="polite" className="sr-only">{saving ? 'Saving the
  question…' : ''}</p>` sebagai anak terakhir form sesudah wadah dua tombol;
  tombol **Cancel** tetap `disabled={saving}` tanpa `aria-busy` dan tetap
  membuang draf AI (`reviewQuestionDraft({ decision: 'discarded' })`). Notice
  hasil `role="status"` `aria-live="polite"` bersyarat dan galat
  `role="alert"` serta baris **Loading questions…** tetap (hitungan halaman:
  `aria-busy` 1, `aria-live` 2, `role="status"` 3, `role="alert"` 1). Alur
  `submit` (termasuk cabang `aiOriginal` → `reviewQuestionDraft`), `load`/
  `openForm`/`edit`/`remove`, tombol **Add question**/per-item
  **Edit**/**Delete**, `AiQuestionDrafts`, field form, heading, dan copy lain
  tidak berubah. Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/question-save-status.test.ts` (14 penjaga statis); tidak ada test
  lain yang dilonggarkan. Tanpa cek smoke baru (menyimpan butuh mengisi form
  dan interaksi), penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`).
- 2026-11-26: PR #176 — **Status proses tombol "Save item" form konten
  pelajaran halaman admin Lesson Content** — tombol submit kini membawa
  `aria-busy={saving}` tepat sesudah `disabled={saving}`
  (type/handler/kelas/ikon/label utuh), dengan satu pengumuman baru `<p
  role="status" aria-live="polite" className="sr-only">{saving ? 'Saving the
  item…' : ''}</p>` sebagai anak terakhir form sesudah wadah dua tombol;
  tombol **Cancel** tetap `disabled={saving}` tanpa `aria-busy`. Notice
  hasil `role="status"` `aria-live="polite"` bersyarat dan galat
  `role="alert"` serta baris **Loading lesson content…** tetap (hitungan
  halaman: `aria-busy` 1, `aria-live` 2, `role="status"` 3, `role="alert"`
  1). Alur `submit`/`load`/`openForm`/`edit`/`remove`, tombol
  **Add item**/per-item **Edit**/**Delete**, `CONTENT_KIND_LABELS`, daftar
  `<ol>` + `RichText`, field form, heading, dan copy lain tidak berubah.
  Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/content-save-status.test.ts` (13 penjaga statis); tidak ada test
  lain yang dilonggarkan. Tanpa cek smoke baru (menyimpan butuh mengisi
  form dan interaksi), penjaga baris smoke 2748 tetap. `npm run ci` utuh
  hijau (`TMPDIR=/tmp/opencode`).
- 2026-11-26: PR #175 — **Status proses tombol "Draft with Claude" dan "Save
  what I kept" halaman admin Curriculum Import** — tombol submit form draf
  kini membawa `aria-busy={drafting}` dan tombol **Save what I kept** di
  section **Review the draft** (`data-testid="curriculum-draft"`)
  `aria-busy={saving}`, keduanya tepat sesudah `disabled={busy}`
  (type/handler/kelas/ikon/label utuh), dengan dua penanda terpisah
  `drafting`/`saving` sesudah `busy` (disetel tepat sesudah `setBusy(true)`,
  dibersihkan tepat sesudah `setBusy(false)` di `finally` yang sudah ada,
  tanpa `finally` baru; guard `if (busy) return`/`if (!plan || busy) return`
  tetap). Ada dua pengumuman baru: `<p role="status" aria-live="polite"
  className="sr-only">{drafting ? 'Drafting your curriculum…' : ''}</p>`
  sebagai anak terakhir form draf dan `<p role="status" aria-live="polite"
  className="sr-only">{saving ? 'Saving what you kept…' : ''}</p>` sebagai
  anak terakhir section review; notice hasil `role="status"`
  `aria-live="polite"` bersyarat dan galat `role="alert"` tetap (hitungan
  halaman: `aria-busy` 2, `aria-live` 3, `role="status"` 3, `role="alert"`
  1). Alur `draft`/`save`/`pickFile`/`toggleAi`/`loadAi`, checkbox dua
  fieldset, input, `data-testid`, heading, dan copy lain tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/curriculum-draft-status.test.ts` (13 penjaga statis); tidak ada test
  lain yang dilonggarkan. Tanpa cek smoke baru (alur draf butuh API key
  Anthropic sungguhan), penjaga baris smoke 2748 tetap. `npm run ci` utuh
  hijau (`TMPDIR=/tmp/opencode`, `CI_PORT=9191 CI_PREVIEW_PORT=9193`).
- 2026-11-26: PR #174 — **Status proses tombol "Draft 4 questions" panel
  "Draft questions with Claude" admin Quiz Questions** — tombol `<button
  type="button" onClick={() => void draft()} disabled={busy}>` kini membawa
  `aria-busy={busy}` tepat sesudah `disabled={busy}` (handler
  `onClick={() => void draft()}`, kelas `btn btn-primary flex items-center
  justify-center gap-2 disabled:opacity-60`, spinner `{busy && <Loader2
  className="h-4 w-4 animate-spin" aria-hidden="true" />}`, dan label **Draft
  4 questions** utuh); `busy` hanya dipakai aksi draf ini (tombol
  **Approve**/**Edit first**/**Discard** memanggil `decide`/`edit` tanpa
  `busy`), jadi aman dipakai langsung tanpa state baru. Sebagai anak terakhir
  `<section ... aria-label="Draft questions with Claude"
  data-testid="ai-question-drafts">` — sesudah blok `{drafts && (...)}`,
  sebelum `</section>` — ada satu `<p role="status" aria-live="polite"
  className="sr-only">{busy ? 'Drafting questions…' : ''}</p>` yang hanya
  berbunyi selama draf dibuat dan kosong saat idle; wadah draf lama tetap
  `aria-live="polite"` dan galat tetap `role="alert"` (hitungan halaman:
  `aria-busy` 1, `aria-live` 2, `role="status"` 1, `role="alert"` 1). Alur
  `draft` (validasi key `sk-ant-`, `setBusy(true)`, `setError(null)`,
  `draftQuizQuestions`, `setDrafts`/`setRejected`, `finally setBusy(false)`),
  `decide`/`edit`, `useEffect` key/`conceptId`, input key
  (`type="password"`, `autoComplete="off"`), select **Kind**, heading,
  paragraf, empty state, dan `QUESTION_DRAFT_KINDS` tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/ai-question-drafts-status.test.ts` (10 penjaga statis); tidak ada
  test lain yang dilonggarkan. Tanpa cek smoke baru (alur draf butuh API key
  Anthropic sungguhan), penjaga baris smoke 2748 tetap. `npm run ci` utuh
  hijau (`TMPDIR=/tmp/opencode`, `CI_PORT=9181 CI_PREVIEW_PORT=9183`).
- 2026-11-26: PR #173 — **Status proses tombol "Start learning" form
  onboarding** — tombol submit kini membawa `aria-busy={submitting}` tepat
  sesudah `disabled={saving || !isReady}` (kelas/label/spinner/panah utuh),
  dengan penanda `submitting` terpisah dari `saving` agar tombol tidak tampak
  sibuk saat contoh dihapus lewat **Start with an empty workspace**;
  `setSubmitting(true)` disetel sesudah `setSaving(true)` di `submit` dan
  `setSubmitting(false)` dibersihkan sesudah `setSaving(false)` di `catch`
  (tanpa `finally` baru). Sebagai anak terakhir `<form>` ada satu `<p
  role="status" aria-live="polite" className="sr-only">{submitting ?
  'Creating your plan…' : ''}</p>` yang hanya berbunyi selama profil dibuat;
  baris **Loading subjects…** (`role="status"` tanpa `aria-live`), galat
  `role="alert"`, kedua tombol sekunder (tetap `disabled={saving}` tanpa
  `aria-busy`), dan alur `submit`/`startEmpty` tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/onboarding-start-status.test.ts` (14 penjaga statis);
  `tests/onboarding.test.ts` tidak dilonggarkan. Tanpa cek smoke baru, penjaga
  baris smoke 2748 tetap. `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`,
  `CI_PORT=9091 CI_PREVIEW_PORT=9093`).
- 2026-11-26: PR #172 — **Status proses tombol "Latihan kuis" `/japanese`** —
  tombol di tiap kartu modul `m.mode === 'quiz'` pada daftar **Peta kemampuan**
  kini membawa `aria-busy={startingQuiz && topic === m.id}` tepat sesudah
  `disabled={busy}` (kelas/label/handler `begin(m.id)` utuh), sehingga hanya
  kartu yang kuisnya sedang disiapkan yang ditandai sibuk; tidak ada state atau
  live region baru — baris **Menyiapkan kuis…** di kartu sesi tetap satu-satunya
  pengumuman (`aria-live` tetap empat, `role` tetap sembilan). `begin`/`run`/
  `refresh`/interval, status lain, hasil, fieldset/radio, notice/galat, tombol
  **Mulai kuis yang disarankan**/**Perbarui progres**/**Catat praktik**/
  **Simpan praktik**/**Nilai jawaban**, daftar **Ringkasan**/`Peta kemampuan`,
  panel `MichiSkillEvidence`, dan kontrak bukti Michi tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/japanese-module-quiz-status.test.ts`;
  `tests/japanese-quiz-start-status.test.ts` dan
  `tests/japanese-refresh-status.test.ts` hanya menyesuaikan tombol **Latihan
  kuis** dan hitungan `aria-busy` halaman (kini lima) tanpa melonggarkan
  penjaga posisi/kunci; `tests/japanese-lists.test.ts` tidak berubah. Tanpa cek
  smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`).
- 2026-11-25: PR #171 — **Status proses tombol "Perbarui progres" `/japanese`**
  — tombol di kartu **Sesi hari ini · 90 menit** kini membawa
  `aria-busy={refreshing}` tepat sesudah `disabled={busy}` (kelas/label/handler
  utuh), dengan penanda `refreshing` terpisah dari `busy` global; di dalam
  handler, `await refresh()` dibungkus `try/finally` sehingga penanda selalu
  bersih. Tepat sesudah tombol itu sebagai anak terakhir `<div className="mt-4
  flex flex-wrap gap-3">` ada satu `<p role="status" aria-live="polite"
  className="sr-only">{refreshing ? 'Memuat ulang progres…' : ''}</p>` yang hanya
  berbunyi selama pemuatan ulang. Tombol **Coba lagi**, **Mulai kuis yang
  disarankan** (`aria-busy={startingQuiz}`), **Latihan kuis**, **Catat praktik**,
  **Simpan praktik**, dan **Nilai jawaban** tidak berubah; `run`/`refresh`/
  `begin`/interval, status lain, hasil, fieldset/radio, notice/galat, daftar
  **Ringkasan**/`Peta kemampuan`, dan panel `MichiSkillEvidence` tidak berubah.
  Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/japanese-refresh-status.test.ts`; `tests/japanese-lists.test.ts` hanya
  menyesuaikan hitungan `aria-live` (kini empat) dan `role` (kini sembilan);
  `tests/japanese-quiz-start-status.test.ts` menyesuaikan hitungan
  `aria-busy`/`aria-live`/`role` wadah sesi dan tombol **Perbarui progres**
  tanpa melonggarkan penjaga posisi. Tanpa cek smoke baru, penjaga baris smoke
  2748 tetap. `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`).
- 2026-11-25: PR #170 — **Status proses tombol "Mulai kuis yang disarankan"
  `/japanese`** — tombol di kartu **Sesi hari ini · 90 menit** kini membawa
  `aria-busy={startingQuiz}` tepat sesudah `disabled={busy}` (kelas/label/
  handler utuh), dengan penanda `startingQuiz` terpisah dari `busy` global; di
  dalam `begin`, penyiapan dibungkus `try/finally` (urutan `setTopic`/
  `setResult`/`setAnswers`/`startJapaneseQuiz` utuh) sehingga penanda selalu
  bersih. Tepat sesudah tombol itu dan sebelum tautan **Buka Michi**, masih di
  dalam `<div className="mt-4 flex flex-wrap gap-3">`, ada satu `<p
  role="status" aria-live="polite" className="sr-only">{startingQuiz ?
  'Menyiapkan kuis…' : ''}</p>` yang hanya berbunyi selama penyiapan. Tombol
  **Latihan kuis** (juga memanggil `begin`) dan **Perbarui progres** tetap
  `disabled={busy}` tanpa `aria-busy`. `run`/`refresh`/interval, status
  **Menyimpan praktik…**/**Menilai jawaban…**, hasil, fieldset/radio,
  notice/galat, daftar **Ringkasan**/`Peta kemampuan`, dan panel
  `MichiSkillEvidence` tidak berubah. Tanpa query/RPC/migrasi/dependensi baru.
  Test baru `tests/japanese-quiz-start-status.test.ts`; penjaga
  `tests/japanese-lists.test.ts` hanya menyesuaikan hitungan `aria-live` (kini
  tiga) dan `role` (kini delapan). Tanpa cek smoke baru, penjaga baris smoke
  2748 tetap. `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`,
  `CI_PORT=8891 CI_PREVIEW_PORT=8893`).
- 2026-11-25: PR #169 — **Status proses tombol "Nilai jawaban" kuis
  `/japanese`** — tombol submit kini membawa `aria-busy={gradingQuiz}` tepat
  sesudah `disabled={busy || Object.keys(answers).length !==
  quiz.questions.length}` (kelas/label utuh), dengan penanda `gradingQuiz`
  terpisah dari `busy` global; di dalam `run`, penilaian dibungkus
  `try/finally` sehingga penanda selalu bersih. Tepat sesudah `</div>` wadah dua
  tombol dan sebelum `</form>` ada satu `<p role="status" aria-live="polite"
  className="sr-only">{gradingQuiz ? 'Menilai jawaban…' : ''}</p>` yang hanya
  berbunyi selama penilaian; **Tutup tanpa menilai** tetap `type="button"` tanpa
  `aria-busy`. Urutan `submitJapaneseQuiz`/`refresh`, `run`/`refresh`/`begin`/
  interval, hasil, fieldset/radio, notice/galat, daftar
  **Ringkasan**/`Peta kemampuan`, dan panel `MichiSkillEvidence` tidak berubah.
  Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/japanese-quiz-grading-status.test.ts`; `tests/japanese-lists.test.ts`
  hanya menyesuaikan hitungan `aria-live`/`role`, dan
  `tests/japanese-practice-saving-status.test.ts` menyempitkan hitungan
  `aria-busy`/`aria-live` ke form praktik; tanpa cek smoke baru, penjaga baris
  smoke 2748 tetap. `npm run ci` utuh hijau.
- 2026-11-25: PR #168 — **Status proses tombol "Simpan praktik" form "Catat
  praktik" di `/japanese`** — tombol submit kini membawa
  `aria-busy={savingPractice}` tepat sesudah `disabled={busy}` (kelas/label
  utuh), dengan penanda `savingPractice` terpisah dari `busy` global agar tombol
  lain tidak berubah; di dalam `run`, penyimpanan dibungkus
  `try/finally` sehingga penanda selalu bersih. Tepat sesudah `</button>` dan
  sebelum `</form>` ada satu `<p role="status" aria-live="polite"
  className="sr-only">{savingPractice ? 'Menyimpan praktik…' : ''}</p>` yang
  hanya berbunyi selama penyimpanan. Urutan panggilan API, notice **Praktik
  tersimpan.**, reset, `run`/`refresh`/`begin`/interval, form fields, daftar
  **Ringkasan**/`Peta kemampuan`, dan panel `MichiSkillEvidence` tidak berubah.
  Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/japanese-practice-saving-status.test.ts` (12 penjaga statis);
  `tests/japanese-lists.test.ts` hanya menyesuaikan hitungan `aria-live`/`role`;
  tanpa cek smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`, `CI_PORT=8791 CI_PREVIEW_PORT=8793`).
- 2026-11-25: PR #167 — **Status proses tombol "Save subjects" di `FocusEditor`
  panel Today** — tombol submit kini membawa `aria-busy={saving}` tepat sesudah
  `disabled={saving || domains === null}` (kelas/label/spinner utuh), dan
  sebagai anak terakhir `<form onSubmit={submit}>` — sesudah `</div>` wadah dua
  tombol, sebelum `</form>` — ada satu `<p role="status" aria-live="polite"
  className="sr-only">{saving ? 'Saving your subjects…' : ''}</p>` yang hanya
  berbunyi selama penyimpanan. Tombol **Cancel** tetap `disabled={saving}` tanpa
  `aria-busy`; baris **Loading subjects…** (`role="status"` tanpa `aria-live`)
  dan galat `role="alert"` tetap; alur `submit`/`toggle`/`onKeyDown` utuh.
  Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/focus-editor-saving-status.test.ts` (13 penjaga statis); tanpa cek
  smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`, `CI_PORT=8691 CI_PREVIEW_PORT=8693`).
- 2026-11-25: PR #166 — **Status proses tombol "Create a read-only key" blok
  **Connect an AI assistant** halaman profil** — tombol submit kini membawa
  `aria-busy={busy}` tepat sesudah `disabled={busy}` (kelas/label/spinner
  utuh), dan sebagai anak terakhir `<form onSubmit={create}>` — sesudah
  `</button>` sebelum `</form>` — ada satu `<p role="status" aria-live="polite"
  className="sr-only">{busy ? 'Creating your key…' : ''}</p>` yang hanya
  berbunyi selama pembuatan key. Tombol **Copy**/**Copied** dan **Revoke**
  (dengan `sr-only` namanya), galat `role="alert"`, blok **Your new key**,
  daftar **Your API keys**, heading, paragraf, dan tautan **How your data is
  handled** tidak berubah; alur `create`/`revoke`/`copy` utuh. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/api-access-create-status.test.ts` (14 penjaga statis); tanpa cek smoke
  baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`, `CI_PORT=8591 CI_PREVIEW_PORT=8593`).
- 2026-11-25: PR #165 — **Status proses tombol per-item "Review it now" daftar
  **Snoozed reviews** panel Today** — tombol per-item kini membawa
  `aria-busy={busy === item.conceptId}` tepat sesudah `disabled={!!busy}`
  (kelas/label/spinner utuh), turunan baru `unsnoozingName` membaca nama dari
  `current?.snoozed.find((s) => s.conceptId === busy)?.name`, dan satu
  `<p role="status" aria-live="polite" className="sr-only">` sesudah `</ul>`
  mengumumkan `` `Bringing “<name>” back…` `` selama satu item dikembalikan
  (kosong saat idle). Ringkasan **Review them now** (PR #164), alur
  `unsnoozeAll`/`unsnoozeOne`, `data-testid`, dan copy lain tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. `tests/study-today-unsnooze-status.test.ts`
  diperbarui (penjaga per-item + status kedua, `sr-only` menjadi dua); tanpa
  cek smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`, `CI_PORT=8581 CI_PREVIEW_PORT=8583`).
- 2026-11-25: PR #164 — **Status proses tombol "Review them now" ringkasan
  snooze panel Today** — tombol ringkasan kini membawa `aria-busy={busy ===
  UNSNOOZE_BUSY}` tepat sesudah `disabled={!!busy}` (kelas/label/spinner utuh),
  dan tepat sesudah paragraf ringkasan snooze serta sebelum `<ul
  aria-label="Snoozed reviews">` ada satu `<p role="status" aria-live="polite"
  className="sr-only">{busy === UNSNOOZE_BUSY ? 'Bringing your snoozed reviews
  back…' : ''}</p>` yang hanya berbunyi selama pengembalian; tombol per-item
  **Review it now** tetap `disabled={!!busy}` tanpa `aria-busy`, dan
  `data-testid="snoozed-summary"`, `snoozedSummary`, tautan **See snoozed
  reviews**, `aria-label="Snoozed reviews"`, alur `unsnoozeAll`/`unsnoozeOne`
  tidak berubah. Tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/study-today-unsnooze-status.test.ts` (9 penjaga statis); tanpa cek
  smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`, `CI_PORT=8481 CI_PREVIEW_PORT=8483`).
- 2026-11-25: PR #162 — **Status proses tombol "Ask Claude" panel "Ask an AI
  tutor" `TutorContext`** — tombol kini membawa `aria-busy={asking}` tepat
  sesudah `disabled={asking}` (kelas/label/spinner utuh), dan di antara baris
  input key/tombol dan baris checkbox ada satu `<p role="status"
  aria-live="polite" className="sr-only">{asking ? 'Asking Claude…' : ''}</p>`
  yang hanya berbunyi selama `askTutorChat` berjalan; tombol **Prepare the
  context** (`busy`) tetap dengan statusnya sendiri, galat `role="alert"`,
  status **Copied…**, dan blok jawaban `aria-live="polite"` tidak berubah. Alur
  `ask`, state, dan copy lain utuh; tanpa query/RPC/migrasi/dependensi baru.
  Test baru `tests/tutor-context-ask-status.test.ts` (11 penjaga statis);
  `tests/tutor-context-prepare-status.test.ts` hanya menyesuaikan tombol **Ask
  Claude** tanpa melonggarkan penjaga form. Tanpa cek smoke baru, penjaga baris
  smoke 2748 tetap. `npm run ci` utuh hijau (`TMPDIR=/tmp/opencode`,
  `CI_PORT=8481 CI_PREVIEW_PORT=8483`).
- 2026-11-25: PR #161 — **Status proses tombol "Prepare the context" panel
  "Ask an AI tutor" `TutorContext`** — tombol submit kini membawa
  `aria-busy={busy}` tepat sesudah `disabled` (kelas/label/spinner utuh), dan
  sebagai anak terakhir `<form onSubmit={prepare}>` ada satu `<p role="status"
  aria-live="polite" className="sr-only">{busy ? 'Preparing the context…' :
  ''}</p>` yang hanya berbunyi selama brief disiapkan; tombol **Ask Claude**
  (`asking`) tetap `disabled={asking}` tanpa `aria-busy`, galat `role="alert"`
  (form + chat) dan status **Copied…** tidak berubah. Alur `prepare`, state,
  dan copy lain utuh; tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/tutor-context-prepare-status.test.ts` (12 penjaga statis); tanpa cek
  smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`, `CI_PORT=8391 CI_PREVIEW_PORT=8393`).
- 2026-11-25: PR #160 — **Status proses tombol hapus akun `DeleteAccount`** —
  tombol submit kini membawa `aria-busy={busy}` tepat sesudah `disabled`
  (kelas/label/spinner utuh), dan tepat sesudah wadah kedua tombol di dalam
  `<form>` ada satu `<p role="status" aria-live="polite" className="sr-only">{busy
  ? 'Deleting your account…' : ''}</p>` yang hanya berbunyi selama penghapusan;
  tombol **Keep my account** tetap `disabled={busy}` tanpa `aria-busy`, galat
  `role="alert"` dan alur `submit`/guard `LOCAL_OWNER_ID` tidak berubah. Tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/delete-account-pending-status.test.ts` (11 penjaga statis); tanpa cek
  smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`).
- 2026-11-25: PR #159 — **Status proses tombol "Check my answers" kuis konsep
  `ConceptQuiz`** — tombol submit kini membawa `aria-busy={busy}` tepat sesudah
  `disabled` (kelas/label/spinner utuh), dan tepat sesudah wadah kedua tombol di
  dalam `<form>` ada satu `<p role="status" aria-live="polite"
  className="sr-only">{busy ? 'Checking your answers…' : ''}</p>` yang hanya
  berbunyi selama pemeriksaan; tombol **Not now** tetap `disabled={busy}` tanpa
  `aria-busy`, galat `role="alert"` dan baris **Preparing questions…** tidak
  berubah. Alur `submit`, copy, dan blok lain tidak berubah; tanpa
  query/RPC/migrasi/dependensi baru. Test baru
  `tests/concept-quiz-pending-status.test.ts` (11 penjaga statis); tanpa cek
  smoke baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau
  (`TMPDIR=/tmp/opencode`).
- 2026-11-25: PR #158 — **Status proses tombol laporan diri "I've got it"/"Still
  learning" `/learn/$conceptId`** — kedua tombol di panel tanpa kuis kini membawa
  `aria-busy={busy}` tepat sesudah `disabled` (kelas/label utuh, tanpa spinner
  baru), dan tepat sesudah tombol **Still learning** di wadah yang sama ada satu
  `<p role="status" aria-live="polite" className="sr-only">{busy ? 'Saving…' :
  ''}</p>` yang hanya berbunyi selama simpan; notice hasil `noticeRef` tetap
  satu-satunya pengumuman hasil. Alur `selfReport`, copy, dan blok lain tidak
  berubah; tanpa query/RPC/migrasi/dependensi baru. Test baru
  `tests/learn-self-report-status.test.ts` (12 penjaga statis); tanpa cek smoke
  baru, penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau (percobaan
  pertama gagal hanya karena `TMPDIR=/home` tak bisa ditulisi; diulang dengan
  `TMPDIR=/tmp/opencode` dan `CI_PORT=8891 CI_PREVIEW_PORT=8893`).
- 2026-11-25: PR #157 — **Ukuran sampel di samping "Reviews remembered" tiap
  minggu `/progress`** — tiap baris retensi minggu di **Week by week** kini
  menampilkan `(3 of 4)` sesudah persentase lewat helper murni baru
  `retentionSampleLabel(correct, answered)` di `src/lib/evidence/progress.ts`
  (diawali spasi; `correct` dijepit ke `answered`; `''` bila tidak ada review
  atau angka tidak valid), dirender sebagai `<span className="text-xs
  text-muted-foreground">` yang terlihat sehingga pembaca layar ikut mendengar;
  minggu tanpa review tetap `—`. Tanpa query/RPC/migrasi/dependensi baru.
  Test `tests/learner-progress.test.ts` diperluas (unit helper + penjaga statis
  route) tanpa melonggarkan penjaga `weeklyFocus`/**Recent activity**. Tanpa
  cek smoke baru; penjaga baris smoke 2748 tetap. `npm run ci` utuh hijau.
- 2026-11-25: PR #156 — **Angka hitungan di chip "You reviewed these this
  week" `/gaps`** — tiap chip fokus mingguan di kartu Reviews kini menambah
  `<span aria-hidden="true"> · {concept.count}</span>` tepat sesudah `{name}`
  dan `sr-only`-nya berubah menjadi `: {name}, reviewed
  {countLabel(concept.count, 'time')}` (pola `/progress` PR #154 dan kartu
  "Your week" PR #155). `countLabel` sudah diimpor di `gaps.tsx`; tautan,
  kelas, ikon, urutan chip, server `getLearningStats`, dan blok lain tidak
  berubah. Test `tests/gaps-week-focus.test.ts` diperbarui tanpa melonggarkan
  penjaga lain. Tanpa cek smoke baru (angka bergantung event seed); penjaga
  baris smoke 2748 tetap. `npm run ci` utuh hijau.
- 2026-11-25: PR #155 — **Baris "Most reviewed this week" di kartu "Your week"
  panel Today** — `getWeekRecap` yang sudah ada diperluas (bukan server
  function baru) dengan `focus` (maks. tiga `{ conceptId, count }`) dari
  helper murni baru `weekFocus(events, now, limit = 3)` di
  `src/lib/evidence/week.ts` — jendela 7 hari bergulir persis sama dengan
  `weekRecap` (`[now - 7 hari, now]`, kedua ujung termasuk; `endsAt`
  setengah-terbuka 1 ms setelah `now`, `now` diteruskan) yang mendelegasikan
  ke `weeklyFocus` yang sudah ada (parameter `events` `weeklyFocus`
  disempitkan ke `Pick<LearningEvent, 'kind' | 'conceptId' | 'createdAt'>`
  sesuai konvensi helper, tanpa perubahan perilaku; tetap tepat satu
  `listEvents`, tanpa RPC/migrasi/dependensi baru). `WeekRecapCard` menerima
  prop `concepts` (`<WeekRecapCard week={current.week}
  concepts={current.concepts} />`) dan hanya bila ada konsep bernama merender
  satu baris berlabel **Most reviewed this week** sesudah blok baris rekap
  dan sebelum baris streak (`learning-streak`): tiap chip `Link` ke
  `/learn/$conceptId` berkelas pola `/gaps` (`inline-flex min-h-10 …
  bg-primary/10 px-2 … rounded`), ikon `BookOpen` `h-3 w-3` `aria-hidden`,
  nama dari `conceptNameMap(concepts)` (konsep tak dikenal dilewati seperti
  **Continue your last lesson**), `<span aria-hidden="true"> · {count}</span>`
  dan `<span className="sr-only">: {name}, reviewed {countLabel(count,
  'time')}</span>` (pola PR #154; `countLabel` bergabung dalam satu impor
  `@/lib/gaps`, tipe `WeeklyFocusConcept` diimpor dari
  `@/lib/evidence/progress`). Baris rekap, heading, subjudul "Last 7 days",
  empty state, baris streak, `ContinueLastLesson`, dan kartu lain tidak
  berubah. Test `tests/week-recap.test.ts` diperluas (+7 helper: jendela
  bergulir sama dengan `weekRecap` kedua ujung termasuk/1 ms di luar, hanya
  `STUDY_KINDS`, urutan count menurun lalu `conceptId`, `limit` default
  3/kustom/non-positif, timestamp rusak/masa depan, `now` ISO string,
  kosong/`now` tak valid; +6 penjaga statis: delegasi `weeklyFocus` dengan
  jendela recap, `focus` di balikan `getWeekRecap` dengan tetap satu
  `listEvents`, posisi baris sesudah rekap/sebelum streak, nama chip +
  impor sekali, kelas chip/ikon/`sr-only` `countLabel`, serta tanpa live
  region/fokus/`role`/tombol/`db.listEvents`); penjaga `tests/streak.test.ts`
  menyesuaikan tipe `week` dan pemanggilan `WeekRecapCard` tanpa menghapus
  penjaganya. Tanpa cek smoke baru (isi bergantung event seed); penjaga baris
  smoke 2748 tetap. `npm run ci` utuh hijau.
- 2026-11-25: PR #154 — **Angka hitungan di baris "Most reviewed:" `/progress`** —
  tiap chip fokus mingguan di **Week by week** kini menampilkan `<span
  aria-hidden="true"> · {concept.count}</span>` (spasi, titik tengah, spasi,
  angka) tepat sesudah `{name}`, dan `sr-only` berubah menjadi `: {name},
  reviewed {countLabel(concept.count, 'time')}` sehingga pembaca layar
  mendengar frasa bermakna; `countLabel` bergabung dengan `conceptLabel`
  dalam satu baris impor `@/lib/gaps`. Tautan/kelas/ikon/urutan chip dan blok
  lain tidak berubah. Test `tests/learner-progress.test.ts`: penjaga fokus
  diperbarui (angka tepat sesudah `{name}`, `countLabel` di `sr-only`, impor
  sekali) tanpa melonggarkan penjaga urutan helper maupun penjaga Recent
  activity. Tanpa cek smoke baru (angka bergantung event seed), penjaga baris
  smoke 2748 tetap. `npm run ci` utuh hijau.
- 2026-11-25: PR #153 — **Chip "You reviewed these this week" di `/gaps`** —
  `getLearningStats` diperluas dengan `focus` (`startsAt` + maks. tiga
  `{ conceptId, count }` dari `weeklyBuckets`/`weeklyFocus`) memakai satu
  pembacaan `listEvents` yang sama (tanpa RPC/migrasi baru); `/gaps` menyimpan
  `weekFocus` dari `stats.focus`, mengosongkannya saat learner berganti, lalu
  menampilkan blok `data-testid="week-focus"` berlabel **You reviewed these
  this week** sesudah blok retensi dan sebelum **Snoozed** — tiap chip
  `Link` `min-h-10` ke `/learn/$conceptId` dengan `BookOpen` `aria-hidden`,
  nama dari `searchConcepts` + `conceptLabel`, dan `sr-only` nama; tanpa chip
  saat kosong. Test baru `tests/gaps-week-focus.test.ts` (10 penjaga statis);
  tanpa cek smoke baru (data seed tak menjamin event minggu berjalan), penjaga
  baris smoke 2748 tetap. `npm run ci` utuh hijau.
- 2026-11-25: PR #152 — **Fokus mingguan di `/progress`** — tiap `<li>` minggu
  di **Week by week** kini menampilkan **Most reviewed:** (maks. tiga tautan
  konsep ke `/learn/$conceptId`, `BookOpen` `aria-hidden`, `sr-only` nama),
  dihitung helper murni baru `weeklyFocus(events, week, limit = 3, now?)`
  (event `STUDY_KINDS` dalam `[startsAt, endsAt)`, tanpa timestamp rusak/masa
  depan, urut count menurun lalu `conceptId`, `limit <= 0` → `[]`).
  `getLearnerProgress` diperluas dengan `focus` dari `listEvents` yang sama
  (tetap satu query), tanpa RPC/migrasi baru; test `learner-progress` +8 dan
  cek smoke daftar **Weekly progress** memuat tautan `/learn/` (penjaga baris
  smoke 2734 → 2748). `npm run ci` utuh hijau.

  melengkapi M4 dengan tepat tiga perintah siap pakai: `next_topic` (argumen
  opsional `learner`), `review_due` (`learner` + `count` 1–10 default 5), dan
  `explain_concept` (`concept` wajib 1–200 + `learner` opsional). `initialize`
  kini mengiklankan `capabilities.prompts` dan menyebut `prompts/list`
  (server `0.3.0`); `prompts/get` divalidasi helper murni baru
  `parsePromptGetParams` (params objek, tiga nama, argumen asing/hilang/tipe
  salah → `-32602` tanpa handler; `count` default 5; `concept` non-kosong),
  lalu handler `get_prompt` memakai ulang brief `contextPayload` yang sama
  dengan `get_tutor_context` (tetap terikat akun API key) dan menyusun satu
  pesan user berisi instruksi + brief lewat `buildPromptMessages`
  (`src/lib/mcp/prompts.ts` baru). Kegagalan handler yang bisa diperbaiki
  (learner/konsep tak ada) juga `-32602` dengan pesan jelas. `tools/*`,
  `resources/*`, notifikasi, batch, dan auth tidak berubah; tanpa
  migrasi/dependensi/RPC/SSE baru. Test baru `tests/mcp-prompts.test.ts` (13);
  `mcp-protocol`/`mcp-resources`/`mcp-api` hanya menyesuaikan method tak dikenal
  (`logging/setLevel`) + capability `prompts`; smoke memeriksa `prompts/list`
  dengan key read-only (3 nama), penjaga baris smoke 2727 → 2734. README
  bagian MCP menyebut prompts; `Roadmap.md` dan milestone tidak diubah.
  `npm run ci` utuh hijau (install, typecheck, lint 0/0, test, build, bundle
  budget, CSP, smoke Playwright + PGlite).

- 2026-11-25: PR #150 — **Pencarian "Find a concept" di Recommendations** —
  komponen bersama `ConceptSearch` dipasang di `/recommendations` di bawah
  kartu pemilih learner dan sebelum tablist **Recommendation views**, hanya
  saat learner aktif, dibungkus `div className="mb-6"` dengan `key` per learner.
  Halaman menyimpan `db.listConcepts().catch(() => [])` di state
  `searchConcepts` (tipe `GraphConceptNode`), dijalankan bersamaan dengan
  `computeZPD`; daftar dikosongkan saat learner berganti dan hanya diisi bila
  `seq === requestSeq.current`, sementara kegagalan `listConcepts` tidak
  menggagalkan rekomendasi. Test statis baru
  `tests/recommendations-concept-search.test.ts`; cek smoke
  `/recommendations` mengisi **Search your concepts** dengan `fraction` dan
  memastikan **Concept search results** berisi ≥1 item bertaut `/learn/`
  (penjaga baris smoke 2706 → 2727). `npm run ci` utuh hijau sebelum PR
  (percobaan pertama gagal hanya karena dev server drop saat smoke, diulang
  dengan `CI_PORT=8391 CI_PREVIEW_PORT=8393` dan lulus penuh).
- 2026-11-25: PR #149 — **Pencarian "Find a concept" di Gap Analysis** —
  komponen `ConceptSearch` diekstrak dari `src/components/StudyToday.tsx` ke
  `src/components/ConceptSearch.tsx` tanpa mengubah perilaku/markup/kelas
  (section bernama, heading **Find a concept** + `Search` `aria-hidden`, input
  `type="search"` berlabel, ringkasan `role="status" aria-live="polite"`,
  daftar **Concept search results** berisi `Link` `min-h-10` ke
  `/learn/$conceptId`, empty state **No concepts match “…”**). `/gaps` menyimpan
  `concepts` hasil `db.listConcepts().catch(() => [])` yang sudah dimuat
  `fetchGapData` ke state `searchConcepts` (tanpa query/RPC tambahan),
  meresetnya saat learner berganti (reload `quiet` mempertahankan query), dan
  merender `<ConceptSearch key={`search-${selectedLearnerId}`}
  concepts={searchConcepts} />` di bawah pemilih learner sebelum analisis;
  bila `listConcepts` gagal kartu tetap tampil dengan hasil kosong. Test
  `tests/concept-search.test.ts` menunjuk penjaga markup ke komponen bersama
  sementara penjaga Today tetap; test baru
  `tests/gaps-concept-search.test.ts` (7 penjaga statis). Smoke `/gaps`:
  isi **Search your concepts** dengan `fraction` → daftar bernama berisi ≥1
  item dan tautan `/learn/` (penjaga baris smoke 2689 → 2706). `npm run ci`
  utuh hijau sebelum PR.
- 2026-11-25: PR #148 — **Riwayat 20 aktivitas terakhir di `/progress`** —
  kartu **Recent activity** di bawah **Week by week** (`<section
  aria-labelledby="progress-recent-title">`, `<ul aria-label="Recent
  activity">`): 20 event belajar terakhir (quiz/study/review/practice/lesson;
  snooze/unsnooze/tutor dilewati) terbaru dulu — seri pecah oleh baris lebih
  baru (`id` serial), timestamp rusak/masa depan diabaikan — tiap baris nama
  konsep (`conceptLabel` + `db.listConcepts()` sekali, cadangan id terbaca),
  label hasil sehari-hari, `<time dateTime>` ramah UTC ("Nov 24, 10:15"), dan
  satu tautan **Open the lesson** ke `/learn/$conceptId` (`BookOpen`
  `aria-hidden`, `sr-only` nama, `min-h-10`). Helper murni
  `recentActivity(events, now, limit = 20)` + `activityLabel(kind, outcome)` +
  `activityTimeLabel(createdAt)` di `src/lib/evidence/progress.ts`;
  `getLearnerProgress` diperluas dengan `recent: recentActivity(events, now)`
  dari pembacaan `listEvents` yang sama (tetap tepat satu query, tanpa
  RPC/migrasi baru). Test `tests/learner-progress.test.ts` diperluas (+10);
  smoke blok progress memastikan daftar berisi ≥1 item + tautan `/learn/`
  setelah alur kuis dashboard.

- 2026-11-25: PR #147 — **Halaman `/progress` pelajar** — riwayat delapan
  minggu kalender UTC (mulai Senin) dari `learning_events`: kartu **This week**
  (active days, reviews answered correctly, quizzes passed, concepts finished),
  daftar **Weekly progress** bernama dengan label tanggal ramah dan retensi
  per minggu (`—` tanpa review), serta **Current streak**/**Best streak**.
  Helper murni `src/lib/evidence/progress.ts` (`weeklyBuckets`,
  `retentionByWeek`, `bestStreak`, label/format) memakai ulang
  `dueReviewRetention`, `finishesConcept`, dan `studyDayKeys`/`STUDY_KINDS`
  bersama; server function `getLearnerProgress` (auth + Zod `learnerId`, satu
  `service.listEvents`) dan route `/progress` dengan pemilih learner bersama;
  menu Learn + judul tab otomatis. Test baru `tests/learner-progress.test.ts`,
  smoke membuka **Progress** dari dashboard, mengecek delapan minggu dan
  memuat ulang saat learner diganti. Tanpa migrasi/dependensi/RPC baru.

- 2026-11-24: **Lanjutan setelah mesin restart (PR #146)** — sesi 21 Nov terputus dengan PR #144 (chip prasyarat/unlocks `/graph`) dan #145 (tautan rencana perbaikan `/gaps`) masih terbuka; keduanya digabung, diselesaikan konflik dokumennya, diverifikasi bersama, dan masuk lewat PR #146. PR #113 (fokus hasil kuis `/learn`) ditutup karena sudah dicakup PR #114. Ditambahkan **watchdog** di `self-improve.sh`: sesi yang macet (25 menit tanpa output) dihentikan beserta process group-nya (rc=124) dan tidak salah diklasifikasi sebagai kuota habis. Tugas berikutnya: halaman `/progress`.
- 2026-11-21: PR #144 — **Chip Prerequisites dan Unlocks di panel detail
  `/graph` membuka pelajarannya** — panel detail konsep sudah punya tautan
  **Open the lesson** untuk konsep terpilih (PR #143), tetapi chip prasyarat
  dan lanjutan di bawahnya hanya teks, sehingga pelajar harus mencari manual
  konsep yang justru berhubungan langsung. Kini `ConceptDetails.prerequisites`
  dan `.dependents` menjadi `Array<{ conceptId: string; name: string }>` yang
  dibangun di `onNodeClick` dari ujung edge (`{ conceptId: e.source, name:
  sourceNode?.data?.label as string || e.source }` untuk prasyarat,
  `{ conceptId: e.target, name: targetNode?.data?.label as string || e.target }`
  untuk dependent) tanpa mengubah filter edge, urutan, atau cadangan nama. Tiap
  chip di `<ul aria-label="Prerequisites">` dan `<ul aria-label="Unlocks">`
  menjadi satu `<Link to="/learn/$conceptId" params={{ conceptId:
  prereq.conceptId }}>` / `params={{ conceptId: dep.conceptId }}` dengan kelas
  chip lama (`bg-blue-500/10 …` / `bg-emerald-500/10 …`) ditambah `inline-flex
  items-center gap-1 hover:underline focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-violet-500`, berisi `BookOpen`
  `h-3 w-3` yang `aria-hidden="true"`, nama terlihat, dan `<span
  className="sr-only"> — open the lesson</span>`. Heading + hitungan
  (**Prerequisites ({…length})**/**Unlocks ({…length})**), kelas `<ul>`, warna
  dan urutan chip, `<li key={i}>`, tautan **Open the lesson** utama, baris
  Domain, deskripsi, Difficulty, Learner Progress, blok **Concept ID**, serta
  isi panel lain tidak berubah; tanpa tombol, live region, fokus paksa, atau
  `role` tambahan; UI bahasa Inggris (D2). Test
  `tests/graph-detail-lesson-link.test.ts` diperluas tanpa melonggarkan
  penjaga: hitungan "tepat satu `<Link>`/teks **Open the lesson**" dibatasi ke
  aksi utama (panel sampai awal blok Prerequisites), ditambah penjaga tiap chip
  adalah `<Link>` ke `/learn/$conceptId` dengan `params` id yang tepat, kelas
  chip lama tetap, ikon `h-3 w-3` `aria-hidden`, nama terlihat + `sr-only`,
  serta `ConceptDetails`/`onNodeClick` mengambil `conceptId` dari
  sumber/tujuan edge; `tests/graph-detail-lists.test.ts` menyesuaikan tipe data
  chip tanpa menghapus penjaganya. Tidak ada cek smoke baru (isi chip
  bergantung data seed); penjaga baris smoke 2568 tetap. `README.md`/
  `Roadmap.md` tidak diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci`
  utuh **hijau penuh** sebelum merge.

- 2026-11-21: PR #143 — **Panel detail konsep `/graph` membuka pelajarannya** —
  panel yang muncul setelah klik node di React Flow sebelumnya menampilkan
  domain, deskripsi, **Difficulty**, **Learner Progress**, **Prerequisites**,
  **Unlocks**, dan **Concept ID** tanpa jalan masuk ke `/learn/$conceptId`,
  sehingga konsep yang sudah dipilih di graph tetap harus dicari manual
  padahal tautan yang sama sudah ada di tab **Learning Path** (PR #137), kartu
  **Recommended concepts** (PR #138), zona **Ready to Learn** (PR #139), daftar
  **Reviews due** (PR #140), dan kartu **Shaky spots** (PR #141). Kini tepat
  setelah baris **Domain:** dan sebelum blok deskripsi ada satu `<Link
  to="/learn/$conceptId" params={{ conceptId: selectedConcept.conceptId }}>`
  (kelas `inline-flex items-center gap-1 text-xs font-medium text-primary
  hover:underline focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-violet-500 rounded`) berisi `BookOpen` `h-3 w-3` yang
  `aria-hidden="true"`, teks terlihat **Open the lesson**, dan `<span
  className="sr-only">: {selectedConcept.name}</span>`. Baris Domain,
  deskripsi, tiga kartu **Difficulty**, bar progres **Learner Progress**
  beserta `mastery-source`, badge **In Zone of Proximal Development**/**Due
  for a review**, `<ul aria-label="Prerequisites">`, `<ul
  aria-label="Unlocks">`, blok **Concept ID**, judul panel dari
  `title={selectedConcept?.name}`, `open`/`onClose`, animasi, dan copy lain
  tidak berubah; tanpa tombol, live region, fokus paksa, atau `role` tambahan;
  UI bahasa Inggris (D2). `Link` diimpor sekali bersama `createFileRoute`, dan
  `BookOpen` tetap sekali di impor `lucide-react`. Test baru
  `tests/graph-detail-lesson-link.test.ts` (8 penjaga statis);
  `tests/graph-detail-lists.test.ts` tidak diubah dan tetap hijau. Satu cek
  smoke di blok *mobile: graph details open as a bottom sheet*: panel memuat
  satu tautan bernama `/^Open the lesson\s*: /` yang terlihat sebelum tombol
  **Close details** diklik; penjaga baris smoke 2565 → 2568
  (`tests/skip-link.test.ts`). `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` utuh akhirnya **hijau
  penuh** (1529/1529 unit = 1521 + 8; typecheck, lint 0/0, build, anggaran
  bundel, CSP produksi, smoke Playwright + PGlite termasuk cek baru) dengan
  `CI_PORT=8391 CI_PREVIEW_PORT=8393` dan `TMPDIR` di `/home`. Tiga percobaan
  sebelumnya gagal karena lingkungan, bukan kode: (1) terpotong batas waktu
  harness saat smoke hampir selesai, (2) hanya cek skip-link flaky di bawah
  load ±14 (`in main false`), (3) port 8291 masih dipakai proses dev lama
  sampai dev server baru menolak start (`ERR_CONNECTION_REFUSED`); percobaan
  tanpa perubahan kode dengan port bebas lulus.

- 2026-11-17: PR #141 — **Tiap kartu "Shaky spots" `/gaps` membuka
  pelajarannya** — kartu **Shaky spots** di Gap Analysis sebelumnya hanya
  menampilkan nama konsep dan satu-dua baris keterangan untuk tiap kelompok
  (**Missing**, **Partial**, **Forgotten**, **Misconceptions**) tanpa jalan
  masuk ke `/learn/$conceptId`, sehingga konsep yang goyah tetap harus dicari
  manual padahal tab **Learning Path** (PR #137), kartu **Recommended
  concepts** (PR #138), zona **Ready to Learn** (PR #139), dan daftar
  **Reviews due** (PR #140) sudah punya tautan yang sama. Kini tiap hasil
  `map` dari keempat kelompok berakhir dengan satu `<Link
  to="/learn/$conceptId" params={{ conceptId: gap.conceptId }}>` (kelas
  `mt-1 inline-flex items-center gap-1 text-xs font-medium text-primary
  hover:underline focus-visible:outline-none focus-visible:ring-2
  focus-visible:ring-violet-500 rounded`) berisi `BookOpen` `h-3 w-3` yang
  `aria-hidden="true"`, teks terlihat **Open the lesson**, dan `<span
  className="sr-only">: {conceptLabel(gap.conceptId, gap.conceptName)}</span>`
  agar tiap tautan punya nama aksesibel unik; tautan menjadi anak terakhir tiap
  `<div className="flex-1">` tepat setelah `<p>` keterangan terakhir blok itu
  (baris **Unlocks** untuk Missing, `mastery-source` untuk
  Partial/Forgotten, kalimat miskonsepsi untuk Misconceptions). Nama,
  keterangan, `data-testid="mastery-source"`, ikon `getGapIcon`, `key`
  (`missing-`/`partial-`/`forgotten-`/`misconception-`), `whileHover`, warna
  severity, wadah gulir, urutan empat kelompok, empty state **No shaky spots
  right now — nice work!**, `shakySummary`, judul **Shaky spots**, kartu
  angka, tab, pemilih learner, dan copy lain tidak berubah; tanpa tombol, live
  region, fokus paksa, atau `role` tambahan; UI bahasa Inggris (D2).
  `Link`/`BookOpen` tetap diimpor tepat sekali. Test baru
  `tests/gaps-shaky-spots-lesson-links.test.ts` (11 penjaga statis);
  `tests/gaps.test.ts`, `tests/gaps-review-list.test.ts`, dan
  `tests/gaps-review-lesson-links.test.ts` tetap hijau tanpa dilonggarkan.
  Satu cek smoke: kembali ke `/gaps`, pilih lagi **Carol Kim** bila perlu, klik
  tautan pertama **Open the lesson: …** di kartu **Shaky spots**, lalu pastikan
  URL `/learn/` dan heading `h1` terlihat; penjaga baris smoke 2537 → 2565
  (`tests/skip-link.test.ts`). `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` dijalankan utuh dengan
  `CI_PORT=8291 CI_PREVIEW_PORT=8293` dan `TMPDIR` di `/home`, **hijau penuh**
  (percobaan pertama berhenti di smoke karena port 8191 dipakai sesi lain;
  pengulangan dengan port eksplisit lulus termasuk cek baru).

- 2026-11-17: PR #140 — **Tiap baris daftar "Reviews due" `/gaps` membuka
  pelajarannya** — kartu **Reviews** di Gap Analysis sebelumnya hanya
  menampilkan nama konsep, baris kapan review jatuh tempo, dan badge prioritas
  tanpa jalan masuk ke `/learn/$conceptId`, sehingga review yang jatuh tempo
  tetap harus dicari manual padahal tab **Learning Path** (PR #137), kartu
  **Recommended concepts** (PR #138), dan zona **Ready to Learn** (PR #139)
  sudah punya tautan yang sama. Kini tiap `<motion.li>` daftar **Reviews due**
  berakhir dengan satu `<Link to="/learn/$conceptId" params={{ conceptId:
  item.conceptId }}>` (kelas `mt-1 inline-flex items-center gap-1 text-xs
  font-medium text-primary hover:underline focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-violet-500 rounded`) berisi
  `BookOpen` `h-3 w-3` yang `aria-hidden="true"`, teks terlihat **Open the
  lesson**, dan `<span className="sr-only">: {conceptLabel(item.conceptId,
  item.conceptName)}</span>` agar tiap tautan punya nama aksesibel unik;
  tautan menjadi anak terakhir `<div className="flex-1 min-w-0">` tepat
  setelah baris `reviewSummary`, sementara nama, ringkasan, titik prioritas,
  dan badge prioritas tetap teks biasa. `key={i}`, `whileHover`, kelas baris,
  `<ul aria-label="Reviews due">` beserta kelas gulirnya, kedua empty state,
  daftar **Snoozed reviews** (tetap hanya **Review it now**), banner overdue,
  kartu angka/ringkasan, tab, pemilih learner, urutan, dan copy lain tidak
  berubah; tanpa tombol, live region, fokus paksa, atau `role` tambahan; UI
  bahasa Inggris (D2). `Link`/`BookOpen` tetap diimpor tepat sekali. Test baru
  `tests/gaps-review-lesson-links.test.ts` (11 penjaga statis);
  `tests/gaps-review-list.test.ts` tidak diubah dan tetap hijau. Satu cek
  smoke: setelah cek **Reviews due** bernama dengan `listitem` > 0, klik
  tautan pertama **Open the lesson: …** di daftar itu, lalu pastikan URL
  `/learn/` dan heading `h1` terlihat; penjaga baris smoke 2517 → 2537
  (`tests/skip-link.test.ts`). `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` dijalankan utuh dengan
  `CI_PORT=8191 CI_PREVIEW_PORT=8193` dan `TMPDIR` di `/home`.

- 2026-11-17: PR #139 — **Tiap konsep di zona "Ready to Learn"
  `/recommendations` membuka pelajarannya** — kartu tengah tab **Ready / not
  yet** sebelumnya hanya menampilkan nama konsep, `zc.reason`, dan baris
  **Readiness: …%** tanpa jalan masuk ke `/learn/$conceptId`, sehingga konsep
  yang sudah siap dipelajari tetap harus dicari manual padahal tab **Learning
  Path** (PR #137) dan kartu **Recommended concepts** (PR #138) sudah punya
  tautan yang sama. Kini tiap `<motion.li>` zona **Ready to Learn
  ({zpd.zpd.length})** berakhir dengan satu `<Link to="/learn/$conceptId"
  params={{ conceptId: zc.concept.conceptId }}>` (kelas `mt-1 inline-flex
  items-center gap-1 text-xs font-medium text-primary hover:underline
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500
  rounded`) berisi `BookOpen` `h-3 w-3` yang `aria-hidden="true"`, teks terlihat
  **Open the lesson**, dan `<span className="sr-only">: {zc.concept.name}</span>`
  agar tiap tautan punya nama aksesibel unik; tautan menjadi anak terakhir baris
  tepat setelah baris **Readiness**, nama dan `zc.reason` tetap teks biasa.
  Zona **Mastered** dan **Not yet**, ketiga empty state, `<h3
  id="rec-zone-ready">`, `<ul aria-labelledby>`, `key`/`whileHover`/kelas baris,
  tablist/tab/tabpanel, animasi, urutan, pemilih learner, dan copy lain tidak
  berubah; tanpa tombol, live region, fokus paksa, atau `role` tambahan; UI
  bahasa Inggris (D2). `Link`/`BookOpen` tetap diimpor tepat sekali. Test baru
  `tests/recommendations-ready-zone-lesson-links.test.ts` (11 penjaga statis);
  penjaga PR #138 `tests/recommendations-concept-lesson-links.test.ts` dibatasi
  ke blok **Recommended concepts** (dan tetap mengunci blok Learning Path)
  karena hitungan `<Link>`/`<BookOpen>` halaman kini 3, tanpa menghapus penjaga
  mana pun. Satu cek smoke: setelah cek tiga zona bernama, klik tab **Ready /
  not yet**, klik tautan pertama **Open the lesson: …** di daftar **Ready to
  Learn (…)**, pastikan URL `/learn/` dan heading `h1` terlihat, lalu kembali ke
  `/recommendations` sebelum cek Learning Path; penjaga baris smoke 2493 → 2517
  (`tests/skip-link.test.ts`). `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` dijalankan utuh dengan
  `CI_PORT=8191 CI_PREVIEW_PORT=8193` dan `TMPDIR` di `/home`, **hijau penuh
  pada percobaan pertama** (termasuk cek smoke baru `/learn/quadratic-equations`).

- 2026-11-17: PR #138 — **Tiap kartu "Recommended concepts"
  `/recommendations` membuka pelajarannya** — kartu rekomendasi sebelumnya hanya
  menampilkan badge angka, nama konsep, metrik **Readiness**/**Est. time**/
  **Profile match**, alasan, prasyarat, dan chip **Ways to learn it** tanpa jalan
  masuk ke `/learn/$conceptId`, sehingga saran belajar bisa dibaca tetapi tidak
  bisa langsung dikerjakan. Kini tiap `<motion.li>` berakhir dengan satu
  `<Link to="/learn/$conceptId" params={{ conceptId:
  rec.concept.conceptId }}>` (kelas `mt-4 inline-flex items-center gap-1 text-sm
  font-medium text-primary hover:underline focus-visible:outline-none
  focus-visible:ring-2 focus-visible:ring-violet-500 rounded`) berisi
  `BookOpen` `h-4 w-4` yang `aria-hidden="true"`, teks terlihat **Open the
  lesson**, dan `<span className="sr-only">: {rec.concept.name}</span>` agar tiap
  tautan punya nama aksesibel unik; tautan menjadi anak terakhir
  `<div className="flex-1">` tepat setelah blok **Ways to learn it**. Judul
  `<h3>` tetap teks biasa dan kartu tidak dibungkus tautan. Badge, metrik,
  **Why this concept?**, **Builds on**, chip scaffolding, empty state **All
  caught up!**, urutan, animasi `motion.ol`/`motion.li`, tab, pemilih learner,
  dan copy lain tidak berubah; tanpa tombol, live region, fokus paksa, atau
  `role` tambahan; UI bahasa Inggris (D2). `Link`/`BookOpen` tetap diimpor tepat
  sekali. Test baru `tests/recommendations-concept-lesson-links.test.ts` (10
  penjaga statis); penjaga PR #137
  `tests/recommendations-learning-path-links.test.ts` dibatasi ke blok daftar
  Learning Path karena hitungan `<Link>`/`<BookOpen>` halaman kini 2. Satu cek
  smoke: klik tab **Recommendations**, klik tautan pertama **Open the lesson:
  …**, pastikan URL `/learn/` dan heading `h1` terlihat, lalu kembali ke
  `/recommendations` sebelum cek Learning Path; penjaga baris smoke 2471 → 2493
  (`tests/skip-link.test.ts`). `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` dijalankan utuh dengan
  `CI_PORT=8191 CI_PREVIEW_PORT=8193` dan `TMPDIR` di `/home`.

- 2026-11-17: PR #137 — **Tiap langkah tab "Learning Path" `/recommendations`
  membuka pelajarannya** — kartu **Suggested Learning Path** sebelumnya hanya
  menampilkan badge angka, nama konsep, dan baris **Est./Readiness** tanpa jalan
  masuk ke `/learn/$conceptId`, sehingga rencana belajar bisa dibaca tetapi
  tidak bisa dikerjakan. Kini tiap `<motion.li>` berakhir dengan satu `<Link
  to="/learn/$conceptId" params={{ conceptId }}>` (kelas `mt-1 inline-flex
  items-center gap-1 text-xs font-medium text-primary hover:underline
  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500
  rounded`) berisi `BookOpen` `h-3 w-3` yang `aria-hidden="true"`, teks terlihat
  **Open the lesson**, dan `<span className="sr-only">: {name}</span>` agar tiap
  tautan punya nama aksesibel unik; nama konsep dihitung sekali (`const name`)
  dan tetap teks biasa, tautan menjadi anak terakhir blok teks langkah setelah
  **Est./Readiness**. Badge, panah `↓`, animasi, kelas langkah,
  `<ol aria-label="Suggested learning path">`, empty state **No learning path
  available**, tab, pemilih learner, dan copy lain tidak berubah; tanpa tombol,
  live region, fokus paksa, atau `role` tambahan; UI bahasa Inggris (D2).
  `Link`/`BookOpen` diimpor tepat sekali. Test baru
  `tests/recommendations-learning-path-links.test.ts` (10 penjaga statis);
  penjaga lama `tests/recommendations-learning-path.test.ts` disesuaikan untuk
  nama yang dihitung sekali dan dua ikon dekoratif. Satu cek smoke: klik tab
  **Learning Path**, klik tautan pertama **Open the lesson: …**, pastikan URL
  `/learn/` dan heading `h1` terlihat; penjaga baris smoke 2452 → 2471
  (`tests/skip-link.test.ts`). `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau penuh pada percobaan
  pertama (1478/1478 unit = 1468 + 10; typecheck, lint 0/0, build, anggaran
  bundel, CSP produksi, smoke Playwright + PGlite; cek baru lulus
  `/learn/decimals`), dijalankan dengan `CI_PORT=8191 CI_PREVIEW_PORT=8193` dan
  `TMPDIR` di `/home`.

- 2026-11-17: PR #136 — **Daftar langkah tab "Learning Path" `/recommendations`
  menjadi daftar berurut bernama** — kartu **Suggested Learning Path**
  sebelumnya merender `zpd.suggestedPath.map` sebagai deretan `<motion.div>` di
  dalam `<div className="space-y-4">`, sehingga pembaca layar tidak tahu
  langkah-langkah itu satu urutan dan tidak bisa melompat per langkah. Kini
  wadahnya `<ol aria-label="Suggested learning path" className="space-y-4">`
  dengan tiap hasil `map` langsung `<motion.li key={conceptId}>` membawa
  `initial`/`animate`/`transition` dan kelas `flex items-center gap-4` yang
  sama; badge angka, nama konsep, baris **Est./Readiness**, urutan, dan copy
  tidak berubah, dan panah `↓` diberi `aria-hidden="true"` tanpa mengubah
  kelas/posisi. Empty state **No learning path available** tetap `<p>` di luar
  `<ol>`; tanpa kelas marker/`role` tambahan/live region/fokus paksa, tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi. Test baru
  `tests/recommendations-learning-path.test.ts` (9 penjaga statis) + satu cek
  smoke (klik tab **Learning Path**, daftar bernama terlihat dengan `listitem`
  > 0); penjaga baris smoke 2441 → 2452. `README.md`/`Roadmap.md` tidak
  diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau penuh pada
  percobaan kedua tanpa perubahan kode: percobaan pertama berhenti di smoke
  dengan `ERR_CONNECTION_REFUSED` di `/profile` setelah dev server mati saat
  sesi lain memakai port 8081; pengulangan memakai `CI_PORT=8191
  CI_PREVIEW_PORT=8193` dan lulus (termasuk cek baru).

- 2026-11-17: PR #135 — **Ringkasan dan daftar modul di `/japanese` menjadi
  daftar bernama** — blok ringkasan (tiga kartu **Topik dengan bukti latihan
  ≥80%**, **Kanji Michi mulai dipelajari**, **Kanji jatuh tempo**) dan grid
  modul **Peta kemampuan** sebelumnya `<section>`/`<div>` polos berisi
  `<div>`/`<article>`, sehingga pembaca layar tidak tahu kedua kelompok itu satu
  daftar dan tidak bisa melompat per item. Kini ringkasan `<ul
  aria-label="Ringkasan" className="grid gap-4 sm:grid-cols-3">` dengan tiga
  `<li className="rounded-2xl border border-border bg-card p-5">` langsung, dan
  grid modul `<ul aria-label={`Modul ${level}`} className="grid gap-3
  sm:grid-cols-2">` dengan `map` langsung ke `<li key={m.id} className="rounded-2xl
  border border-border bg-card p-4">` (menggantikan `<article>`); tanpa
  `<section>`/`<div>` perantara, kelas marker, `role` tambahan, live region,
  fokus paksa, ikon, atau tombol baru. Seluruh copy, urutan, kelas visual,
  tautan **Review di Michi →**, baris **Snapshot …**/**Buka Michi untuk memulai
  sinkron lokal.**, aksi modul, `MichiSkillEvidence`, serta kontrak bukti Michi
  tidak berubah; bahasa Indonesia (D2). Test baru `tests/japanese-lists.test.ts`
  (8 penjaga statis) + entri log `docs/ROADMAP.md`; tanpa cek smoke baru,
  penjaga baris smoke 2441 tetap. `README.md`/`Roadmap.md` tidak diubah.
  `npm run ci` hijau penuh (1459/1459 unit = 1451 + 8; smoke lulus).

- 2026-11-17: PR #134 — **Halaman `/privacy` punya daftar isi bernavigasi** —
  enam bagian panjang kebijakan ini sebelumnya `<section className="mt-8">` +
  `<h2>` tanpa `id`, tanpa daftar isi, dan tanpa landmark navigasi, sehingga
  pembaca layar tidak tahu enam bagian itu ada dan tidak bisa melompat ke
  **Deleting your data**. Kini `Section` menerima `id`, merender `<section
  id={id} className="mt-8 scroll-mt-4">` dan `<h2 id={`${id}-title`}
  className="text-lg font-semibold text-foreground">`, dan keenam pemanggilan
  memakai id stabil `privacy-what-is-stored`, `privacy-who-can-see-it`,
  `privacy-cookies-and-tracking`, `privacy-ai-services`,
  `privacy-personal-topics`, `privacy-deleting-your-data` dengan urutan tetap.
  Tepat setelah paragraf pembuka ada satu `<nav
  aria-labelledby="privacy-toc-title">` berkelas kartu, `<h2
  id="privacy-toc-title">On this page</h2>`, dan `<ul>` bergrid berisi enam
  `<li>` yang membungkus `<a href="#privacy-…">` berlabel sama persis dengan
  judul bagian. Tanpa ikon, tombol, `role` tambahan, `aria-current`, live
  region, fokus paksa, atau perubahan `ScrollRestoration`/router; isi
  kebijakan, urutan, gaya kartu/teks, `<h1>`, tautan **← LearnGraph**, dan
  `pageHead('/privacy')` tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/privacy-toc.test.ts` (7 penjaga statis) + satu cek smoke: `navigation`
  bernama **On this page** dengan tepat enam `link`, klik **Deleting your
  data** membuat heading tingkat 2 itu berada di viewport; penjaga baris smoke
  2417 → 2441. `README.md`/`Roadmap.md` tidak diubah; `docs/ROADMAP.md`
  mendapat entri log. `npm run ci` hijau penuh pada percobaan pertama
  (1451/1451 unit = 1444 + 7; smoke lulus termasuk cek baru).

- 2026-11-17: PR #133 — **Status proses tombol submit halaman lupa/reset kata
  sandi diumumkan pembaca layar** — saat `pending`, kedua tombol submit hanya
  menampilkan `Loader2` berputar sementara nama aksesibelnya tetap **Send the
  reset link**/**Save the new password**, tanpa `aria-busy` dan tanpa teks
  status, sehingga pembaca layar tidak tahu permintaan sedang berjalan dan
  ikon spinner ikut dibacakan. Kini kedua tombol membawa `aria-busy={pending}`
  (`disabled={pending}`, kelas `btn btn-primary flex w-full items-center
  justify-center gap-2`, dan label persis tetap), `Loader2` tetap
  `aria-hidden="true"` dengan kelas `h-4 w-4 animate-spin`, dan tepat setelah
  tombol — masih di dalam `<form>` dan menjadi anak terakhirnya — ada satu
  `<p role="status" aria-live="polite" className="sr-only">` yang membacakan
  `Sending the reset link…` (`/forgot-password`) atau `Saving the new
  password…` (`/reset-password`), kosong saat idle. Galat tetap satu-satunya
  `<p role="alert" className="form-error">` di `/forgot-password` dan tetap
  dua alert di `/reset-password` (tautan tidak valid + galat form); pesan
  sukses `sent`/`done`, cabang `!features.passwordReset`, satu pasangan
  label/kontrol email, dua pasangan sandi baru, `onSubmit`, `safeParse`/panjang
  sandi, `authClient`, `rateLimitMessage`, dan `noValidate` tidak berubah;
  tanpa `aria-label` pengganti, tombol/fokus/live region lain; UI bahasa
  Inggris (D2). Test baru `tests/password-reset-pending-status.test.ts` (18
  penjaga statis: satu `aria-busy={pending}` per halaman pada tombol submit
  dengan `disabled`/kelas/label utuh, `Loader2` ber-`aria-hidden` dengan kelas
  tetap dan satu-satunya elemen tersembunyi di form, satu `aria-live="polite"`
  per halaman sementara `role="status"` tetap dua (cabang sukses + baris
  pending), teks status persis dan kosong saat idle, posisi sesudah tombol
  sebagai anak terakhir form, galat/alert dan pasangan label/kontrol serta alur
  submit utuh, tanpa `aria-label`/`aria-labelledby`/`aria-atomic`, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi). Tidak ada cek smoke baru
  (status pending hanya sesaat; alur lupa/reset butuh email/token), penjaga
  jumlah baris smoke 2417 tetap. `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau penuh pada
  percobaan pertama (typecheck, lint 0/0, unit, build, anggaran bundel, CSP
  produksi, smoke Playwright + PGlite).
- 2026-11-17: PR #132 — **Empat daftar data `/data-entry` menjadi daftar
  bernama dan pesan kosongnya lengkap** — **Recent Learners** dan **Recent
  Concepts** di blok Live Data Preview, serta **Existing Learners (n)** dan
  **Existing Concepts (n)** di tab Learners/Concepts, sebelumnya merender
  barisnya sebagai deretan `<div>` di dalam `<div>`, sehingga pembaca layar
  tidak tahu baris-baris itu satu daftar dan tidak bisa melompat per item;
  blok **Existing Concepts** bahkan tidak punya pesan kosong sehingga akun
  tanpa konsep menampilkan kotak abu-abu kosong. Kini keempat wadah baris
  adalah `<ul>` dengan kelas wadah persis sama (`space-y-2`,
  `max-h-32 overflow-y-auto rounded-xl bg-accent/50 p-2`,
  `max-h-40 overflow-y-auto rounded-xl bg-accent/50 p-2`) dan `aria-label`
  Inggris **Recent learners**, **Recent concepts**, **Existing learners**,
  **Existing concepts**; tiap hasil `map` langsung `<li>` dengan `key`
  (`l.userId`/`c.conceptId`), seluruh kelas visual, dan isi yang sama (inisial,
  nama, `userId`/domain, badge `conceptId`), tanpa `<div>` perantara dan tanpa
  kelas marker/`role="list"` (Tailwind preflight sudah menghapus penanda).
  Cabang kosong **Existing Learners** dan **Existing Concepts** kini di luar
  `<ul>` sebagai `<p className="text-muted-foreground text-sm text-center
  py-2">No learners yet</p>` / `No concepts yet` (copy sama dengan empty state
  Recent Concepts), tanpa tombol baru; ikon `Plus` di kedua tombol **Add your
  first learner**/**Add your first concept** diberi `aria-hidden="true"`
  tanpa mengubah kelas `w-3 h-3`. Judul + hitungan, urutan, `onClick` tombol,
  tab/tablist, 26 pasangan label form, banner pesan, `handleAdd*`, skema Zod,
  DBContext, isolasi akun, dan copy lain tidak berubah; UI bahasa Inggris
  (D2). Test baru `tests/data-entry-data-lists.test.ts` (8 penjaga statis:
  empat `<ul>` bernama dengan kelas wadahnya, hasil `map` langsung `<li>`
  ber-`key`/kelas/isi berurutan tanpa pembungkus, tanpa kelas
  marker/`role="list"`/live region/fokus paksa, kedua pesan kosong Existing di
  luar `<ul>` dan **No concepts yet** baru muncul tepat sekali, kedua ikon
  `Plus` `aria-hidden` dengan kelas tetap, judul/hitungan utuh, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi). Tidak ada cek smoke
  baru (perubahan semantik; isi daftar bergantung data seed), penjaga jumlah
  baris smoke 2417 tetap. `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau.

- 2026-11-17: PR #131 — **Status proses tombol submit
  `/sign-in` diumumkan pembaca layar** — tombol `<button type="submit"
  disabled={pending}>` form masuk/daftar sebelumnya saat `pending` hanya
  menampilkan `Loader2` berputar sementara nama aksesibelnya tetap **Sign
  in**/**Create account**, tanpa `aria-busy` atau teks status; pembaca layar
  tidak tahu proses masuk berjalan dan ikon spinner ikut dibacakan. Kini
  tombol membawa `aria-busy={pending}` (`disabled`, kelas, label persis
  tetap), `Loader2` diberi `aria-hidden="true"` tanpa mengubah kelas
  `h-4 w-4 animate-spin`, dan tepat setelah tombol — masih di dalam `<form>`
  dan menjadi anak terakhirnya — ada satu `<p role="status"
  aria-live="polite" className="sr-only">` yang membacakan `Signing in…` /
  `Creating account…` mengikuti `mode` dan kosong saat idle. Galat tetap
  satu-satunya `<p role="alert" className="form-error">`; tiga pasangan
  label/kontrol, tombol tukar mode, tautan lupa kata sandi/privasi,
  `safeRedirect`, `rateLimitMessage`, `authClient`, validasi Zod, dan alur
  `onSubmit` tidak berubah; tanpa `aria-label` pengganti, tombol/fokus baru,
  atau live region lain. Test baru `tests/sign-in-pending-status.test.ts`
  (12 penjaga statis); tidak ada cek smoke baru (status pending hanya sesaat,
  alur masuk smoke memakai sesi tersimpan), penjaga baris smoke 2417 tetap.
  `README.md`/`Roadmap.md` tidak diubah; `docs/ROADMAP.md` mendapat entri log.
  `npm run ci` hijau.

- 2026-11-17: PR #130 — **Banner pesan hasil aksi `/data-entry` diumumkan
  pembaca layar** — satu banner `message` di bawah header halaman (dipakai
  semua `showMessage(...)`, mis. `Learner added successfully!`, `Invalid JSON
  format`, `Failed to add learner`) sebelumnya `motion.div` polos tanpa
  `role`/`aria-live`, sehingga pembaca layar tidak mendengar hasil simpan
  maupun galat, dan ikon `Check`/`AlertCircle` ikut dibacakan. Kini banner
  membawa `role={message.type === 'success' ? 'status' : 'alert'}` +
  `aria-live={message.type === 'success' ? 'polite' : 'assertive'}`; kedua
  ikon `aria-hidden="true"` tanpa mengubah kelas `w-5 h-5`. Banner tetap
  kondisional `message &&` di dalam `AnimatePresence` (role ada saat elemen
  dipasang); `initial`/`animate`/`exit`, kelas sukses/galat, `message.text`,
  `showMessage` + auto-dismiss 5000 ms, tab/tablist, 26 pasangan label form,
  `handleAdd*`, skema Zod, DBContext, isolasi akun, dan copy Inggris (D2)
  tidak berubah; tanpa tombol tutup, fokus paksa, atau `aria-label` pengganti.
  Test baru `tests/data-entry-message-banner.test.ts` (12 penjaga statis)
  + satu cek smoke: tab **Learners** → tombol **JSON** → isi
  `#data-entry-learner-json` dengan `{invalid` → **Submit JSON** →
  `getByRole('alert')` terlihat dan memuat `Invalid JSON format`; penjaga
  baris smoke 2399 → 2417. Penjaga lama `tests/data-entry-tabs.test.ts`
  disesuaikan: halaman kini punya tepat satu `aria-live` (banner) dan tujuh
  `role="` statis untuk tab, plus satu `role={` dinamis banner.
  `README.md`/`Roadmap.md` tidak diubah; `docs/ROADMAP.md` mendapat entri log.
  `npm run ci` hijau penuh pada percobaan ketiga tanpa perubahan kode: dua
  percobaan pertama gagal karena race port 8081 dengan sesi lain (`vite
  preview` sesi lain mengambil 8081 setelah probe CI) sehingga smoke tidak
  bisa start; percobaan ulang memilih port bebas sendiri dan lulus.

- 2026-11-17: PR #129 — **Setiap label form `/data-entry` menamai kontrolnya** —
  empat form di tab **Learners**, **Concepts**, **Prerequisites**, dan
  **Knowledge States** sebelumnya menampilkan label visual tanpa `htmlFor` dan
  kontrol tanpa `id`, jadi pembaca layar mengumumkan bidang tanpa nama dan klik
  label tidak memfokuskan kontrol. Kini tepat 26 pasangan `htmlFor`/`id`
  berprefiks `data-entry-` tanpa mengubah urutan, label, placeholder, nilai,
  `onChange`, validasi, atau copy: 11 di Learners
  (`data-entry-learner-json`, `-name`, `-email`, `-id`, `-modality`, `-social`,
  `-pace`, `-memory`, `-attention`, `-speed`, `-abstract`), 8 di Concepts
  (`data-entry-concept-id`, `-name`, `-domain`, `-subdomain`, `-description`,
  `-difficulty`, `-cognitive-load`, `-abstractness`), 3 di Prerequisites
  (`data-entry-prereq-from`, `-to`, `-reason`), dan 4 di Knowledge States
  (`data-entry-state-learner`, `-concept`, `-mastery`, `-bloom`). Label wajib
  beserta `*` dan label slider yang menampilkan nilai tetap utuh; keempat
  slider tetap `type="range"`. Kode aktual tidak punya checkbox psikometrik
  (39 skor memakai input angka dengan label terpisah), jadi label itu dan grup
  **Strength**/radio implisit sengaja tidak dipasangkan. Tanpa
  `aria-label` pengganti, `role`, live region, fokus paksa, server function,
  RPC, atau migrasi. Test baru `tests/data-entry-form-labels.test.ts` (10
  penjaga statis: 26 pasangan unik, distribusi 11/8/3/4 per form, teks label
  termasuk penanda wajib dan nilai slider, tanpa nama pengganti, grup implisit
  utuh, tanpa data path baru) + dua cek smoke (label **Name** → `INPUT`
  terlihat; setelah tab **Concepts**, label **Concept ID** → `INPUT`); penjaga
  baris smoke 2378 → 2399. `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau penuh pada
  percobaan pertama (typecheck, lint 0/0, tests 415,2 s, build, anggaran
  bundel, CSP produksi, smoke Playwright + PGlite; dijalankan dengan `TMPDIR`
  di `/home`).

- 2026-11-17: PR #128 — **Lima tab `/data-entry` bisa dipakai pembaca layar
  dan keyboard** — tab **Overview**, **Learners**, **Concepts**,
  **Prerequisites**, dan **Knowledge States** sebelumnya `motion.button` biasa
  di dalam `<div>` tanpa peran WAI-ARIA: hanya warna aktif yang menandai tab
  terpilih, panel tak punya nama, dan panah tidak berpindah tab. Wadah kini
  `role="tablist"` + `aria-label="Data entry sections"` dengan kelas yang sama;
  tiap tombol `role="tab"`, `id={`data-entry-tab-${tab.id}`}`,
  `aria-selected={isActive}`, `tabIndex={isActive ? 0 : -1}`, `aria-controls`
  hanya pada tab aktif; tiap panel `role="tabpanel"`,
  `id="data-entry-panel-<id>"`, `aria-labelledby="data-entry-tab-<id>"`,
  `tabIndex={0}`. Keyboard memakai helper murni `nextTabIndex` yang sudah ada
  (`onKeyDown` → abaikan `null` → `setActiveTab(TAB_CONFIG[next].id)` + fokus
  lewat array ref); `onClick` tetap; ikon tab `aria-hidden` tanpa ubah kelas.
  Tanpa live region/tombol/`role` lain; urutan, label, kelas, isi panel, copy,
  dan bahasa Inggris (D2) tetap. Test baru `tests/data-entry-tabs.test.ts` (13
  penjaga statis) + satu cek smoke (lima tab berurutan, roving tab stop, panel
  bernama, klik **Learners**); penjaga baris smoke 2336 → 2378.
  `README.md`/`Roadmap.md` tidak diubah; `docs/ROADMAP.md` mendapat entri log.
  `npm run ci` hijau penuh pada percobaan pertama (1384/1384 unit = 1371 + 13;
  smoke lulus termasuk cek tab baru; dijalankan dengan `TMPDIR` di `/home`).

- 2026-11-17: PR #127 — **Grup uji dan status tes di `/tests` bisa dipakai
  pembaca layar** — halaman Functional Tests menyampaikan dua hal hanya lewat
  warna/rotasi ikon. (1) Tombol header tiap grup hasil `testGroups.map`
  sebelumnya `<button onClick={() => toggleGroup(groupIndex)}>` tanpa
  `aria-expanded`/`aria-controls` dan tanpa `id` pada isi grup; kini tombol
  membawa `aria-expanded={isExpanded}` + `aria-controls={\`tests-group-${groupIndex}\`}`
  dan `<motion.div>` isi di dalam `AnimatePresence` membawa
  `id={\`tests-group-${groupIndex}\`}`. (2) Tiap baris tes hanya menampilkan
  `{getStatusIcon(test.status)}`; helper murni baru `statusLabel(status)`
  mengembalikan `'Passed'`/`'Failed'`/`'Running'`/`'Not run'` untuk empat cabang
  yang sama dengan ikon, dan tepat setelah ikon ada
  `<span className="sr-only">{statusLabel(test.status)}</span>` — keduanya
  membaca `test.status` yang sama. Sembilan ikon dekoratif (`FlaskConical`,
  `Play`, `ChevronRight`, empat ikon status, `Layers`, `AlertCircle`) diberi
  `aria-hidden="true"` tanpa mengubah ukuran/kelas/animasi/posisi. Tanpa live
  region, fokus paksa, tombol, atau `role` tambahan; `runAllTests`,
  `toggleGroup`, urutan tujuh grup dan tesnya, ringkasan Total/Passed/Failed,
  copy, dan disabled state tombol Run tidak berubah; UI bahasa Inggris (D2).
  Test baru `tests/tests-page-a11y.test.ts` (8 penjaga statis: pasangan
  atribut persis di cabang `isExpanded`, kontrak `onClick`/urutan tujuh
  grup/15 tes grup pertama, empat label dan posisinya sesudah ikon, empat ikon
  status dengan ukuran/kelas tetap, sembilan ikon `aria-hidden`, tombol
  Run/ringkasan/urutan bagian tetap, tanpa
  `aria-live`/`role`/`.focus()`/`tabIndex`, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi). Satu cek smoke di loop
  `PAGES`: grup **Phase 1: Database Foundation** mula-mula
  `aria-expanded="true"` dengan isi terlihat dan tepat 15 `span.sr-only`
  berteks `Not run`, setelah diklik `"false"` + isi tersembunyi, lalu dibuka
  lagi — kode aktual menginisialisasi ketujuh grup terbuka
  (`new Set([0, 1, 2, 3, 4, 5, 6])`), bukan tertutup seperti perkiraan spek.
  Penjaga jumlah baris smoke 2294 → 2336. `README.md`/`Roadmap.md` tidak
  diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau.

- 2026-11-17: PR #126 — **Kartu algoritma dan fase `/status` mengumumkan
  statusnya sebagai teks** — halaman System Status menyampaikan status hanya
  lewat ikon berwarna: `AlgorithmCard` menutup baris dengan
  `CheckCircle2`/`XCircle` tanpa kata "Operational", dan `PhaseCard` memakai
  `CheckCircle2`/`Clock`/`XCircle` sementara legenda **Complete**/**Pending**/
  **Error** di bawah grid tidak terhubung ke kartu mana pun. Kini tepat setelah
  ikon status, `AlgorithmCard` membawa
  `<span className="sr-only">{isOperational ? 'Operational' : 'Not operational'}</span>`
  dan `PhaseCard` membawa
  `<span className="sr-only">{isComplete ? 'Complete' : isPending ? 'Pending' : 'Error'}</span>`
  — kata yang sama dengan legenda dan state yang sama dengan ikon. Seluruh 31
  ikon/titik dekoratif halaman diberi `aria-hidden="true"` tanpa mengubah
  size/kelas/animasi/posisi: `Icon` dalam kotak berwarna (`ServiceCard`,
  `DataCard`, `AlgorithmCard`), `Clock` latensi, empat ikon judul `<h2>`,
  `Activity` header, `RefreshCw`, `Loader2`, `AlertCircle`/`AlertTriangle`,
  tiga ikon banner kesehatan, tiga titik legenda, tiga ikon **Quick Actions**,
  empat titik `StatusIndicator`, dan lima ikon status kartu. Tanpa live
  region, fokus paksa, tombol, atau `role` tambahan; teks, urutan, empat
  algoritma, enam fase, `onClick={fetchStatus}`, auto-refresh 30 detik, dan
  `LearningMeasures` tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/status-a11y.test.ts` (9 penjaga statis: dua ekspresi `sr-only` persis,
  posisi sesudah ikon status, kontrak state, 24 ikon + 7 titik `aria-hidden`
  dengan ukuran/kelas tetap, tepat 31 `aria-hidden`, urutan kartu dan fase,
  jalur refresh/urutan bagian, tanpa `aria-live`/`role`/`.focus()`/`tabIndex`,
  serta tanpa `createServerFn`/`graphCall`/`rpc-schemas`/migrasi) + satu cek
  smoke di loop `PAGES`: heading **Algorithm Health** terlihat dan `span.sr-only`
  memuat 4 `Operational`, 0 `Not operational`, 2 `Complete`, 4 `Pending`,
  0 `Error`. Penjaga jumlah baris smoke 2266 → 2294. `README.md`/`Roadmap.md`
  tidak diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau penuh
  (1349/1349 unit = 1340 + 9; smoke lulus termasuk cek baru). Catatan mesin:
  percobaan pertama gagal di unit test karena `/tmp` (tmpfs 4.9 GB) penuh
  (`Unknown system error -122`/`errno 28`), lalu gerbang dijalankan dengan
  `TMPDIR=/home/ardhyui/.cache/ci-tmp`; percobaan smoke pertama flaky di mesin
  berload dan diulang utuh tanpa perubahan kode hingga hijau.

- 2026-11-17: PR #125 — **Bagian buka/tutup `/edu-psychology` bisa dipakai
  pembaca layar** — dua pola buka/tutup di halaman dokumentasi psikologi
  pendidikan ini hanya menunjukkan status lewat warna/rotasi ikon. Enam bagian
  `ExpandableSection` (**Zone of Proximal Development (ZPD)**, **Bloom's
  Taxonomy**, **Scaffolding Strategies**, **Forgetting Curve & Spaced
  Repetition**, **Psychometric Profiling (39 Domains)**, **Knowledge Graph &
  Prerequisites**) sebelumnya `<button>` tanpa `aria-expanded`/`aria-controls`
  dan wadah isi `<motion.div>` tanpa `id`; kini komponen memakai
  `const contentId = useId();` sekali, tombol header membawa
  `aria-expanded={isOpen}` + `aria-controls={contentId}`, dan isi di dalam
  `AnimatePresence` membawa `id={contentId}`. Dua belas tombol kategori
  `PsychometricWheel` membawa `aria-expanded={expandedCategory === categoryName}`
  + `aria-controls="psychometric-category-detail"` (atribut selalu ada walau
  panel bersyarat), dan panel detailnya membawa
  `id="psychometric-category-detail"`. Ikon dekoratif di kedua komponen —
  `Icon` dalam kotak berwarna, `ChevronDown`, emoji kategori di tombol dan
  header panel, dua titik warna kategori (grid dan quick reference) — diberi
  `aria-hidden="true"` tanpa mengubah ukuran/kelas; total enam di halaman.
  Teks judul, `onClick`, kelas tombol, ikon beserta kelas rotasinya,
  `initial`/`animate`/`exit`, urutan enam bagian dan dua belas kategori (kode
  aktual berisi 12 kategori, bukan 10 seperti perkiraan spek), isi panel (nama
  domain, deskripsi, penanda, `eduRelevance`, `domain.id`), serta bagian
  halaman lain tidak berubah; tanpa live region, fokus paksa, tombol, atau
  `role` tambahan; UI bahasa Inggris (D2). Test baru
  `tests/edu-psychology-a11y.test.ts` (10 penjaga statis: dua ekspresi
  `aria-expanded` persis dan total dua di halaman, satu `useId` + satu pasang
  `aria-controls`/`id` per pola, kontrak `onClick`/kelas/`AnimatePresence`/
  animasi/urutan enam judul, kontrak kategori dan urutan dua belas kategori,
  kelengkapan isi panel, enam ikon dekoratif `aria-hidden`, tanpa
  `aria-live`/`role`/`.focus()`/`tabIndex`, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi) + satu cek smoke di loop
  `PAGES`: bagian pertama ber-`aria-expanded="true"` dengan `aria-controls`
  yang menunjuk isi terlihat, setelah diklik menjadi `"false"` dan isi itu
  tersembunyi, lalu dibuka lagi. Penjaga jumlah baris smoke 2237 → 2266.
  `README.md`/`Roadmap.md` tidak diubah; `docs/ROADMAP.md` mendapat entri log.
  `npm run ci` hijau penuh pada percobaan pertama (1352/1352 unit = 1342 + 10;
  smoke lulus termasuk cek baru).

- 2026-11-17: PR #124 — **Toolbar halaman `/combined-graph` bisa dipakai
  pembaca layar** — tiga toggle di baris **Show:** (**Domains (Graph A)**,
  **Concepts (Graph B)**, **Knowledge States (Bridge)**) sebelumnya
  `motion.button` biasa yang hanya menunjukkan status lewat warna
  (`bg-purple-500/20 …`/`bg-blue-500/20 …`/`bg-pink-500/20 …` saat aktif)
  tanpa `aria-pressed`, `<label>` **Select Learner:** tidak terhubung ke
  `<select>` learner (tanpa `htmlFor`/`id`), dan seluruh ikon toolbar
  (`RefreshCw`, `User`, `Eye`/`EyeOff`, `Brain`/`Network`/`ArrowRight`)
  ikut dibacakan. Kini ketiga toggle membawa
  `aria-pressed={showDomains}`/`aria-pressed={showConcepts}`/
  `aria-pressed={showBridges}` (pola PR #118/#123) tanpa mengubah teks,
  `onClick`, kelas, atau `whileHover`/`whileTap`; label berpasangan dengan
  select lewat `htmlFor`/`id="combined-graph-learner"` (value/onChange/opsi
  `Choose a learner...` + `learners.map`/kelas tetap); kesebelas ikon
  dekoratif `aria-hidden="true"` tanpa mengubah size/kelas; tombol Refresh
  tetap tanpa `aria-pressed` karena aksi, bukan toggle. Tanpa live region,
  fokus paksa, `role` tambahan, atau tombol baru; urutan, isi, dan bagian
  halaman lain tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/combined-graph-toolbar.test.ts` (5 penjaga statis: tiga
  `aria-pressed` ekspresi persis dan total tiga di halaman, kontrak
  `onClick`/`whileHover`/`whileTap`/kelas aktif-tidak aktif/label berurutan,
  pasangan `htmlFor`/`id` dengan kontrak select dan opsi utuh, sebelas ikon
  `aria-hidden` + Refresh tanpa `aria-pressed`, serta tanpa
  `createServerFn`/`graphCall`/`rpc-schemas`/migrasi) + satu cek smoke di
  blok graph pages (`getByLabel('Select Learner:')` menunjuk select pertama
  halaman: `combined graph toolbar labels the learner select — label select
  labeled`); penjaga jumlah baris smoke 2220 → 2237. `README.md`/`Roadmap.md`
  tidak diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau
  penuh pada percobaan kedua tanpa perubahan kode (1336 + 6 = 1342/1342
  unit; percobaan pertama gagal hanya di smoke `Failed to fetch` saat mesin
  berload dari sesi lain).

- 2026-11-17: PR #123 — **Toolbar dan kartu angka `/domains` dapat dibaca
  pembaca layar** — tombol **Correlations** dan **Subscales** sebelumnya
  `motion.button` biasa yang hanya menunjukkan status lewat warna
  (`bg-emerald-500/20 …` aktif vs `bg-secondary …` tidak) tanpa
  `aria-pressed`, `<label>` **Overlay scores:** tidak terhubung ke
  `<select>` overlay (tanpa `htmlFor`/`id`), ikon dekoratif
  `RefreshCw`/`Eye`/`EyeOff`/`Users` tanpa `aria-hidden`, dan empat kartu
  angka hasil `statCards.map` dirender `motion.div` di dalam grid
  `motion.div` tanpa daftar. Kini kedua toggle membawa
  `aria-pressed={showCorrelations}`/`aria-pressed={showSubscales}` (pola PR
  #118) tanpa mengubah teks/`onClick`/kelas/`whileHover`/`whileTap`; label
  berpasangan dengan select lewat
  `htmlFor`/`id="domains-overlay-learner"` (value/onChange/opsi No overlay +
  `learners.map`/kelas tetap); keenam ikon dekoratif `aria-hidden="true"`
  tanpa mengubah `size={18}`/kelas; grid kartu angka menjadi `<motion.ul>`
  pembawa `variants` stagger dan kelas `grid grid-cols-2 md:grid-cols-4
  gap-4 mb-6` yang sama dengan tiap hasil map langsung `<motion.li
  key={card.label}>` (`variants`/`whileHover`/kelas `glass-card p-4
  text-center` persis sama, tanpa `<div>` perantara, tanpa kelas marker
  baru — Tailwind preflight sudah menghapus penanda). Tanpa live region,
  fokus paksa, `role` tambahan, atau tombol baru; urutan, isi, dan bagian
  halaman lain tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/domains-toolbar.test.ts` (9 penjaga statis: dua `aria-pressed`
  ekspresi persis, pasangan `htmlFor`/`id` tepat satu dengan kontrak select
  utuh, enam ikon `aria-hidden`, hasil `map` langsung `<motion.li>` tanpa
  pembungkus, empat label kartu berurutan, tanpa kelas
  marker/`role="list"`/live region, tanpa `createServerFn`/`graphCall`/
  `rpc-schemas`/migrasi) + satu cek smoke di blok graph pages
  (`getByLabel('Overlay scores:')` menunjuk select pertama halaman, tombol
  Correlations/Subscales ber-`aria-pressed`); penjaga jumlah baris smoke
  2192 → 2220. `README.md`/`Roadmap.md` tidak diubah; `docs/ROADMAP.md`
  mendapat entri log. `npm run ci` hijau penuh pada percobaan pertama
  (1336/1336 unit = 1327 + 9).

- 2026-11-17: PR #122 — **Daftar isi halaman `/about` menjadi landmark
  navigasi bernama** — blok **Table of Contents** sebelumnya `<div>` polos
  berisi 15 tautan `#…` hasil `sections.map` dalam grid `<div>`, jadi pembaca
  layar tidak tahu 15 tautan itu satu daftar tujuan di halaman ini dan tidak
  bisa melompat per item. Kini bloknya `<nav aria-labelledby="about-toc-title">`
  dengan kelas kartu yang sama, `<h3>`-nya ber-`id="about-toc-title"` (teks
  **Table of Contents**, ikon `BookMarked`, kelas tidak berubah), wadah grid
  menjadi `<ul>` berkelas `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3
  gap-2`, dan tiap hasil `map` langsung `<li key={section.id}>` yang membungkus
  `<a>` lama (`href`, kelas, label tetap) dengan ikon `ChevronRight` kini
  `aria-hidden="true"`. Tanpa `<div>` perantara, kelas marker baru, live
  region, fokus paksa, `role` tambahan, atau tombol baru; urutan 15 tujuan,
  label, `href`, dan tampilan tidak berubah; UI bahasa Inggris (D2). Test
  baru `tests/about-toc.test.ts` (7 penjaga statis; penjaga
  `createServerFn`/`graphCall`/`rpc-schemas` dibatasi ke blok TOC karena isi
  dokumentasi halaman memang menyebut `graphCall` di tabel API) + satu cek
  smoke di blok halaman publik mobile (`navigation` bernama **Table of
  Contents** terlihat, tepat 15 `listitem` dan 15 `link`); penjaga jumlah
  baris smoke 2178 → 2192. `README.md`/`Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau penuh pada
  percobaan pertama (1327/1327 unit = 1320 + 7).

- 2026-11-17: PR #121 — **Tiga zona di tab "Ready / not yet" menjadi daftar
  bernama** — kartu **Mastered (n)**, **Ready to Learn (n)**, dan **Not yet (n)**
  di `/recommendations` sebelumnya deretan `<motion.div>` di dalam `<div>`
  berkelas gulir, jadi pembaca layar tidak tahu itu tiga daftar konsep per zona
  dan tidak bisa melompat per item. Kini tiap `<h3>` ber-`id`
  (`rec-zone-mastered`/`rec-zone-ready`/`rec-zone-notyet`), wadah pemetaannya
  `<ul aria-labelledby>` dengan kelas gulir yang sama, dan tiap baris langsung
  `<motion.li>` (`key`, `whileHover`, kelas visual persis sama). Tidak ada
  `<div>` perantara atau kelas marker baru. Ketiga pesan kosong tetap di cabang
  `length === 0` sebagai `<p>` **setelah** daftar (di luar `<ul>`), sehingga
  urutan visual tetap; isi baris, urutan, aturan ZPD, tablist/tabpanel, copy,
  dan fokus tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/recommendations-zones.test.ts` (7 penjaga statis) + satu cek smoke
  (tiga `role="list"` bernama, total `listitem` > 0); penjaga jumlah baris
  smoke 2169 → 2178. `README.md`/`Roadmap.md` tidak diubah; `docs/ROADMAP.md`
  mendapat entri log. `npm run ci` hijau penuh pada percobaan pertama.

- 2026-11-17: PR #120 — **Bar progres di My Profile mengumumkan jumlah
  penguasaan, bukan persen mentah** — dua `role="progressbar"` di kartu **My
  learning** `/profile` hanya membawa `aria-valuenow` berisi persen, padahal
  tepat di atasnya ada teks "3 of 10 concepts mastered", dan bar per subjek
  tidak pernah menyebut penyebutnya. Kini bar keseluruhan
  `aria-valuetext={masteredLine(current.progress)}` dan bar per subjek
  `aria-valuetext={masteredLine(row)}`, memakai helper yang sama dengan baris
  teks `data-testid="profile-mastered"` dan baris tiap subjek sehingga teks
  yang diumumkan tidak bisa berbeda dari yang terlihat. `aria-label`,
  `aria-valuemin`/`max`/`now`, kelas, lebar `style`, `<dl>` tiga kartu angka,
  daftar **Mastery by subject**, urutan, dan elemen lain tidak berubah; kasus
  `total === 0` tetap aman lewat `No concepts in your subjects yet` tanpa
  cabang baru. Tanpa live region/fokus paksa/tombol/panggilan baca-tulis; UI
  bahasa Inggris (D2). Test baru `tests/profile-progress-valuetext.test.ts`
  (10 penjaga statis) + satu cek smoke di alur `/profile` (bar pertama sama
  persis dengan teks `profile-mastered`, semuanya berakhiran `mastered`);
  penjaga jumlah baris smoke 2159 → 2169. `README.md` dan `Roadmap.md` tidak
  diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau penuh pada
  percobaan pertama (1313/1313 unit = 1303 + 10; smoke lulus).

- 2026-11-17: PR #119 — **Fokus judul pelajaran setelah pindah konsep** —
  tautan **Builds on** dan **Next: <konsep>** di `/learn/$conceptId` mengganti
  seluruh pelajaran sehingga tautan yang sedang fokus ter-unmount dan fokus
  jatuh ke `<body>`; pengguna keyboard/pembaca layar harus men-Tab dari awal.
  Kini `<h1 id="lesson-title">` memakai `ref={lessonTitleRef}`,
  `tabIndex={-1}`, dan `focus:outline-none` (teks/ukuran/warna/posisi tetap),
  dan effect baru memindahkan fokus lewat
  `requestAnimationFrame(() => lessonTitleRef.current?.focus())` hanya ketika
  `lesson` untuk `conceptId` yang diminta sudah dimuat
  (`lesson.concept.conceptId === conceptId`, jadi lesson lama yang belum
  ter-reset tidak pernah difokuskan) dan `conceptId` berbeda dari ref
  `titleConceptId` yang diinisialisasi dengan `conceptId` saat mount; mount
  pertama, ganti learner, `load()` ulang setelah kuis/laporan diri, dan
  `quizOpen` tidak memindahkan fokus, dan `finishQuiz`/`cancelQuiz` tetap.
  `Link`/`nav`, urutan tab, `article`, judul, `ConceptQuiz`, copy, dan isolasi
  akun tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/lesson-navigation-focus.test.ts` (6 penjaga statis) + penyesuaian
  penjaga `.focus()` di `tests/lesson-focus.test.ts` (2 → 3); satu cek smoke
  baru mengikuti **Next:** lalu memastikan `document.activeElement` adalah
  `h1#lesson-title` berisi nama konsep baru, penjaga baris smoke 2142 → 2159.
  `README.md` dan `Roadmap.md` tidak diubah; `docs/ROADMAP.md` mendapat entri
  log. `npm run ci` hijau penuh (1303/1303 unit = 1297 + 6; smoke lulus pada
  percobaan pertama).

- 2026-11-17: PR #118 — **Tombol panjang dan tata letak kuis di `/profile`
  menjadi grup pilihan bernama** — dua pasang toggle di kartu **Short
  questionnaires** sebelumnya `<button>` biasa di dalam `<div>` tanpa nama,
  jadi pembaca layar tidak tahu opsi mana yang terpilih (hanya warna) dan
  tidak tahu tiap pasangan satu grup pilihan. Kini wadah pertama
  `<div role="group" aria-label="Quiz length">` dan kedua
  `<div role="group" aria-label="Quiz layout">` dengan kelas
  `flex items-center gap-2 bg-secondary/50 p-1 rounded-xl` yang sama; keempat
  tombol memakai `aria-pressed` yang sudah ada (`assessmentType === 'quick'`/
  `'full'`, `assessmentViewMode === 'cards'`/`'all'`), dan ikon dekoratif
  `Zap`/`FileText`/`LayoutGrid`/`List` diberi `aria-hidden="true"` tanpa
  mengubah kelas `w-4 h-4`. Label, `onClick`, kelas tombol, urutan, blok
  penjelasan, dan ringkasan progres tidak berubah; tanpa `aria-label`
  pengganti nama tombol, `role` tambahan, live region, atau pemindahan fokus;
  UI bahasa Inggris (D2). Test baru `tests/profile-quiz-toggles.test.ts` (8
  penjaga statis) dan entri log `docs/ROADMAP.md`. Tidak ada cek smoke baru
  (perubahan semantik; toggle hanya tampil setelah mode assessment dibuka),
  penjaga jumlah baris smoke tidak berubah. `README.md` dan `Roadmap.md` tidak
  diubah. `npm run ci` hijau penuh (1297/1297 unit = 1289 + 8; smoke lulus
  pada percobaan pertama).

- 2026-11-17: PR #117 — **Prasyarat dan unlocks di panel detail Knowledge
  Graph menjadi daftar bernama** — panel detail konsep di `/graph` sebelumnya
  merender **Prerequisites** dan **Unlocks** sebagai deretan `<span>` di dalam
  `<div className="flex flex-wrap gap-1.5">`, sehingga pembaca layar tidak tahu
  chip-chip itu satu daftar konsep dan tidak bisa melompat per item. Kini
  wadahnya `<ul aria-label="Prerequisites">` / `<ul aria-label="Unlocks">`
  dengan kelas flex-wrap yang sama, dan tiap hasil `map` langsung
  `<li key={i}>` yang membungkus chip `span` dengan kelas visual persis sama
  (biru `bg-blue-500/10 …` untuk prasyarat, hijau `bg-emerald-500/10 …` untuk
  unlocks). Tidak ada `<div>` perantara antara `<ul>` dan `<li>`; tanpa kelas
  marker baru (Tailwind preflight sudah menghapus penanda). Isi (`{prereq}`,
  `{dep}`), urutan, `key={i}`, ikon `GitBranch`/`Clock`, judul `h4` beserta
  hitungan, syarat cabang non-kosong, dan seluruh bagian panel lain tidak
  berubah; tanpa live region/fokus baru dan tanpa perubahan pemilihan
  node/ReactFlow; UI bahasa Inggris (D2). Test baru
  `tests/graph-detail-lists.test.ts` (11 penjaga statis) dan entri log
  `docs/ROADMAP.md`. Tidak ada cek smoke baru karena panel detail baru muncul
  setelah node ReactFlow diklik dan interaksi kanvas flaky di mesin bersama;
  penjaga jumlah baris smoke tidak berubah. `README.md` dan `Roadmap.md` tidak
  diubah. `npm run ci` hijau penuh (1289/1289 unit = 1278 + 11; smoke lulus
  pada percobaan pertama).

- 2026-11-17: PR #116 — **Antrean review di `/gaps` menjadi satu daftar
  bernama** — kartu **Reviews** sebelumnya merender `reviewQueue.queue.map`
  sebagai deretan `<motion.div>` di dalam `<div className="space-y-3 max-h-96
  overflow-y-auto scrollbar-hide">`, sehingga pembaca layar tidak tahu item
  itu satu daftar review dan tidak bisa melompat per item. Kini wadahnya
  `<ul aria-label="Reviews due">` dengan kelas gulir/jarak vertikal yang sama,
  dan tiap item `<motion.li>` dengan `key={i}`,
  `whileHover={{ scale: 1.01 }}`, serta seluruh kelas visual, isi (nama konsep
  via `conceptLabel`, `reviewSummary`, badge `priorityLabel`), urutan, dan
  titik prioritas ber-`aria-hidden` tetap. Tidak ada `<div>` perantara antara
  `<ul>` dan `<li>`; tanpa kelas marker baru (Tailwind preflight sudah
  menghapus penanda). Empty state **Nothing due right now** / **Nothing to
  review yet** tetap di cabangnya sendiri dan bukan item daftar, daftar
  **Snoozed reviews** tetap `<ul aria-label="Snoozed reviews">`, dan banner
  overdue, kartu angka/ringkasan shaky spots, copy, fokus, serta live region
  tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/gaps-review-list.test.ts` (8 penjaga statis) dan satu cek smoke
  memastikan daftar **Reviews due** terlihat dengan `listitem` > 0; penjaga
  jumlah baris smoke 2134 → 2142. `README.md` dan `Roadmap.md` tidak diubah;
  `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau (1278/1278 unit =
  1270 + 8; smoke lulus pada percobaan pertama).

- 2026-11-17: PR #115 — **Kartu rekomendasi di `/recommendations` menjadi
  satu daftar berurut bernama** — kartu hasil `zpd.recommendations.map`
  sebelumnya deretan `<motion.div>` langsung di dalam `role="tabpanel"`,
  sehingga pembaca layar tidak tahu kartu-kartu itu satu daftar prioritas dan
  tidak bisa melompat per item. Kini wadahnya
  `<motion.ol aria-label="Recommended concepts">` dengan
  `variants={containerVariants}` dan `className="space-y-4"` (kontrak animasi
  dan jarak vertikal dipindahkan ke daftar), dan tiap kartu `<motion.li>`
  dengan `key={rec.concept.conceptId}`, `variants={itemVariants}`,
  `whileHover={{ y: -2 }}`, serta seluruh kelas visual, isi, urutan, dan badge
  angka `{idx + 1}` tetap. Tidak ada `<div>` perantara antara `<ol>` dan
  `<li>`; tanpa kelas marker baru (Tailwind preflight sudah menghapus penanda),
  empty state **All caught up!** tetap `motion.div` di cabangnya sendiri dan
  bukan item daftar; tablist/tab/tabpanel, `AnimatePresence mode="wait"`,
  copy, dan fokus tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/recommendations-list.test.ts` (8 penjaga statis) dan satu cek smoke
  memastikan daftar **Recommended concepts** terlihat dengan `listitem` > 0;
  penjaga jumlah baris smoke 2125 → 2134. `README.md` dan `Roadmap.md` tidak
  diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau
  (1270/1270 unit = 1262 + 8; smoke lulus pada percobaan pertama).

- 2026-11-17: PR #114 — **Fokus keyboard pindah ke hasil kuis di halaman
  pelajaran** — tombol **Done** di kuis `/learn/$conceptId` menutup
  `ConceptQuiz` dan mengisi `notice`, tetapi elemen yang sedang fokus ikut
  ter-unmount sehingga fokus jatuh ke `<body>`; pengguna keyboard/pembaca layar
  harus men-Tab dari awal halaman. Kini paragraf `role="status"
  aria-live="polite"` yang sudah ada memakai `ref={noticeRef}`,
  `tabIndex={-1}`, dan `focus:outline-none` (teks, peran live region, posisi,
  kelas warna/spasi tetap), dan `finishQuiz` memindahkan fokus dengan
  `requestAnimationFrame(() => noticeRef.current?.focus())` setelah
  `setNotice(...)` + `await load()` selesai — berlaku untuk kuis lulus maupun
  gagal. `cancelQuiz` tetap kembali ke tombol **Take the quick quiz** lewat
  `quizButtonRef`; tidak ada fokus paksa saat mount, ganti learner/konsep,
  reload `load()`, atau laporan diri. `ConceptQuiz`, alur jawab/`Done`,
  `quizResultNotice`, dan copy tidak berubah; UI bahasa Inggris (D2). Test baru
  `tests/lesson-focus.test.ts` (6 penjaga statis: ref, kontrak paragraf status,
  urutan `setNotice` → `await load()` → `requestAnimationFrame` → `focus`,
  `cancelQuiz`/`selfReport`/`load`, tanpa `createServerFn`/RPC/migrasi, dan cek
  smoke setelah `closeQuiz(lesson)`). Satu cek smoke baru memastikan
  `document.activeElement` adalah `<p role="status">` berisi `passed`, bukan
  `<body>`; penjaga baris smoke 2114 → 2125. `README.md` dan `Roadmap.md` tidak
  diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau
  (1262/1262 unit = 1256 + 6; smoke baru lulus pada percobaan pertama).

- 2026-11-17: PR #112 — **Tab halaman Recommendations bisa dipakai pembaca
  layar dan keyboard** — tiga tombol tab (**Recommendations**,
  **Ready / not yet**, **Learning Path**) di `/recommendations` sebelumnya
  `<motion.button>` biasa tanpa peran tab WAI-ARIA, sehingga pembaca layar
  tidak tahu tab aktif, panel tak punya nama, dan tombol panah tidak berfungsi.
  Kini wadah `role="tablist"` + `aria-label="Recommendation views"`; tiap
  tombol `role="tab"` dengan `id="rec-tab-<id>"`, `aria-selected`, `tabIndex`
  roving, dan `aria-controls` hanya pada tab aktif; tiap panel `role="tabpanel"`,
  `id="rec-panel-<id>"`, `aria-labelledby`, `tabIndex={0}`. Helper murni
  `nextTabIndex` di `src/lib/tabs.ts` memetakan panah kiri/kanan dengan
  pembungkusan, Home/End, dan `null` untuk kunci lain; `count`/`current` rusak
  dinormalkan tanpa melempar. `onKeyDown` memindahkan seleksi dan fokus lewat
  array ref. Test baru `tests/recommendations-tabs.test.ts` (16). Smoke tidak
  menambah baris (penjaga 2114 tetap) tetapi dua pemilih tab disesuaikan dari
  role `button` ke `tab`, dan `process.exit` diganti `process.exitCode` agar
  daftar hasil smoke tidak terpotong saat gagal. `README.md` dan `Roadmap.md`
  tidak diubah; `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau
  (1240/1240 unit; dua percobaan awal gagal di smoke karena pemilih tab lama,
  lalu hijau penuh setelah pemilih diperbaiki).

- 2026-11-17: PR #111 — **Ringkasan hasil analisis di kartu "Shaky spots"
  halaman Gap Analysis** — kartu **Shaky spots** (`/gaps`) sebelumnya langsung
  menampilkan daftar panjang (atau empty state) tanpa satu kalimat yang
  merangkum keempat kartu angka di atasnya, jadi pembaca layar tidak pernah
  mendengar gambaran besarnya. Kini tepat di bawah judul **Shaky spots** dan di
  atas daftar/empty state ada satu baris tenang
  `text-sm text-muted-foreground mb-3`: `1 shaky spot: 1 fading`,
  `4 shaky spots: 1 not started, 2 still learning and 1 fading`, atau
  `3 shaky spots: 3 mix-ups`. Helper murni baru `gapSummaryLine` di
  `src/lib/gaps.ts` hanya menjumlahkan nilai yang diberikan (aturan hitung
  kartu tidak disalin), menyebut hanya jenis > 0 dengan urutan tetap
  missing → partial → forgotten → misconceptions, memakai `countLabel` untuk
  bentuk tunggal/jamak (`mix-up`/`mix-ups`; `not started`/`still learning`/
  `fading` tetap), memakai ` and ` sebelum bagian terakhir, mengembalikan
  `null` saat total 0 (empty state `No shaky spots right now — nice work!`
  tetap satu-satunya pesan), dan memperlakukan nilai negatif/NaN/non-finite/
  absen maupun masukan bukan objek sebagai 0 tanpa melempar. Halaman memanggil
  helper sekali dari panjang keempat daftar yang sama dengan kartu angka,
  tanpa tombol/animasi/live region/fokus paksa/panggilan baca-tulis tambahan,
  bahasa Inggris (D2). Test `tests/gaps.test.ts` 11 → 17: total 0/absen/bukan
  objek, tunggal/jamak, tiap jenis sendirian, kombinasi dua/tiga/empat jenis
  dengan urutan dan ` and `, `mix-up`/`mix-ups`, nilai negatif/NaN/Infinity,
  serta penjaga statis helper dipanggil tepat sekali dan dirender di bawah
  heading serta di atas empty state tanpa `createServerFn`/`graphCall`/RPC/
  migrasi. Smoke tidak berubah (penjaga 2114 tetap). `README.md` dan
  `Roadmap.md` tidak diubah (tidak ada klaim berubah, milestone tidak ditandai
  selesai); `docs/ROADMAP.md` mendapat entri log. `npm run ci` hijau
  (1240/1240 unit = 1234 + 6; dua percobaan sebelumnya gagal hanya di cek smoke
  berbeda — Sign out ter-detach dan skip-link `in main false` — saat mesin
  bersama berload ~8–10 di 4 core, lalu diulang utuh tanpa perubahan kode dan
  hijau penuh).

- 2026-11-16: PR #110 — **Ringkasan jumlah hasil pencarian di panel Today** —
  kotak **Find a concept** (PR #107) memotong daftar di 8 hasil tanpa memberi
  tahu berapa yang cocok, dan daftar `<ul>` bukan live region sehingga pembaca
  layar tidak mendengar apa pun saat pengguna mengetik. Kini tepat di bawah
  kotak ketik dan di atas daftar hasil ada satu baris tenang `role="status"`
  ber-`aria-live="polite"`: `1 concept found`, `<n> concepts found`, atau
  `<limit> of <total> concepts shown` bila daftar dipangkas. Helper murni baru
  `conceptSearchSummary` di `src/lib/concept-search.ts` mengembalikan `null`
  untuk query kosong/terlalu pendek (daftar memang tersembunyi), nol kecocokan
  (baris `No concepts match “…”` lama tetap satu-satunya pesan), dan limit
  ≤ 0/NaN/Infinity (tidak ada yang ditampilkan); id ganda dihitung sekali.
  Aturan pencocokan tidak disalin: isi `conceptSearchResults` diekstrak ke
  helper internal `rankedMatches` yang dipakai bersama lewat `resultLimit`
  yang sama, jadi hitungan yang diumumkan tidak bisa berbeda dari daftar, dan
  seluruh 16 test pencarian lama tetap lulus tanpa diubah. Panel memakai data
  yang sudah dimuat (tanpa panggilan baca/tulis, tombol, animasi, atau fokus
  paksa), baris ikut hilang saat learner berganti lewat key `search-<id>` yang
  sudah ada, dan bahasa Inggris (D2). Test `tests/concept-search.test.ts`
  16 → 25: delapan cabang helper (diam untuk kosong/pendek/nol/limit
  0/negatif/NaN/Infinity, tunggal, jamak, terpotong bawaan dan limit khusus,
  duplikat) + satu test kesepakatan ringkasan-vs-daftar untuk enam kombinasi
  query/limit + penjaga statis baris status (`role="status"`,
  `aria-live="polite"`, helper dipanggil, posisi di antara input dan daftar)
  tanpa `createServerFn`/`graphCall`/RPC/migrasi. Smoke tidak berubah
  (penjaga 2114 tetap). `docs/ROADMAP.md` mendapat entri log; `README.md` dan
  `Roadmap.md` tidak diubah (tidak ada klaim berubah, milestone tidak ditandai
  selesai). Catatan proses: sesi ini mengambil alih commit `f1f7297` yang
  sudah didorong dari worktree sesi lain tetapi belum punya PR/pembaruan
  state, memverifikasi ulang kode dan test terhadap spek, menambah pembaruan
  state ini, lalu menjalankan `npm run ci` utuh pada percobaan pertama tanpa
  perubahan kode dan hijau (typecheck, lint 0/0, 1234/1234 unit, build,
  anggaran bundel, CSP produksi, smoke Playwright + PGlite).

- 2026-11-16: PR #109 — **Tautan "Continue your last lesson" di panel Today** —
  pelajar yang sempat membuka atau mengerjakan sebuah konsep kini bisa langsung
  melanjutkannya tanpa mencari di **Learn next** atau kotak pencarian: di bawah
  bar progres/pencarian dan di atas kartu **Your week**, satu baris tenang
  berjudul **Continue your last lesson** menautkan ke `/learn/$conceptId`
  berisi nama konsep dari `conceptNameMap(current.concepts)`. Helper murni baru
  `src/lib/evidence/last-lesson.ts` (`lastLesson`) membaca log
  `learning_events`: hanya kind `study`/`quiz`/`practice`/`lesson` (`review`/
  `snooze`/`unsnooze`/`tutor` diabaikan), hanya source `app` (`/japanese`
  punya halaman sendiri), `conceptId` kosong dan `createdAt` rusak dilewati
  tanpa melempar, urutan array tidak berpengaruh, waktu seri dimenangkan
  kemunculan terakhir, dan `at` = ISO asli event. `getWeekRecap` diperluas —
  bukan server function baru — dengan `lastLesson` dari satu kali `listEvents`
  dan satu `now`; `authMiddleware`, validator
  `z.object({ learnerId: lookupId })`, dan isolasi akun tidak berubah. Baris
  disembunyikan bila konsepnya sudah tidak ada di akun, memakai `Link` biasa,
  target sentuh 40 px, focus ring yang sama, tanpa tombol/animasi/fokus
  paksa/panggilan tambahan. Test baru `tests/last-lesson.test.ts` (11) +
  penyesuaian penjaga `tests/week-recap.test.ts` dan `tests/streak.test.ts`.
  Smoke tidak berubah (penjaga 2114 tetap). `README.md` menyebut tautan ke
  pelajaran terakhir di baris fitur Today; `Roadmap.md` tidak diubah dan tidak
  ada milestone yang ditandai selesai. `npm run ci` hijau (1225/1225 unit =
  1214 + 11; percobaan pertama gagal hanya di smoke saat mesin berload ±8 dari
  sesi lain, lalu diulang utuh tanpa perubahan kode dan hijau).

- 2026-11-16: PR #108 — **Kartu penguasaan per subjek di My Profile** — pelajar
  melihat subjek mana yang sudah dikuasai dan mana yang masih perlu dikerjakan
  tanpa membuka Knowledge Graph atau Gap Analysis: di kartu **My learning**,
  setelah bar progres keseluruhan, satu baris per subjek memuat nama subjek,
  teks `"<mastered> of <total> concepts mastered"` (bentuk tunggal/jamak) dan
  bar `role="progressbar"` ber-`aria-label` subjek + `aria-valuenow`. Helper
  murni baru `src/lib/subject-mastery.ts` (`subjectMastery`) menghitung
  `{ domain, label, total, mastered, percent }` dari konsep + knowledge state
  yang **sudah** dimuat `load()` (tanpa panggilan baca/tulis, server function,
  RPC, atau migrasi baru): penguasaan dan persen memakai ulang
  `summarizeProgress` (`percentMastered`, ambang 80, clamp, NaN → 0), label
  `domainLabel`; hanya subjek fokus yang punya konsep, atau semua subjek
  ber-konsep bila tanpa fokus, urut pilihan pelajar; subjek tanpa konsep tidak
  ditampilkan, state tanpa konsep diabaikan, konsep tanpa state belum dikuasai,
  dan state learner lain dibuang lewat `learnerId` yang dioper panel. Kartu
  hanya tampil bila minimal satu baris, bahasa Inggris (D2), tanpa tautan/
  tombol/animasi. Test baru `tests/subject-mastery.test.ts` (17). Catatan
  proses: dua asersi test pertama mengira domain lain tetap ditampilkan saat
  fokus diisi; spek menetapkan hanya domain fokus, jadi helper diperbaiki
  (bukan test dilonggarkan) sebelum gerbang. `README.md` menyebut penguasaan
  per subjek di baris Progress Tracking; `Roadmap.md` tidak diubah dan tidak
  ada milestone yang ditandai selesai. `npm run ci` hijau (1214/1214 unit,
  smoke penjaga 2114 tetap).

- 2026-11-16: PR #107 — **Pencarian konsep di panel Today** — pelajar yang
  sudah tahu nama konsep kini punya kotak **Find a concept** di bawah bar
  progres Today; mencari seluruh konsep akun (nama, deskripsi, id, domain, tag,
  case-insensitive) dan tiap hasil adalah tautan biasa ke `/learn/$conceptId`
  berisi nama + label domain. Helper murni baru `src/lib/concept-search.ts`:
  `searchQuery` memangkas/merapatkan spasi dan mengosongkan query < 2 karakter;
  `conceptSearchResults` membuang id ganda, mengurutkan nama persis → nama
  mengandung → bidang lain menurut nama, dan memotong hasil (bawaan 8). Data
  memakai `allConcepts` yang sudah dimuat `load()` (tanpa RPC/server
  function/migrasi/dependensi baru), kotak hanya tampil bila akun punya konsep,
  query di-reset saat learner berganti, dan tanpa hasil muncul satu baris tenang
  `No concepts match “<query>”.` Test baru `tests/concept-search.test.ts` (16:
  pembersihan query/unicode/nilai hilang, kelima bidang, urutan, duplikat,
  limit, serta penjaga statis wiring tanpa `createServerFn`/`graphCall`/
  `db.searchConcepts`/RPC/migrasi). Catatan proses: percobaan pertama `npm run ci`
  gagal di smoke karena `key={current.learnerId}` pada komponen pencarian
  bertabrakan dengan key opsi pemilih learner (`me-sari-*`); React 19
  memperingatkan duplikat key dan editor subjek tertinggal terbuka. Key diberi
  namespace `search-<id>` lalu `npm run ci` utuh hijau (1197 unit, smoke
  2114 baris penjaga; percobaan kedua sempat flaky karena beban mesin dari sesi
  lain, bukan kode). `README.md` menyebut pencarian di baris fitur Today;
  `Roadmap.md` tidak diubah dan tidak ada milestone yang ditandai selesai.

- 2026-11-16: PR #106 — **MCP resources baca-saja (lanjutan M4)** — server
  `POST /api/mcp` kini juga melayani `resources/list` dan `resources/read`.
  `initialize` mengiklankan `capabilities: { tools: {}, resources: {} }`;
  versi protokol, `serverInfo`, `ping`, `tools/list`, `tools/call`, notifikasi
  202, dan galat lama tidak berubah. Dua bentuk URI:
  `learngraph://learner/<encodeURIComponent(id)>` (nama, mastery per konsep +
  persen + sumber lewat `masterySourceLabel`, review yang jatuh tempo saat ini
  dengan tanggal; "No concepts yet." / "Nothing due right now." dengan kalimat
  tenang) dan `learngraph://concept/<encodeURIComponent(id)>` (nama, domain,
  deskripsi, estimasi `timeEstimates`, prasyarat langsung dengan nama).
  `resources/list` learner dulu lalu konsep, masing-masing urut nama
  deterministik; params URI kosong/bukan string/>512 → `-32602`; URI tak
  dikenal atau milik akun lain → `-32002` "Resource not found: <uri>". Helper
  murni baru `src/lib/mcp/resources.ts` (encode/decode + Markdown, memakai
  ulang `conceptNameMap`/`conceptLabel`/`humanizeConceptId`) dan
  `src/lib/mcp/tools.ts` membaca hanya lewat `graphForOwner(owner)` API key
  (`listLearnerProfiles`, `listConcepts`, `getLearnerKnowledgeStates`,
  `getPrerequisites`) — tanpa dependensi, tabel/kolom, RPC, server function,
  atau migrasi baru; route tidak menambah autentikasi/rate limit. Test baru
  `tests/mcp-resources.test.ts` (24, murni) + 5 test PGlite di
  `tests/mcp-api.test.ts` (resources/list hanya akun sendiri, mastery & review
  jatuh tempo, prasyarat bernama, URI akun lain → `-32002`, jumlah baris graph
  tetap); smoke tidak berubah (penjaga 2114 tetap). `README.md` dan kalimat
  klaim M4 di `Roadmap.md` menyebut resources; milestone M4 tetap tidak
  ditandai selesai. Unit 1181/1181. `npm run ci` hijau (percobaan kedua setelah
  smoke flaky karena load mesin ~7 di 4 core; tanpa perubahan kode).

- 2026-11-16: PR #105 — **Streak harian di kartu "Your week"** — pelajar melihat
  berapa hari berturut-turut mereka belajar ("5-day streak"), dengan ajakan
  "study today to keep it going" bila hari ini belum ada aktivitas tetapi streak
  masih hidup dari kemarin. Helper murni `src/lib/evidence/streak.ts`
  (`learningStreak`/`streakLine`): hari kalender UTC, hanya kind
  `quiz`/`study`/`review`/`practice`/`lesson` (`snooze`/`unsnooze`/`tutor`
  diabaikan), timestamp rusak/masa depan diabaikan tanpa melempar, satu hari
  dihitung sekali walau banyak event dan urutan array tidak berpengaruh, hari
  ini jadi jangkar atau kemarin dengan `activeToday: false`, celah sehari penuh
  memutus streak. `getWeekRecap` diperluas (bukan fungsi baru) dengan satu kali
  `listEvents` dan satu `now` untuk `weekRecap` + `learningStreak`; validator
  `{ learnerId: lookupId }` dan isolasi akun tidak berubah. Kartu "Your week"
  merender baris streak setelah baris ringkas, teks biasa tanpa tombol, copy
  kosong lama tetap bila belum ada streak/aktivitas. Test baru
  `tests/streak.test.ts` (18) + penyesuaian penjaga `tests/week-recap.test.ts`;
  smoke tidak berubah (penjaga 2114 tetap). `docs/ROADMAP.md` mendapat entri
  log; `Roadmap.md` tidak diubah (tidak ada klaim berubah, milestone tidak
  ditandai selesai). `npm run ci` hijau.

- 2026-11-16: PR #104 — **Kartu rekap mingguan "Your week" di Today** — pelajar
  melihat aktivitas tujuh hari terakhir tanpa membuka halaman lain: review
  selesai, kuis lulus, dan konsep baru. Helper murni
  `src/lib/evidence/week.ts` (`weekRecap`/`weekRecapLines`): jendela inklusif
  dua sisi (tepat 7 hari lalu sampai sekarang), timestamp rusak/masa depan
  diabaikan tanpa melempar, konsep baru hanya bila event pertamanya (kind apa
  pun) jatuh di jendela, urutan array tidak berpengaruh, bentuk tunggal/jamak
  benar dan baris nol tidak ditampilkan. Server function `getWeekRecap` (pola
  `getLearningStats`: `authMiddleware`, validator `{ learnerId: lookupId }`,
  `listEvents` terikat `context.userId`) — tanpa RPC/tabel/migrasi baru. Kartu
  `<section aria-labelledby>` **Your week** di bawah bar progres Today, dimuat
  dalam `Promise.all` milik `load()` sehingga berganti bersama learner, dengan
  copy tenang saat belum ada aktivitas. Test baru `tests/week-recap.test.ts`
  (18) + satu cek smoke (setelah kuis lulus, "Your week" memuat baris
  "quizzes passed"); penjaga jumlah baris smoke 2103 → 2114.
  `docs/ROADMAP.md` mendapat entri log; `Roadmap.md` tidak diubah (tidak ada
  klaim berubah, milestone tidak ditandai selesai). `npm run ci` hijau.

- 2026-11-16: PR #103 — **Server MCP baca-saja (M4)** — `POST /api/mcp`
  berbicara JSON-RPC 2.0 "Streamable HTTP" sebagai `application/json`
  (`cache-control: no-store`, `GET` 405 + `Allow: POST`, tanpa SSE) memakai
  API key `lg_…` yang sudah ada lewat `authenticateApiRequest`; protokol murni
  `src/lib/mcp/protocol.ts` (initialize `2025-06-18`/`2025-03-26`, versi asing
  → terbaru, ping, notifikasi 202 tanpa body, `tools/list` dua alat, dan
  `tools/call` dengan galat `-32602`/`-32601`/`-32700`/`-32600`; batch
  ditolak). `src/lib/mcp/tools.ts` memakai ulang `learnersPayload`/
  `contextPayload` yang diekstrak dari `src/lib/api/v1.ts` sehingga REST tak
  berubah dan MCP tak bisa berbeda; galat domain (learner/konsep tidak ada)
  menjadi hasil `isError` alat. Route `src/routes/api/mcp.ts` + dynamic import
  server-only; tanpa dependensi/migrasi/RPC. Test baru: `tests/mcp-protocol.test.ts`
  (19, cabang protokol + penjaga wiring) dan `tests/mcp-api.test.ts` (9, handler
  di PGlite: 401 tanpa key, key dicabut seketika, isolasi akun, bentuk REST,
  brief default, 405, tabel tak berubah); smoke menambah cek MCP memakai key
  yang sama (initialize + serverInfo.name, tools/list, tools/call brief,
  tanpa key 401, GET 405). Penjaga jumlah baris smoke di
  `tests/skip-link.test.ts` diperbarui 2057 → 2103 karena smoke bertambah.
  `Roadmap.md` (bagian "Server MCP" selesai; milestone M4 tetap tidak
  ditandai selesai), `README.md`, dan entri log `docs/ROADMAP.md` diperbarui.
  `npm run ci` hijau.

- 2026-11-16: **Kebijakan loop diperbaiki** — PR **test-only dilarang**;
  sesi #55–#101 sempat menghasilkan puluhan PR "test: kunci …" setelah
  backlog roadmap habis. Tes kini hanya menyertai fitur/perbaikan, dan
  "Tugas berikutnya" wajib fitur/roadmap/poles. Tugas pertama dengan
  kebijakan baru: server MCP (M4).


- 2026-11-16: PR #101 — test: test unit langsung komponen
  `src/components/SkipLink.tsx` — tautan "Skip to content" (WCAG 2.4.1) anak
  pertama `<body>` (7 test di `tests/skip-link.test.ts`, node:test murni,
  transpilasi `.tsx` in-memory + `react-dom/server`
  `createElement`/`renderToStaticMarkup`, `document` tiruan per test yang
  dipulihkan di `finally`; tanpa PGlite/Playwright), komponen tidak diubah.
  Dikunci: markup tepat satu `<a href="#main">` berteks persis `Skip to
  content`, kelas `sr-only` lalu `focus:not-sr-only` (+ `focus:fixed`), tanpa
  `target`/`role`/`tabIndex`/`onKeyDown` di markup maupun props elemen (props
  hanya `href`/`onClick`/`className`/`children`). Handler diambil dari
  `SkipLink().props.onClick` (React 19 mengembalikan elemen): tanpa `<main>` →
  hanya `querySelector('main')`, `preventDefault` 0, tanpa
  `setAttribute`/`focus`/`scrollIntoView`; `<main>` tanpa `tabindex` → urutan
  persis `querySelector` → `preventDefault` → `hasAttribute('tabindex')` →
  `setAttribute('tabindex','-1')` → `focus()` →
  `scrollIntoView({ block: 'start' })`; `<main>` ber-`tabindex` `'0'`/`'-1'` →
  `setAttribute` tidak dipanggil, tetap fokus+scroll. Penjaga statis:
  `SkipLink.tsx` tepat satu impor `import type { MouseEvent } from 'react';`,
  tanpa `require`/hook/router/DB/`fetch`/`localStorage`, satu `<a>`, modul
  mengekspor tepat `['SkipLink']`; `__root.tsx` mengimpor dari
  `@/components/SkipLink` dan baris tepat setelah `<body …>` adalah
  `<SkipLink />` (sekali) sebelum `ThemeProvider`/`RouteAnnouncer`, jumlah
  baris 90; `scripts/smoke.mjs` tetap memuat cek
  `a11y: "Skip to content" is the first Tab stop`, `Tab`/`Enter`, jumlah baris
  2057 (dihitung `trimEnd().split('\n')` karena berkas ber-trailing newline).
  Catatan proses: `node_modules` belum ada di worktree sehingga `npm ci` lebih
  dulu; probe render + tiga cabang handler lebih dulu mengonfirmasi markup,
  urutan panggilan, dan props berisi tepat empat kunci; satu run `node --test`
  langsung hijau setelah menghapus impor `pathToFileURL` yang tak terpakai
  (lint 0/0); test menjadi 7 (spesifikasi menulis ± 4–6) dan itu yang dicatat;
  typecheck/lint 0/0 dan `npm run ci` utuh hijau pada percobaan pertama
  (load ± 2), termasuk cek smoke `a11y: "Skip to content" is the first Tab
  stop … in main true`. Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/
  dependensi dan tanpa perubahan `docs/ROADMAP.md` (tidak ada baris backlog
  tersentuh). `npm run ci` hijau (install, typecheck, lint 0/0, 1085/1085 unit
  = 1078 + 7, build, anggaran bundel, CSP build produksi, smoke Playwright
  dan PGlite).

- 2026-11-16: PR #100 — test: test unit langsung komponen
  `src/components/SubjectChoices.tsx` (7 test di `tests/subject-choices.test.ts`,
  node:test murni, `react-dom/server` `createElement`/`renderToStaticMarkup`,
  tanpa PGlite/DOM/Playwright), komponen tidak diubah. Catatan pendekatan: Node
  tidak bisa mengimpor `.tsx` langsung (type stripping tidak mengubah JSX), jadi
  test mentranspilasi berkas asli in-memory dengan `ts.transpileModule`
  (`jsx: ReactJSX`) lalu mengimpornya dari `data:` URL; alias
  `@/lib/onboarding` dan `react/jsx-runtime` ditulis ulang ke URL absolut
  (`import.meta.resolve`/`pathToFileURL`). Dikunci: tiga domain (`mathematics`
  6, `computer-science` 1, `art_history` 0) + `chosen=['computer-science']` →
  tepat tiga `<label>` berurutan, teks persis `Mathematics6 concepts`/
  `Computer science1 concept`/`Art history0 concepts`, hitungan `6 concepts`/
  `1 concept`/`0 concepts`, `type="checkbox"` di semua, dan `checked=""` hanya
  di `computer-science` — **catatan probe: React SSR menulis atribut boolean
  sebagai `checked=""`/`disabled=""`, bukan `checked`/`disabled` telanjang
  seperti tertulis di spesifikasi tugas**. `chosen` kosong/asing → tanpa
  `checked`; duplikat `['alpha','alpha','not-a-domain']` tidak menggandakan
  label; `domains: []` → markup persis
  `<div class="mt-2 flex flex-wrap gap-2"></div>` tanpa `<label>`; `disabled`
  absen/`false` → tanpa atribut, `true` → `disabled=""` di semua checkbox;
  `onToggle` tidak dipanggil saat render server. Escaping: domain `<b>x</b>`
  → `&lt;b&gt;x&lt;/b&gt;` (tanpa `<b>` mentah), `a&b` → `A&amp;b`,
  `computer-science` → `Computer science`, `art_history` → `Art history`,
  `_music_` → `Music`, domain kosong → teks label kosong + hitungan. Penjaga
  statis: `SubjectChoices.tsx` tepat satu impor
  `import { domainLabel } from '@/lib/onboarding';`, tanpa `require`, tanpa
  hook/router/DB/`fetch`, tepat satu `<input`/`<label>`, dan
  `onChange={(e) => onToggle(domain, e.target.checked)}`; `Onboarding.tsx` dan
  `FocusEditor.tsx` sama-sama mengimpor `SubjectChoices` dari
  `@/components/SubjectChoices` (Onboarding tanpa `disabled`, FocusEditor
  `disabled={saving}`); anchor lima judul lama tetap utuh + jumlah baris
  `tests/onboarding.test.ts` **280** (spesifikasi menulis 281; berkas
  ber-trailing newline sehingga `trimEnd().split('\n').length` = 280 —
  catatan probe). Catatan proses: `node_modules` belum ada di worktree sehingga
  `npm ci` lebih dulu; probe render lebih dulu mengonfirmasi seluruh markup
  termasuk `checked=""`/`disabled=""`; satu run `node --test` langsung hijau;
  typecheck/lint 0/0 dan `npm run ci` utuh hijau pada percobaan pertama.
  Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi dan tanpa
  perubahan `docs/ROADMAP.md` (tidak ada baris backlog tersentuh, pola
  PR #77/#78/#90/#92–#99). `npm run ci` hijau (install, typecheck, lint 0/0,
  1085/1085 unit = 1078 + 7, build, anggaran bundel, CSP build produksi,
  smoke Playwright + PGlite).

- 2026-11-16: PR #99 — test: test unit langsung penjaga CSP
  `src/lib/zod-config.ts` (6 test di `tests/zod-config.test.ts`, node:test
  murni, modul **tidak diubah**). Zod meng-cache `jitless` per proses, jadi
  tiap keadaan `window` diperiksa di proses anak baru lewat
  `spawnSync(process.execPath, ['--experimental-strip-types',
  '--input-type=module', '-e', skrip])`; skrip mengimpor
  `pathToFileURL(<src/lib/zod-config.ts>).href`, mencetak JSON
  `{ before, after }` dari `z.core.globalConfig.jitless`, dan test memastikan
  exit code 0 + stderr kosong (`JSON.stringify` membuang `undefined`, jadi
  kunci yang hilang berarti "belum dikonfigurasi"). Dikunci: `before` selalu
  `undefined` di tiap proses (Zod segar); tanpa `window` dan setelah
  `delete globalThis.window` → `after` tetap `undefined` (`z.config` tidak
  dipanggil); `window = {}` → `after === true`; rough edge `null`, `0`, dan
  `''` juga `true` karena guard memakai `typeof`, bukan truthiness. Penjaga
  statis: modul hanya `import { z } from 'zod';`, tanpa `require`, tanpa
  ekspor, dan guard persis
  `if (typeof window !== 'undefined') z.config({ jitless: true });` dengan
  tepat satu panggilan `z.config`; `src/router.tsx` menaruh komentar
  `// First: configures Zod before any route module builds a schema.` lalu
  `import './lib/zod-config';` sebagai dua baris pertama/impor pertama,
  sebelum `@tanstack/react-router` dan `routeTree.gen`; scan rekursif `src/`
  membuktikan hanya router yang mengimpor `zod-config` (pencocokan string
  ber-kutip). Anchor tetap utuh: `tests/security-headers.test.ts` 136 baris
  dan `tests/check-csp.test.ts` 263 baris (dihitung dengan
  `split('\n').length`). Catatan proses: `node_modules` belum ada di worktree
  sehingga `npm ci` dijalankan lebih dulu; probe lima keadaan `window` sebelum
  menulis test mengonfirmasi seluruh cabang dan rough edge, termasuk bahwa
  `null`/`0`/`''` memang mengaktifkan `jitless`. Tanpa perubahan
  aplikasi/perilaku/skema/RPC/migrasi/dependensi dan tanpa perubahan
  `docs/ROADMAP.md` (tidak ada baris backlog tersentuh, pola PR
  #77/#78/#90/#92–#98). `npm run ci` hijau (install, typecheck, lint 0/0,
  1078/1078 unit = 1072 + 6, build, anggaran bundel, CSP build produksi,
  smoke Playwright + PGlite).

- 2026-11-16: PR #98 — test: test unit langsung nilai default context data &
  tema `src/lib/db-context.ts` + `src/lib/theme-context.ts` (7 test di
  `tests/context-defaults-direct.test.ts`, node:test murni, impor modul
  langsung + `react-dom/server` `createElement`/`useContext`/
  `renderToStaticMarkup` tanpa PGlite/DOM), kedua modul tidak diubah;
  `tests/provider-split.test.ts` (5 `it`, **71** baris — catatan probe:
  spesifikasi tugas menulis 68, berkas aktual 71) dan
  `tests/theme-script.test.ts` (12 `it`) tetap utuh (dirujuk penjaga statis,
  asersinya tidak dipindah). Dikunci: `DBContext` default tepat empat kunci
  `db`/`isLoading`/`error`/`isReady` dengan `null`/`true`/`null`/`false`
  (`db` dan `error` persis `null`, bukan `Error`); `ThemeContext` default
  tepat tiga kunci, `theme 'system'`, `resolvedTheme 'light'`, dan `setTheme`
  fungsi no-op yang mengembalikan `undefined` untuk `'dark'`/`'light'`/
  `'system'` tanpa melempar (dibaca langsung, bukan lewat JSON). Provider
  menimpa default tanpa salinan: `DBContext.Provider` mengembalikan objek
  custom yang identik (termasuk `db` tiruan, `isLoading` false, `error`
  `Error` asli, `isReady` true); `ThemeContext.Provider` mengembalikan objek
  custom identik dan `setTheme`-nya memanggil tiruan (`'light'` tercatat),
  bukan no-op default. Penjaga statis: `db-context.ts` hanya dua impor
  (`createContext` dari `react` + `import type RemoteGraphDB` dari
  `@/lib/graph/methods`), tanpa `require`, mengekspor `DBContextValue` lalu
  `DBContext`; `theme-context.ts` hanya impor `createContext`, mengekspor
  `Theme`/`ThemeContextValue`/`ThemeContext` berurutan; `DBProvider.tsx`
  mengimpor `DBContext`+tipe dari `@/lib/db-context` dan mengoper
  `{ db, isLoading, error, isReady: !!db && !isLoading }` lewat
  `<DBContext.Provider value={value}>`; `ThemeProvider.tsx` mengoper
  `{ theme, resolvedTheme, setTheme }`; `theme.tsx` masih
  `return useContext(ThemeContext)`; `DBContext.tsx` mengimpor `DBContext`
  dari `@/lib/db-context` dan tetap mengekspor kedelapan hook. Catatan
  proses: `node_modules` belum ada di worktree sehingga `npm ci` lebih dulu;
  probe React server lebih dulu mengonfirmasi seluruh nilai/cabang; satu
  asersi draf `value.error instanceof Error` ditolak typecheck
  (TS2358 karena `Error | null`) dan dihapus — `error === null` sudah
  membuktikan bukan `Error`; satu regex draf `isReady,` salah karena kode
  aktual `isReady: !!db && !isLoading,` dan diperbaiki sebelum gerbang;
  prettier merapikan format. Tanpa perubahan aplikasi/perilaku/skema/RPC/
  migrasi/dependensi dan tanpa perubahan `docs/ROADMAP.md` (tidak ada baris
  backlog tersentuh, pola PR #77/#78/#90/#92–#97). `npm run ci` hijau
  (install, typecheck, lint 0/0, 1072/1072 unit = 1065 + 7, build, anggaran
  bundel, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-16: PR #97 — test: test unit langsung judul tab & label halaman
  `src/lib/page-titles.ts` — `APP_NAME`/`PAGE_LABELS`/`pageTitle`/
  `titleForPath`/`pageHead`/`NOT_FOUND_TITLE`/`ERROR_TITLE`/
  `navigationAnnouncement` (18 test di `tests/page-titles-direct.test.ts`,
  node:test murni, impor modul langsung, tanpa PGlite/DOM), modul tidak
  diubah; `tests/page-titles.test.ts` (86 baris, tujuh `it`) tetap utuh
  (judul-judul lamanya dirujuk penjaga statis, bukan dipindah). Dikunci:
  `APP_NAME`/`NOT_FOUND_TITLE`/`ERROR_TITLE` persis; `PAGE_LABELS` **frozen**
  dengan **26** kunci berurutan — **catatan probe: spesifikasi tugas menulis
  25, kode aktual 26** (21 href menu + lima halaman ekstra; 21+5=26) —
  salinan eksplisit peta kunci → label termasuk `/japanese` → `Bahasa
  Jepang`, `/learn/$conceptId` → `Lesson`, `/` → `Dashboard`; tiap label
  non-kosong, ter-trim, dan sama dengan label menu untuk href menu.
  `pageTitle` — `'<label> · LearnGraph'`; kosong/`null`/`undefined`/
  whitespace → `LearnGraph`; `\s+` di-collapse dan di-trim (tab, NBSP
  `\u00a0`, baris baru, campuran); rough edge karakter kontrol
  non-whitespace tidak dibuang (`'A\u0000B\u202eC'` utuh; label
  `'\u0000'` tetap menghasilkan `'\u0000 · LearnGraph'`).
  `titleForPath` — href menu dikenal; trailing slash dibuang bila panjang
  > 1 (`/gaps/`, `/gaps//`, `/gaps///`, `/about//`, `/sign-in/`; rough edge
  `//`/`///` → path `''` → `LearnGraph`); query/hash/case/kurang garis
  miring (`/gaps?x=1`, `/gaps#x`, `/GAPS`, `gaps`, `/gaps /`) →
  `LearnGraph`; rute parameter satu segmen (`/learn/fractions`, literal
  `/learn/$conceptId`, `/learn/x/`, `/learn/$conceptId/` → `Lesson ·
  LearnGraph`; `/learn/`, `/learn//`, `/learn/a/b` → `LearnGraph`); kunci
  prototipe aman (`toString`, `/toString`, `/hasOwnProperty`, `__proto__`,
  `/__proto__`, `constructor`, `/constructor`, `''`) → `LearnGraph`.
  `pageHead('/gaps')`/`pageHead('/profile')` persis bentuk `{ meta: [{ title
  }] }`, path tak dikenal → `LearnGraph`; `navigationAnnouncement`
  delegasi ke `titleForPath` (`/gaps`, `/`, `/learn/x`, `/nope`). Penjaga
  statis: `page-titles.ts` tepat satu impor
  `import { NAV_SECTIONS } from './navigation.ts';`, tanpa `require`, dan
  mengekspor tepat delapan nama berurutan; `RouteAnnouncer.tsx` mengimpor
  `navigationAnnouncement` dari `@/lib/page-titles` dan memanggil
  `navigationAnnouncement(pathname)`; `src/routes/gaps.tsx` memakai
  `head: () => pageHead('/gaps')`; anchor tujuh judul `it` + jumlah baris
  86 `tests/page-titles.test.ts` tetap utuh. Catatan proses: `node_modules`
  belum ada di worktree sehingga `npm ci` lebih dulu (probe modul sendiri
  bisa tanpa `node_modules` karena `page-titles.ts` hanya mengimpor
  `navigation.ts` tanpa dependensi eksternal); probe menemukan 26 kunci
  (bukan 25) dan itu yang dikunci; prettier merapikan format; typecheck/
  lint 0/0 dan `npm run ci` utuh hijau pada percobaan pertama (install,
  typecheck, lint 0/0, 1065/1065 unit = 1047 + 18, build, anggaran bundel,
  CSP build produksi, smoke Playwright + PGlite). Tanpa perubahan
  aplikasi/perilaku/skema/RPC/migrasi/dependensi dan tanpa perubahan
  `docs/ROADMAP.md` (tidak ada baris backlog yang tersentuh, pola
  PR #77/#78/#90/#92–#96).

- 2026-11-16: PR #96 — test: test unit langsung gerbang akses lokal
  `src/lib/auth/local-access.ts` — `LOCAL_OWNER_ID`/`permitsLocalUser`
  (16 test di `tests/local-access.test.ts`, node:test murni, impor modul
  langsung, tanpa PGlite/DOM; `Request`/`URL`/`Headers` global Node 26 cukup),
  modul tidak diubah; `tests/japanese.test.ts` (66 baris) tetap utuh (satu
  judul test-nya dirujuk penjaga statis, bukan dipindah — catatan probe: test
  lama itu tidak pernah menyebut `LOCAL_OWNER_ID`, hanya `permitsLocalUser`).
  Dikunci: `LOCAL_OWNER_ID === 'local-japanese-owner'`. Configured origin —
  `undefined`/`''` → false (opt-in); malformed (`'not a url'`, `'http://'`,
  `'::::'`) → false lewat catch; `https` ditolak walau request juga https;
  `localhost`/`::1`/`127.0.0.2`/`0.0.0.0` ditolak; port bebas asal kedua sisi
  setuju (4321); path/query/trailing slash/userinfo pada configured origin
  diabaikan (hanya `origin` dibandingkan, rough edge); port default 80 dan
  kapitalisasi skema dinormalkan `URL`. Request origin — wajib sama persis
  (https/localhost/`::1`/port lain/`127.0.0.2` → false); path, query, hash,
  trailing slash diabaikan. URL request rusak (objek duck-typed karena
  `new Request` menolak URL invalid) dan header yang melempar → false lewat
  `try`/`catch`. Empat header proxy `forwarded`/`x-forwarded-host`/
  `x-forwarded-for`/`x-forwarded-proto` ditolak walau nilainya `''` dan
  pencarian case-insensitive (`Forwarded`). Header `origin`: sama → true,
  beda (termasuk trailing slash/kapitalisasi) → false, absen → true, string
  kosong → true (rough edge `if (origin && …)`). `sec-fetch-site`:
  `same-origin`/`none`/absen/`''` → true; `same-site`/`cross-site`/
  `SAME-ORIGIN` → false. Kombinasi: origin benar + `cross-site` → false,
  forwarded + header lain bersih → false, dan kombinasi bersih → true.
  Penjaga statis: `local-access.ts` tanpa impor/`require` dan mengekspor tepat
  `LOCAL_OWNER_ID`+`permitsLocalUser` (urut); `account.ts` mere-ekspor
  `LOCAL_OWNER_ID` dari `./auth/local-access.ts`; `verify.server.ts` mengimpor
  dan memanggil `permitsLocalUser(request, process.env.JAPANESE_LOCAL_ORIGIN)`;
  `api/japanese-backup.ts` memakai impor dinamis + guard yang sama; dan
  `DeleteAccount.tsx` membandingkan `user.id === LOCAL_OWNER_ID`; anchor judul
  test lama + jumlah baris 66 tetap utuh. Catatan proses: `node_modules` belum
  ada di worktree sehingga `npm ci` lebih dulu; satu asersi draf "port bebas"
  salah memakai configured origin tanpa port (origin `:1` ≠ `:80`) dan
  diperbaiki sebelum gerbang; prettier merapikan format; typecheck/lint 0/0
  dan `npm run ci` utuh hijau pada percobaan pertama. Tanpa perubahan
  aplikasi/perilaku/skema/RPC/migrasi/dependensi dan tanpa perubahan
  `docs/ROADMAP.md` (tidak ada baris backlog yang tersentuh, pola
  PR #77/#78/#90). `npm run ci` hijau (install, typecheck, lint 0/0,
  1047/1047 unit = 1031 + 16, build, anggaran bundel, CSP build produksi,
  smoke Playwright + PGlite).

- 2026-11-16: PR #95 — test: test unit langsung sapaan & tautan pintasan
  dashboard `src/lib/dashboard.ts` (13 test di `tests/dashboard-direct.test.ts`,
  node:test murni, impor modul langsung, tanpa PGlite/DOM), modul tidak
  diubah; `tests/dashboard.test.ts` (48 baris) tetap utuh (lima judul `it`
  lamanya dirujuk penjaga statis, bukan dipindah). Dikunci: `LEARNER_SHORTCUTS`
  — tepat empat tautan dengan urutan href persis `/recommendations`/`/gaps`/
  `/graph`/`/profile` beserta label dan description persis (salinan eksplisit
  `Recommendations`/`Gap Analysis`/`Knowledge Graph`/`My Profile`);
  `MANAGE_LINKS` — tepat lima dengan urutan href persis `/admin/learners`/
  `/admin/concepts`/`/admin/prerequisites`/`/admin/states`/`/data-entry`
  beserta label (`Learners`/`Concepts`/`Prerequisites`/`Knowledge States`/
  `Data Entry Guide`) dan description persis; tiap label/description non-kosong
  ter-trim; partisi learner tanpa `/admin*` dan `/data-entry`, manage hanya
  `/admin*`+`/data-entry`, gabungan sembilan href unik. `greetingName` —
  kata pertama nama dengan spasi liar di-collapse (`'  Muhammad   Lazuardi '`
  → `Muhammad`), fallback local-part email (`ardhy.ui@example.test` →
  `ardhy.ui`; plus-addressing `first.last+tag` utuh, spasi local-part
  di-trim, tanpa `@` tetap utuh `no-at-mark`), `null`/`undefined`/objek
  kosong/nama dan email kosong → `null`; karakter Cc/Cf dibuang dari nama
  maupun email sebelum split (`'S\u0000a\u202eri Smoke'` → `Sari`, ZWSP
  `'A\u200bri Budi'` → `Ari`); nama hanya kontrol (`'\u0007\u202e'`) →
  jatuh ke email yang juga dibersihkan (`'bo\u0000b@x.test'` → `bob`);
  rough edge hasil probe: tab adalah Cc sehingga dihapus **sebelum**
  `split(/\s+/)` — `'Sari\tSmoke'` → `'SariSmoke'` (kata menyatu, bukan
  terpisah; hanya spasi Zs yang memisah); batas `MAX_NAME` 40 per code
  point: tepat 40 utuh (`'a'×40`; juga 38a+😀😀 dan 39a+😀 di tepi batas),
  41 → 40 code point + `…` (`'a'×41` → panjang 41; 39a+😀😀 → 39a+😀+`…`
  = 41 cp / 42 unit UTF-16). `dashboardHeading` — `Hi, <nama>` bila
  non-null, persis `Your learning today` bila null. Penjaga statis:
  `dashboard.ts` tanpa impor/`require` dan mengekspor tepat
  `DashboardLink`/`LEARNER_SHORTCUTS`/`MANAGE_LINKS`/`greetingName`/
  `dashboardHeading` (urut); `src/routes/index.tsx` mengimpor ketiganya
  dari `@/lib/dashboard` dan merender `{dashboardHeading(user)}`/
  `LEARNER_SHORTCUTS.map`/`MANAGE_LINKS.map`; tujuh string description
  (literal ter-kutip penuh, diprobe unik ke `dashboard.ts` —
  `'Learner profiles'`/`'Concept nodes'` dikecualikan karena punya
  kecocokan sah di `navigation.ts`/`combined-graph.tsx`) tidak disalin di
  `src/` lain (scan rekursif); anchor lima judul `it` + jumlah baris 48
  `tests/dashboard.test.ts` tetap utuh. Catatan proses: `node_modules`
  belum ada di worktree sehingga `npm ci` lebih dulu; probe modul
  mengonfirmasi seluruh cabang sebelum menulis test (tab-dihapus-bukan-
  pemisah ditemukan di probe; satu typo literal penjaga
  `{dashboardHeading(user)}}` terkoreksi sebelum gerbang); prettier tidak
  mengubah format; run gerbang pertama gagal hanya di satu cek smoke
  (hydration `details open=""`) saat beban mesin bersama load ±6 di 4 core
  dengan log `Failed to fetch`/`AbortError` — pola flaky PR #84/#91;
  setelah load turun (±1,6) `npm run ci` utuh diulang tanpa perubahan
  kode dan hijau penuh. Sesi ini mengambil alih branch `test/dashboard-direct`
  lewat branch lokal `test/dashboard-direct-takeover` (tanpa mengubah file
  test), melengkapi state, lalu menjalankan ulang `npm run ci` utuh hijau
  pada percobaan pertama (load ±0,5). Tanpa perubahan aplikasi/perilaku/skema/RPC/
  migrasi/dependensi dan tanpa perubahan `docs/ROADMAP.md` (tidak ada
  baris backlog yang tersentuh, pola PR #77/#78/#90/#92/#93/#94).
  `npm run ci` hijau (install, typecheck, lint 0/0, 1031/1031 unit =
  1018 + 13, build, anggaran bundel, CSP build produksi, smoke Playwright
  + PGlite).

- 2026-11-16: PR #94 — test: test unit langsung data & helper navigasi utama
  `src/lib/navigation.ts` (15 test di `tests/navigation-direct.test.ts`,
  node:test murni, impor modul langsung, tanpa PGlite/DOM), modul tidak
  diubah; `tests/navigation.test.ts` (63 baris) tetap utuh (lima judul `it`
  lamanya dirujuk penjaga statis, bukan dipindah). Dikunci: `NAV_SECTIONS` —
  tepat empat section dengan id/urutan persis `learn`/`explore`/`manage`/
  `developer`, title persis `Learn`/`Explore`/`Manage data`/
  `Developer tools`, `collapsible` false/false/true/true, jumlah item
  6/4/9/2; daftar 21 href persis (salinan eksplisit per grup) unik; tiap
  item label/description non-kosong ter-trim dan `icon` anggota union 20
  nilai (salinan eksplisit); `/japanese` di grup Learn berlabel
  `Bahasa Jepang` ber-deskripsi `Jalur N5 sampai N1 dan latihan` (D2);
  partisi learn+explore tanpa `/admin*`/`/tests`/`/status`/`/data-entry`,
  manage hanya `/admin*`+`/data-entry`, developer hanya `/status`+`/tests`,
  section pertama `learn` dan item pertamanya `/`. `isNavItemActive` — `/`
  hanya exact (`/` true, `/gaps`/`//` false); href lain exact true, prefix
  segmen true (`/admin/learners` vs `/admin/learners/x`), prefix kata lain
  false (`/graph` vs `/graphs`); rough edge trailing slash: `/graph/` →
  true (memenuhi prefix `${href}/`) dan `/gaps/` → true. `sectionHasActive`
  — tiap section di halaman miliknya (learn `/`/`/graph`, explore
  `/about`, manage `/admin/concepts`/`/data-entry`, developer
  `/status`/`/tests`) dan false di halaman lain. `isSectionOpen` — section
  non-collapsible selalu true walau `saved` false; collapsible: halaman di
  dalamnya selalu true walau `saved` false, `saved` true → true walau di
  halaman lain, tanpa `saved` (termasuk `{ manage: undefined }`) → false
  (`?? false`), kunci mandiri (`developer:false`+`manage:true` → false).
  `NAV_STORAGE_KEY === 'learngraph:nav-open'`. `parseNavOpenState` —
  `null`/`undefined`/`''`/bukan JSON (`'not json'`)/array (`'[true]'`)/
  `'null'`/number/string JSON (`'42'`, `'"x"'`)/boolean JSON (`'true'`)/
  `'{}'` → `{}`; hanya boolean section collapsible yang diambil
  (`{"manage":true,"developer":false}` utuh); boolean untuk section
  non-collapsible (`learn`/`explore`) dan kunci asing diabaikan; nilai
  non-boolean per kunci (`"yes"`, 1, null) dibuang tanpa menggugurkan
  kunci lain; rough edge kunci duplikat JSON last-wins
  (`{"manage":true,"manage":false}` → `{manage:false}`). Penjaga statis:
  `navigation.ts` tanpa impor/`require` dan mengekspor tepat enam helper
  runtime + empat tipe (urut persis); `Sidebar.tsx` mengimpor keenam nama
  itu dari `@/lib/navigation`, memakai
  `window.localStorage.getItem(NAV_STORAGE_KEY)` dan
  `window.localStorage.setItem(NAV_STORAGE_KEY, JSON.stringify(next))`
  serta `isSectionOpen(section, pathname, savedOpen)`; `page-titles.ts`
  mengimpor `NAV_SECTIONS` dari `./navigation.ts` dan membangun peta judul
  lewat `NAV_SECTIONS.flatMap((s) => s.items.map((i) => [i.href, i.label]))`;
  lima string description (`'Your plan for today'`, `'What to learn next'`,
  `'Draft a course with AI'`, `'Run engine checks'`, `'Quick add forms'`)
  tidak disalin di `src/` lain (scan rekursif; probe lebih dulu — hindari
  `'See how concepts connect'` yang melekat di `dashboard.ts` serta label
  `'Functional Tests'`/`'Manage data'`/`'Bahasa Jepang'` yang punya
  kecocokan sah di rute); anchor lima judul `it` + jumlah baris 63
  `tests/navigation.test.ts` tetap utuh. Catatan proses: `node_modules`
  belum ada di worktree sehingga `npm ci` lebih dulu; probe modul
  mengonfirmasi seluruh cabang sebelum menulis test (trailing slash dan
  duplikat kunci ditemukan di probe); prettier merapikan format;
  typecheck/lint 0/0. Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/
  dependensi dan tanpa perubahan `docs/ROADMAP.md` (tidak ada baris backlog
  yang tersentuh, pola PR #77/#78/#90/#92/#93). `npm run ci` hijau
  (install, typecheck, lint 0/0, 1018/1018 unit = 1003 + 15, build,
  anggaran bundel, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-16: PR #93 — test: test unit langsung ukuran keberhasilan belajar
  `src/lib/evidence/measures.ts` (16 test di
  `tests/evidence-measures-direct.test.ts`, node:test murni, impor modul
  langsung, tanpa PGlite/DOM), modul tidak diubah; `tests/learning-measures.test.ts`
  (111 baris) dan `tests/evidence-events.test.ts` tetap utuh (dirujuk
  penjaganya, bukan dipindah). Dikunci: `returningLearners` — lima kind
  belajar (`quiz`/`study`/`review`/`practice`/`lesson`) dihitung dan
  `snooze`/`unsnooze`/`tutor` diabaikan kapan pun; batas minggu dua sisi
  (tepat 7 hari → minggu sebelumnya, 7 hari − 1 ms → recent, tepat 14 hari
  diabaikan, `now` tepat → recent, masa depan/`createdAt` rusak diabaikan);
  satu learner sekali walau empat event; recent-only tidak menambah
  `activeBefore`; rate tanpa pembulatan (1/3), `null` hanya saat
  `activeBefore === 0`, `before` tanpa kembali → 0. `finishesConcept` —
  true hanya `quiz`+`passed` dan `study`+`got-it`, lima kombinasi lain
  false. `activationTime` — penyelesai paling awal menurut waktu (urutan
  array diabaikan dua arah), `firstFinishedAt` ISO ber-milidetik,
  pembulatan `Math.round` half-up (10 dtk → 0, 30 dtk → 1, 90 dtk → 2),
  clamp 0 bila selesai sebelum akun; tanpa penyelesai → keduanya null;
  `accountCreatedAt` null/rusak → `firstFinishedAt` terisi tetapi `minutes`
  null; penyelesai ber-`createdAt` rusak diabaikan (sendirian → null,
  bercampur → yang sah menang). `learningMeasures` — `events` = jumlah
  baris; `retention`/`returning`/`activation`/`tutor` diteruskan
  (dibandingkan langsung dengan hasil `dueReviewRetention`/
  `tutorPreference` dari `events.ts`); `calibrationGap` hanya bila kedua
  rate non-null (0.75−2/3 → 8, 1/3−2/3 → −33, sama → 0,
  kuis-saja/laporan-saja → null); masukan kosong → seluruh cabang kosong.
  `measureRows` — keenam baris dikunci utuh (id/label/value/target persis,
  termasuk `Under 5 minutes` dan `80%`): keempat cabang retention (`No due
  reviews answered yet`, kuis-saja `quizzes 100% of 1`, laporan-saja
  `self-reports 100% of 1`, keduanya `quizzes 50% of 2, self-reports 50%
  of 2`); kalibrasi null/0/positif/negatif + bentuk tunggal `1 point`;
  returning null/`0 of 2 learners … (0%)`/`1 of 1 learner … (100%)`;
  aktivasi `No concept finished yet`/`Finished, but the account’s start
  date is unknown`/`1 minute`/`45 minutes`/`1 hour` (60)/`2 hours` (90,
  dibulatkan)/`2 days` (48 jam)/`3 days` (72 jam); string session tetap;
  personalisasi `No blind comparisons yet`/`2 of 3 comparisons (the other:
  1, no difference: 0)`/bentuk tunggal `1 of 1 comparison`. Penjaga statis:
  `measures.ts` tepat satu impor `./events.ts` persis dan tanpa `require`,
  mengekspor lima fungsi + empat tipe (urut); `evidence.functions.ts`
  memakai `import('@/lib/evidence/measures')` dinamis +
  `learningMeasures(events, created ? new Date(created).toISOString() :
  null, new Date())`; `LearningMeasures.tsx` mengimpor/memanggil
  `measureRows` dan merender `{r.label}`/`{r.value}`/`Target: {r.target}`;
  11 string nilai baris tidak disalin di `src/` lain (scan rekursif, hanya
  `measures.ts` dikecualikan); anchor lama kedua test lama tetap ada +
  jumlah baris `learning-measures.test.ts` tetap 111. Catatan proses:
  `node_modules` belum ada di worktree sehingga `npm ci` lebih dulu; probe
  modul mengonfirmasi seluruh cabang sebelum menulis test; satu asersi
  draf penjaga salah menghitung baris (112 ≠ 111 karena trailing newline)
  dan diperbaiki dengan `trimEnd()` sebelum gerbang; prettier merapikan
  format; typecheck/lint 0/0 dan `npm run ci` utuh hijau pada percobaan
  pertama (mesin sempat berload 6–7 selama langkah test, tetap lolos).
  Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi dan tanpa
  perubahan `docs/ROADMAP.md` (tidak ada baris backlog yang tersentuh,
  pola PR #77/#78/#90). `npm run ci` hijau (install, typecheck, lint 0/0,
  1003/1003 unit = 987 + 16, build, anggaran bundel, CSP build produksi,
  smoke Playwright + PGlite).

- 2026-11-16: PR #92 — test: test unit langsung dataset kurikulum & bank soal
  Jepang `src/lib/japanese/curriculum.ts` + `src/lib/japanese/questions.ts`
  (12 test di `tests/japanese-curriculum.test.ts`, node:test murni, impor
  dataset langsung, tanpa PGlite/DOM/Playwright), kedua modul tidak diubah.
  Dikunci: `MODULES` tepat 40 dengan urutan id persis (salinan eksplisit
  `jp-hiragana` … `jp-n1-output`) dan unik, nama unik, level 24/4/4/4/4
  (N5–N1), mode 8/23/9 (quiz/external/michi), `LEARNER === 'japanese-ardhyui'`,
  name/level/description/resource non-kosong dan ter-trim; delapan modul kuis
  (`jp-hiragana` … `jp-counters`) dikunci objeknya utuh (id/name/level/
  description/prereqs/mode/resource, termasuk copy bahasa Indonesia, D2), dan
  resource per mode — kuis semuanya irodori, external tepat 23 modul dengan
  hanya `https://` dan lima URL unik (irodori, tadoku, samplequestions.jlpt,
  marugoto, aozora), michi tepat sembilan URL `http://127.0.0.1:17831/bab/…`
  untuk slug dasar/alam/ukuran/waktu/orang/sekolah/gerak/kota/angka.
  `QUESTIONS` tepat 48, id unik berpola `<slug>-1..6` (delapan slug hiragana,
  katakana, particles, existence, verbs, adjectives, te, counters), topik persis
  id delapan modul kuis, enam soal per topik berurutan, tanpa topik asing; tiap
  soal tiga opsi unik, answer muncul tepat sekali, prompt/answer/explanation
  non-kosong dan ter-trim; rough edge aktual bahwa `answer === options[0]` untuk
  seluruh 48 soal (opsi diacak saat undian, dataset tidak diubah); soal sulit
  `hiragana-4` (「りょ」 → `ryo`, opsi `['ryo','riyo','yo']`) dan `counters-1`
  (「三つ」 → `みっつ`) dikunci persis. Penjaga statis: kedua dataset tanpa impor/
  `require`; `japanese.functions.ts` mengimpor `MODULES`+`LEARNER` dari
  `@/lib/japanese/curriculum` dan `QUESTIONS` dari `@/lib/japanese/questions`,
  memfilter `m.mode === 'quiz'`/`'external'`/`'michi'`, dan memakai
  `QUESTIONS.filter((q) => q.topic === data.concept)`; scan seluruh `src/`
  (`ts`/`tsx` kecuali kedua dataset) tanpa salinan `japanese-ardhyui`/
  `jp-hiragana`/`export const MODULES`/`export const QUESTIONS`/
  `export const LEARNER =`; lima asersi lama `tests/japanese.test.ts` tetap
  utuh. Catatan proses: `node_modules` belum ada sehingga `npm ci` lebih dulu;
  satu asersi draf penjaga salinan gagal karena penanda `export const LEARNER`
  juga cocok dengan `export const LEARNER_SHORTCUTS` di `src/lib/dashboard.ts`,
  diperbaiki menjadi `export const LEARNER =` sebelum gerbang; prettier
  merapikan format; typecheck/lint 0/0 dan `npm run ci` utuh langsung hijau pada
  percobaan pertama. Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/
  dependensi dan tanpa perubahan `docs/ROADMAP.md` (tidak ada baris backlog yang
  tersentuh, pola PR #77/#78/#90). `npm run ci` hijau (install, typecheck,
  lint 0/0, 987/987 unit = 975 + 12, build, anggaran bundel, CSP build
  produksi, smoke Playwright + PGlite).

- 2026-11-16: PR #91 — test: test unit langsung jadwal & patch state kuis
  evidence `src/lib/evidence/quiz.ts` — `reviewWasDue`/`quizStatePatch`
  (11 test di `tests/evidence-quiz-state.test.ts`, node:test murni, impor
  modul langsung, tanpa PGlite/DOM), modul tidak diubah. Dikunci:
  `reviewWasDue` — `null`/`undefined`/`{}`/mastery < 40/tanpa tanggal → false;
  mastery 40 + `firstSeen` 2 hari → true; `lastReviewed` menang atas
  `firstSeen` dua arah; snooze (`nextReview` besok) diabaikan sepenuhnya;
  reviewCount 0 + 2 hari + difficulty 0 → true; reviewCount 1 + 2 hari,
  difficulty 0/null/undefined → false; difficulty 10 → true (interval 2);
  reviewCount 1 + 1 hari → false; tepat di due (milidetik) → true dan 1 ms
  sebelumnya → false. `quizStatePatch` — `attempts: []` → cabang gagal
  (mastery 0, source `quiz`, lastAssessed/lastReviewed/nextReview ISO `now`,
  reviewCount 0, retention 0.3; strength 0.3 → 0.1); gagal terakhir → mastery
  `round(accuracy*70)` (2/4 → 35, 3/4 → 53, 0/0 → 0) walau pass sebelumnya 85,
  reviewCount 0, retention −0.2 dijepit 0.1; urutan array diabaikan — diurut
  `Date.parse(at)` dan percobaan terakhir secara waktu menentukan `passed`
  (dua arah; array/prior tidak dimutasi); lulus belum learned (tanpa prior
  atau mastery 39) → mastery 85, retention 0.8, reviewCount 0, ids/
  `delayedRetrieval` tak berpengaruh, 1/0 → 85 (rough edge); lulus learned
  due → reviewCount `(prior.reviewCount ?? 0)+1` (null/undefined → 1),
  retention `round2(min(1, strength+0.1))` (0.95 → 1, 0.2 → 0.3); lulus
  learned belum due → patch hanya `{mastery, masterySource, lastAssessed}`
  (retake dini tak meregangkan jadwal); `clamp01` `?? 0.5` — non-finite →
  0.5 (gagal 0.3/due pass 0.6), <0 → 0 (gagal 0.1), >1 → 1 (gagal 0.8/due
  pass 1), absen → 0.5; semua cabang `masterySource 'quiz'`,
  `lastAssessed` ISO now, dan `wasDue === reviewWasDue(prior, difficulty,
now)`. Catatan proses: `node_modules` belum ada sehingga `npm ci` lebih
  dulu; satu asersi draf memakai 2/3 sebagai "lulus" tetapi ambang 0.8 membuat
  itu gagal (diperbaiki menjadi 4/5) sebelum gerbang; run gerbang pertama
  gagal hanya di smoke karena beban mesin bersama (load ± 6,4 di 4 core; cek
  fokus "Skip to content" → `in main false`) sementara typecheck/lint/975
  unit/build/anggaran/CSP hijau; setelah load turun (± 0,4), `npm run ci`
  utuh diulang tanpa perubahan kode dan hijau penuh. Tanpa perubahan
  aplikasi/perilaku/skema/RPC/migrasi/dependensi dan tanpa perubahan
  `docs/ROADMAP.md` (tidak ada baris backlog yang tersentuh, pola
  PR #77/#78/#90). `npm run ci` hijau (install, typecheck, lint 0/0,
  975/975 unit = 964 + 11, build, anggaran bundel, CSP build produksi, smoke
  Playwright + PGlite).

- 2026-11-16: PR #90 — test: test unit langsung bank & penilaian kuis generik
  `src/lib/evidence/quiz.ts` — `shuffled`/`pickQuestions`/`gradeQuiz`/
  `questionInput` (23 test di `tests/evidence-quiz.test.ts`, node:test murni,
  impor modul langsung, tanpa PGlite/DOM), modul tidak diubah. Dikunci:
  konstanta `QUIZ_LENGTH` 3, `MIN_OPTIONS` 2, `MAX_OPTIONS` 6,
  `MAX_QUESTIONS_PER_CONCEPT` 50. `shuffled` — Fisher–Yates memanggil
  `randomInt` menurun `[4,3,2]` untuk 4 item (`[2]` untuk 2,
  `[6,5,4,3,2]` untuk 6), bukan urutan naik; `() => 0` pada `[1,2,3,4]` →
  `[2,3,4,1]`, `(n) => n - 1` → urutan asli, `['a','b','c']` →
  `['b','c','a']`; array kosong/satu item tanpa memanggil `randomInt`; hasil
  salinan, masukan tidak dimutasi. `pickQuestions` — pool diacak dulu lalu
  `sort` stabil menaruh id `previousIds` di belakang baru `slice`: pool
  `[a,b,c,d]`, previous `[a,b,c]`, count 3, `() => 0` → `[d,b,c]`; tanpa
  acak (n−1) → `[d,a,b]`; id previous asing diabaikan (`[x,y]` →
  `[b,c,d,a]`); count 99 → semua item tanpa duplikat, pool 2 → dua; count
  0/negatif → `[]` tetapi `randomInt` tetap dipanggil untuk seluruh pool
  (rough edge); pool & previous tidak dimutasi. `gradeQuiz` — hasil persis
  `{correct,total,results:[{questionId,picked,correct}]}` urut soal, `total`
  = jumlah soal, `'a'` vs kunci `'A'` → salah (kecocokan persis); jawaban
  absen/`undefined`/non-string/bukan opsi → `QuizAnswerError` `name`
  `'QuizAnswerError'`, `status` 400, pesan persis
  `'Answer every question first.'`; `Object.hasOwn` sehingga jawaban warisan
  prototipe melempar; kunci asing diabaikan; `[]` → nol; bank & jawaban tidak
  dimutasi. `questionInput` — `prompt`/`options`/`answer`/`explanation`
  di-trim dulu; default `explanation: ''` (spasi saja → `''`, rough edge);
  batas tepat 500/200/200/1000 sah dan 501/201/201/1001 gagal; 2..6 opsi unik
  setelah trim (duplikat `['A',' A ']` gagal; `answer: ' B '` cocok dengan
  opsi `' B '` → hasil trim `'B'`); `conceptId` lewat `writeId` (128 sah;
  kosong/129/`:`/kontrol/spasi tepi gagal); `id` opsional
  `^[A-Za-z0-9_-]{1,64}$` (64 sah, 65/spasi/kosong/`:` gagal); kunci asing
  dibuang (hasil tepat lima kunci). Penjaga statis: `service.ts` mengimpor
  `gradeQuiz`/`MAX_QUESTIONS_PER_CONCEPT`/`pickQuestions`/`QUIZ_LENGTH`/
  `quizStatePatch`/`reviewWasDue`/`shuffled` dari `./quiz.ts` dan tidak
  mendefinisikan salinan/konstanta sendiri; `evidence.functions.ts` →
  `questionInput`; `japanese.functions.ts` → `pickQuestions`+`shuffled` dan
  memanggil keduanya; rute admin mengimpor dan memakai
  `MIN_OPTIONS`/`MAX_OPTIONS`/`QUIZ_LENGTH`; delapan anchor lama di
  `tests/learning-evidence.test.ts` dan `questionInput.safeParse` di
  `tests/demo-questions.test.ts` tetap utuh; `quiz.ts` tetap mengekspor semua
  helper. Catatan proses: probe modul lebih dulu mengonfirmasi seluruh cabang
  sebelum menulis test; satu helper draf ekstraksi impor memakai regex
  `[\s\S]*?` sehingga serakah melewati blok impor pertama dan diperbaiki
  menjadi `[^}]*` sebelum gerbang; typecheck/lint 0/0 dan `npm run ci` utuh
  hijau pada percobaan pertama. Tanpa perubahan aplikasi/perilaku/skema/RPC/
  migrasi/dependensi dan tanpa perubahan `docs/ROADMAP.md` (tidak ada baris
  backlog yang tersentuh, pola PR #77/#78). `npm run ci` hijau (install,
  typecheck, lint 0/0, 964/964 unit = 941 + 23, build, anggaran bundel, CSP
  build produksi, smoke Playwright + PGlite).

- 2026-11-16: PR #89 — test: test unit langsung skrip tema tanpa kedip
  `src/lib/theme-script.ts` — `NO_FLASH_SCRIPT`, `THEME_STORAGE_KEY`
  (12 test di `tests/theme-script.test.ts`, node:test, impor modul langsung +
  `node:vm` dengan mock `localStorage`/`window.matchMedia`/
  `document.documentElement`; tanpa PGlite/DOM/Playwright), modul tidak
  diubah. Dikunci: `THEME_STORAGE_KEY === 'theme'`; skrip satu baris (tanpa
  `\n`/`\r`), IIFE `(function(){try{...}catch(e){}})();`, memuat
  `localStorage.getItem('theme')||'system'`; CSP-safe tanpa `eval`/
  `new Function`/`import(`/`fetch`, hanya menyentuh
  `localStorage`/`window`/`document`, query media persis
  `(prefers-color-scheme: dark)`. Perilaku: tersimpan `dark` → kelas `dark`
  - `colorScheme` `dark` tanpa bertanya media (matches true/false); `light` →
    tanpa kelas + `light`, tanpa media; `system`/kunci absen (`null`) →
    mengikuti media (true: kelas `dark` + `dark`; false: tanpa kelas + `light`)
    dan query dipanggil tepat sekali; nilai tak dikenal `blue` → terang tanpa
    media; kelas `dark` yang sudah ada dihapus saat terang; `getItem` melempar
    → ditelan, tanpa `classList` dan `colorScheme` lama tetap; rough edge
    `document.documentElement.style` absen → kelas `dark` sempat ditambahkan
    (atau kelas dihapus untuk terang), lalu assignment `colorScheme` melempar
    dan ditelan (`colorScheme` `undefined`, tanpa exception keluar). Penjaga
    statis: `theme.tsx` mengimpor `NO_FLASH_SCRIPT as NO_FLASH_SCRIPT_SOURCE`
    dari `./theme-script` dan mengekspor ulang `NO_FLASH_SCRIPT`;
    `ThemeProvider.tsx` memakai `THEME_STORAGE_KEY as STORAGE_KEY` untuk
    `getItem`/`setItem`; `__root.tsx` merender
    `<script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />`; SHA-256
    dihitung dari `NO_FLASH_SCRIPT` = `NO_FLASH_SCRIPT_SHA256` (konstanta
    dirujuk, bukan disalin) dan `tests/security-headers.test.ts` tetap
    merujuknya; asersi lama `tests/provider-split.test.ts` tetap utuh. Catatan
    proses: probe `node:vm` lebih dulu mengonfirmasi seluruh cabang sebelum
    menulis test; satu asersi draf penjaga lama gagal karena
    `tests/provider-split.test.ts` menyimpan regex ter-escape, diperbaiki
    menjadi pencocokan string; prettier merapikan format sebelum gerbang;
    `npm run ci` utuh langsung hijau pada percobaan pertama. Tanpa perubahan
    aplikasi/perilaku/skema/RPC/migrasi/dependensi dan tanpa perubahan
    `docs/ROADMAP.md` (tidak ada baris backlog yang tersentuh, pola PR
    #77/#78). `npm run ci` hijau (install, typecheck, lint 0/0, 941/941 unit =
    929 + 12, build, anggaran bundel, CSP build produksi, smoke Playwright +
    PGlite).

- 2026-11-16: PR #88 — test: test unit langsung label evidence
  `src/lib/evidence/labels.ts` — `masterySourceLabel`/`evidenceMode`/
  `quizResultNotice`/`retentionLine` (16 test di
  `tests/evidence-labels.test.ts`, node:test murni, impor modul langsung,
  tanpa PGlite/DOM), modul tidak diubah. Dikunci: `masterySourceLabel` —
  `quiz`/`self_report`/`manual`/`practice`/`sync` ke label persisnya; `null`,
  `undefined`, dan nilai tak dikenal (cast) → `Not quiz-checked`.
  `evidenceMode` — count > 0 selalu `quiz` (flag required true/false/absen);
  count 0 atau id absen → `elsewhere` hanya bila `evidenceRequired === true`,
  selain itu `self-report`; hitungan milik konsep lain diabaikan; count
  negatif (rough edge) tidak > 0 sehingga jatuh ke cabang `evidenceRequired`.
  `quizResultNotice` — string persis: gagal selalu `... not passed yet.
“name” stays in your plan ...` walau `wasDue` true/`masteryBefore` 95;
  lulus + `wasDue` → `... passed! “name” will come back after a longer
break.` (menang atas `masteryBefore` 90); lulus + tidak due +
  `masteryBefore` 80/85/100 → `... keeps its review date.`; `masteryBefore`
  0/79/79.9 → `... is mastered. A short review quiz comes back tomorrow.`;
  kutip lengkung dan skor `correct of total` disalin apa adanya.
  `retentionLine` — noun `due review` saat answered 1 dan `due reviews`
  selain itu; `answered === 0` (walau rate 0) atau `rate === null` → `null`;
  pembulatan 2/3 → 67%, 1/3 → 33%, 3/4 → 75%, 0/2 → 0%; rough edge tidak
  dijepit (1.5 → 150%, −0.1 → −10%). Penjaga statis: `labels.ts` hanya
  `import type` (`ConceptNode`/`MasterySource` dari `../graph/types.ts`,
  `RetentionStat` dari `./events.ts`) tanpa `require`; lima pemakai tetap
  mengimpor helper bersama (`StudyToday.tsx` evidenceMode+quizResultNotice,
  `learn.$conceptId.tsx` masterySourceLabel+quizResultNotice, `gaps.tsx`
  masterySourceLabel+retentionLine, `Onboarding.tsx` evidenceMode,
  `graph.tsx` masterySourceLabel); bunyi lima label tidak disalin sebagai
  literal di `src/` lain; asersi lama `tests/learning-evidence.test.ts`
  (3 `masterySourceLabel`, 3 `evidenceMode`, 3 `quizResultNotice`, 2
  `retentionLine`) tetap utuh. Catatan proses: probe awal mengonfirmasi
  seluruh perilaku sebelum menulis test dan gerbang penuh lulus pada
  percobaan pertama. Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/
  dependensi. `npm run ci` hijau (install, typecheck, lint 0/0, 929/929 unit
  = 913 + 16, build, anggaran bundel, CSP build produksi, smoke Playwright +
  PGlite).

- 2026-11-16: PR #87 — test: test unit langsung ukuran log bukti
  `src/lib/evidence/events.ts` — `dueReviewRetention`/`tutorPreference`
  (17 test di `tests/evidence-events.test.ts`, node:test murni, impor modul
  langsung, tanpa PGlite/DOM), modul tidak diubah. Dikunci:
  `dueReviewRetention` — hanya `wasDue === true` dihitung (`false`, `null`,
  `undefined`, field absen tidak); kind `quiz` menambah `answered` dan hanya
  `outcome === 'passed'` yang `correct` (`failed`/`remembered`/`passed-ish`
  tidak); kind `review` menambah `answered` dan hanya `'remembered'` yang
  `correct` (`forgot`/`passed` tidak); `study`/`snooze`/`unsnooze`/
  `practice`/`lesson`/`tutor` diabaikan walau due; `rate = correct /
answered` tanpa pembulatan (4/4 → 1, 0/4 → 0, 2/4 → 0.5, 3/4 → 0.75,
  1/3 → 0.333…, 2/3 → 0.666…), `null` saat bucket kosong; dua bucket
  independen (satu kosong, yang lain terisi); `[]` → kedua bucket
  `{answered: 0, correct: 0, rate: null}`; masukan dibekukan dan snapshot
  utuh, hasil sama untuk urutan terbalik. `tutorPreference` —
  `prefer-context`/`prefer-plain`/`prefer-same` dihitung ke bucketnya
  (`same` = `prefer-same`) dan `compared` = jumlah event tutor ber-outcome
  `prefer-*`; rough edge dikunci: `prefer-other` masuk `compared` tetapi
  tidak ke bucket mana pun sehingga tiga bucket bisa < `compared`; event
  non-tutor ber-outcome `prefer-*` dan event tutor ber-outcome `asked`
  diabaikan; `[]` → semua 0; masukan tidak dimutasi, urutan tak
  berpengaruh. Penjaga statis: `events.ts` tanpa impor/`require` dan
  mengekspor tepat `LearningEventKind`, `LearningEventSource`,
  `LearningEventInput`, `LearningEvent`, `RetentionStat`,
  `dueReviewRetention`, `tutorPreference`; `measures.ts` mengimpor kedua
  fungsi dari `./events.ts` tanpa salinan (`wasDue !== true`/
  `answered ? correct / answered`/`startsWith('prefer-')`);
  `evidence.functions.ts` tetap `const { dueReviewRetention } = await
import('@/lib/evidence/events')`; asersi lama
  `tests/learning-evidence.test.ts` (judul retention) dan
  `tests/learning-measures.test.ts` (rate 0.5/0.75 + "preferred in 2 of 3
  comparisons") tetap utuh. Catatan proses: run gerbang pertama gagal di
  langkah unit oleh `/tmp` penuh (tmpfs 4,9 G terisi 3,9 G; errno 28
  ENOSPC dan -122 pada `tests/with-app-env.test.ts` +
  `tests/zpd-edges.test.ts`, keduanya tak terkait) — dihapus
  `/tmp/node-compile-cache` (3,5 G, cache yang bisa dibuat ulang) lalu
  `npm run ci` utuh diulang tanpa perubahan kode dan hijau penuh. Tanpa
  perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi.
  `npm run ci` hijau (install, typecheck, lint 0/0, 913/913 unit = 896 + 17,
  build, anggaran bundel, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-16: PR #86 — test: test unit langsung penjaga evidence
  `src/lib/evidence/service.ts` — `requiresEvidence`, `guardGraphCall`,
  `seedDemoQuestions` (10 test di `tests/evidence-guards.test.ts`, node:test;
  satu PGlite on-disk + migrasi asli via `openTestWorkspaces`, baris `user`
  per owner karena `owner_id` ber-FK; 11 owner terpisah agar urutan test tidak
  saling mengunci), modul tidak diubah. Dikunci: `requiresEvidence` — konsep
  polos → `{required: false, concept: node, questions: 0}`; bank sendiri →
  `required: true` + jumlah; flag `evidenceRequired` tanpa soal →
  `required: true, questions: 0`; konsep hilang → `{required: false,
concept: null, questions: 0}`; soal owner lain pada id konsep sama tidak
  terlihat (tiap owner melihat konsepnya sendiri: 'Mine' vs 'Theirs').
  `guardGraphCall` — method selain `setKnowledgeState` (`addConcept`/
  `deleteConcept`/`setLearnerProfile`) diteruskan dengan identitas array;
  patch hanya `nextReview`, hanya `misconceptions`, atau keduanya lolos utuh
  walau konsep ber-soal; patch `{}`/`{mastery: undefined}`/`null` lolos
  (rough edge: `patch ?? {}` sehingga `null` diperlakukan seperti kosong);
  patch ber-field bukti (`mastery`, `reviewCount`+`lastReviewed`,
  `retentionStrength`, `lastAssessed`, `interactions`) →
  `EvidenceRequiredError` persis varian `its quiz`; konsep japanese ber-flag
  → varian `the Japanese page`; konsep japanese ber-soal tanpa flag juga
  memakai varian Japanese (wording ikut domain, bukan alasan quiz-checked);
  konsep tanpa soal: patch tanpa `mastery` → args identitas, patch dengan
  `mastery` → elemen ketiga `{...patch, masterySource: 'manual'}` (menimpa
  `'quiz'` palsu, `reviewCount` dipertahankan, patch pemanggil tidak
  dimutasi); konsep hilang tetap lolos penjaga dan tetap distempel `manual`
  bila ber-`mastery` (rough edge; penulisan state gagal belakangan).
  `seedDemoQuestions` — flag `seed:demo-questions` sudah ada → 0 tanpa
  menulis dan flag lama utuh; workspace 11 konsep demo → 44 (4 per konsep;
  bank `arithmetic` sama persis dengan `DEMO_QUESTIONS` ber-urutan id), flag
  `{at ISO wall-clock ≥ startedAt, added}` → panggilan kedua 0; skip: konsep
  demo domain diubah editor (`arithmetic` → `my-course`), konsep demo sudah
  punya bank sendiri (`fractions` 1 soal), konsep demo hilang, konsep
  non-demo (8 masuk dari `pre-algebra`+`linear-equations`); isolasi owner
  (seed owner lain tidak mengisi workspace ini; masing-masing bisa menabung
  44); konflik id lintas konsep → 43, `arithmetic` hanya dapat 3 soal
  (`demo-arithmetic-2..4`), baris penghalang tetap di konsepnya dengan
  prompt asli. Penjaga statis: urutan `requiresEvidence` (getConcept →
  filter `owner_id` → `concept_id` → `Number(row?.n ?? 0)` →
  `concept?.evidenceRequired === true || questions > 0`); urutan
  `seedDemoQuestions` (flag → counts → loop → per-demo
  `replace('concept:', '')`/`getConcept`/cek domain+bank `continue` →
  `DEMO_QUESTIONS.filter` → `onConflict ... doNothing`+`returning('id')` →
  `added += inserted.length` → `setMeta(..., { at, added })`), tanpa
  `doUpdateSet`/`updateTable`; urutan `guardGraphCall` (method duluan,
  filter `undefined`, `NON_EVIDENCE_FIELDS` tepat `nextReview`+
  `misconceptions`, `requiresEvidence`, lempar, cabang
  `mastery === undefined ? args : [...patch, masterySource 'manual']`);
  empat judul lama `tests/learning-evidence.test.ts` tetap utuh. Catatan
  proses: sesi otomasi sebelumnya terputus setelah push + `gh pr create`
  (#86) dan baru mengubah baris header `state.md` tanpa commit; sesi ini
  mengambil alih branch `test/evidence-guards` lewat branch lokal
  `test/evidence-guards-takeover` (tanpa mengubah file test), menjalankan
  ulang `npm run ci` utuh untuk verifikasi, lalu melengkapi state dan merge.
  Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi.
  `npm run ci` hijau (install, typecheck, lint 0/0, 896/896 unit = 886 + 10,
  build, anggaran bundel, CSP build produksi, 110 cek smoke Playwright +
  PGlite).

- 2026-11-16: PR #85 — test: test unit langsung laporan mandiri evidence
  `src/lib/evidence/service.ts` — `recordSelfReport` (12 test di
  `tests/evidence-self-reports.test.ts`, node:test; satu PGlite on-disk +
  migrasi asli via `openTestWorkspaces`, baris `user` per owner karena
  `owner_id` ber-FK; 11 owner terpisah agar urutan test tidak saling mengunci),
  modul tidak diubah. Dikunci: penjaga — learner/konsep hilang → `EvidenceError`
  persis `'That learner no longer exists.'`/`'That concept no longer exists.'`
  tanpa baris `knowledge_states`/`learning_events` (dihitung SQL mentah);
  konsep ber-soal dan konsep `evidenceRequired` domain japanese →
  `EvidenceRequiredError` persis `“Quizzy” is quiz-checked: its mastery only
changes through its quiz.`/`“Hiragana” ... through the Japanese page.` untuk
  keempat hasil yang mengubah mastery tanpa menulis apa pun; `snooze`/
  `unsnooze` lolos penjaga walau konsep ber-soal (dua event `snooze:snoozed`/
  `unsnooze:unsnooze`); soal owner lain pada id konsep sama tidak memblokir
  laporan owner ini. State — `got-it` tanpa state `{mastery: 85}` +
  `masterySource 'self_report'`, retention 0.8, reviewCount 0,
  `lastReviewed`/`lastAssessed`/`nextReview` = argumen `now`; state 80 → 85
  dengan reviewCount 5 dan interaksi lama dipertahankan; `started`
  clamp(max(m+20,50),0,79) untuk 0/59/79 dan tetap 80/85 dengan
  reviewCount/retention lama (`?? 0`/`?? 0.5` untuk state baru);
  `remembered` clamp(max(m,40)+5,0,100) (0→45, 85→90, 20→45) reviewCount +1
  retention round2(min(1,+0.1)); `forgot` clamp(m−20,40,100) (0→40, 85→65,
  50→40) reviewCount 0 retention round2(max(0.1,−0.2)). Interaksi — satu entri
  `{timestamp now, type lesson/review, duration 0}` per hasil yang mengubah
  mastery (`got-it`/`started` lesson, `remembered`/`forgot` review), riwayat
  sah urut (field opsional score/bloomLevel/notes selamat), entri rusak
  dibuang (timestamp rusak, type asing, bukan objek, tanpa duration, duration
  negatif), entri baru selalu akhir, cap `MAX_INTERACTIONS` 1000 (1000 lama +
  1 baru → 1000, entri lama pertama terbuang); state lama tanpa `interactions`
  (ditulis mentah via `PostgresGraphStore.put('state:...')`) → array satu
  entri baru. Event — tepat satu per panggilan `study:got-it`/`study:started`/
  `review:remembered`/`review:forgot`/`snooze:snoozed`/`unsnooze:unsnooze`,
  `source 'app'`, `detail {}`, `correct`/`total` null, `masteryBefore` 0 tanpa
  state, `createdAt` ISO (default DB); `wasDue` `reviewWasDue(prior,
difficulty 5, now)`: state lewat jadwal (mastery 85, reviewCount 1, 40 hari)
  → true untuk remembered/snooze/unsnooze (reviewCount 1→2, retention 0.9),
  state 1 jam → false, kind `study` selalu false walau state lewat jadwal.
  Snooze/unsnooze — hanya `nextReview` = `now + SNOOZE_DAYS` (1 hari); state
  baru tanpa field lain (mastery 0, `masterySource` undefined, interactions
  []); unsnooze kembali ke `lastReviewed`/`firstSeen` bila ≤ now — tanggal
  terpilih dinormalkan `new Date(t).toISOString()` ber-milidetik `.000Z`
  (bukan string mentah) — fallback `now` bila tanggal tidak sah (`not-a-date`)
  atau masa depan; snooze lalu unsnooze mengembalikan jadwal semula.
  Penjaga statis: urutan `requireLearnerAndConcept` < `requiresEvidence`/
  `getKnowledgeState` < gerbang `changesMastery && (await requiresEvidence` <
  `setKnowledgeState` < `appendEvent`; `SELF_REPORT_KIND` memetakan keenam
  hasil persis; `outcome === 'snooze' ? 'snoozed' : outcome`; `wasDue` kind
  study dipaksa false; `masterySource: 'self_report'`;
  `sanitizeInteractions(prior?.interactions)` + `.slice(-MAX_INTERACTIONS)`;
  dua judul lama `tests/learning-evidence.test.ts` tetap utuh. Catatan proses:
  `node_modules` belum ada di worktree sehingga `npm ci` dijalankan lebih dulu;
  run test awal menyisihkan dua asersi draf (regex `isIso` kehilangan pemisah
  `T`; `applyUnsnooze` menormalkan tanggal ke ISO ber-milidetik) dan satu
  bug urutan pembuatan learner; setelah perbaikan, typecheck/lint 0/0 dan
  gerbang `npm run ci` utuh langsung hijau pada percobaan pertama. Tanpa
  perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (install, typecheck, lint 0/0, 886/886 unit = 874 + 12, build, anggaran
  bundel, CSP build produksi, smoke Playwright + PGlite 107 baris PASS).

- 2026-11-16: PR #84 — test: test unit langsung sesi kuis evidence
  `src/lib/evidence/service.ts` — `startQuiz`/`submitQuiz` (10 test di
  `tests/evidence-quiz-sessions.test.ts`, node:test; satu PGlite on-disk +
  migrasi asli via `openTestWorkspaces`, baris `user` per owner karena
  `owner_id` ber-FK; 11 owner terpisah agar urutan test tidak saling mengunci),
  modul tidak diubah. Dikunci: `startQuiz` — learner/konsep hilang dan bank
  kosong → `EvidenceError` persis `'That learner no longer exists.'`,
  `'That concept no longer exists.'`, dan `“Nothing Here” has no quiz questions
yet.` tanpa baris `quiz_sessions` dan tanpa `random.uuid`; undian hanya dari
  bank konsep + owner itu (`QUIZ_LENGTH` 3, bank 2 → dua soal), respons
  `{sessionId, conceptId, conceptName, questions}` dengan tiap soal hanya
  `{id, prompt, options}`; snapshot mentah memuat
  `{id,prompt,options,answer,explanation}` (explanation `''`), `answers`/
  `correct`/`completed_at` null, `total` benar, `owner_id`/`learner_id`/
  `concept_id` benar, `created_at` ISO; `random.uuid` tepat sekali. Undian
  pengulangan: sesi selesai sebelumnya (id 0–2) membuat bank 6 memilih 3 id
  baru tanpa id lama dan bank 5 memilih dua baru + satu lama. Opsi diacak
  salinan (`int` 0 → rotasi kiri) dan baris bank tetap urut semula. `submitQuiz`
  — sesi tak dikenal dan sesi owner lain → persis `'This quiz was not found.
Start a new one.'`; submit kedua → persis `'This quiz is already graded.
Start a new one.'`; jawaban kosong atau bukan opsi → `QuizAnswerError` persis
  `'Answer every question first.'` tanpa mengubah `completed_at`/`answers`/
  `correct`, state, atau event. Lulus 3/3: kembalian persis 9 kunci dengan
  feedback `{questionId, picked, correct, prompt, answer, explanation}`; sesi
  `answers` jsonb + `correct` 3 + `completed_at` = `now`; state `masterySource`
  `quiz`, mastery 85, retention 0.8, reviewCount 0,
  `lastReviewed`/`lastAssessed`/`nextReview` = `now`; satu event `quiz:passed`
  correct/total 3, masteryBefore 0 / masteryAfter 85, `detail.sessionId` +
  `detail.answers`, source `app`, wasDue false, createdAt ISO (default DB, bukan
  `now`). Gagal 2/3, 1/3, 0/3 → outcome `failed`, mastery 47/23/0, retention
  0.3, reviewCount 0, `nextReview` = `now`. `wasDue` state lewat jadwal → true
  dan reviewCount 1 → 2, retention 0.9; state belum due → false, reviewCount 2
  dan `lastReviewed` lama dipertahankan, `nextReview` tetap absen. Konsep
  dihapus setelah mulai (bank ikut cascade kosong) tetap dinilai: `conceptName`
  = `conceptId`, state dan event tetap dibuat. Penjaga statis: urutan
  `requireLearnerAndConcept` < `listQuestions`, `completedAttempts` <
  `pickQuestions`, snapshot `answer`/`explanation` +
  `shuffled(q.options, random.int)` + `jsonb(questions)` + view map tanpa
  answer, `random.uuid()` tepat satu; submit memfilter `owner_id` + `id`, cek
  `completed_at` sebelum `gradeQuiz`, satu `updateTable('quiz_sessions')`
  dengan guard `completed_at is null` + `returning('id')`, `if (!done)` sebelum
  `quizStatePatch` → `appendEvent`; tiga judul lama di
  `tests/learning-evidence.test.ts` tetap utuh. Catatan proses: run gerbang
  pertama gagal hanya di smoke pada cek fokus "Skip to content" saat beban
  mesin bersama tinggi (load ± 8 di 4 core, dev server "Failed to fetch");
  typecheck/lint/unit/build/anggaran/CSP sudah hijau pada run itu. Setelah load
  turun (± 2,5), `npm run ci` utuh diulang tanpa perubahan kode dan hijau penuh.
  Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi.
  `npm run ci` hijau (install, typecheck, lint 0/0, 874/874 unit = 864 + 10,
  build, anggaran bundel, CSP build produksi, 185 cek smoke Playwright +
  PGlite).

- 2026-11-16: PR #83 — test: test unit langsung bank soal evidence
  `src/lib/evidence/service.ts` — `saveQuestion`/`deleteQuestion`/
  `listQuestions`/`questionCounts` (12 test di
  `tests/evidence-questions.test.ts`, node:test; satu PGlite on-disk + migrasi
  asli via `openTestWorkspaces`, baris `user` per owner karena `owner_id`
  ber-FK; 14 owner terpisah agar urutan test tidak saling mengunci), modul
  tidak diubah. Dikunci: `saveQuestion` — konsep hilang → `EvidenceError`
  persis `'That concept no longer exists.'` tanpa baris dan tanpa `newId`;
  tanpa `input.id` → `newId()` tepat sekali (id dipakai, `explanation`
  `undefined` → `''`, nilai balik = baris tersimpan); `input.id` baru dipakai
  apa adanya tanpa `newId`; id lama diganti di tempat (jumlah tetap 1, isi baru
  menang) dan mengganti sambil mengubah `conceptId` memindahkan baris
  (`questionCounts` + `listQuestions`); cap 50 hanya jalur baru — 49 + 1
  generated = 50, ke-51 (generated maupun id eksplisit baru) → `EvidenceError`
  `'A concept can have at most 50 questions.'` tanpa baris, sedangkan
  mengganti id lama saat konsep tujuan penuh tetap boleh (rough edge);
  `newId()` mengembalikan id yang sudah ada → persis
  `'Could not create the question, please try again.'` tanpa menimpa baris
  lama. `deleteQuestion` — tepat satu baris owner itu, salinan id sama milik
  owner lain utuh, id absen tidak melempar, dan konsep yang tinggal kosong
  hilang dari `questionCounts`. `listQuestions` — urut `concept_id` →
  `created_at` → `id` (`created_at` dikendalikan lewat UPDATE SQL mentah; seri
  → urut id), filter konsep, tanpa filter = seluruh workspace, owner lain tak
  terlihat, `options` jsonb selalu array string (`[2,true]` → `['2','true']`,
  objek → `[]`) dan `explanation` selalu string. `questionCounts` — hanya
  konsep bersoal, nilai number, konsep kosong absen, workspace kosong `{}`,
  owner lain terpisah. Rough edge tambahan dikunci: memindahkan soal lama ke
  konsep yang sudah 50 menghasilkan 51 baris karena cap hanya di cabang
  `!existing`. Penjaga statis: `listQuestions` memfilter `owner_id` + urutan
  ketiga kolom; `saveQuestion` cek konsep sebelum `newId`, kedua sebutan
  `MAX_QUESTIONS_PER_CONCEPT` di dalam cabang `!existing`,
  ``onConflict ... doUpdateSet({ ...values, updated_at: sql`now()` })``, satu
  `insertInto('quiz_questions')`, tanpa `updateTable`; `deleteQuestion` filter
  `owner_id` + `id`; dua judul lama di `tests/learning-evidence.test.ts` tetap
  utuh. Catatan proses: dua asersi draf awal salah terhadap kode
  (`MAX_QUESTIONS_PER_CONCEPT` muncul dua kali di `saveQuestion` — perbandingan
  dan pesan; typecheck menolak `counts.cc` pada tipe hasil ter-infer
  `{ca,cb}`) dan diperbaiki sebelum gerbang; probe awal mengonfirmasi seluruh
  perilaku cap/move. Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/
  dependensi. `npm run ci` hijau (install, typecheck, lint 0/0, 864/864 unit =
  852 + 12, build, anggaran bundel, CSP build produksi, 185 cek smoke
  Playwright + PGlite).

- 2026-11-15: PR #82 — test: test unit langsung bank soal demo
  `src/lib/evidence/demo-questions.ts` (7 test di `tests/demo-questions.test.ts`,
  node:test murni, impor dataset langsung, tanpa PGlite/DOM), modul tidak
  diubah. Dikunci: tepat 44 soal; 44 id eksplisit berurutan
  `demo-<conceptId>-1..4` (salinan eksplisit) dan unik, semuanya cocok
  `^[A-Za-z0-9_-]{1,64}$`; 11 `conceptId` = id `demoConcepts` (`concept:`
  di-strip) dalam urutan sama (salinan eksplisit dicocokkan dengan
  `demoConcepts`), masing-masing tepat 4 soal dengan prompt berbeda, tanpa
  konsep asing. Semua soal lolos `questionInput.safeParse` dengan
  id/conceptId diteruskan apa adanya; prompt/answer/explanation terisi tanpa
  spasi liar (nilai == hasil trim) dan dalam batas 500/200/1000. Opsi 3–4: 43
  soal 4 opsi, satu-satunya 3 opsi `demo-fractions-4` "Which is larger, 3/8 or
  1/2?" dengan opsi persis `['3/8', '1/2', 'They are equal']` dan answer
  `1/2`; tiap opsi unik dan 1..200 karakter; answer muncul tepat sekali.
  Penjaga statis: `demo-questions.ts` hanya satu `import type { QuizQuestion }`
  dari `./quiz.ts` tanpa impor runtime; scan seluruh `src/` (`ts`/`tsx`
  kecuali modul itu dan `service.ts`) tanpa `DEMO_QUESTIONS`/`demo-questions`
  lain; `service.ts` mengimpor `DEMO_QUESTIONS` dan `seedDemoQuestions`
  memfilter per `conceptId`; asersi lama di `tests/learning-evidence.test.ts`
  ("ships at least 3 valid questions…", `qs.length >= 3`, id unik) dan test
  seeding di `tests/learn-in-app.test.ts` tetap utuh. Catatan proses:
  `node_modules` belum ada di worktree sehingga `npm ci` dijalankan lebih
  dulu; typecheck pra-gerbang menolak `Set` hasil `demoIds` yang ter-infer
  union literal saat `has(q.conceptId: string)` — diperbaiki dengan
  `Set<string>` sebelum gerbang; prettier tidak mengubah format. Tanpa
  perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (install, typecheck, lint 0/0, 852/852 unit = 845 + 7, build, anggaran
  bundel, CSP build produksi, 180 cek smoke Playwright + PGlite).

- 2026-11-15: PR #81 — test: test unit langsung layanan konten server
  `src/lib/content/service.ts` (11 test di `tests/content-service.test.ts`,
  node:test; satu PGlite on-disk + migrasi asli via `openTestWorkspaces`,
  baris `user` per owner karena `owner_id` ber-FK; lima owner terpisah agar
  urutan test tidak saling mengunci), modul tidak diubah. Dikunci:
  `seedDemoContent` — konsep demo dihapus / domain diubah editor / sudah punya
  konten sendiri dilewati tanpa menulis baris (diverifikasi `contentCounts`);
  konsep lain tetap 3 item; nilai balik 9; flag `seed:demo-content` ditulis
  `{ at ISO, added: 9 }` sehingga panggilan kedua 0; id bentrok di konsep
  non-demo (id `demo-arithmetic-text` milik `extra`) membuat `onConflict ...
doNothing` hanya memasukkan 17 dari 18 dan baris lama tetap utuh.
  `saveContent` — id sama mengganti item (jumlah tetap 1, `newId` tidak
  dipanggil untuk update); normalisasi `solution=''` untuk non-exercise dan
  `url=null` untuk non-link/video walau input menyediakannya (teks/exercise/
  link/video; nilai tersimpan = nilai kembali); batas 50 per konsep — 49+1
  sah, ke-51 `EvidenceError` "at most 50" tanpa baris baru, mengganti id di
  angka 50 tetap boleh. `deleteContent` tepat satu item owner; salinan id sama
  pada owner lain utuh. `listContent` urut `concept_id` → `position` → `id`
  (aa: m,a,z lalu bb: n) dan filter konsep. `contentMinutes` menjumlah menit
  eksplisit + fallback 2 non-link / 0 link (mm = 15, aa = 6, bb = 2, konsep
  tanpa konten absen). `recordLessonOpened` learner/konsep hilang →
  `EvidenceError` "no longer exists" dan `listEvents` tetap kosong. Penjaga
  statis: dalam `saveContent` tepat satu `const values`, satu `solution:`/
  `url:`, satu `insertInto`, tiga `...values` (insert, conflict update, nilai
  kembali), tanpa `updateTable`; empat asersi lama di
  `tests/learn-in-app.test.ts` tetap utuh (dirujuk, bukan diduplikasi); scan
  `DEMO_CONTENT` tetap di `tests/demo-content.test.ts`. Catatan proses: probe
  awal menyingkap dua asersi draf keliru (urutan `listContent` dengan id UUID
  acak, bukan urutan input — diperbaiki dengan id eksplisit; dan `...values`
  muncul tiga kali, bukan dua) sebelum gerbang; prettier merapikan format.
  Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi.
  `npm run ci` hijau (install, typecheck, lint 0/0, 845/845 unit = 834 + 11,
  build, anggaran bundel, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-15: PR #80 — test: test unit langsung dataset konten pelajaran demo
  `src/lib/content/demo-content.ts` (12 test di `tests/demo-content.test.ts`,
  node:test murni, impor dataset langsung, tanpa PGlite/DOM), modul tidak
  diubah. Dikunci: `DEMO_CONTENT` tepat 18 item dengan urutan id persis
  (salinan eksplisit 18 id `demo-<conceptId>-<kind>` berurutan) dan unik; enam
  `conceptId` = id matematika `demoConcepts` (`concept:` di-strip) dalam
  urutan sama (salinan eksplisit); per konsep kind persis
  `['text','example','exercise']` dengan `position` 0/1/2 dan title/body tak
  kosong; metadata seragam — `url: null`, `language: 'en'` (UI pelajar bahasa
  Inggris, D2), `source: 'LearnGraph example content'`, menit bulat 1..10
  (aktual 2..4); `solution` tak kosong hanya untuk exercise, `''` untuk
  text/example; semua item lolos `contentInput.safeParse` dengan menit dan id
  diteruskan apa adanya; `orderContent` tiap preferensi per konsep → tepat 3
  item tanpa duplikat dengan urutan kind dikunci (explain-first
  text/example/exercise, example-first example/text/exercise, practice-first
  exercise/example/text); tiap body & solusi `parseRichText` → ≥ 1 blok tanpa
  bagian teks kosong dan body tidak blank; tipografi Unicode utuh sebagai
  teks setelah parse (−, ×, ÷ di teks & solusi aritmetika, ² di teks
  kuadratik, ✓ di tiga contoh aljabar); `lessonMinutes` per konsep = jumlah
  menit eksplisit (salinan eksplisit: empat konsep pertama 8, dua terakhir
  11). Penjaga statis: scan seluruh `src/` (`ts`/`tsx` kecuali modul itu dan
  `service.ts`) tanpa `demo-content`/`DEMO_CONTENT` lain; `service.ts` tetap
  mengimpor dataset dan seeding memfilter `DEMO_CONTENT` per konsep;
  `demo-content.ts` hanya `import type { ContentItem }` dari `./content.ts`
  tanpa impor runtime; asersi lama "ships a complete example subject..." dan
  "accepts lesson items and only https links" di `tests/learn-in-app.test.ts`
  tetap utuh. Catatan proses: probe modul sebelum menulis test menyisihkan
  satu draf asersi yang tak cocok dengan data (✓ hanya di tiga contoh
  aljabar, bukan semua contoh) dan typecheck pra-gerbang menolak perbandingan
  `c.minutes >= 1` tanpa penyempitan (`Number.isInteger` bukan type guard —
  dikejar dengan cek `typeof`), lalu prettier merapikan format. Tanpa
  perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi. `npm run ci`
  hijau (install, typecheck, lint 0/0, 834/834 unit = 822 + 12, build,
  anggaran bundel, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-15: PR #79 — test: test unit langsung modul konten pelajaran
  `src/lib/content/content.ts` (32 test di `tests/content.test.ts`,
  node:test murni, impor modul langsung, tanpa PGlite/DOM), modul tidak
  diubah. Dikunci: konstanta `CONTENT_KINDS`/`FORMAT_PREFERENCES` salinan
  eksplisit + satu label per nilai + `MAX_CONTENT_PER_CONCEPT = 50` +
  `FORMAT_TAG_PREFIX = 'format:'`; `contentInput` — minimal `{conceptId,
kind, title, body}` sah dengan default `{solution:'', url:null,
minutes:null, language:'en', source:'', position:0}`, kunci asing
  dibuang, title di-trim lalu 1..200 (200 sah/201 gagal), body/solution
  ≤ 20.000 tanpa trim, url `''` → null (sah untuk kind teks, tetap ditolak
  untuk link), hanya `https://` sah (http/ftp/relatif/rusak gagal) dan
  di-trim, link/video wajib url + body boleh kosong sedangkan text/example/
  exercise wajib body tak kosong setelah trim, menit int 1..600 atau null
  (0/601/1.5 gagal), bahasa `^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$` (`en`/`id`/
  `eng`/`en-US`/`nl-BE` lolos; `EN`/`e`/`english`/`en-US-x` gagal), posisi
  int 0..10.000, id opsional `^[A-Za-z0-9_-]{1,64}$`, `conceptId` lewat
  `writeId` (kosong/>128/`:`/spasi/kontrol gagal), kind di luar lima gagal;
  `determinePresentationStrategy` — tag `format:` sah menang `chosen` walau
  learningStyle menunjuk lain, tag `format:` **pertama** menentukan sehingga
  tag pertama tak sah menonaktifkan seluruh tag format lalu jatuh ke
  learningStyle (rough edge dikunci dua arah), kinesthetic → practice-first/
  suggested, visual → example-first/suggested, reading/auditory →
  explain-first/suggested, primary tak dikenal/tanpa learningStyle/learner
  null/undefined → explain-first/default, tag non-format diabaikan;
  `withFormatPreference` — semua tag `format:` lama dibuang, tag lain
  terjaga urutannya, tag baru di akhir, `null` hanya membuang, slice 50 hanya
  saat menambah (49 tag lain + pilihan → 50 dengan pilihan terakhir; 50 tag
  lain + pilihan → pilihan yang terbuang; jalur `null` tak memotong 51 —
  rough edge); `scoreContentMatch` matriks 15 nilai persis; `orderContent`
  skor menurun → posisi menaik → id localeCompare, skor tinggi tetap awal
  walau posisi besar, masukan tak dimutasi; `lessonMinutes` menjumlah menit
  eksplisit (termasuk 0 dan desimal), null/absen runtime → 2 kecuali link →
  0, `[]` → 0; `parseInline` — `**bold**`/`` `code` `` span bertanda, teks
  antar span utuh, penanda kosong (`****`, dua backtick) dan tak
  berpasangan tetap teks, span berurutan, `''` → `[]`; `parseRichText` —
  `\r\n`/`\r` dinormalkan, blok dipisah baris kosong (boleh berisi spasi,
  beberapa baris kosong = satu pemisah), baris paragraf di-trim lalu digabung
  satu spasi, `- `/`* ` (minimal satu spasi, boleh indentasi dan spasi
  ekstra) memulai `ul` dengan tiap item `parseInline`, paragraf ↔ daftar
  dua arah, `-`/`- `/`*` tanpa isi = paragraf marker telanjang (rough edge),
  body kosong/spasi → `[]`, `<b>`/`<script>` tetap teks. Penjaga statis:
  `content.functions.ts` memakai `contentInput` + `z.enum
(FORMAT_PREFERENCES)` + `z.enum(CONTENT_KINDS)` dan mengimpor
  `determinePresentationStrategy`/`orderContent` dari modul; rute
  `learn.$conceptId.tsx` memakai `withFormatPreference`/`orderContent`;
  `tutor/service.ts` mengimpor dan memanggil
  `determinePresentationStrategy(learner)`; `RichText.tsx` mengimpor
  `parseRichText` tanpa `dangerouslySetInnerHTML`/`innerHTML`; scan seluruh
  `src/` (`ts`/`tsx` kecuali modul itu) tanpa salinan `KIND_SCORES`/
  `FORMAT_TAG_PREFIX`/regex parser markup; empat asersi lama `tests/
learn-in-app.test.ts` tetap utuh. Catatan proses: probe modul sebelum
  menulis test menyisihkan dua draf asersi yang tak cocok dengan kode (url
  `''` pada kind `link` tetap ditolak refine; hasil `parseRichText` adalah
  array blok) dan typecheck pra-gerbang menolak helper `style` yang ter-infer
  string lebar — diperbaiki dengan `as const` (pola PR #77) sebelum gerbang;
  `npm run ci` lulus penuh pada percobaan pertama tanpa perubahan apa pun
  setelahnya. Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi.
  `npm run ci` hijau (install, typecheck, lint 0/0, 822/822 unit = 790 + 32,
  build, anggaran bundel, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-15: PR #78 — test: test unit langsung skor bukti belajar
  `src/lib/evidence/scoring.ts` (24 test di `tests/evidence-scoring.test.ts`,
  node:test murni, impor modul langsung, tanpa PGlite/DOM), modul tidak
  diubah. Dikunci: `PASS_RATIO = 0.8`; `passed` = `correct / max(1,total) >=
0.8` (4/5 true, 8/10 true, 3/4 & 7/10 false, 0/0 false, 1/0 true, 5/4 true);
  `evidenceMastery([])` → 0 dengan/tanpa opsi; gagal terakhir →
  `Math.round(accuracy*70)` (1/4 → 18, 2/4 → 35, 3/4 → 53, 0/4 → 0) dan
  menang atas pass sebelumnya; percobaan terakhir ditentukan `Date.parse`,
  bukan urutan array (dua arah diuji); default `delayedRetrieval` butuh pass
  kedua berjarak ≥ 86.400.000 ms (tepat di batas lolos, 1 ms kurang → 70)
  dengan gabungan id unik ≥ 4 (2+2 → 85; 3 id → 70; 2 id berbagi → 5 → 85);
  satu pass / dua pass hari sama → 70 walau id berbeda; `delayedRetrieval:
false` → 85 tanpa syarat jeda/id, gagal tetap `round(accuracy*70)`;
  `distinctQuestions` 2 → 85 untuk 2 id, 3 → 70, 0 → 85 pada pass berjeda
  (satu pass tetap 70); masukan tidak dimutasi. `nextQuizReview`: `[]` →
  null; gagal terakhir → ISO `at + 10 menit` (juga setelah dua pass); 1..7
  pass harian → +1/+2/+4/+8/+16/+30/+30 hari (tanggal persis dikunci); pass
  hari sama tidak menambah; kegagalan me-reset hitungan (3 pass, gagal, 1
  pass → +1 hari); urutan array tak berpengaruh; masukan tidak dimutasi.
  Penjaga statis: `src/lib/japanese/evidence.ts` tepat satu baris re-export
  `evidenceMastery`/`nextQuizReview`/`type Attempt` dari
  `../evidence/scoring.ts` (komentar di-strip lalu dibandingkan persis),
  `scoring.ts` tanpa impor apa pun dan mengekspor tepat enam nama
  (`Attempt`, `PASS_RATIO`, `passed`, `EvidenceOptions`, `evidenceMastery`,
  `nextQuizReview`), quiz generik mengimpor `evidenceMastery, passed, type
Attempt` dari `./scoring.ts` dan memakai `delayedRetrieval: false` tanpa
  salinan `PASS_RATIO`/`passed`/`Math.max(1, …)` lokal, serta
  `japanese.functions.ts` tetap mengimpor dari `@/lib/japanese/evidence` dan
  tak pernah menyebut `delayedRetrieval` (kebijakan Jepang = default ketat).
  Tanpa perubahan aplikasi/perilaku/skema/RPC/migrasi/dependensi; tanpa
  perubahan `docs/ROADMAP.md` (tidak ada baris backlog yang tersentuh, sama
  seperti PR #77). `npm run ci` hijau (install, typecheck, lint 0/0,
  790/790 unit = 766 + 24, build, anggaran bundel, CSP build produksi, 177 cek
  smoke Playwright + PGlite). Catatan proses: run gerbang pertama gagal di
  smoke saat mesin bersama menjalankan suite proyek lain (load ± 8 di 4 core;
  dev server sempat "Failed to fetch" dan tombol **Sign out** terlepas dari
  DOM sebelum diklik); typecheck/lint/unit/build/anggaran/CSP sudah hijau pada
  run itu. Percobaan `npm run smoke` terpisah tidak valid karena skrip smoke
  mengharapkan server dev yang sudah berjalan (ERR_CONNECTION_REFUSED di
  `/admin/concepts`); server dev tidak dijalankan manual, sesuai TASK_PROMPT.
  Setelah load turun (± 1), `npm run ci` utuh diulang tanpa perubahan kode dan
  hijau penuh (smoke 1382 detik).

- 2026-11-15: PR #77 — test: test unit langsung perencana "Today's session"
  `src/lib/session.ts` (21 test di `tests/session.test.ts`, node:test murni,
  impor modul langsung, tanpa PGlite/DOM), modul tidak diubah. Dikunci:
  konstanta `REVIEW_MINUTES = 3`, `MIN_LESSON_MINUTES = 5`,
  `MAX_LESSON_MINUTES = 20`, `SESSION_LENGTHS = [15, 30, 45, 60]` (salinan
  eksplisit); `sessionPacing` — short/medium/long 15/25/40 dengan jeda 5,
  `undefined`/`null`/nilai tak dikenal → medium, `intensive` → 23/38/60 dengan
  jeda 3, `structured`/`self-paced`/pace tak dikenal tetap jeda 5;
  `lessonSitting` — 30/20 → 20, `null`/`undefined` → 10, pembulatan (7.5 → 8,
  4.6 → 5), clamp 5..20 (0/-5 → 5, 20.5 → 20), non-finite/non-number (NaN,
  ±Infinity, `'15'`) → 10; `buildSessionPlan` — review (3 menit) selalu
  mendahului pelajaran, `minutes` di-`floor` (29,9 → 29, dibuktikan dengan 10
  review: 9 muat di 29, 10 muat di 30) dan negatif → 0, item pertama selalu
  direncanakan walau melebihi anggaran (`minutes: 0` tetap satu langkah), item
  yang tak muat dilewati tanpa mengubah urutan sehingga item pendek
  berikutnya tetap muat, biaya jeda ikut dihitung saat memutuskan muat
  (6 menit review + jeda 5 + pelajaran 20 = 31; gagal di 30, muat di 31),
  jeda hanya di antara langkah (tidak di awal/akhir), `plannedMinutes` =
  jumlah semua langkah termasuk jeda, `focusMinutes`/`breakMinutes`
  diteruskan dari `sessionPacing` (intensive 38/3), `left` dihitung per jenis,
  `reviews`/`next` kosong → `steps: []`/nol, dan masukan tidak dimutasi.
  Rough edge dikunci sesuai perilaku aktual: `minutes: NaN` membuat semua item
  muat (perbandingan dengan NaN selalu false) tanpa memperbaiki modul.
  Penjaga statis: `session.ts` hanya `import type` (aman di bundle klien),
  `StudyToday.tsx` tetap mengimpor `buildSessionPlan` + `SESSION_LENGTHS` +
  `REVIEW_MINUTES` dari `@/lib/session` dan memakai ketiganya, serta ketiga
  test lama di `tests/learn-in-app.test.ts` tetap ada (tidak dipindah/dihapus).
  Catatan proses: run gerbang pertama gagal di typecheck karena array pace
  terinfer union literal sehingga `sessionPacing('short', pace)` menolak
  `string`; diperbaiki dengan `as const` untuk pace sah + asersi terpisah
  untuk nilai tak dikenal, lalu gerbang penuh diulang. Tanpa perubahan
  aplikasi/perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (install, typecheck, lint 0/0, 766/766 unit = 745 + 21, build, anggaran
  bundel, CSP build produksi, 177 cek smoke Playwright + PGlite).

- 2026-11-15: PR #76 — perf: gerbang anggaran ukuran bundel klien di CI
  (backlog P3 #4). Pengukuran build produksi preset Nitro `vercel` membuktikan
  code-splitting halaman graph **sudah** terjadi: `graph-*.js` 19.947 B,
  `combined-graph-*.js` 15.848 B, `domains-*.js` 22.392 B, React Flow di chunk
  bersama `esm-*.js` 176.445 B; entry bersama `index-*.js` 308.127 B; 85 berkas
  `.js` total 1.648.225 B (terbesar setelah entry: `profile-*.js` 177.808 B).
  Yang ditambahkan penjaganya: `scripts/check-bundle.mjs` (pola `check-csp.mjs`,
  `// @ts-check` + JSDoc, fungsi murni `checkBudgets(assets, budgets)`, `main`
  berpagar `import.meta.url`, hanya impor `node:`), anggaran bernama
  `ENTRY_MAX_BYTES` 339.000 / `CHUNK_MAX_BYTES` 339.000 / `TOTAL_MAX_BYTES`
  1.814.000 (= angka terukur + ±10 %), berkas non-`.js` diabaikan, problem urut
  nama berkas dengan total terakhir, ringkasan gagal menyebut anggaran yang
  dilanggar. `scripts/ci.mjs` menjalankan langkah **bundle budget on the
  production build** tepat setelah `build` (sebelum CSP) dan membaca
  `.vercel/output/static/assets/*.js` tanpa build kedua. `docs/ROADMAP.md`:
  baris P3 #4 dicoret + entri log bertanggal. Test baru
  `tests/check-bundle.test.ts` (18): lolos tepat di tiap anggaran/gagal 1 byte
  di atas, tiap aturan terpisah, klasifikasi entry vs `graph-*.js`/`index.js`/
  `Index-*.js`, non-`.js` diabaikan, urutan stabil, daftar kosong → `[]`, plus
  penjaga statis (pagar `main`, impor hanya `node:`, path build yang ada,
  konstanta bernama, urutan langkah CI build→bundel→CSP). Tanpa perubahan
  aplikasi/rute/skema/RPC/migrasi/dependensi. `npm run ci` hijau (install,
  typecheck, lint 0/0, 745/745 unit, build, anggaran bundel, CSP build
  produksi, 177 cek smoke Playwright + PGlite). Catatan proses: run gerbang
  pertama gagal di langkah smoke oleh beban mesin bersama (load ± 7 di 4 core;
  langkah smoke 1185 detik). Smoke diulang terpisah hijau 177/177 tanpa
  perubahan apa pun, lalu `npm run ci` utuh diulang dan hijau penuh.

- 2026-11-15: PR #75 — fix: tambal kerentanan audit dependensi dalam rentang.
  `npm audit fix` (tanpa `--force`) → `zod` 4.6.5 → 4.6.7
  (GHSA-mrhx-c7xc-m3w5, tinggi; Zod dipakai untuk semua validasi input server
  lewat `src/lib/graph/rpc-schemas.ts`) dan `seroval` 1.6.9 → 1.8.1
  (GHSA-f86p-h4j2-7qgj, GHSA-9wx9-5pv9-3349; serialisasi RPC TanStack Start),
  plus patch transitif dalam rentang: `@better-auth/*` 1.6.33 → 1.6.34,
  `@typescript-eslint/*` 8.71.1 → 8.72.2, `better-call` 1.4.0 → 1.4.5,
  `@better-fetch/fetch` 1.3.1 → 1.3.3, `@better-auth/utils` 0.4.2 → 0.5.1,
  `set-cookie-parser` 3.1.3 → 3.2.2 (hanya `package-lock.json`). Bagian
  opsional dikerjakan: `better-auth` `~1.6.30` → `~1.7.25` (minor, bukan
  mayor) menutup **kritis** GHSA-44jh-23m7-hpcf — rate limit Better Auth di
  PostgreSQL bisa terlampaui permintaan konkuren lewat adapter
  Kysely/Drizzle; kedelapan paket `@better-auth/*` naik ke 1.7.25. Tanpa
  perubahan kode aplikasi: `src/lib/auth/server.ts` tetap memakai
  `better-auth`, `better-auth/tanstack-start`, `better-auth/api`; limiter
  bawaan tetap storage Postgres dan gate per akun
  (`account-sign-in:<sha256(email)>`) tetap di modulnya sendiri —
  `tests/auth-rate-limit.test.ts` + `tests/account-rate-limit.test.ts` hijau
  tanpa perubahan. **Diketahui-ditinggalkan:** 7 temuan moderat sisa adalah
  rantai `typescript-eslint` (`@typescript-eslint/*` 8.72.2, `minimatch`
  10.2.6 bersarang di `typescript-estree`) — dev-only, tak ikut bundel
  produksi, dan `fixAvailable`-nya justru upgrade **mayor**
  `typescript-eslint` (di luar batas aman sesi otomatis). `npm audit`: 12 → 7
  temuan (2 rendah + 1 kritis + 1 tinggi hilang). `npm run ci` hijau
  (install, typecheck, lint 0/0, 727/727 unit, build, CSP build produksi,
  smoke Playwright + PGlite). Tanpa perubahan skema/RPC/migrasi/perilaku.

- 2026-11-15: PR #74 — test: test CLI langsung migrator deploy
  `scripts/migrate.mjs` (13 test di `tests/migrate-cli.test.ts`; node:test,
  anak via `spawnSync` karena modul memanggil `main()` saat impor — exit 0/1
  di level atas — sehingga tidak boleh diimpor; pola
  `tests/with-app-env.test.ts`), modul tidak berubah, tanpa database nyata
  (`DATABASE_URL` anak `postgres://127.0.0.1:1/db` → ECONNREFUSED instan).
  Dikunci: tanpa `DATABASE_URL` (env anak = salinan `process.env` minus
  `DATABASE_URL` dan `NODE_OPTIONS`; string kosong sama dengan tidak diisi)
  → exit 0 + pesan skip persis `[migrate] DATABASE_URL not set — skipping
(the PGLite fallback migrates itself).` dan stderr kosong; argumen CLI
  diabaikan (skip tetap); `.env` di samping skrip tidak dibaca (salinan
  skrip + `.env` berisi DATABASE_URL di root sementara, cwd root itu, tetap
  skip — mengunci modul beban-tanpa-dotenv). `DATABASE_URL` tak terjangkau
  pada checkout repo (9 migrasi pending) → exit 1 + baris mulai
  `[migrate] failed:` + ECONNREFUSED, stdout kosong; argumen tidak
  menyelamatkan. Jalur tanpa koneksi database (salinan `migrate.mjs` +
  `migration-plan.mjs` ke `tmp/x/scripts/` + **symlink** `node_modules` repo
  ke `tmp/x/node_modules` supaya impor `pg` tetap resolves; `migrations/`
  dihitung relatif lokasi salinan): direktori tidak ada → `[migrate] no
migrations/ directory — nothing to do.` exit 0; direktori ada tanpa
  `.sql` (README + subdir) → `[migrate] no migrations — nothing to do.`
  exit 0 — keduanya tetap exit 0 walau `DATABASE_URL` tak terjangkau (bukti
  pool tidak dibuka sebelum cek pending; urutan ini yang melindungi deploy
  tanpa skema dari koneksi sia-sia); kontras: satu `.sql` pending → pool
  dibuka → exit 1 (membuktikan exit-0 memang karena tak ada pending, bukan
  karena URL diabaikan). Penjaga statis di sumber: skip (dengan
  `process.exit(0)`) mendahului `main().catch`; `pendingMigrations(entries,
[])` mendahului `new pg.Pool` dan tanpa logika basename lokal (tanpa
  `.split('/')`); tiap migrasi `BEGIN` < `INSERT INTO _migrations` <
  `COMMIT` dengan `ROLLBACK` di catch setelah INSERT; handler galat mencetak
  `[migrate] failed:` sebelum `process.exit(1)`. Salinan & symlink hanya di
  direktori sementara yang dibersihkan di `after`. Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (727/727 unit =
  714 + 13 baru, lint 0/0, build, CSP build produksi, smoke Playwright +
  PGlite 117 cek). Catatan proses: run gerbang pertama gagal di smoke oleh
  beban mesin bersama (suite test sesi lain berjalan, load 9 di 4 core; dev
  server tak responsif di tengah sesi — pola flake lingkungan yang tercatat
  di ROADMAP 2026-11-08); diulang setelah menunggu jendela load tenang dan
  hijau penuh tanpa perubahan apa pun. Dengan ini seluruh skrip `scripts/`
  yang punya logika (`migrate`, `check-csp`, `with-app-env`,
  `migration-plan`, `compare-databases`) sudah punya test langsung.

- 2026-11-15: PR #73 — test: test unit langsung gerbang CSP build produksi
  `scripts/check-csp.mjs` (fungsi murni `checkPage(html, csp)`, 25 test di
  `tests/check-csp.test.ts`, node:test murni, impor `.mjs` langsung), modul
  tidak berubah sama sekali (JSDoc yang ada sudah cukup untuk `checkJs`).
  Dikunci: direktif `script-src` ditemukan di awal maupun setelah `;`, nilai
  dipisah spasi dan di-trim (spasi ganda di dalam/val sekitar daftar tetap
  terbaca), tanpa direktif (string kosong, `default-src` saja, `script-src`
  tanpa spasi/nilai, directive di tengah policy tanpa `;`, nama direktif
  huruf besar) → tepat `['no script-src directive']`;
  `'unsafe-inline'`/`'unsafe-eval'` satu problem per nilai, inline selalu
  sebelum eval terlepas urutan policy dan sebelum problem per-script; nonce —
  cocok lolos, beda → hash, beda + hash diizinkan → lolos, nonce base64
  (`+`/`/`/`=`) utuh, nonce pertama policy menang; hash — `sha256-` dari isi
  persis (indentasi/baris baru ikut; hash isi ter-trim tidak cocok), satu
  hash untuk banyak tag sama, pesan memotong isi ke tepat 80 karakter;
  script eksternal — `https://` dan `//…` wajib `nonce="<nonce policy>"`
  (tanpa/beda → `external script without the nonce: <src>`), `src` lokal,
  `data:`, `ftp://` tidak diperiksa walau nonce salah; beberapa tag
  dikumpulkan urut dokumen; tag `<SCRIPT>` huruf besar + atribut tambahan
  (`TYPE`, `defer`, `nonce` di depan `src`) dikenali. Rough edge dikunci
  eksplisit sesuai perilaku aktual: `''.split(/\s+/) === ['']` membuat
  `script-src ;`/`script-src ` lolos guard "no directive" (berperilaku
  sebagai allowlist kosong — semua inline script dilaporkan), dan script
  eksternal tidak pernah dilaporkan bila policy tanpa nonce
  (`undefined !== undefined`). Catatan proses: dua klaim spekk keliru
  terhadap kode (`script-src ;` ≠ `no script-src directive`; spasi ganda
  justru dikenali karena nilai di-trim) — ditemukan dengan menjalankan
  modulnya dulu, test mengunci perilaku kode yang sebenarnya. Penjaga statis:
  `checkPage` diekspor, `main` hanya jalan saat
  `import.meta.url === file://${process.argv[1]}` (tidak ada fetch saat
  impor, tanpa `BASE_URL`), `PAGES` tepat tiga halaman publik
  (`/sign-in`, `/privacy`, `/forgot-password`). Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (714/714 unit,
  lint 0/0, build, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-15: PR #72 — test: test unit langsung wrapper `.env`
  `scripts/with-app-env.mjs` (27 test di `tests/with-app-env.test.ts`,
  node:test murni, impor `.mjs` langsung, tanpa database), modul tidak berubah
  perilaku. Dikunci: `parseDotEnv` — LF/CRLF, baris kosong/komentar penuh
  dibuang, kunci dan nilai di-trim, pemisah `=` pertama (`E=a=b` → `'a=b'`),
  baris tanpa `=` dan kunci kosong (`=bad`) dilewati, prefiks `export ` hanya
  bila diikuti whitespace (`export I=9` → `I`, `exportJ=10` tetap), kutip
  tunggal/ganda yang berpasangan dibuang, kutip tak berpasangan dipertahankan,
  satu kutip menjadi `''`, `#` setelah `=` bagian nilai, nilai kosong → `''`,
  duplikat nilai terakhir menang, tanpa interpolasi/escape; `projectRoot` =
  root repo (induk `scripts/`); `readDotEnv` — `.env` tidak ada → `{}`,
  direktori sementara berisi `.env` → hasil parse, tidak menggabungkan
  `process.env`; `exitStatusFromChild` — `0`/kode nonnol diteruskan,
  `null`/`undefined` → 1, sinyal menang atas kode (`SIGINT` 130, `SIGTERM` 143,
  `SIGHUP` 129, `SIGKILL` 137), sinyal tak dikenal → 129; CLI lewat
  `spawnSync` — tanpa argumen → 2 + usage, sukses → 0 + stdout anak, kode
  nonnol diteruskan, argumen verbatim tanpa interpretasi shell, perintah hilang
  → 127 + `[with-app-env] failed to run`, `.env` dibaca dari root wrapper
  (bukan cwd), dan `process.env` menang atas `.env` (wrapper disalin ke
  direktori sementara; `.env` repo tidak dibaca/ditulis). Catatan proses: CI
  pertama gagal di typecheck karena `tsconfig` `checkJs` kini memeriksa `.mjs`
  yang diimpor test (implicit `any`); modul hanya diberi anotasi JSDoc +
  `@ts-check` (tanpa perubahan runtime) lalu gerbang penuh dijalankan ulang.
  Tanpa perubahan skema/RPC/migrasi/dependensi. `npm run ci` hijau (689/689
  unit, lint 0/0, build, CSP build produksi, smoke Playwright + PGlite).

- 2026-11-15: PR #71 — test: test unit langsung helper bookkeeping migrasi
  `scripts/migration-plan.mjs` (17 test di `tests/migration-plan.test.ts`,
  node:test murni, impor `.mjs` langsung, tanpa database), modul tidak diubah.
  Dikunci: `migrationName` — basename POSIX (`migrations/0001_users.sql` →
  `0001_users.sql`, `migrations/auth/0002_auth.sql` → `0002_auth.sql`), nama
  tanpa folder apa adanya, path kosong/`migrations/`/`/` → `''` (bukan
  fallback `?? path`), backslash bukan pemisah (perilaku saat ini);
  `isMigrationFile` — hanya akhiran persis `.sql` (`a.sql` dan `.sql` true;
  `a.SQL`, `a.sql.bak`, `a.sqlite`, `migrations/auth`, `README.md`, `''`
  false); `pendingMigrations` — iterable (array/`Set`/generator) tanpa
  memutasi masukan, entri non-`.sql` dibuang, hasil `{ name, path }`
  mempertahankan path asli, urut `localeCompare` basename bukan urutan
  masukan, hanya nama di `applied` yang dilewati dan entri asing diabaikan,
  kunci selalu basename (`0001_auth.sql` melewati salinan di
  `migrations/auth/`, tetapi `auth/0001_auth.sql` tidak mencocokkan), dua path
  basename sama keduanya dikembalikan, masukan kosong → `[]`, filter
  `applied` setelah sort (urutan deterministik). Penjaga statis: kedua
  applier mengimpor `pendingMigrations` dari modul yang sama, tidak ada
  salinan `.split('/').pop()` di pemanggil, dan modul bebas impor. Tanpa
  perubahan perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (662/662 unit, smoke Playwright + PGlite tetap hijau).

- 2026-11-15: PR #70 — test: test unit langsung modul akses database
  server-only `src/lib/db.ts` (13 test di `tests/db.test.ts`, node:test
  murni), modul tidak diubah. PGlite palsu disuntikkan lewat
  `globalThis.__learngraphPglite__` sebelum impor dinamis, jadi bootstrap
  otomatis meng-`await` objek palsu (tanpa WASM atau `import.meta.glob`).
  Dikunci: `dbSource` — `'pglite'` saat `DATABASE_URL` kosong (seperti CI)
  dan saat hanya whitespace (nilai di-trim), `'postgres'` saat terisi lewat
  child process yang hanya mencetak `dbSource` tanpa memanggil `getDb()`
  atau membuka koneksi; `getDb()` — dengan `globalThis.window` terdefinisi
  melempar persis `'@/lib/db is server-only — use it from a server function.'`
  tanpa membuat/menyimpan instance dan tanpa menyentuh database, tanpa
  `window` dua panggilan mengembalikan objek Kysely yang sama dan
  menyimpannya di `__learngraphKysely__`; `ensureDbReady()` — menunggu
  promise PGlite yang sudah di-memoize (belum selesai sebelum promise
  dilepas, identitas promise tak berubah, tidak membuat instance Kysely);
  `dumpLocalJapaneseDatabase()` — tanpa `JAPANESE_LOCAL_ORIGIN` menolak
  persis `'Local backup is disabled.'` tanpa memanggil `dumpDataDir`, dengan
  env memanggil `dumpDataDir('gzip')` tepat sekali dan mengembalikan
  `Uint8Array` berisi byte yang sama (bukan `Blob`); env dan global
  dipulihkan. Penjaga statis: docblock server-only di awal modul, `dbSource`
  diturunkan dari `DATABASE_URL` ter-trim, bootstrap otomatis hanya bila
  `typeof window === 'undefined' && dbSource === 'pglite'`, cek `window`
  mendahului memoization, guard backup mendahului `dumpDataDir`. Tanpa
  perubahan perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (645/645 unit, smoke Playwright + PGlite tetap hijau).

- 2026-11-15: PR #69 — test: test unit langsung dua modul util kecil,
  `src/lib/utils.ts` (`cn`, 8 test di `tests/utils.test.ts`) dan
  `src/lib/uuid.ts` (`uuidv4`, 4 test di `tests/uuid.test.ts`), node:test
  murni, modul tidak diubah. Dikunci pada `cn`: tanpa argumen → `''`; string
  digabung berurutan; konflik Tailwind diselesaikan `tailwind-merge`
  (`p-2`+`p-4` → `p-4`, `text-sm text-red-500`+`text-lg` →
  `text-red-500 text-lg`, urutan sisa dipertahankan); kelas tak berkonflik
  tetap (`px-2`+`py-3`); `false`/`undefined`/`null` dibuang; bentuk objek dan
  array `clsx` bekerja; hasil selalu string. Dikunci pada `uuidv4`:
  `crypto.randomUUID` dipanggil tepat sekali tanpa argumen dan nilainya
  diteruskan apa adanya; hasil nyata cocok pola UUID v4 (36 karakter, versi 4,
  varian `[89ab]`) dan 1000 pemanggilan tidak berulang; galat sumber acak
  diteruskan tanpa fallback. Stub `crypto` dipasang lewat
  `Object.defineProperty` dan deskriptor asli dipulihkan per test. Tanpa
  perubahan perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (632/632 unit, 184 cek smoke).

- 2026-11-15: PR #68 — test: test unit langsung registri psikometrik
  `src/lib/graph/psychometrics.ts` (14 test di `tests/psychometrics.test.ts`,
  node:test murni), modul tidak diubah. Dikunci: 39 domain dalam urutan tetap
  (salinan eksplisit), kunci `PSYCHOMETRIC_DOMAINS` unik dan nilainya sama
  dengan kunci huruf kecil, `ALL_DOMAIN_IDS` = urutan nilai sumber,
  `DOMAIN_METADATA` tepat satu entri per id tanpa kunci asing; tiap metadata
  mengisi `id`/`name`/`description`/`educationalRelevance`, kategori salah satu
  dari 12 `DOMAIN_CATEGORIES`, dan `scoreInterpretation.low/mid/high` tidak
  kosong; partisi 12 kategori tanpa domain ganda (gabungan = 39),
  `getDomainsByCategory` memfilter dalam urutan registri dan kategori tak
  dikenal → `[]`, `getDomainMetadata` mengembalikan objek registri yang sama;
  `estimateCognitiveProfile` — fallback netral untuk skor kosong
  (`medium`/`medium`/`medium`/`mixed` karena 50), jendela 65/35 inklusif dan
  64/36 netral, tiap bidang membaca pasangan rumusnya (`executive_functions`
  ikut attention, `cognitive_abilities` ikut speed), angka telanjang legacy
  0–1/string/null/array diabaikan, `{ score: NaN }` menghasilkan `medium`
  karena rata-ratanya NaN (perilaku saat ini — bukan klaim validasi rentang);
  bentuk hasil tepat empat bidang. `getLearningStyleDescription` memakai frasa
  modalitas/sosial/pace persis dari sumber dalam template
  `You're a <frasa modalitas> who <sosial> and learns best <pace>.` (frasa
  modalitas sendiri sudah memuat "who …"), dan `secondary`/
  `feedbackPreference` tidak mengubah teks. Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (620/620 unit,
  177 cek smoke).

- 2026-11-15: PR #67 — test: test unit langsung dataset demo
  `src/lib/demo-data.ts` (25 test di `tests/demo-data.test.ts`, node:test
  murni tanpa PGlite), modul tidak diubah. Dikunci: `demoLearners` (3) — id
  unik `learner:demo-*`, userId unik `demo-*`, nama/email domain
  `@demo.learngraph.dev`, ISO `createdAt <= updatedAt`, enum sah di
  `learningStyle`/`cognitiveProfile`, `psychometricScores` tetap angka telanjang
  0–1 dan `traitScore` mengembalikan `undefined` untuk kelima trait (demo tetap
  netral), `tags` array string; `demoConcepts` (11) — id unik `concept:*`, teks
  wajib terisi, difficulty bulat 1–10, salah satu dari enam nama Bloom,
  `estimatedMinutes > 0`, ISO; `demoEdges` (11) — id unik, `from`/`to` merujuk
  konsep demo, tanpa self-edge, weight 0–1, graf asiklik (DFS), ISO;
  `demoKnowledgeStates` (18) — id unik, pasangan (learner, concept) unik,
  referensi ke learner/konsep demo, mastery bulat 0–100, confidence 0–1,
  reviewCount bulat ≥ 0, `createdAt <= lastReviewed < DEMO_DATA_AS_OF`, jumlah
  per learner alice 6 / bob 3 / carol 9 sebagai salinan eksplisit;
  `isServerlessEnvironment` — `VERCEL === '1'`, Lambda non-kosong,
  `DEMO_MODE === 'true'` → true, semua kosong (termasuk `'0'`/`''`/`'false'`)
  → false, env distub lalu dipulihkan. `shiftDemoDate` tidak diduplikasi
  (tetap di `tests/demo-seed.test.ts`). Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (606/606 unit,
  184 cek smoke).

- 2026-11-15: PR #66 — test: test unit langsung store Postgres
  `src/lib/graph/store.ts` (`PostgresGraphStore` + `tableForKey`, 11 test di
  `tests/graph-store.test.ts`, node:test; satu PGlite in-memory + isi
  `migrations/*.sql` asli via `applyMigrations(pgliteMigratable(pg), ...)` +
  `Kysely<GraphDatabase>` dengan `pgliteDialect`; baris `user` disisipkan untuk
  tiap owner uji karena `owner_id` ber-FK), modul tidak diubah. Dikunci:
  `tableForKey` — keenam prefiks → tabel persis (`learner:`/`concept:`/
  `edge:prereq:`/`edge:related:`/`state:`/`index:`), prefiks telanjang (yang
  dipakai scan) juga dirutekan, prefiks tak dikenal (`bogus:x`, string kosong,
  `edge:`, `edge:other:x`, `learners`) melempar `Unknown LearnGraph key
prefix: <key>` persis; `GRAPH_TABLES` tepat enam tabel dalam urutan itu.
  Konstruktor menolak ownerId kosong. `get`/`put`/`del`/`exists` — kunci absen →
  null/false, round-trip nilai, overwrite via konflik `(owner_id, key)`
  (nilai baru menang), del kunci absen tanpa galat. Semantik JSON LevelDB —
  properti bernilai `undefined` hilang (bukan `undefined` sebagai nilai) dan
  `Date` menjadi string ISO, diuji lewat kunci `index:`. Kolom ekstraksi
  diverifikasi dengan SQL mentah ke tabel (bukan lewat engine): `learner:` →
  `user_id`; `concept:` → `concept_id` + `domain` dari nilai (hilang/non-string
  → kolom null, JSON tetap utuh); `edge:prereq:` → `from_concept`/`to_concept`
  dari `value.from/to` (hilang → null, ikut diperbarui saat overwrite);
  `edge:related:` → `edge_id`; `state:` → `learner_id`/`concept_id` dari
  `value.userId/conceptId` (hilang → null); `index:` tanpa kolom ekstraksi
  (`select *` → tepat `owner_id`/`key`/`data`). Skan prefiks — hanya rentang
  `>= prefix` dan `< prefix+'\xFF'`, urutan byte collate "C" (`concept:a` <
  `concept:a:1` < `concept:ab` karena ':' < 'b'; kasus-sensitif `concept:A`
  terpisah; `'1' < '10' < '2'` byte-wise bukan numeric sort), `reverse`
  menurun, `limit` memotong, `listEntries` mengembalikan pasangan kunci-nilai.
  Isolasi di level store (bukan engine) — kunci identik pada dua owner menjadi
  dua baris (count SQL = 2), get/scan masing-masing hanya melihat miliknya,
  del satu pihak tak menyentuh pihak lain. `batch` — array kosong tanpa efek,
  put/del diterapkan berurutan dalam satu transaksi (put lalu del → hilang, del
  lalu put → nilai baru), op put dengan `value === undefined` dilewati (tidak
  menulis dan tidak menghapus), satu op melempar (prefiks tak dikenal) →
  seluruh transaksi digulung balik. `clear` menghapus baris owner itu di keenam
  tabel saja (owner lain utuh, diverifikasi per tabel); `close` memanggil
  `options.onClose` tepat sekali. Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (581/581 unit,
  187 cek smoke).

- 2026-11-15: PR #65 — test: test unit langsung modul scaffolding psikometrik
  `src/lib/graph/scaffolding.ts` (23 test di `tests/scaffolding.test.ts`,
  node:test murni; helper kecil pembuat `LearnerProfile` dari `{ scores,
learningStyle, cognitiveProfile }`), modul tidak diubah. Dikunci:
  `adjustForPsychometrics` — profil kosong semua default (0 / `normal` / `[]` /
  `mixed`); openness >70 +0.2 dan <30 −0.1 (30/50/70 netral);
  conscientiousness >70 `faster`, <30 `slower` + consideration struktur;
  neuroticism >70 −0.2 + consideration encouragement (70 tidak); extraversion

  > 70 kolaboratif dan <30 solo — teks consideration persis dari sumber dan
  > urutan push conscientiousness→neuroticism→extraversion dikunci lewat
  > kombinasi semua trait; `presentationStyle` mengikuti `learningStyle.primary`
  > (visual/auditory/kinesthetic; `reading` dan tanpa gaya → `mixed`); ekstrem
  > tercapai −0.3/+0.2 (clamp [−0.5, 0.5] tidak terjangkau → dijaga statis);
  > `scaffoldingStrategies` identik `selectScaffoldingStrategies` untuk profil
  > sama; skor dibaca lewat `traitScore` — id kanonis dan alias lama
  > (`openness_to_experience`, `neuroticism`) terbaca, angka telanjang 0–1
  > legacy dan entri tanpa skor diabaikan, kanonis menang atas alias.
  > `selectScaffoldingStrategies` — profil kosong tepat satu `worked_example`
  > (8, `general`); tiap kondisi menambah strateginya (visual_aids 9,
  > guided_practice 8 + hints 7, chunking 9, peer_discussion 6, analogy 7,
  > repetition 7, guided_practice 9 kinestetik) dengan `source: 'profile'`;
  > profil yang mengenai semua kondisi terurut priority menurun dengan sort
  > stabil (chunking, guided_practice kinestetik, worked_example,
  > guided_practice neuroticism, hints, analogy, repetition, peer_discussion);
  > ambang ketat di batas: neuroticism 60/61, extraversion 70/71, openness
  > 40/39. `calculatePsychometricMatch` — basis 0.5; abstrak (abstractness >0.7,
  > batas ketat) × openness >60 +0.2 / <40 −0.2 / 50 netral, konsep konkret
  > netral; cognitiveLoad >0.7 (batas ketat) × workingMemory `high` +0.15 /
  > `low` −0.15 / medium & tanpa cognitiveProfile netral; jendela [4,7]
  > inklusif pada `adjustedDifficulty = absolute + modifier×10` (4 dan 7
  > termasuk; 5+0.2×10=7 ya; 8 dan 5−0.2×10=3 tidak); maksimum tercapai 0.95
  > dan minimum 0.15; hasil `adjustForPsychometrics` dipakai langsung sebagai
  > argumen ketiga (modifier −0.2 mengeluarkan konsep absolute 5 dari jendela).
  > Penjaga statis: baris `Math.max(-0.5, Math.min(0.5, difficultyModifier));`
  > masih ada; `scaffolding.ts` mengimpor `traitScore` dari `trait-scores.ts`;
  > `education-graph-db.ts` tetap `import * as scaffolding` dan mendelegasikan
  > ketiga nama fungsi. Catatan proses: ekspektasi urutan awal keliru karena
  > sort stabil menempatkan `worked_example` (disisipkan pertama) sebelum
  > `guided_practice` pada priority sama; perbandingan angka float memakai
  > epsilon (0.1+0.2 ≠ 0.3 persis di IEEE754). Tanpa perubahan
  > perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (570/570 unit,
  > 187 cek smoke; `tests/scaffolding-source.test.ts` tetap utuh).

- 2026-11-15: PR #64 — test: test unit langsung allowlist metode graph yang
  boleh dipanggil browser `src/lib/graph/methods.ts` (`REMOTE_GRAPH_METHODS`,
  7 test di `tests/graph-methods.test.ts`, node:test murni), modul tidak
  diubah. Dikunci: tepat 46 nama dalam urutan sumber saat ini (salinan
  eksplisit di test — perubahan daftar harus disengaja dan terlihat di diff),
  semuanya string unik non-kosong tanpa duplikat; `open`/`close` (siklus
  hidup store lokal), `batch` (operasi mentah tanpa skema Zod), dan
  `addConceptsAndEdges` (jalur server-only) tidak boleh ada di daftar —
  keempatnya juga dipastikan tetap ada sebagai deklarasi method engine supaya
  lock tetap bermakna; setiap nama muncul sebagai deklarasi method
  `(<async>)? <nama>(` di `src/lib/graph/education-graph-db.ts` (async maupun
  sinkron — `predictDecay`/`scheduleNextReview`/`adjustForPsychometrics`/
  `selectScaffoldingStrategies` dikunci eksplisit tanpa async). Penjaga statis
  wiring: `methods.ts` bebas impor runtime (hanya `import type`, aman di
  bundle browser); `graph.functions.ts` memakai `method:
z.enum(REMOTE_GRAPH_METHODS)` (bukan `z.string()`) dan mengambil graph
  lewat `graphForOwner(context.userId)`; `createRemoteGraphDB` di
  `DBContext.tsx` membangun proxy dengan mengiterasi `REMOTE_GRAPH_METHODS`
  (tidak ada nama method hardcoded, termasuk yang terlarang) dan meneruskan
  `{ method, args }` hasil `JSON.parse(JSON.stringify(args ?? []))`. Catatan
  proses: typecheck menolak `methods.includes(name)` karena salinan terinfer
  array union literal — diperbaiki dengan mengetik salinan `string[]`
  (commit kedua), lalu CI penuh hijau. Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (547/547 unit,
  184 cek smoke).

- 2026-11-15: PR #63 — test: test unit langsung penerap migrasi PGlite
  `src/lib/migrations.ts` (`applyMigrations` + `pgliteMigratable`, 11 test di
  `tests/migrations.test.ts`, node:test murni), modul tidak diubah.
  `MigratableDb` palsu mencatat `exec`/`query`/`transaction` (SQL, parameter,
  penanda transaksi) dan memberi satu objek tx per migrasi; objek mirip PGlite
  untuk adapter. Dikunci: `exec` tabel `_migrations` persis lalu `query`
  `select name from _migrations` (files kosong = hanya dua panggilan itu);
  hanya `.sql`, nama = basename (`migrations/auth/0001_auth.sql` cocok dengan
  baris `0001_auth.sql`), entri non-`.sql` diabaikan; urutan deterministik
  menurut basename (`localeCompare`, termasuk beda huruf besar/kecil), migrasi
  yang sudah tercatat dilewati tanpa tulisan bookkeeping; tiap migrasi satu
  transaksi `tx.exec(<isi berkas>)` + `insert into _migrations (name) values
($1)`; galat `exec` maupun insert diteruskan dan migrasi berikutnya tidak
  dicoba; `pgliteMigratable` meneruskan teks/parameter apa adanya, `query` hanya
  mengembalikan `{ rows }`, `transaction` memanggil `pg.transaction` sekali dan
  meneruskan nilai kembalian, callback memakai objek transaksi (bukan `pg`
  luar). Tanpa perubahan perilaku/skema/RPC/migrasi/dependensi. `npm run ci`
  hijau (540/540 unit, smoke 177 cek).

- 2026-11-15: PR #62 — test: test unit langsung dialect PGlite
  `src/lib/pglite-dialect.ts` (17 test di `tests/pglite-dialect.test.ts`,
  node:test murni), modul tidak diubah. Klien palsu `{ query }` mencatat
  SQL/parameter dan mengembalikan `{ rows, affectedRows }` yang bisa diatur;
  `CompiledQuery` dari `kysely`. Dikunci: adapter/compiler/introspector
  Postgres + driver lazy (factory belum dipanggil saat dialect dibuat); `init()`
  dan acquire pertama memanggil `getClient` sekali, acquire berikutnya tidak;
  satu koneksi pada satu waktu dengan penunggu FIFO menerima koneksi yang sama,
  koneksi baru setelah antrean kosong, dan `Invalid connection` untuk koneksi
  asing; `begin` / `start transaction isolation level <level>` / `commit` /
  `rollback` tanpa parameter; `executeQuery` meneruskan SQL+parameter apa
  adanya dan menambah `numAffectedRows: BigInt(n)` hanya bila `affectedRows`
  truthy (0/undefined tidak); `streamQuery` menolak `chunkSize` tidak sah
  dengan `chunkSize must be a positive integer` tanpa memanggil klien, memecah
  baris berurutan, dan nol yield untuk hasil kosong; `destroy()` tidak memanggil
  `client.close()` dan acquire berikutnya memakai `getClient` lagi. Tanpa
  perubahan perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (529/529
  unit, 177 cek smoke).

- 2026-11-15: PR #61 — fix: `interpretation` di `src/lib/assessments.ts` tidak
  lagi memakai `subscales[x] || 50` (nilai sah 0 dianggap "tidak ada" → 50),
  melainkan `?? 50` di kelima kuis ber-subskala (`attachment_style.full`,
  `information_processing.full`, `metacognition.full`, `political_ideology.full`,
  `cultural_values.full`). Dikunci di `tests/assessments.test.ts` (19 → 26):
  attachment semua `min` = 83 dengan teks persis `Secure attachment
(Anxiety=0, Avoidance=33).`, semua `max` = 17 dengan `Anxiety=100,
Avoidance=67`; information processing analytical 0 → `Holistic/Global` +
  `Analytical/Sequential=0`; metacognition knowledge 0 → `Regulation of
Cognition` + `Knowledge of Cognition=0`; political care/fairness 0 dengan
  binding tengah menyebut orientasi binding; cultural power distance/uncertainty
  0 menyebut egalitarian dan nyaman dengan ambiguitas; jawaban `{}` pada kelima
  kuis tetap tidak melempar dan menghasilkan teks tidak kosong. Tanpa perubahan
  `calculateScore`, registry, label, skema, RPC, migrasi, atau dependensi.
  `npm run ci` hijau (512/512 unit, 177 cek smoke).

- 2026-11-15: PR #60 — test: test unit langsung registri & skor psikometrik
  `src/lib/assessments.ts` (19 test di `tests/assessments.test.ts`, node:test
  murni), modul tidak diubah. Dikunci: 39 domain dalam urutan tetap dengan
  kunci = `quick.domainId` = `full.domainId`; `getQuickAssessments()` /
  `getFullAssessments()` 39 objek berurutan dan identik; `getAssessment`
  identik / `undefined` untuk domain tak dikenal; 78 kuis (minimal satu
  pertanyaan, id unik, teks/subscale/metadata tidak kosong); skala bulat
  `min < max`, label satu per nilai atau dua ujung, dan dua skala berlabel
  titik (`dark_triad_narcissism.quick` indeks 0/6,
  `life_satisfaction.quick` indeks 0/5/10) dikunci eksplisit agar kuis lain
  tidak memakai posisi label kosong; `calculateScore` semua `min`/semua
  `max`/`{}` bilangan bulat 0–100; item `reverseScored` tidak pernah
  menaikkan skor; `attachment_style.full` semua `min` = 83, semua `max` = 17,
  dan keempat gaya attachment terjangkau dengan `Anxiety=`/`Avoidance=`;
  `interpretation` 0/50/100 tanpa jawaban selalu tidak kosong dan tidak
  melempar; 8 kategori mencakup 39 domain tepat sekali. Temuan (tidak
  diperbaiki di PR test ini, dicatat sebagai tugas berikutnya):
  `subscales[x] || 50` membuat subskala sah 0 tampil/terklasifikasi sebagai 50
  (attachment semua `min`: skor 83 tetapi teks "Anxious-Preoccupied ...
  Anxiety=50"). Tanpa perubahan perilaku/skema/RPC/migrasi/dependensi.
  `npm run ci` hijau (505/505 unit, 184 cek smoke; cek kuis dan fokus Tab
  tetap).
- 2026-11-15: PR #59 — test: test unit langsung jebakan Tab dialog
  `src/lib/focus-trap.ts` (`trapTabKey`, 20 test di
  `tests/focus-trap.test.ts`, node:test murni), modul tidak diubah. Fake DOM
  minimal mewarisi `FakeNode`; `globalThis.Node` dan `globalThis.document`
  distub lalu dipulihkan di `after`. Dikunci: key selain `Tab` dan
  `container === null` → tanpa `preventDefault()`/fokus; kandidat dari
  `querySelectorAll` dengan selector persis `FOCUSABLE`, disaring
  `getClientRects().length > 0`, urutan DOM dipertahankan, elemen tersembunyi
  tak pernah difokuskan; tanpa kandidat terlihat → `preventDefault()` +
  `container.focus()` (Tab & Shift+Tab, container kosong); Tab dari luar/di
  kandidat terakhir → kandidat pertama, kandidat tengah/pertama/container/
  wrapper di dalam tidak dicegat; Shift+Tab dari luar/di kandidat pertama/di
  container → kandidat terakhir, kandidat tengah/terakhir/wrapper tidak
  dicegat; elemen aktif bukan `instanceof Node` dianggap di luar; kandidat
  tunggal membungkus ke dirinya sendiri. Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (486/486 unit,
  177 cek smoke; cek "Tab stays inside the quiz dialog" tetap).
- 2026-11-15: PR #58 — test: test unit langsung fokus setelah hapus baris
  admin `src/lib/focus-after-delete.ts` (`rememberRowFocus`/`restoreRowFocus`,
  19 test di `tests/focus-after-delete.test.ts`, node:test murni), modul tidak
  diubah. Fake DOM minimal + stub `window`/`document`/`requestAnimationFrame`
  (antre frame manual) yang dipulihkan di `after`. Dikunci: memo
  `{ row, list, rowIndex, buttonIndex }` (indeks tombol termasuk disabled;
  leluhur `tr`/`li`/`[data-row]`; tanpa baris/daftar → `null`); `null` atau
  tanpa `window` → tanpa frame; selama baris masih terhubung frame dijadwalkan
  ulang tanpa mencuri fokus; baris pengganti `rows[min(rowIndex, rows.length -
1)]` dan tombol aktif ke-`min(max(0, buttonIndex), buttons.length - 1)`;
  daftar/baris kosong atau daftar tak terhubung → fokus `main h1` dengan
  `tabindex="-1"` hanya bila belum ada; tidak mencuri fokus bila pengguna sudah
  pindah, tetapi tetap memulihkan bila elemen terfokus ikut terputus. Tanpa
  perubahan perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (466/466 unit, 177 cek smoke; cek a11y fokus setelah hapus baris tetap).
- 2026-11-15: PR #57 — test: test unit langsung modul email
  `src/lib/email.ts` (17 di `tests/email.test.ts`, node:test murni), modul
  tidak diubah. Dikunci: `emailConfigured()` (kedua variabel wajib, trim,
  whitespace-only = kosong); `passwordResetAvailable()` (terkonfigurasi atau
  `NODE_ENV` bukan persis `production`); `sendEmail` terkonfigurasi = tepat
  satu POST ke `https://api.resend.com/emails` dengan `authorization: Bearer
<key>`, `content-type: application/json`, body `{from, to: [penerima],
subject, text}` ter-trim, resolve pada OK, galat `Email provider refused the
message (HTTP <status>).` tanpa retry; jalur dev tanpa konfigurasi resolve
  tanpa memanggil fetch (stub melempar), log dev, outbox `DEV_EMAIL_OUTBOX`
  satu baris JSON `{to, subject, text, at}` ISO yang di-append (tidak menimpa),
  tanpa file bila variabel kosong; produksi tanpa konfigurasi menolak `Email
is not configured on this server.`; builder reset/verifikasi berbahasa
  Inggris, memuat URL, tanpa rahasia server lain. `fetch`/env distub dan
  dipulihkan, outbox di `os.tmpdir()`. Tanpa perubahan
  perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau (447/447 unit,
  smoke tetap).
- 2026-11-15: PR #56 — refactor: keputusan isolasi lintas situs
  `assertSameSiteRequest` diekstrak ke helper murni
  `sameSiteAllowed(site, dest, mode, method): boolean`
  (`src/lib/auth/same-site.ts`, tanpa impor apa pun) agar teruji langsung dari
  Node; `isolation.server.ts` tetap file `.server.ts` pengimpor
  `@tanstack/react-start/server`, tetap melempar `CrossSiteRequestError`
  (nama class tak berubah, tetap di `EXPECTED_NAMES` `src/lib/errors.ts`),
  `middleware.ts` tak berubah. Test baru `tests/same-site.test.ts` (15):
  tabel keputusan (diizinkan: tanpa `sec-fetch-site` klien non-browser,
  `same-origin`, `same-none`, navigasi GET top-level walau lintas situs —
  callback OAuth; ditolak: ter-skrip `same-site`/`cross-site` termasuk form
  POST, navigate GET `object`/`embed`, navigate non-GET, GET tanpa navigate,
  nilai header tak dikenal), ekuivalensi dengan snapshot beku keputusan
  pra-ekstraksi untuk seluruh 1512 kombinasi site×dest×mode×method, dan
  penjaga statis (helper bebas impor; hanya `.server.ts` di `src/lib/auth/`
  boleh mengimpor `@tanstack/react-start/server`; `authMiddleware` tetap
  memanggil `assertSameSiteRequest()` sebelum `requireUserId()`). Tanpa
  perubahan perilaku/skema/RPC/migrasi/dependensi. `npm run ci` hijau
  (430/430 unit, smoke tetap).
- 2026-11-15: PR #55 — test: handler API publik baca-saja M4
  (`apiLearners`/`apiContext`, `src/lib/api/v1.ts`) kini punya test unit
  langsung `tests/api-v1.test.ts` (13) sebagai handler sungguhan di atas satu
  PGlite yang disuntikkan ke global `__learngraphPglite__` yang di-memoize
  `getDb()` (key, workspace, dan permintaan berbagi satu database persis
  seperti server berjalan); resolve hook `registerHooks` di file test memetakan
  impor dinamis ekstensi-less ala Vite (`import('../db')`) ke `.ts` untuk Node
  murni, tanpa menyentuh kode aplikasi. Dikunci: 401 tanpa/malformed
  `Authorization` (header `www-authenticate: Bearer`, `cache-control:
no-store`) + 401 key dicabut; isolasi antar-akun di `learners` dan `context`
  (404 lintas akun, isi brief tak menyebut akun lain); bentuk `learners`
  persis `{ learners: [{ id, name, example }] }` (`example` hanya `demo-*`,
  nama jatuh ke id); default learner = non-`demo-*` pertama (fallback pelajar
  contoh, 404 akun kosong); konsep by id/nama case-insensitive + "Builds on";
  404 tak dikenal; 400 setelah batas 128/200 (tepat di batas tetap 404);
  `q` dipotong 1000 (kata kunci di luar → `general`); respons memuat
  `learner/concept/queryType/tokens/context`; jumlah baris 6 tabel graph tak
  berubah; 60 req/menit per key → ke-61 429, key lain tak terdampak, kedua
  endpoint berbagi. Tanpa perubahan perilaku/skema/RPC/migrasi. `npm run ci`
  hijau (415/415 unit, smoke tetap).
- 2026-11-15: PR #54 — feat: batas percobaan masuk **per akun** (20/15 menit
  per email, kunci `account-sign-in:<sha256(email)>` di tabel `rateLimit` yang
  sudah ada) berjalan bersama batas per IP; upsert atomik per percobaan dengan
  jendela tetap 15 menit (penolakan tidak memperpanjang jendela), 429 +
  `x-retry-after` sebelum Better Auth dipanggil, sukses masuk menghapus
  penghitung, email dinormalkan (trim/lowercase/≤254/rusak tak dihitung), body
  via `request.clone()`, degradasi senyap ke batas IP saat tabel gagal, modul
  tanpa `console`. Modul `src/lib/auth/account-rate-limit.ts`, gate
  `withAccountSignInLimit` di `src/routes/api/auth/$.ts`. Test baru
  `tests/account-rate-limit.test.ts` (10); test IP lama tetap hijau.
  `npm run ci` hijau (402/402 unit, 177 cek smoke). Baris backlog P1 #7
  dicoret.
- 2026-11-14: PR #53 — feat: laporan diri yang mengubah penguasaan (`got-it`/
  `started` → `lesson`, `remembered`/`forgot` → `review`) kini menambah satu
  entri `interactions` di patch `setKnowledgeState` yang sama (`duration: 0`,
  `timestamp` server); `snooze`/`unsnooze` tidak. Helper murni
  `sanitizeInteractions` (`src/lib/graph/interactions.ts`) hanya menerima
  timestamp ISO, tipe sah, durasi finite ≥ 0, skor 0–100, Bloom 1–6, catatan
  ≤ 500 karakter, membuang entri rusak, mempertahankan urutan, dan menyimpan
  1000 entri terakhir. Guard D5/event log/`masterySource`/respons `{ mastery }`
  dan UI tidak berubah; tanpa RPC/skema/migrasi. Test baru
  `tests/interactions.test.ts` (10). `npm run ci` hijau (392/392 unit, 177 cek
  smoke). Baris backlog P0 #1 "riwayat interaksi" dicoret.
- 2026-11-14: PR #52 — chore: `DBProvider`/`ThemeProvider` dipisah ke modul
  komponen sendiri (`src/lib/DBProvider.tsx`,
  `src/lib/ThemeProvider.tsx`), context murni ke `src/lib/db-context.ts`/
  `src/lib/theme-context.ts`. `DBContext.tsx` tetap jalur impor hook (25
  pemanggil tak berubah) + `createRemoteGraphDB`; `theme.tsx` tetap
  `useTheme` + `NO_FLASH_SCRIPT` (konstanta lokal menyalin teks dari
  `theme-script.ts` agar hash CSP tetap satu sumber). `__root.tsx` memakai
  modul provider baru dengan urutan mount dan key per akun yang sama.
  Pengecualian `files: [...]` di `eslint.config.mjs` dihapus; lint tetap
  0 warning. Test baru `tests/provider-split.test.ts` (5 penjaga statis).
  Tanpa perubahan perilaku/skema/RPC/migrasi. `npm run ci` hijau (382/382
  unit, 180 cek smoke). Baris backlog P1 #6 dicoret.
- 2026-11-14: PR #51 — feat: pilihan **Explore the example learners first** kini
  disimpan per akun di meta graph (`ui:onboarding-skipped`) lewat
  `getOnboardingSkipped`/`setOnboardingSkipped`
  (`src/server/onboarding.functions.ts`, `authMiddleware` +
  `graphForOwner`), jadi onboarding tidak muncul lagi di perangkat lain.
  `localStorage` tetap jalur cepat; salinan lokal yang belum ada di server
  dimigrasikan sekali; server `true` menang saat lokal kosong; pembaca murni
  `readOnboardingSkipped` hanya menerima `{ skipped: true }`; tanpa sesi tak
  ada panggilan/tulisan; `learners.length === 0` tetap tidak bisa dilewati.
  Tanpa tabel/kolom/RPC/migrasi. Test onboarding 13 → 18 (helper, isolasi akun
  di satu database PGlite, penjaga statis) + smoke tanpa salinan lokal dan
  akun lain di browser yang sama. `npm run ci` hijau (377/377 unit, 180 cek
  smoke). Baris backlog P0 #2 "lewati" dicoret.
- 2026-11-14: PR #50 — feat: tombol **Refresh example data** di Admin →
  Learners untuk workspace yang di-seed sebelum putaran #17 (backlog P0 #2).
  Tombol hanya muncul bila ada state contoh bertanggal pra-#17
  (`lastReviewed` ≤ `DEMO_DATA_AS_OF`), meminta konfirmasi di halaman, lalu
  menggeser `firstSeen`/`lastReviewed`/`nextReview` pelajar `demo-*` relatif
  ke sekarang dengan `shiftDemoDate`; mastery, `reviewCount`,
  `masterySource`, miskonsepsi, dan interaksi tidak berubah, dan pelajar
  buatan pengguna tidak pernah disentuh. Idempoten: setelah sekali jalan
  tanggal melewati cutoff sehingga tombol hilang dan jalan kedua menulis 0.
  Rencana awal `setKnowledgeState` ternyata benar ditolak guard D5 karena
  semua konsep contoh bersoal; jalan amannya satu server function tanpa
  argumen (`refreshExampleData`) + helper murni `demoRefreshPlan`
  (`src/lib/demo-refresh.ts`) dan `refreshDemoStateDates`
  (`src/lib/graph/seed.ts`), tanpa method RPC/skema/migrasi baru. UI Inggris
  (D2), `role="status"`/`role="alert"`, `aria-busy`, target 40 px, fokus ke
  pesan hasil. Test baru `tests/demo-refresh.test.ts` 12 (helper + engine
  PGlite + penjaga statis) dan cek smoke akun terpisah (state 2024 → tombol →
  konfirmasi → tanggal berubah, mastery/reviewCount tetap, tombol hilang,
  tanpa error). `npm run ci` hijau (install, typecheck, lint 0/0, 371/371
  unit, build, CSP build produksi, 178 cek smoke).
- 2026-11-13: PR #49 — feat: ekspor seluruh workspace (backlog P0 #6). Tombol
  **Download workspace (JSON)** di Admin → Learners membuat satu file
  `learngraph.workspace-export` v1 di perangkat: semua learner akun itu
  (profil, subjek, seluruh knowledge state termasuk konsep terhapus) plus
  semua konsep dan edge prasyarat workspace. Builder murni
  `buildWorkspaceExport`/`workspaceExportFileName`
  (`src/lib/workspace-export.ts`) defensif (state yatim tidak ikut, tiap
  learner hanya menerima state miliknya) dan hanya memuat data yang
  diberikannya RPC baca terikat akun — tanpa server function/skema/migrasi
  baru. Status `role="status"`, galat `role="alert"`, `aria-busy`, target
  sentuh 40 px, bahasa Inggris; workspace kosong tetap mengunduh file sah
  dengan pesan "this workspace is empty". Test unit 8
  (`tests/workspace-export.test.ts`, termasuk penjaga statis halaman) + cek
  smoke akun utama dan akun kosong. `npm run ci` hijau (install, typecheck,
  lint 0/0, unit, build, CSP, smoke).
- 2026-11-13: PR #47 — Kerangka aplikasi (sidebar + bar atas/laci + placeholder)
  tampil sejak paint pertama selagi workspace disiapkan, menggantikan layar
  penuh tanpa sidebar di 16 halaman (`WorkspaceLoading`). Pesan status lama
  tetap `role="status"`, tanpa `<h1>` palsu dan tanpa sidebar ganda; kunjungan
  berikutnya tetap tidak menunggu. Test unit statis 3 + smoke baru yang
  menahan `seedDemoData` dan menunggu keadaan (sidebar + status, lalu halaman
  menggantikan; satu sidebar/`<h1>`, tanpa error). Tanpa migrasi. Sekalian
  higien backlog: baris "mulai tanpa data demo" dan "tabel admin jadi kartu di
  ponsel" dicoret (sudah selesai 2026-11-08, tertinggal).
- 2026-11-13: PR #39 — Loop self-improve dibuat (automation/): self-improve.sh
  (loop opencode run satu tugas per sesi, deteksi kuota + fallback model,
  worktree terpisah, flock satu instance), TASK_PROMPT.md (konstitusi sesi:
  gerbang `npm run ci` utuh, PR ke main, dilarang item keputusan pemilik/🔒/
  migrasi skema), state.md (file ini), README.md, unit systemd, dan
  `automation/log/` di-gitignore. Tugas pertama: alasan ZPD berisi nama
  konsep (backlog P0.4).
- 2026-11-13: PR #40 — fix: alasan zona "too_hard" dari engine memuat nama
  konsep, bukan id mentah (helper murni `missingPrereqReason` di
  `src/lib/gaps.ts`; peta nama dibangun sekali per `computeZPD`, tanpa N+1);
  test unit helper + test engine; backlog P0.4 dicoret.
- 2026-11-13: PR #41 — fix: pilihan learner aktif disimpan per akun
  (`learngraph.activeLearner:<userId>`), bukan satu kunci global per browser
  (backlog P0.1). Sesi diambil di dalam `useActiveLearner` via `useSession()`
  — keenam pemanggil tak berubah. Migrasi sekali: kunci lama dibaca sebagai
  kandidat bila kunci per-akun kosong (tetap divalidasi `resolveActiveLearner`),
  tidak pernah dihapus/ditulis lagi. Helper murni `activeLearnerKey` +
  `nextActiveLearner` (placeholder learner pertama tidak menimpa pilihan
  per-akun begitu sesi termuat; pilihan klik pengguna tetap menang).
  `resolveActiveLearner` tak berubah (test lamanya utuh). Test unit 7 → 18.
- 2026-11-13: PR #42 — fix: kuis tunggal & batch bertanya dulu sebelum
  menimpa nilai topik yang labelnya "Set by you" (backlog P0.2). Helper murni
  `manualTopicsAtRisk` + `topicListLine` di `src/lib/quiz.ts`; langkah
  konfirmasi di dalam dialog kuis / panel batch (bukan `window.confirm`),
  fokus dikelola; hasil kuis menimpa hasil kuis tetap tanpa konfirmasi
  (regresi putaran #24 dijaga); `persistScores`/server function tak berubah.
  Test quiz 13 → 19. Sekalian higien backlog: baris fokus-Tab dialog kuis
  dicoret (sudah selesai 2026-11-08, commit d6477b6, terlewat).
- 2026-11-13: PR #43 — feat: penundaan review bisa diakhiri **per item**
  dari ringkasan Today (backlog P0 #1). Daftar kecil di bawah ringkasan
  (nama konsep + **Review it now** per item) memakai `recordStudyOutcome`
  outcome `'unsnooze'` yang sama; **Review them now** tetap ada bila >1;
  helper murni `namedSnoozedReviews` (`src/lib/gaps.ts`) + `conceptNameMap`
  sekali saat `load` (bentuk `SnoozedReview` tak berubah); fokus pindah ke
  review yang kembali / judul **Review now** bila kosong, kegagalan simpan
  membiarkan item tetap di daftar; pesan/fokus tak bocor saat ganti learner.
  Test unit baru 2 (`tests/snoozed-display.test.ts`), smoke lama hijau tanpa
  perubahan. `npm run ci` 328/328 unit, 172/172 smoke. Tanpa migrasi.
- 2026-11-13: siklus 6 — fix: gaya belajar turunan hanya disimpan bila
  kelima topik kunci terisi. Helper murni `hasLearningStyleInputs`
  (`src/lib/graph/psychometrics.ts`) menerima hanya `{ score }` angka finite
  0–100 untuk `learning_styles`, `big_five_openness`, `big_five_extraversion`,
  `big_five_conscientiousness`, `big_five_neuroticism`;
  `computeAndStoreLearningStyle` dan `computeAndStoreDerivedProfiles` melewati
  penulisan `learningStyle` bila guard false (nilai lama utuh, profil baru
  tanpa gaya belajar), sementara `cognitiveProfile` tetap dihitung dan profil
  tetap disimpan. `deriveLearningStyle`/RPC/skema tak berubah. Test
  `tests/profile-traits.test.ts` 4 → 8; smoke Profile kini mengunci bahwa
  menyimpan tanpa topik kunci **tidak** mengarang gaya belajar. `npm run ci`
  hijau: typecheck, lint 0/0, 333/333 unit, build, CSP, 171/171 smoke. PR #44.
- 2026-11-13: PR #45 — feat: "Ways to learn it" di Recommendations menunjukkan
  asal tiap saran (sisa backlog P0 #4). `ScaffoldingStrategy` mendapat
  `source?: 'profile' | 'general'` (aditif, tanpa skema/RPC/migrasi);
  `selectScaffoldingStrategies` menandai `worked_example` = `general` dan semua
  strategi kondisi (gaya belajar, Big Five, `cognitiveProfile`) = `profile`
  tanpa mengubah `priority`, `reason`, jumlah, atau urutan. Chip kini memuat
  teks kecil **Always suggested** / **From your profile** (bukan hanya
  `title`); chip tanpa `source` tampil seperti dulu. Test baru
  `tests/scaffolding-source.test.ts` (6) + 2 cek smoke (Sari tanpa saran
  profil hanya "Always suggested"; Alice dengan gaya visual tersimpan melihat
  "From your profile"). `npm run ci` hijau: typecheck, lint 0/0, 339/339 unit,
  build, CSP, 164 cek smoke.
- 2026-11-13: PR #46 — fix: simpan admin psikometrik memakai helper
  `derivedProfilesFromScores` yang sama dengan My Profile, jadi gaya belajar
  tidak lagi dikarang/ditulis dari topik parsial (nilai manual utuh) sementara
  `cognitiveProfile` tetap selalu diperbarui; `computeAndStoreLearningStyle`
  dan `computeAndStoreDerivedProfiles` ikut memakai helper itu. Test baru
  `tests/admin-derived-profiles.test.ts` (9). Sekalian higien backlog: baris
  mode "Automatic"/"Set, then adjust" dicoret setelah verifikasi opsi memang
  sudah disembunyikan. `npm run ci` hijau.

## Blokiran

(tidak ada)
