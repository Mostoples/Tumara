/* ============================================================
   TUMARA — Produktivitas per Pekerjaan/Aktivitas (jalur Umum)
   ------------------------------------------------------------
   Rute `produktif` (umum-app.html). Tile "Produktivitas" di Beranda
   membuka hub ini: pengguna MEMILIH pekerjaan/aktivitas yang ingin
   dikerjakan SAAT ITU (satu akun bisa punya banyak pekerjaan — tak ada
   lagi pilih pekerjaan permanen, lihat UMUM_ALL_JOBS di js/umum-auth.js),
   lalu masuk ke modul-modul khusus peran itu (tab).

   Daftar peran & modul mengikuti dokumen revisi client (Des 2026):
     A. Entrepreneur · B. Guru · C. IRT · D. Pedagang Online Shop ·
     Freelancer/Kreator · Pelajar/Mahasiswa · Pekerja Kantoran ·
     Pengelola Acara/Komunitas/UMKM Jasa.

   Semua modul dibangun dari SATU mesin generik berbasis konfigurasi
   (PK_ROLES di bawah) — tiap modul = satu koleksi pribadi
   users/{uid}/pk_<peran>_<modul> + daftar field + "kind" tampilan:
     list    — daftar kartu; opsional: centang selesai (done), alur
               status (status), checklist per item (field lines+check),
               pengelompokan + progres (group), filter chip (filter).
     ledger  — pembukuan masuk/keluar per bulan + ringkasan selisih.
     stock   — stok barang, tombol ± & peringatan restock (≤ minimal).
     metric  — target vs capaian (progress bar).
     weekly  — jadwal mingguan dikelompokkan per hari.
     routine — rutinitas harian dengan centang "hari ini".
     menu    — menu makan + daftar belanja otomatis dari bahan.
     hours   — log jam kerja + batas jam/hari (anti-burnout).
     link    — tab yang membuka rute lain (mis. Timer Fokus).
   Menambah modul baru cukup menambah entri konfigurasi.
   ============================================================ */

const PK_DAYS = [ // urutan Senin → Minggu; v = Date.getDay()
  { v: 1, id: 'Senin', en: 'Mon' }, { v: 2, id: 'Selasa', en: 'Tue' }, { v: 3, id: 'Rabu', en: 'Wed' },
  { v: 4, id: 'Kamis', en: 'Thu' }, { v: 5, id: 'Jumat', en: 'Fri' }, { v: 6, id: 'Sabtu', en: 'Sat' },
  { v: 0, id: 'Minggu', en: 'Sun' }
];

// Helper label dwibahasa: ['Indonesia', 'English'] → teks sesuai bahasa aktif.
const pkL = a => Array.isArray(a) ? tr(a[0], a[1]) : (a || '');
// Opsi select: [nilai, labelID, labelEN, extra?]
const pkO = (v, id, en, x = {}) => ({ v, l: [id, en || id], ...x });

// Field yang sering dipakai ulang.
const PKF = {
  tanggal: (req = false) => ({ k: 'tanggal', l: ['Tanggal', 'Date'], t: 'date', req, show: 'date', def: () => todayStr() }),
  tenggat: () => ({ k: 'tenggat', l: ['Tenggat', 'Deadline'], t: 'date', show: 'due' }),
  jam: () => ({ k: 'jam', l: ['Jam', 'Time'], t: 'time', show: 'meta' }),
  catatan: () => ({ k: 'catatan', l: ['Catatan', 'Notes'], t: 'textarea', show: 'body' }),
  tautan: () => ({ k: 'tautan', l: ['Tautan', 'Link'], t: 'url', show: 'link', ph: 'https://…' }),
};

// Konfigurasi notulen rapat — dipakai Entrepreneur & Pekerja Kantoran.
const pkRapat = (key) => ({
  key, kind: 'list', icon: 'people-outline', label: ['Catatan Rapat', 'Meeting Notes'],
  desc: ['Simpan keputusan penting & daftar tindak lanjut (action items) yang jelas.', 'Keep key decisions & clear action items.'],
  fields: [
    { k: 'judul', l: ['Topik rapat', 'Meeting topic'], t: 'text', req: true },
    PKF.tanggal(true),
    { k: 'peserta', l: ['Peserta', 'Attendees'], t: 'text', show: 'meta' },
    { k: 'keputusan', l: ['Keputusan penting', 'Key decisions'], t: 'textarea', show: 'body' },
    { k: 'aksi', l: ['Action items (satu per baris)', 'Action items (one per line)'], t: 'lines', check: true }
  ],
  sort: (a, b) => (b.tanggal || '').localeCompare(a.tanggal || '')
});

