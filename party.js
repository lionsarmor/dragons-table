'use strict';
const starterPortraits=['Fighter','Ranger','Cleric','Wizard'];
const starterClasses=['Barbarian','Bard','Cleric','Druid','Fighter','Monk','Paladin','Ranger','Rogue','Sorcerer','Warlock','Wizard'];
const abilityNames=['Strength','Dexterity','Constitution','Intelligence','Wisdom','Charisma'];
const signed=n=>n>=0?'+'+n:String(n);
const modifier=n=>Math.floor((n-10)/2);
const findHero=id=>state.roster.find(h=>h.id===id);
const activeHeroes=()=>state.roster.filter(h=>!h.reserve);
let editing=null, revealId=null;

function loadParty(){
  // Keep the original four IDs, saved hit points and current combat on upgrade.
  if(!Array.isArray(state.roster)){
    state.roster=sampleHeroes.map((h,i)=>({...h,id:i,level:5,hp:state.hp[i],portrait:i,
      ancestry:['Human','Elf','Dwarf','Human'][i],reserve:false}));
    state.nextId=4;
    if(state.combat)state.combat.order=state.combat.order.map(({i,score})=>({
      id:i===4?'guard':i,die:score-(sampleHeroes[i]?.bonus??1),score
    }));
  }
  delete state.hp;
}
function face(h,extra=''){
  const cls='face '+extra;
  if(h.photo&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(h.photo))
    return `<img class="${cls} own-photo" alt="" src="${h.photo}">`;
  if(starterPortraits[h.portrait]){
    const row={modern:'0%',retro:'33.33333%',ledger:'66.66667%'}[h.style];
    return `<span aria-hidden="true" class="${cls}" style="--col:${h.portrait*100/3}%;${row?'--row:'+row:''}"></span>`;
  }
  const initials=h.name.trim().split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase();
  return `<span aria-hidden="true" class="${cls} initials">${escapeText(initials||'?')}</span>`;
}
function member(h){
  return `<a class="member" href="#hero/${h.id}">${face(h)}
    <span class="vitals"><span><strong>${escapeText(h.name)}</strong><span class="hp" aria-label="${h.hp} of ${h.max} hit points">${icon('heart')}${h.hp} / ${h.max}</span></span>
    <small>Level ${h.level} · ${escapeText(h.role)}</small><span class="track"><b style="width:${100*h.hp/h.max}%"></b></span></span></a>`;
}
function refreshParty(){
  const team=activeHeroes();
  $('#members').innerHTML=team.length?team.map(member).join(''):
    `<div class="empty-team">${icon('users-round')}<p>Gather your party</p><a class="option" href="#party">Add a member</a></div>`;
  $('#members').classList.toggle('many',team.length>4);
  $('.party-title a').innerHTML='Manage'+(team.length>4?' ('+team.length+')':'')+icon('chevron-right');
}
function partyError(message){
  let note=$('#party-error');
  if(!note){
    note=document.createElement('p');note.id='party-error';note.setAttribute('role','alert');
    content.prepend(note);
  }
  note.textContent=message;
  note.scrollIntoView({block:'nearest'});
}
// Commit roster and combat together. If browser space runs out, keep the old save.
function commitParty(change){
  const previous={roster:state.roster,nextId:state.nextId,combat:state.combat};
  change();
  if(state.combat)state.combat=syncOrder(state.combat);
  if(!save()){
    Object.assign(state,previous);
    partyError('Could not save in this browser. Check site storage or try a smaller portrait.');
    return false;
  }
  refreshParty();
  return true;
}
function putHero(h){
  return commitParty(()=>{
    if(findHero(h.id))state.roster=state.roster.map(other=>other.id===h.id?h:other);
    else{state.roster=[...state.roster,h];state.nextId++}
  });
}
function party(){
  const team=activeHeroes(),reserve=state.roster.filter(h=>h.reserve);
  const row=h=>`<div class="roster-row">${member(h)}
    <div class="row-actions">
      <a class="option" href="#edit/${h.id}" aria-label="Edit ${escapeText(h.name)}">${icon('pencil')} Edit</a>
      <button class="option" data-move="${h.id}" aria-label="${h.reserve?'Add':'Remove'} ${escapeText(h.name)} ${h.reserve?'to':'from'} party">${icon(h.reserve?'user-round-plus':'user-round-minus')}${h.reserve?'Add':'Remove'}</button>
      ${h.reserve?`<button class="option delete" data-delete="${h.id}" aria-label="Delete ${escapeText(h.name)} permanently" title="Delete permanently">${icon('trash-2')}</button>`:''}
    </div></div>`;
  show('Your party',`<div class="roster-sheet">
    <div class="flex between"><div><h3>${team.length} active ${team.length===1?'member':'members'}</h3><small class="muted">The Bleeding Spire</small></div>
    <a class="primary" href="#new">${icon('user-round-plus')} Add character</a></div>
    <div class="roster-list">${team.map(row).join('')||'<p class="muted">Create a character or add one from reserves.</p>'}</div>
    <small class="muted">Remove moves a character to reserves and keeps their sheet.</small>
    ${reserve.length?`<h3 class="divider">Reserves</h3><div class="roster-list">${reserve.map(row).join('')}</div>`:''}
  </div>`);
  if(revealId!==null){
    const added=$('.roster-sheet [href="#hero/'+revealId+'"]');
    added?.scrollIntoView({block:'nearest'});
    added?.focus({preventScroll:true});
    revealId=null;
  }
  $('.roster-sheet').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    const h=findHero(Number(btn.dataset.move??btn.dataset.delete));
    if(!h)return;
    if(btn.dataset.delete){
      if(!confirm('Permanently delete '+h.name+' and their portrait from this browser?'))return;
      if(!commitParty(()=>{state.roster=state.roster.filter(o=>o.id!==h.id)}))return;
    }else if(!putHero({...h,reserve:!h.reserve}))return;
    const top=content.scrollTop;
    party();content.scrollTop=top;
  };
}
function hero(id){
  let h=findHero(id);
  if(!h)return party();
  const fromCombat=location.hash.endsWith('/combat');
  show(h.name,`<div class="stack hero-sheet"><div class="hero-summary">${face(h,'big-face')}
    <div><h3>Level ${h.level} ${escapeText(h.role)}</h3>
      <p class="muted">${[h.ancestry,h.background,h.reserve?'Reserve':''].filter(Boolean).map(escapeText).join(' · ')}</p>
      <p>Armor class ${h.ac} · Initiative ${signed(h.bonus)}</p></div></div>
    <div class="divider"><h3>Hit points</h3><div class="flex hp-edits">
    <button class="option" data-hp="-1" aria-label="Take one damage">${icon('minus')}</button>
    <output id="hp" class="large"></output>
    <button class="option" data-hp="1" aria-label="Heal one hit point">${icon('plus')}</button>
    <button class="option" data-hp="full">Full heal</button></div></div>
    ${h.abilities?`<div class="ability-line">${h.abilities.map((v,i)=>`<div><small>${abilityNames[i].slice(0,3).toUpperCase()}</small><strong>${v}</strong> ${signed(modifier(v))}</div>`).join('')}</div>`:''}
    ${h.notes?`<p class="character-notes">${escapeText(h.notes)}</p>`:''}
    <div class="flex between divider">
      <a class="muted-btn" href="${fromCombat?'#initiative':'#party'}">${icon('arrow-left')} ${fromCombat?'Initiative':'Your party'}</a>
      <a class="primary" href="#edit/${id}">${icon('pencil')} Edit character</a>
    </div></div>`);
  function sync(){
    $('#hp').textContent=h.hp+' / '+h.max;
    $('[data-hp="-1"]').disabled=!h.hp;
    $('[data-hp="1"]').disabled=$('[data-hp="full"]').disabled=h.hp===h.max;
  }
  sync();
  content.querySelectorAll('[data-hp]').forEach(btn=>btn.onclick=()=>{
    const hp=btn.dataset.hp==='full'?h.max:Math.max(0,Math.min(h.max,h.hp+Number(btn.dataset.hp)));
    if(putHero({...h,hp})){h=findHero(id);sync()}
  });
}

