const R=require('../rules');
const test=require('node:test');
const assert=require('node:assert/strict');

function valid(s){
  const units=R.live(s);
  assert.equal(new Set(units.map(v=>R.tile(s,v).i)).size,units.length);
  for(const v of units){
    assert.ok(R.tile(s,v).open,v.name+' on blocked terrain');
    assert.ok(v.hp<=v.max&&v.mp>=0&&v.mp<=v.cap);
    assert.ok(v.time>=s.clock);
  }
}
test('maps, placement, traversability and weighted shallows',()=>{
  for(let index=0;index<3;index++){
    const s=R.start(index);
    assert.equal(s.tiles.length,100);valid(s);
    assert.ok(s.tiles.every(t=>t.name&&t.h>0));
    for(const u of s.units)assert.ok(R.paths(s,u).size>1);
  }
  const s=R.start(),a=R.active(s),p=R.paths(s,a);
  assert.equal(p.get(52).cost,4);
  assert.equal(p.has(53),false);
  assert.equal(p.has(72),false);
  assert.equal(p.has(35),false);
  assert.equal(R.move(s,53),undefined);
  assert.equal(R.move(s,45).length,3);
  assert.equal(R.move(s,44),undefined);
  assert.equal(R.undo(s),true);assert.deepEqual(s,R.start());
});
test('facing bonus, reaction damage, saved position, wait time and facing lock',()=>{
  const s=R.start(),a=R.active(s),b=s.units[5];R.move(s,45);
  const front=R.predict(s,a,b);assert.equal(front.counter,10);
  b.dir=2;const side=R.predict(s,a,b);
  b.dir=3;const back=R.predict(s,a,b);
  assert.ok(back.value>side.value&&side.value>front.value);
  assert.equal(back.counter,0);
  b.dir=1;assert.deepEqual(R.act(s,b.i),front);
  assert.equal(b.hp,b.max-front.value);assert.equal(a.hp,a.max-front.counter);
  assert.equal(R.undo(s),undefined);assert.equal(R.act(s,b.i),undefined);
  const loaded=JSON.parse(JSON.stringify(s));
  R.finish(s,3);R.finish(loaded,3);
  assert.deepEqual(s,loaded);assert.equal(a.time,104);assert.equal(R.active(s),b);
});
test('death by counter advances once and cannot consume the next turn',()=>{
  const s=R.start();R.move(s,45);s.units[0].hp=1;R.act(s,5);
  assert.equal(s.turn,2);assert.equal(s.acted,false);assert.equal(s.origin,null);assert.equal(R.active(s).i,5);
});
test('guard, bonuses and insufficient MP',()=>{
  const s=R.start(),a=R.active(s),b=s.units[5];
  R.move(s,45);a.mp=0;
  assert.equal(R.predict(s,a,b,true),undefined);
  const normal=R.predict(s,b,a).value;R.finish(s,a.dir);
  assert.equal(a.time,81);assert.ok(R.predict(s,b,a).value<normal);
  const q=R.start(2,[1,3]);assert.equal(q.units[0].move,5);assert.equal(q.units[0].regen,5);
});
test('archer high ground and delay, healing and splash damage',()=>{
  const s=R.start(),[a,r,,h,m,b]=s.units;
  r.x=5;r.y=8;assert.equal(R.inRange(s,r,b,false),true);
  r.y=9;assert.equal(R.inRange(s,r,b,false),false);
  r.y=8;r.time=-1;const next=b.time;R.act(s,b.i,true);assert.equal(b.time,next+35);
  const q=R.start();q.units[3].time=-1;q.units[3].hp=3;
  assert.equal(R.act(q,3,true).value,-46);assert.equal(q.units[3].hp,49);
  const z=R.start();z.units[4].time=-1;z.units[4].x=5;z.units[4].y=5;
  z.units[6].x=6;z.units[6].y=3;const spell=R.act(z,5,true);
  assert.equal(spell.hits.length,2);assert.ok(z.units[6].hp<z.units[6].max);
  assert.equal(z.units[4].mp,7);
});
test('armour debuff, forecast, enemy range and MP restrictions',()=>{
  const s=R.start(),a=s.units[2],b=s.units[5];a.time=-1;a.x=5;a.y=4;
  assert.ok(R.threat(s,b).has(45));
  assert.ok(!R.threat(s,b).has(90));
  const p=R.predict(s,a,b,true);assert.equal(p.counter,0);
  R.act(s,b.i,true);assert.equal(R.armour(b),b.def-6);
});
test('beacon and elimination',()=>{
  const s=R.start(1);Object.assign(R.active(s),{x:6,y:1});R.finish(s,1);assert.equal(s.outcome,'win');
  const q=R.start();q.units.slice(1,5).forEach(u=>u.hp=0);q.units[0].hp=1;
  R.move(q,45);R.act(q,5);assert.equal(q.outcome,'loss');
});
for(const [stage,perks] of [[0,[]],[1,[0]],[1,[1]],[2,[0,2]],[2,[0,3]],[2,[1,2]],[2,[1,3]]]){
  test('complete chapter '+(stage+1)+' with emblems '+perks.join(','),()=>{
    const s=R.start(stage,perks);
    while(!s.outcome&&s.turn<150){
      valid(s);const u=R.active(s),plan=R.plan(s);
      if(plan.i!==R.tile(s,u).i)assert.ok(R.move(s,plan.i));
      if(plan.target!=null)assert.ok(R.act(s,plan.target,plan.skill));
      if(!s.outcome&&u.hp)R.finish(s,plan.dir);
    }
    assert.equal(s.outcome,'win');valid(s);
  });
}
