import {drawTown} from './art.js';

const main=document.querySelector('main');
const paths={
  book:'<path d="M3 4.5q5-1.6 9 1.5 4-3.1 9-1.5v14q-5-1.4-9 1.5-4-2.9-9-1.5zM12 6v14"/>',
  notebook:'<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M9 3v18M3 7h4m-4 5h4m-4 5h4m5-9h5m-5 4h4"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  cards:'<rect x="8" y="6" width="12" height="15" rx="2"/><path d="M5 17 3 4q0-1 2-1l10-1m-4 9h6m-6 4h4"/>',
  library:'<path d="M3 5h4v15H3zM10 4h4v16h-4zM16 6l3-1 4 14-3 1z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m3 0h3"/>',
  pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0z"/><circle cx="12" cy="10" r="2.4"/>',
  pencil:'<path d="m4 16 11-11 4 4L8 20l-5 1zM13 7l4 4m-2-6 2-2 4 4-2 2"/>',
  chat:'<path d="M14 15H8l-5 4v-5a6.5 6.5 0 0 1 3-12h6a6.5 6.5 0 0 1 2 13zM10 18h6l4 3v-4a6 6 0 0 0 1-9"/><path d="M6 7h7m-7 4h5"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18m-16-5q7 3 14 0M5 17q7-3 14 0"/>',
  briefcase:'<rect x="2.5" y="7" width="19" height="14" rx="2"/><path d="M8 7V5q0-2 2-2h4q2 0 2 2v2M3 12q9 5 18 0m-11 1h4v3h-4z"/>',
  city:'<path d="M2 21h20M4 20V9l4-3 4 3v11m0-7h8v8M6 11h1m2 0h1m-4 4h1m2 0h1m5 1h2m-1-3V5l2-3 2 3v8"/>',
  repeat:'<path d="M3 10a9 9 0 0 1 15-5l2 2M20 3v5h-5M21 14a9 9 0 0 1-15 5l-2-2m0 4v-5h5"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',back:'<path d="m15 5-7 7 7 7"/>',
  leaf:'<path d="M5 20q4-8 12-15M7 15c-5-9 3-11 13-12 0 10-3 17-11 15M12 10l1-5m-3 9 6-2"/>',
  check:'<path d="m4 12 5 5L20 6"/>',list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
  mark:'<path d="M6 3h12v18l-6-4-6 4z"/>',external:'<path d="M13 4h7v7m0-7-10 10M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>'
};
function icon(name){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||'')+'</svg>';}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function link(hash,content,cl=''){return '<a class="'+cl+'" href="#'+hash+'">'+content+'</a>';}
function btn(id,label,cl='button'){return '<button type="button" class="'+cl+'" id="'+id+'">'+label+'</button>';}
const $=s=>main.querySelector(s);
const on=(selector,event,fn)=>$(selector)?.addEventListener(event,fn);
let dash, flush=null, routeGeneration=0, toastTimer;
function notify(msg){const n=document.querySelector('#notice');n.textContent=msg;n.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,4500);}
async function api(url,body){
  const res=await fetch('/api/'+url,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();
  if(!res.ok)throw Object.assign(new Error(data.error||'Не вдалося завантажити дані.'),{status:res.status});
  return data;
}
window.addEventListener('unhandledrejection',e=>{notify(e.reason?.message||'Не вдалося виконати дію.');});
function header(section){
  const nav=(hash,label,ic,group)=>link(hash,icon(ic)+label,section===group?'active':'');
  document.querySelector('#header').innerHTML='<div class="bar">'+link('home','<span class="logo"><svg viewBox="0 0 38 40" aria-hidden="true"><path fill="#526f56" d="M6 7 28 3l4 27-22 5z"/><path fill="#d2b37f" d="m10 8 22-2 2 27-22 2z"/><rect x="5" y="8" width="24" height="28" rx="3" fill="#355440"/><path fill="none" stroke="#e5e8d2" stroke-width="1.4" d="M10 8v28m5-20h9m-9 4h7"/><path d="m21 8 4-.1v6l-2-1.8-2 1.8z" fill="#d9b677"/></svg></span><strong>Caiet.</strong><small>Румунська мова</small>','brand')+'<nav aria-label="Головне меню">'+nav('home','Кабінет','grid','home')+nav('words','Словник','cards','words')+nav('books','Матеріали','library','books')+'</nav>'+link('import',icon('plus')+'Вставити з Telegram','import-link')+'</div>';
}
const topicIcons=['chat','globe','briefcase','city'];
const current=()=>dash.lessons.find(l=>l.id===dash.current);
const lessonBy=id=>dash.lessons.find(l=>l.id===+id);
const tile=l=>'<span class="tile t'+((l.id-1)%4+1)+'">'+icon(topicIcons[(l.id-1)%4])+'</span>';
const plural=(n,forms)=>forms[new Intl.PluralRules('uk').select(n)]??forms.other;
const wordCount=n=>n+' '+plural(n,{one:'слово',few:'слова',many:'слів',other:'слова'});
const exLabel=e=>e.type==='gap'?'Заповнити пропуск':e.language==='uk'?'Перекласти текст':'Перекласти речення';
function nextRoute(l){return l.next?'exercise/'+l.id+'/'+l.next.id:'lesson/'+l.id;}
function home(){
  const l=current(),due=dash.lessons.reduce((sum,r)=>sum+r.due,0);
  if(!l){
    main.innerHTML='<h1>Мій кабінет</h1><section class="panel spacer"><p class="lede">Додайте перший урок, щоб зібрати слова й почати повторення.</p>'+link('import/new',icon('plus')+'Додати урок','button')+'</section>';
    return;
  }
  const date=new Intl.DateTimeFormat('uk',{day:'numeric',month:'long',weekday:'long'}).format(new Date(dash.date+'T12:00:00'));
  const stat=(ic,label,count,total)=>'<div class="stat"><div class="stat-line">'+icon(ic)+label+'</div><b>'+count+'</b> / '+total+'<div class="progress"><span style="width:'+(total?100*count/total:0)+'%"></span></div></div>';
  main.innerHTML='<div class="heading-line"><h1>Мій кабінет</h1><span class="date">'+icon('calendar')+esc(date)+'</span></div><div class="dashboard-grid"><section class="hero"><canvas id="town" aria-hidden="true"></canvas><div class="hero-info"><div class="kicker">'+icon('mark')+'Поточний урок · '+String(l.id).padStart(2,'0')+'</div><h2>'+esc(l.title)+'</h2><p class="ro" lang="ro">'+esc(l.romanian)+'</p><p class="next">'+icon(l.next?'pencil':'book')+(l.next?'Далі · '+exLabel(l.next):wordCount(l.words)+' у словнику')+'</p>'+link(nextRoute(l),'Продовжити урок '+l.id,'button')+'</div></section><section class="review-panel"><div class="kicker">'+icon('repeat')+'Повторення</div><div class="card-art" aria-hidden="true"><i class="mini-card"></i><i class="mini-card"></i><i class="mini-card">'+icon('leaf')+'</i></div><h2>Картки на сьогодні</h2><div class="review-number">'+due+'</div><span class="due-label">'+plural(due,{one:'слово',few:'слова',many:'слів',other:'слова'})+' до повторення</span>'+btn('start-review',icon('cards')+'Повторити слова','outline')+'</section></div><div class="sectionhead"><h2>Мої уроки <span class="count">'+dash.lessons.length+'</span></h2>'+link('import/new',icon('plus')+'Додати урок','subtle')+'</div><div class="lesson-list">'+dash.lessons.map(r=>link('lesson/'+r.id,'<div class="lesson-name">'+tile(r)+'<div><div class="mini-label"><span class="smallcaps">Урок '+String(r.id).padStart(2,'0')+'</span>'+(r.id===l.id?'<span class="current-tag">Поточний</span>':'')+'</div><strong>'+esc(r.title)+'</strong></div></div>'+stat('cards','Засвоєно слів',r.mastered,r.words)+stat('pencil','Виконано вправ',r.completed,r.exercises)+'<span class="chev">'+icon('chevron')+'</span>','lesson-row'+(r.id===l.id?' current':''))).join('')+'</div><div class="endcap"><span class="flag"></span>Румунська мова · Рівень I</div>';
  drawTown($('#town'));on('#start-review','click',()=>startReview(0));
}
function back(hash,label){return link(hash,icon('back')+label,'back');}
function bookLinks(l){
  const book=(key,name,page,cl)=>'<a class="book panel" href="/books/'+key+'.pdf#page='+page+'" target="_blank" rel="noopener"><span class="tile '+cl+'">'+icon('book')+'</span><span><b>'+name+'</b><small>Limba care ne unește · с. '+page+'</small></span><span class="end">'+icon('external')+'</span></a>';
  const links=[
    ['manual','Підручник',l.manual||1,'t4'],
    ['workbook','Робочий зошит',l.workbook||1,'t3']
  ].filter(([key])=>dash.books.includes(key)).map(args=>book(...args));
  return links.length?'<div class="books">'+links.join('')+'</div>':'';
}
function lessonView(l,tab='practice'){
  const stats=lessonBy(l.id);
  const tabs=[['practice','Практика'],['words','Слова'],['materials','Матеріали']];
  main.innerHTML=back('home','Мій кабінет')+'<div class="tools"><div><div class="kicker">Урок '+l.id+'</div><h1>'+esc(l.title)+'</h1></div>'+(l.id===dash.current?'<span class="pill">Поточний урок</span>':btn('pin',icon('mark')+'Зробити поточним','outline'))+'</div><p class="lede">'+esc(l.description)+'</p><div class="tabs">'+tabs.map(([k,t])=>link('lesson/'+l.id+'/'+k,t,k===tab?'on':'')).join('')+'</div><div id="body"></div>';
  on('#pin','click',async()=>{await api('current/'+l.id,{});await route();});
  const body=$('#body');
  if(tab==='words'){
    body.innerHTML='<div class="sectionhead"><h2>Словник уроку</h2>'+btn('review',icon('cards')+'Повторити слова','outline')+'</div><div id="wordlist"></div>';
    wordList(l.rows.filter(r=>r.type==='word'));on('#review','click',()=>startReview(l.id));return;
  }
  if(tab==='materials'){
    body.innerHTML='<div class="stack">'+l.rows.filter(r=>r.type==='note').map(r=>'<div class="panel preserve">'+esc(r.prompt)+'</div>').join('')+bookLinks(l)+link('import/'+l.id,icon('plus')+'Додати матеріал','outline')+'</div>';return;
  }
  const exercises=l.rows.filter(r=>['gap','translation'].includes(r.type));
  body.innerHTML='<div class="sectionhead"><h2>Вправи</h2><span class="muted">Виконано '+stats.completed+' із '+exercises.length+'</span></div><div class="lined">'+(exercises.map((r,i)=>link('exercise/'+l.id+'/'+r.id,icon(r.done?'check':'pencil')+'<div><span class="smallcaps">'+(i+1)+' · '+exLabel(r)+'</span><div class="entry-title">'+esc(r.prompt.slice(0,115))+(r.prompt.length>115?'…':'')+'</div></div><span class="end">'+icon('chevron')+'</span>','entry')).join('')||'<p class="empty">Вправ поки немає.</p>')+'</div>';
}
function wordList(rows){
  $('#wordlist').innerHTML='<div class="lined">'+(rows.map(r=>'<div class="entry word-row"><strong lang="ro">'+esc(r.answers[0])+'</strong><span>'+esc(r.prompt)+'</span><span class="pill">'+(r.stage>=4?'Засвоєно':r.due?'Повторюю':'Нове')+'</span></div>').join('')||'<div class="empty">Слів не знайдено.</div>')+'</div>';
}
function dictionary(rows){
  main.innerHTML='<div class="tools"><h1>Мій словник</h1>'+btn('review',icon('cards')+'Повторити слова','outline')+'</div><div class="filters"><input id="query" type="search" aria-label="Пошук слова" placeholder="Знайти українською або румунською"><select id="filter" aria-label="Урок"><option value="">Усі уроки</option>'+dash.lessons.map(l=>'<option value="'+l.id+'">'+l.id+' · '+esc(l.title)+'</option>').join('')+'</select></div><div id="wordlist"></div>';
  const filter=()=>{const q=$('#query').value.toLocaleLowerCase().trim();wordList(rows.filter(r=>(!$('#filter').value||r.lesson===+$('#filter').value)&&[r.prompt,...r.answers].some(s=>s.toLocaleLowerCase().includes(q))));};filter();on('#query','input',filter);on('#filter','change',filter);on('#review','click',()=>startReview(+$('#filter').value||0));
}
function library(){
  main.innerHTML='<h1>Матеріали</h1><div class="spacer">'+(bookLinks({})||'<p class="muted">Локальні PDF ще не додано.</p>')+'</div>'+
    (dash.lessons.length?'<div class="sectionhead"><h2>Матеріали уроків</h2></div><div class="lined">'+dash.lessons.map(l=>link('lesson/'+l.id+'/materials',tile(l)+'<div><span class="smallcaps">Урок '+l.id+'</span><div>'+esc(l.title)+'</div></div><span class="end">'+icon('chevron')+'</span>','entry')).join('')+'</div>':'');
}
function accentHint(value,answers){
  const tidy=s=>s.trim().replace(/\s+/gu,' ').normalize('NFC').toLocaleLowerCase('ro').replaceAll('ş','ș').replaceAll('ţ','ț');
  const folded=s=>tidy(s).normalize('NFD').replace(/\p{M}/gu,'');
  const answer=answers.find(a=>folded(a)===folded(value));
  if(!answer)return '';
  const typed=[...tidy(value)];
  return '<span class="spelling" lang="ro">'+[...tidy(answer)].map((c,i)=>c===typed[i]?esc(c):'<mark>'+esc(c)+'</mark>').join('')+'</span>';
}
const keys=()=>'<div class="keys" aria-label="Румунські літери">'+[...'ăâîșț'].map(c=>'<button type="button" data-key="'+c+'" aria-label="Вставити '+c+'">'+c+'</button>').join('')+'</div>';
function enableKeys(field){
  main.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('mousedown',e=>e.preventDefault());b.onclick=()=>{field.setRangeText(b.dataset.key,field.selectionStart,field.selectionEnd,'end');field.focus();field.dispatchEvent(new Event('input',{bubbles:true}));};});
}
function exercise(l,id){
  const exercises=l.rows.filter(r=>['gap','translation'].includes(r.type)),index=exercises.findIndex(r=>r.id===id),r=exercises[index];
  if(!r)throw Error('Вправу не знайдено.');
  const next=exercises.slice(index+1).find(x=>!x.done)??exercises.slice(0,index).find(x=>!x.done);
  const nextLink=link(next?'exercise/'+l.id+'/'+next.id:'lesson/'+l.id,next?'Наступна вправа':'До уроку','button');
  const label=r.type==='gap'?'Заповніть пропуск':r.language==='uk'?'Перекладіть українською':'Перекладіть румунською';
  const key='caiet:draft:'+id;
  let cache;try{cache=JSON.parse(localStorage.getItem(key));}catch{}
  const initial=cache?.base===r.revision?cache.text:r.response;
  main.innerHTML='<div class="narrow">'+back('lesson/'+l.id,'Урок '+l.id+' · '+esc(l.title))+'<h1>'+label+'</h1><section class="panel focusbox"><div class="row-between"><span class="kicker">'+icon('pencil')+'Практика</span><span class="muted">Вправа '+(index+1)+' із '+exercises.length+'</span></div><div class="progress"><span style="width:'+100*(index+1)/exercises.length+'%"></span></div><h2 class="'+(r.prompt.length>170?'long':'')+'" lang="'+(r.language==='uk'||r.type==='gap'?'ro':'uk')+'">'+esc(r.prompt)+'</h2><form id="answerform"><label class="answer">Ваша відповідь'+(r.type==='translation'?'<textarea id="answer" rows="4" placeholder="Ваш переклад…"></textarea>':'<input id="answer" autocomplete="off" placeholder="Введіть слово…">')+'</label>'+(r.language==='uk'?'':keys())+'<div id="result" aria-live="polite"></div><div class="actions spacer"><span id="controls"></span><small id="saved" class="muted" role="status"></small></div></form></section></div>';
  const field=$('#answer'),status=$('#saved'),result=$('#result'),controls=$('#controls');field.value=initial;
  let revision=r.revision,stored=r.response,timer,queue=Promise.resolve(),completed=!!r.done;
  function primary(){
    controls.innerHTML=completed
      ? nextLink+(r.type==='translation'?' '+btn('reopen','Скасувати виконання','outline'):'')
      : '<button type="submit" class="button">'+(r.type==='gap'?'Перевірити':'Звірити зі зразком')+'</button>';
    on('#reopen','click',()=>changeCompletion('reopen'));
  }
  primary();if(completed)status.textContent='Виконано';
  function enqueue(action){
    const value=field.value;
    const task=queue.then(async()=>{
      if(action==='draft'&&value===stored)return;
      const out=await api('exercise/'+id,{value,revision,action});
      revision=out.revision;stored=value;
      if(field.value===stored){localStorage.removeItem(key);status.textContent=out.done?'Виконано':'Збережено';}
      else localStorage.setItem(key,JSON.stringify({text:field.value,base:revision}));
      return out;
    });
    queue=task.catch(()=>{});return task;
  }
  const save=()=>{clearTimeout(timer);return enqueue('draft');};flush=save;
  async function changeCompletion(action){
    const buttons=[...controls.querySelectorAll('button')];
    buttons.forEach(button=>button.disabled=true);
    try{
      const out=await enqueue(action);
      completed=!!out.done;
      primary();
      status.textContent=completed?'Виконано':'Позначку про виконання скасовано';
      if(!completed){result.innerHTML='';field.focus();}
    }finally{buttons.forEach(button=>button.disabled=false);}
  }
  const dirty=()=>{localStorage.setItem(key,JSON.stringify({text:field.value,base:revision}));status.textContent='Зберігаю…';result.innerHTML='';primary();clearTimeout(timer);timer=setTimeout(()=>save().catch(e=>{status.textContent=e.message;}),250);};
  field.addEventListener('input',dirty);if(initial!==stored)dirty();
  enableKeys(field);
  on('#answerform','submit',async e=>{
    e.preventDefault();if(completed)return;
    if(!field.value.trim()){field.focus();return;}
    clearTimeout(timer);
    const sub=controls.querySelector('button');if(sub)sub.disabled=true;
    try{
      const answer=await enqueue('check');
      if(answer.result==='sample'){
        result.innerHTML='<div class="feedback"><b>Можливий переклад</b><p class="preserve">'+esc(r.answers.join(' / '))+'</p></div>';
        controls.innerHTML=btn('accept',icon('check')+'Мій переклад передає зміст')+' '+btn('retry','Ще попрацювати','outline');
        on('#retry','click',()=>{result.innerHTML='';primary();field.focus();});
        on('#accept','click',()=>changeCompletion('complete'));
      }else if(answer.result==='correct'){completed=true;result.innerHTML='<div class="feedback">Правильно!</div>';primary();}
      else result.innerHTML='<div class="feedback warn">'+(answer.result==='accents'?'Перевірте діакритичні знаки у слові. '+accentHint(field.value,r.answers):'Спробуйте ще раз.')+'</div>';
    }finally{if(sub)sub.disabled=false;}
  });
}
async function startReview(lesson){
  const s=await api('review',{lesson});
  if(!s.id){notify('На сьогодні всі слова повторено.');return;}
  location.hash='review/'+s.id;
}
function review(s,revealed=false,hint=''){
  const isWrite=s.phase==='write', card=isWrite?s.hard[s.written]:s.cards[s.index];
  const returnTo=s.scope?'lesson/'+s.scope+'/words':'home';
  const frame=body=>'<div class="narrow">'+(s.finished?'':back(returnTo,'Вийти з повторення'))+'<h1>Повторення слів</h1><section class="panel focusbox flash">'+body+'</section></div>';
  if(s.finished){main.innerHTML=frame('<div class="kicker">'+icon('check')+'Сесію завершено</div><h2>Готово на сьогодні</h2><p>Повторено '+wordCount(s.cards.length)+'. Слів для додаткової практики: '+s.hard.length+'.</p><div class="spacer">'+link(returnTo,s.scope?'До слів уроку':'До кабінету','button')+'</div>');return;}
  const pos=isWrite?s.written:s.index,total=isWrite?s.hard.length:s.cards.length;
  const writeForm='<form id="write-form"><label class="answer"><input id="answer" aria-label="Румунський переклад" aria-describedby="write-feedback" autocomplete="off" placeholder="Ваш переклад"></label>'+keys()+'<div id="write-feedback" aria-live="polite"></div><div class="actions"><button type="submit" class="button">Перевірити</button>'+btn('show-word','Показати відповідь','outline')+btn('skip-word','Пропустити','subtle')+'</div></form>';
  main.innerHTML=frame('<div class="row-between"><span class="kicker">'+icon(isWrite?'pencil':'cards')+(isWrite?'Письмове повторення':'Картки')+'</span><span class="muted">'+(pos+1)+' із '+total+'</span></div><div class="progress"><span style="width:'+100*pos/total+'%"></span></div><p class="muted">'+(isWrite?'Напишіть румунською':'Пригадайте румунською')+'</p><div class="flashword">'+esc(card.prompt)+'</div>'+(isWrite?writeForm:revealed?'<p class="translation" lang="ro">'+esc(card.answers.join(' / '))+'</p><div class="actions">'+btn('again','Ще вчу','outline')+btn('known',icon('check')+'Пам’ятаю')+'</div>':btn('reveal','Показати переклад'))+(hint?'<p class="foot" role="status">'+esc(hint)+'</p>':''));
  let busy=false;
  async function act(action,value=''){
    if(busy)return;busy=true;
    const activeRoute=routeGeneration;
    try{const updated=await api('review/'+s.id,{action,value,revision:s.revision});
      if(activeRoute!==routeGeneration || location.hash!=='#review/'+s.id)return;
      if(isWrite&&['wrong','accents'].includes(updated.result)){
        s=updated;$('#write-feedback').innerHTML='<div class="feedback warn">'+(s.result==='accents'?'Перевірте ă, â, î, ș або ț у відповіді. '+accentHint(value,card.answers):'Спробуйте пригадати ще раз.')+'</div>';$('#answer').focus();
      }else review(updated,false,action==='write'?'Правильно!':'');
    }catch(e){
      if(action!=='write'||e.status!==400)throw e;
      if(activeRoute!==routeGeneration || location.hash!=='#review/'+s.id)return;
      $('#write-feedback').innerHTML='<div class="feedback warn">'+esc(e.message)+'</div>';
      $('#answer').focus();
    }finally{busy=false;}
  }
  on('#reveal','click',()=>review(s,true));on('#again','click',()=>act('again'));on('#known','click',()=>act('known'));
  if(isWrite){
    const field=$('#answer');enableKeys(field);field.focus();
    on('#write-form','submit',e=>{e.preventDefault();act('write',field.value);});
    on('#skip-word','click',()=>act('skip'));
    const showWord=$('#show-word');
    showWord.onclick=()=>{
      $('#write-feedback').innerHTML='<div class="feedback">Румунською: <b>'+esc(card.answers.join(' / '))+'</b>. Це слово повернеться завтра.</div>';
      showWord.textContent='Далі';
      showWord.onclick=()=>act('skip');
    };
  }
}
function importView(target){
  const existing=target==='new'?0:(lessonBy(target)?.id??dash.current??0);
  main.innerHTML='<div class="narrow">'+back('home','Мій кабінет')+'<h1>Вставити з Telegram</h1><p class="lede">Скопіюйте повідомлення викладачки. Перед додаванням можна відредагувати кожне завдання.</p><form class="panel stack" id="importform"><label class="formfield">Куди додати<select id="dest"><option value="0">Новий урок</option>'+dash.lessons.map(l=>'<option value="'+l.id+'">'+l.id+' · '+esc(l.title)+'</option>').join('')+'</select></label><label class="formfield" id="title-field">Назва нового уроку<input id="new-title" placeholder="Наприклад, У магазині"></label><label class="formfield">Текст із Telegram<textarea id="raw" rows="8" required placeholder="Băiețel — хлопчик"></textarea></label><div><button class="button">Переглянути чернетку</button></div></form><section id="preview" class="spacer"></section></div>';
  const dest=$('#dest'),title=$('#new-title'),raw=$('#raw'),preview=$('#preview');dest.value=String(existing);
  function toggle(){const isNew=dest.value==='0';$('#title-field').hidden=!isNew;title.required=isNew;}toggle();
  dest.onchange=toggle;
  raw.oninput=()=>{preview.innerHTML='';};
  const types={word:'Словникова пара',gap:'Речення з пропуском',translation:'Переклад',note:'Матеріал уроку'};
  on('#importform','submit',async e=>{
    e.preventDefault();const original=raw.value;
    const rows=await api('import/preview',{text:original});
    if(raw.value!==original)return;
    if(!rows.length){notify('Додайте текст повідомлення.');return;}
    preview.innerHTML='<div class="sectionhead"><h2>Чернетка</h2><span class="muted">'+rows.length+' записів</span></div><form class="stack" id="confirm">'+rows.map((r,i)=>'<div class="import-row" data-row="'+i+'"><div class="row-between"><label class="formfield">Тип запису<select class="kind">'+Object.entries(types).map(([v,n])=>'<option value="'+v+'" '+(r.type===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button type="button" class="subtle remove">Вилучити</button></div><label class="formfield"><span class="p-label"></span><textarea required class="prompt">'+esc(r.prompt)+'</textarea></label><label class="formfield answer-label"><span class="a-label"></span><textarea rows="2" class="accepted">'+esc(r.answers.join('\n'))+'</textarea></label><label class="formfield lang-label">Мова відповіді<select class="lang"><option value="ro">Румунська</option><option value="uk">Українська</option></select></label></div>').join('')+'<div><button class="button" id="commit-import">Зберегти в уроці</button></div></form>';
    for(const node of preview.querySelectorAll('.import-row')){
      const q=sel=>node.querySelector(sel);
      function fields(){const k=q('.kind').value;q('.p-label').textContent=k==='word'?'Українське значення':k==='note'?'Текст матеріалу':'Умова завдання';q('.a-label').textContent=k==='word'?'Румунські відповідники, кожен з нового рядка':k==='translation'?'Зразок перекладу':'Допустимі відповіді, кожна з нового рядка';q('.answer-label').hidden=k==='note';q('.accepted').required=k!=='note';q('.lang-label').hidden=k!=='translation';}
      fields();q('.kind').onchange=fields;q('.remove').onclick=()=>node.remove();
    }
    preview.scrollIntoView({block:'start'});
    on('#confirm','submit',async ev=>{
      ev.preventDefault();if(!$('#importform').reportValidity())return;
      const edited=[...preview.querySelectorAll('[data-row]')].map(node=>{
        const q=cls=>node.querySelector(cls).value, type=q('.kind');
        return {...rows[+node.dataset.row],type,prompt:q('.prompt'),language:q('.lang'),answers:type==='note'?[]:q('.accepted').split('\n').map(s=>s.trim()).filter(Boolean)};
      });
      if(!edited.length){notify('Залиште хоча б один запис.');return;}
      const button=$('#commit-import');button.disabled=true;
      try{const out=await api('import',{original,rows:edited,title:title.value,lesson:+dest.value});notify('Матеріали збережено.');location.hash='lesson/'+out.id+'/'+(edited.some(r=>r.type==='gap'||r.type==='translation')?'practice':edited.some(r=>r.type==='word')?'words':'materials');}finally{button.disabled=false;}
    });
  });
}
async function route(){
  const gen=++routeGeneration;
  try{
    if(flush){const last=flush;flush=null;await last();}
    const [page='home',id,tab]=location.hash.slice(1).split('/'),section=page||'home';
    const [state,detail]=await Promise.all([api('dashboard'),section==='exercise'||section==='lesson'?api('lesson/'+Number(id)):section==='words'?api('words'):section==='review'?api('review/'+Number(id)):null]);
    if(gen!==routeGeneration)return;
    dash=state;header(['books','words'].includes(section)?section:section==='import'?'import':'home');
    if(section==='lesson')lessonView(detail,tab);
    else if(section==='exercise')exercise(detail,Number(tab));
    else if(section==='words')dictionary(detail);
    else if(section==='books')library();
    else if(section==='review')review(detail);
    else if(section==='import')importView(id);
    else home();
    window.scrollTo(0,0);document.title=(main.querySelector('h1')?.textContent??'Кабінет')+' · Caiet';
  }catch(e){if(gen!==routeGeneration)return;main.innerHTML='<div class="panel"><h2>Не вдалося відкрити сторінку</h2><p>'+esc(e.message)+'</p>'+link('home','До кабінету','outline')+'</div>';}
}
window.addEventListener('hashchange',route);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&flush)flush().catch(e=>notify(e.message));});
route();
