class Field {
  constructor(canvas){
    this.c=canvas;this.g=canvas.getContext('2d');
    this.rotation=0;this.zoom=1;this.px=0;this.py=0;this.effects=[];
    this.arrows=[];this.width=0;
  }
  locate(p){
    const x=p.x-4.5,y=p.y-4.5;
    return [[x,y],[-y,x],[-x,-y],[y,-x]][this.rotation];
  }
  point(t){
    const [x,y]=this.locate(t);
    return {x:this.ox+(x-y)*32*this.scale,y:this.oy+((x+y)*16-t.h*11)*this.scale};
  }
  view(){
    const {width:w,height:h}=this.c.getBoundingClientRect();
    const ratio=Math.min(devicePixelRatio||1,2);
    if(w!==this.width||h!==this.height||ratio!==this.ratio){
      this.width=w;this.height=h;this.ratio=ratio;
      this.c.width=w*ratio;this.c.height=h*ratio;
      this.g.setTransform(ratio,0,0,ratio,0,0);this.g.imageSmoothingEnabled=false;
    }
    const thin=w<760&&h>w;
    const top=thin?120:h<540?61:88, bottom=thin?208:h<540?46:78;
    this.scale=Math.min((w-12)/640,(h-top-bottom)/345)*this.zoom;
    this.scale=Math.max(.44,this.scale);
    this.ox=w/2+this.px;
    this.oy=top+(h-top-bottom)*.5+this.scale*36+this.py;
  }
  reset(){this.px=this.py=0;this.zoom=1}
  pan(dx,dy){
    const clamp=(v,r)=>Math.max(-r,Math.min(r,v));
    this.px=clamp(this.px+dx,Math.max(this.width*.22,this.scale*320));
    this.py=clamp(this.py+dy,Math.max(this.height*.23,this.scale*180));
  }
  focus(t){
    this.view();const p=this.point(t);
    const w=this.width,h=this.height,m=w<760&&h>w;
    const bottom=m?h-208:h<540?h-55:h-78;
    const need=p.y>bottom||p.y<(m?165:h<540?50:84)+this.scale*44||p.x<47||p.x>w-47||
      (!m&&p.y>h-222&&p.x<340)||(!m&&p.y>h-305&&p.x>w-215);
    if(need)this.pan(w/2-p.x,(bottom+110)/2-p.y+20);
  }
  mark(x,y,fill,stroke,w=1,off=0){
    const g=this.g,r=32*this.scale-off;
    g.beginPath();g.moveTo(x,y-r/2);g.lineTo(x+r,y);g.lineTo(x,y+r/2);g.lineTo(x-r,y);g.closePath();
    if(fill){g.fillStyle=fill;g.fill()}
    if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
  }
  badge(x,y,text,bg,fg,size){
    const g=this.g;g.save();
    g.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.lineJoin='round';g.strokeStyle=bg;g.lineWidth=4;g.strokeText(text,x,y);g.fillStyle=fg;g.fillText(text,x,y);g.restore();
  }
  hit(s,x,y){
    const r=this.scale;
    for(const a of this.arrows)if(Math.hypot(x-a.x,y-a.y)<a.radius+4)return {dir:a.dir};
    for(const {p,u} of this.hitUnits.slice().reverse()){
      if(Math.abs(x-p.x)<r*13&&y>p.y-r*38&&y<p.y+r*3)return {i:Rules.tile(s,u).i,unit:u.i};
    }
    for(const t of this.sorted.slice().reverse()){
      const p=this.point(t);
      if(Math.abs(x-p.x)+Math.abs(y-p.y)*2<=32*r)return {i:t.i,unit:Rules.at(s,t)?.i};
    }
    return {};
  }
  render(s,ui,now){
    this.view();
    const g=this.g,r=this.scale,w=this.width,h=this.height;
    const unit=Rules.active(s),cursor=ui.cursor,phase=ui.mode;
    const anim=ui.anim;
    g.clearRect(0,0,w,h);g.save();
    const stamp=(c,x,y)=>g.drawImage(c,Math.round(x),Math.round(y),Math.ceil(c.width*r),Math.ceil(c.height*r));
    const depth=t=>this.locate(t).reduce((a,b)=>a+b);
    if(this.tiles!==s.tiles||this.rev!==this.rotation){
      this.tiles=s.tiles;this.rev=this.rotation;this.sorted=s.tiles.slice().sort((a,b)=>depth(a)-depth(b));
    }
    const ring=0.45+0.35*Math.sin(now/210);
    this.arrows=[];this.hitUnits=[];
    for(const t of this.sorted){
      const {x,y}=this.point(t);
      if(x<-34*r||x>w+34*r)continue;
      stamp(Art.ground(t),x-32*r,y-16*r);
      if('~='.includes(t.k)){
        for(let l=0;l<3;l++){
          const pos=((now/60+13*l+t.i*5)%22)-11;
          g.fillStyle='#d8fff799';g.fillRect(x+(pos+l*5-7)*r,y+(pos/2-5*l+5)*r,6*r,r);
        }
      }
      if(t.open)this.mark(x,y,null,'#28394255',Math.max(.65,.68*r));
      if(phase==='danger'&&ui.danger.has(t.i))this.mark(x,y,'#f72a3388','#ffbf85',1.3,1);
      if(phase==='move'&&ui.paths?.has(t.i)&&t.i!==Rules.tile(s,unit).i)
        this.mark(x,y,'#007dfbaa','#8df4ff',1.15,1);
      if(['attack','skill'].includes(phase)&&t.open&&Rules.inRange(s,unit,t,phase==='skill')){
        const heal=phase==='skill'&&Rules.jobs[unit.face].type==='heal';
        this.mark(x,y,heal?'#18d38877':'#f439296b',heal?'#97ffbd':'#ffab7a',1.3,1);
      }
      if(ui.targets?.includes(t.i))this.mark(x,y,'#ffb44955','#fff2aa',2.4,2);
      if(t.k==='L'){this.mark(x,y,'#ffce3966','#fffbbb',3);this.mark(x,y,null,'#ffe584',1.5,8)}
      if(t.i===cursor||ui.route?.includes(t.i))this.mark(x,y,'#ffef9144','#ffffd9',2,2);
      if(t.i===Rules.tile(s,unit).i&&!anim){
        g.shadowColor='#ffc400';g.shadowBlur=10;
        this.mark(x,y,'rgba(255,209,35,'+ring+')','#fffbc9',2.8,1);this.mark(x,y,null,'#ffaf00',1.8,6);
        g.shadowBlur=0;
      }
    }
    // Dissolve tall foreground objects which would hide units or the pointer.
    const units=Rules.live(s).map(u=>{
      let p=this.point(Rules.tile(s,u));
      const moving=anim?.id===u.i;
      if(moving)p=anim.p;
      return {p,u,moving};
    }).sort((a,b)=>a.p.y-b.p.y);
    const blockers=units.map(o=>o.p);
    if(cursor!=null)blockers.push(this.point(s.tiles[cursor]));
    for(const t of this.sorted){
      const k=t.k,{x,y}=this.point(t);
      const art=Art.prop(t,'BF'.includes(k)?Math.floor(now/125)%8:0);
      if(!art)continue;
      if(blockers.some(q=>q.y<=y+4*r&&y-q.y<('Y'.includes(k)?110:65)*r&&Math.abs(q.x-x)<32*r))g.globalAlpha=.28;
      if(k==='b'&&this.rotation%2)g.globalAlpha=0;
      stamp(art,x-42*r,y-101*r);g.globalAlpha=1;
    }
    for(const {p,u,moving} of units){
      let {x,y}=p;
      this.hitUnits.push({p,u});
      const d=((moving?anim.dir:u.dir)+this.rotation)%4;
      const lift=moving?Math.sin(anim.step*Math.PI)*5*r:0;
      const ally=!u.team,colour=ally?'#25a9ff':'#ff4442';
      g.beginPath();g.ellipse(x,y,15*r,6*r,0,0,Math.PI*2);
      g.fillStyle='#10203499';g.fill();g.strokeStyle=colour;g.lineWidth=1.8*r;g.stroke();
      g.save();g.translate(x,y);g.scale(d===1||d===2?-1:1,d>=2?-1:1);
      g.beginPath();g.moveTo(13*r,4*r);g.lineTo(21*r,10.5*r);g.lineTo(8*r,7*r);g.closePath();
      g.strokeStyle='#222337';g.lineWidth=1.6*r;g.stroke();g.fillStyle=colour;g.fill();g.restore();
      g.save();g.translate(Math.round(x),Math.round(y-lift));
      if(d===1||d===2)g.scale(-1,1);
      const pose=moving?(anim.step<.5?2:0):Math.floor(now/510+u.i*.43)%2;
      if(ui.flash?.id===u.i&&now-ui.flash.time<130)g.filter='brightness(2.5)';
      stamp(Art.soldier(u.face,d>=2,pose),-23*r,-51*r);g.restore();
      const bw=Math.max(23,25*r),bh=Math.max(4,3*r),by=y+8*r;
      g.fillStyle='#13162a';g.fillRect(x-bw/2-1,by-1,bw+2,bh+2);g.fillStyle='#3f3840';g.fillRect(x-bw/2,by,bw,bh);
      g.fillStyle=colour;g.fillRect(x-bw/2,by,bw*u.hp/u.max,bh);g.fillStyle='#ffffff99';g.fillRect(x-bw/2,by,bw*u.hp/u.max,1);
      if(u.guard||u.broken)this.badge(x+bw*.73,by+2,u.guard?'盾':'破','#152338',u.guard?'#a9f6ff':'#ffa575',12);
      if(u.name===Rules.chapters[s.stage].boss){
        const yy=y-45*r;g.beginPath();
        for(const [a,b] of [[-7,-6],[-3,-3],[0,-8],[3,-3],[7,-6],[5,0],[-5,0]])g.lineTo(x+a*r,yy+b*r);
        g.closePath();g.strokeStyle='#5c2c14';g.lineWidth=2.5;g.stroke();g.fillStyle='#ffdc56';g.fill();
      }
      if((phase==='danger'?u.i===ui.inspect:u===unit)&&!moving&&!s.outcome){
        const yy=y-(u.name===Rules.chapters[s.stage].boss?60:46)*r+Math.sin(now/180)*3;
        g.beginPath();g.moveTo(x-8*r,yy-6*r);g.lineTo(x+8*r,yy-6*r);g.lineTo(x,yy+2*r);g.closePath();
        g.strokeStyle='#674614';g.lineWidth=4;g.stroke();g.fillStyle='#ffe056';g.fill();g.lineWidth=1.3;g.strokeStyle='#fffbc4';g.stroke();
      }
    }
    if(s.stage===1){
      const t=s.tiles.find(t=>t.k==='L');
      const p=this.point(t);
      if(!Rules.at(s,t))this.badge(p.x,p.y-r*26,'烽火台','#472d21','#ffec84',Math.max(13,10*r));
    }
    if(anim?.projectile){
      const {t,target,face,skill}=anim.projectile;
      const from=this.point(t),to=this.point(target),k=anim.step;
      const dx=to.x-from.x,dy=to.y-from.y,arc=Math.sin(Math.PI*k);
      const arrow=[1,6].includes(face),spell=[3,4,8].includes(face);
      g.save();
      g.translate(from.x+k*dx,from.y+k*dy-(21+(arrow?21:spell?10:0)*arc)*r);
      g.scale(r,r);g.rotate(Math.atan2(dy,dx));
      if(arrow){
        g.fillStyle='#402138';g.fillRect(-18,-1.6,19,3);
        g.fillStyle='#ffdc92';g.fillRect(-18,-1,19,1);
        g.fillStyle='#fff8da';g.beginPath();g.moveTo(6,0);g.lineTo(-2,3);g.lineTo(-2,-3);g.fill();
      }else if(spell){
        const color=face===3?'#70ffbc':skill?'#ff7431':'#cd7eff';
        g.shadowColor=color;g.shadowBlur=18;g.fillStyle=color;
        for(let a=0;a<8;a++)g.fillRect(-a*3,Math.sin(a*4+k*16)*4,4,4);
        g.beginPath();g.arc(0,0,6,0,Math.PI*2);g.fill();
        g.fillStyle='#fff7d5';g.fillRect(-3,-3,6,6);
      }else{
        g.rotate(k*3-2);g.lineWidth=3;g.strokeStyle=skill?'#70deff':'#fff5cb';
        g.beginPath();g.arc(0,0,16,-1,1.2);g.stroke();
      }
      g.restore();
    }
    if(phase==='face'){
      const p=this.point(Rules.tile(s,unit));
      for(let dir=0;dir<4;dir++){
        const d=(dir+this.rotation)%4,sx=[1,-1,-1,1][d],sy=d>=2?-1:1;
        const x=p.x+sx*Math.max(37,r*30),y=p.y+sy*Math.max(26,r*16);
        const radius=Math.min(25,Math.max(18,r*12));
        this.arrows.push({x,y,dir,radius});
        g.beginPath();g.arc(x,y,radius,0,7);g.fillStyle=dir===ui.dir?'#995523':'#10263e';g.fill();
        g.strokeStyle='#ffdd89';g.lineWidth=2;g.stroke();this.badge(x,y-1,['↘','↙','↖','↗'][d],'#162638','#fff8cf',22);
      }
    }
    this.effects=this.effects.filter(f=>now-f.time<920);
    for(const f of this.effects){
      const q=(now-f.time)/920;if(q<0)continue;
      const p=this.point(f.tile),x=p.x,y=p.y-20*r;
      g.globalAlpha=Math.min(1,(1-q)*3);
      if(q<.44)for(let i=0;i<10;i++){
        const a=i*2.39;g.fillStyle=i%2?snowWhite:f.colour;
        g.fillRect(x+Math.cos(a)*q*r*78,y+Math.sin(a)*q*r*78,3*r,3*r);
      }
      if(q<.28&&f.slash){
        g.strokeStyle=f.colour;g.lineWidth=r*4;g.beginPath();g.moveTo(x-r*18,y+r*15);g.lineTo(x+r*18,y-r*18);g.stroke();
      }
      this.badge(x,y-r*(18+q*28),f.label,'#24172a',f.colour,Math.max(20,17*r));g.globalAlpha=1;
    }
    for(let i=0;i<25;i++){
      const x=(now*.017+i*147.3)%(w+60)-30,y=h*((i*39.7)%100)/100+Math.sin(now/1600+i)*18;
      g.fillStyle='#fffacbba';g.fillRect(x,y,2+i%3,2);
    }
    g.restore();
  }
}
const snowWhite='#fff9c6';
