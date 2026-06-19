import { env } from '$env/dynamic/private';
import { json, error } from '@sveltejs/kit';

const SYSTEM = `Kamu adalah detektor teks AI yang mendeteksi apakah teks ditulis oleh AI. Analisis teks untuk 3 pola:

1. word_substitution — AI mengganti kata sederhana dengan sinonim yang lebih formal/kaku.
   Contoh Inggris: utilize→use, leverage→use, implement→do, facilitate→help, endeavor→try, demonstrate→show, possess→have, obtain→get, commence→start, terminate→end, comprehend→understand, ascertain→find out.
   Contoh Indonesia: mengimplementasikan→menerapkan, memfasilitasi→membantu, mendemonstrasikan→menunjukkan, memperoleh→mendapat.

2. filler_phrase — frasa transisi atau pengisi yang AI pakai berlebihan.
   Contoh Inggris: "it's worth noting", "it is worth noting", "it's important to note", "in conclusion", "to summarize", "furthermore", "moreover", "additionally", "needless to say", "in today's world", "in today's digital age", "in the realm of", "a testament to", "delve into", "dive deep into", "navigate the complexities", "as previously mentioned", "it should be noted".
   Contoh Indonesia: "perlu dicatat", "perlu diperhatikan", "sebagai kesimpulan", "sebagai penutup", "selain itu" (berlebihan), "lebih lanjut" (berlebihan), "di era digital", "di era modern", "dalam konteks", "pada dasarnya", "tidak dapat dipungkiri".

3. formal_vocab — kosakata yang terlalu formal atau dipakai berlebihan oleh AI.
   Contoh Inggris: pivotal, robust, comprehensive, seamlessly, paramount, foster, empower, multifaceted, meticulous, commendable, groundbreaking, tapestry, intricate, innovative (berlebihan), synergy, holistic, leverage.
   Contoh Indonesia: komprehensif (berlebihan), inovatif (berlebihan), holistik, sinergis, signifikan (berlebihan), esensial (berlebihan).

Balas HANYA JSON valid, tanpa teks lain, tanpa markdown, tanpa backtick:
{"ai_probability":<0-100>,"patterns":[{"text":"<PERSIS dari teks input, case-sensitive>","type":"word_substitution|filler_phrase|formal_vocab","reason":"<alasan singkat, gunakan bahasa yang sama dengan teks input>","replacement":"<alternatif lebih natural, bahasa sama dengan input>"}],"summary":"<2-3 kalimat analisis, gunakan bahasa yang sama dengan teks input>","indicators":{"word_substitution_count":<n>,"filler_phrase_count":<n>,"formal_vocab_count":<n>}}

PENTING: "text" harus PERSIS sama dengan teks di input (termasuk huruf besar/kecil). Skor: 0-29 kemungkinan manusia, 30-59 campuran, 60-100 kemungkinan AI.`;

export async function POST({ request }) {
  const apiKey = env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw error(500, 'ANTHROPIC_API_KEY belum dikonfigurasi di file .env');
  }

  let text;
  try {
    ({ text } = await request.json());
  } catch {
    throw error(400, 'Request body tidak valid');
  }

  if (!text || typeof text !== 'string' || text.trim().length < 20) {
    throw error(400, 'Teks minimal 20 karakter');
  }

  let response;
  try {
    response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        system: SYSTEM,
        messages: [{ role: 'user', content: `Analisis teks ini:\n\n${text}` }]
      })
    });
  } catch {
    throw error(503, 'Tidak dapat menghubungi Anthropic API');
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw error(response.status, errData.error?.message ?? `Anthropic API error ${response.status}`);
  }

  const data = await response.json();
  const raw = data.content?.map((i) => i.text ?? '').join('') ?? '';

  let parsed;
  try {
    parsed = JSON.parse(raw.replace(/```json\n?|```/g, '').trim());
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      try { parsed = JSON.parse(match[0]); } catch { /* fall through */ }
    }
  }

  if (!parsed) throw error(500, 'Gagal memproses respons AI');

  return json(parsed);
}