const PK_ROLES = [
  /* ---------- A. ENTREPRENEUR ---------- */
  {
    key: 'entrepreneur', icon: 'trending-up-outline', tone: 'fin',
    label: ['Entrepreneur', 'Entrepreneur'], desc: ['Proyek, rapat & target bisnis', 'Projects, meetings & business targets'],
    modules: [
      {
        key: 'proyek', kind: 'list', icon: 'flag-outline', label: ['Proyek & Milestone', 'Projects & Milestones'],
        desc: ['Bagi target besar bisnis jadi tahapan kerja & pantau progres tim atau diri sendiri.', 'Break big business goals into milestones & track progress.'],
        fields: [
          { k: 'proyek', l: ['Proyek', 'Project'], t: 'text', req: true, datalist: true },
          { k: 'judul', l: ['Tahapan / milestone', 'Milestone'], t: 'text', req: true },
          { k: 'pic', l: ['Penanggung jawab', 'Owner'], t: 'text', show: 'meta', ph: ['mis. Saya, Tim Marketing', 'e.g. Me, Marketing team'] },
          PKF.tenggat()
        ],
        status: [pkO('rencana', 'Rencana', 'Planned', { b: 'gray' }), pkO('proses', 'Dikerjakan', 'In progress', { b: 'blue' }), pkO('selesai', 'Selesai', 'Done', { b: 'green' })],
        group: 'proyek', titleKey: 'judul',
        sort: (a, b) => (a.tenggat || '9999').localeCompare(b.tenggat || '9999')
      },
      pkRapat('rapat'),
      {
        key: 'metrik', kind: 'metric', icon: 'stats-chart-outline', label: ['Metrik & Target Bisnis', 'Business Metrics'],
        desc: ['Pantau target mingguan/bulanan — jumlah leads, progres peluncuran produk, kas masuk/keluar.', 'Track weekly/monthly targets — leads, launches, cash flow.'],
        fields: [
          { k: 'judul', l: ['Nama metrik', 'Metric name'], t: 'text', req: true, ph: ['mis. Jumlah leads', 'e.g. Number of leads'] },
          { k: 'periode', l: ['Periode', 'Period'], t: 'select', opts: [pkO('mingguan', 'Mingguan', 'Weekly'), pkO('bulanan', 'Bulanan', 'Monthly')] },
          { k: 'target', l: ['Target', 'Target'], t: 'number', req: true },
          { k: 'capaian', l: ['Capaian saat ini', 'Current value'], t: 'number' },
          { k: 'satuan', l: ['Satuan', 'Unit'], t: 'text', ph: ['mis. leads, Rp, %', 'e.g. leads, Rp, %'] }
        ]
      }
    ]
  },

  /* ---------- B. GURU ---------- */
  {
    key: 'guru', icon: 'school-outline', tone: 'health',
    label: ['Guru', 'Teacher'], desc: ['Materi ajar, jadwal & administrasi', 'Lessons, schedule & admin'],
    links: [{ route: 'kelas', icon: 'school-outline', label: ['Buka Kelas (murid, absensi, nilai, jurnal)', 'Open Class (students, attendance, grades, journal)'] }],
    modules: [
      {
        key: 'bank', kind: 'list', icon: 'library-outline', label: ['Bank Materi & RPP', 'Lesson Bank'],
        desc: ['Simpan draf ajar, silabus, ide aktivitas kelas & tautan bahan ajar per mapel/kelas.', 'Store lesson drafts, syllabi, activity ideas & links per subject.'],
        fields: [
          { k: 'judul', l: ['Judul', 'Title'], t: 'text', req: true },
          { k: 'jenis', l: ['Jenis', 'Type'], t: 'select', show: 'badge', opts: [pkO('rpp', 'RPP / Modul Ajar', 'Lesson Plan'), pkO('silabus', 'Silabus', 'Syllabus'), pkO('ide', 'Ide Aktivitas', 'Activity Idea'), pkO('bahan', 'Bahan Ajar', 'Material')] },
          { k: 'mapel', l: ['Mata pelajaran', 'Subject'], t: 'text', show: 'meta', datalist: true },
          { k: 'kelas', l: ['Kelas', 'Class'], t: 'text', show: 'meta', datalist: true },
          { k: 'isi', l: ['Isi / ringkasan', 'Content'], t: 'textarea', show: 'body' },
          PKF.tautan()
        ],
        filter: 'jenis', sort: (a, b) => (b.dibuat || '').localeCompare(a.dibuat || '')
      },
      {
        key: 'jadwal', kind: 'weekly', icon: 'time-outline', label: ['Jadwal Mengajar', 'Teaching Schedule'],
        desc: ['Jadwal jam mengajar tiap minggu — hari ini disorot.', 'Weekly teaching hours — today is highlighted.'],
        fields: [
          { k: 'hari', l: ['Hari', 'Day'], t: 'day', req: true },
          { k: 'mulai', l: ['Mulai', 'Start'], t: 'time', req: true },
          { k: 'selesai', l: ['Selesai', 'End'], t: 'time' },
          { k: 'judul', l: ['Mata pelajaran', 'Subject'], t: 'text', req: true, datalist: true },
          { k: 'kelas', l: ['Kelas', 'Class'], t: 'text', show: 'meta', datalist: true },
          { k: 'ruang', l: ['Ruang', 'Room'], t: 'text', show: 'meta' }
        ]
      },
      {
        key: 'agenda', kind: 'list', icon: 'calendar-outline', label: ['Agenda Kelas', 'Class Agenda'],
        desc: ['Pengingat tugas/ulangan yang harus diperiksa & catatan evaluasi siswa.', 'Reminders for grading, tests & student evaluation notes.'],
        fields: [
          { k: 'judul', l: ['Agenda', 'Agenda'], t: 'text', req: true },
          { k: 'jenis', l: ['Jenis', 'Type'], t: 'select', show: 'badge', opts: [pkO('periksa', 'Periksa Tugas', 'Grade Work'), pkO('ulangan', 'Ulangan', 'Test'), pkO('evaluasi', 'Evaluasi Siswa', 'Student Evaluation'), pkO('lain', 'Lainnya', 'Other')] },
          { ...PKF.tanggal(true), show: 'due' }, PKF.jam(),
          { k: 'kelas', l: ['Kelas', 'Class'], t: 'text', show: 'meta', datalist: true },
          PKF.catatan()
        ],
        done: true, sort: (a, b) => (a.tanggal || '').localeCompare(b.tanggal || '')
      },
      {
        key: 'admin', kind: 'list', icon: 'clipboard-outline', label: ['Tugas Administrasi', 'Admin Tasks'],
        desc: ['Pengingat rekap nilai, rapat guru, atau persiapan laporan semester.', 'Reminders for grade recaps, staff meetings, semester reports.'],
        fields: [
          { k: 'judul', l: ['Tugas', 'Task'], t: 'text', req: true },
          { k: 'kategori', l: ['Kategori', 'Category'], t: 'select', show: 'badge', opts: [pkO('nilai', 'Rekap Nilai', 'Grade Recap'), pkO('rapat', 'Rapat Guru', 'Staff Meeting'), pkO('laporan', 'Laporan Semester', 'Semester Report'), pkO('lain', 'Lainnya', 'Other')] },
          PKF.tenggat(), PKF.catatan()
        ],
        done: true, sort: (a, b) => (a.tenggat || '9999').localeCompare(b.tenggat || '9999')
      }
    ]
  },

  /* ---------- C. IRT ---------- */
  {
    key: 'irt', icon: 'home-outline', tone: 'prod',
    label: ['Ibu Rumah Tangga', 'Homemaker'], desc: ['Menu, belanja, rutinitas & anggaran', 'Meals, shopping, chores & budget'],
    modules: [
      {
        key: 'menu', kind: 'menu', icon: 'restaurant-outline', label: ['Menu & Daftar Belanja', 'Meals & Shopping'],
        desc: ['Susun menu harian/mingguan — daftar belanja bahan tersusun otomatis.', 'Plan daily/weekly meals — the shopping list builds itself.'],
        fields: [
          { ...PKF.tanggal(true) },
          { k: 'waktu', l: ['Waktu makan', 'Meal'], t: 'select', show: 'badge', opts: [pkO('pagi', 'Sarapan', 'Breakfast'), pkO('siang', 'Makan Siang', 'Lunch'), pkO('malam', 'Makan Malam', 'Dinner'), pkO('camilan', 'Camilan', 'Snack')] },
          { k: 'judul', l: ['Menu', 'Dish'], t: 'text', req: true, ph: ['mis. Sayur sop & tempe goreng', 'e.g. Vegetable soup'] },
          { k: 'bahan', l: ['Bahan belanja (satu per baris)', 'Ingredients (one per line)'], t: 'lines', ph: ['wortel\nkentang\ntempe', 'carrot\npotato'] }
        ]
      },
      {
        key: 'rutin', kind: 'routine', icon: 'repeat-outline', label: ['Jadwal Rumah Tangga', 'Household Routine'],
        desc: ['Bagi tugas bersih-bersih, cucian & rutinitas harian agar tidak menumpuk.', 'Split cleaning, laundry & daily chores so nothing piles up.'],
        fields: [
          { k: 'judul', l: ['Tugas rumah', 'Chore'], t: 'text', req: true, ph: ['mis. Cuci baju', 'e.g. Laundry'] },
          { k: 'hari', l: ['Hari (kosongkan = setiap hari)', 'Days (empty = every day)'], t: 'days' },
          { k: 'siapa', l: ['Dikerjakan oleh', 'Done by'], t: 'text', show: 'meta', datalist: true }
        ]
      },
      {
        key: 'anggaran', kind: 'ledger', icon: 'wallet-outline', label: ['Anggaran Rumah Tangga', 'Household Budget'],
        desc: ['Catat pengeluaran harian/bulanan rumah tangga.', 'Log daily/monthly household spending.'],
        net: ['Sisa anggaran', 'Remaining'],
        fields: [
          { k: 'jenis', l: ['Jenis', 'Type'], t: 'select', show: 'badge', opts: [
            pkO('masuk', 'Uang Masuk / Belanja Bulanan', 'Income', { arah: 1 }), pkO('dapur', 'Belanja Dapur', 'Groceries', { arah: -1 }),
            pkO('utilitas', 'Listrik / Air / Gas', 'Utilities', { arah: -1 }), pkO('anak', 'Sekolah Anak', 'School', { arah: -1 }),
            pkO('kesehatan', 'Kesehatan', 'Health', { arah: -1 }), pkO('transport', 'Transportasi', 'Transport', { arah: -1 }),
            pkO('lain', 'Lainnya', 'Other', { arah: -1 })] },
          { k: 'jumlah', l: ['Jumlah (Rp)', 'Amount (Rp)'], t: 'money', req: true },
          PKF.tanggal(true), { k: 'catatan', l: ['Keterangan', 'Note'], t: 'text', show: 'meta' }
        ]
      },
      {
        key: 'pengingat', kind: 'list', icon: 'notifications-outline', label: ['Pengingat Keluarga', 'Family Reminders'],
        desc: ['Jadwal sekolah anak, imunisasi, atau tagihan rutin. Yang "tiap bulan" otomatis maju ke bulan berikutnya saat dicentang.', 'School events, immunizations, recurring bills. Monthly ones roll over when ticked.'],
        fields: [
          { k: 'judul', l: ['Pengingat', 'Reminder'], t: 'text', req: true },
          { k: 'jenis', l: ['Jenis', 'Type'], t: 'select', show: 'badge', opts: [pkO('sekolah', 'Sekolah Anak', 'School'), pkO('imunisasi', 'Imunisasi', 'Immunization'), pkO('tagihan', 'Tagihan Rutin', 'Bill'), pkO('lain', 'Lainnya', 'Other')] },
          { ...PKF.tanggal(true), show: 'due' }, PKF.jam(),
          { k: 'ulang', l: ['Berulang', 'Repeat'], t: 'select', opts: [pkO('', 'Sekali', 'Once'), pkO('bulanan', 'Tiap bulan', 'Monthly')] },
          PKF.catatan()
        ],
        done: true, repeat: 'ulang', sort: (a, b) => (a.tanggal || '').localeCompare(b.tanggal || '')
      }
    ]
  },

  /* ---------- D. PEDAGANG ONLINE SHOP ---------- */
  {
    key: 'olshop', icon: 'storefront-outline', tone: 'danger',
    label: ['Pedagang Online Shop', 'Online Seller'], desc: ['Pesanan, stok & rekap untung', 'Orders, stock & profit'],
    modules: [
      {
        key: 'pesanan', kind: 'list', icon: 'cube-outline', label: ['Pesanan & Pengiriman', 'Orders & Shipping'],
        desc: ['Lacak pesanan masuk, pembayaran, pengemasan, hingga pengiriman agar tak ada order terlewat.', 'Track orders from payment to packing to shipping.'],
        fields: [
          { k: 'judul', l: ['Nama pembeli', 'Buyer'], t: 'text', req: true },
          { k: 'produk', l: ['Produk', 'Product'], t: 'text', show: 'meta', datalist: true },
          { k: 'qty', l: ['Jumlah', 'Qty'], t: 'number', show: 'meta', suffix: 'pcs' },
          { k: 'total', l: ['Total (Rp)', 'Total (Rp)'], t: 'money', show: 'money' },
          { k: 'foto', l: ['Foto produk', 'Product photo'], t: 'foto', folder: 'pesanan' },
          { k: 'kurir', l: ['Kurir', 'Courier'], t: 'text', show: 'meta', datalist: true },
          { k: 'resi', l: ['No. resi', 'Tracking no.'], t: 'text', show: 'meta' },
          PKF.tanggal(true)
        ],
        status: [pkO('baru', 'Pesanan Baru', 'New', { b: 'gray' }), pkO('dibayar', 'Dibayar', 'Paid', { b: 'amber' }), pkO('dikemas', 'Dikemas', 'Packed', { b: 'purple' }), pkO('dikirim', 'Dikirim', 'Shipped', { b: 'blue' }), pkO('selesai', 'Selesai', 'Completed', { b: 'green' })],
        sort: (a, b) => (b.tanggal || '').localeCompare(a.tanggal || '')
      },
      {
        key: 'stok', kind: 'stock', icon: 'layers-outline', label: ['Stok & Restock', 'Stock & Restock'],
        desc: ['Pantau stok produk — ada peringatan saat barang menipis (≤ batas minimal).', 'Monitor stock — get alerts when items run low.'],
        fields: [
          { k: 'judul', l: ['Produk', 'Product'], t: 'text', req: true },
          { k: 'stok', l: ['Stok sekarang', 'Current stock'], t: 'number', req: true },
          { k: 'minimal', l: ['Batas minimal (restock)', 'Restock threshold'], t: 'number' },
          { k: 'satuan', l: ['Satuan', 'Unit'], t: 'text', ph: ['pcs', 'pcs'] }
        ]
      },
      {
        key: 'rekap', kind: 'ledger', icon: 'cash-outline', label: ['Rekap Omzet & Biaya', 'Sales & Costs'],
        desc: ['Catat omzet, modal, biaya kirim/kemasan & estimasi keuntungan harian/bulanan.', 'Log sales, capital, shipping/packaging costs & estimated profit.'],
        net: ['Estimasi keuntungan', 'Estimated profit'],
        fields: [
          { k: 'jenis', l: ['Jenis', 'Type'], t: 'select', show: 'badge', opts: [
            pkO('omzet', 'Omzet / Penjualan', 'Sales', { arah: 1 }), pkO('modal', 'Modal Barang', 'Stock Cost', { arah: -1 }),
            pkO('ongkir', 'Biaya Kirim', 'Shipping', { arah: -1 }), pkO('kemasan', 'Kemasan', 'Packaging', { arah: -1 }),
            pkO('operasional', 'Operasional Lain', 'Other Costs', { arah: -1 })] },
          { k: 'jumlah', l: ['Jumlah (Rp)', 'Amount (Rp)'], t: 'money', req: true },
          PKF.tanggal(true), { k: 'catatan', l: ['Keterangan', 'Note'], t: 'text', show: 'meta' }
        ]
      }
    ]
  },

  /* ---------- FREELANCER / KREATOR KONTEN ---------- */
  {
    key: 'freelancer', icon: 'laptop-outline', tone: 'prod',
    label: ['Freelancer / Kreator Konten', 'Freelancer / Creator'], desc: ['Klien, brief, revisi & jadwal unggah', 'Clients, briefs, revisions & uploads'],
    modules: [
      {
        key: 'klien', kind: 'list', icon: 'briefcase-outline', label: ['Klien & Proyek', 'Clients & Projects'],
        desc: ['Kelola klien, brief, tenggat revisi & status pembayaran invoice.', 'Manage clients, briefs, revision deadlines & invoice status.'],
        fields: [
          { k: 'judul', l: ['Klien', 'Client'], t: 'text', req: true, datalist: true },
          { k: 'brief', l: ['Brief / pekerjaan', 'Brief'], t: 'textarea', show: 'body' },
          { k: 'tenggat', l: ['Tenggat (revisi)', 'Deadline (revision)'], t: 'date', show: 'due' },
          { k: 'nilai', l: ['Nilai proyek (Rp)', 'Project value (Rp)'], t: 'money', show: 'money' },
          { k: 'bayar', l: ['Status invoice', 'Invoice status'], t: 'select', show: 'badge', opts: [pkO('belum', 'Belum Ditagih', 'Not Billed', { b: 'gray' }), pkO('terkirim', 'Invoice Terkirim', 'Invoice Sent', { b: 'amber' }), pkO('lunas', 'Lunas', 'Paid', { b: 'green' })] }
        ],
        status: [pkO('brief', 'Brief', 'Brief', { b: 'gray' }), pkO('dikerjakan', 'Dikerjakan', 'In Progress', { b: 'blue' }), pkO('revisi', 'Revisi', 'Revision', { b: 'amber' }), pkO('selesai', 'Selesai', 'Done', { b: 'green' })],
        sort: (a, b) => (a.tenggat || '9999').localeCompare(b.tenggat || '9999')
      },
      {
        key: 'konten', kind: 'list', icon: 'videocam-outline', label: ['Jadwal Unggah Konten', 'Content Calendar'],
        desc: ['Rencanakan kapan konten diunggah di tiap platform.', 'Plan when content goes live on each platform.'],
        fields: [
          { k: 'judul', l: ['Judul konten', 'Content title'], t: 'text', req: true },
          { k: 'platform', l: ['Platform', 'Platform'], t: 'select', show: 'badge', opts: [pkO('ig', 'Instagram'), pkO('tiktok', 'TikTok'), pkO('yt', 'YouTube'), pkO('lain', 'Lainnya', 'Other')] },
          { ...PKF.tanggal(true), show: 'due' }, PKF.jam(), PKF.catatan()
        ],
        done: true, sort: (a, b) => (a.tanggal || '').localeCompare(b.tanggal || '')
      }
    ]
  },

  /* ---------- MAHASISWA / PELAJAR ---------- */
  {
    key: 'pelajar', icon: 'book-outline', tone: 'info',
    label: ['Mahasiswa / Pelajar', 'Student'], desc: ['Jadwal kuliah, tugas, materi & timer', 'Classes, assignments, notes & timer'],
    modules: [
      {
        key: 'kuliah', kind: 'weekly', icon: 'time-outline', label: ['Jadwal Kuliah / Kelas', 'Class Schedule'],
        desc: ['Jadwal kuliah/kelas tiap minggu — hari ini disorot.', 'Weekly class schedule — today is highlighted.'],
        fields: [
          { k: 'hari', l: ['Hari', 'Day'], t: 'day', req: true },
          { k: 'mulai', l: ['Mulai', 'Start'], t: 'time', req: true },
          { k: 'selesai', l: ['Selesai', 'End'], t: 'time' },
          { k: 'judul', l: ['Mata kuliah / pelajaran', 'Course'], t: 'text', req: true, datalist: true },
          { k: 'ruang', l: ['Ruang', 'Room'], t: 'text', show: 'meta' },
          { k: 'dosen', l: ['Dosen / guru', 'Lecturer'], t: 'text', show: 'meta', datalist: true }
        ]
      },
      {
        key: 'tugas', kind: 'list', icon: 'document-text-outline', label: ['Tenggat Tugas', 'Assignments'],
        desc: ['Daftar tugas & tenggatnya, urut dari yang paling dekat.', 'Assignments sorted by nearest deadline.'],
        fields: [
          { k: 'judul', l: ['Tugas', 'Assignment'], t: 'text', req: true },
          { k: 'matkul', l: ['Mata kuliah', 'Course'], t: 'text', show: 'meta', datalist: true },
          PKF.tenggat(), PKF.catatan()
        ],
        done: true, sort: (a, b) => (a.tenggat || '9999').localeCompare(b.tenggat || '9999')
      },
      {
        key: 'materi', kind: 'list', icon: 'library-outline', label: ['Bank Catatan Materi', 'Study Notes'],
        desc: ['Simpan ringkasan materi & tautan sumber belajar per mata kuliah.', 'Keep summaries & study links per course.'],
        fields: [
          { k: 'judul', l: ['Judul materi', 'Topic'], t: 'text', req: true },
          { k: 'matkul', l: ['Mata kuliah', 'Course'], t: 'text', show: 'badge', datalist: true },
          { k: 'isi', l: ['Ringkasan', 'Summary'], t: 'textarea', show: 'body' },
          PKF.tautan()
        ],
        filter: 'matkul', sort: (a, b) => (b.dibuat || '').localeCompare(a.dibuat || '')
      },
      { key: 'timer', kind: 'link', route: 'fokus', icon: 'timer-outline', label: ['Timer Belajar', 'Study Timer'] }
    ]
  },

  /* ---------- PEKERJA KANTORAN / REMOTE WORKER ---------- */
  {
    key: 'kantor', icon: 'briefcase-outline', tone: 'danger',
    label: ['Pekerja Kantoran / Remote', 'Office / Remote Worker'], desc: ['Standup, meeting, prioritas & jam kerja', 'Standups, meetings, priorities & hours'],
    modules: [
      {
        key: 'standup', kind: 'list', icon: 'sunny-outline', label: ['Daily Standup', 'Daily Standup'],
        desc: ['Catatan standup pribadi: kemarin, hari ini, dan hambatan.', 'Personal standup: yesterday, today, blockers.'],
        fields: [
          { ...PKF.tanggal(true) },
          { k: 'kemarin', l: ['Yang dikerjakan kemarin', 'Yesterday'], t: 'textarea', show: 'body' },
          { k: 'hariIni', l: ['Rencana hari ini', 'Today'], t: 'textarea', show: 'body' },
          { k: 'hambatan', l: ['Hambatan', 'Blockers'], t: 'textarea', show: 'body' }
        ],
        title: it => fmtDate(it.tanggal, { weekday: true }),
        sort: (a, b) => (b.tanggal || '').localeCompare(a.tanggal || '')
      },
      pkRapat('meeting'),
      {
        key: 'prioritas', kind: 'list', icon: 'podium-outline', label: ['Prioritas Proyek', 'Project Priorities'],
        desc: ['Urutkan proyek berdasarkan prioritas supaya fokus ke yang paling penting.', 'Rank projects by priority to focus on what matters.'],
        fields: [
          { k: 'judul', l: ['Proyek / pekerjaan', 'Project'], t: 'text', req: true },
          { k: 'prio', l: ['Prioritas', 'Priority'], t: 'select', show: 'badge', opts: [pkO('1', 'P1 · Tinggi', 'P1 · High', { b: 'red' }), pkO('2', 'P2 · Sedang', 'P2 · Medium', { b: 'amber' }), pkO('3', 'P3 · Rendah', 'P3 · Low', { b: 'gray' })] },
          PKF.tenggat(), PKF.catatan()
        ],
        status: [pkO('antre', 'Antre', 'Queued', { b: 'gray' }), pkO('proses', 'Dikerjakan', 'In Progress', { b: 'blue' }), pkO('selesai', 'Selesai', 'Done', { b: 'green' })],
        sort: (a, b) => (a.prio || '2').localeCompare(b.prio || '2') || (a.tenggat || '9999').localeCompare(b.tenggat || '9999')
      },
      {
        key: 'jam', kind: 'hours', icon: 'hourglass-outline', label: ['Jam Kerja', 'Work Hours'],
        desc: ['Catat jam mulai & selesai kerja — diberi tanda kalau melewati batas harian, supaya tidak burnout.', 'Log work hours — flagged when over your daily limit, to avoid burnout.'],
        fields: [
          { ...PKF.tanggal(true) },
          { k: 'mulai', l: ['Mulai', 'Start'], t: 'time', req: true },
          { k: 'selesai', l: ['Selesai', 'End'], t: 'time', req: true },
          { k: 'catatan', l: ['Catatan', 'Note'], t: 'text', show: 'meta' }
        ]
      }
    ]
  },

  /* ---------- PENGELOLA ACARA / KOMUNITAS / UMKM JASA ---------- */
  {
    key: 'acara', icon: 'sparkles-outline', tone: 'fin',
    label: ['Pengelola Acara / UMKM Jasa', 'Events / Service Business'], desc: ['Persiapan, booking, peserta & biaya', 'Prep, bookings, attendees & costs'],
    modules: [
      {
        key: 'persiapan', kind: 'list', icon: 'checkbox-outline', label: ['Checklist Persiapan', 'Prep Checklist'],
        desc: ['Checklist persiapan per acara — centang langsung di kartunya.', 'Per-event prep checklist — tick items right on the card.'],
        fields: [
          { k: 'judul', l: ['Acara', 'Event'], t: 'text', req: true, datalist: true },
          { ...PKF.tanggal(false), show: 'due' },
          { k: 'daftar', l: ['Checklist (satu per baris)', 'Checklist (one per line)'], t: 'lines', check: true },
          PKF.catatan()
        ],
        sort: (a, b) => (a.tanggal || '9999').localeCompare(b.tanggal || '9999')
      },
      {
        key: 'booking', kind: 'list', icon: 'calendar-number-outline', label: ['Jadwal Booking', 'Bookings'],
        desc: ['Jadwal booking klien/jasa, urut dari yang terdekat.', 'Client/service bookings, nearest first.'],
        fields: [
          { k: 'judul', l: ['Klien / layanan', 'Client / service'], t: 'text', req: true, datalist: true },
          { ...PKF.tanggal(true), show: 'due' }, PKF.jam(),
          { k: 'lokasi', l: ['Lokasi', 'Location'], t: 'text', show: 'meta' },
          { k: 'kontak', l: ['Kontak', 'Contact'], t: 'text', show: 'meta' },
          PKF.catatan()
        ],
        done: true, sort: (a, b) => ((a.tanggal || '') + (a.jam || '')).localeCompare((b.tanggal || '') + (b.jam || ''))
      },
      {
        key: 'peserta', kind: 'list', icon: 'people-outline', label: ['Peserta / Klien', 'Attendees / Clients'],
        desc: ['Daftar peserta atau klien per acara.', 'Attendees or clients per event.'],
        fields: [
          { k: 'judul', l: ['Nama', 'Name'], t: 'text', req: true },
          { k: 'acara', l: ['Acara', 'Event'], t: 'text', show: 'badge', datalist: true },
          { k: 'kontak', l: ['Kontak', 'Contact'], t: 'text', show: 'meta' },
          { k: 'ket', l: ['Status', 'Status'], t: 'select', show: 'badge', opts: [pkO('daftar', 'Terdaftar', 'Registered', { b: 'gray' }), pkO('konfirmasi', 'Konfirmasi', 'Confirmed', { b: 'blue' }), pkO('hadir', 'Hadir', 'Attended', { b: 'green' })] }
        ],
        filter: 'acara', sort: (a, b) => (a.judul || '').localeCompare(b.judul || '')
      },
      {
        key: 'biaya', kind: 'ledger', icon: 'receipt-outline', label: ['Pengeluaran Kegiatan', 'Event Expenses'],
        desc: ['Catat dana masuk & pengeluaran kegiatan.', 'Log event income & expenses.'],
        net: ['Saldo kegiatan', 'Event balance'],
        fields: [
          { k: 'jenis', l: ['Jenis', 'Type'], t: 'select', show: 'badge', opts: [
            pkO('masuk', 'Dana Masuk', 'Income', { arah: 1 }), pkO('tempat', 'Sewa Tempat', 'Venue', { arah: -1 }),
            pkO('konsumsi', 'Konsumsi', 'Catering', { arah: -1 }), pkO('perlengkapan', 'Perlengkapan', 'Equipment', { arah: -1 }),
            pkO('transport', 'Transportasi', 'Transport', { arah: -1 }), pkO('lain', 'Lainnya', 'Other', { arah: -1 })] },
          { k: 'jumlah', l: ['Jumlah (Rp)', 'Amount (Rp)'], t: 'money', req: true },
          PKF.tanggal(true),
          { k: 'acara', l: ['Acara', 'Event'], t: 'text', show: 'meta', datalist: true },
          { k: 'catatan', l: ['Keterangan', 'Note'], t: 'text', show: 'meta' }
        ]
      }
    ]
  }
];

