const byId = id => document.getElementById(id);
const modes = document.querySelectorAll('[data-mode]');
let mode = 'plus', deck, questions, score, input, solved;

const rewardKey = 'sansu-nohara.rewards.v1';
let rewards;
let temporary = false;
function offlineRewards() {
  temporary = true;
  byId('temporary').hidden = byId('noSave').hidden = false;
}
function loadRewards() {
  if (temporary) return;
  try {
    const data = localStorage.getItem(rewardKey);
    if (data === null) {
      const old = Number(localStorage.getItem('sansu-nohara.stars'));
      rewards = migrateStars(Number.isSafeInteger(old) && old >= 0 ? old : 0);
      return;
    }
    const state = JSON.parse(data);
    if (!Number.isSafeInteger(state.stars) || !state.counts ||
        !Object.values(state.counts).every(n => Number.isSafeInteger(n) && n >= 0) ||
        !Number.isSafeInteger(spentStars(state)) || spentStars(state) < 0 || available(state) < 0) throw Error('Invalid rewards');
    rewards = state;
  } catch {
    rewards ??= migrateStars(0);
    offlineRewards();
  }
}

function saveRewards() {
  if (!temporary) {
    try {
      localStorage.setItem(rewardKey, JSON.stringify(rewards));
    } catch {
      offlineRewards();
    }
  }
  updateRewards();
}

function updateRewards() {
  const stars = available(rewards);
  const plays = Math.floor(stars / gachaCost);
  const label = plays ? plays + 'かい まわせるよ' : 'あと ⭐' + (gachaCost - stars) + 'こ';
  byId('total').textContent = stars;
  byId('album').disabled = !plays;
  byId('album').textContent = plays ? 'ガチャを まわす' : 'ガチャまで ' + label;
  byId('menuGoal').textContent = label;
  byId('balance').textContent = '⭐ ' + stars + 'こ ・ ' + label;
  byId('spin').disabled = spinning || !plays;
  if (byId('book').open) renderBook();
}

const sheet = byId('sheet');
const palette = byId('palette');
const names = new Map(tiers.flatMap(t => t.items));
let selected = '', page = 1;
function remaining(icon) {
  return (rewards.counts[icon] || 0) - (rewards.placed || []).filter(s => s.icon === icon).length;
}
function point(event) {
  const rect = sheet.getBoundingClientRect();
  const clamp = n => Math.max(0, Math.min(1,n));
  return {
    x:clamp(((event.clientX - rect.left) / rect.width - .07) / .86),
    y:clamp(((event.clientY - rect.top) / rect.height - .09) / .82)
  };
}
function position(button, item) {
  button.style.left = item.x * 86 + '%';
  button.style.top = item.y * 82 + '%';
}
function addSticker(item) {
  const button = document.createElement('button');
  button.textContent = item.icon;
  button.setAttribute('aria-label',names.get(item.icon) + 'を はがす');
  position(button,item);
  sheet.append(button);
  let origin, moved = false;
  button.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    origin = event;
    button.setPointerCapture(event.pointerId);
  };
  button.onpointermove = event => {
    if (origin?.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX-origin.clientX,event.clientY-origin.clientY)>5) moved = true;
    if (moved) position(button,point(event));
  };
  button.onpointercancel = () => { origin = null; position(button,item); };
  button.onpointerup = event => {
    if (origin?.pointerId !== event.pointerId) return;
    origin = null;
    if (moved) {
      selected = '';
      Object.assign(item,point(event));
      saveRewards();
    }
  };
  button.onclick = event => {
    event.stopPropagation();
    if (moved && event.detail) return;
    rewards.placed = rewards.placed.filter(s => s !== item);
    selected = '';
    saveRewards();
  };
}
sheet.onclick = event => {
  if (event.target !== sheet || !selected || remaining(selected) <= 0) return;
  rewards.placed ??= [];
  rewards.placed.push({icon:selected, page, ...point(event)});
  selected = '';
  saveRewards();
};
const paper = byId('paper');
function renderPaper() {
  const owned = ownedPapers(rewards);
  const id = rewards.backgrounds?.[page] ?? 0;
  paper.replaceChildren();
  for (const i of owned) paper.add(new Option(papers[i][0], i));
  paper.value = id;
  byId('paperLabel').textContent = 'だいし ' + owned.length + ' / ' + papers.length;
  sheet.insertAdjacentHTML('beforeend', paperArt(id));
}
paper.onchange = () => {
  const id = Number(paper.value);
  loadRewards();
  if (!ownedPapers(rewards).includes(id)) return renderSheet();
  rewards.backgrounds ??= {};
  rewards.backgrounds[page] = id;
  saveRewards();
};

