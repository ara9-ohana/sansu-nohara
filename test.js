const assert = require('node:assert/strict');
const { pool, round, hint } = require('./math');
for (const mode of ['plus','minus','mix']) {
  const all = pool(mode);
  assert.equal(new Set(all.map(q=>JSON.stringify(q))).size, mode === 'mix' ? 72 : 36);
  for (const q of all) {
    const {a,b,op,answer} = q;
    const [x,y,z] = hint(q);
    assert.equal(x+y,10);
    assert.ok(b>0 && b<10 && z>0);
    if (op === '＋') {
      assert.ok(a<10 && a+b>10);
      assert.deepEqual([answer,x,y+z],[a+b,a,b]);
    } else {
      assert.ok(a>10 && a-b<10 && a-b>0);
      assert.deepEqual([answer,y,x+z],[a-b,b,a-b]);
    }
  }
  for (let i=0;i<100;i++) {
    const set = round(mode);
    assert.equal(set.length,5);
    assert.equal(new Set(set.map(q=>JSON.stringify(q))).size,5);
    if (mode==='mix') assert.ok([2,3].includes(set.filter(q=>q.op==='＋').length));
  }
}
console.log('全72問とヒント、300セットの出題を確認');


const { formatTime, topTen } = require('./math');
for (const mode of ['plus','minus','mix']) {
  for (let i=0;i<100;i++) {
    const set = round(mode,10);
    assert.equal(set.length,10);
    assert.equal(new Set(set.map(q=>JSON.stringify(q))).size,10);
    assert.equal(set.filter(q=>q.op==='＋').length, {plus:10,minus:0,mix:5}[mode]);
  }
}
assert.equal(formatTime(1),'00:00.01');
assert.equal(formatTime(5999),'00:59.99');
assert.equal(formatTime(6000),'01:00.00');
assert.equal(formatTime(7543),'01:15.43');
assert.deepEqual(topTen([10,1,4,3,5,2,6,9,7,8,11,2,-1,null,'1']),[1,2,2,3,4,5,6,7,8,9]);
console.log('10問×300セット、1/100秒表示、歴代10件の並びを確認');

const { tiers, migrateStars, available, drawSticker } = require('./math');
assert.equal(new Set(tiers.flatMap(t=>t.items.map(item=>item[0]))).size,30);
const legacy = migrateStars(39);
assert.equal(legacy.counts['🐰'],2);
assert.equal(legacy.counts['🦁'],1);
assert.equal(available(legacy),4);
assert.equal(drawSticker(legacy),null);
legacy.stars += 11;
for (let i=0;i<3;i++) assert.equal(drawSticker(legacy,()=>0).count,i+3);
assert.equal(drawSticker(legacy),null);
const distribution = [0,0,0];
for (let i=0;i<100;i++) {
  const state = migrateStars(0);
  state.stars = 5;
  const result = drawSticker(state,()=>i/100);
  distribution[tiers.indexOf(result.tier)]++;
  assert.equal(available(state),0);
}
assert.deepEqual(distribution,[75,20,5]);
console.log('30種類、旧シール引き継ぎ、星の消費、重複、排出率を確認');