const Produktif = {
  peran: null,       // key peran aktif; null = layar pilih
  modul: null,       // key modul aktif di dalam peran
  _filter: {},       // filter chip per modul (status/jenis/selesai)
  _bulan: {},        // bulan aktif per modul ledger (YYYY-MM)

  // Status rute di hash: produktif/<peran>.<modul> — tahan refresh.
  get tab() { return this.peran ? `${this.peran}.${this.modul || ''}` : ''; },
  set tab(v) {
    const [p, m] = String(v || '').split('.');
    this.peran = PK_ROLES.some(r => r.key === p) ? p : null;
    this.modul = m || null;
  },

  _role() { return PK_ROLES.find(r => r.key === this.peran); },
  _coll(role, mod) { return `pk_${role.key}_${mod.key}`; },
  _fkey(role, mod) { return `${role.key}.${mod.key}`; },

  async render(el) {
    const role = this._role();
    if (!role) return this._renderHub(el);
    let mod = role.modules.find(m => m.key === this.modul && m.kind !== 'link');
    if (!mod) { mod = role.modules.find(m => m.kind !== 'link'); this.modul = mod.key; App.saveTab(this.tab); }
    return this._renderRole(el, role, mod);
  },

  /* ================= HUB: pilih pekerjaan/aktivitas ================= */
  async _renderHub(el) {
    // Peringatan restock di kartu Pedagang (satu-satunya modul berperingatan).
    let lowStock = 0;
    try {
      const st = await DB.list('pk_olshop_stok');
      lowStock = st.filter(s => this._isLow(s)).length;
    } catch (_) { /* abaikan — hub tetap tampil */ }

    el.innerHTML = `
      <div class="pk-hub-head">
        <h2>${tr('Mau mengerjakan apa sekarang?', 'What are you working on now?')}</h2>
        <p>${tr('Pilih pekerjaan/aktivitas — tiap pilihan punya alat kerjanya sendiri. Kamu bisa pindah kapan saja.', 'Pick a job/activity — each has its own tools. Switch any time.')}</p>
      </div>
      <div class="job-grid pk-role-grid">
        ${PK_ROLES.map(r => `
          <div class="job-card pk-role" data-peran="${r.key}">
            ${r.key === 'olshop' && lowStock ? `<span class="job-new pk-alert">${tr(`${lowStock} stok menipis`, `${lowStock} low stock`)}</span>` : ''}
            <div class="job-ic" style="background:var(--${r.tone}-soft);color:var(--${r.tone});"><ion-icon name="${r.icon}"></ion-icon></div>
            <div class="job-label">${pkL(r.label)}</div>
            <div class="pk-role-desc">${pkL(r.desc)}</div>
          </div>`).join('')}
      </div>

      <div class="section-head"><h2>${tr('Alat Umum', 'General Tools')}</h2></div>
      <div class="pk-tools">
        ${[['catatan', 'document-text-outline', ['Catatan', 'Notes']], ['jadwal', 'calendar-outline', ['Jadwal', 'Schedule']],
           ['fokus', 'timer-outline', ['Timer Fokus', 'Focus Timer']], ['tugas', 'checkbox-outline', ['Tugas', 'Tasks']],
           ['kerja', 'briefcase-outline', ['Log Kerja', 'Work Log']]]
          .map(([r, ic, l]) => `<button class="chip" data-goto="${r}"><ion-icon name="${ic}"></ion-icon> ${pkL(l)}</button>`).join('')}
      </div>`;

    $$('[data-peran]', el).forEach(c => c.onclick = () => {
      this.peran = c.dataset.peran; this.modul = null;
      App.saveTab(this.tab);
      $('#pageTitle').textContent = this._title();
      this.render(el); window.scrollTo({ top: 0 });
    });
    $$('[data-goto]', el).forEach(b => b.onclick = () => App.navigate(b.dataset.goto));
  },

  _title() {
    const r = this._role();
    return r ? pkL(r.label) : tr('Produktivitas', 'Productivity');
  },

  /* ================= HALAMAN PERAN ================= */
  async _renderRole(el, role, mod) {
    $('#pageTitle').textContent = pkL(role.label);
    el.innerHTML = `
      <div class="pk-role-bar">
        <button class="btn btn-sm" id="pkBack"><ion-icon name="swap-horizontal-outline"></ion-icon> ${tr('Ganti pekerjaan/aktivitas', 'Switch job/activity')}</button>
        ${(role.links || []).map(l => `<button class="btn btn-sm" data-goto="${l.route}"><ion-icon name="${l.icon}"></ion-icon> ${pkL(l.label)}</button>`).join('')}
      </div>
      <div class="tabs">
        ${role.modules.map(m => `<button class="tab ${m.key === mod.key ? 'active' : ''}" data-mod="${m.key}"><ion-icon name="${m.icon}"></ion-icon>${pkL(m.label)}</button>`).join('')}
      </div>
      <div class="pk-desc"><ion-icon name="${mod.icon}"></ion-icon><span>${pkL(mod.desc)}</span></div>
      <div id="pkBody"></div>`;

    $('#pkBack', el).onclick = () => { this.peran = null; this.modul = null; App.saveTab(''); $('#pageTitle').textContent = this._title(); this.render(el); };
    $$('[data-goto]', el).forEach(b => b.onclick = () => App.navigate(b.dataset.goto));
    $$('[data-mod]', el).forEach(t => t.onclick = () => {
      const m = role.modules.find(x => x.key === t.dataset.mod);
      if (m.kind === 'link') return App.navigate(m.route);
      this.modul = m.key; App.saveTab(this.tab); this.render(el);
    });

    const body = $('#pkBody', el);
    const items = await DB.list(this._coll(role, mod));
    const ctx = { role, mod, coll: this._coll(role, mod), fkey: this._fkey(role, mod), items, rerender: () => this.render(el) };
    const fn = { list: '_list', ledger: '_ledger', stock: '_stock', metric: '_metric', weekly: '_weekly', routine: '_routine', menu: '_menu', hours: '_hours' }[mod.kind];
    await this[fn](body, ctx);
  },

  /* ================= FORM GENERIK ================= */
  _datalistVals(items, k) {
    return [...new Set(items.map(i => i[k]).filter(v => v && typeof v === 'string'))].sort();
  },

  _fieldHTML(f, item, items) {
    const id = `pkf_${f.k}`;
    const v = item ? item[f.k] : (typeof f.def === 'function' ? f.def() : f.def);
    const ph = f.ph ? ` placeholder="${esc(pkL(f.ph))}"` : '';
    const req = f.req ? ' <span style="color:var(--danger)">*</span>' : '';
    let input;
    switch (f.t) {
      case 'textarea':
        input = `<textarea class="textarea" id="${id}"${ph}>${esc(v || '')}</textarea>`; break;
      case 'lines':
        input = `<textarea class="textarea" id="${id}" rows="4"${ph}>${esc((Array.isArray(v) ? v : []).join('\n'))}</textarea>`; break;
      case 'select':
        input = `<select class="select" id="${id}">${f.opts.map(o => `<option value="${o.v}" ${(v ?? f.opts[0].v) === o.v ? 'selected' : ''}>${esc(pkL(o.l))}</option>`).join('')}</select>`; break;
      case 'day': {
        const cur = v ?? new Date().getDay();
        input = `<select class="select" id="${id}">${PK_DAYS.map(d => `<option value="${d.v}" ${+cur === d.v ? 'selected' : ''}>${tr(d.id, d.en)}</option>`).join('')}</select>`; break;
      }
      case 'days': {
        const set = new Set(Array.isArray(v) ? v : []);
        input = `<div class="pk-days" id="${id}">${PK_DAYS.map(d => `<button type="button" class="chip ${set.has(d.v) ? 'active' : ''}" data-day="${d.v}">${tr(d.id.slice(0, 3), d.en)}</button>`).join('')}</div>`; break;
      }
      case 'foto':
        input = `<div id="${id}" data-url="${esc(v || '')}">
          <div class="pk-foto-prev" style="margin-bottom:8px;">${v ? `<img src="${esc(v)}" style="max-height:110px;max-width:100%;border-radius:10px;border:1px solid var(--border);">` : ''}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <label class="btn btn-ghost btn-sm" style="cursor:pointer;"><ion-icon name="image-outline"></ion-icon> ${tr('Pilih / ambil foto', 'Choose / take photo')}<input type="file" accept="image/*" hidden data-fotoin></label>
            <button type="button" class="btn btn-soft-danger btn-sm" data-fotodel style="${v ? '' : 'display:none;'}"><ion-icon name="trash-outline"></ion-icon></button>
          </div></div>`; break;
      case 'number': case 'money':
        input = `<input type="number" class="input" id="${id}" inputmode="numeric" ${f.t === 'money' ? 'min="0" step="any"' : 'step="any"'} value="${v ?? ''}"${ph}>`; break;
      default: {
        const type = { date: 'date', time: 'time', url: 'url' }[f.t] || 'text';
        const dl = f.datalist ? ` list="${id}_dl"` : '';
        input = `<input type="${type}" class="input" id="${id}"${dl} value="${esc(v ?? '')}"${ph}>` +
          (f.datalist ? `<datalist id="${id}_dl">${this._datalistVals(items, f.k).map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : '');
      }
    }
    return `<div class="field"><label>${pkL(f.l)}${req}</label>${input}</div>`;
  },

  _readField(f, m) {
    const el = $(`#pkf_${f.k}`, m);
    if (f.t === 'days') return $$('[data-day].active', el).map(b => +b.dataset.day);
    if (f.t === 'foto') return el.dataset.url || '';
    if (f.t === 'lines') return el.value.split('\n').map(s => s.trim()).filter(Boolean);
    if (f.t === 'number' || f.t === 'money') return el.value === '' ? null : +el.value;
    if (f.t === 'day') return +el.value;
    return el.value.trim();
  },

  // Modal tambah/ubah. `extra` = field tambahan yang ikut tersimpan (mis. status awal).
  _modal(ctx, item = null, extra = {}) {
    const { mod, coll, items } = ctx;
    // Field pendek (date/time/number/money/select/day) dipasangkan 2 kolom.
    const short = f => ['date', 'time', 'number', 'money', 'select', 'day'].includes(f.t);
    let html = '', buf = [];
    const flush = () => { if (buf.length) { html += buf.length === 2 ? `<div class="grid grid-2 keep-2" style="gap:12px;">${buf.join('')}</div>` : buf.join(''); buf = []; } };
    mod.fields.forEach(f => {
      const h = this._fieldHTML(f, item, items);
      if (short(f)) { buf.push(h); if (buf.length === 2) flush(); } else { flush(); html += h; }
    });
    if (mod.status) {
      flush();
      html += this._fieldHTML({ k: 'status', l: ['Status', 'Status'], t: 'select', opts: mod.status }, item, items);
    }
    flush();

    openModal({
      title: `${item ? tr('Ubah', 'Edit') : tr('Tambah', 'Add')} · ${pkL(mod.label)}`,
      body: `${html}
        <div style="display:flex;gap:10px;margin-top:4px;">
          ${item ? `<button class="btn btn-soft-danger" id="pkDel"><ion-icon name="trash-outline"></ion-icon></button>` : ''}
          <button class="btn btn-prod btn-block" id="pkSave"><ion-icon name="checkmark"></ion-icon> ${tr('Simpan', 'Save')}</button>
        </div>`,
      onMount: m => {
        $$('.pk-days [data-day]', m).forEach(b => b.onclick = () => b.classList.toggle('active'));
        // Unggah foto (field t:'foto') — URL hasil unggah disimpan di data-url.
        mod.fields.filter(f => f.t === 'foto').forEach(f => {
          const box = $(`#pkf_${f.k}`, m), prev = $('.pk-foto-prev', box), del = $('[data-fotodel]', box);
          const tampil = url => {
            box.dataset.url = url || '';
            prev.innerHTML = url ? `<img src="${esc(url)}" style="max-height:110px;max-width:100%;border-radius:10px;border:1px solid var(--border);">` : '';
            del.style.display = url ? '' : 'none';
          };
          $('[data-fotoin]', box).onchange = async e => {
            const file = e.target.files[0];
            if (!file) return;
            const lama = box.dataset.url;
            prev.innerHTML = `<span style="font-size:.82rem;color:var(--text-3);"><ion-icon name="cloud-upload-outline"></ion-icon> ${tr('Mengunggah foto…', 'Uploading photo…')}</span>`;
            try {
              tampil(await Storage.uploadFoto(file, f.folder || 'umum', { maxDim: 1000, quality: 0.7 }));
              if (lama && lama !== item?.[f.k]) Storage.deleteByUrl(lama);
            } catch (err) {
              tampil(lama);
              toast(tr('Gagal mengunggah foto: ', 'Failed to upload photo: ') + (err.message || ''), 'error');
            }
            e.target.value = '';
          };
          del.onclick = () => { const lama = box.dataset.url; tampil(''); if (lama && lama !== item?.[f.k]) Storage.deleteByUrl(lama); };
        });
        $('#pkSave', m).onclick = async () => {
          const data = { ...extra };
          for (const f of mod.fields) {
            const val = this._readField(f, m);
            if (f.req && (val === '' || val === null || (Array.isArray(val) && !val.length))) {
              return toast(tr(`${pkL(f.l)} wajib diisi.`, `${pkL(f.l)} is required.`), 'warning');
            }
            data[f.k] = val;
          }
          if (mod.status) data.status = $('#pkf_status', m).value;
          // Checklist: pertahankan centang untuk baris yang teksnya sama.
          mod.fields.filter(f => f.t === 'lines' && f.check).forEach(f => {
            const lama = new Set((item?.[f.k + 'Done']) || []);
            data[f.k + 'Done'] = data[f.k].filter(s => lama.has(s));
          });
          if (item) await DB.update(coll, item.id, data);
          else await DB.add(coll, { ...data, dibuat: new Date().toISOString() });
          closeModal();
          toast(item ? tr('Tersimpan ✅', 'Saved ✅') : tr('Ditambahkan ✅', 'Added ✅'));
          ctx.rerender();
        };
        const del = $('#pkDel', m);
        if (del) del.onclick = async () => {
          if (!await confirmDialog(tr('Hapus data ini?', 'Delete this item?'), { danger: true, okText: tr('Hapus', 'Delete') })) return;
          await DB.remove(coll, item.id);
          closeModal();
          toast(tr('Dihapus.', 'Deleted.'));
          ctx.rerender();
        };
      }
    });
  },

  _addBtn(label = null) {
    return `<button class="btn btn-prod btn-sm" id="pkAdd"><ion-icon name="add"></ion-icon> ${label || tr('Tambah', 'Add')}</button>`;
  },

  _empty(mod) {
    return `<div class="card empty-state">
      <ion-icon name="${mod.icon}"></ion-icon>
      <div class="es-title">${tr('Belum ada data', 'Nothing here yet')}</div>
      <div class="es-sub">${tr('Tekan "Tambah" untuk mulai.', 'Tap "Add" to start.')}</div>
    </div>`;
  },

  _optOf(f, v) { return (f.opts || []).find(o => o.v === v); },

  // Baris meta (badge/tanggal/uang/teks pendek) & body (teks panjang/tautan) sebuah item.
  _itemDetail(mod, it) {
    const meta = [], body = [];
    if (mod.status) {
      const s = mod.status.find(o => o.v === it.status) || mod.status[0];
      meta.push(`<span class="badge badge-${s.b || 'gray'}">${esc(pkL(s.l))}</span>`);
    }
    mod.fields.forEach(f => {
      const v = it[f.k];
      if (f.t === 'foto') {
        if (v) body.push(`<img class="pk-foto" src="${esc(v)}" data-viewsrc="${esc(v)}" data-stop style="margin-top:8px;max-height:90px;max-width:100%;border-radius:8px;border:1px solid var(--border);cursor:zoom-in;display:block;">`);
        return;
      }
      if (v === undefined || v === null || v === '' || !f.show) return;
      if (f.show === 'badge') {
        const o = this._optOf(f, v);
        meta.push(`<span class="badge badge-${o?.b || 'purple'}">${esc(o ? pkL(o.l) : v)}</span>`);
      } else if (f.show === 'due') {
        meta.push(it.selesai ? `<span class="pk-meta">${fmtDate(v, { short: true })}</span>` : deadlineBadge(v));
      } else if (f.show === 'date') {
        meta.push(`<span class="pk-meta"><ion-icon name="calendar-outline"></ion-icon>${fmtDate(v, { short: true })}</span>`);
      } else if (f.show === 'money') {
        meta.push(`<span class="pk-meta"><b>${fmtRpM(v)}</b></span>`);
      } else if (f.show === 'meta') {
        meta.push(`<span class="pk-meta">${esc(String(v))}${f.suffix ? ' ' + f.suffix : ''}</span>`);
      } else if (f.show === 'body') {
        body.push(`<div class="pk-body"><b>${pkL(f.l)}:</b> ${esc(v)}</div>`);
      } else if (f.show === 'link') {
        const safe = /^https?:\/\//i.test(v) ? v : 'https://' + v;
        body.push(`<a class="pk-link" href="${esc(safe)}" target="_blank" rel="noopener" data-stop><ion-icon name="link-outline"></ion-icon>${esc(v)}</a>`);
      }
    });
    // Checklist interaktif di dalam kartu.
    mod.fields.filter(f => f.t === 'lines' && f.check && Array.isArray(it[f.k]) && it[f.k].length).forEach(f => {
      const done = new Set(it[f.k + 'Done'] || []);
      body.push(`<div class="pk-cl">
        <div class="pk-cl-head">${pkL(f.l).replace(/\s*\(.*\)$/, '')} · ${done.size}/${it[f.k].length}</div>
        ${it[f.k].map((s, i) => `<label class="pk-cl-row ${done.has(s) ? 'done' : ''}" data-stop>
          <input type="checkbox" data-cl="${it.id}" data-f="${f.k}" data-i="${i}" ${done.has(s) ? 'checked' : ''}> <span>${esc(s)}</span></label>`).join('')}
      </div>`);
    });
    return { meta: meta.join(''), body: body.join('') };
  },

  _title4(mod, it) {
    if (mod.title) return mod.title(it);
    return it[mod.titleKey || 'judul'] || '—';
  },

  /* ================= KIND: LIST ================= */
  async _list(el, ctx) {
    const { mod, fkey, coll } = ctx;
    let items = ctx.items.slice().sort(mod.sort || ((a, b) => (b.dibuat || '').localeCompare(a.dibuat || '')));
    const isDone = it => mod.status ? it.status === mod.status[mod.status.length - 1].v : !!it.selesai;

    // Chip filter: alur status / centang selesai / field pilihan.
    let chips = [];
    const fv = this._filter[fkey] ?? (mod.done || mod.status ? 'aktif' : 'semua');
    if (mod.status) {
      chips = [['aktif', tr('Aktif', 'Active')], ...mod.status.map(s => [s.v, pkL(s.l)]), ['semua', tr('Semua', 'All')]];
      if (fv === 'aktif') items = items.filter(i => !isDone(i));
      else if (fv !== 'semua') items = items.filter(i => (i.status || mod.status[0].v) === fv);
    } else if (mod.done) {
      chips = [['aktif', tr('Belum', 'To do')], ['selesai', tr('Selesai', 'Done')], ['semua', tr('Semua', 'All')]];
      if (fv === 'aktif') items = items.filter(i => !i.selesai);
      else if (fv === 'selesai') items = items.filter(i => i.selesai);
    } else if (mod.filter) {
      const f = mod.fields.find(x => x.k === mod.filter);
      const vals = f.opts ? f.opts.map(o => [o.v, pkL(o.l)]) : this._datalistVals(ctx.items, f.k).map(v => [v, v]);
      chips = [['semua', tr('Semua', 'All')], ...vals];
      if (fv !== 'semua') items = items.filter(i => i[mod.filter] === fv);
    }

    const card = it => {
      const d = this._itemDetail(mod, it);
      const st = mod.status ? mod.status.findIndex(s => s.v === (it.status || mod.status[0].v)) : -1;
      const next = mod.status && st < mod.status.length - 1 ? mod.status[st + 1] : null;
      return `
        <div class="list-item hoverable pk-item ${isDone(it) ? 'pk-done' : ''}" data-open="${it.id}">
          ${mod.done ? `<button class="task-check ${it.selesai ? 'done' : ''}" data-done="${it.id}" data-stop><ion-icon name="checkmark"></ion-icon></button>`
                     : `<div class="item-icon" style="background:var(--prod-soft);color:var(--prod);"><ion-icon name="${mod.icon}"></ion-icon></div>`}
          <div style="flex:1;min-width:0;">
            <div class="pk-title">${esc(this._title4(mod, it))}</div>
            ${d.meta ? `<div class="pk-metas">${d.meta}</div>` : ''}
            ${d.body}
          </div>
          ${next ? `<button class="btn btn-sm pk-next" data-next="${it.id}" data-v="${next.v}" data-stop title="${tr('Lanjut ke', 'Move to')} ${esc(pkL(next.l))}">${esc(pkL(next.l))} <ion-icon name="arrow-forward"></ion-icon></button>` : ''}
        </div>`;
    };

    // Pengelompokan + progres (mis. milestone per proyek).
    let listHTML;
    if (mod.group && items.length) {
      const groups = {};
      items.forEach(i => (groups[i[mod.group] || tr('Tanpa nama', 'Untitled')] ||= []).push(i));
      const all = ctx.items;
      listHTML = Object.entries(groups).map(([g, arr]) => {
        const semua = all.filter(i => (i[mod.group] || tr('Tanpa nama', 'Untitled')) === g);
        const pct = Math.round(semua.filter(isDone).length / semua.length * 100);
        return `<div class="card pk-group">
          <div class="pk-group-head"><b>${esc(g)}</b><span>${pct}% · ${semua.filter(isDone).length}/${semua.length} ${tr('selesai', 'done')}</span></div>
          <div class="progress" style="margin-bottom:12px;"><div class="progress-fill purple" style="width:${pct}%"></div></div>
          <div class="pk-list">${arr.map(card).join('')}</div>
        </div>`;
      }).join('');
    } else {
      listHTML = items.length ? `<div class="pk-list">${items.map(card).join('')}</div>` : this._empty(mod);
    }

    el.innerHTML = `
      <div class="pk-toolbar">
        <div class="pk-chips">${chips.map(([v, l]) => `<button class="chip ${fv === v ? 'active' : ''}" data-filter="${esc(v)}">${esc(l)}</button>`).join('')}</div>
        ${this._addBtn()}
      </div>
      ${listHTML}`;

    $('#pkAdd', el).onclick = () => this._modal(ctx, null, mod.status ? { status: mod.status[0].v } : (mod.done ? { selesai: false } : {}));
    $$('[data-filter]', el).forEach(b => b.onclick = () => { this._filter[fkey] = b.dataset.filter; this._list(el, ctx); });
    $$('[data-stop]', el).forEach(b => b.addEventListener('click', e => e.stopPropagation()));
    $$('[data-viewsrc]', el).forEach(im => im.onclick = () => openImageViewer(im.dataset.viewsrc));
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));

    $$('[data-done]', el).forEach(b => b.onclick = async () => {
      const it = ctx.items.find(i => i.id === b.dataset.done);
      // Pengingat berulang bulanan: centang = maju ke bulan berikutnya.
      if (mod.repeat && it[mod.repeat] === 'bulanan' && !it.selesai && it.tanggal) {
        const d = parseDate(it.tanggal); d.setMonth(d.getMonth() + 1);
        await DB.update(coll, it.id, { tanggal: todayStr(d) });
        toast(tr(`Selesai ✅ Dijadwalkan lagi ${fmtDate(todayStr(d), { short: true })}`, `Done ✅ Rescheduled to ${fmtDate(todayStr(d), { short: true })}`));
      } else {
        await DB.update(coll, it.id, { selesai: !it.selesai });
      }
      ctx.rerender();
    });
    $$('[data-next]', el).forEach(b => b.onclick = async () => {
      await DB.update(coll, b.dataset.next, { status: b.dataset.v });
      ctx.rerender();
    });
    $$('[data-cl]', el).forEach(cb => cb.onchange = async () => {
      const it = ctx.items.find(i => i.id === cb.dataset.cl);
      const f = cb.dataset.f, s = it[f][+cb.dataset.i];
      const done = new Set(it[f + 'Done'] || []);
      cb.checked ? done.add(s) : done.delete(s);
      await DB.update(coll, it.id, { [f + 'Done']: [...done] });
      ctx.rerender();
    });
  },

  /* ================= KIND: LEDGER ================= */
  async _ledger(el, ctx) {
    const { mod, fkey } = ctx;
    const bulan = this._bulan[fkey] || monthStr();
    const jf = mod.fields.find(f => f.k === 'jenis');
    const arah = it => this._optOf(jf, it.jenis)?.arah ?? -1;
    const rows = ctx.items.filter(i => (i.tanggal || '').startsWith(bulan))
      .sort((a, b) => (b.tanggal || '').localeCompare(a.tanggal || '') || (b.dibuat || '').localeCompare(a.dibuat || ''));
    const sum = (arr, s) => arr.filter(i => arah(i) === s).reduce((t, i) => t + (+i.jumlah || 0), 0);
    const masuk = sum(rows, 1), keluar = sum(rows, -1);
    const hariIni = ctx.items.filter(i => i.tanggal === todayStr());
    const netHari = sum(hariIni, 1) - sum(hariIni, -1);

    // Rincian pengeluaran per jenis (bulan ini).
    const perJenis = jf.opts.filter(o => o.arah === -1).map(o => ({ o, t: rows.filter(i => i.jenis === o.v).reduce((t, i) => t + (+i.jumlah || 0), 0) })).filter(x => x.t > 0);

    el.innerHTML = `
      <div class="pk-toolbar">
        <input type="month" class="input pk-month" id="pkBulan" value="${bulan}">
        ${this._addBtn()}
      </div>
      <div class="grid grid-3 pk-sum">
        <div class="card"><div class="card-sub">${tr('Masuk (bulan ini)', 'In (this month)')}</div><div class="pk-num" style="color:var(--brand-dark)">${fmtRpM(masuk)}</div></div>
        <div class="card"><div class="card-sub">${tr('Keluar (bulan ini)', 'Out (this month)')}</div><div class="pk-num" style="color:var(--danger)">${fmtRpM(keluar)}</div></div>
        <div class="card"><div class="card-sub">${pkL(mod.net)}</div><div class="pk-num" style="color:${masuk - keluar < 0 ? 'var(--danger)' : 'var(--text)'}">${fmtRpM(masuk - keluar)}</div>
          <div class="card-sub">${tr('Hari ini', 'Today')}: ${fmtRpM(netHari)}</div></div>
      </div>
      ${perJenis.length ? `<div class="card" style="margin-bottom:14px;">
        <div class="card-title" style="margin-bottom:10px;">${tr('Rincian pengeluaran', 'Expense breakdown')}</div>
        ${perJenis.map(x => `<div class="pk-bar"><span>${esc(pkL(x.o.l))}</span><div class="progress"><div class="progress-fill red" style="width:${Math.round(x.t / keluar * 100)}%"></div></div><b>${fmtRpM(x.t)}</b></div>`).join('')}
      </div>` : ''}
      ${rows.length ? `<div class="pk-list">${rows.map(it => {
        const o = this._optOf(jf, it.jenis); const plus = (o?.arah ?? -1) === 1;
        return `<div class="list-item hoverable" data-open="${it.id}">
          <div class="item-icon" style="background:${plus ? 'var(--health-soft)' : 'var(--danger-soft)'};color:${plus ? 'var(--brand-dark)' : 'var(--danger)'};"><ion-icon name="${plus ? 'arrow-down' : 'arrow-up'}"></ion-icon></div>
          <div style="flex:1;min-width:0;">
            <div class="pk-title">${esc(o ? pkL(o.l) : it.jenis)}</div>
            <div class="pk-metas"><span class="pk-meta">${fmtDate(it.tanggal, { short: true })}</span>${['acara', 'catatan'].filter(k => it[k]).map(k => `<span class="pk-meta">${esc(it[k])}</span>`).join('')}</div>
          </div>
          <b style="color:${plus ? 'var(--brand-dark)' : 'var(--danger)'};white-space:nowrap;">${plus ? '+' : '−'}${fmtRpM(it.jumlah)}</b>
        </div>`;
      }).join('')}</div>` : this._empty(mod)}`;

    $('#pkBulan', el).onchange = e => { this._bulan[fkey] = e.target.value || monthStr(); this._ledger(el, ctx); };
    $('#pkAdd', el).onclick = () => this._modal(ctx);
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));
  },

  /* ================= KIND: STOCK ================= */
  _isLow(s) { return s.minimal !== null && s.minimal !== undefined && s.minimal !== '' && +s.stok <= +s.minimal; },

  async _stock(el, ctx) {
    const { mod, coll } = ctx;
    const items = ctx.items.slice().sort((a, b) => (this._isLow(b) - this._isLow(a)) || (a.judul || '').localeCompare(b.judul || ''));
    const low = items.filter(s => this._isLow(s));

    el.innerHTML = `
      <div class="pk-toolbar"><div></div>${this._addBtn(tr('Tambah Produk', 'Add Product'))}</div>
      ${low.length ? `<div class="pk-warn"><ion-icon name="warning-outline"></ion-icon><div><b>${tr(`${low.length} produk perlu restock`, `${low.length} product(s) need restocking`)}</b><br>${low.map(s => esc(s.judul)).join(', ')}</div></div>` : ''}
      ${items.length ? `<div class="pk-list">${items.map(s => `
        <div class="list-item hoverable" data-open="${s.id}">
          <div class="item-icon" style="background:${this._isLow(s) ? 'var(--danger-soft)' : 'var(--prod-soft)'};color:${this._isLow(s) ? 'var(--danger)' : 'var(--prod)'};"><ion-icon name="${mod.icon}"></ion-icon></div>
          <div style="flex:1;min-width:0;">
            <div class="pk-title">${esc(s.judul)}</div>
            <div class="pk-metas">${this._isLow(s) ? `<span class="badge badge-red">${tr('Menipis', 'Low')}</span>` : ''}${s.minimal != null && s.minimal !== '' ? `<span class="pk-meta">${tr('min', 'min')} ${s.minimal}</span>` : ''}</div>
          </div>
          <div class="pk-stepper" data-stop>
            <button class="mini-icon-btn" data-step="${s.id}" data-d="-1"><ion-icon name="remove"></ion-icon></button>
            <b>${+s.stok || 0} <small>${esc(s.satuan || '')}</small></b>
            <button class="mini-icon-btn" data-step="${s.id}" data-d="1"><ion-icon name="add"></ion-icon></button>
          </div>
        </div>`).join('')}</div>` : this._empty(mod)}`;

    $('#pkAdd', el).onclick = () => this._modal(ctx);
    $$('[data-stop]', el).forEach(b => b.addEventListener('click', e => e.stopPropagation()));
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));
    $$('[data-step]', el).forEach(b => b.onclick = async () => {
      const s = ctx.items.find(i => i.id === b.dataset.step);
      const baru = Math.max(0, (+s.stok || 0) + (+b.dataset.d));
      await DB.update(coll, s.id, { stok: baru });
      if (this._isLow({ ...s, stok: baru }) && !this._isLow(s)) toast(tr(`Stok ${s.judul} menipis — saatnya restock!`, `${s.judul} is running low — time to restock!`), 'warning');
      ctx.rerender();
    });
  },

  /* ================= KIND: METRIC ================= */
  async _metric(el, ctx) {
    const { mod } = ctx;
    const pf = mod.fields.find(f => f.k === 'periode');
    el.innerHTML = `
      <div class="pk-toolbar"><div></div>${this._addBtn(tr('Tambah Metrik', 'Add Metric'))}</div>
      ${ctx.items.length ? `<div class="grid grid-2">${ctx.items.map(m => {
        const pct = m.target ? Math.round((+m.capaian || 0) / +m.target * 100) : 0;
        return `<div class="card hoverable pk-metric" data-open="${m.id}">
          <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
            <b>${esc(m.judul)}</b><span class="badge badge-blue">${esc(pkL(this._optOf(pf, m.periode)?.l || pf.opts[0].l))}</span>
          </div>
          <div class="pk-num">${(+m.capaian || 0).toLocaleString('id-ID')} <small>/ ${(+m.target || 0).toLocaleString('id-ID')} ${esc(m.satuan || '')}</small></div>
          <div class="progress"><div class="progress-fill ${pct >= 100 ? '' : 'purple'}" style="width:${clamp(pct, 0, 100)}%"></div></div>
          <div class="card-sub" style="margin-top:6px;">${pct}% ${pct >= 100 ? tr('· target tercapai 🎉', '· target reached 🎉') : tr('dari target', 'of target')}</div>
        </div>`;
      }).join('')}</div>` : this._empty(mod)}`;
    $('#pkAdd', el).onclick = () => this._modal(ctx);
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));
  },

  /* ================= KIND: WEEKLY ================= */
  async _weekly(el, ctx) {
    const { mod } = ctx;
    const today = new Date().getDay();
    const byDay = PK_DAYS.map(d => ({ d, rows: ctx.items.filter(i => +i.hari === d.v).sort((a, b) => (a.mulai || '').localeCompare(b.mulai || '')) }));
    el.innerHTML = `
      <div class="pk-toolbar"><div></div>${this._addBtn()}</div>
      ${ctx.items.length ? `<div class="pk-week">${byDay.filter(x => x.rows.length || x.d.v === today).map(({ d, rows }) => `
        <div class="card pk-day ${d.v === today ? 'today' : ''}">
          <div class="pk-day-head">${tr(d.id, d.en)}${d.v === today ? ` <span class="badge badge-green">${tr('Hari ini', 'Today')}</span>` : ''}</div>
          ${rows.length ? rows.map(r => {
            const meta = mod.fields.filter(f => f.show === 'meta' && r[f.k]).map(f => esc(r[f.k])).join(' · ');
            return `<div class="pk-slot" data-open="${r.id}"><span class="pk-time">${esc(r.mulai || '')}${r.selesai ? '–' + esc(r.selesai) : ''}</span><div><b>${esc(r.judul)}</b>${meta ? `<div class="pk-meta">${meta}</div>` : ''}</div></div>`;
          }).join('') : `<div class="card-sub">${tr('Kosong', 'Free')}</div>`}
        </div>`).join('')}</div>` : this._empty(mod)}`;
    $('#pkAdd', el).onclick = () => this._modal(ctx);
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));
  },

  /* ================= KIND: ROUTINE ================= */
  async _routine(el, ctx) {
    const { mod, coll } = ctx;
    const t = todayStr(), dow = new Date().getDay();
    const forToday = ctx.items.filter(r => !r.hari?.length || r.hari.includes(dow));
    const doneToday = r => !!(r.log && r.log[t]);
    const hariTxt = r => !r.hari?.length ? tr('Setiap hari', 'Every day') : PK_DAYS.filter(d => r.hari.includes(d.v)).map(d => tr(d.id.slice(0, 3), d.en)).join(', ');

    el.innerHTML = `
      <div class="pk-toolbar"><div class="card-title">${tr('Hari ini', 'Today')} · ${forToday.filter(doneToday).length}/${forToday.length}</div>${this._addBtn()}</div>
      ${forToday.length ? `<div class="pk-list" style="margin-bottom:20px;">${forToday.map(r => `
        <div class="list-item ${doneToday(r) ? 'pk-done' : ''}">
          <button class="task-check ${doneToday(r) ? 'done' : ''}" data-tick="${r.id}"><ion-icon name="checkmark"></ion-icon></button>
          <div style="flex:1;min-width:0;"><div class="pk-title">${esc(r.judul)}</div>${r.siapa ? `<div class="pk-meta">${esc(r.siapa)}</div>` : ''}</div>
        </div>`).join('')}</div>` : `<div class="card-sub" style="margin-bottom:20px;">${tr('Tidak ada rutinitas untuk hari ini.', 'No chores for today.')}</div>`}
      <div class="section-head" style="margin-top:0;"><h2>${tr('Semua Rutinitas', 'All Routines')}</h2></div>
      ${ctx.items.length ? `<div class="pk-list">${ctx.items.map(r => `
        <div class="list-item hoverable" data-open="${r.id}">
          <div class="item-icon" style="background:var(--prod-soft);color:var(--prod);"><ion-icon name="${mod.icon}"></ion-icon></div>
          <div style="flex:1;min-width:0;"><div class="pk-title">${esc(r.judul)}</div><div class="pk-metas"><span class="pk-meta">${hariTxt(r)}</span>${r.siapa ? `<span class="pk-meta">${esc(r.siapa)}</span>` : ''}</div></div>
        </div>`).join('')}</div>` : this._empty(mod)}`;

    $('#pkAdd', el).onclick = () => this._modal(ctx);
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));
    $$('[data-tick]', el).forEach(b => b.onclick = async () => {
      const r = ctx.items.find(i => i.id === b.dataset.tick);
      // Simpan log 14 hari terakhir saja supaya dokumen tidak membengkak.
      const log = Object.fromEntries(Object.entries(r.log || {}).filter(([d]) => daysUntil(d) > -14));
      if (log[t]) delete log[t]; else log[t] = true;
      await DB.update(coll, r.id, { log });
      ctx.rerender();
    });
  },

  /* ================= KIND: MENU + DAFTAR BELANJA ================= */
  async _menu(el, ctx) {
    const { mod, coll } = ctx;
    const t = todayStr();
    const wf = mod.fields.find(f => f.k === 'waktu');
    const urutWaktu = v => wf.opts.findIndex(o => o.v === v);
    // Menu hari ini s/d 7 hari ke depan.
    const upcoming = ctx.items.filter(m => m.tanggal >= t && daysUntil(m.tanggal) <= 7)
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || urutWaktu(a.waktu) - urutWaktu(b.waktu));
    const lalu = ctx.items.filter(m => m.tanggal < t).sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 10);

    // Daftar belanja = gabungan bahan dari menu 7 hari ke depan (dedup, tanpa beda huruf besar/kecil).
    const norm = s => s.toLowerCase().trim();
    const belanja = new Map();
    upcoming.forEach(m => (m.bahan || []).forEach(b => {
      const k = norm(b);
      if (!belanja.has(k)) belanja.set(k, { nama: b, dibeli: true, menu: [] });
      const e = belanja.get(k);
      e.menu.push(m);
      if (!(m.dibeli || []).map(norm).includes(k)) e.dibeli = false;
    }));
    const list = [...belanja.entries()].sort((a, b) => a[1].dibeli - b[1].dibeli);

    const byDate = {};
    upcoming.forEach(m => (byDate[m.tanggal] ||= []).push(m));
    const menuCard = m => {
      const o = this._optOf(wf, m.waktu);
      return `<div class="pk-slot" data-open="${m.id}"><span class="badge badge-purple">${esc(o ? pkL(o.l) : '')}</span><div><b>${esc(m.judul)}</b>${m.bahan?.length ? `<div class="pk-meta">${esc(m.bahan.join(', '))}</div>` : ''}</div></div>`;
    };

    el.innerHTML = `
      <div class="pk-toolbar"><div></div>${this._addBtn(tr('Tambah Menu', 'Add Meal'))}</div>
      <div class="grid grid-2 pk-menu-grid">
        <div>
          <div class="card-title" style="margin-bottom:10px;"><ion-icon name="restaurant-outline"></ion-icon>${tr('Menu 7 hari ke depan', 'Next 7 days')}</div>
          ${Object.keys(byDate).length ? Object.entries(byDate).map(([d, arr]) => `
            <div class="card pk-day ${d === t ? 'today' : ''}">
              <div class="pk-day-head">${fmtDate(d, { weekday: true })}${d === t ? ` <span class="badge badge-green">${tr('Hari ini', 'Today')}</span>` : ''}</div>
              ${arr.map(menuCard).join('')}
            </div>`).join('') : this._empty(mod)}
          ${lalu.length ? `<details class="pk-past"><summary>${tr('Menu sebelumnya', 'Past meals')}</summary>${lalu.map(m => `<div class="pk-slot" data-open="${m.id}"><span class="pk-time">${fmtDate(m.tanggal, { short: true })}</span><div><b>${esc(m.judul)}</b></div></div>`).join('')}</details>` : ''}
        </div>
        <div class="card">
          <div class="card-title" style="margin-bottom:4px;"><ion-icon name="cart-outline"></ion-icon>${tr('Daftar Belanja', 'Shopping List')}</div>
          <div class="card-sub" style="margin-bottom:12px;">${tr('Otomatis dari bahan menu 7 hari ke depan.', 'Built from the next 7 days of meals.')}</div>
          ${list.length ? list.map(([k, b]) => `
            <label class="pk-cl-row ${b.dibeli ? 'done' : ''}"><input type="checkbox" data-buy="${esc(k)}" ${b.dibeli ? 'checked' : ''}> <span>${esc(b.nama)}</span>
              <small class="pk-meta" style="margin-left:auto;">${b.menu.length}× ${tr('menu', 'meal')}</small></label>`).join('')
            : `<div class="card-sub">${tr('Belum ada bahan. Isi "Bahan belanja" saat menambah menu.', 'No ingredients yet. Fill them in when adding a meal.')}</div>`}
        </div>
      </div>`;

    $('#pkAdd', el).onclick = () => this._modal(ctx);
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));
    $$('[data-buy]', el).forEach(cb => cb.onchange = async () => {
      const k = cb.dataset.buy, e = belanja.get(k);
      // Tandai/lepas bahan itu di SEMUA menu yang memakainya.
      for (const m of e.menu) {
        const cur = (m.dibeli || []).filter(x => norm(x) !== k);
        if (cb.checked) cur.push(m.bahan.find(x => norm(x) === k));
        await DB.update(coll, m.id, { dibeli: cur });
      }
      ctx.rerender();
    });
  },

  /* ================= KIND: HOURS (jam kerja) ================= */
  _durasi(r) {
    const toMin = s => { const [h, m] = String(s || '').split(':').map(Number); return h * 60 + (m || 0); };
    if (!r.mulai || !r.selesai) return 0;
    let d = toMin(r.selesai) - toMin(r.mulai);
    if (d < 0) d += 24 * 60; // lewat tengah malam
    return d;
  },
  _fmtJam(min) { return `${Math.floor(min / 60)}j ${String(min % 60).padStart(2, '0')}m`; },

  async _hours(el, ctx) {
    const { mod } = ctx;
    const batas = +(DB.user?.batasJamKerja) || 8;
    const perHari = {};
    ctx.items.forEach(r => { perHari[r.tanggal] = (perHari[r.tanggal] || 0) + this._durasi(r); });
    const t = todayStr();
    // Minggu ini (Senin–Minggu).
    const now = new Date(); const senin = new Date(now); senin.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    const mingguIni = Object.entries(perHari).filter(([d]) => d >= todayStr(senin) && d <= t).reduce((a, [, m]) => a + m, 0);
    const lembur = Object.values(perHari).filter(m => m > batas * 60).length;
    const hariIni = perHari[t] || 0;
    const tanggalList = Object.keys(perHari).sort().reverse().slice(0, 30);

    el.innerHTML = `
      <div class="pk-toolbar">
        <div style="display:flex;align-items:center;gap:8px;font-size:.85rem;font-weight:600;">${tr('Batas jam/hari', 'Daily limit')}
          <input type="number" class="input" id="pkBatas" min="1" max="24" step="0.5" value="${batas}" style="width:80px;"></div>
        ${this._addBtn(tr('Catat Jam', 'Log Hours'))}
      </div>
      <div class="grid grid-3 pk-sum">
        <div class="card"><div class="card-sub">${tr('Hari ini', 'Today')}</div><div class="pk-num" style="color:${hariIni > batas * 60 ? 'var(--danger)' : 'var(--text)'}">${this._fmtJam(hariIni)}</div>
          <div class="progress"><div class="progress-fill ${hariIni > batas * 60 ? 'red' : 'blue'}" style="width:${clamp(Math.round(hariIni / (batas * 60) * 100), 0, 100)}%"></div></div></div>
        <div class="card"><div class="card-sub">${tr('Minggu ini', 'This week')}</div><div class="pk-num">${this._fmtJam(mingguIni)}</div></div>
        <div class="card"><div class="card-sub">${tr('Hari lewat batas', 'Days over limit')}</div><div class="pk-num" style="color:${lembur ? 'var(--danger)' : 'var(--text)'}">${lembur}</div></div>
      </div>
      ${hariIni > batas * 60 ? `<div class="pk-warn"><ion-icon name="warning-outline"></ion-icon><div>${tr('Hari ini kamu sudah melewati batas jam kerja. Waktunya istirahat 🙏', "You're over your work-hour limit today. Time to rest 🙏")}</div></div>` : ''}
      ${tanggalList.length ? `<div class="pk-list">${tanggalList.map(d => {
        const over = perHari[d] > batas * 60;
        return `<div class="card pk-day"><div class="pk-day-head">${fmtDate(d, { weekday: true })} <span class="badge ${over ? 'badge-red' : 'badge-gray'}">${this._fmtJam(perHari[d])}${over ? ' · ' + tr('lewat batas', 'over limit') : ''}</span></div>
          ${ctx.items.filter(r => r.tanggal === d).sort((a, b) => (a.mulai || '').localeCompare(b.mulai || '')).map(r =>
            `<div class="pk-slot" data-open="${r.id}"><span class="pk-time">${esc(r.mulai)}–${esc(r.selesai)}</span><div>${this._fmtJam(this._durasi(r))}${r.catatan ? ` · <span class="pk-meta">${esc(r.catatan)}</span>` : ''}</div></div>`).join('')}
        </div>`;
      }).join('')}</div>` : this._empty(mod)}`;

    $('#pkBatas', el).onchange = async e => {
      const v = clamp(+e.target.value || 8, 1, 24);
      await DB.updateUser({ batasJamKerja: v });
      ctx.rerender();
    };
    $('#pkAdd', el).onclick = () => this._modal(ctx);
    $$('[data-open]', el).forEach(c => c.onclick = () => this._modal(ctx, ctx.items.find(i => i.id === c.dataset.open)));
  }
};
