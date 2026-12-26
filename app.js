'use strict';
const $ = selector => document.querySelector(selector);
const icon = name => icons[name] || '';
const escapeText = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const worlds = {
  modern: ['Modern', 'The Dragon’s Table'],
  retro: ['Retro', 'Adventurer’s Compendium'],
  ledger: ['Dark fantasy', 'Boneborne Ledger']
};
const sampleHeroes = [
  {name:'Kael',role:'Fighter',max:46,ac:18,bonus:2},
  {name:'Elyra',role:'Ranger',max:38,ac:16,bonus:4},
  {name:'Brom',role:'Cleric',max:42,ac:17,bonus:0},
  {name:'Mira',role:'Wizard',max:28,ac:13,bonus:3}
];
const tasks = ['Review the last session','Prepare a tower encounter','Choose spells for the party'];
const tools = [['spells','Spellbook'],['initiative','Initiative'],['journal','Journal'],['dice','Quick roll']];
const key = 'dragons-table-demo-v1';
const state = {favorites:[],theme:'modern',hp:[39,38,34,21],done:[true,false,false],notes:'',die:20,rolls:[],combat:null};
try {Object.assign(state, JSON.parse(localStorage.getItem(key)))} catch {}
function save(){
  try {localStorage.setItem(key,JSON.stringify(state));return true}
  catch {return false}
}
const workspace=$('#workspace'), themes=$('#themes'), content=$('#content');
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
function setTheme(id){
  state.theme=id;
  refreshMagicArt();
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
loadParty();
refreshParty();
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
function about(){
  show('About the demo',`<div class="stack credits"><h3>The Dragon’s Table</h3>
    <p>This single-player demo uses a sample campaign and party. Characters, portraits, hit points, prep, notes, initiative, dice and theme are saved in this browser. Clearing site data removes them. Use the palette to switch worlds or Escape to return.</p>
    <p>This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at <a href="https://dnd.wizards.com/resources/systems-reference-document">https://dnd.wizards.com/resources/systems-reference-document</a>. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at <a href="https://creativecommons.org/licenses/by/4.0/legalcode">https://creativecommons.org/licenses/by/4.0/legalcode</a>.</p>
    <p>Spell fields adapted from <a href="https://github.com/5e-bits/5e-database">5e-bits</a> · <a href="assets/database-license.txt">MIT license</a>.</p>
    <p>Recolored <a href="https://game-icons.net/1x1/lorc/dragon-head.html">Dragon head by Lorc</a> · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>. <a href="assets/lucide-license.txt">Lucide icons</a>. Artwork generated for this demo.</p>
    <p>Open Font License · ${['alegreya','barlow','barlow-condensed','cinzel','rye'].map(f=>`<a href="assets/${f}-license.txt">${f}</a>`).join(', ')}.</p></div>`);
}
function routeHome(){
  if(!leaveEditor())return;
  history.replaceState(null,'',location.pathname+location.search);
  render();
}
let returnTo;
function render(){
  if(!leaveEditor()){
    history.replaceState(null,'',editing.hash);
    return;
  }
  const [page,id]=location.hash.slice(1).split('/');
  if(!workspace.open&&page&&page!=='home')returnTo=document.activeElement;
  switch(page){
    case 'spells':spellbook(id);break;
    case 'campaign':campaign();break;
    case 'journal':journal();break;
    case 'party':party();break;
    case 'new':editor();break;
    case 'edit':editor(Number(id));break;
    case 'hero':hero(Number(id));break;
    case 'dice':dice();break;
    case 'initiative':initiative();break;
    case 'about':about();break;
    default:
      if(workspace.open){
        magicObserver.disconnect();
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