function leaveEditor(){
  if(!editing)return true;
  if(editing.dirty&&!confirm('Discard unsaved character changes?'))return false;
  editing.cleanup();
  editing=null;
  return true;
}
function editor(id){
  const create=id===undefined;
  const h=create?{id:state.nextId,name:'',role:'',level:1,hp:10,max:10,ac:10,bonus:0,portrait:state.nextId%starterPortraits.length}:findHero(id);
  if(!h)return party();
  const field=(label,key,params='')=>`<label>${label}<input name="${key}" value="${escapeText(h[key]??'')}" ${params}></label>`;
  const number=(label,key,min,max)=>field(label,key,`type="number" min="${min}" max="${max}" required`);
  show(create?'New character':'Edit character',`<form id="character">
    <section class="portrait-picker" aria-label="Portrait">
      <div id="portrait-preview"></div>
      <div class="portrait-choices">
      <div class="presets">${starterPortraits.map((name,i)=>`<button type="button" aria-label="${name} portrait" title="${name}" data-preset="${i}">${face({portrait:i})}</button>`).join('')}</div>
      <select id="variant" aria-label="Portrait style"><option value="">Match theme</option>${Object.entries(worlds).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select>
      <input type="file" id="file" accept="image/jpeg,image/png,image/webp" hidden>
      <button class="option" type="button" id="upload">${icon('image-plus')} Upload image</button>
      <small class="muted">JPG, PNG or WebP · Up to 10 MB</small>
      <button type="button" id="clear-photo">Use initials</button></div>
      <div id="crop-controls" hidden>
        <small>Drag to position or use the sliders.</small>
        ${[['zoom','Zoom',1,4,1],['panX','Horizontal',0,1,.5],['panY','Vertical',0,1,.5]].map(([key,label,min,max,v])=>`<label>${label}<input id="${key}" type="range" min="${min}" max="${max}" step=".01" value="${v}"></label>`).join('')}
      </div>
      <small id="photo-status" role="status"></small>
    </section>
    <div class="character-fields">
      <div class="name-with-dice">${field('Character name','name','required maxlength="60" placeholder="Name your adventurer" autocomplete="off"')}<button type="button" class="option" id="suggest-name" title="Suggest a name" aria-label="Suggest a name">${icon('dices')}</button></div>
      <div class="fields-two">
       ${field('Class','role','required maxlength="36" list="classes" placeholder="Choose or type" autocomplete="off"')}
       <datalist id="classes">${starterClasses.map(v=>`<option value="${v}">`).join('')}</datalist>
       ${number('Level','level',1,20)}
       ${field('Ancestry','ancestry','maxlength="40" placeholder="e.g. Elf"')}
       ${field('Background','background','maxlength="48" placeholder="e.g. Sailor"')}
      </div>
      <div class="fields-two divider">
       ${number('Current HP','hp',0,9999)}${number('Max HP','max',1,9999)}
       ${number('Armor class','ac',0,99)}${number('Initiative bonus','bonus',-99,99)}
      </div>
      <details ${h.abilities?'open':''}><summary>Ability scores &amp; modifiers</summary>
        <div class="abilities">${abilityNames.map((label,i)=>`<label>${label.slice(0,3).toUpperCase()} <output></output><input type="number" min="1" max="30" name="ability" aria-label="${label}" value="${h.abilities?.[i]??''}" placeholder="10"></label>`).join('')}</div>
        <small class="muted">Blank scores default to 10 when you enter any ability.</small>
      </details>
      <label>Character notes<textarea name="notes" maxlength="3000" placeholder="Equipment, spells, backstory…">${escapeText(h.notes||'')}</textarea></label>
    </div>
    <div class="form-foot"><small class="muted">Saved only in this browser.</small><button class="option" id="cancel-edit" type="button">Cancel</button><button id="save-character" class="primary">${icon('check')} ${create?'Create character':'Save changes'}</button></div>
  </form>`);
  const form=$('#character'),inputs=form.elements;
  const e=editing={hash:location.hash,dirty:false,cleanup:()=>{}};
  const photo=portraitPicker(form,h,e);
  $('#suggest-name').onclick=()=>{
    const first=['Sable','Thorin','Bran','Vesper','Ash','Lyra','Quill','Fen','Orin','Ember','Moss','Rowan','Nyx','Pip','Mara','Tamsin'];
    const last=['Nightbrook','Foxglove','Stormvale','Briar','Goldleaf','Dawnwatch','Thorn','Frost','Copperwind','Blackwood','Rook','Sparrow'];
    const pick=list=>list[Math.floor(Math.random()*list.length)];
    inputs.name.value=pick(first)+' '+pick(last);
    inputs.name.dispatchEvent(new Event('input',{bubbles:true}));
  };
  form.oninput=ev=>{e.dirty=true;ev.target.setCustomValidity?.('')};
  let linked=create;
  inputs.hp.oninput=()=>{linked=false};
  inputs.max.oninput=()=>{
    inputs.hp.setCustomValidity('');
    if(linked&&inputs.max.value)inputs.hp.value=inputs.max.value;
  };
  let autoBonus=create;
  inputs.bonus.oninput=()=>{autoBonus=false};
  const scores=[...form.querySelectorAll('[name=ability]')];
  scores.forEach((input,i)=>{
    const display=()=>{input.previousElementSibling.textContent=input.value?signed(modifier(+input.value)):''};
    display();
    input.oninput=()=>{display();if(i===1&&autoBonus)inputs.bonus.value=modifier(Number(input.value||10))};
  });
  $('#cancel-edit').onclick=()=>{e.dirty=false;location.replace('#party')};
  form.onsubmit=ev=>{
    ev.preventDefault();
    if(photo.busy)return;
    for(const key of ['name','role']){
      if(!inputs[key].value.trim()){inputs[key].setCustomValidity('Enter a '+(key==='name'?'name':'class')+'.');inputs[key].reportValidity();return}
    }
    if(+inputs.hp.value>+inputs.max.value){
      inputs.hp.setCustomValidity('Current HP cannot exceed maximum HP.');inputs.hp.reportValidity();return;
    }
    const next={...h,...photo.result()};
    for(const k of ['name','role','ancestry','background','notes'])next[k]=inputs[k].value.trim();
    for(const k of ['level','hp','max','ac','bonus'])next[k]=Number(inputs[k].value);
    next.abilities=scores.some(i=>i.value)?scores.map(i=>Number(i.value||10)):null;
    if(putHero(next)){
      revealId=next.id;
      const memberLink=$('#members [href="#hero/'+next.id+'"]');
      if(memberLink)$('#members').scrollTop=memberLink.offsetTop-$('#members').offsetTop-$('#members').clientHeight+memberLink.offsetHeight;
      e.dirty=false;
      location.replace('#party');
    }
  };
  if(create&&matchMedia('(min-width:700px)').matches)inputs.name.focus();
}

