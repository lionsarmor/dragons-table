'use strict';
// Convex polyhedra projected onto Canvas, so the tray also works without WebGL.
const diceArt=(()=>{
  const tau=Math.PI*2;
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,m)=>a.map(v=>v*m);
  const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const length=a=>Math.hypot(...a);
  const norm=a=>mul(a,1/(length(a)||1));
  const avg=a=>mul(a.reduce(add),1/a.length);
  const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
  const apply=(matrix,p)=>matrix.map(row=>dot(row,p));
  const times=(a,b)=>a.map(row=>b[0].map((_,j)=>row.reduce((v,n,i)=>v+n*b[i][j],0)));
  function axisTurn([x,y,z],angle){
    const c=Math.cos(angle),s=Math.sin(angle),m=1-c;
    return [[c+x*x*m,x*y*m-z*s,x*z*m+y*s],
      [y*x*m+z*s,c+y*y*m,y*z*m-x*s],[z*x*m-y*s,z*y*m+x*s,c+z*z*m]];
  }
  // Co-planar supporting triples form one face, including pentagons and kites.
  function hull(points){
    const faces=new Map(),eps=1e-5;
    for(let i=0;i<points.length;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++){
      const a=points[i],normal=norm(cross(sub(points[j],a),sub(points[k],a)));
      if(length(normal)<.9)continue;
      const n=dot(normal,a)<0?mul(normal,-1):normal;
      const plane=dot(n,a);
      if(points.some(p=>dot(p,n)>plane+eps))continue;
      const ids=points.flatMap((p,index)=>Math.abs(dot(n,p)-plane)<eps?[index]:[]);
      const key=ids.join(',');
      if(faces.has(key))continue;
      const vertices=ids.map(idx=>points[idx]),center=avg(vertices);
      const u=norm(sub(vertices[0],center)),v=cross(n,u);
      const angle=p=>Math.atan2(dot(sub(p,center),v),dot(sub(p,center),u));
      vertices.sort((a,b)=>angle(a)-angle(b));
      faces.set(key,{vertices,n,center,plane});
    }
    return [...faces.values()];
  }
  const dual=points=>hull(points).map(f=>mul(f.n,1/f.plane));
  const cube=[],ico=[],oct=[],antiprism=[];
  const phi=(1+Math.sqrt(5))/2;
  for(const a of [-1,1]){
    oct.push([a,0,0],[0,a,0],[0,0,a]);
    for(const b of [-1,1]){
      for(const c of [-1,1])cube.push([a,b,c]);
      ico.push([0,a,b*phi],[a,b*phi,0],[b*phi,0,a]);
    }
  }
  for(let i=0;i<10;i++)antiprism.push([Math.cos(i*tau/10),Math.sin(i*tau/10),i%2?.68:-.68]);
  function make(sides,points){
    const radius=Math.max(...points.map(length));
    const faces=hull(points.map(p=>mul(p,1/radius)));
    const free=new Set(faces);
    let next=1;
    for(const f of faces){
      if(!free.delete(f))continue;
      f.value=next++;
      const opposite=[...free].find(g=>dot(g.n,f.n)<-.999);
      if(opposite){opposite.value=sides+1-f.value;free.delete(opposite)}
    }
    for(const f of faces){
      const vs=f.vertices;
      let top=vs[0];
      if(sides===10)top=vs.reduce((a,b)=>Math.abs(a[2])>Math.abs(b[2])?a:b);
      if(sides===6)top=avg(vs.slice(0,2));
      const down=norm(sub(f.center,top)),right=cross(down,f.n);
      f.basis=[right,down,f.n];
      const size=Math.min(...vs.map((v,i)=>length(cross(sub(v,f.center),norm(sub(vs[(i+1)%vs.length],v))))));
      f.size=size;
      f.tilt=times(axisTurn([0,1,0],{4:-.76,6:-.43,8:-.13,10:.08,12:-.16,20:.035}[sides]),
        times(axisTurn([1,0,0],{4:.18,6:.42,8:.12,10:.05,12:.15,20:.045}[sides]),f.basis));
    }
    return faces;
  }
  const models={4:make(4,cube.filter(p=>p[0]*p[1]*p[2]>0)),6:make(6,cube),
    8:make(8,oct),10:make(10,dual(antiprism)),12:make(12,dual(ico)),20:make(20,ico)};
  const colors={
    modern:{hue:233,shift:20,sat:88,edge:'#ffda80',dark:'#40204c',light:'#fff4cb',text:'#fff4d8',glow:'#68eaff',magic:'#b27aff'},
    retro:{hue:354,shift:10,sat:84,edge:'#ffbb41',dark:'#310f24',light:'#fff0a8',text:'#fff2b3',glow:'#ffce48',magic:'#ff6d16'},
    ledger:{hue:342,shift:-21,sat:66,edge:'#d29163',dark:'#210c14',light:'#ffe4b5',text:'#ffe6b0',glow:'#ff4838',magic:'#f19e6a'}
  };
  function path(c,pts){
    c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.closePath();
  }
  function draw(c,sides,value,x,y,r,theme,spin,mini=false,percent=''){
    const colorset=colors[theme],retro=theme==='retro';
    const faces=models[sides];
    const winner=faces.find(f=>f.value===value);
    const matrix=spin?times(spin,winner.tilt):winner.tilt;
    const rot=p=>apply(matrix,p);
    const project=p=>{
      const [u,v,w]=rot(p),scale=r*5/(5-w);
      return [x+u*scale,y+v*scale];
    };
    c.save();c.lineJoin='round';c.lineCap='round';
    const visible=faces.filter(f=>rot(f.n)[2]*5>f.plane)
      .sort((a,b)=>rot(a.center)[2]-rot(b.center)[2]);
    for(const f of visible){
      const pts=f.vertices.map(project);
      path(c,pts);c.strokeStyle=colorset.dark;c.lineWidth=Math.max(1.3,r*.068);c.stroke();
      c.fillStyle=colorset.dark;c.fill();
    }
    for(const f of visible){
      const n=rot(f.n),pts=f.vertices.map(project),center=project(f.center);
      const [cx,cy]=center;
      const lum=Math.max(0,dot(n,[-.53,-.67,.51]));
      const shine=Math.pow(Math.max(0,dot(n,[-.37,-.32,.87])),8);
      const base=(theme==='ledger'?8:17)+lum*21+n[2]*8;
      const hue=colorset.hue+colorset.shift*n[0];
      const tint=(b,dh=0)=>'hsl('+(hue+dh)+' '+colorset.sat+'% '+Math.min(95,b)+'%)';
      const paint=c.createLinearGradient(cx-r*.32,cy-r*.42,cx+r*.26,cy+r*.52);
      paint.addColorStop(0,tint(base+19+shine*24,theme==='modern'?-21:9));
      paint.addColorStop(.5,tint(base+shine*10));
      paint.addColorStop(1,tint(base*.48,theme==='modern'?18:-10));
      path(c,pts);
      c.fillStyle=retro?tint(Math.round(base/8)*8):paint;c.fill();
      // Cut crystal bevels reflect the light independently of the face.
      const inner=pts.map(p=>mix(p,center,.115));
      for(let j=0;j<pts.length;j++){
        const k=(j+1)%pts.length;
        path(c,[pts[j],pts[k],inner[k],inner[j]]);
        c.fillStyle=(pts[j][1]+pts[k][1])/2<cy?'#fff4bb55':'#170b2f66';c.fill();
      }
      if(!mini&&!retro){
        path(c,inner);c.strokeStyle=colorset.edge+'88';c.lineWidth=r*.009;c.stroke();
        c.save();c.clip();
        for(let k=0;k<9;k++){
          const a=pts[k%pts.length],b=pts[(k+1)%pts.length];
          const p=mix(mix(a,b,((k*17+f.value)%11)/11),center,.1+((k*7+f.value)%13)/20);
          c.fillStyle=k%2?'#ffeeb75a':'#ffffff25';c.fillRect(p[0],p[1],r*.013,r*.013);
        }
        c.restore();
      }
      path(c,pts);c.lineWidth=Math.max(.7,r*(retro?.029:.021));
      c.strokeStyle=n[1]<-.25?colorset.light:colorset.edge;c.stroke();
      if(mini||n[2]<.26)continue;
      const px=sub(project(add(f.center,mul(f.basis[0],.1))),center);
      const py=sub(project(add(f.center,mul(f.basis[1],.1))),center);
      const label=percent==='tens'?String((f.value%10)*10).padStart(2,'0'):percent==='units'?String(f.value%10):String(f.value);
      c.save();path(c,inner);c.clip();
      c.transform(px[0]*10,px[1]*10,py[0]*10,py[1]*10,cx,cy);
      // Use large local units to retain legibility on strongly foreshortened planes.
      c.scale(f.size/100,f.size/100);
      c.font=retro?'bold 129px monospace':theme==='ledger'?'bold 128px Georgia,serif':'900 147px Arial,sans-serif';
      c.textAlign='center';c.textBaseline='middle';
      c.strokeStyle=colorset.dark;c.fillStyle=colorset.text;c.lineWidth=10;
      const ty=sides===10?10:6;
      c.strokeText(label,0,ty,151);c.fillText(label,0,ty,151);
      if(label==='6'||label==='9')c.fillRect(-26,63,52,6);
      c.restore();
    }
    c.restore();
  }
  return {draw,axisTurn,norm,times,colors,models};
})();