function renderSheet() {
  sheet.replaceChildren();
  renderPaper();
  let last = Math.max(0, ...Object.keys(rewards.backgrounds || {}).map(Number));
  for (const item of rewards.placed || []) {
    last = Math.max(last,item.page);
    if (item.page === page) addSticker(item);
  }
  byId('pageNo').textContent = page + ' ページ';
  byId('prevPage').disabled = page === 1;
  byId('nextPage').disabled = page > last;
  byId('nextPage').textContent = page === last ? '＋ ページ' : 'つぎ ›';
  if (remaining(selected) <= 0) selected = '';
  palette.replaceChildren();
  for (const [icon,name] of names) {
    const n = remaining(icon);
    if (n <= 0) continue;
    const key = document.createElement('button');
    key.setAttribute('aria-label',name + ' のこり ' + n + 'まい');
    key.setAttribute('aria-pressed',selected === icon);
    key.textContent = icon + ' ' + n;
    key.onclick = () => {
      selected = selected === icon ? '' : icon;
      renderSheet();
    };
    palette.append(key);
  }
  byId('sheetTip').textContent = selected ? selected + ' はりたい ばしょを タップ！'
    : palette.childElementCount ? 'シールを えらんで すきな ばしょに はろう'
    : last ? 'はがすと また はれるよ' : 'ガチャで シールを あつめよう！';
}
byId('prevPage').onclick = () => { page--; renderSheet(); };
byId('nextPage').onclick = () => { page++; renderSheet(); };

function renderBook() {
  renderSheet();
  const counts = Object.values(rewards.counts);
  byId('summary').textContent = counts.filter(Boolean).length + ' / 30しゅるい ・ ' +
    counts.reduce((a,b) => a+b,0) + 'まい ・ ほし ぜんぶで ' + rewards.stars + 'こ';
  byId('stickers').innerHTML = tiers.map((tier,index) =>
    '<h3>' + tier.name + '</h3>' + tier.items.map(([icon,name]) => {
      const n = rewards.counts[icon] || 0;
      return '<div class="' + (n ? 'tier' + index : 'locked') + '"><b>' +
        (n ? icon : '？') + '</b>' + name + '<small>' + n + 'まい</small></div>';
    }).join('')).join('');
}

function winStars(amount) {
  loadRewards();
  rewards.stars += amount;
  saveRewards();
}

byId('spin').textContent = '⭐ ' + gachaCost + 'こで まわす';
byId('rates').textContent = tiers.map(t => t.name + ' ' + t.chance + '%').join(' ・ ');
byId('album').onclick = byId('menuGacha').onclick = () => {
  loadRewards();
  updateRewards();
  if (spinning) return byId('machine').showModal();
  byId('drop').innerHTML = '<b class="capsule">★</b>ほし ' + gachaCost + 'こで 1かい！';
  byId('drop').className = '';
  byId('machine').showModal();
};
let spinning = false;
function stopSpin() {
  spinning = false;
  byId('openBook').disabled = false;
  updateRewards();
}
byId('spin').onclick = async () => {
  if (spinning) return;
  loadRewards();
  const result = drawSticker(rewards);
  if (!result) return updateRewards();
  spinning = true;
  byId('openBook').disabled = true;
  saveRewards();
  const drop = byId('drop');
  drop.className = 'rolling';
  drop.innerHTML = '<div class="dispenser" aria-hidden="true"><div class="globe"></div><div class="knob"></div></div><b class="capsule">★</b>ガチャ ガチャ…';
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    await new Promise(resolve => setTimeout(resolve, 1450));
  }
  const {tier,icon,name,count} = result;
  drop.className = 'tier' + tiers.indexOf(tier);
  drop.innerHTML = tier.name + '<b>' + icon + '</b>' + name +
    (count === 1 ? ' ・ はじめて！' : ' ・ ' + count + 'まいめ！');
  stopSpin();
};
byId('openBook').onclick = byId('myStickers').onclick = () => {
  selected = '';
  loadRewards();
  renderBook();
  byId('book').showModal();
  byId('book').scrollTop = 0;
};
window.addEventListener('storage', event => {
  if (event.key === rewardKey || event.key === null) {
    loadRewards();
    updateRewards();
  }
});
loadRewards();
updateRewards();