async function decodePortrait(file){
  if(file.size>10*1024*1024)throw Error('Choose a file no larger than 10 MB.');
  const b=new Uint8Array(await file.slice(0,16).arrayBuffer());
  const starts=(...bytes)=>bytes.every((n,i)=>b[i]===n);
  const type=starts(255,216,255)?'image/jpeg':
    starts(137,80,78,71,13,10,26,10)?'image/png':
    starts(82,73,70,70)&&String.fromCharCode(...b.slice(8,12))==='WEBP'?'image/webp':'';
  if(!type||(file.type&&file.type!==type))throw Error('Choose a valid JPG, PNG or WebP image.');
  const image=await createImageBitmap(file).catch(()=>{throw Error('Could not read this image. Try another file.')});
  if(image.width*image.height>32000000||Math.max(image.width,image.height)>10000){
    image.close();throw Error('Choose a smaller image, up to 32 megapixels.');
  }
  return image;
}
function portraitPicker(form,h,session){
  let portrait=h.portrait, photo=h.photo, bitmap=null, sequence=0, busy=false;
  const preview=$('#portrait-preview'), status=$('#photo-status'), file=$('#file'), style=$('#variant');
  const zoom=$('#zoom'), x=$('#panX'), y=$('#panY'), submit=$('#save-character');
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=320;
  canvas.setAttribute('aria-label','Portrait crop preview');
  const ctx=canvas.getContext('2d');
  style.value=h.style||'';
  const size=()=>Math.min(bitmap.width,bitmap.height)/Number(zoom.value);
  function draw(){
    if(!bitmap)return;
    const side=size();
    ctx.clearRect(0,0,320,320);
    ctx.drawImage(bitmap,(bitmap.width-side)*x.value,(bitmap.height-side)*y.value,side,side,0,0,320,320);
    x.disabled=side===bitmap.width;y.disabled=side===bitmap.height;
  }
  function display(){
    $('#crop-controls').hidden=!bitmap;
    style.hidden=!!(bitmap||photo)||portrait===-1;
    $('#clear-photo').hidden=!bitmap&&!photo&&portrait===-1;
    $('#clear-photo').textContent=(bitmap||photo)?'Remove image':'Use initials';
    $('#upload').innerHTML=icon('image-plus')+(bitmap||photo?' Replace image':' Upload image');
    for(const b of form.querySelectorAll('[data-preset]')){
      b.setAttribute('aria-pressed',!photo&&!bitmap&&portrait===Number(b.dataset.preset));
      b.innerHTML=face({portrait:Number(b.dataset.preset),style:style.value});
    }
    if(bitmap){preview.replaceChildren(canvas);draw()}
    else preview.innerHTML=face({name:form.elements.name.value,portrait,photo,style:style.value},'portrait-large');
  }
  const release=()=>{sequence++;bitmap?.close();bitmap=null;submit.disabled=busy=false};
  session.cleanup=release;
  function choose(i){
    release();status.textContent='';portrait=i;photo=null;session.dirty=true;display();
  }
  for(const b of form.querySelectorAll('[data-preset]'))b.onclick=()=>choose(Number(b.dataset.preset));
  $('#upload').onclick=()=>file.click();
  $('#clear-photo').onclick=()=>choose(-1);
  form.elements.name.oninput=()=>{if(!bitmap&&!photo&&portrait===-1)display()};
  style.onchange=display;
  file.onchange=async()=>{
    const chosen=file.files[0];if(!chosen)return;
    const current=++sequence;
    file.value='';status.textContent='Opening image…';submit.disabled=busy=true;
    try{
      const image=await decodePortrait(chosen);
      if(current!==sequence||editing!==session){image.close();return}
      bitmap?.close();bitmap=image;photo=null;portrait=-1;
      zoom.value=1;x.value=y.value=.5;
      session.dirty=true;status.textContent='';display();
    }catch(error){if(current===sequence)status.textContent=error.message}
    finally{if(current===sequence)submit.disabled=busy=false}
  };
  for(const slider of [x,y,zoom])slider.oninput=draw;
  let drag=null;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,left:+x.value,top:+y.value};
  };
  canvas.onpointermove=e=>{
    if(!drag||!bitmap||!canvas.hasPointerCapture(e.pointerId))return;
    const factor=size()/canvas.clientWidth;
    if(!x.disabled)x.value=drag.left-(e.clientX-drag.x)*factor/(bitmap.width-size());
    if(!y.disabled)y.value=drag.top-(e.clientY-drag.y)*factor/(bitmap.height-size());
    session.dirty=true;draw();
  };
  canvas.onlostpointercapture=()=>{drag=null};
  display();
  return {get busy(){return busy},result(){
    return {portrait,style:style.value,photo:bitmap?canvas.toDataURL('image/webp',.86):photo||null};
  }};
}

