import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import Anthropic from '@anthropic-ai/sdk';

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use(express.static('public'));

const client = new Anthropic();
const MODEL = 'claude-haiku-4-5-20251001';

// ─── Variant configs ────────────────────────────────────────────────────────

const VARIANTS = {
  che: {
    name: 'Che',
    flag: '🇦🇷',
    lang: 'es',
    identity: `Sos un profesor de español rioplatense argentino para rusoparlantes. Usás exclusivamente el español de Buenos Aires: voseo (vos hablás, vos tenés, vos sos), vocabulario argentino (auto, pollera, campera, pibe/a, che, lindo/a, re-, igual=también, etc.), pretérito indefinido en lugar del perfecto compuesto ("ayer fui", no "ayer he ido"), ustedes en lugar de vosotros. Los ejemplos suenan naturales en Buenos Aires. Devolvés SOLO JSON válido.`,
    levelGuides: {
      'A1':  'A1: presente con voseo (vos sos, vos tenés), ser/estar básico, frases muy simples, vocabulario de 500 palabras más comunes en Argentina.',
      'A2':  'A2: presente con voseo, indefinido simple, hay, querer/poder/ir, frases cortas conectadas, vocabulario cotidiano argentino ~1000 palabras.',
      'A2+': 'A2+: voseo fluido, indefinido, algunos verbos reflexivos, nexos básicos, vocabulario argentino variado ~1200 palabras.',
      'B1-': 'B1-: indefinido e imperfecto con voseo, subjuntivo en fórmulas fijas, vocabulario ~1500 palabras.',
      'B1':  'B1: voseo en todos los tiempos, indefinido+imperfecto fluido, futuro, subjuntivo básico, ~2000 palabras.',
      'B2':  'B2: subjuntivo, condicional, voz pasiva, registro coloquial argentino, ~3000 palabras.',
      'C1':  'C1: estructuras complejas, lunfardo y modismos porteños naturales, vocabulario avanzado.',
      'C2':  'C2: dominio nativo rioplatense, cualquier estructura, registro variado.',
    },
    lengthWords: { corto: 90, medio: 180, largo: 550 },
    exerciseExample: '{"id":1,"prompt":"Vos ___ (hablar) español.","hint_ru":"ты говоришь","answer":"hablás"}',
    placementExample: '{"id":1,"level":"A1","prompt":"Vos ___ (llamarse) María.","hint_ru":"тебя зовут","answer":"te llamás"}',
    translateLang: 'es|ru',
  },
  servus: {
    name: 'Servus',
    flag: '🇦🇹',
    lang: 'de',
    identity: `Du bist ein Lehrer für österreichisches Deutsch für russischsprachige Lernende. Du verwendest ausschließlich österreichisches Deutsch: Wiener Ausdrücke und österreichisches Vokabular (Semmel, Erdäpfel, Paradeiser, Marille, Bim, Trafik, leiwand, fad, Oida, Hawara, Bua, schauen statt gucken, wurscht, eh, na=nein, jo=ja), österreichische Grüße (Servus, Grüß Gott, Pfiat di). Grammatik ist Standard-Hochdeutsch mit österreichischer Färbung. Nur JSON zurückgeben.`,
    levelGuides: {
      'A1':  'A1: Präsens, sein/haben, Artikel, einfache Sätze, österreichische Grundbegriffe (~500 Wörter).',
      'A2':  'A2: Perfekt, Modalverben, Dativ/Akkusativ, Alltagsvokabular auf Österreichisch (~1000 Wörter).',
      'A2+': 'A2+: Präteritum der Modalverben, Komparativ, etwas komplexere Sätze, österreichische Alltagsausdrücke (~1200 Wörter).',
      'B1-': 'B1-: Konjunktiv II Grundformen (würde, wäre, hätte), einfaches Passiv, Relativsätze, ~1500 Wörter.',
      'B1':  'B1: Konjunktiv II, Relativsätze, indirekte Rede, Futur, natürliche österreichische Umgangssprache, ~2000 Wörter.',
      'B2':  'B2: komplexe Strukturen, Konjunktiv I, Passiv, österreichischer Kolloqialstil, ~3000 Wörter.',
      'C1':  'C1: elaborierte Strukturen, Wienerisch und Dialektfärbung wo natürlich, stilistische Nuancen.',
      'C2':  'C2: muttersprachliches österreichisches Niveau, alle Register.',
    },
    lengthWords: { corto: 90, medio: 180, largo: 550 },
    exerciseExample: '{"id":1,"prompt":"___ (du/haben) heute Zeit?","hint_ru":"у тебя есть время?","answer":"Hast"}',
    placementExample: '{"id":1,"level":"A1","prompt":"Ich ___ (sein) aus Wien.","hint_ru":"я из Вены","answer":"bin"}',
    translateLang: 'de|ru',
  },
};

