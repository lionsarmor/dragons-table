'use strict';
const $ = selector => document.querySelector(selector);
const icon = name => icons[name] || '';
const escapeText = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const worlds = {
  modern: ['Modern', 'The Dragon’s Table'],
  retro: ['Retro', 'Adventurer’s Compendium'],
  ledger: ['Dark fantasy', 'Boneborne Ledger']
};
const heroes = [
  {name:'Kael',role:'Fighter',max:46,ac:18,bonus:2},
  {name:'Elyra',role:'Ranger',max:38,ac:16,bonus:4},
  {name:'Brom',role:'Cleric',max:42,ac:17,bonus:0},
  {name:'Mira',role:'Wizard',max:28,ac:13,bonus:3}
];
const tasks = ['Review the last session','Prepare a tower encounter','Choose spells for the party'];
const tools = [['spells','Spellbook'],['initiative','Initiative'],['journal','Journal'],['dice','Quick roll']];
const key = 'dragons-table-demo-v1';
const state = {theme:'modern',hp:[39,38,34,21],done:[true,false,false],notes:'',die:20,rolls:[],combat:null};
try {Object.assign(state, JSON.parse(localStorage.getItem(key)))} catch {}
function save(){
  try {localStorage.setItem(key,JSON.stringify(state));return true}
  catch {return false}
}
const workspace=$('#workspace'), themes=$('#themes'), content=$('#content');
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function setTheme(id){
  state.theme=id;
  document.documentElement.dataset.theme=id;
  $('#choices').innerHTML=Object.entries(worlds).map(([name,[title,description]])=>
    `<button class="choice" data-world="${name}" aria-pressed="${id===name}"><img src="assets/${name}.webp" alt=""><span><strong>${title}</strong>${description}</span>${id===name?icon('check'):''}</button>`).join('');
  $('.theme-btn').title='Change theme · '+worlds[id][0];
}
setTheme(state.theme);
document.querySelectorAll('[data-theme-picker]').forEach(btn=>btn.onclick=()=>themes.showModal());
$('#cancel').onclick=()=>themes.close();
$('#choices').onclick=e=>{
  const btn=e.target.closest('[data-world]');
  if(btn){setTheme(btn.dataset.world);save();themes.close()}
};
const face=i=>`<span aria-hidden="true" class="face" style="--col:${i*100/3}%"></span>`;
function members(){
  return heroes.map((h,i)=>`<a class="member" href="#hero/${i}">${face(i)}
    <span class="vitals"><span><strong>${h.name}</strong><span class="hp" aria-label="${state.hp[i]} of ${h.max} hit points">${icon('heart')}${state.hp[i]} / ${h.max}</span></span>
    <small>Level 5 · ${h.role}</small><span class="track"><b style="width:${100*state.hp[i]/h.max}%"></b></span></span></a>`).join('');
}
$('#members').innerHTML=members();
$('#tiles').innerHTML=tools.map(([route,label],i)=>`<a class="tile" href="#${route}"><span class="item" style="--col:${i*100/3}%"></span>${label}</a>`).join('');
$('#tasks').innerHTML=tasks.map((task,i)=>`<label><input type="checkbox" data-task="${i}" ${state.done[i]?'checked':''}><span class="task">${task}</span></label>`).join('');
function progress(){$('#progress').textContent=state.done.filter(Boolean).length+' / '+tasks.length}
progress();
$('#tasks').onchange=e=>{state.done[e.target.dataset.task]=e.target.checked;progress();save()};
function show(title,html,wide=false){
  $('#title').textContent=title;
  workspace.classList.toggle('wide',wide);
  content.innerHTML=html;
  content.scrollTop=0;
  if(!workspace.open)workspace.showModal();
  else $('#close').focus();
}
function campaign(){
  show('The Bleeding Spire',`<div class="stack"><div class="hero-art"></div>
  <div class="smallcaps muted">Session 8 · Briarhollow</div>
  <h3>The gate beneath the falls</h3>
  <p>Last session, the party found a brass key in the flooded chapel. At moonrise, its teeth cast a shadow in the shape of a door.</p>
  <p><strong>Next objective</strong><br>Follow the river to the waterfall and unlock the passage before the tower guard returns.</p>
  <div class="flex"><a class="primary" href="#initiative">${icon('swords')} ${state.combat?'Resume encounter':'Start encounter'}</a><a class="muted-btn" href="#journal">${icon('notebook-pen')} Session journal</a></div></div>`);
}
function hero(i){
  const h=heroes[i];
  if(!h)return routeHome();
  show(h.name,`<div class="stack"><div class="flex">${face(i).replace('class="face"','class="face big-face"')}<div><h3>Level 5 ${h.role}</h3><p>Armor class ${h.ac}<br>Initiative +${h.bonus}</p></div></div>
  <div class="divider stack"><div>Hit points</div><div class="flex">
  <button class="option" data-hp="-1" aria-label="Take one damage">${icon('minus')}</button>
  <output id="hp" class="large"></output>
  <button class="option" data-hp="1" aria-label="Heal one hit point">${icon('plus')}</button>
  <button class="option" data-hp="full">Full heal</button></div></div>
  <a class="muted-btn" href="#party">${icon('users-round')} View party</a></div>`);
  function update(){
    $('#hp').textContent=state.hp[i]+' / '+h.max;
    $('[data-hp="-1"]').disabled=!state.hp[i];
    $('[data-hp="1"]').disabled=$('[data-hp="full"]').disabled=state.hp[i]===h.max;
    $('#members').innerHTML=members();
  }
  update();
  content.querySelectorAll('[data-hp]').forEach(btn=>btn.onclick=()=>{
    state.hp[i]=btn.dataset.hp==='full'?h.max:Math.max(0,Math.min(h.max,state.hp[i]+Number(btn.dataset.hp)));
    update();save();
  });
}
function journal(){
  show('Session journal',`<div class="stack"><label for="notes"><strong>The Bleeding Spire</strong> · Session 8</label>
  <textarea id="notes" placeholder="Record clues, decisions, and unfinished business…"></textarea>
  <small class="muted" id="saved" role="status">Notes are stored in this browser.</small>
  <a class="muted-btn" href="#campaign">Return to campaign</a></div>`);
  $('#notes').value=state.notes;
  $('#notes').oninput=e=>{state.notes=e.target.value;$('#saved').textContent=save()?'Saved in this browser.':'Browser storage unavailable. Keep a copy before leaving.'};
}
const roll=sides=>1+Math.floor(Math.random()*sides);
function dice(){
  show('Quick roll',`<div class="stack center"><div class="die" aria-live="polite" id="result">${state.rolls[0]?.die===state.die?state.rolls[0].value:'?'}</div>
  <div class="dice-options">${[4,6,8,10,12,20,100].map(n=>`<button class="option" data-die="${n}">d${n}</button>`).join('')}</div>
  <button class="primary" id="roll"></button>
  <div class="divider"><h3>Recent rolls</h3><p class="muted" id="history"></p></div></div>`);
  function sync(){
    content.querySelectorAll('[data-die]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.die)===state.die));
    $('#roll').innerHTML=icon('dices')+' Roll d'+state.die;
    $('#history').textContent=state.rolls.map(r=>'d'+r.die+' → '+r.value).join('   ·   ')||'Roll a die to begin.';
  }
  content.querySelectorAll('[data-die]').forEach(btn=>btn.onclick=()=>{
    state.die=Number(btn.dataset.die);$('#result').textContent='?';sync();save();
  });
  $('#roll').onclick=()=>{
    const value=roll(state.die);
    state.rolls.unshift({die:state.die,value});state.rolls.length=Math.min(state.rolls.length,5);save();
    const result=$('#result');result.textContent=value;result.classList.remove('roll');void result.offsetWidth;result.classList.add('roll');sync();
  };
  sync();
}
function newOrder(){
  return {round:1,turn:0,order:[...heroes,{name:'Tower guard',bonus:1}].map((h,i)=>({i,name:h.name,score:roll(20)+h.bonus})).sort((a,b)=>b.score-a.score)};
}
function initiative(){
  state.combat??=newOrder();save();
  const c=state.combat;
  show('Initiative',`<div class="stack"><div class="flex between"><h3>Round ${c.round}</h3><span class="muted">The tower gate</span></div>
    <div>${c.order.map(({name,score,i},j)=>`<div class="combatant ${j===c.turn?'active':''}"><span class="score">${score}</span>${heroes[i]?face(i):icon('swords')}<strong>${name}</strong>${heroes[i]?`<a class="muted-btn" href="#hero/${i}">${state.hp[i]} HP</a>`:''}${j===c.turn?icon('chevron-right'):''}</div>`).join('')}</div>
    <div class="flex"><button class="option" id="prev" ${c.round===1&&!c.turn?'disabled':''}>${icon('arrow-left')} Previous</button>
    <button class="primary grow" id="next">Next turn ${icon('arrow-right')}</button></div><button class="option" id="reroll">${icon('rotate-ccw')} Reroll initiative</button></div>`);
  function advance(step){
    c.turn+=step;
    if(c.turn===c.order.length){c.round++;c.turn=0}
    if(c.turn<0){c.round--;c.turn=c.order.length-1}
    initiative();$(step>0?'#next':'#prev').focus();
  }
  $('#next').onclick=()=>advance(1);$('#prev').onclick=()=>advance(-1);
  $('#reroll').onclick=()=>{if(confirm('Reroll all initiatives and restart at round 1?')){state.combat=newOrder();initiative()}};
}
const levelName=n=>n?'Level '+n:'Cantrip';
const spellById=new Map(spells.map(s=>[s.index,s]));
const filters={q:'',level:'',school:'',top:0};
let pinned=null;
function spellCard(s){
  const stats=[['Casting time',s.casting_time],['Range',s.range],['Duration',(s.concentration?'Concentration, ':'')+s.duration],['Components',s.components.join(', ')]];
  return `<article class="spell-card"><h3>${s.name}</h3><div class="muted">${levelName(s.level)} · ${s.school}${s.ritual?' · Ritual':''}</div>
  <div class="stats">${stats.map(([label,value])=>`<div><b>${label}</b>${value}</div>`).join('')}</div>
  <div>${s.classes.join(' · ')}</div>${s.material?`<small class="muted">Material — ${s.material}</small>`:''}
  ${s.desc.map(t=>`<p>${escapeText(t)}</p>`).join('')}
  ${s.higher_level?.length?`<strong>At higher levels</strong><p>${escapeText(s.higher_level.join(' '))}</p>`:''}
  </article>`;
}
function spellbook(id){
  const selected=spellById.get(id);
  if(!workspace.open||!$('#results')){
    const schools=[...new Set(spells.map(s=>s.school))].sort();
    show('Spellbook',`<div class="spell-layout"><div class="list-pane">
      <input type="search" id="search" aria-label="Search spells" placeholder="Search spells…" autocomplete="off">
      <div class="filters"><select id="level" aria-label="Spell level"><option value="">All levels</option>${Array.from({length:10},(_,i)=>`<option value="${i}">${levelName(i)}</option>`).join('')}</select>
      <select id="school" aria-label="School"><option value="">All schools</option>${schools.map(s=>`<option>${s}</option>`).join('')}</select></div>
      <small id="count" class="muted" role="status"></small><div id="pin"></div><div id="results"></div>
      </div><div id="spell-detail"></div></div>`,true);
    for(const [key,sel] of [['q','#search'],['level','#level'],['school','#school']]){
      $(sel).value=filters[key];
      $(sel).oninput=e=>{filters[key]=e.target.value;filters.top=0;renderList()};
    }
    $('#results').onscroll=e=>{if(e.target.clientHeight)filters.top=e.target.scrollTop};
    if(!id)$('#search').focus();
  }
  $('.spell-layout').classList.toggle('has-detail',!!selected);
  function renderList(){
    const matches=spells.filter(s=>(filters.level===''||s.level===Number(filters.level))&&(!filters.school||filters.school===s.school)&&s.name.toLowerCase().includes(filters.q.trim().toLowerCase()));
    $('#count').textContent=matches.length+' of '+spells.length+' spells · 5E (2014)';
    $('#results').innerHTML=matches.map(s=>`<a class="entry" href="#spells/${s.index}" aria-current="${s.index===location.hash.split('/')[1]}"><span><b>${s.name}</b><small>${levelName(s.level)} · ${s.school}</small></span>${icon('chevron-right')}</a>`).join('')||'<p>No matches. Try a different name or filter.</p>';
    $('#results').scrollTop=filters.top;
  }
  function renderDetails(){
    $('#pin').innerHTML=pinned?`<button class="option" id="unpin" aria-label="Stop comparing ${pinned.name}">${icon('x')} Comparing ${pinned.name}</button>`:'';
    if(pinned)$('#unpin').onclick=()=>{pinned=null;renderDetails()};
    const detail=$('#spell-detail');
    const compare=pinned&&selected&&pinned!==selected;
    const current=selected||pinned;
    detail.innerHTML=current?`<div class="stack"><div class="flex between">
    <a class="muted-btn mobile-only" href="#spells">${icon('arrow-left')} List</a>
    ${!pinned?'<button class="option" id="compare">Compare with…</button>':'<button class="option" id="stop">End comparison</button>'}</div>
    ${pinned&&!compare?'<p class="muted">Choose a second spell from the list.</p>':''}
    ${compare?`<div class="compare">${spellCard(pinned)}${spellCard(selected)}</div>`:spellCard(current)}</div>`:
    `<div class="stack"><h3>${id?'Spell not found':'Explore the spellbook'}</h3><p class="muted">Select a spell to read its full description or compare it with another spell.</p><div class="flex">${['fireball','magic-missile','cure-wounds'].map(k=>`<a class="option" href="#spells/${k}">${spellById.get(k).name}</a>`).join('')}</div></div>`;
    detail.scrollTop=0;
    if($('#compare'))$('#compare').onclick=()=>{pinned=selected;renderDetails();if(matchMedia('(max-width:820px)').matches)location.hash='spells';else $('#search').focus()};
    if($('#stop'))$('#stop').onclick=()=>{pinned=null;renderDetails()};
  }
  renderList();renderDetails();
}
function about(){
  show('About the demo',`<div class="stack credits"><h3>The Dragon’s Table</h3>
    <p>This single-player demo uses a sample campaign and party. Hit points, prep, notes, initiative, dice and theme are saved in this browser. Use the palette to switch worlds or Escape to return.</p>
    <p>This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at <a href="https://dnd.wizards.com/resources/systems-reference-document">https://dnd.wizards.com/resources/systems-reference-document</a>. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at <a href="https://creativecommons.org/licenses/by/4.0/legalcode">https://creativecommons.org/licenses/by/4.0/legalcode</a>.</p>
    <p>Spell fields adapted from <a href="https://github.com/5e-bits/5e-database">5e-bits</a> · <a href="assets/database-license.txt">MIT license</a>.</p>
    <p>Recolored <a href="https://game-icons.net/1x1/lorc/dragon-head.html">Dragon head by Lorc</a> · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. <a href="assets/lucide-license.txt">Lucide icons</a>. Artwork generated for this demo.</p>
    <p>Open Font License · ${['alegreya','barlow','barlow-condensed','cinzel','rye'].map(f=>`<a href="assets/${f}-license.txt">${f}</a>`).join(', ')}.</p></div>`);
}
function routeHome(){
  history.replaceState(null,'',location.pathname+location.search);
  render();
}
let returnTo;
function render(){
  const [page,id]=location.hash.slice(1).split('/');
  if(!workspace.open&&page&&page!=='home')returnTo=document.activeElement;
  switch(page){
    case 'spells':spellbook(id);break;
    case 'campaign':campaign();break;
    case 'journal':journal();break;
    case 'party':show('Your party',members());break;
    case 'hero':hero(Number(id));break;
    case 'dice':dice();break;
    case 'initiative':initiative();break;
    case 'about':about();break;
    default:
      if(workspace.open){
        workspace.close();
        if(returnTo?.isConnected)returnTo.focus({preventScroll:true});
        else if(returnTo?.hash)document.querySelector('a[href="'+returnTo.hash+'"]')?.focus({preventScroll:true});
      }
  }
}
$('#close').onclick=routeHome;
workspace.oncancel=e=>{e.preventDefault();if(location.hash.startsWith('#spells/'))location.hash='spells';else routeHome()};
for(const dlg of [themes,workspace])dlg.onclick=e=>{
  if(e.target!==dlg)return;
  const r=dlg.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg===themes?themes.close():routeHome();
};
window.addEventListener('hashchange',render);
render();
