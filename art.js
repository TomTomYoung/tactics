// Integer pixel artwork. Static scenery and poses are cached at their native size.
const Art = (() => {
  let ctx,seed;
  const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
  const pick=a=>a[rand(a.length)];
  const cache=new Map();
  function paint(key,w,h,ox,oy,draw){
    if(cache.has(key))return cache.get(key);
    const c=document.createElement('canvas');c.width=w;c.height=h;
    ctx=c.getContext('2d');ctx.translate(ox,oy);ctx.imageSmoothingEnabled=false;
    draw();cache.set(key,c);return c;
  }
  function box(c,x,y,w=1,h=1){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function line(c,x,y,X,Y,w=1){
    const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
    for(let i=0;i<=n;i++)box(c,x+(X-x)*i/n,y+(Y-y)*i/n,w,w);
  }
  function poly(c,...p){
    const ys=p.filter((v,i)=>i%2);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      let limits=[];
      for(let a=0;a<p.length;a+=2){
        const b=(a+2)%p.length;
        if((p[a+1]<=y)!==(p[b+1]<=y))limits.push(Math.round(p[a]+(p[b]-p[a])*(y-p[a+1])/(p[b+1]-p[a+1])));
      }
      limits.sort((a,b)=>a-b);
      for(let i=1;i<limits.length;i+=2)box(c,limits[i-1],y,limits[i]-limits[i-1]);
    }
  }
  function oval(c,x,y,rx,ry){
    for(let j=-ry;j<=ry;j++){
      const dx=Math.round(rx*Math.sqrt(1-j*j/(ry+.4)**2));box(c,x-dx,y+j,dx*2+1);
    }
  }
  function diamond(c,x,y,r){poly(c,x-r,y,x,y-r/2,x+r,y,x,y+r/2)}
  const ink='#171830',ice='#e8f9ff',gold='#ffc450',snow='#fff8cd';
  function soldier(face,back,frame){
    return paint('u'+face+back+frame,48,56,23,51,()=>{
      const red=face>=5,bow=face===1||face===6,wand=[3,4,8].includes(face),heavy=[2,7,9].includes(face);
      const coat=red?['#65152f','#b12235','#ec383b','#ff965d']:
        face===4?['#361666','#6634b1','#a272fa','#ebceff']:['#11265e','#1649b4','#2986ff','#75dcff'];
      const steel=face===7||face===9?['#222138','#42415a','#716e89','#abb4be']:['#374671','#637ca3','#a9c6df',ice];
      const hair=[
        ['#191950','#172c88','#2959d8','#56adff'],['#632032','#ad4325','#f67a28','#ffd361'],
        ['#352c42','#5d5367','#a09591','#e4e2cf'],['#985126','#e38a30','#ffd75d','#fff5bf'],
        ['#3a1753','#672895','#9d51d2','#eca3ff'],steel,['#4b1f22','#6c3634','#af6345','#d69653'],
        steel,['#766087','#a58ead','#e0d2e0','#ffffff'],['#1e182e','#37273d','#5c4251','#9c6d6a']
      ][face];
      const leg=frame===2?2:0;
      for(const d of [-1,1]){
        const x=d*(4+leg)-3;
        box(ink,x,-9,7,9);box(ink,x,-4,9,4);box('#493140',x+1,-8,5,6);box('#945037',x+1,-4,6,2);
        box(steel[1],x,-8,7,3);box(steel[3],x,-8,4);box(steel[2],x+1,-7,2,2);
      }
      ctx.translate(0,frame===1?1:frame===2?-2:0);
      // Scarf and cloak
      poly(ink,-4,-21,3,-15,-7,-3,-17,-5,-14,-9,-18,-9,-10,-14);
      poly(coat[0],-5,-19,1,-14,-7,-5,-15,-6,-12,-10,-16,-10);
      poly(coat[2],-4,-20,-6,-13,-14,-8,-11,-12,-19,-11,-13,-16);
      line(coat[3],-14,-15,-6,-18);
      const width=heavy?9:7;
      box(ink,-width,-20,width*2+1,12);
      box(coat[0],-width+1,-19,width*2-1,10);
      box(coat[1],-width+2,-18,width,9);
      box(coat[2],-width+2,-16,3,7);
      poly(ink,-6,-12,6,-12,wand?10:8,wand?-2:-5,wand?-10:-8,wand?-2:-5);
      poly(wand&&face===3?ice:coat[1],-5,-12,5,-12,wand?8:6,wand?-3:-6,wand?-8:-6,wand?-3:-6);
      box(gold,-5,wand?-5:-8,11);
      if(!wand&&!bow){
        box(steel[0],-4,-18,11,7);box(steel[2],-3,-17,9,5);
        box(steel[3],-2,-17,4,4);line(steel[1],-4,-16,2,-12);
      }
      box('#47232c',-6,-11,13,2);box(gold,1,-11,3,2);
      if(back){
        poly(ink,-6,-20,6,-20,5,-8,-8,-5,-11,-7);
        poly(coat[1],-5,-19,5,-19,4,-9,-8,-6,-9,-8);
        poly(coat[2],-5,-19,0,-17,-5,-8,-9,-7);
        diamond(gold,0,-13,3);line(snow,0,-16,0,-11);
      }
      if(bow){
        line(ink,-6,-13,-11,-25,3);line('#975335',-5,-14,-10,-25);
        for(let i=0;i<3;i++)line(snow,-10+i*2,-24,-12+i*2,-28-i,2);
      }
      // Weapons
      if(wand){
        line(ink,9,-4,12,-31,3);line('#d87a32',10,-4,13,-30);
        box(gold,10,-26,7,2);box(gold,12,-8,3,2);
        oval(ink,14,-31,5,6);oval(gold,14,-31,4,5);oval('#743826',14,-31,3,4);
        oval(face===3?'#27edac':face===8?'#ff445f':'#c466ff',14,-31,2,3);
        box(ice,13,-33,2,2);box(snow,10,-33,1,4);
      }else if(bow){
        line(ink,10,-27,16,-20,3);line(ink,16,-20,16,-12,3);line(ink,16,-12,10,-4,3);
        line('#b06025',11,-26,17,-19);line(gold,11,-25,16,-19);
        line(gold,17,-19,17,-11);line(gold,17,-11,11,-4);
        line(snow,11,-26,11,-5);box(gold,15,-16,3,5);line(ink,5,-14,21,-14);
        poly(ice,19,-16,24,-14,19,-11);
      }else{
        const X=heavy?17:20;
        poly(ink,7,-13,X-2,-29,X+2,-32,X+2,-25,12,-11);
        poly(steel[2],9,-14,X-1,-28,X+1,-30,X+1,-26,12,-13);
        line(ice,10,-15,X,-28);
        line(ink,6,-19,14,-13,3);line(gold,7,-18,15,-12,2);box(snow,8,-18,3);
        line(ink,6,-9,10,-15,3);line('#c37639',7,-8,11,-14);box(gold,5,-9,3,3);
      }
      box(ink,6,-15,6,6);box(steel[2],7,-14,4,4);box(ice,8,-14,3,2);
      for(let d of [-1,1]){
        const x=d*(heavy?8:6);
        oval(ink,x,-17,heavy?6:4,4);oval(steel[1],x,-17,heavy?5:3,3);
        oval(steel[2],x-1,-18,heavy?4:2,2);box(ice,x-2,-19,4);box(gold,x-3,-15,6);
      }
      if(!bow&&!wand){
        const r=heavy?7:5;
        poly(ink,-8-r,-15,-8,-18,-8+r,-16,-8+r,-7,-8,-3,-8-r,-6);
        poly(gold,-7-r,-14,-8,-17,-9+r,-15,-9+r,-8,-8,-5,-7-r,-7);
        poly(coat[0],-6-r,-13,-8,-15,-10+r,-14,-10+r,-9,-8,-6,-6-r,-8);
        box(coat[2],-6-r,-13,r-2,5);box(snow,-9,-14,2,6);box(snow,-11,-12,6);
      }else{box(ink,-9,-15,6,6);box(steel[2],-8,-14,4,4);box(ice,-8,-14,3,2)}
      box(ink,-8,-22,16,5);box(coat[1],-7,-21,14,4);box(coat[3],-6,-19,6);box(gold,3,-19,3,2);
      // Head
      oval(ink,0,-28,11,11);oval(hair[0],0,-29,10,9);
      if(face===5||face===7){
        if(face===5){
          poly(ink,4,-34,0,-43,-9,-45,-16,-40,-18,-31,-12,-36,-5,-37,-2,-33);
          poly(coat[2],2,-36,-1,-42,-9,-43,-15,-39,-16,-34,-12,-38,-5,-39);
          box(coat[3],-10,-42,8,2);
        }
        oval(steel[1],0,-29,10,9);oval(steel[2],-2,-31,8,6);oval(steel[3],-3,-33,5,3);
        box(ink,-9,-29,20,10);box(steel[1],-8,-28,18,8);box(steel[2],-6,-28,10,7);
        if(!back){
          box(ink,-4,-30,16,5);box('#e43e37',6,-28,3);
          line(gold,-8,-31,3,-29,2);line(snow,-7,-31,2,-30);line(gold,4,-29,10,-32,2);
          if(face===7){box(gold,3,-37,3,17);box(snow,3,-35,1,14)}
          else for(let i=0;i<3;i++)box(steel[0],1+i*3,-24,1,4);
        }else{box(steel[0],-9,-29,19,2);box(gold,-8,-28,15)}
        return;
      }
      oval(hair[1],-1,-30,9,8);oval(hair[2],-2,-32,8,5);
      if(!back){
        box(ink,-4,-31,14,12);box('#cc7757',-4,-30,13,10);box('#ffce91',-2,-29,11,8);
        box('#ffdfad',0,-25,8,5);box('#f5a66d',-5,-25,3,4);
        for(const x of [1,7]){
          box(ice,x-1,-27,3,4);box(ink,x,-27,2,4);box('#344379',x,-24,2);box(ice,x,-27);
          line(hair[0],x-2,-29,x+1,-28);
        }
        if(face===2||face===9||face===6){
          poly(face===6?ink:hair[0],-4,-26,1,-23,6,-23,9,-24,9,-20,5,-17,-3,-20);
          box(face===6?coat[0]:hair[2],1,-22,7,2);box(ink,4,-21,3);
        }
        for(let i=-9;i<=6;i+=4){
          poly(hair[0],i,-33,i+6,-34,i+3,-29,i-1,-26+(i<0?3:0));
          poly(hair[2],i,-35,i+5,-34,i+2,-31,i-1,-29+(i<0?2:0));
        }
      }else{
        oval(hair[1],0,-28,10,8);oval(hair[2],-2,-31,8,6);
        for(let i=-9;i<=3;i+=4)poly(hair[0],i,-25,i+3,-23,i+5,-26,i+2,-18);
      }
      if(face===4||face===8){
        poly(hair[0],-8,-32,-5,-24,-9,-14,-14,-12,-11,-20,-11,-27);
        line(hair[2],-9,-28,-12,-16,2);line(hair[3],-8,-27,-10,-20);
      }
      if(face===3||face===6){
        const hood=face===6?coat:steel;
        poly(ink,-12,-20,-12,-33,-6,-39,4,-40,11,-33,11,-29,4,-33,-2,-29,-5,-21,-6,-16,-14,-15);
        poly(hood[2],-11,-20,-11,-32,-5,-38,4,-39,10,-32,4,-35,-4,-29,-7,-18,-12,-16);
        line(hood[3],-10,-32,-5,-37,2);line(gold,-7,-21,-4,-30,2);line(snow,-4,-30,4,-35);
        if(back)oval(hood[2],0,-28,10,9);
      }else{
        poly(hair[2],-10,-30,-12,-35,-8,-34,-4,-38,1,-39,6,-37,10,-38,8,-34,11,-30,4,-33,-3,-32);
        box(hair[3],-7,-34,4,2);box(hair[3],-3,-35,4);box(hair[3],1,-34,2);box(hair[3],-10,-32,2);
        line(hair[1],-7,-29,-10,-25,2);
      }
    });
  }
  // Rock strata, bevels and masonry follow the same 2:1 axes as the playfield.
  function block(x,y,r,h,light,dark,cap,trim){
    poly(light,x-r,y,x,y+r/2,x,y+r/2+h,x-r,y+h);
    poly(dark,x,y+r/2,x+r,y,x+r,y+h,x,y+r/2+h);
    diamond(cap,x,y,r);
    if(trim){line(trim,x-r,y,x,y+r/2);line(trim,x,y+r/2,x+r,y)}
  }
  function cliff(h,k){
    const stone='pHYb'.includes(k);
    for(const d of [-1,1]){
      const palette=stone?(d===1?['#526079','#606b7b','#6d7782','#546278']:['#948779','#b2a18c','#c2b19b','#a39788']):
        d===1?['#33425b','#495068','#56596a','#5c6074']:['#84695b','#a07d63','#947460','#b8936c'];
      for(let row=0;row<h;row+=8){
        for(let a=0;a<32;){
          const w=Math.min(32-a,stone?(a===0&&row%16?8:16):6+rand(14)),fill=pick(palette);
          for(let j=0;j<w;j++){
            const x=d===1?a+j:-a-j-1, y=16-((a+j)>>1)+row;
            box(d>0?'#313b55':'#584b4c',x,y,1,8);
            if(j!==w-1){
              box(fill,x,y,1,7);
              box('rgba(255,236,185,0.25)',x,y);
              if(!rand(4))box('rgba(46,29,44,0.22)',x,y+2+rand(4),1,2);
            }
          }
          a+=w;
        }
      }
    }
    for(let a=-32;a<32;a++){
      let y=16-((a<0?-a-1:a)>>1);
      box('rgba(21,28,48,0.47)',a,y,1,4+rand(3));
      if(!stone){
        const l=2+rand(6);box(a<0?'#607339':'#2b573c',a,y-1,1,l);
        box(a<0?'#9baa41':'#52763a',a,y-1,1,rand(4));
      }
    }
    if(k==='~'){
      for(let a=-32;a<32;a++){
        let y=16-((a<0?-a-1:a)>>1);
        box(pick(['#4baebd','#3389ad','#437ea1','#76cccf']),a,y,1,h);
        box('#caffee',a,y,1,rand(6));box('#99f2ed',a,y+rand(h),1,rand(16));
      }
    }
    if(!stone&&k!=='~')for(let i=0;i<8;i++){
      const x=rand(56)-28,y=15-Math.floor(Math.abs(x)/2),n=rand(Math.min(45,h));
      for(let a=0;a<n;a+=2){
        box('#314d36',x-1,y+a,2,3);box(pick(['#5d862e','#3b7238','#839f37']),x+rand(5)-3,y+a,2,2);
      }
    }
  }
  function ground(t){
    return paint('g'+t.i+t.k+t.h,64,188,32,16,()=>{
      seed=91+t.i*703;
      cliff(144,t.k);
      const k=t.k;
      if(k==='~'||k==='='){
        const deep=k==='~';diamond(deep?'#167a9f':'#40b7b4',0,0,32);
        diamond(deep?'#218eb5':'#5ac7bf',0,0,30);
        for(let j=0;j<65;j++){
          const x=rand(52)-26,y=Math.round((rand(26)-13)*(1-Math.abs(x)/28));
          box(pick(['#b4f8da88','#15567a55','#78fffc77']),x,y,rand(6)+1,rand(2)+1);
        }
        if(!deep)for(let j=0;j<4;j++){
          let x=rand(32)-16,y=rand(11)-5;oval('#399695',x,y+1,4,2);oval('#aeab89',x,y,4,2);box('#e1ddba',x-2,y-1,4);
        }
      }else if(k==='p'||k==='b'||k==='H'||k==='Y'||k==='L'){
        diamond('#685e57',0,0,32);
        const p=k==='b'?['#b2793c','#c78942','#d7994a','#efac5c']:['#c4b8a4','#e2d7bb','#daceb3','#cec4af','#cfc0a6','#bcb19f'];
        if(k==='b'){
          for(let i=0;i<8;i++){
            const x=14-4*i,y=-9+2*i;
            poly(pick(p),x-14,y-6,x+16,y+9,x+13,y+11,x-17,y-4);
            line('#f3c27e',x-14,y-6,x+15,y+8);
            for(let j=0;j<3;j++){let l=rand(10);line('#784f30aa',x+l-8,y+(l>>1)-2,x+l,y+(l>>1)+2)}
            box('#664434',x-11,y-4,2,2);box('#664434',x+10,y+6,2,2);
          }
        }else for(let i=0;i<3;i++)for(let j=0;j<3;j++){
          const x=(i-j)*10,y=(i+j)*5-10;
          diamond(pick(p),x,y,10);line('#fff4d3aa',x-9,y,x,y-5);
          line('#7d776655',x-9,y+1,x,y+5);
          for(let l=0;l<5;l++)box(pick(['#b29e83','#f7e7c6']),x+rand(10)-5,y+rand(4)-2,2);
        }
      }else{
        diamond('#617931',0,0,32);diamond(pick(['#99bf45','#a6c64b','#aac94d','#a5c046','#94b947']),0,-1,31);
        for(let i=0;i<185;i++){
          const a=rand(29),b=rand(29),x=a-b,y=(a+b)/2-15;
          box(pick(['#749c36','#698c32','#dde873','#cae15c','#bed54e','#8bac3c','#a5bd3a']),x,y,1+rand(4),1+rand(2));
        }
        for(let j=0;j<5;j++){
          let x=rand(40)-20,y=rand(11)-5;
          line('#427733',x,y,x-1,y-2);line('#557a21',x,y,x+2,y-3);box('#f5eb7d',x,y-3,1,3);
          if(!rand(3))box(pick([snow,'#ffd341','#fffceb','#ff9b52']),x+1,y-4,2,2);
        }
      }
    });
  }
  function tree(x,y,h){
    box('#443031',x-3,y-h,7,h);box('#865633',x-2,y-h,3,h);
    for(let i=0;i<3;i++){
      let cx=x+(i===2?0:i===1?6:-6),cy=y-h-(i===2?10:0);
      oval('#15453e',cx,cy+1,11,12);
      for(let j=0;j<95;j++){
        const u=rand(19)-9,v=rand(20)-10;
        if(u*u+v*v>105)continue;
        const q=v+u/2+rand(8);
        oval(q< -5?'#d3dd47':q<1?'#97bc2b':q<6?'#649c29':q<12?'#36762d':'#225836',cx+u,cy+v,1+rand(3),1+rand(2));
      }
    }
  }
  function spire(){
    block(0,-40,18,42,'#cdb99a','#778095','#939394',snow);
    for(let j=0;j<6;j++){
      for(let d of [-1,1]){
        const y=-39+j*7;line('#53495788',0,y+9,18*d,y);line('#ffecc455',0,y+10,18*d,y+1);
        const x=(j%2?5:12);box('#5e546144',d*x,y+9-(x>>1),1,7);
      }
    }
    for(let d of [-1,1]){box('#32334a',d*8-2,-27,4,11);box('#dabd82',d*8-1,-25,1,8)}
    block(0,-46,21,7,'#e7d8b7','#8992a5','#b6a895',snow);
    for(let i=0;i<4;i++){
      let y=-75+i*8,r=6+i*5;
      poly('#233552',-r,y+13,0,y-7,r,y+13,0,y+23);
      poly('#3c75ac',-r,y+11,0,y-7,0,y+20);poly('#244372',0,y-7,r,y+11,0,y+20);
      line('#77bede',-r,y+11,0,y+20);
    }
    box('#5e4037',-1,-93,3,14);box(gold,-1,-93,1,14);diamond(gold,0,-93,4);
  }
  function prop(t,phase=0){
    const k=t.k;if(!'TYtHBFbL'.includes(k))return;
    return paint('p'+k+t.i+phase,84,124,42,101,()=>{
      seed=32541+t.i*4243;
      if(k!=='b')oval('#11293555',5,2,23,8);
      if(k==='Y')spire();
      if(k==='T'){
        tree(-7,0,25+rand(12));tree(10,5,12+rand(10));
        for(let i=0;i<15;i++){const x=rand(33)-16,y=rand(8);box('#417630',x,y,3,3);box('#b7ce3b',x,y,3);if(!rand(3))box(snow,x,y-1,2)}
      }
      if(k==='t'){
        for(let i=0;i<4;i++){
          const x=rand(21)-14,y=-2+i*3,h=7+rand(10);
          poly('#616671',x-9,y,x-6,y-h,x+3,y-h,x+10,y-3,x+6,y+2,x-4,y+3);
          poly('#a29278',x-9,y,x-6,y-h,x+3,y-h,x,y-2,x-4,y+3);
          poly('#e4d3aa',x-6,y-h,x+3,y-h,x+6,y-h+4,x-1,y-h+6,x-8,y-h+4);
        }
      }
      if(k==='H'||k==='L'){
        const h=k==='H'?24:5;
        for(let i=1;i<=h/6;i++)block(0,-i*6,25,6,'#b8ac97','#737788','#9f9289','#ded1b5');
        block(0,-h-4,28,5,'#ded0ae','#777c90','#eedfbe','#fff0cf');
        if(k==='H'){
          for(const [x,y] of [[0,-9],[-18,0],[18,0],[0,9]])block(x,y-39,9,11,'#d5c29c','#7d8294','#f4dfbb',snow);
        }else{
          block(0,-15,12,6,'#704130','#432431','#68463a',gold);
          for(let i=0;i<7;i++)line(pick(['#c08342','#663f21','#a6663c']),rand(12)-6,-17,rand(12)-6,-13,2);
        }
      }
      if(k==='b'){
        for(const d of [-1,1]){
          if((t.x===4&&d===-1)||(t.x===5&&d===1)||(t.x===1&&d===-1)||(t.x===2&&d===1)||(t.x===7&&d===-1)||(t.x===8&&d===1)){
            block(d*16,d*8-9,5,10,'#835030','#4c3440','#f4be78','#ffde9f');
          }
        }
      }
      if(k==='F'||k==='B'){
        block(0,-7,12,7,'#918270','#4d5172','#d4cdb6',snow);
        box('#4c3530',-2,-69,4,64);box('#e8c271',-1,-69,1,64);diamond(gold,0,-70,5);box(snow,-1,-74,2,6);
        const p=k==='F'?['#82162b','#c12330','#ee4841']:['#1a386d','#1d58b9','#478de2'];
        for(let x=1;x<=34;x++){
          const y=-65+Math.round(Math.sin(phase*.785+x/5)*2);
          const h=23-(x>21?Math.round((x-21)*.65):0);
          box(p[x<8||x>25?1:x<16?2:0],x,y,1,h);box(gold,x,y);box(gold,x,y+h-2);
          if(Math.abs(x-13)<8)box(snow,x,y+5+Math.abs(x-13),1,Math.max(1,14-Math.abs(x-13)*2));
        }
      }
    });
  }
  return {soldier,ground,prop};
})();
