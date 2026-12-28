// Battle rules are independent from animation, input and the browser.
const Rules = (() => {
  const jobs = [
    // job, hp, attack, armour, delay, move, jump, range, technique, MP, reach, type, power, effect
    ['剣士',96,33,10,69,4,2,1,'疾風斬',5,2,'strike',13,'2マス先まで届く強斬。'],
    ['弓兵',72,29,6,64,4,2,4,'縫い射ち',5,5,'slow',4,'次の行動を35WT遅らせる。高所で射程＋1。'],
    ['重騎士',122,33,16,88,3,1,1,'盾砕き',6,1,'break',7,'この戦闘中、対象の防御を6下げる。重複なし。'],
    ['神官',76,23,7,75,4,2,2,'癒しの光',4,4,'heal',46,'自分か味方のHPを最大46回復。'],
    ['魔術師',69,31,5,78,3,2,3,'星炎',7,3,'blast',8,'防御を半減して攻撃。隣接する敵にも半分の威力。'],
    ['剣兵',75,27,8,76,3,1,1,'強撃',6,1,'strike',6,'隣接する相手に強い一撃。'],
    ['狙撃兵',60,24,5,71,3,2,4,'狙い射ち',6,4,'strike',4,'高所で射程＋1。'],
    ['衛士長',108,31,13,86,3,1,1,'鉄槌',6,1,'slow',3,'次の行動を35WT遅らせる。'],
    ['呪術師',67,27,6,80,3,2,3,'爆炎',7,3,'blast',4,'防御を半減して攻撃。隣接する敵にも半分の威力。'],
    ['将軍',154,36,15,75,4,2,1,'烈風斬',5,2,'strike',8,'2マス先まで届く強斬。']
  ].map(([job,hp,atk,def,wt,move,jump,range,skill,cost,reach,type,bonus,desc]) =>
    ({job,hp,atk,def,wt,move,jump,range,skill,cost,reach,type,bonus,desc}));
  const chapters = [
    {
      title:'風鳴りの古橋', goal:'衛士長ガルドを倒す', boss:'ガルド',
      intro:'北の砦が陥落した。谷へ逃げてきた人々を対岸へ渡すには、赤鷹軍が封鎖した古橋を取り戻さなければならない。',
      end:'橋を奪い返すと、荷車の列が一斉に動き出した。最後の一台が橋を渡る頃、山の上から伝令が駆け下りてきた。\n「峠にも敵が。今夜の避難船を呼ぶ火が、まだ上がりません！」',
      heights:['3444555444','2333444443','1222333332','1112222111','1111221111','1111221111','1222222111','2233322211','2333333222','3444433222'],
      tiles:  ['T...H..F.Y','.t..ppp..T','...ppp....','..ppppp.t.','~==~bb~==~','~==~bb~==~','...ppp...T','T..ppp..t.','..ppp...T.','YBp..t...Y'],
      allies:[[4,6],[2,7],[6,7],[3,9],[5,8]],
      enemies:[[5,5,3,'ベルト'],[6,7,2,'ロウ'],[7,6,1,'ガルド'],[5,2,3,'ハンス'],[6,3,1,'リグ']]
    },
    {
      title:'断崖の烽火台', goal:'烽火台で行動終了、または敵全滅',
      intro:'渓谷の船頭たちは、烽火を合図に船を出す。赤鷹軍の守備隊を突破して、高台の火床に火を入れよう。',
      end:'谷を見下ろす岩棚に火がともった。川面に船の明かりが一つ、二つと増えていく。\nそのとき、城壁の上で鎖が鳴った。将軍ゼルクが水門を閉じようとしている。',
      heights:['3345566655','3345566655','2344556554','1233455443','1223344333','1112333222','1122232221','2221222111','3332222111','3433221111'],
      tiles:  ['t.T.H..FTY','...pppLppH','.t.pH.pp..','..pp...p.t','T.p..t.pp.','..p...pp..','..ppppp.T.','T..pp..t..','.B.p....T.','Y.....T..Y'],
      allies:[[3,7],[1,6],[5,7],[4,9],[2,8]],
      enemies:[[5,3,4,'エド'],[6,7,3,'リタ'],[8,3,1,'リーザ'],[7,5,2,'ドラン'],[5,7,5,'ルド'],[6,2,2,'ダン']]
    },
    {
      title:'白鷹の城門', goal:'将軍ゼルクを倒す', boss:'ゼルク',
      intro:'水門の巻き上げ機を守る将軍を倒し、避難船の航路を開け。城壁の狙撃兵を射程に入れるには、左右の坂道を使おう。',
      end:'ゼルクの剣が石畳に落ちた。セナは巻き上げ機の爪を蹴り込んだ。水門が止まり、その下を最後の一隻が滑り抜ける。\n甲板で誰かが青い布を振っていた。セナも剣を納め、橋から持ってきた小さな旗を振り返した。',
      heights:['5555555555','5555555555','5544444455','4433333344','3332222333','2222222222','1112222111','1112222111','1222222221','2233223322'],
      tiles:  ['HFppHHppFH','HppppppppH','pppppppppp','ppHHppHHpp','pp..pp..pp','.pppppppp.','~bb~bb~bb~','~bb~bb~bb~','.pppppppp.','TB..pp..BT'],
      allies:[[4,8],[2,8],[7,8],[4,9],[6,9]],
      enemies:[[9,5,1,'ゼルク'],[6,1,2,'セラ'],[6,8,2,'ウル'],[5,4,5,'クロイ'],[7,7,5,'ルーカス'],[8,5,3,'ユディ']]
    }
  ];
  const terrain={'.':'草原',p:'石畳',b:'橋',T:'樹木',t:'岩',Y:'塔',H:'城壁',F:'敵旗',B:'軍旗','~':'深水','=':'浅瀬',L:'烽火台'};
  const upgrades=[['鋼の紋章','全員の防御＋3'],['翼の紋章','全員の移動＋1'],['焔の紋章','全員の攻撃＋5'],['泉の紋章','毎手番のMP回復＋3、最大MP＋4']];
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
  const id=(x,y)=>x+y*10, dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  function start(stage=0,perks=[]){
    const c=chapters[stage];
    const tiles=c.tiles.flatMap((row,y)=>[...row].map((k,x)=>({x,y,i:id(x,y),k,h:+c.heights[y][x],name:terrain[k],open:'.pb=L'.includes(k)})));
    const units=[...c.allies.map(([x,y],i)=>[i,x,y,['セナ','ロイ','グレン','リネ','イリス'][i]]),...c.enemies].map(([face,x,y,name],i)=>{
      const j=jobs[face], team=+(i>=5), lv=1+stage;
      const has=p=>!team&&perks.includes(p);
      const max=j.hp+stage*(team?7:8), mp=team?8:has(3)?18:14;
      return {i,face,x,y,name,team,lv,hp:max,max,mp,cap:mp,regen:has(3)?5:2,atk:j.atk+stage*3+(has(2)?5:0),
        def:j.def+stage*2+(has(0)?3:0),move:j.move+(has(1)?1:0),dir:team?1:3,time:[0,9,26,36,17,6,22,31,43,49,55,60][i],broken:false,guard:false};
    });
    return {stage,perks,tiles,units,turn:1,clock:0,origin:null,acted:false,outcome:null,log:[]};
  }
  const tile=(s,u)=>s.tiles[id(u.x,u.y)];
  const live=s=>s.units.filter(u=>u.hp>0);
  const at=(s,t)=>s.units.find(u=>u.hp>0&&u.x===t.x&&u.y===t.y);
  const order=s=>live(s).sort((a,b)=>a.time-b.time||a.i-b.i);
  const active=s=>order(s)[0];
  function adjacent(s,t){
    return dirs.map(([dx,dy])=>s.tiles[id(t.x+dx,t.y+dy)]).filter(n=>n&&dist(t,n)===1);
  }
  // Weighted shortest paths: climb only across a legal edge. Allies may be passed.
  function paths(s,u,limit=u.move){
    const start=tile(s,u), found=new Map([[start.i,{cost:0,steps:[]}]]),queue=[start];
    while(queue.length){
      queue.sort((a,b)=>found.get(a.i).cost-found.get(b.i).cost);
      const t=queue.shift(), p=found.get(t.i);
      for(const n of adjacent(s,t)){
        const occ=at(s,n);
        if(!n.open||(occ&&occ.team!==u.team)||Math.abs(n.h-t.h)>jobs[u.face].jump)continue;
        const cost=p.cost+(n.k==='='?2:1);
        if(cost>limit||cost>=(found.get(n.i)?.cost??Infinity))continue;
        found.set(n.i,{cost,steps:p.steps.concat(n.i)});queue.push(n);
      }
    }
    for(const [i] of found)if(i!==start.i&&at(s,s.tiles[i]))found.delete(i);
    return found;
  }
  function move(s,i){
    const u=active(s);
    if(s.outcome||s.acted||s.origin||!u)return;
    const p=paths(s,u).get(i);
    if(!p||!p.cost)return;
    s.origin={x:u.x,y:u.y,dir:u.dir,cost:p.cost};
    const t=s.tiles[i],from=s.tiles[p.steps.at(-2)]||s.origin;
    u.dir=facing(from,t);u.x=t.x;u.y=t.y;
    return p.steps;
  }
  function undo(s){
    if(s.origin&&!s.acted&&!s.outcome){
      const {x,y,dir}=s.origin;Object.assign(active(s),{x,y,dir});s.origin=null;return true;
    }
  }
  function facing(a,b){
    const dx=b.x-a.x,dy=b.y-a.y;
    return Math.abs(dx)>Math.abs(dy)?dx>0?0:2:dy>0?1:3;
  }
  function angle(a,b){
    const [dx,dy]=dirs[b.dir],dot=(a.x-b.x)*dx+(a.y-b.y)*dy;
    return dot===0?1:dot<0?2:0;
  }
  function inRange(s,a,b,skill){
    const j=jobs[a.face],d=dist(a,b),dh=tile(s,a).h-tile(s,b).h;
    const r=(skill?j.reach:j.range)+(+([1,6].includes(a.face)&&dh>0));
    return d<=r && (r>2||[3,4,8].includes(a.face)||Math.abs(dh)<=1);
  }
  const armour=u=>Math.max(0,u.def-(u.broken?6:0));
  function power(s,a,b,skill){
    const j=jobs[a.face],high=Math.max(-3,Math.min(3,tile(s,a).h-tile(s,b).h));
    const base=a.atk+(skill?j.bonus:0)+high*2-armour(b)*(skill&&j.type==='blast'?0.5:1);
    return Math.max(2,Math.round(base*[1,1.15,1.35][angle(a,b)]*(b.guard?0.7:1)));
  }
  function predict(s,a,b,skill=false){
    if(!a||!b||a.hp<=0||b.hp<=0)return;
    const j=jobs[a.face],effect=skill?j.type:'attack',heal=effect==='heal';
    if((a.team===b.team)!==heal||(skill&&a.mp<j.cost)||!inRange(s,a,b,skill))return;
    if(heal&&b.hp===b.max)return;
    const value=heal?-Math.min(j.bonus,b.max-b.hp):power(s,a,b,skill);
    const counter=!skill&&b.hp>value&&dist(a,b)===1&&angle(a,b)!==2&&inRange(s,b,a,false)
      ? Math.ceil(power(s,b,{...a,dir:facing(a,b)},false)*0.55):0;
    const hits=[{id:b.i,value}];
    if(effect==='blast')for(const v of live(s))if(v.team!==a.team&&dist(v,b)===1)hits.push({id:v.i,value:Math.ceil(power(s,a,v,true)/2)});
    return {hits,counter,effect,skill,name:skill?j.skill:'攻撃',side:heal?'回復':['正面','側面','背後'][angle(a,b)],value};
  }
  // Potential targets from any legal stop in the current formation.
  function threat(s,u){
    const cells=new Set(),j=jobs[u.face];
    for(const [i] of paths(s,u)){
      const a={...u,x:s.tiles[i].x,y:s.tiles[i].y};
      for(const t of s.tiles){
        if(t.open&&t.i!==i&&(inRange(s,a,t,false)||
          (j.type!=='heal'&&u.mp>=j.cost&&inRange(s,a,t,true))))cells.add(t.i);
      }
    }
    return cells;
  }
  function check(s){
    const c=chapters[s.stage],units=live(s);
    if(!units.some(u=>!u.team))s.outcome='loss';
    else if(!units.some(u=>u.team&&(!c.boss||c.boss===u.name)))s.outcome='win';
  }
  function act(s,target,skill=false){
    if(s.outcome||s.acted)return;
    const a=active(s),b=s.units[target],p=predict(s,a,b,skill);
    if(!p)return;
    if(a!==b)a.dir=facing(a,b);
    if(skill)a.mp-=jobs[a.face].cost;
    if(p.effect==='break')b.broken=true;
    if(p.effect==='slow')b.time+=35;
    for(const hit of p.hits){
      const v=s.units[hit.id];v.hp=Math.max(0,v.hp-hit.value);
    }
    a.hp=Math.max(0,a.hp-p.counter);
    s.acted=true;
    log(s,a.name+'の'+p.name+' → '+p.hits.map(h=>s.units[h.id].name+' '+(h.value<0?'+':'−')+Math.abs(h.value)).join('、')+(p.counter?'　反撃 −'+p.counter:''));
    check(s);
    // A fatal counter removes the attacker from the queue immediately.
    if(!a.hp&&!s.outcome)advance(s);
    return p;
  }
  function log(s,text){s.log.unshift('第'+s.turn+'手　'+text);s.log.length=Math.min(60,s.log.length)}
  const delay=(u,cost,acted)=>jobs[u.face].wt+(cost*4)+(acted?23:0);
  function advance(s){
    s.turn++;s.origin=null;s.acted=false;
    const next=active(s);
    s.clock=next.time;next.guard=false;next.mp=Math.min(next.cap,next.mp+next.regen);
  }
  function finish(s,dir){
    if(s.outcome||!dirs[dir])return;
    const u=active(s);
    u.dir=dir;u.guard=!s.acted;
    if(u.guard)log(s,u.name+'は防御した');
    if(!u.team&&tile(s,u).k==='L'){s.outcome='win';return}
    u.time+=delay(u,s.origin?.cost||0,s.acted);
    advance(s);
  }
  // Evaluate every reachable origin, including doing nothing. A longer search
  // supplies waypoints around a river or a wall if nobody is in range.
  function plan(s){
    const u=active(s), foes=live(s).filter(v=>v.team!==u.team),options=paths(s,u,Infinity);
    let best={score:-Infinity};
    for(const [i,path] of options){
      const t=s.tiles[i],a={...u,x:t.x,y:t.y};
      const near=foes.slice().sort((b,c)=>dist(a,b)-dist(a,c))[0];
      const face=facing(a,near);
      if(path.cost<=u.move){
        const pos=t.h*1.3-path.cost*0.8-dist(a,near)*0.6;
        if(!u.team&&t.k==='L')return {i,dir:face};
        for(const skill of [false,true])for(const v of live(s)){
          const p=predict(s,a,v,skill);
          if(!p)continue;
          const score=100+pos+p.hits.reduce((sum,h)=>sum+Math.min(Math.abs(h.value),s.units[h.id].hp+10)+(s.units[h.id].hp<=h.value?50:0),0)
            -p.counter-(skill?3:0)+(p.effect==='heal'?-8:0);
          if(score>best.score)best={score,i,target:v.i,skill,dir:face};
        }
      }
      if(best.score>=90)continue;
      if(dist(a,near)===1||path.cost<=u.move){
        const dest=path.steps.filter(n=>options.has(n)&&options.get(n).cost<=u.move).at(-1)??tile(s,u).i;
        const score=dist(a,near)===1?50-path.cost:-10*dist(a,near)-path.cost*0.1;
        if(score>best.score)best={score,i:dest,dir:facing(s.tiles[dest],near)};
      }
    }
    return best;
  }
  return {chapters,jobs,upgrades,dirs,id,dist,start,tile,at,live,order,active,paths,move,undo,facing,angle,inRange,armour,predict,threat,act,finish,delay,plan};
})();
if(typeof module!=='undefined')module.exports=Rules;
