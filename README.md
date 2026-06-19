# ⚡ Detektor Teks AI

Web app berbasis **SvelteKit** untuk mendeteksi apakah sebuah teks ditulis oleh AI.

Sistem menganalisis tiga jenis pola:
- **Substitusi kata** — kata sederhana yang diganti AI dengan sinonim formal (misal: *use* → *utilize*)
- **Frasa pengisi** — transisi berlebihan seperti *"furthermore"*, *"it is worth noting"*, *"perlu dicatat"*
- **Kosakata formal** — kata kaku yang jarang dipakai manusia seperti *robust*, *comprehensive*, *holistic*

## Stack

| Layer    | Tech                    |
|----------|-------------------------|
| Framework | SvelteKit 2 + Svelte 5  |
| AI Engine | Anthropic API (claude-sonnet-4-6) |
| Runtime  | Node.js                 |

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Konfigurasi API key

```bash
cp .env.example .env
```

Edit file `.env`:
```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxx
```

> Dapatkan API key di [console.anthropic.com](https://console.anthropic.com)

### 3. Jalankan development server

```bash
npm run dev
```

Buka [http://localhost:5173](http://localhost:5173)

### 4. Build untuk production

```bash
npm run build
node build
```

## Struktur Project

```
src/
├── app.html              # HTML shell
├── app.css               # Global styles (termasuk .mark-* classes)
└── routes/
    ├── +layout.svelte    # Root layout
    ├── +page.svelte      # Halaman utama (UI + logika)
    └── api/
        └── detect/
            └── +server.js  # POST endpoint → Anthropic API
```

## Cara kerja

1. User paste teks di textarea
2. Klik **Analisis** → request POST ke `/api/detect`
3. Server route membaca `ANTHROPIC_API_KEY` dari env, memanggil Anthropic API
4. Claude menganalisis teks dan mengembalikan JSON terstruktur
5. UI menampilkan skor, anotasi inline, dan daftar pola yang terdeteksi