let timed = false;
let startedAt, elapsed;
const records = {};
const levels = document.querySelectorAll('#levels input');
let level = 2;
function selectLevel() {
  level = Number(document.querySelector('#levels input:checked').value);
  byId('levelInfo').textContent = 'くりあがり・くりさがり ' + (level === 1 ? 'なし' : 'あり') +
    (timed ? '' : '　1もんで ⭐' + starsPerAnswer(level) + 'こ');
}
levels.forEach(input => input.onchange = selectLevel);
selectLevel();

// 従来の記録はレベル2のキーをそのまま使う。
const recordKind = (kind = mode, difficulty = level) => difficulty === 1 ? 'easy-' + kind : kind;
window.addEventListener('storage', event => {
  if (event.key === recordKey()) {
    delete records[recordKind()];
    if (!byId('race').hidden) showRace();
  } else if (event.key?.startsWith('sansu-nohara.time10.')) {
    delete records[event.key.split('.').pop()];
  }
  if (rankings.open && event.key === recordKey(category.value)) refreshRankings();
});
const recordKey = (kind = recordKind()) => 'sansu-nohara.time10.' + kind;

const options = byId('options');
const scope = byId('scope');
const category = byId('category');
const rankings = byId('rankings');
for (const input of levels) {
  for (const button of modes) {
    const label = 'レベル ' + input.value + ' ・ ' + button.textContent;
    const kind = recordKind(button.dataset.mode, Number(input.value));
    category.add(new Option(label, kind));
    scope.add(new Option(label, kind));
  }
}
scope.add(new Option('すべての種類', 'all'));
function refreshRankings() {
  const kind = category.value;
  renderTimes(byId('history'), records[kind] ?? readRecords(kind));
}
function showRankings() {
  refreshRankings();
}
byId('settings').onclick = () => options.showModal();
byId('closeSettings').onclick = () => options.close();
byId('viewRankings').onclick = () => {
  category.value = recordKind();
  showRankings();
  rankings.showModal();
};
category.onchange = showRankings;
const admin = byId('admin');
const animal = byId('animal');
const quantity = byId('quantity');
const notice = byId('notice');
let solution = null;
let authorized = false;

function adminPanel(id, message = '') {
  for (const panel of ['challenge','adminTools','starPanel','countPanel','paperPanel','clearPanel']) {
    byId(panel).hidden = panel !== id;
  }
  const editing = id !== 'challenge' && id !== 'adminTools';
  byId('cancelClear').hidden = !editing;
  byId('closeAdmin').hidden = editing;
  notice.textContent = message;
  admin.scrollTop = 0;
}
function canEdit() {
  return admin.open && authorized;
}
byId('openAdmin').onclick = () => {
  authorized = false;
  const problem = adminProblem();
  solution = problem.answer;
  byId('problem').textContent = problem.text;
  byId('solution').value = '';
  adminPanel('challenge');
  admin.showModal();
};
byId('challenge').onsubmit = event => {
  event.preventDefault();
  const field = byId('solution');
  const answer = field.value.normalize('NFKC').trim();
  if (!/^\d+$/.test(answer) || Number(answer) !== solution) {
    notice.textContent = '答えが違います。もう一度お試しください。';
    field.select();
    return;
  }
  authorized = true;
  solution = null;
  adminPanel('adminTools');
  byId('editStars').focus();
};
byId('closeAdmin').onclick = () => admin.close();
admin.onclose = () => {
  authorized = false;
  solution = null;
  byId('solution').value = '';
  adminPanel('challenge');
};
byId('cancelClear').onclick = () => adminPanel('adminTools');

const starBalance = byId('starBalance');
const allowPeel = byId('allowPeel');
let previewKey = '';

function editNumber(field, preview) {
  field.oninput = preview;
  for (const button of field.form.querySelectorAll('[data-step]')) {
    button.onclick = () => {
      const next = (field.valueAsNumber || 0) + Number(button.dataset.step);
      field.value = Math.max(0, Math.min(Number(field.max), next));
      preview();
    };
  }
}

