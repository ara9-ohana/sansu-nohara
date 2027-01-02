function pool(mode, level = 2) {
  const pairs = [];
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) {
      // 和が10の式は除き、引き算は各足し算の逆算にする。
      if (level === 1 ? a + b >= 10 : a + b <= 10) continue;
      if (mode !== 'minus') pairs.push({ a, b, op: '＋', answer: a + b });
      if (mode !== 'plus') pairs.push({ a: a + b, b, op: '−', answer: a });
    }
  }
  return pairs;
}

function questionDeck(mode, level = 2) {
  const plus = mode === 'minus' ? [] : pool('plus', level);
  const minus = mode === 'plus' ? [] : pool('minus', level);
  const draw = list => list.splice(Math.floor(Math.random() * list.length), 1)[0];
  return {
    total: plus.length + minus.length,
    get remaining() { return plus.length + minus.length; },
    take(size) {
      const batch = [];
      while (batch.length < size && this.remaining) {
        // まぜまぜでは残りの多い方を優先し、5問ごとの内訳を2問と3問に保つ。
        const add = plus.length === minus.length ? Math.random() < .5 : plus.length > minus.length;
        batch.push(draw(add ? plus : minus));
      }
      return Array.from({length:batch.length}, () => draw(batch));
    }
  };
}

function round(mode, size = 5, level = 2) {
  return questionDeck(mode, level).take(size);
}

function hint({ a, b, op }) {
  if (op === '＋' && a + b < 10) return [a, b, 0, 'あおと オレンジの たまを あわせて かぞえよう！'];
  if (op === '−' && a < 10) return [a - b, b, 0, '×の ない たまを かぞえよう！'];
  if (op === '＋') {
    const need = 10 - a;
    return [a, need, b - need, `${a} に ${need} を たして 10。あと ${b - need} を たそう！`];
  }
  return [10 - b, b, a - 10, `10 から ${b} を ひこう。のこりに ${a - 10} を たそう！`];
}
function formatTime(ticks) {
  const pad = n => String(n).padStart(2, '0');
  return pad(Math.floor(ticks / 6000)) + ':' + pad(Math.floor(ticks / 100) % 60) + '.' + pad(ticks % 100);
}

function topTen(times) {
  return times.filter(t => Number.isSafeInteger(t) && t >= 0).sort((a,b) => a - b).slice(0,10);
}

const tiers = [
  {name:'ノーマル', chance:75, items:[
    ['🐰','うさぎ'], ['🐥','ひよこ'], ['🐱','ねこ'], ['🐶','いぬ'], ['🐼','パンダ'], ['🦁','ライオン'],
    ['🐻','くま'], ['🐸','かえる'], ['🐷','ぶた'], ['🐮','うし'], ['🐵','さる'], ['🐭','ねずみ'],
    ['🐹','ハムスター'], ['🐨','コアラ'], ['🐧','ペンギン'], ['🐘','ぞう'], ['🐑','ひつじ'], ['🐢','かめ']
  ]},
  {name:'レア', chance:20, items:[
    ['🦊','きつね'], ['🐬','イルカ'], ['🦉','ふくろう'], ['🦒','キリン'], ['🦔','はりねずみ'],
    ['🐯','とら'], ['🐳','くじら'], ['🦩','フラミンゴ'], ['🦚','くじゃく']
  ]},
  {name:'スーパーレア', chance:5, items:[
    ['🦄','ユニコーン'], ['🐲','ドラゴン'], ['🦖','きょうりゅう']
  ]}
];

const gachaCost = 10;
const legacyCost = 5; // 消費数を保存していなかった旧版の交換分だけに使用する。

function starsPerAnswer(level) {
  return level === 2 ? 2 : 1;
}

// 保存済みの枚数はアイコンをキーにして、表示順に依存させない。
function migrateStars(stars) {
  const counts = {};
  const earned = Math.floor(stars / legacyCost);
  tiers[0].items.slice(0,6).forEach(([icon], i) => {
    counts[icon] = Math.floor(earned / 6) + Number(i < earned % 6);
  });
  return {stars, counts};
}

// 旧版は全シールがガチャ由来。管理者による増減は消費した星に含めない。
function spentStars(state) {
  return state.spent ?? legacyCost * Object.values(state.counts).reduce((a,b) => a + b, 0);
}

function available(state) {
  return state.stars - spentStars(state);
}

function setStarBalance(state, balance) {
  const total = spentStars(state) + balance;
  if (!Number.isSafeInteger(balance) || balance < 0 || balance > 999999 || !Number.isSafeInteger(total)) return false;
  state.stars = total;
  return true;
}

