const assert = require('node:assert/strict');
const { pool, questionDeck, round, hint } = require('./math');
const easy = pool('mix',1);
assert.equal(easy.length,72);
for (const q of easy) {
  const {a,b,op,answer} = q;
  assert.ok([a,b,answer].every(n=>n>=1 && n<=9));
  assert.equal(answer,op==='＋' ? a+b : a-b);
  assert.deepEqual(hint(q).slice(0,3),[op==='＋'?a:answer,b,0]);
}
assert.deepEqual(pool('mix'),pool('mix',2));
console.log('レベル1の全72問とヒント、初期レベルを確認');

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
console.log('レベル2の全72問とヒント、300セットの出題を確認');


assert.equal(new Set(pool('plus').map(q=>[q.a,q.b].sort().join('+'))).size,20);
for (const level of [1,2]) for (const mode of ['plus','minus','mix']) {
  for (let i=0;i<100;i++) {
    const deck = questionDeck(mode, level);
    const seen = new Set();
    while (deck.remaining) {
      const expected = Math.min(5,deck.remaining);
      const batch = deck.take(5);
      assert.equal(batch.length,expected);
      if (mode==='mix') {
        const adds = batch.filter(q=>q.op==='＋').length;
        assert.ok(Math.abs(2*adds - expected)<=1);
      }
      for (const q of batch) {
        assert.equal(Math.max(q.a,q.answer)<10,level===1);
        seen.add(q.a+q.op+q.b);
      }
      assert.equal(seen.size+deck.remaining,deck.total);
    }
    assert.equal(seen.size,mode==='mix'?72:36);
    assert.deepEqual(deck.take(5),[]);
  }
}
console.log('全問クリアまでの重複なし、最後の端数、まぜまぜの配分を両レベルで600回確認');

const { formatTime, topTen } = require('./math');
for (const level of [1,2]) for (const mode of ['plus','minus','mix']) {
  for (let i=0;i<100;i++) {
    const set = round(mode,10,level);
    assert.ok(set.every(q=>(Math.max(q.a,q.answer)<10)===(level===1)));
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
console.log('両レベルで10問×600セット、1/100秒表示、歴代10件の並びを確認');

const { starsPerAnswer, tiers, migrateStars, available, drawSticker } = require('./math');
assert.equal(new Set(tiers.flatMap(t=>t.items.map(item=>item[0]))).size,30);
assert.equal(starsPerAnswer(1),1);
assert.equal(starsPerAnswer(2),2);
const legacy = migrateStars(39);
assert.equal(legacy.counts['🐰'],2);
assert.equal(legacy.counts['🦁'],1);
assert.equal(available(legacy),4);
assert.equal(drawSticker(legacy),null);
legacy.stars += 26;
for (let i=0;i<3;i++) assert.equal(drawSticker(legacy,()=>0).count,i+3);
assert.equal(drawSticker(legacy),null);
const distribution = [0,0,0];
for (let i=0;i<100;i++) {
  const state = migrateStars(0);
  state.stars = 10;
  const result = drawSticker(state,()=>i/100);
  distribution[tiers.indexOf(result.tier)]++;
  assert.equal(available(state),0);
}
assert.deepEqual(distribution,[75,20,5]);
console.log('30種類、旧シール引き継ぎ、星の消費、重複、排出率を確認');

const { setStickerCount, papers, ownedPapers, setPapers, awardPaper } = require('./math');
const old = {stars:13, counts:{'🐰':1}, placed:[{page:1,icon:'🐰'}]};
assert.equal(available(old),8);
assert.equal(setStickerCount(old,'🐰',0),false);
assert.equal(setStickerCount(old,'🐰',2.5),false);
assert.ok(setStickerCount(old,'🐰',5));
assert.equal(available(old),8);
assert.equal(drawSticker(old),null);
old.stars += 5;
assert.ok(drawSticker(old,()=>0));
assert.ok(setStickerCount(old,'🐰',1));
assert.equal(available(old),3);
assert.equal(old.stars,18);
assert.equal(new Set(papers.map(([name])=>name)).size,30);
assert.deepEqual(ownedPapers(old),[0,1,2]);
for (let i=3;i<30;i++) assert.equal(awardPaper(old),i);
assert.equal(awardPaper(old),-1);
old.backgrounds = {1:3,2:7};
setPapers(old,[7,7,99]);
assert.deepEqual(ownedPapers(old),[0,1,2,7]);
assert.deepEqual(old.backgrounds,{2:7});
assert.equal(old.placed.length,1);
assert.equal(awardPaper(old),3);
console.log('管理者の枚数変更と星の残高、台紙の初期状態・全27回の獲得・取得状況の修正を確認');

const { setStarBalance } = require('./math');
const balanceTest = {stars:12, counts:{'🐰':2}, unlocked:[3]};
for (const value of [-1,0.1,NaN,Infinity,1000000]) {
  assert.equal(setStarBalance(balanceTest,value),false);
  assert.equal(available(balanceTest),2);
}
assert.ok(setStarBalance(balanceTest,0));
assert.equal(balanceTest.stars,10);
assert.equal(drawSticker(balanceTest),null);
assert.ok(setStarBalance(balanceTest,9));
assert.equal(available(balanceTest),9);
assert.equal(balanceTest.counts['🐰'],2);
assert.deepEqual(balanceTest.unlocked,[3]);
assert.equal(drawSticker(balanceTest),null);
assert.equal(available(balanceTest),9);
balanceTest.stars += starsPerAnswer(1);
assert.ok(drawSticker(balanceTest,()=>0));
assert.equal(available(balanceTest),0);
assert.ok(setStarBalance(balanceTest,5));
assert.equal(balanceTest.spent,20);
assert.equal(balanceTest.stars,25);
assert.equal(available(JSON.parse(JSON.stringify(balanceTest))),5);
console.log('星の残高変更、入力制限、旧版からの引き継ぎ、ガチャ消費と保存を確認');

const { adminProblem, stickersToRemove } = require('./math');
for (let i=0;i<500;i++) {
  const {text,answer} = adminProblem();
  assert.match(text,/^[1-9] [×÷] [1-9] [＋−] [1-9] ＝$/);
  const [a,op,b,sign,c] = text.split(' ');
  if (op === '÷') assert.equal(a % b,0);
  const first = op === '×' ? a * b : a / b;
  assert.equal(answer,sign === '＋' ? first + Number(c) : first - c);
  assert.ok(answer>0 && answer<100);
}
const album = {stars:40, counts:{'🐰':5,'🐱':1}, placed:[
  {icon:'🐰',page:1}, {icon:'🐱',page:1}, {icon:'🐰',page:2}, {icon:'🐰',page:1}
]};
const original = album.placed.slice();
assert.ok(setStickerCount(album,'🐰',3));
assert.deepEqual(album.placed,original);
assert.deepEqual(stickersToRemove(album,'🐰',1),original.slice(2));
assert.equal(setStickerCount(album,'🐰',1),false);
assert.deepEqual(album.placed,original);
assert.ok(setStickerCount(album,'🐰',1,true));
assert.deepEqual(album.placed,original.slice(0,2));
assert.ok(setStickerCount(album,'🐰',0,true));
assert.deepEqual(album.placed,[original[1]]);
assert.equal(available(album),10);
console.log('管理者問題500問、手持ち優先の減算、確認前の保護、同じ種類の新しいシールからの削減を確認');
