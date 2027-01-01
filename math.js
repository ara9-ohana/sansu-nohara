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

function round(mode) {
  const choose = (items, n) =>
    Array.from({ length: n }, () => items.splice(Math.floor(Math.random() * items.length), 1)[0]);
  if (mode !== 'mix') return choose(pool(mode), 5);
  const n = Math.random() < .5 ? 2 : 3;
  return choose([...choose(pool('plus'), n), ...choose(pool('minus'), 5 - n)], 5);
}

function hint({ a, b, op }) {
  if (op === '＋') {
    const need = 10 - a;
    return [a, need, b - need, `${a} に ${need} を たして 10。あと ${b - need} を たそう！`];
  }
  return [10 - b, b, a - 10, `10 から ${b} を ひこう。のこりに ${a - 10} を たそう！`];
}
if (typeof module !== 'undefined') module.exports = { pool, round, hint };