function adminProblem() {
  const pick = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const divide = Math.random() < 0.5;
  const b = divide ? pick(2, 4) : pick(3, 9);
  const a = divide ? b * pick(2, Math.floor(9 / b)) : pick(3, 9);
  const first = divide ? a / b : a * b;
  const subtract = Math.random() < 0.5;
  const c = pick(1, subtract ? Math.min(9, first - 1) : 9);
  return {
    text: a + (divide ? ' ÷ ' : ' × ') + b + (subtract ? ' − ' : ' ＋ ') + c + ' ＝',
    answer: subtract ? first - c : first + c
  };
}

// 貼った順に保存しているため、古いものを優先して残す。
function stickersToRemove(state, icon, count) {
  return (state.placed || []).filter(item => item.icon === icon).slice(count);
}

function setStickerCount(state, icon, count, confirmed = false) {
  if (!Number.isSafeInteger(count) || count < 0 || count > 999999) return false;
  const removed = new Set(stickersToRemove(state, icon, count));
  if (removed.size && !confirmed) return false;
  if (removed.size) state.placed = state.placed.filter(item => !removed.has(item));
  state.spent = spentStars(state);
  state.counts[icon] = count;
  return true;
}

// 保存した番号が変わらないように、台紙は末尾に追加する。
const papers = [
  ['のはら','hill','bceafa','fffde4','99d68a'],
  ['みずたま','dot','d5f4ff','e5fcff','8cd7ed'],
  ['ももいろチェック','grid','fff1ea','fff5fa','ffacc1'],
  ['さくらの みち','hill','ffdae8','fff6ea','efafc6'],
  ['ほしぞら','star','252b65','6263a4','f8d782'],
  ['さんごの うみ','sea','a3edff','57b9da','ffdeb5'],
  ['おかしの まち','town','fad6ff','fff5df','f8a5ae'],
  ['ゆきやま','peak','9cd3fa','effaff','f7feff'],
  ['にじの おか','hill','97e5f2','fff3b9','9bddac'],
  ['レモンソーダ','dot','fff9b2','d3fff7','f4da50'],
  ['ひまわりばたけ','hill','92d7fc','fff1bf','b1cf56'],
  ['うちゅう','star','1e1749','503893','9ccfff'],
  ['いちごピクニック','grid','fff7ef','ffe2e0','ed626c'],
  ['たからじま','sea','85e1eb','b6faff','ffcf85'],
  ['ゆうやけ','town','ff9d80','fff1b3','b67c93'],
  ['きのこの もり','hill','bcead0','fff3c9','6ab394'],
  ['あじさいの あめ','dot','cfcdfa','d8efff','999fe6'],
  ['もみじやま','peak','ffdf9a','fff4d1','e38354'],
  ['おもちゃばこ','grid','bcece0','fff2c0','76bbba'],
  ['おまつり','town','292c64','984986','332653'],
  ['ペンギンの くに','sea','caf4ff','9bd6ed','f6ffff'],
  ['ハロウィン','town','563571','fda658','40264d'],
  ['クリスマス','star','165365','328877','fff1cb'],
  ['たんぽぽの かぜ','hill','fff3ae','ecffdc','acd876'],
  ['ぶどうジュース','dot','e6cbff','fff2ff','ae7fda'],
  ['オーロラ','peak','233975','71e8c7','6d86ba'],
  ['おんがくかい','grid','eedfff','fff6ef','c797df'],
  ['ひみつの おしろ','peak','c8bffa','ffeaf2','aa91d4'],
  ['ゆめの うみ','sea','ffbde2','c7ceff','acebe4'],
  ['きんいろの そら','star','962f56','ef9032','ffef91']
];

function ownedPapers(state) {
  return papers.map((_, i) => i).filter(i => i < 3 || state.unlocked?.includes(i));
}

function setPapers(state, ids) {
  state.unlocked = papers.map((_, i) => i).filter(i => i >= 3 && ids.includes(i));
  const owned = ownedPapers(state);
  for (const [page, id] of Object.entries(state.backgrounds || {})) {
    if (!owned.includes(id)) delete state.backgrounds[page];
  }
}

function awardPaper(state) {
  const owned = ownedPapers(state);
  const id = papers.findIndex((_, i) => !owned.includes(i));
  if (id !== -1) setPapers(state, [...owned, id]);
  return id;
}

function drawSticker(state, random = Math.random) {
  if (available(state) < gachaCost) return null;
  let roll = random() * 100;
  const tier = tiers.find(t => (roll -= t.chance) < 0);
  const [icon, name] = tier.items[Math.floor(random() * tier.items.length)];
  const count = (state.counts[icon] || 0) + 1;
  state.spent = spentStars(state) + gachaCost;
  state.counts[icon] = count;
  return {tier, icon, name, count};
}

if (typeof module !== 'undefined') module.exports = { starsPerAnswer, adminProblem, stickersToRemove, pool, questionDeck, round, hint, formatTime, topTen, tiers, migrateStars, available, drawSticker, setStarBalance, setStickerCount, papers, ownedPapers, setPapers, awardPaper };
