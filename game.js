'use strict';
const $=id=>document.getElementById(id), R=Rules, board=$('board'), field=new Field(board);
const KEY='sorei.tactics.v1';
let sound=false,speed=1,storageOK=true,state=R.start(),ui={cursor:null,mode:'move'},noticeTimer;
try{
  const save=JSON.parse(localStorage.getItem(KEY));
  if(save?.state&&save.version===1){state=save.state;sound=save.sound;speed=save.speed}
}catch{storageOK=false}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify({version:1,state,sound,speed}))}
  catch{storageOK=false}
}
const actor=()=>R.active(state), chapter=()=>R.chapters[state.stage];
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const face=u=>'<span class="face" style="background-position:'+(u.face%5*25)+'% '+(u.face<5?0:100)+'%"></span>';
const btn=(action,text,css='choice',off=false)=>'<button data-do="'+action+'" class="'+css+'" '+(off?'disabled':'')+'>'+text+'</button>';
const job=u=>R.jobs[u.face];
const bar=(label,n,m)=>'<span class="bar '+label.toLowerCase()+'"><b>'+label+'</b><i style="--n:'+100*n/m+'%"></i><span>'+n+' / '+m+'</span></span>';
const heading=u=>'<span class="stats"><em>Lv. '+u.lv+'</em><strong>'+u.name+'</strong><small>'+job(u).job+'</small>'+
  bar('HP',u.hp,u.max)+bar('MP',u.mp,u.cap)+'<span class="tiny">移動 '+u.move+'　跳躍 '+job(u).jump+'　射程 '+job(u).range+'</span></span>';
