function pool(mode) {
  const pairs = [];
  for (let a = 2; a <= 9; a++) {
    for (let b = 11 - a; b <= 9; b++) {
      if (mode !== 'minus') pairs.push({ a, b, op: '＋', answer: a + b });
      if (mode !== 'plus') pairs.push({ a: a + b, b, op: '−', answer: a });
    }
  }
  return pairs;
}

function round(mode, size = 5) {
  const choose = (items, n) =>
    Array.from({ length: n }, () => items.splice(Math.floor(Math.random() * items.length), 1)[0]);
  if (mode !== 'mix') return choose(pool(mode), size);
  const n = Math.floor(size / 2) + (size % 2 && Math.random() < .5 ? 1 : 0);
  return choose([...choose(pool('plus'), n), ...choose(pool('minus'), size - n)], size);
}

function hint({ a, b, op }) {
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

if (typeof module !== 'undefined') module.exports = { pool, round, hint, formatTime, topTen };
