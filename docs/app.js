const byId = id => document.getElementById(id);
const modes = document.querySelectorAll('[data-mode]');
let mode = 'plus', questions, score, input, solved;

const starKey = 'sansu-nohara.stars';
const perSticker = 5;
const animals = [
  ['🐰','うさぎ'], ['🐥','ひよこ'], ['🐱','ねこ'],
  ['🐶','いぬ'], ['🐼','パンダ'], ['🦁','ライオン']
];
function savedStars() {
  try {
    const count = Number(localStorage.getItem(starKey));
    return Number.isSafeInteger(count) && count >= 0 ? count : 0;
  } catch {
    byId('temporary').hidden = false;
    return 0;
  }
}
let total = savedStars();

function updateAlbum() {
  const earned = Math.floor(total / perSticker);
  byId('total').textContent = total;
  byId('goal').textContent = 'あと ⭐' + (perSticker - total % perSticker) + 'こ';
  byId('summary').textContent = 'ほし ' + total + 'こ ・ シール ' + earned + 'まい';
  byId('stickers').innerHTML = animals.map(([icon, name], index) => {
    const copies = Math.floor(earned / animals.length) + Number(index < earned % animals.length);
    return copies
      ? '<div><b>' + icon + '</b>' + name + (copies > 1 ? ' ×' + copies : '') + '</div>'
      : '<div class="locked"><b>？</b>⭐' + (index + 1) * perSticker + 'こ</div>';
  }).join('');
}

function winStar() {
  total = Math.max(total, savedStars()) + 1;
  try {
    localStorage.setItem(starKey, String(total));
  } catch {
    byId('temporary').hidden = false;
  }
  updateAlbum();
  if (total % perSticker !== 0) return;
  const [icon, name] = animals[(total / perSticker - 1) % animals.length];
  byId('prize').hidden = false;
  byId('prize').innerHTML = '<b>' + icon + '</b>' + name + 'の シールを もらったよ！';
}

byId('album').onclick = () => byId('book').showModal();
window.addEventListener('storage', event => {
  if (event.key !== starKey) return;
  total = Math.max(total, savedStars());
  updateAlbum();
});
updateAlbum();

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
});
const recordKey = (kind = mode) => 'sansu-nohara.time10.' + kind;

const options = byId('options');
const scope = byId('scope');
byId('settings').onclick = () => {
  byId('clearMenu').hidden = false;
  byId('clearPanel').hidden = true;
  byId('notice').textContent = '';
  byId('closeSettings').textContent = 'とじる';
  options.showModal();
};
byId('closeSettings').onclick = () => options.close();
byId('clearMenu').onclick = () => {
  byId('clearMenu').hidden = true;
  byId('clearPanel').hidden = false;
  byId('closeSettings').textContent = 'キャンセル';
  scope.value = mode;
  scope.focus();
};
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
  byId('notice').textContent = failed ? '端末の記録を消せませんでした。'
    : scope.selectedOptions[0].textContent + 'の記録を消しました。';
  byId('clearPanel').hidden = true;
  byId('closeSettings').textContent = 'とじる';
  byId('closeSettings').focus();
};

function readRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(recordKey()) || '[]');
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
  byId('records').innerHTML = times.length ? times.map((time, i) =>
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
  if (byId('game').hidden || options.open || byId('play').hidden || byId('book').open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === 'Enter' && input && !solved && ![byId('help'), byId('settings'), byId('home'), byId('restart')].includes(event.target)) event.preventDefault();
  else if (!/^(Backspace|[0-9])$/.test(event.key)) return;
  press(event.key);
});
