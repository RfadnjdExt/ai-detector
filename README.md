# ⚡ Detektor Teks AI

Web app berbasis **SvelteKit + Bun** untuk mendeteksi apakah sebuah teks ditulis oleh AI.

Sistem menganalisis tiga jenis pola:
- **Substitusi kata** — kata sederhana yang diganti AI dengan sinonim formal (misal: *use* → *utilize*)
- **Frasa pengisi** — transisi berlebihan seperti *"furthermore"*, *"it is worth noting"*, *"perlu dicatat"*
- **Kosakata formal** — kata kaku yang jarang dipakai manusia seperti *robust*, *comprehensive*, *holistic*

## Stack

| Layer     | Tech                                   |
|-----------|----------------------------------------|
| Runtime   | [Bun](https://bun.sh) ≥ 1.0           |
| Framework | SvelteKit 2 + Svelte 5                 |
| AI Engine | Anthropic API (`claude-sonnet-4-6`)    |
| Adapter   | `svelte-adapter-bun`                   |

## Setup

### 1. Install Bun

```bash
curl -fsSL https://bun.sh/install | bash
```

### 2. Install dependencies

```bash
bun install
```

### 3. Konfigurasi API key

```bash
cp .env.example .env
```

Edit file `.env`:
```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxx
```

> Dapatkan API key di [console.anthropic.com](https://console.anthropic.com)

Bun otomatis membaca `.env` — tidak perlu package tambahan seperti `dotenv`.

### 4. Development

```bash
bun run dev
# → http://localhost:5173
```

### 5. Production

```bash
bun run build      # build ke ./build/
bun run start      # jalankan server → http://localhost:3000
```

## Struktur project

```
src/
├── app.html                  # HTML shell
├── app.css                   # Global styles (termasuk .mark-* classes)
└── routes/
    ├── +layout.svelte        # Root layout (Svelte 5)
    ├── +page.svelte          # Halaman utama — UI + logika reaktif
    └── api/
        └── detect/
            └── +server.js    # POST /api/detect → Anthropic API proxy
```

## Cara kerja

```
Browser (Svelte 5)
  │  POST /api/detect { text }
  ▼
+server.js  ←  ANTHROPIC_API_KEY dari .env (dibaca Bun)
  │  POST api.anthropic.com/v1/messages
  ▼
Claude (claude-sonnet-4-6)
  │  JSON: { ai_probability, patterns, summary, indicators }
  ▼
UI: skor, highlight inline, daftar pola
```