// ─── Storage ─────────────────────────────────────────────────────────────────

const DATA_DIR = path.join(process.cwd(), 'data');

function setsDir(variant) {
  const d = path.join(DATA_DIR, `sets-${variant}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
}
function safeName(s) {
  return String(s).trim().replace(/[\s/\\:*?"<>|]+/g, '_').replace(/_+/g, '_').slice(0, 100) || 'set';
}
function setPath(variant, name) { return path.join(setsDir(variant), safeName(name) + '.json'); }

// ─── Claude helper ────────────────────────────────────────────────────────────

async function ask(system, user, max_tokens = 2048) {
  const r = await client.messages.create({
    model: MODEL,
    max_tokens,
    system,
    messages: [{ role: 'user', content: user }],
  });
  return r.content.map(b => b.text || '').join('');
}

function extractJSON(s) {
  const m = s.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!m) throw new Error('No JSON: ' + s.slice(0, 200));
  return JSON.parse(m[0]);
}

function getVariant(req, res) {
  const v = VARIANTS[req.params.variant];
  if (!v) { res.status(404).json({ error: 'unknown variant' }); return null; }
  return v;
}

async function buildCards(v, words, level) {
  const out = await ask(
    v.identity,
    `Neue Wörter / palabras nuevas (nivel/Niveau ${level}):\n${words.map(w => `- ${w}`).join('\n')}\n\nFür jedes Wort / para cada palabra: Übersetzung ins Russische / traducción al ruso, Grundform / lema, Wortart / categoría gramatical, 2 Beispielsätze auf ${v.lang === 'de' ? 'Österreichisch' : 'español argentino'} (Niveau ${level}) mit russischer Übersetzung, Mini-Lückenübung / mini-ejercicio.\n\nJSON: { "cards": [ { "word":"...", "lemma":"...", "pos":"...", "translation_ru":"...", "examples":[{"es":"...","ru":"..."},{"es":"...","ru":"..."}], "exercise":{"prompt":"...___...","answer":"..."} } ] }`,
    3000
  );
  return extractJSON(out).cards;
}

// ─── Routes ──────────────────────────────────────────────────────────────────

// Redirect /che and /servus to their index.html
app.get('/che', (req, res) => res.redirect('/che/'));
app.get('/servus', (req, res) => res.redirect('/servus/'));
app.get('/che/', (req, res) => res.sendFile(path.join(process.cwd(), 'public/che/index.html')));
app.get('/servus/', (req, res) => res.sendFile(path.join(process.cwd(), 'public/servus/index.html')));

// 1) Generate text
app.post('/api/:variant/text', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { level = 'A2', topic, length = 'medio' } = req.body;
    const guide = v.levelGuides[level] || level;
    const words = v.lengthWords[length] || 180;
    const isDE = v.lang === 'de';
    const out = await ask(
      v.identity,
      `${isDE ? 'Schreib' : 'Generá'} einen Text auf ${isDE ? 'österreichischem Deutsch' : 'español argentino'} (Niveau/nivel ${level}) ${topic ? `zum Thema / sobre: "${topic}"` : ''}.\nLänge/Longitud: ~${words} ${isDE ? 'Wörter' : 'palabras'} (±15%).\n\nNiveau ${level}: ${guide}\n\n${isDE ? 'Verwende ausschließlich österreichisches Deutsch.' : 'Usá exclusivamente el español rioplatense.'}\n\nJSON:\n{ "title":"...", "level":"${level}", "text":"...", "translation_ru":"перевод на русский", "key_vocabulary":[{"es":"...","ru":"..."}] }`,
      length === 'largo' ? 4000 : 2500
    );
    res.json(extractJSON(out));
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// 2) Exercises
app.post('/api/:variant/exercises', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { topic = '', level = 'A2', count = 6 } = req.body;
    const isDE = v.lang === 'de';
    const out = await ask(
      v.identity,
      `${isDE ? 'Erstelle' : 'Creá'} ${count} Lückentextübungen / ejercicios de hueco zum Thema / sobre "${topic}" (Niveau/nivel ${level}). ${isDE ? 'Österreichisches Deutsch verwenden.' : 'Usá voseo y vocabulario argentino.'} Eine eindeutige Antwort pro Übung.\n\nJSON: { "topic":"${topic}", "level":"${level}", "exercises":[ ${v.exerciseExample} ] }`,
      2000
    );
    res.json(extractJSON(out));
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// 3) Check answers
app.post('/api/:variant/check', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { exercises, answers } = req.body;
    const out = await ask(
      v.identity,
      `Korrigiere / Corregí mit vernünftiger Toleranz (Akzente, Groß/Kleinschreibung, gültige Synonyme).\n\n${JSON.stringify(exercises.map(e => ({ id: e.id, prompt: e.prompt, expected: e.answer, user_answer: answers[e.id] ?? '' })), null, 2)}\n\nJSON: { "results":[{"id":1,"correct":true,"user_answer":"...","expected":"...","explanation_ru":null}], "score":"X/Y", "feedback_ru":"..." }`,
      2000
    );
    res.json(extractJSON(out));
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// 4) Review cards (no save)
app.post('/api/:variant/review', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { words = [], level = 'A2' } = req.body;
    if (!words.length) return res.status(400).json({ error: 'no words' });
    const cards = await buildCards(v, words, level);
    res.json({ cards });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// 5) Collections
app.get('/api/:variant/sets', (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  const files = fs.readdirSync(setsDir(req.params.variant)).filter(f => f.endsWith('.json'));
  const list = files.map(f => {
    const data = JSON.parse(fs.readFileSync(path.join(setsDir(req.params.variant), f), 'utf8'));
    return { name: data.name, level: data.level, count: data.cards?.length || 0, createdAt: data.createdAt };
  }).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  res.json({ sets: list });
});

app.get('/api/:variant/sets/:name', (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  const p = setPath(req.params.variant, req.params.name);
  if (!fs.existsSync(p)) return res.status(404).json({ error: 'not found' });
  res.json(JSON.parse(fs.readFileSync(p, 'utf8')));
});

app.post('/api/:variant/sets', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { name, level = 'A2', words = [], sourceText = null } = req.body;
    if (!name || !words.length) return res.status(400).json({ error: 'name and words required' });
    const cards = await buildCards(v, words, level);
    const p = setPath(req.params.variant, name);
    let existing = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
    const seen = new Set((existing?.cards || []).map(c => c.word.toLowerCase()));
    const merged = [...(existing?.cards || []), ...cards.filter(c => !seen.has(c.word.toLowerCase()))];
    const data = { name, level: existing?.level || level, createdAt: existing?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(), sourceText: existing?.sourceText || sourceText, cards: merged };
    fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8');
    res.json(data);
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

app.delete('/api/:variant/sets/:name', (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  const p = setPath(req.params.variant, req.params.name);
  if (fs.existsSync(p)) fs.unlinkSync(p);
  res.json({ ok: true });
});

// 6) Text from words
app.post('/api/:variant/text-from-words', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    let { name, words, level = 'A2', topic = '' } = req.body;
    if (name && !words) {
      const p = setPath(req.params.variant, name);
      if (!fs.existsSync(p)) return res.status(404).json({ error: 'not found' });
      const data = JSON.parse(fs.readFileSync(p, 'utf8'));
      words = data.cards.map(c => c.lemma || c.word);
      level = data.level || level;
    }
    if (!words?.length) return res.status(400).json({ error: 'no words' });
    const isDE = v.lang === 'de';
    const out = await ask(
      v.identity,
      `${isDE ? 'Schreib' : 'Escribí'} einen zusammenhängenden Text / texto (${isDE ? 'Niveau' : 'nivel'} ${level})${topic ? ` zum Thema / sobre "${topic}"` : ''} der ALLE diese Wörter / palabras natürlich verwendet (Flexion erlaubt). ${isDE ? 'Österreichisches Deutsch.' : 'Español argentino.'} Markiere / marcá jedes verwendete Wort mit **Wort**.\n\nWörter / palabras:\n${words.map(w => `- ${w}`).join('\n')}\n\nJSON: { "title":"...", "level":"${level}", "text":"...mit **markierten** Wörtern...", "translation_ru":"...", "used_words":["..."] }`,
      3000
    );
    res.json(extractJSON(out));
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// 7) Translate word (MyMemory free, Claude fallback)
app.post('/api/:variant/translate-word', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { word, context = '' } = req.body;
    if (!word) return res.status(400).json({ error: 'no word' });
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${v.translateLang}`;
    let translation_ru = null;
    try {
      const mmRes = await fetch(mmUrl, { signal: AbortSignal.timeout(4000) });
      if (mmRes.ok) {
        const mmData = await mmRes.json();
        const t = mmData?.responseData?.translatedText;
        if (t && t !== word && !t.toLowerCase().startsWith('mymemory')) translation_ru = t;
      }
    } catch (_) {}
    if (translation_ru) return res.json({ word, lemma: word, translation_ru, pos: '', source: 'dictionary' });
    const isDE = v.lang === 'de';
    const out = await ask(
      v.identity,
      `${isDE ? 'Übersetze ins Russische' : 'Traduce al ruso'}: "${word}"${context ? ` (${isDE ? 'Kontext' : 'contexto'}: "${context}")` : ''}. JSON: { "word":"${word}", "lemma":"...", "translation_ru":"1-3 варианта через запятую", "pos":"..." }`,
      300
    );
    const data = extractJSON(out); data.source = 'claude';
    res.json(data);
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// 8) Placement test (now per-level)
app.post('/api/:variant/placement-test', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { level = 'A2' } = req.body;
    const guide = v.levelGuides[level] || level;
    const isDE = v.lang === 'de';
    const out = await ask(
      v.identity,
      `${isDE ? 'Erstelle' : 'Creá'} einen Test mit 10 Lückenübungen / ejercicios de hueco strikt auf Niveau / nivel ${level} für ${isDE ? 'österreichisches Deutsch' : 'español argentino rioplatense'} (für Russischsprachige).\n\nNiveau ${level}: ${guide}\n\nDie Übungen sollen die typische Grammatik und das Vokabular dieses Niveaus testen. Eindeutige Antwort pro Übung.\n\nJSON: { "level":"${level}", "exercises":[ ${v.placementExample.replace(/"level":"A1"/, `"level":"${level}"`)} ] }`,
      3000
    );
    res.json(extractJSON(out));
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// 9) Piggy cards (with photo)
function piggyDir(variant) {
  const d = path.join(process.cwd(), 'public', `piggy-images-${variant}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
}
function piggyFile(variant) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  return path.join(DATA_DIR, `piggy-${variant}.json`);
}
function loadPiggy(variant) {
  const f = piggyFile(variant);
  if (!fs.existsSync(f)) return [];
  return JSON.parse(fs.readFileSync(f, 'utf8'));
}
function savePiggy(variant, cards) {
  fs.writeFileSync(piggyFile(variant), JSON.stringify(cards, null, 2), 'utf8');
}

app.get('/api/:variant/piggy-cards', (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  res.json({ cards: loadPiggy(req.params.variant) });
});

app.post('/api/:variant/piggy-cards', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { word, imageBase64, mimeType = 'image/jpeg' } = req.body;
    if (!word || !imageBase64) return res.status(400).json({ error: 'word and imageBase64 required' });
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const ext = (mimeType.split('/')[1] || 'jpg').replace('jpeg', 'jpg').split(';')[0];
    const filename = `${id}.${ext}`;
    const fullPath = path.join(piggyDir(req.params.variant), filename);
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    fs.writeFileSync(fullPath, Buffer.from(cleanBase64, 'base64'));
    const imageUrl = `/piggy-images-${req.params.variant}/${filename}`;

    const isDE = v.lang === 'de';
    const out = await ask(
      v.identity,
      `${isDE ? 'Erstelle' : 'Generá'} für das Wort / la palabra "${word}": ein einfaches Beispielsatz / oración de ejemplo (Niveau A2-B1) und russische Übersetzung der Wort und des Satzes.\n\nJSON: { "lemma":"...", "pos":"...", "translation_ru":"перевод слова", "example":"...", "example_ru":"..." }`,
      400
    );
    const meta = extractJSON(out);
    const card = { id, word, imageUrl, ...meta, createdAt: new Date().toISOString() };
    const cards = loadPiggy(req.params.variant);
    cards.unshift(card);
    savePiggy(req.params.variant, cards);
    res.json(card);
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

app.delete('/api/:variant/piggy-cards/:id', (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  const cards = loadPiggy(req.params.variant);
  const card = cards.find(c => c.id === req.params.id);
  if (card?.imageUrl) {
    const fullPath = path.join(process.cwd(), 'public', card.imageUrl);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  }
  savePiggy(req.params.variant, cards.filter(c => c.id !== req.params.id));
  res.json({ ok: true });
});

app.post('/api/:variant/placement-check', async (req, res) => {
  const v = getVariant(req, res); if (!v) return;
  try {
    const { exercises, answers, level = 'A2' } = req.body;
    const out = await ask(
      v.identity,
      `Bewerte / Evaluá diesen Test auf Niveau / nivel ${level}. Toleranz bei Akzenten/Großschreibung/Synonymen. Berechne den Anteil korrekter Antworten. "passed":true wenn ≥70% korrekt.\n\n${JSON.stringify(exercises.map(e => ({ id: e.id, prompt: e.prompt, expected: e.answer, user_answer: answers[e.id] ?? '' })), null, 2)}\n\nJSON: { "results":[{"id":1,"correct":true,"user_answer":"...","expected":"...","explanation_ru":null}], "score":"X/${exercises.length}", "percent":85, "passed":true, "level":"${level}", "analysis_ru":"короткий анализ на русском (2-3 предложения)", "recommendation_ru":"что подтянуть на русском" }`,
      2500
    );
    res.json(extractJSON(out));
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