function previewStars() {
  const next = starBalance.valueAsNumber;
  byId('starPreview').textContent = starBalance.validity.valid
    ? available(rewards) + ' 個 → ' + next + ' 個（ガチャ ' + Math.floor(next / gachaCost) + ' 回）'
    : '0〜999999 の整数を入力してください。';
}
function previewCount() {
  const icon = animal.value;
  const count = rewards.counts[icon] || 0;
  const next = quantity.valueAsNumber;
  const used = count - remaining(icon);
  byId('placedCount').textContent = '現在 ' + count + ' 枚（手持ち ' + (count - used) + ' 枚・貼付済み ' + used + ' 枚）';
  byId('countPreview').textContent = quantity.validity.valid
    ? icon + ' ' + count + ' 枚 → ' + next + ' 枚（手持ち ' + Math.max(0, next - used) + ' 枚）'
    : '0〜999999 の整数を入力してください。';
  const removed = quantity.validity.valid ? stickersToRemove(rewards, icon, next) : [];
  previewKey = JSON.stringify([icon, count, next, removed]);
  allowPeel.checked = false;
  allowPeel.required = removed.length > 0;
  byId('peelWarning').hidden = !removed.length;
  if (!removed.length) return;
  const pages = new Map();
  for (const item of removed) pages.set(item.page, (pages.get(item.page) || 0) + 1);
  const where = Array.from(pages, ([n, amount]) => n + 'ページ目 ' + amount + '枚').join('、');
  byId('peelText').textContent = '⚠ シール帳から「' + names.get(icon) + '」を ' + removed.length +
    ' 枚はがします（' + where + '）。最後に貼ったものから順に、手持ちに戻さず減らします。';
}
editNumber(starBalance, previewStars);
editNumber(quantity, previewCount);
animal.onchange = () => {
  quantity.value = rewards.counts[animal.value] || 0;
  previewCount();
};
byId('editCounts').onclick = () => {
  loadRewards();
  const previous = animal.value;
  animal.replaceChildren();
  for (const [icon,name] of names) {
    animal.add(new Option(icon + ' ' + name + '　' + (rewards.counts[icon] || 0) + '枚', icon));
  }
  if (previous) animal.value = previous;
  adminPanel('countPanel');
  animal.onchange();
};
function saved(message) {
  saveRewards();
  adminPanel('adminTools', temporary ? '端末に保存できないため、この画面を閉じるまで反映します。' : message);
}
byId('editStars').onclick = () => {
  loadRewards();
  starBalance.value = available(rewards);
  adminPanel('starPanel');
  previewStars();
};
byId('starPanel').onsubmit = event => {
  event.preventDefault();
  if (!canEdit()) return;
  loadRewards();
  if (!setStarBalance(rewards, starBalance.valueAsNumber)) {
    notice.textContent = '0から999999までの整数を入力してください。';
    return;
  }
  saved('ガチャに使える星を ' + available(rewards) + ' 個に変更しました。');
};
byId('countPanel').onsubmit = event => {
  event.preventDefault();
  if (!canEdit()) return;
  loadRewards();
  const key = previewKey;
  const confirmed = allowPeel.checked;
  previewCount();
  if (allowPeel.required && (!confirmed || key !== previewKey)) {
    notice.textContent = 'はがすシールを確認してください。';
    return;
  }
  if (!setStickerCount(rewards, animal.value, quantity.valueAsNumber, confirmed)) return;
  saved(names.get(animal.value) + 'を ' + quantity.value + ' 枚に変更しました。');
};
byId('editPapers').onclick = () => {
  loadRewards();
  const owned = ownedPapers(rewards);
  const list = byId('paperList');
  list.replaceChildren();
  papers.forEach(([name], id) => {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = id;
    box.checked = owned.includes(id);
    box.disabled = id < 3;
    label.append(box, name);
    list.append(label);
  });
  adminPanel('paperPanel');
};
byId('paperPanel').onsubmit = event => {
  event.preventDefault();
  if (!canEdit()) return;
  loadRewards();
  setPapers(rewards, Array.from(document.querySelectorAll('#paperList :checked'), box => Number(box.value)));
  saved('台紙の取得状況を保存しました（' + ownedPapers(rewards).length + ' / 30）。');
};
byId('clearMenu').onclick = () => {
  adminPanel('clearPanel');
  scope.value = recordKind();
  scope.focus();
};
byId('closeRanking').onclick = () => rankings.close();
byId('confirmClear').onclick = () => {
  if (!canEdit() || byId('clearPanel').hidden) return;
  const kinds = scope.value === 'all' ? Array.from(category.options, option => option.value) : [scope.value];
  let failed = false;
  for (const kind of kinds) {
    delete records[kind];
    try {
      localStorage.removeItem(recordKey(kind));
    } catch {
      failed = true;
    }
  }
  if (kinds.includes(recordKind()) && !byId('game').hidden && !byId('race').hidden) showRace();
  adminPanel('adminTools');
  notice.textContent = failed ? '端末の記録を消せませんでした。'
    : scope.selectedOptions[0].textContent + 'の記録を消しました。';
  byId('clearMenu').focus();
};

