// Shared app — variant set by each page via window.VARIANT
const V = window.VARIANT; // 'che' | 'servus'

const LEVELS = ['A1','A2','A2+','B1-','B1','B2','C1','C2'];

// ─── Bootstrap ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  document.querySelector('main')?.remove();
  const main = document.createElement('main');
  main.innerHTML = buildUI();
  document.body.appendChild(main);
  initTabs();
  initText();
  initExercises();
  initReview();
  initCollections();
  initPlacement();
  if (V === 'che') initPiggy();
  initTooltip();
});

// ─── UI builder ──────────────────────────────────────────────────────────────
function levelOptions(sel = 'A2') {
  return LEVELS.map(l => `<option${l===sel?' selected':''}>${l}</option>`).join('');
}

function buildUI() {
  const wordLabel = V === 'che' ? 'palabra' : 'Wort';
  return `
  <div class="tabs">
    <button class="tab active" data-tab="text">Текст</button>
    <button class="tab" data-tab="ex">Упражнения</button>
    <button class="tab" data-tab="rev">Повторение слов</button>
    <button class="tab" data-tab="col">Коллекции</button>
    <button class="tab" data-tab="placement">Мой уровень</button>
    ${V === 'che' ? '<button class="tab" data-tab="piggy">🐷 Хрюшкины карточки</button>' : ''}
  </div>

  <!-- TEXT -->
  <section class="panel active" id="tab-text">
  <div class="glass">
    <div class="panel-title">
      <span class="panel-title-text">Сгенерировать текст</span>
      <span class="panel-subtitle">${V==='che'?'Аргентинский испанский · voseo · rioplatense':'Австрийский немецкий · диалект · Österreich'}</span>
    </div>
    <input id="t-level" type="hidden" value="A2" />
    <input id="t-length" type="hidden" value="medio" />
    <div class="picker-row">
      <div class="picker-square">
        <div class="picker-label">УРОВЕНЬ</div>
        <div class="chip-grid" id="t-level-chips">
          ${LEVELS.map(l=>`<button class="chip${l==='A2'?' active':''}" data-val="${l}">${l}</button>`).join('')}
        </div>
      </div>
      <div class="picker-square">
        <div class="picker-label">ДЛИНА</div>
        <div class="len-grid" id="t-len-chips">
          <button class="len-chip" data-val="corto"><span class="len-glyph">S</span><span class="len-name">SMALL</span></button>
          <button class="len-chip active" data-val="medio"><span class="len-glyph">M</span><span class="len-name">MEDIUM</span></button>
          <button class="len-chip" data-val="largo"><span class="len-glyph">L</span><span class="len-name">LARGE</span></button>
        </div>
      </div>
    </div>
    <label>Тема</label>
    <input id="t-topic" placeholder="" value="${V==='che'?'un día en Buenos Aires':'Ein Tag in Wien'}" />
    <button class="primary" id="t-go">Сгенерировать текст →</button>
    <div class="out" id="t-out"></div>
    <div id="t-unknown-block" style="display:none;margin-top:18px;padding-top:14px;border-top:1px dashed rgba(255,255,255,.5)">
      <label>Незнакомые слова</label>
      <textarea id="t-unknown" placeholder=""></textarea>
      <button class="primary alt" id="t-save-unknown">Сохранить</button>
      <div id="t-save-status"></div>
    </div>
  </div>
  </section>

  <!-- EXERCISES -->
  <section class="panel" id="tab-ex">
  <div class="glass">
    <div class="row">
      <div><label>Уровень</label><select id="e-level">${levelOptions('A2')}</select></div>
      <div><label>Количество</label>
        <select id="e-count"><option>4</option><option selected>6</option><option>8</option><option>10</option></select>
      </div>
    </div>
    <label>Тема</label>
    <input id="e-topic" placeholder="" value="${V==='che'?'presente con voseo':'Perfekt mit haben und sein'}" />
    <button class="primary" id="e-go">Сгенерировать упражнения</button>
    <div class="out" id="e-out"></div>
    <button class="primary" id="e-check" style="display:none">Проверить ответы</button>
    <div id="e-feedback" class="out"></div>
  </div>
  </section>

  <!-- REVIEW -->
  <section class="panel" id="tab-rev">
  <div class="glass">
    <label>Слова</label>
    <textarea id="r-words" placeholder=""></textarea>
    <div class="row">
      <div><label>Уровень примеров</label><select id="r-level">${levelOptions('A2')}</select></div>
      <div style="display:flex;align-items:flex-end">
        <button class="primary" id="r-go" style="margin-top:0">Создать карточки</button>
      </div>
    </div>
    <div class="out" id="r-out"></div>
  </div>
  </section>

  <!-- COLLECTIONS -->
  <section class="panel" id="tab-col">
  <div class="glass">
    <button class="ghost" id="c-refresh">обновить</button>
    <div id="c-list" class="out"></div>
    <div id="c-detail" class="out"></div>
  </div>
  </section>

  <!-- PLACEMENT -->
  <section class="panel" id="tab-placement">
  <div class="glass">
    <div class="panel-title">
      <span class="panel-title-text">Проверить уровень</span>
      <span class="panel-subtitle">Выбери уровень — получишь 10 заданий именно этой сложности</span>
    </div>
    <input id="p-level" type="hidden" value="A2" />
    <div class="picker-square">
      <div class="picker-label">УРОВЕНЬ</div>
      <div class="chip-grid" id="p-level-chips">
        ${LEVELS.map(l=>`<button class="chip${l==='A2'?' active':''}" data-val="${l}">${l}</button>`).join('')}
      </div>
    </div>
    <button class="primary" id="p-start">Начать тест →</button>
    <div class="out" id="p-out"></div>
    <button class="primary" id="p-check" style="display:none">Проверить ответы</button>
    <div id="p-result"></div>
  </div>
  </section>

  ${V === 'che' ? `
  <!-- PIGGY CARDS -->
  <section class="panel" id="tab-piggy">
  <div class="glass">
    <div class="panel-title">
      <span class="panel-title-text">🐷 Хрюшкины карточки</span>
      <span class="panel-subtitle">Создай карточку со словом и фотографией. В игре переворачивай карточку, чтобы увидеть слово.</span>
    </div>
    <div class="piggy-create">
      <label>Новая карточка</label>
      <div class="piggy-form">
        <label class="piggy-photo-pick">
          <input type="file" id="pg-image" accept="image/*" hidden />
          <div class="piggy-photo-placeholder" id="pg-preview-wrap">
            <span>📷 Выбрать фото</span>
          </div>
        </label>
        <div class="piggy-form-fields">
          <input id="pg-word" type="text" placeholder="слово на испанском, напр. mate" />
          <button class="primary" id="pg-add">Создать карточку</button>
          <div id="pg-status"></div>
        </div>
      </div>
    </div>
    <div class="piggy-divider"></div>
    <div class="piggy-grid-header">
      <span>Игровое поле</span>
      <span class="small" id="pg-count"></span>
    </div>
    <div class="piggy-grid" id="pg-grid"></div>
  </div>
  </section>
  ` : ''}`;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
async function api(path, body, method='POST') {
  const opts = { method, headers:{'Content-Type':'application/json'} };
  if (body !== undefined) opts.body = JSON.stringify(body);
  const r = await fetch(path, opts);
  if (!r.ok) { const e = await r.json().catch(()=>({error:r.statusText})); throw new Error(e.error||'error'); }
  return r.json();
}
async function apiGet(path) { const r = await fetch(path); if(!r.ok) throw new Error('error'); return r.json(); }

function setLoading(btn, on, label) {
  btn.disabled = on;
  if (on) { btn._old = btn.textContent; btn.textContent = '⏳ ' + (label||'Генерирую...'); }
  else if (btn._old) btn.textContent = btn._old;
}
function esc(s) {
  return String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function marksToHtml(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g,'<mark>$1</mark>'); }
function wrapWords(html) {
  return html.replace(/(<[^>]+>)|([\p{L}][\p{L}\p{M}''\-]*)/gu, (m,tag,word) =>
    tag ? tag : `<span class="w" data-w="${word.toLowerCase()}">${word}</span>`);
}
function renderCards(cards) {
  return cards.map(c=>`
    <div class="card">
      <h3>${esc(c.word)} <span class="meta">${esc(c.pos||'')}${c.lemma&&c.lemma!==c.word?' · '+esc(c.lemma):''}</span></h3>
      <div><b>${esc(c.translation_ru||'')}</b></div>
      ${(c.examples||[]).map(ex=>`<div class="ex-line">— ${esc(ex.es)} <span class="small">${esc(ex.ru)}</span></div>`).join('')}
      ${c.exercise?`<div class="ex-line" style="margin-top:8px"><i>${esc(c.exercise.prompt)}</i> <span class="small">(ответ: ${esc(c.exercise.answer)})</span></div>`:''}
    </div>`).join('');
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(x=>x.classList.remove('active'));
    t.classList.add('active');
    document.getElementById('tab-'+t.dataset.tab).classList.add('active');
    if (t.dataset.tab==='col') loadSets();
  });
}

