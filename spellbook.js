'use strict';
// Atlas positions are tied to stable SRD order, independent of filtering.
const spellById = new Map(spells.map(s=>[s.index,s]));
const spellNumber = new Map(spells.map((s,i)=>[s.index,i]));
const levelName = n => n ? 'Level '+n : 'Cantrip';
const schoolEmblems = {
  Abjuration:'shield', Conjuration:'orbit', Divination:'eye', Enchantment:'heart',
  Evocation:'flame', Illusion:'venetian-mask', Necromancy:'skull', Transmutation:'gem'
};
const filters={q:'',level:'',school:'',role:'',saved:false,top:0};
let pinned=null, lastViewed=null;
const magicObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    const el=entry.target;
    if(entry.isIntersecting){
      el.dataset.near='yes';
      paintMagic(el);
    } else {
      delete el.dataset.near;
    }
  }
},{rootMargin:'380px 0px'});

// Related spells share selected subjects in this demo, e.g. Shield and
// Shield of Faith borrow magical barriers. Each uses the current art style.
const relatedArt = [
  11,143,93,39,203,204,42,92,164,60,
  69,5,66,20,99,98,53,191,43,211,
  122,63,38,146,73,138,14,80,219,187,
  88,224,129,137,48,76,199,7,245,13,
  162,9,169,158,117,227,50,94,220,2,
  4,62,26,215,131,147,68,81,148
];
function paintMagic(el){
  const number=Number(el.dataset.art);
  const i=number<260?number:relatedArt[number-260];
  const page=Math.floor(i/20);
  const sheet=magicAtlases[state.theme+page]?state.theme+page:'ledger'+page;
  if(el.dataset.sheet===sheet)return;
  if(!magicAtlases[sheet])return;
  const [xs,ys]=magicAtlases[sheet];
  const x=i%5,y=Math.floor(i%20/5);
  // Inset from the measured seams to keep neighbouring illustrations out.
  const w=xs[x+1]-xs[x]-12,h=ys[y+1]-ys[y]-12;
  const W=xs.at(-1),H=ys.at(-1);
  el.style.backgroundSize=(100*W/w)+'% '+(100*H/h)+'%';
  el.style.backgroundPosition=(100*(xs[x]+6)/(W-w))+'% '+(100*(ys[y]+6)/(H-h))+'%';
  el.style.backgroundImage='url("assets/magic/'+sheet+'.webp")';
  el.dataset.sheet=sheet;
}
function refreshMagicArt(){
  document.querySelectorAll('[data-art]').forEach(el=>{
    if(el.dataset.near)paintMagic(el);
    else {el.style.backgroundImage='';delete el.dataset.sheet}
  });
}
function watchArt(root){
  magicObserver.disconnect();
  root.querySelectorAll('[data-art]').forEach(el=>magicObserver.observe(el));
}
function illustration(s){
  return `<span class="spell-art" data-art="${spellNumber.get(s.index)}" aria-hidden="true"></span>`;
}
function school(s){
  return `<span class="school">${icon(schoolEmblems[s.school])}${s.school}</span>`;
}
function bookmark(s){
  const chosen=state.favorites.includes(s.index);
  return `<button class="save-spell" data-save="${s.index}" aria-pressed="${chosen}" aria-label="Bookmark ${s.name}" title="${chosen?'Remove bookmark':'Bookmark spell'}">${icon('bookmark')}</button>`;
}
function galleryCard(s){
  return `<div class="collector" data-school="${s.school}">
    <a class="entry" href="#spells/${s.index}">
      <span class="art-window">${illustration(s)}</span>
      <span class="spell-label"><strong>${s.name}</strong><span class="spell-meta">${school(s)}<small>${levelName(s.level)}</small></span></span>
    </a>${bookmark(s)}
  </div>`;
}
// Only roll explicit dice in the reference text. Modifier rules stay visible.
function spellText(t){
  const text=escapeText(t).replace(/\*\*\*([^*]+)\*\*\*/g,'<strong>$1</strong>');
  return text.replace(/\b(\d{1,3})d(4|6|8|10|12|20|100)\b/gi,(dice,n,d)=>
    `<button class="inline-roll" aria-label="Roll ${dice}" data-count="${n}" data-sides="${d}">${icon('dices')}${dice}</button><output class="dice-result" aria-live="polite"></output>`);
}
function spellCard(s){
  const stats=[['clock','Casting time',s.casting_time],['target','Range',s.range],['hourglass','Duration',(s.concentration?'Concentration, ':'')+s.duration],['gem','Components',s.components.join(', ')]];
  return `<article class="spell-card" data-school="${s.school}">
    <div class="spell-cover">
      <div class="cover-image">${illustration(s)}${bookmark(s)}</div>
      <div class="cover-type"><h3>${s.name}</h3><div class="spell-meta">${school(s)}<small>${levelName(s.level)}${s.ritual?' · Ritual':''}</small></div></div>
    </div>
    <div class="spell-body">
      <div class="stats">${stats.map(([emblem,label,value])=>`<div><b>${icon(emblem)} ${label}</b>${value}</div>`).join('')}</div>
      <div class="class-line">${s.classes.map(c=>`<span>${c}</span>`).join('')}</div>
      ${s.material?`<p class="material"><b>Material</b> · ${escapeText(s.material)}</p>`:''}
      <div class="text-flow">${s.desc.map(t=>`<p>${spellText(t)}</p>`).join('')}
      ${s.higher_level?.length?`<h4>At higher levels</h4><p>${spellText(s.higher_level.join(' '))}</p>`:''}</div>
    </div>
  </article>`;
}
function filteredSpells(){
  const term=filters.q.trim().toLowerCase();
  return spells.filter(s=>(filters.level===''||s.level===Number(filters.level))&&
    (!filters.school||filters.school===s.school)&&(!filters.role||s.classes.includes(filters.role))&&
    (!filters.saved||state.favorites.includes(s.index))&&s.name.toLowerCase().includes(term));
}
function resetFilters(){
  Object.assign(filters,{q:'',level:'',school:'',role:'',saved:false,top:0});
  syncControls();
  renderGallery();
}
function syncControls(){
  for(const [key,sel] of [['q','#search'],['level','#level'],['school','#school'],['role','#role']]){
    $(sel).value=filters[key];
    $(sel).oninput=e=>{filters[key]=e.target.value;filters.top=0;renderGallery()};
  }
}
function updateSaved(){
  $('#saved-spells').setAttribute('aria-pressed',filters.saved);
  $('#saved-spells').innerHTML=icon('bookmark')+'<span>Saved</span> '+state.favorites.length;
  $('#saved-spells').title=filters.saved?'Show all spells':'Show saved spells';
}
function renderGallery(){
  const matches=filteredSpells();
  updateSaved();
  $('#count').textContent=matches.length+' of '+spells.length+' spells';
  $('#draw').disabled=!matches.length;
  const active=filters.level||filters.q||filters.role||filters.school||filters.saved;
  $('#reset-spells').hidden=!active;
  $('#pin').innerHTML=pinned?`<button class="unpin" id="unpin" title="Cancel comparison">${icon('scale')} Comparing ${pinned.name} ${icon('x')}</button>`:'';
  if(pinned)$('#unpin').onclick=()=>{pinned=null;renderGallery()};
  const results=$('#results');
  results.innerHTML=matches.map(galleryCard).join('')||`<div class="no-spells">${icon('book-open')}<h3>${filters.saved&&!state.favorites.length?'No saved spells yet':'No matching spells'}</h3>
    <p>${filters.saved&&!state.favorites.length?'Use the bookmark on a spell card to keep it here.':'Try a different name, level, school or class.'}</p><button class="option" id="show-all">Show all spells</button></div>`;
  if($('#show-all'))$('#show-all').onclick=resetFilters;
  results.scrollTop=filters.top;
  watchArt(results);
}
function drawSpell(){
  const pool=filteredSpells();
  const eligible=pool.filter(s=>s!==pinned&&s!==lastViewed);
  const from=eligible.length?eligible:pool;
  if(from.length)location.hash='spells/'+from[Math.floor(Math.random()*from.length)].index;
}
function updateBookmark(btn){
  const id=btn.dataset.save;
  const chosen=!state.favorites.includes(id);
  state.favorites=chosen?[...state.favorites,id]:state.favorites.filter(i=>i!==id);
  save();
  btn.setAttribute('aria-pressed',chosen);
  btn.title=chosen?'Remove bookmark':'Bookmark spell';
  updateSaved();
  if(filters.saved&&!$('.spell-layout').classList.contains('has-detail'))renderGallery();
}
function rollInText(btn){
  const dice=Array.from({length:Number(btn.dataset.count)},()=>roll(Number(btn.dataset.sides)));
  const out=btn.nextElementSibling;
  out.textContent=' = '+dice.reduce((a,b)=>a+b,0);
  out.title=dice.join(' + ');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    out.animate([{transform:'scale(1.35) rotate(-5deg)'},{transform:'scale(1)'}],{duration:330});
  }
}
function buildBook(){
  const schools=[...new Set(spells.map(s=>s.school))].sort();
  const classes=[...new Set(spells.flatMap(s=>s.classes))].sort();
  show('Spellbook',`<div class="spell-layout">
    <div class="list-pane">
      <div class="spell-controls">
        <label class="spell-search">${icon('search')}<input type="search" id="search" aria-label="Search spells" placeholder="Search spells…" autocomplete="off"></label>
        <select id="level" aria-label="Spell level"><option value="">All levels</option>${Array.from({length:10},(_,i)=>`<option value="${i}">${levelName(i)}</option>`).join('')}</select>
        <select id="school" aria-label="School"><option value="">All schools</option>${schools.map(s=>`<option>${s}</option>`).join('')}</select>
        <select id="role" aria-label="Class"><option value="">All classes</option>${classes.map(c=>`<option>${c}</option>`).join('')}</select>
        <button id="saved-spells" aria-label="Show saved spells"></button>
        <button class="primary" id="draw">${icon('shuffle')}Draw a spell</button>
      </div>
      <div class="result-summary"><span id="count" role="status"></span><button id="reset-spells">Clear filters</button><div id="pin"></div></div>
      <div id="results" tabindex="0" aria-label="Spells"></div>
    </div>
    <div id="spell-detail"></div>
  </div>`,true);
  $('#title').innerHTML='<span class="book-emblem" aria-hidden="true"></span>Spellbook <small>5E (2014)</small>';
  syncControls();
  $('#saved-spells').onclick=()=>{filters.saved=!filters.saved;filters.top=0;renderGallery()};
  $('#reset-spells').onclick=resetFilters;
  $('#draw').onclick=drawSpell;
  $('#results').onscroll=e=>{if(e.target.clientHeight)filters.top=e.target.scrollTop};
  $('.spell-layout').onclick=e=>{
    const btn=e.target.closest('button');
    if(btn?.dataset.save)updateBookmark(btn);
    if(btn?.dataset.sides)rollInText(btn);
  };
}
function spellbook(id){
  const selected=spellById.get(id);
  const fresh=!workspace.open||!$('#results');
  if(fresh)buildBook();
  $('.spell-layout').classList.toggle('has-detail',!!selected);
  const detail=$('#spell-detail');
  if(!selected){
    detail.replaceChildren();
    renderGallery();
    if(id)$('#count').textContent='Spell not found · '+$('#count').textContent;
    if(!fresh&&lastViewed){
      const prev=$('#results [href="#spells/'+lastViewed.index+'"]');
      if(prev)prev.focus({preventScroll:true});
    }
    return;
  }
  lastViewed=selected;
  const compare=pinned&&pinned!==selected;
  const pool=filteredSpells();
  const currentIndex=pool.indexOf(selected);
  detail.innerHTML=`<div class="detail-controls">
    <a class="back-book" href="#spells">${icon('arrow-left')} <span>Spellbook</span></a>
    <button id="${pinned?'stop':'compare'}">${icon('scale')} ${pinned?'End comparison':'Compare'}</button>
    ${pool.length>1&&currentIndex!==-1?`<div class="page-arrows"><a aria-label="Previous spell" href="#spells/${pool[(currentIndex+pool.length-1)%pool.length].index}">${icon('chevron-left')}</a><a aria-label="Next spell" href="#spells/${pool[(currentIndex+1)%pool.length].index}">${icon('chevron-right')}</a></div>`:''}
  </div>
  <div class="reading${compare?' compare':''}" tabindex="0">${compare?spellCard(pinned):''}${spellCard(selected)}</div>`;
  if($('#compare'))$('#compare').onclick=()=>{pinned=selected;location.hash='spells'};
  if($('#stop'))$('#stop').onclick=()=>{pinned=null;spellbook(id)};
  watchArt(detail);
  $('.back-book').focus({preventScroll:true});
}