function readRecords(kind = recordKind()) {
  try {
    const data = JSON.parse(localStorage.getItem(recordKey(kind)) || '[]');
    return Array.isArray(data) ? topTen(data) : [];
  } catch {
    byId('unsaved').hidden = false;
    return [];
  }
}

function showRace(ticks) {
  byId('progress').hidden = byId('play').hidden = byId('finish').hidden = true;
  byId('race').hidden = false;
  const finished = ticks !== undefined;
  const label = Array.from(modes).find(b => b.dataset.mode === mode).textContent;
  byId('raceTitle').textContent = finished ? '〇 せいかい！ 10もん クリア！' : '10もんに ちょうせん！';
  byId('timeResult').hidden = !finished;
  if (finished) byId('timeResult').textContent = formatTime(ticks);
  byId('go').textContent = finished ? 'もういちど！' : 'スタート！';
  byId('boardTitle').textContent = '🏆 ' + label + ' ・ 歴代 TOP 10';
  let times = records[recordKind()] ?? readRecords();
  let rank = -1;
  const prize = byId('paperPrize');
  prize.textContent = '';
  let info = '10もん できたら だいしが もらえるよ！';
  if (finished) {
    loadRewards();
    const id = awardPaper(rewards);
    if (id !== -1) {
      saveRewards();
      prize.textContent = 'だいし「' + papers[id][0] + '」を ゲット！';
    } else {
      prize.textContent = '🎉 だいし 30しゅるい そろったよ！';
    }
    const previous = times[0];
    times = topTen([...times, ticks]);
    rank = times.indexOf(ticks);
    info = rank < 0 ? 'さいごまで がんばったね！'
      : previous === undefined || ticks < previous ? '🏅 しんきろく！ 1い！'
      : 'こんかいは ' + (rank + 1) + 'い！';
    try {
      localStorage.setItem(recordKey(), JSON.stringify(times));
    } catch {
      byId('unsaved').hidden = false;
    }
    byId('go').focus({preventScroll:true});
  }
  records[recordKind()] = times;
  byId('raceInfo').textContent = info;
  renderTimes(byId('records'), times, rank);
}

function renderTimes(list, times, rank = -1) {
  list.innerHTML = times.length ? times.map((time, i) =>
    '<li class="' + (rank === i ? 'current' : '') + '"><span>' +
    (times.indexOf(time) + 1) + 'い</span>' + formatTime(time) + '</li>').join('')
    : '<li>まだ きろくが ないよ</li>';
}

byId('go').onclick = () => {
  questions = round(mode, 10, level);
  score = 0;
  byId('race').hidden = true;
  byId('progress').hidden = false;
  showQuestion();
  elapsed = 0;
  startedAt = performance.now();
};

byId('normal').onclick = () => choose(false);
byId('attack').onclick = () => choose(true);
byId('home').onclick = () => {
  byId('game').hidden = true;
  byId('menu').hidden = false;
  byId(timed ? 'attack' : 'normal').focus({preventScroll:true});
};

function choose(attack) {
  timed = attack;
  input = '';
  byId('menu').hidden = true;
  byId('game').hidden = false;
  byId('modeTitle').textContent = timed ? 'タイムアタック' : '通常モード';
  byId('choose').hidden = false;
  byId('exercise').hidden = true;
  selectLevel();
  document.querySelector('#levels input:checked').focus({preventScroll:true});
}

function start(selected) {
  mode = selected;
  byId('modeTitle').textContent = (timed ? 'タイムアタック' : '通常モード') + ' ・ レベル ' + level;
  byId('choose').hidden = true;
  byId('exercise').hidden = false;
  byId('stars').hidden = timed;
  byId('race').hidden = true;
  byId('progress').hidden = false;
  if (timed) return showRace();
  deck = questionDeck(mode, level);
  nextBatch();
}

