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

