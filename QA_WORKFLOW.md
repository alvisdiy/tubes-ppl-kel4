# ARTORA QA Workflow

Panduan standar automated testing dan Continuous Integration (CI) untuk repository **ARTORA** (`https://github.com/alvisdiy/tubes-ppl-kel4`).

---

## 1. Testing Framework yang Digunakan

Konfigurasi automated testing ARTORA menggunakan:

- **Vitest** (`vitest`) — test runner dan assertion library yang terintegrasi dengan konfigurasi Vite (`vite.config.js`).
- **React Testing Library** (`@testing-library/react`) — rendering dan querying komponen React berbasis perilaku pengguna.
- **@testing-library/jest-dom** — matcher DOM tambahan untuk Vitest (`toBeInTheDocument`, `toHaveTextContent`, `toHaveAttribute`, dll.) yang dimuat melalui `tests/setup.js`.
- **@testing-library/user-event** — simulasi interaksi pengguna (ketik, klik, submit, navigasi keyboard).
- **jsdom** — environment DOM simulasi untuk menjalankan test komponen dan integrasi secara offline di Node.js.

---

## 2. Struktur Direktori Testing

```text
tests/
├── unit/          # Unit test untuk helper, formatter, sanitasi, dan utilitas murni
├── integration/   # Integration test untuk service API, pencarian, filter, dan alur data
├── components/    # Component test untuk halaman dan komponen UI React
├── system/        # System / end-to-end routing test lintas halaman (App + Layout + Router)
└── setup.js       # Konfigurasi global sebelum setiap test (jest-dom, cleanup, reset mock)
```

---

## 3. Cara Menjalankan Test

Menjalankan test dalam mode watch (untuk pengembangan lokal):

```bash
npm test
```

Menjalankan seluruh test satu kali hingga selesai (mode CI / verifikasi):

```bash
npm run test:run
```

Menjalankan satu file test tertentu:

```bash
npx vitest run tests/unit/nama-file.test.js
```

---

## 4. Cara Menjalankan Lint dan Build

Jalankan perintah berikut sebelum melakukan commit atau membuka Pull Request:

```bash
npm run lint
npm run build
```

- `npm run lint` menjalankan `oxlint src` untuk memeriksa kualitas dan sintaks kode di `src/`.
- `npm run build` menjalankan `vite build` untuk memastikan aplikasi dapat dibundle tanpa error.

---

## 5. Standar Penamaan File Test

- File test utilitas/service non-JSX: `<nama-modul>.test.js` (contoh: `tests/unit/imageHelper.test.js`).
- File test komponen/halaman React: `<nama-komponen-atau-fitur>.test.jsx` (contoh: `tests/components/home.test.jsx`).
- Letakkan file sesuai kategori pada folder `tests/unit/`, `tests/integration/`, `tests/components/`, atau `tests/system/`.

---

## 6. Standar Penggunaan Mock dan Fixture

1. **Deterministik & Offline:** Seluruh automated test **wajib** menggunakan mock/fixture lokal yang deterministik. Test tidak boleh bergantung pada koneksi internet atau memanggil Art Institute of Chicago API secara langsung.
2. **Jangan Ubah Source Produksi demi Test:** Jangan memodifikasi halaman React, komponen, atau service API produksi hanya untuk membuat test berhasil.
3. **API Key & Environment Variable:** Art Institute of Chicago Public API bersifat publik dan **tidak membutuhkan API Key**. Jangan membuat API Key palsu atau menambahkan secret yang tidak diperlukan. Variabel `VITE_*` diekspos ke client bundle sehingga **bukan** tempat untuk menyimpan secret.
4. **Mocking Module/HTTP:** Gunakan `vi.mock(...)` atau `vi.spyOn(...)` pada service (`src/services/*`) atau client HTTP (`axios`) dengan data fixture yang merepresentasikan struktur respons aktual API.

---

## 7. Standar Assertion

- Gunakan assertion yang spesifik dan bermakna dengan `expect` dari Vitest dan matcher `@testing-library/jest-dom`.
- Prioritaskan query React Testing Library yang aksesibel (`getByRole`, `getByLabelText`, `getByPlaceholderText`, `getByText`) sebelum `getByTestId`.
- Untuk proses asinkron (fetch data, debounce pencarian, transisi UI), gunakan `findBy*` atau `waitFor` dari `@testing-library/react`.
- **Jangan pernah** menyatakan test `PASS` sebelum test benar-benar dijalankan dan seluruh assertion lolos.

---

## 8. Aturan Reset Mock dan Cache

- Konfigurasi `vite.config.js` mengaktifkan `clearMocks: true` dan `restoreMocks: true`.
- `tests/setup.js` menjalankan `cleanup()` dari `@testing-library/react` dan `vi.clearAllMocks()` pada `afterEach`.
- Jika test menguji service yang memiliki in-memory cache (misalnya cache di `src/services/api.js`), pastikan cache dibersihkan atau gunakan parameter/key unik di setiap skenario test agar state antar test tidak saling bocor.