// ─── Text ─────────────────────────────────────────────────────────────────────
let currentText = null;
function initChips(groupId, hiddenId) {
  document.querySelectorAll(`#${groupId} [data-val]`).forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll(`#${groupId} [data-val]`).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(hiddenId).value = btn.dataset.val;
    };
  });
}
function initText() {
  initChips('t-level-chips', 't-level');
  initChips('t-len-chips', 't-length');
  document.getElementById('t-go').onclick = async function() {
    const out = document.getElementById('t-out');
    out.innerHTML = '';
    document.getElementById('t-save-status').innerHTML = '';
    document.getElementById('t-unknown').value = '';
    setLoading(this, true);
    try {
      const data = await api(`/api/${V}/text`, {
        level: document.getElementById('t-level').value,
        topic: document.getElementById('t-topic').value,
        length: document.getElementById('t-length').value,
      });
      currentText = data;
      out.innerHTML = `
        <h2 style="margin:0 0 6px">${esc(data.title||'')}</h2>
        <div class="es-text" style="margin-top:10px">${wrapWords(esc(data.text))}</div>
        <details style="margin-top:10px"><summary>Перевод</summary><div class="ru-text">${esc(data.translation_ru||'')}</div></details>
        <details style="margin-top:6px"><summary>Лексика</summary>
          <div class="vocab">${(data.key_vocabulary||[]).map(v=>`<div><b>${esc(v.es)}</b> — ${esc(v.ru)}</div>`).join('')}</div>
        </details>`;
      document.getElementById('t-unknown-block').style.display = 'block';
      attachWordHandlers(out.querySelector('.es-text'), { onAdd: addToUnknownList });
    } catch(e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };

  document.getElementById('t-save-unknown').onclick = async function() {
    const raw = document.getElementById('t-unknown').value.trim();
    if (!raw || !currentText) return;
    const words = raw.split(/[,\n;]/).map(s=>s.trim()).filter(Boolean);
    const name = `слова_из_текста_${currentText.title||'без_названия'}`;
    const status = document.getElementById('t-save-status');
    status.innerHTML = '';
    setLoading(this, true, 'Сохраняю...');
    try {
      const data = await api(`/api/${V}/sets`, { name, level: currentText.level, words, sourceText: { title: currentText.title, text: currentText.text } });
      status.innerHTML = `<div class="toast">✓ Сохранено в «${esc(data.name)}» (${data.cards.length} карточек). <a href="#" id="t-goto-col">→ открыть</a></div>`;
      document.getElementById('t-goto-col').onclick = ev => {
        ev.preventDefault();
        document.querySelector('.tab[data-tab="col"]').click();
        setTimeout(() => openSet(name), 100);
      };
      document.getElementById('t-unknown').value = '';
    } catch(e) { status.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };
}

function addToUnknownList(word) {
  const ta = document.getElementById('t-unknown');
  const cur = ta.value.trim();
  const existing = cur.split(/[,\n;]/).map(s=>s.trim().toLowerCase()).filter(Boolean);
  if (existing.includes(word.toLowerCase())) return;
  ta.value = cur ? cur+', '+word : word;
  document.getElementById('t-unknown-block').style.display = 'block';
}

// ─── Exercises ───────────────────────────────────────────────────────────────
let currentExercises = null;
function initExercises() {
  document.getElementById('e-go').onclick = async function() {
    const out = document.getElementById('e-out');
    out.innerHTML = '';
    document.getElementById('e-feedback').innerHTML = '';
    document.getElementById('e-check').style.display = 'none';
    setLoading(this, true);
    try {
      const data = await api(`/api/${V}/exercises`, {
        topic: document.getElementById('e-topic').value,
        level: document.getElementById('e-level').value,
        count: parseInt(document.getElementById('e-count').value, 10),
      });
      currentExercises = data.exercises;
      out.innerHTML = data.exercises.map(e=>`
        <div class="ex" data-id="${e.id}">
          <div class="prompt"><b>${e.id}.</b> ${esc(e.prompt)}</div>
          ${e.hint_ru?`<div class="small">подсказка: ${esc(e.hint_ru)}</div>`:''}
          <input type="text" placeholder="ваш ответ" data-ans="${e.id}" />
        </div>`).join('');
      document.getElementById('e-check').style.display = 'inline-block';
    } catch(e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };

  document.getElementById('e-check').onclick = async function() {
    if (!currentExercises) return;
    const answers = {};
    document.querySelectorAll('[data-ans]').forEach(i => answers[i.dataset.ans] = i.value);
    setLoading(this, true, 'Проверяю...');
    try {
      const data = await api(`/api/${V}/check`, { exercises: currentExercises, answers });
      data.results.forEach(r => {
        const el = document.querySelector(`.ex[data-id="${r.id}"]`);
        if (!el) return;
        el.classList.remove('correct','wrong');
        el.classList.add(r.correct?'correct':'wrong');
        const old = el.querySelector('.feedback'); if(old) old.remove();
        const div = document.createElement('div');
        div.className = 'feedback '+(r.correct?'ok':'bad');
        div.innerHTML = r.correct ? '✓ Правильно'
          : `✗ Правильный ответ: <b>${esc(r.expected)}</b>${r.explanation_ru?' — '+esc(r.explanation_ru):''}`;
        el.appendChild(div);
      });
      document.getElementById('e-feedback').innerHTML =
        `<div style="margin-top:14px;padding:12px;background:#fff8ee;border:1px solid #f0e2c4;border-radius:8px">
          <b>Результат: ${esc(data.score||'')}</b><br>${esc(data.feedback_ru||'')}
         </div>`;
    } catch(e) { document.getElementById('e-feedback').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };
}

// ─── Review ──────────────────────────────────────────────────────────────────
function initReview() {
  document.getElementById('r-go').onclick = async function() {
    const words = document.getElementById('r-words').value.split(/[,\n;]/).map(s=>s.trim()).filter(Boolean);
    const out = document.getElementById('r-out');
    if (!words.length) { out.innerHTML = '<div class="err">Введите хотя бы одно слово</div>'; return; }
    out.innerHTML = '';
    setLoading(this, true);
    try {
      const data = await api(`/api/${V}/review`, { words, level: document.getElementById('r-level').value });
      out.innerHTML = renderCards(data.cards);
    } catch(e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };
}

// ─── Collections ─────────────────────────────────────────────────────────────
function initCollections() {
  document.getElementById('c-refresh').onclick = loadSets;
}

async function loadSets() {
  const list = document.getElementById('c-list');
  list.innerHTML = '<div class="small">загрузка...</div>';
  try {
    const data = await apiGet(`/api/${V}/sets`);
    if (!data.sets.length) { list.innerHTML = '<div class="small">Пока нет коллекций.</div>'; return; }
    list.innerHTML = data.sets.map(s=>`
      <div class="set-row" data-name="${encodeURIComponent(s.name)}">
        <div>
          <div class="name">${esc(s.name)}</div>
          <div class="small">${s.count} карточек · ${esc(s.level||'')} · ${s.createdAt?new Date(s.createdAt).toLocaleString():''}</div>
        </div>
        <button class="danger" data-del="${encodeURIComponent(s.name)}">удалить</button>
      </div>`).join('');
    list.querySelectorAll('.set-row').forEach(r => r.onclick = ev => {
      if (ev.target.dataset.del) return;
      openSet(decodeURIComponent(r.dataset.name));
    });
    list.querySelectorAll('[data-del]').forEach(b => b.onclick = async ev => {
      ev.stopPropagation();
      if (!confirm('Удалить коллекцию?')) return;
      await api(`/api/${V}/sets/`+encodeURIComponent(decodeURIComponent(b.dataset.del)), undefined, 'DELETE');
      loadSets();
      document.getElementById('c-detail').innerHTML = '';
    });
  } catch(e) { list.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

async function openSet(name) {
  document.querySelectorAll('.set-row').forEach(r => r.classList.toggle('active', decodeURIComponent(r.dataset.name)===name));
  const det = document.getElementById('c-detail');
  det.innerHTML = '<div class="small">загрузка...</div>';
  try {
    const data = await apiGet(`/api/${V}/sets/`+encodeURIComponent(name));
    det.innerHTML = `
      <h2 style="margin:18px 0 6px">${esc(data.name)}</h2>
      <div style="margin:12px 0;display:flex;gap:8px;flex-wrap:wrap">
        <input id="c-topic" placeholder="" style="flex:1;min-width:200px"/>
        <button class="primary alt" id="c-gen" style="margin-top:0">Текст из слов</button>
      </div>
      <div id="c-gen-out"></div>
      <div style="margin-top:14px">${renderCards(data.cards)}</div>`;
    document.getElementById('c-gen').onclick = async function() {
      const out = document.getElementById('c-gen-out');
      out.innerHTML = '';
      setLoading(this, true);
      try {
        const r = await api(`/api/${V}/text-from-words`, { name, topic: document.getElementById('c-topic').value });
        out.innerHTML = `
          <div style="margin-top:10px">
            <h3 style="margin:0 0 6px">${esc(r.title||'')}</h3>
            <div class="es-text" style="margin-top:10px">${wrapWords(marksToHtml(r.text))}</div>
            <details style="margin-top:8px"><summary>Перевод</summary><div class="ru-text">${esc(r.translation_ru||'')}</div></details>
          </div>`;
        attachWordHandlers(out.querySelector('.es-text'));
      } catch(e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
      setLoading(this, false);
    };
  } catch(e) { det.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

// ─── Placement ───────────────────────────────────────────────────────────────
let placementExercises = null;
let placementLevel = 'A2';
function initPlacement() {
  initChips('p-level-chips', 'p-level');

  document.getElementById('p-start').onclick = async function() {
    const out = document.getElementById('p-out');
    out.innerHTML = '';
    document.getElementById('p-result').innerHTML = '';
    document.getElementById('p-check').style.display = 'none';
    placementLevel = document.getElementById('p-level').value;
    setLoading(this, true, `Составляю тест ${placementLevel}...`);
    try {
      const data = await api(`/api/${V}/placement-test`, { level: placementLevel });
      placementExercises = data.exercises;
      out.innerHTML = `<div class="placement-header">Тест уровня <b>${esc(placementLevel)}</b></div>` +
        data.exercises.map(e=>`
        <div class="ex" data-id="${e.id}">
          <div class="prompt"><b>${e.id}.</b> ${esc(e.prompt)}</div>
          ${e.hint_ru?`<div class="small">подсказка: ${esc(e.hint_ru)}</div>`:''}
          <input type="text" placeholder="ваш ответ" data-pans="${e.id}" />
        </div>`).join('');
      document.getElementById('p-check').style.display = 'inline-block';
    } catch(e) { out.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };

  document.getElementById('p-check').onclick = async function() {
    if (!placementExercises) return;
    const answers = {};
    document.querySelectorAll('[data-pans]').forEach(i => answers[i.dataset.pans] = i.value);
    setLoading(this, true, 'Анализирую...');
    try {
      const data = await api(`/api/${V}/placement-check`, { exercises: placementExercises, answers, level: placementLevel });
      data.results.forEach(r => {
        const el = document.querySelector(`.ex[data-id="${r.id}"]`);
        if (!el) return;
        el.classList.remove('correct','wrong');
        el.classList.add(r.correct?'correct':'wrong');
        const old = el.querySelector('.feedback'); if(old) old.remove();
        const div = document.createElement('div');
        div.className = 'feedback '+(r.correct?'ok':'bad');
        div.innerHTML = r.correct ? '✓ Правильно'
          : `✗ Правильный ответ: <b>${esc(r.expected)}</b>${r.explanation_ru?' — '+esc(r.explanation_ru):''}`;
        el.appendChild(div);
      });
      const passed = data.passed;
      const verdict = passed
        ? `✓ Уровень ${esc(data.level||placementLevel)} сдан`
        : `✗ Уровень ${esc(data.level||placementLevel)} пока не сдан`;
      document.getElementById('p-result').innerHTML = `
        <div class="placement-result ${passed?'pass':'fail'}">
          <h2>${verdict}</h2>
          <div class="placement-score">${esc(data.score||'')} · ${esc(String(data.percent||''))}%</div>
          <p style="margin:10px 0">${esc(data.analysis_ru||'')}</p>
          ${data.recommendation_ru?`<p class="small" style="opacity:.7">${esc(data.recommendation_ru)}</p>`:''}
          <button class="primary" id="p-apply">Использовать ${esc(placementLevel)} в текстах</button>
        </div>`;
      document.getElementById('p-apply').onclick = () => {
        const lv = placementLevel;
        const tHidden = document.getElementById('t-level');
        if (tHidden) {
          tHidden.value = lv;
          document.querySelectorAll('#t-level-chips [data-val]').forEach(b => {
            b.classList.toggle('active', b.dataset.val === lv);
          });
        }
        ['e-level','r-level'].forEach(id => {
          const sel = document.getElementById(id);
          if (!sel) return;
          for (const opt of sel.options) { if(opt.value===lv||opt.text===lv){sel.value=opt.value;break;} }
        });
        document.querySelector('.tab[data-tab="text"]').click();
      };
    } catch(e) { document.getElementById('p-result').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };
}

// ─── Piggy cards ──────────────────────────────────────────────────────────────
let piggyImageBase64 = null;
let piggyImageMime = null;

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

function initPiggy() {
  const fileInput = document.getElementById('pg-image');
  const previewWrap = document.getElementById('pg-preview-wrap');

  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    if (!file) return;
    const dataUrl = await fileToBase64(file);
    piggyImageBase64 = dataUrl;
    piggyImageMime = file.type;
    previewWrap.innerHTML = `<img src="${dataUrl}" alt="preview" />`;
  };

  document.getElementById('pg-add').onclick = async function() {
    const word = document.getElementById('pg-word').value.trim();
    const status = document.getElementById('pg-status');
    if (!word) { status.innerHTML = '<div class="err">введи слово</div>'; return; }
    if (!piggyImageBase64) { status.innerHTML = '<div class="err">выбери фото</div>'; return; }
    status.innerHTML = '';
    setLoading(this, true, 'Создаю...');
    try {
      await api(`/api/${V}/piggy-cards`, { word, imageBase64: piggyImageBase64, mimeType: piggyImageMime });
      status.innerHTML = `<div class="toast">✓ Карточка добавлена</div>`;
      document.getElementById('pg-word').value = '';
      piggyImageBase64 = null;
      piggyImageMime = null;
      fileInput.value = '';
      previewWrap.innerHTML = '<span>📷 Выбрать фото</span>';
      await renderPiggyGrid();
    } catch(e) { status.innerHTML = `<div class="err">${esc(e.message)}</div>`; }
    setLoading(this, false);
  };

  renderPiggyGrid();
}

async function renderPiggyGrid() {
  const grid = document.getElementById('pg-grid');
  if (!grid) return;
  try {
    const data = await apiGet(`/api/${V}/piggy-cards`);
    const cards = data.cards || [];
    document.getElementById('pg-count').textContent = cards.length ? `${cards.length} карточек` : 'пока пусто';
    grid.innerHTML = cards.map(c => `
      <div class="piggy-card" data-id="${c.id}">
        <div class="piggy-card-inner">
          <div class="piggy-card-front">
            <img src="${esc(c.imageUrl)}" alt="" />
            <button class="piggy-del" data-del="${c.id}" title="удалить">×</button>
          </div>
          <div class="piggy-card-back">
            <div class="piggy-word"
                 data-word="${esc(c.word)}"
                 data-example="${esc(c.example||'')}"
                 data-example-ru="${esc(c.example_ru||'')}"
                 data-translation="${esc(c.translation_ru||'')}">
              ${esc(c.word)}
            </div>
          </div>
        </div>
      </div>
    `).join('');
    attachPiggyHandlers();
  } catch(e) {
    grid.innerHTML = `<div class="err">${esc(e.message)}</div>`;
  }
}

function attachPiggyHandlers() {
  const tooltip = document.getElementById('word-tooltip');
  document.querySelectorAll('.piggy-card').forEach(card => {
    card.onclick = (ev) => {
      if (ev.target.closest('.piggy-del')) return;
      if (ev.target.closest('.piggy-word')) return;
      card.classList.toggle('flipped');
    };
  });
  document.querySelectorAll('.piggy-del').forEach(btn => {
    btn.onclick = async (ev) => {
      ev.stopPropagation();
      if (!confirm('Удалить карточку?')) return;
      try {
        await api(`/api/${V}/piggy-cards/${btn.dataset.del}`, undefined, 'DELETE');
        await renderPiggyGrid();
      } catch(e) { alert(e.message); }
    };
  });
  document.querySelectorAll('.piggy-word').forEach(el => {
    el.onmouseenter = () => {
      tooltip.innerHTML = `
        <div><span class="lemma">${esc(el.dataset.word)}</span></div>
        <div>${esc(el.dataset.translation||'—')}</div>
        ${el.dataset.example ? `<div class="hint" style="margin-top:6px"><i>${esc(el.dataset.example)}</i></div>` : ''}
        ${el.dataset.exampleRu ? `<div class="hint" style="border-top:0;padding-top:0">${esc(el.dataset.exampleRu)}</div>` : ''}`;
      tooltip.style.display = 'block';
      const r = el.getBoundingClientRect();
      tooltip.style.top = (window.scrollY + r.bottom + 8) + 'px';
      tooltip.style.left = (window.scrollX + r.left) + 'px';
      const tr = tooltip.getBoundingClientRect();
      if (tr.right > window.innerWidth - 8) tooltip.style.left = (window.scrollX + window.innerWidth - tr.width - 8) + 'px';
    };
    el.onmouseleave = () => { tooltip.style.display = 'none'; };
  });
}

// ─── Word tooltip ─────────────────────────────────────────────────────────────
const translationCache = new Map();

function initTooltip() {
  const tooltip = document.createElement('div');
  tooltip.id = 'word-tooltip';
  tooltip.style.display = 'none';
  document.body.appendChild(tooltip);
  document.addEventListener('click', e => { if(!e.target.closest('.w')) tooltip.style.display='none'; });
  document.addEventListener('scroll', () => tooltip.style.display='none', true);
}

async function fetchTranslation(word, context) {
  const key = word.toLowerCase();
  if (translationCache.has(key)) return translationCache.get(key);
  const data = await api(`/api/${V}/translate-word`, { word, context });
  translationCache.set(key, data);
  return data;
}

function attachWordHandlers(rootEl, opts={}) {
  if (!rootEl) return;
  const tooltip = document.getElementById('word-tooltip');
  rootEl.querySelectorAll('.w').forEach(span => {
    span.addEventListener('click', async ev => {
      ev.stopPropagation();
      const word = span.textContent;
      const context = rootEl.textContent.slice(0, 400);
      span.classList.add('loading');
      try {
        const data = await fetchTranslation(word, context);
        span.classList.remove('loading');
        tooltip.innerHTML = `
          <div><span class="lemma">${esc(data.lemma||word)}</span> <span class="pos">${esc(data.pos||'')}</span></div>
          <div>${esc(data.translation_ru||'—')}</div>
          ${opts.onAdd?'<div class="hint">двойной клик — добавить в список</div>':''}`;
        tooltip.style.display = 'block';
        const r = span.getBoundingClientRect();
        let top = window.scrollY + r.bottom + 6;
        let left = window.scrollX + r.left;
        tooltip.style.top = top+'px';
        tooltip.style.left = left+'px';
        const tr = tooltip.getBoundingClientRect();
        if (tr.right > window.innerWidth-8) tooltip.style.left = (window.scrollX+window.innerWidth-tr.width-8)+'px';
      } catch(e) {
        span.classList.remove('loading');
        tooltip.innerHTML = `<div style="color:#ffaaaa">${esc(e.message)}</div>`;
        tooltip.style.display = 'block';
      }
    });
    span.addEventListener('dblclick', ev => {
      ev.stopPropagation();
      tooltip.style.display = 'none';
      if (!opts.onAdd) return;
      span.classList.add('added');
      opts.onAdd(span.textContent);
    });
  });
}