function nextBatch() {
  questions = deck.take(5);
  score = 0;
  showQuestion();
}

function progress() {
  const number = score + (solved ? 0 : 1);
  byId('count').textContent = score === questions.length ? score + 'もん クリア！' :
    number + ' もんめ / ' + questions.length;
}

function showQuestion() {
  solved = false;
  input = '';
  progress();
  byId('play').hidden = score === questions.length;
  byId('finish').hidden = score !== questions.length;
  if (score === questions.length) {
    byId('finishTitle').textContent = deck.remaining
      ? score + 'もん できたね！'
      : 'ぜんぶで ' + deck.total + 'もん クリア！';
    byId('finishStars').textContent = 'ほしを ' + score * starsPerAnswer(level) + 'こ あつめたよ！';
    byId('again').textContent = deck.remaining ? 'つづける →' : 'メニューへ →';
    byId('again').focus({preventScroll:true});
    return;
  }
  const {a,b,op} = questions[score];
  byId('question').textContent = `${a} ${op} ${b} ＝`;
  byId('visual').hidden = byId('correct').hidden = true;
  byId('check').textContent = 'こたえあわせ';
  byId('help').setAttribute('aria-expanded', false);
  byId('keys').hidden = false;
  byId('help').hidden = timed;
  update('');
}

function update(value) {
  input = value;
  byId('play').classList.remove('wrong');
  byId('message').textContent = 'こたえは いくつ？';
  byId('answer').textContent = input || '？';
  byId('check').disabled = !input;
}

function press(key) {
  if (byId('play').hidden || solved) return;
  if (key === 'Backspace') update('');
  else if (/^[0-9]$/.test(key)) update(input.length === 2 || input === '0' ? key : input + key);
  else if (key === 'Enter' && input) {
    if (+input !== questions[score].answer) {
      update('');
      byId('play').classList.add('wrong');
      byId('message').textContent = '× おしい！ もういちど';
      return;
    }
    solved = true;
    score++;
    if (timed) {
      byId('message').textContent = 'そのちょうし！';
      elapsed += performance.now() - startedAt;
      if (score === questions.length) return showRace(Math.round(elapsed / 10));
    } else {
      const earned = starsPerAnswer(level);
      winStars(earned);
      byId('message').textContent = 'ほしを ' + earned + 'こ ゲット！';
    }
    progress();
    for (const id of ['keys','help','visual']) byId(id).hidden = true;
    byId('correct').hidden = false;
    byId('check').textContent = score === questions.length ? 'けっかを みる →' : 'つぎの もんだい →';
    byId('check').focus({preventScroll:true});
  }
}

byId('help').onclick = () => {
  const q = questions[score];
  const [first, second, rest, tip] = hint(q);
  const dots = (n, type='') => `<i class="${type}">${type === 'gone' ? '×' : ''}</i>`.repeat(n);
  const plus = q.op === '＋';
  byId('dots').innerHTML = '<div class="frame">' + dots(first) + dots(second, plus ? 'orange' : 'gone') +
    '</div>' + (rest ? '<div class="frame">' + dots(rest, plus ? 'orange' : '') + '</div>' : '');
  byId('tip').textContent = tip;
  const open = byId('visual').hidden;
  byId('visual').hidden = !open;
  byId('help').setAttribute('aria-expanded', open);
};
for (const digit of '1234567890') {
  const key = document.createElement('button');
  key.textContent = digit;
  key.onclick = () => press(digit);
  byId('pad').append(key);
}
modes.forEach(button => button.onclick = () => start(button.dataset.mode));
byId('again').onclick = () => {
  if (deck.remaining) nextBatch();
  else byId('home').click();
};
byId('erase').onclick = () => press('Backspace');
byId('check').onclick = () => {
  if (!solved) return press('Enter');
  showQuestion();
  if (timed) startedAt = performance.now();
};
document.addEventListener('keydown', event => {
  if (byId('game').hidden || byId('exercise').hidden || options.open || byId('machine').open || byId('play').hidden || byId('book').open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === 'Enter' && input && !solved && ![byId('album'), byId('help'), byId('settings'), byId('home')].includes(event.target)) event.preventDefault();
  else if (!/^(Backspace|[0-9])$/.test(event.key)) return;
  press(event.key);
});
