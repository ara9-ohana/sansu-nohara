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

function start(selected = mode) {
  mode = selected;
  modes.forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === mode));
  questions = round(mode);
  score = 0;
  showQuestion();
}

function progress() {
  byId('count').textContent = score === 5 ? '５もん クリア！' : `${score + (solved ? 0 : 1)} もんめ / 5`;
  byId('stars').innerHTML = Array.from({length:5}, (_, i) =>
    `<svg viewBox="0 0 40 40" class="${i < score ? 'won' : ''}"><use href="#star"/></svg>`).join('');
}

function showQuestion() {
  byId('prize').hidden = true;
  solved = false;
  input = '';
  progress();
  byId('play').hidden = score === 5;
  byId('finish').hidden = score !== 5;
  if (score === 5) return;
  const {a,b,op} = questions[score];
  byId('question').textContent = `${a} ${op} ${b} ＝`;
  byId('message').textContent = 'こたえは いくつ？';
  byId('visual').hidden = byId('next').hidden = true;
  byId('help').setAttribute('aria-expanded', false);
  byId('actions').hidden = byId('pad').hidden = byId('help').hidden = false;
  update('');
}

function update(value) {
  input = value;
  byId('answer').textContent = input || '？';
  byId('check').disabled = !input;
}

function press(key) {
  if (score === 5 || solved) return;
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
  if (byId('book').open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (event.key === 'Enter' && input && !solved && event.target !== byId('help')) event.preventDefault();
  else if (!/^(Backspace|[0-9])$/.test(event.key)) return;
  press(event.key);
});
start();
