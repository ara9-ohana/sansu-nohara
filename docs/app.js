const byId = id => document.getElementById(id);
const modes = document.querySelectorAll('[data-mode]');
let mode = 'plus', questions, score, input, solved;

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
        available(state) < 0) throw Error('Invalid rewards');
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
  const plays = Math.floor(stars / 5);
  const label = plays ? plays + 'かい まわせるよ' : 'あと ⭐' + (5 - stars) + 'こ';
  byId('total').textContent = stars;
  byId('goal').textContent = label;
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
function renderSheet() {
  sheet.replaceChildren();
  let last = 0;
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
    key.textContent = icon + ' ×' + n;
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

function winStar() {
  loadRewards();
  rewards.stars++;
  saveRewards();
  if (rewards.stars % 5 === 0) {
    byId('prize').hidden = false;
    byId('prize').textContent = '⭐ 5こ あつまった！ ガチャを まわせるよ！';
  }
}

byId('rates').textContent = tiers.map(t => t.name + ' ' + t.chance + '%').join(' ・ ');
byId('album').onclick = byId('menuGacha').onclick = () => {
  loadRewards();
  updateRewards();
  if (spinning) return byId('machine').showModal();
  byId('drop').innerHTML = '<b class="capsule">★</b>ほし 5こで 1かい！';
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
  byId('prize').hidden = true;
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
let startedAt;
const records = {};
window.addEventListener('storage', event => {
  if (event.key === recordKey()) {
    delete records[mode];
    if (!byId('race').hidden) showRace();
  } else if (event.key?.startsWith('sansu-nohara.time10.')) {
    delete records[event.key.split('.').pop()];
  }
  if (rankings.open && event.key === recordKey(category.value)) refreshRankings();
});
const recordKey = (kind = mode) => 'sansu-nohara.time10.' + kind;

const options = byId('options');
const scope = byId('scope');
const category = byId('category');
const rankings = byId('rankings');
function refreshRankings() {
  const kind = category.value;
  renderTimes(byId('history'), records[kind] ?? readRecords(kind));
}
function showRankings() {
  byId('clearPanel').hidden = true;
  byId('rankingBody').hidden = false;
  byId('notice').textContent = '';
  refreshRankings();
}
byId('settings').onclick = () => options.showModal();
byId('closeSettings').onclick = () => options.close();
byId('viewRankings').onclick = () => {
  category.value = mode;
  showRankings();
  rankings.showModal();
};
category.onchange = showRankings;
byId('clearMenu').onclick = () => {
  byId('rankingBody').hidden = true;
  byId('clearPanel').hidden = false;
  byId('notice').textContent = '';
  scope.value = category.value;
  scope.focus();
};
byId('cancelClear').onclick = showRankings;
byId('closeRanking').onclick = () => rankings.close();
byId('confirmClear').onclick = () => {
  const kinds = scope.value === 'all' ? Array.from(modes, b => b.dataset.mode) : [scope.value];
  let failed = false;
  for (const kind of kinds) {
    delete records[kind];
    try {
      localStorage.removeItem(recordKey(kind));
    } catch {
      failed = true;
    }
  }
  if (kinds.includes(mode) && !byId('game').hidden && !byId('race').hidden) showRace();
  showRankings();
  byId('notice').textContent = failed ? '端末の記録を消せませんでした。'
    : scope.selectedOptions[0].textContent + 'の記録を消しました。';
  category.focus();
};

function readRecords(kind = mode) {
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
  byId('raceTitle').textContent = finished ? '10もん クリア！' : '10もんに ちょうせん！';
  byId('timeResult').hidden = !finished;
  if (finished) byId('timeResult').textContent = formatTime(ticks);
  byId('go').textContent = finished ? 'もういちど！' : 'スタート！';
  byId('boardTitle').textContent = '🏆 ' + label + ' ・ 歴代 TOP 10';
  let times = records[mode] ?? readRecords();
  let rank = -1;
  let info = 'せいかいすると つぎの もんだいに すすむよ';
  if (finished) {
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
  records[mode] = times;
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
  questions = round(mode, 10);
  score = 0;
  byId('race').hidden = true;
  byId('progress').hidden = false;
  showQuestion();
  startedAt = performance.now();
};

byId('normal').onclick = () => start(mode, false);
byId('attack').onclick = () => start(mode, true);
byId('home').onclick = () => {
  byId('game').hidden = true;
  byId('menu').hidden = false;
  byId(timed ? 'attack' : 'normal').focus({preventScroll:true});
};

function start(selected = mode, attack = timed) {
  timed = attack;
  input = '';
  byId('menu').hidden = true;
  byId('game').hidden = false;
  byId('modeTitle').textContent = timed ? 'タイムアタック' : '通常モード';
  byId('rewards').hidden = byId('stars').hidden = timed;
  byId('race').hidden = true;
  byId('progress').hidden = false;
  mode = selected;
  modes.forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === mode));
  if (timed) return showRace();
  questions = round(mode);
  score = 0;
  showQuestion();
}

function progress() {
  if (timed) {
    byId('count').textContent = (score + 1) + ' もんめ / 10';
    return;
  }
  byId('count').textContent = score === 5 ? '５もん クリア！' : `${score + (solved ? 0 : 1)} もんめ / 5`;
  byId('stars').innerHTML = Array.from({length:5}, (_, i) =>
    `<svg viewBox="0 0 40 40" class="${i < score ? 'won' : ''}"><use href="#star"/></svg>`).join('');
}

function showQuestion() {
  byId('prize').hidden = true;
  solved = false;
  input = '';
  progress();
  byId('play').hidden = score === questions.length;
  byId('finish').hidden = score !== questions.length;
  if (score === questions.length) return;
  const {a,b,op} = questions[score];
  byId('question').textContent = `${a} ${op} ${b} ＝`;
  byId('message').textContent = 'こたえは いくつ？';
  byId('visual').hidden = byId('next').hidden = true;
  byId('help').setAttribute('aria-expanded', false);
  byId('actions').hidden = byId('pad').hidden = false;
  byId('help').hidden = timed;
  update('');
}

function update(value) {
  input = value;
  byId('answer').textContent = input || '？';
  byId('check').disabled = !input;
}

function press(key) {
  if (byId('play').hidden || solved) return;
  if (key === 'Backspace') update(input.slice(0,-1));
  else if (/^[0-9]$/.test(key)) update(input.length === 2 || input === '0' ? key : input + key);
  else if (key === 'Enter' && input) {
    if (+input !== questions[score].answer) {
      byId('message').textContent = 'もういちど やってみよう';
      update('');
      return;
    }
    solved = true;
    score++;
    if (timed) {
      if (score === questions.length) {
        showRace(Math.round((performance.now() - startedAt) / 10));
      } else {
        showQuestion();
        byId('message').textContent = 'せいかい！ そのちょうし！';
      }
      return;
    }
    winStar();
    progress();
    byId('message').textContent = 'せいかい！ すごいね！';
    for (const id of ['actions','pad','help','visual']) byId(id).hidden = true;
    byId('next').textContent = score === 5 ? 'ほしを みる →' : 'つぎへ →';
    byId('next').hidden = false;
    byId('next').focus({preventScroll:true});
  }
}

byId('help').onclick = () => {
  const q = questions[score];
  const [first, second, rest, tip] = hint(q);
  const dots = (n, type='') => `<i class="${type}">${type === 'gone' ? '×' : ''}</i>`.repeat(n);
  const plus = q.op === '＋';
  byId('dots').innerHTML = '<div class="frame">' + dots(first) + dots(second, plus ? 'orange' : 'gone') +
    '</div><div class="frame">' + dots(rest, plus ? 'orange' : '') + '</div>';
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
modes.forEach(button => button.onclick = () => {
  if (button.dataset.mode !== mode) start(button.dataset.mode);
});
byId('restart').onclick = byId('again').onclick = () => start();
byId('next').onclick = showQuestion;
byId('erase').onclick = () => press('Backspace');
byId('check').onclick = () => press('Enter');
document.addEventListener('keydown', event => {
  if (byId('game').hidden || options.open || byId('machine').open || byId('play').hidden || byId('book').open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === 'Enter' && input && !solved && ![byId('album'), byId('help'), byId('settings'), byId('home'), byId('restart')].includes(event.target)) event.preventDefault();
  else if (!/^(Backspace|[0-9])$/.test(event.key)) return;
  press(event.key);
});