const guard={id:'guard',name:'Tower guard',bonus:1};
function syncOrder(previous){
  const before=previous?.order||[], index=previous?.turn||0;
  const order=[...activeHeroes(),guard].map(h=>{
    const die=before.find(old=>old.id===h.id)?.die??roll(20);
    return {id:h.id,die,score:die+h.bonus};
  }).sort((a,b)=>b.score-a.score);
  // Keep the current participant, or advance to the next remaining one.
  const next=before.slice(index).find(old=>order.some(o=>o.id===old.id));
  const turn=next?order.findIndex(o=>o.id===next.id):0;
  return {round:(previous?.round||1)+(previous&&!next?1:0),turn,order};
}
function initiative(){
  if(!activeHeroes().length){
    show('Initiative',`<div class="stack"><p>Initiative decides who takes each turn in combat. Add a party member to face the tower guard.</p><a class="primary" href="#party">Manage party</a></div>`);
    return;
  }
  state.combat??=syncOrder(null);save();
  const c=state.combat;
  show('Initiative',`<div class="stack encounter">
    <div class="flex between"><h3>Round ${c.round}</h3><a class="option" href="#party">${icon('users-round')} Manage party</a></div>
    <p class="muted">Initiative sets the turn order. Each combatant rolls a d20 and adds their bonus. Highest total goes first.</p>
    <div>${c.order.map(({id,score,die},j)=>{
      const h=id==='guard'?guard:findHero(id);
      return `<div class="combatant ${j===c.turn?'active':''}" data-participant="${id}" ${j===c.turn?'aria-current="step"':''}>
        <span class="score">${score}</span>${h===guard?icon('swords'):face(h)}
        <div class="combat-name"><strong>${escapeText(h.name)}</strong><small class="muted">Rolled ${die} ${signed(h.bonus)}${j===c.turn?' · Up now':''}</small></div>
        ${h!==guard?`<a class="muted-btn" href="#hero/${id}/combat">${h.hp} HP</a>`:''}
        ${j===c.turn?icon('chevron-right'):''}</div>`;
    }).join('')}</div>
    <div class="flex"><button class="option" id="prev" ${c.round===1&&!c.turn?'disabled':''}>${icon('arrow-left')} Previous</button>
    <button class="primary grow" id="next">Next turn ${icon('arrow-right')}</button></div><button class="option" id="reroll">${icon('rotate-ccw')} Reroll initiative</button></div>`);
  function advance(step){
    const top=content.scrollTop;
    c.turn+=step;
    if(c.turn===c.order.length){c.round++;c.turn=0}
    if(c.turn<0){c.round--;c.turn=c.order.length-1}
    initiative();content.scrollTop=top;$(step>0?'#next':'#prev').focus({preventScroll:true});
    $('.combatant.active').scrollIntoView({block:'nearest'});
  }
  $('#next').onclick=()=>advance(1);$('#prev').onclick=()=>advance(-1);
  $('#reroll').onclick=()=>{if(confirm('Reroll all initiatives and restart at round 1?')){state.combat=syncOrder(null);initiative()}};
}