---

## 9. Aturan Commit

- Gunakan format pesan commit yang jelas dan konsisten, misalnya:
  - `test: add TC-03 artwork search validation`
  - `test: add TC-08 artist helper unit tests`
- Setiap anggota **wajib** melakukan commit menggunakan akun GitHub masing-masing.
- **Dilarang** menggunakan `git add .` secara membabi buta. Pastikan file `.env`, `node_modules/`, dan `dist/` tidak ikut ter-commit.

---

## 10. Aturan Branch & Pull Request

### Struktur Branch QA

```text
main
└── qa/test-automation
    ├── qa/alvis-tests
    ├── qa/risa-tests
    ├── qa/imelda-tests
    └── qa/nisfa-tests
```

### Alur Kerja Pull Request

1. Branch integrasi QA adalah **`qa/test-automation`**.
2. Setiap anggota tim membuat **1 branch kerja** langsung dari `qa/test-automation` dan mengerjakan seluruh test case bagiannya di branch tersebut (tidak perlu membuat branch terpisah per test case):
   - Alvis: `qa/alvis-tests` (TC-01, TC-02)
   - Risa: `qa/risa-tests` (TC-03, TC-04, TC-05)
   - Imelda: `qa/imelda-tests` (TC-06, TC-07, TC-08)
   - Nisfa: `qa/nisfa-tests` (TC-09, TC-10, TC-11)
3. Setelah seluruh test case selesai dan lolos `npm run test:run`, `npm run lint`, dan `npm run build` secara lokal, ajukan **Pull Request** dengan base **`qa/test-automation`** (bukan langsung ke `main`).
4. Maintainer akan mereview PR dan memastikan seluruh check GitHub Actions (`ARTORA QA`) berstatus hijau sebelum di-merge ke `qa/test-automation`.

---

## 11. Pembagian Tanggung Jawab Anggota (TC-01 s.d. TC-11)

| Anggota | Peran | ID | Test Case | Jenis | Lokasi Usulan |
| --- | --- | --- | --- | --- | --- |
| **Alvis** | Maintainer + Homepage | TC-01 | Homepage Rendering & Featured Artwork | Component | `tests/components/home.test.jsx` |
| **Alvis** | Maintainer + Homepage | TC-02 | Main Navigation & Routing | System/Integration | `tests/system/navigation.test.jsx` |
| **Risa** | Artwork Explorer | TC-03 | Artwork Search Validation | Integration | `tests/integration/artworkSearch.test.jsx` |
| **Risa** | Artwork Explorer | TC-04 | Artwork Department & Category Filter | Integration | `tests/integration/artworkFilter.test.jsx` |
| **Risa** | Artwork Explorer | TC-05 | Artwork Pagination & Empty Result | Component/Integration | `tests/components/artworkPagination.test.jsx` |
| **Imelda** | Artist Explorer | TC-06 | Artist Search Validation | Integration | `tests/integration/artistSearch.test.jsx` |
| **Imelda** | Artist Explorer | TC-07 | Artist Profile & Associated Artworks | Component/Integration | `tests/components/artistProfile.test.jsx` |
| **Imelda** | Artist Explorer | TC-08 | Artist Biography & Helper Sanitization | Unit | `tests/unit/artistHelpers.test.js` |
| **Nisfa** | Artwork Detail | TC-09 | Artwork Detail Retrieval | Integration | `tests/integration/artworkDetail.test.jsx` |
| **Nisfa** | Artwork Detail | TC-10 | IIIF Image URL Validation | Unit | `tests/unit/imageHelper.test.js` |
| **Nisfa** | Artwork Detail | TC-11 | Invalid Artwork ID & Detail Error State | Component/Integration | `tests/components/artworkDetailError.test.jsx` |

---

## 12. Cara Membaca Hasil GitHub Actions

1. Buka repository di GitHub lalu masuk ke tab **Actions**.
2. Pilih workflow **ARTORA QA** (`.github/workflows/qa.yml`).
3. Workflow berjalan otomatis saat `push` atau `pull_request` ke branch `main` dan `qa/test-automation`.
4. Buka job **`test-and-build`** untuk melihat status setiap langkah:
   - **Install dependencies (`npm ci`)** — memastikan `package.json` dan `package-lock.json` sinkron.
   - **Run automated tests (`npm run test:run`)** — menampilkan ringkasan jumlah file test, test yang lulus, atau detail failure beserta stack trace.
   - **Run lint (`npm run lint`)** — menampilkan warning/error dari `oxlint`.
   - **Build application (`npm run build`)** — memastikan bundling Vite berhasil tanpa error.
5. Jika ada step yang gagal (ikon silang merah), klik step tersebut untuk membaca log error dan perbaiki di branch masing-masing sebelum melakukan push ulang.