let closeRoller=()=>{};
function dice(){
  const options=[4,6,8,10,12,20,100];
  show('Quick roll',`<div id="roller">
    <button class="arena" type="button" aria-label="Roll the selected die" tabindex="-1">
      <canvas id="tumble" aria-hidden="true"></canvas>
      <span class="verdict" role="status" aria-live="polite"><span id="caption"></span><strong id="result"></strong></span>
    </button>
    <div class="roll-panel">
      <div class="dice-options" role="group" aria-label="Select a die">${options.map(n=>`<button data-die="${n}" aria-label="d${n}"><canvas width="104" height="76" aria-hidden="true"></canvas>d${n}</button>`).join('')}</div>
      <button class="primary" id="roll"></button>
      <div class="roll-log"><h3>Recent rolls</h3><div id="history"></div></div>
    </div>
  </div>`);
  const tray=$('.arena'),canvas=$('#tumble'),ctx=canvas.getContext('2d');
  const action=$('#roll'),result=$('#result'),caption=$('#caption');
  const controls=[...content.querySelectorAll('[data-die]')];
  const sound=document.createElement('button');
  sound.id='dice-sound';
  workspace.querySelector('[data-theme-picker]').before(sound);
  const clip=new Audio('assets/dice.wav');clip.volume=.84;clip.playbackRate=.76;
  let audioTimer;
  const hush=()=>{clearTimeout(audioTimer);clip.pause() };
  clip.preload='auto';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const {draw,axisTurn,norm,times,colors}=diceArt;
  const duration=1250,tau=2*Math.PI;
  let animation=null,frame=0,value=state.rolls[0]?.die===state.die?state.rolls[0].value:null;
  const recent=$('#history');
  const pixel=()=>state.theme==='retro';
  const markers=[0,.395,.655,.82,.92,1];
  function soundLabel(){
    sound.innerHTML=icon(state.diceSound?'volume-2':'volume-x');
    sound.title=state.diceSound?'Mute roll sound':'Enable roll sound';
    sound.setAttribute('aria-label',sound.title);sound.setAttribute('aria-pressed',!!state.diceSound);
  }
  sound.onclick=()=>{
    state.diceSound=!state.diceSound;save();soundLabel();
    if(!state.diceSound)hush();
  };
  soundLabel();
  function sync(){
    const busy=!!animation;
    for(const btn of controls){
      btn.setAttribute('aria-pressed',Number(btn.dataset.die)===state.die);
      btn.disabled=busy;
    }
    tray.setAttribute('aria-label',busy?'Skip animation':'Roll d'+state.die);
    action.innerHTML=busy?icon('fast-forward')+' Skip animation':icon('dices')+' Roll d'+state.die;
    const lucky=state.die===20&&value===20;
    tray.classList.toggle('natural',!busy&&lucky);
    caption.textContent=busy?'Rolling…':!value?'Ready to roll':state.die===20&&(value===1||value===20)?'Natural':'You rolled';
    result.textContent=busy||!value?'':value;
    if(!busy){
      recent.innerHTML=state.rolls.map(r=>`<span><small>d${r.die}</small><b>${r.value}</b></span>`).join('')||'<span class="empty-log">No rolls yet</span>';
    }
  }
  function miniatures(){
    for(const btn of controls){
      const sides=+btn.dataset.die;
      const mini=btn.querySelector('canvas'),c=mini.getContext('2d');
      c.clearRect(0,0,104,76);
      if(sides===100){
        draw(c,10,10,32,36,26,state.theme,null,true);
        draw(c,10,10,72,40,26,state.theme,null,true);
      }else draw(c,sides,sides,52,38,34,state.theme,null,true);
    }
  }
  function orb(x,y,r,color,alpha){
    ctx.save();ctx.globalAlpha=alpha;
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,color+'00');ctx.fillStyle=light;
    ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
  }
  function ellipse(x,y,rx,ry,color,width,opacity){
    ctx.save();ctx.globalAlpha=opacity;ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,tau);ctx.stroke();ctx.restore();
  }
  function spark(x,y,size,color){
    ctx.fillStyle=color;
    if(pixel()){ctx.fillRect(Math.round(x-size/2),Math.round(y-size/2),Math.ceil(size),Math.ceil(size));return}
    ctx.beginPath();
    for(let i=0;i<8;i++){
      const r=i%2?size*.23:size;
      ctx.lineTo(x+Math.cos(i*tau/8)*r,y+Math.sin(i*tau/8)*r*1.28);
    }
    ctx.closePath();ctx.fill();
  }
  function burst(x,y,r,age,energy,pal,seed){
    if(age<0||age>1)return;
    const t=1-(1-age)**2,fade=(1-age)**1.5;
    ctx.save();ctx.globalCompositeOperation='lighter';
    ellipse(x,y,r*(.4+2.2*t)*energy,r*(.16+.49*t)*energy,pal.glow,r*.047*fade+.1,.88*fade);
    ellipse(x,y,r*(.3+1.86*t)*energy,r*(.14+.38*t)*energy,pal.magic,r*.018,.8*fade);
    orb(x,y,r*1.75*energy,pal.glow,.64*fade);
    for(let i=0;i<Math.round(48*energy);i++){
      const angle=i*2.39996+seed,velocity=.52+((37*i)%23)/23;
      const speed=r*velocity*energy;
      const dx=speed*Math.cos(angle)*t*1.8;
      const dy=-(.28+Math.abs(Math.sin(angle)))*speed*age*4+r*3.5*age*age;
      const sx=x+dx,sy=y+dy;
      ctx.globalAlpha=fade;
      const color=[pal.light,pal.magic,pal.glow][i%3];
      if(i%4===0&&!pixel()){
        ctx.strokeStyle=color;ctx.lineWidth=r*.015;ctx.beginPath();ctx.moveTo(sx,sy);
        ctx.lineTo(sx-dx*.13,sy+r*.12*(1-age));ctx.stroke();
      }
      spark(sx,sy,r*(.022+(i%5)*.014)*fade,color);
    }
    ctx.restore();
  }
  function renderFrame(now=performance.now()){
    const theme=state.theme,pal=colors[theme];
    const w=canvas.width,h=canvas.height;
    const t=animation?Math.max(0,(now-animation.start)/duration):1;
    const u=Math.min(1,t),remain=1-u;
    const twins=state.die===100, sides=twins?10:state.die;
    const maxRoll=value===20&&sides===20;
    const floor=h*.748;
    const base=Math.min(h*.315,w*(twins?.175:.25))*(twins?.81:1);
    const offset=twins?base*1.11:0;
    const direction=animation?.direction||1;
    const radius=base*(sides===4?1.07:1);
    const number=value||state.die;
    const axis=animation?.axis||[1,0,0];
    // Radiant arcs and orbiting stars mark the final impact.
    function halo(x,y,r,phase){
      if(phase<=0||phase>=1)return;
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      const strength=Math.sin(phase*Math.PI)**.8;
      const radius=r*(1.05+.41*phase);
      ctx.translate(x,y);
      ctx.rotate(phase*1.8*direction);
      for(let j=0;j<12;j++){
        ctx.rotate(tau/12);
        ctx.globalAlpha=.78*strength;
        ctx.strokeStyle=j%2?pal.glow:pal.light;
        ctx.lineWidth=Math.max(1,r*.017);
        ctx.beginPath();ctx.arc(0,0,radius,.045,.43);ctx.stroke();
        ctx.beginPath();ctx.arc(0,0,radius*.96,.10,.34);ctx.stroke();
        spark(radius,0,r*(j%3===0?.13:.055),pal.light);
        if(maxRoll){
          ctx.beginPath();ctx.moveTo(radius*1.1,0);ctx.lineTo(radius*(1.5+phase),0);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.clearRect(0,0,w,h);
    let hop=0;
    for(let i=0;i<markers.length-1;i++){
      const a=markers[i],b=markers[i+1];
      if(u>=a&&u<b){
        const local=(u-a)/(b-a);
        hop=4*local*(1-local)*(.22*h)*((b-a)/.395)**2;
      }
    }
    const travel=p=>-direction*w*.425*(1-p)**2*Math.cos(5.2*p);
    const depth=p=>h*(.07*Math.sin(p*tau*1.25)*(1-p)-.095*(1-p)**2);
    const centerX=w/2+travel(u),centerY=floor+depth(u);
    const shake=animation?Math.sin(u*115)*Math.max(0,1-Math.abs(t-1)*10)*base*.03:0;
    ctx.save();ctx.translate(0,shake);
    for(let i=0;i<(twins?2:1);i++){
      const sideOffset=twins?offset*(i?1:-1):0;
      const x=centerX+sideOffset*(1-.62*remain)+sideOffset*.19*remain*Math.sin(u*tau*2);
      const ground=centerY+sideOffset*.22*remain;
      const r=radius*(1-.23*remain**2+.06*hop/h);
      const y=ground-r*(sides===4?.73:.91)-hop*(i?.82:1);
      ctx.save();ctx.translate(x,ground);ctx.scale(1,.2);
      orb(0,0,r*1.32,'#08031a',.92-hop/h);ctx.restore();
      orb(x,y,r*1.38,pal.glow,animation?.35:.17);
      if(animation){
        const k=i?-1:1;
        const hits=[.395,.655,.82];
        for(const hit of hits)burst(w/2+travel(hit)+sideOffset,floor+depth(hit),r,(t-hit)/.36,.55,hit===.395?pal:{...pal,glow:pal.magic},hit*10);
        if(t>=1)burst(w/2+sideOffset,floor,r,(t-1)/.57,maxRoll?1.45:1,pal,1);
        ctx.save();ctx.globalCompositeOperation='lighter';
        for(let j=0;j<23&&t<1;j++){
          const a=k*(t*10+j*.49),distance=r*(1.08+.025*j);
          ctx.globalAlpha=(1-j/23)*Math.min(1,remain*6);
          spark(x+Math.cos(a)*distance,y+Math.sin(a)*distance*.72,r*(j%3===0?.086:.044),j%2?pal.glow:pal.light);
        }
        ctx.restore();
      }
      if(animation)halo(x,y,r,(t-.88)/.70);
      const spin=animation&&u<1?times(axisTurn([0,0,1],direction*(i?-1:1)*remain*remain*tau*.81),
        axisTurn(axis,(i?-1:1)*remain**1.58*tau*2.75+Math.sin(u*36)*remain*.87)):null;
      const face=twins?(i?number%10:Math.floor(number/10)%10)||10:number;
      draw(ctx,sides,face,x,y,r,theme,spin,false,twins?(i?'units':'tens'):'');
      if(animation&&t>=1&&t<1.56){
        ctx.save();ctx.globalCompositeOperation='lighter';
        const phase=(t-1)/.56;
        orb(x,y,r*1.3,pal.light,.38*(1-phase)**4);
        for(let j=0;j<13;j++){
          const a=j*2.4,dist=(1+phase*.64)*r;
          ctx.globalAlpha=Math.sin(phase*Math.PI);
          spark(x+Math.cos(a)*dist,y+Math.sin(a)*dist,(.025+.029*(j%4))*r,j%2?pal.light:pal.glow);
        }
        ctx.restore();
      }
    }
    ctx.restore();
    if(animation&&t>=1&&!animation.landed){
      animation.landed=true;
      const finished=animation;animation=null;sync();animation=finished;
      if(!motion.matches)$('.verdict').animate([{transform:'translateX(-50%) scale(.82)'},{transform:'translateX(-50%) scale(1.12)',offset:.58},{transform:'translateX(-50%) scale(1)'}],{duration:310});
    }
    if(animation&&t>=1.58)animation=null;
  }
  function tick(now){
    renderFrame(now);
    if(animation)frame=requestAnimationFrame(tick);
  }
  function resize(){
    const scale=pixel()?.66:Math.min(2,devicePixelRatio*1.4);
    canvas.width=Math.max(1,Math.round(tray.clientWidth*scale));
    canvas.height=Math.max(1,Math.round(tray.clientHeight*scale));
    miniatures();renderFrame();
  }
  function settle(){
    cancelAnimationFrame(frame);
    animation=null;hush();sync();renderFrame();
  }
  function play(){
    if(animation&&!animation.landed){settle();return}
    cancelAnimationFrame(frame);
    // Commit exactly one outcome. Presentation and skipping never reroll.
    value=roll(state.die);
    state.rolls=[{die:state.die,value},...state.rolls].slice(0,5);
    save();
    hush();
    if(state.diceSound){
      const startSound=()=>{clip.currentTime=0;clip.play().catch(()=>{})};
      if(motion.matches)startSound();
      else audioTimer=setTimeout(startSound,305);
    }
    if(motion.matches){animation=null;sync();renderFrame();return}
    animation={start:performance.now(),direction:Math.random()<.5?-1:1,axis:norm([.65+Math.random(),Math.random()-.55,.34+Math.random()])};
    sync();frame=requestAnimationFrame(tick);
  }
  action.onclick=tray.onclick=play;
  for(const btn of controls)btn.onclick=()=>{
    if(state.die===Number(btn.dataset.die))return;
    state.die=Number(btn.dataset.die);
    value=state.rolls[0]?.die===state.die?state.rolls[0].value:null;
    save();settle();
  };
  function shortcut(e){
    if(themes.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='Space'&&(document.activeElement===workspace||document.activeElement===action||controls.includes(document.activeElement))){
      e.preventDefault();play();
    }
  }
  const observer=new ResizeObserver(resize);
  const themeObserver=new MutationObserver(resize);
  observer.observe(tray);
  themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  motion.addEventListener('change',settle);
  workspace.addEventListener('keydown',shortcut);
  closeRoller=()=>{
    cancelAnimationFrame(frame);animation=null;
    observer.disconnect();themeObserver.disconnect();motion.removeEventListener('change',settle);
    workspace.removeEventListener('keydown',shortcut);
    hush();sound.remove();closeRoller=()=>{};
  };
  sync();resize();action.focus({preventScroll:true});
}