const show=(msg,ms=1500)=>{
  clearTimeout(noticeTimer);$('notice').textContent=msg;noticeTimer=setTimeout(()=>$('notice').textContent='',ms);
};
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms/speed));
const busy=()=>['busy','enemy'].includes(ui.mode);
let audioCtx;
function playAudio(){
  const a=$('bgm');a.volume=.37;
  if(sound){
    if(a.paused)a.play().catch(()=>{});
    if(!audioCtx&&window.AudioContext)audioCtx=new AudioContext();
    if(audioCtx?.state==='suspended')audioCtx.resume().catch(()=>{});
  }else a.pause();
}
// Short nonmusical interface, footstep and impact sounds.
function fx(type){
  if(!sound||!audioCtx)return;
  const c=audioCtx,t=c.currentTime,o=c.createOscillator(),v=c.createGain();
  const [freq,end,len,amp]=({hit:[177,36,.21,.16],step:[148,65,.075,.055],click:[920,590,.062,.04],magic:[290,1120,.32,.06]})[type];
  o.type=type==='hit'?'sawtooth':'triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
  v.gain.setValueAtTime(amp,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);
  o.connect(v);v.connect(c.destination);o.start(t);o.stop(t+len);
}
function tools(){
  $('music').innerHTML=icon(sound?'sound':'mute');$('music').setAttribute('aria-label',sound?'音を消す':'音を出す');
  $('speed').textContent='×'+speed;$('speed').setAttribute('aria-label','演出速度 '+speed+'倍');
}
function update(){
  const u=actor(),c=chapter(),m=ui.mode;
  tools();
  $('chapter').textContent='第'+['一','二','三'][state.stage]+'章　 ⋄　 第'+state.turn+'手';
  $('title').textContent=c.title;document.title='蒼嶺戦記 ─ '+c.title;
  $('goal').innerHTML=icon('flag')+c.goal;
  $('queue').innerHTML=R.order(state).slice(0,8).map((v,i)=>{
    const wt=v.time-state.clock;
    return '<button class="portrait" data-do="info'+v.i+'" style="--side:'+(v.team?'#f15853':'#44beff')+'" title="'+
      (i+1)+'番　'+v.name+'　'+job(v).job+'　残りWT '+wt+'" aria-label="'+v.name+'の情報">'+face(v)+'<small>'+(i?'WT '+wt:'行動中')+'</small></button>';
  }).join('');
  $('card').innerHTML=face(u)+heading(u);
  const cmd=(key,label,img,num,selected,off=false,sub=false)=>btn(key,icon(img)+label+'<kbd>'+num+'</kbd>',(selected?'selected ':'')+(sub?'sub':''),off);
  let commands='',hint='';
  ui.targets=[];
  ui.paths=m==='move'?R.paths(state,u):null;
  if(m==='danger'){
    hint='<b>'+state.units[ui.inspect].name+'</b>　移動後に狙えるマス';
    commands=cmd('cancel','戻る','back','X',true);
  }else if(busy()){
    hint=u.team?'<b>敵の手番</b>　'+u.name+'　'+(ui.enemyText||'行動中'):'<b>'+u.name+'</b>　行動中';
  }else if(m==='face'){
    hint='矢印で向きを選択　<b>Z</b> 決定';
    commands=cmd('finish',state.acted?'向き決定':'防御待機','guard','Z',true)+(!state.acted?cmd('cancel','戻る','back','X',false):'');
  }else if(m==='forecast'){
    hint='<b>もう一度対象を選んで確定</b>';
    commands=cmd('confirm',ui.skill?job(u).skill:'攻撃する',ui.skill?'skill':'sword','Z',true,false,true)+cmd('cancel','戻る','back','X',false);
    ui.targets=[R.tile(state,state.units[ui.target]).i];
  }else{
    const moved=!!state.origin;
    commands=cmd(moved?'undo':'move',moved?'移動取消':'移動',moved?'back':'walk','1',m==='move')+
      cmd('attack','攻撃','sword','2',m==='attack')+
      cmd('skill','特技','skill','3',m==='skill',u.mp<job(u).cost)+
      cmd('wait','待機','guard','4',false);
    hint=m==='move'?'<b>青いマス</b>を選んで移動':m==='action'?'<b>敵を選んで攻撃</b>　または特技・待機':'';
    if(m==='skill'||m==='attack'){
      const skill=m==='skill';
      ui.targets=R.live(state).filter(v=>R.predict(state,u,v,skill)).map(v=>R.tile(state,v).i);
      hint='<b>'+(skill?job(u).skill:'攻撃')+'</b>　'+(ui.targets.length?(skill&&job(u).type==='heal'?'味方':'敵')+'を選択':'対象なし')+'　X 戻る';
      if(skill)commands=commands.replace('特技','特技 '+job(u).cost);
    }
  }
  $('commands').innerHTML=commands;$('cue').innerHTML=hint;detail();
}
function detail(){
  const d=$('detail'),u=actor(),m=ui.mode,j=job(u);
  const t=state.tiles[ui.cursor],v=t&&R.at(state,t);
  let text='';
  if(m==='danger'){
    text='今の配置とMPで通常攻撃・特技を直接当てられる範囲です。範囲魔法の巻き込みは含みません。';
  }else if(m==='forecast'){
    const b=state.units[ui.target],p=R.predict(state,u,b,ui.skill);
    if(!p){mode(state.origin?'action':'move');return}
    text='<b>'+p.name+'</b>　'+p.side+(p.skill?'　MP −'+j.cost:'')+'<br>'+
      p.hits.map(h=>{
        const a=state.units[h.id];return '<strong>'+a.name+' <span class="'+(h.value<0?'green':'red')+'">'+(h.value<0?'+':'−')+Math.abs(h.value)+'</span></strong>'+
          '<br>HP '+a.hp+' → '+Math.max(0,a.hp-h.value);
      }).join('<br>')+(p.effect==='heal'?'':'<br>反撃 '+(p.counter?'−'+p.counter:'なし'))+
      (p.effect==='slow'?'<br>次の行動＋35WT':p.effect==='break'?'<br>防御低下':'');
  }else if(m==='face'){
    text='<b>'+(state.acted?'向き決定':'防御待機')+'</b>　次回 '+R.delay(u,state.origin?.cost||0,state.acted)+' WT<br>'+
      (state.acted?'背後からの攻撃に注意':'次の手番まで被害を30%軽減');
  }else if(!busy()){
    if(m==='skill')text='<b>'+j.skill+'</b>　消費 '+j.cost+' MP<br>'+j.desc;
    if(t){
      const cost=ui.paths?.get(t.i)?.cost;
      if(text)text+='<br>';
      text+='<b>'+t.name+'</b>　高さ '+t.h+(cost?'　移動 '+cost:'')+(!t.open?'　進入不可':'');
      if(v&&v!==u){
        text+='<br><strong>'+v.name+'</strong>　'+job(v).job+'<br>HP '+v.hp+' / '+v.max+'　防御 '+R.armour(v);
        const p=R.predict(state,u,v,m==='skill');
        if(p)text+='<br>'+p.side+'　'+(p.value<0?'回復 ':'被害 ')+Math.abs(p.value)+'　反撃 '+p.counter;
      }
    }
  }
  d.className=m==='move'||m==='action'?'passive':'';d.hidden=!text;d.innerHTML=text;
}
function mode(m,cursor=null){
  ui.mode=m;ui.cursor=cursor;ui.route=null;ui.enemyText='';update();
}
function cursor(i){
  if(ui.mode==='forecast'||busy()||ui.mode==='face')return;
  ui.cursor=i;
  ui.route=ui.paths?.get(i)?.steps;
  detail();
}
function dialog(title,content,close='閉じる'){
  $('dialog').innerHTML='<h2>'+title+'</h2>'+content+(close?btn('close',close,'close'):'');
  if(!$('dialog').open)$('dialog').showModal();
}
function info(u){
  const j=job(u),t=R.tile(state,u);
  dialog((u.team?'赤鷹軍':'遊撃隊')+'　'+u.name,'<div class="row">'+face(u)+heading(u)+'</div>'+
    '<p>攻撃 '+u.atk+'　防御 '+R.armour(u)+'　残り '+(u.time-state.clock)+' WT<br>移動 '+u.move+'　跳躍 '+j.jump+'　射程 '+j.range+'　高さ '+t.h+
    (u.guard?'<br>防御中　被害30%軽減':'')+(u.broken?'<br>防御低下中':'')+'</p><b>'+j.skill+'　MP '+j.cost+'　射程 '+j.reach+'</b><p>'+j.desc+'</p>'+
    btn('find'+u.i,'戦場で位置を確認')+
    (u.team&&!['face','forecast'].includes(ui.mode)?btn('danger'+u.i,'移動後の攻撃範囲を見る'):''));
}
function mission(){
  dialog('第'+['一','二','三'][state.stage]+'章　'+chapter().title,'<p>'+chapter().intro+'</p><b>勝利条件</b><p>'+chapter().goal+
    '</p><b>敗北条件</b><p>遊撃隊の全滅</p><b>獲得した紋章</b><p>'+(state.perks.map(i=>R.upgrades[i].join('　')).join('\n')||'なし')+'</p>');
}
function help(){
  dialog('遊び方','<p><b>青が味方、赤が敵です。</b> 金の矢印が今動く兵士、王冠が討伐目標です。上の顔は行動順です。HPが0になるとこの戦闘から離脱します。顔を押すと能力を確認できます。</p>'+
    '<p><b>① 移動</b>　青いマスを選択。浅瀬は移動力を2、ほかは1消費。跳躍を超える段差は通れません。移動せず攻撃することもできます。</p>'+
    '<p><b>② 攻撃・特技</b>　対象を選び、予測を見てもう一度押すと実行。届かない敵を押すと能力を表示します。攻撃前は移動取消が可能。MPは自分の手番ごとに基本2回復します。</p>'+
    '<p><b>③ 向き・待機</b>　足元の矢印を押すと手番終了。側面攻撃は威力＋15%、背後は＋35%。隣接通常攻撃には反撃があります。背後からの攻撃と特技には反撃できません。攻撃せず待機すると次の手番まで被害を30%軽減します。</p>'+
    '<p><b>高低差</b>　高い側が1段につき攻撃＋2、低い側は−2。上限は3段。弓は高所で射程＋1。近接武器は高さの差が1以内なら届きます。</p>'+
    '<p><b>WT</b>　次の手番までの待ち時間です。移動力1消費で＋4、攻撃か特技で＋23。待機は次の手番が早く回ります。</p>'+
    '<p><b>操作</b>　マップをドラッグして移動。Q・Eで回転、ホイールで拡大縮小、Rで全体表示。矢印キーでマスや向きを選び、Zで決定、Xまたは右クリックで戻ります。1〜4はコマンドに対応します。スマホでは画面のボタンを使えます。</p>');
}
function menu(){
  dialog('蒼嶺戦記','<p>'+chapter().title+'　／　第'+state.turn+'手<br>'+(storageOK?'このブラウザに自動保存中':'保存先を使えません。画面を閉じると進行が失われます。')+'</p>'+
    btn('mission','作戦と勝利条件')+btn('all','全員の行動順・能力')+btn('log','戦闘記録')+
    btn('help','操作と戦闘ルール')+btn('retry','この章をやり直す')+btn('restart','第1章から始める'),'戦場に戻る');
}
function result(){
  if(state.outcome==='loss'){
    dialog('敗北　遊撃隊全滅','<p>第'+state.turn+'手で敗北しました。高所からの射撃と、神官の回復を活用しましょう。</p>'+btn('again','同じ章に再挑戦')+btn('restart','第1章から始める'),'');return;
  }
  const next=state.stage+1,done=next===3;
  const perks=R.upgrades.map(([name,desc],i)=>Math.floor(i/2)===state.stage?btn('next'+i,name+' <small>'+desc+'</small>'):'').join('');
  dialog(done?'全章クリア　蒼嶺戦記':'勝利　'+chapter().title,
    '<b>第'+state.turn+'手　戦闘可能な味方 '+R.live(state).filter(u=>!u.team).length+' / 5</b><p>'+chapter().end+'</p>'+
    (done?btn('restart','新しく第1章から遊ぶ')+btn('again','最終章に再挑戦'):'<b>全員が回復してレベルアップ</b><p>紋章を一つ選んで次の戦場「'+R.chapters[next].title+'」へ進みます。</p>'+perks),'');
}
function begin(s){
  $('dialog').close();field.reset();field.rotation=0;field.effects=[];state=s;ui={};save();turn();
}
function turn(){
  save();
  if(state.outcome){mode('over');result();return}
  const a=actor();field.view();
  field.focus(R.tile(state,a));
  if(a.team){enemy();return}
  if(state.acted)chooseDir();
  else mode(state.origin?'action':'move');
}
function chooseDir(){
  ui.dir=actor().dir;mode('face');field.focus(R.tile(state,actor()));
}
function finish(dir){
  if(ui.mode!=='face')return;
  R.finish(state,dir);turn();
}
async function walk(i){
  const a=actor(),from=R.tile(state,a),steps=R.move(state,i);
  if(!steps)return false;
  let prev=from;
  for(const to of steps){
    const t=state.tiles[to],start=performance.now();
    fx('step');
    await new Promise(resolve=>{
      const step=now=>{
        const k=Math.max(0,Math.min(1,(now-start)*speed/135)),p=field.point(prev),q=field.point(t);
        ui.anim={id:a.i,dir:R.facing(prev,t),step:k,p:{x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k}};
        if(k>=1)resolve();else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    prev=t;
  }
  ui.anim=null;return true;
}
async function strike(id,skill){
  const a=actor(),b=state.units[id],p=R.predict(state,a,b,skill);
  if(!p)return;
  const t=R.tile(state,a),target=R.tile(state,b);
  if(field.zoom>1)field.focus(target);
  const duration=R.dist(a,b)>1?410:255;
  const start=performance.now(),dir=a===b?a.dir:R.facing(a,b);
  await new Promise(resolve=>{
    function frame(now){
      const k=Math.max(0,Math.min(1,(now-start)*speed/duration)),q=field.point(t),v=field.point(target);
      const f=Math.sin(Math.PI*k)*.42/Math.max(1,R.dist(a,b));
      ui.anim={id:a.i,dir,step:k,projectile:{t,target,face:a.face,skill},p:{x:q.x+(v.x-q.x)*f,y:q.y+(v.y-q.y)*f}};
      if(k>=1)resolve();else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
  ui.anim=null;
  const hit=R.act(state,id,skill);if(!hit)return;
  if(a.hp)update();
  const time=performance.now();ui.flash={id,time};
  fx(skill?'magic':'hit');
  for(const h of hit.hits)field.effects.push({time,tile:R.tile(state,state.units[h.id]),label:(h.value<0?'+':'−')+Math.abs(h.value),
    colour:h.value<0?'#88ffb4':skill?'#ffcc62':'#fff8dc',slash:h.value>0&&!([1,3,4,6,8].includes(a.face))});
  if(hit.counter)field.effects.push({time:time+190,tile:t,label:'反撃 −'+hit.counter,colour:'#ffb48a'});
  if(!a.team)save();
  await pause(620);
}
async function enemy(){
  const a=actor(),p=R.plan(state);
  mode('enemy');await pause(460);
  await walk(p.i);
  if(p.target!=null){
    ui.enemyText=(p.skill?job(a).skill:'攻撃')+' → '+state.units[p.target].name;update();
    await pause(380);await strike(p.target,p.skill);
  }else await pause(240);
  if(a.hp&&!state.outcome)R.finish(state,p.dir);
  turn();
}
async function confirm(){
  if(ui.mode!=='forecast')return;
  const a=actor();mode('busy');await strike(ui.target,ui.skill);
  if(state.outcome||!a.hp)turn();else chooseDir();
}
function cancel(){
  if(busy()||state.outcome)return;
  if(ui.mode==='danger')mode(state.origin?'action':'move');
  else if(ui.mode==='forecast')mode(ui.prev,ui.targetTile);
  else if(ui.mode==='face'&&state.acted)show('攻撃済みです。向きを決定してください');
  else if(['attack','skill','face'].includes(ui.mode))mode(state.origin?'action':'move');
  else if(R.undo(state)){save();mode('move')}
  else mode('move');
}
async function select(i){
  if(busy()||state.outcome||i==null)return;
  const t=state.tiles[i],u=actor(),b=R.at(state,t),skill=ui.mode==='skill';
  if(ui.mode==='danger'){cancel();return}
  if(ui.mode==='face'){if(t===R.tile(state,u))finish(ui.dir);return}
  if(ui.mode==='forecast'){if(b?.i===ui.target)confirm();else cancel();return}
  if(b&&R.predict(state,u,b,skill)){
    ui.prev=ui.mode;ui.target=b.i;ui.targetTile=i;ui.skill=skill;mode('forecast',i);return;
  }
  if(b){
    if(skill&&job(u).type==='heal'&&b.team===u.team)show(b.hp===b.max?'HPは満タンです':'回復の射程外です');
    else info(b);
    return;
  }
  if(ui.paths?.has(i)){
    mode('busy');await walk(i);save();mode('action');return;
  }
  if(!t.open)show(t.name+'には入れません');
  else if(state.origin)show('移動先の変更は「移動取消」から');
  else if(ui.mode==='move')show('移動範囲外です');
  else show('対象の兵士を選んでください');
}
function command(key){
  const c=Number(key.match(/\d+$/)?.[0]);
  if(key==='sound'){sound=!sound;playAudio();tools();if(!busy())save();return}
  if(key==='speed'){speed=speed===1?2:speed===2?4:1;tools();if(!busy())save();return}
  if(['reset','plus','minus','left','right'].includes(key)){
    if(key==='reset')field.reset();
    if(key==='plus'||key==='minus')field.zoom=Math.min(2.4,Math.max(.7,field.zoom*(key==='plus'?1.2:1/1.2)));
    if(['left','right'].includes(key))field.rotation=(field.rotation+(key==='left'?3:1))%4;
    field.view();
    if(ui.mode==='face'||key==='left'||key==='right')field.focus(R.tile(state,actor()));
    return;
  }
  if(busy()){show('行動が終わるまでお待ちください',700);return}
  if(key==='close'){$('dialog').close();if(state.outcome)result();return}
  if(key==='again'){begin(R.start(state.stage,state.perks));return}
  if(key==='new'){begin(R.start());return}
  if(key.startsWith('next')&&state.outcome==='win'){begin(R.start(state.stage+1,state.perks.concat(c)));mission();return}
  if(key==='restart'||key==='retry'){
    const reset=key==='restart';
    dialog(reset?'第1章から始めますか？':'この章をやり直しますか？','<p>'+(reset?'進行と獲得した紋章をリセットします。':'現在の章を最初からやり直します。獲得済みの紋章は残ります。')+'</p>'+
      btn(reset?'new':'again',reset?'第1章から始める':'やり直す'),'やめる');return;
  }
  if(state.outcome)return;
  if(key==='menu'){menu();return}
  if(key==='help'){help();return}
  if(key==='mission'){mission();return}
  if(key==='log'){dialog('戦闘記録','<div class="log">'+(state.log.join('<br>')||'まだ記録はありません。')+'</div>');return}
  if(key==='all'){dialog('行動順',R.order(state).map(v=>btn('info'+v.i,'<span class="'+(v.team?'red':'green')+'">'+v.name+'</span>　'+job(v).job+' <small>WT '+(v.time-state.clock)+'</small>')).join(''));return}
  if(key==='current'){info(actor());return}
  if(key.startsWith('info')){info(state.units[c]);return}
  if(key.startsWith('danger')){
    $('dialog').close();const enemy=state.units[c];
    ui.danger=R.threat(state,enemy);ui.inspect=c;field.focus(R.tile(state,enemy));mode('danger',R.tile(state,enemy).i);return;
  }
  if(key.startsWith('find')){
    $('dialog').close();const t=R.tile(state,state.units[c]);field.focus(t);cursor(t.i);
    field.effects.push({time:performance.now(),tile:t,label:state.units[c].name,colour:'#ffea85'});return;
  }
  if(key==='cancel'){cancel();return}
  if(key==='confirm'){confirm();return}
  if(key==='finish'){finish(ui.dir);return}
  if(['face','forecast','danger'].includes(ui.mode))return;
  if(key==='undo'||(key==='move'&&state.origin)){R.undo(state);save();mode('move');return}
  if(key==='wait'){chooseDir();return}
  if(key==='skill'&&actor().mp<job(actor()).cost){show('MPが足りません');return}
  if(['move','attack','skill'].includes(key)){
    if(key===ui.mode&&key!=='move'){cancel();return}
    mode(key);
    if(key!=='move'&&ui.targets.length)cursor(ui.targets[0]);
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]');
  if(!el)return;
  playAudio();fx('click');command(el.dataset.do);
});
$('dialog').addEventListener('cancel',e=>{e.preventDefault();command('close')});
let drag;
board.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return;
  board.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,moved:false};playAudio();
});
board.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return;
  const x=e.clientX,y=e.clientY;
  if(drag){
    if(Math.hypot(x-drag.x,y-drag.y)>6)drag.moved=true;
    if(drag.moved){field.pan(x-drag.x,y-drag.y);drag={x,y,moved:true};return}
  }
  const hit=field.hit(state,x,y);
  if(hit.dir!=null)ui.dir=hit.dir;
  cursor(hit.i);
});
board.addEventListener('pointerup',e=>{
  if(!drag||!e.isPrimary)return;
  const moved=drag.moved;drag=null;if(moved||busy())return;
  const hit=field.hit(state,e.clientX,e.clientY);
  fx('click');
  if(hit.dir!=null)finish(hit.dir);else select(hit.i);
});
board.addEventListener('pointercancel',()=>drag=null);
board.addEventListener('pointerleave',()=>cursor(null));
board.addEventListener('contextmenu',e=>{e.preventDefault();cancel()});
board.addEventListener('wheel',e=>{e.preventDefault();command(e.deltaY<0?'plus':'minus')},{passive:false});
document.addEventListener('keydown',e=>{
  if($('dialog').open||e.altKey||e.metaKey||e.ctrlKey)return;
  const k=e.key.toLowerCase();
  if(k==='enter'&&document.activeElement?.tagName==='BUTTON')return;
  const keys={'1':'move','2':'attack','3':'skill','4':'wait',q:'left',e:'right',r:'reset',x:'cancel',escape:'cancel',m:'menu','?':'help'};
  const d=['arrowright','arrowdown','arrowleft','arrowup'].indexOf(k);
  if(d<0&&!keys[k]&&!['z','enter'].includes(k))return;
  e.preventDefault();if(busy()||(e.repeat&&d<0))return;playAudio();
  if(keys[k]){command(keys[k]);return}
  if(d<0){
    if(ui.mode==='face')finish(ui.dir);
    else if(ui.mode==='forecast')confirm();
    else if(ui.cursor!=null)select(ui.cursor);else cursor(R.tile(state,actor()).i);
  }else{
    const dir=(d+4-field.rotation)%4;
    if(ui.mode==='face'){ui.dir=dir;return}
    const t=state.tiles[ui.cursor]||R.tile(state,actor()),[dx,dy]=R.dirs[dir];
    const next=state.tiles[R.id(t.x+dx,t.y+dy)];
    if(next&&R.dist(t,next)===1){cursor(next.i);field.focus(next)}
  }
});
function draw(now){field.render(state,ui,now);requestAnimationFrame(draw)}
turn();draw(performance.now());
if(!storageOK)show('自動保存を使えません。ブラウザの保存設定を確認してください',4500);
