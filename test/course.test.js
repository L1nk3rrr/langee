import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {openStore} from '../lib/store.js';
import {parseTelegram,draft,checkAnswer} from '../lib/content.js';

test('a fresh installation starts empty; an optional course seeds its sources and links',t=>{
  const empty=openStore(':memory:');t.after(()=>empty.close());
  assert.equal(empty.dashboard().current,null);
  assert.deepEqual(empty.dashboard().lessons,[]);

  const original='Măr — яблуко';
  const loadCourse=()=>({current:1,lessons:[{
    title:'Фрукти',romanian:'Fructe',description:'Назви фруктів',manual:5,workbook:7,
    original,rows:parseTelegram(original)
  }]});
  const db=openStore(':memory:',undefined,loadCourse);t.after(()=>db.close());
  const home=db.dashboard();
  assert.equal(home.current,1);
  assert.deepEqual(home.lessons.map(l=>[l.words,l.exercises,l.manual,l.workbook]),[[1,0,5,7]]);
  assert.equal(db.lesson(1).sources[0].original,original);
});

test('restart restores text and counters, conflicting edits cannot overwrite a draft',t=>{
  const dir=mkdtempSync(join(tmpdir(),'caiet-db-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'test.sqlite');let db=openStore(path);
  const row=draft('translation','Am două mere.',['У мене два яблука.']);
  const {id:lessonId}=db.saveImport({title:'Фрукти',original:row.original,rows:[row]});
  const id=db.dashboard().lessons[0].next.id;
  const value='У мене два яблука.';
  db.exercise(id,{action:'draft',value,revision:0});
  db.close();db=openStore(path,undefined,()=>assert.fail('Course seed reloaded'));t.after(()=>db.close());
  assert.equal(db.lesson(lessonId).rows.find(r=>r.id===id).response,value);
  assert.throws(()=>db.exercise(id,{action:'draft',value:'older',revision:0}),e=>e.status===409);
  assert.equal(db.exercise(id,{action:'check',value,revision:1}).result,'sample');
  db.exercise(id,{action:'complete',value,revision:2});
  assert.equal(db.dashboard().lessons[0].completed,1);
  db.exercise(id,{action:'reopen',value,revision:3});
  const lesson=db.dashboard().lessons[0];
  assert.equal(lesson.completed,0);
  assert.equal(lesson.next.id,id);
  assert.equal(db.lesson(lessonId).rows.find(r=>r.id===id).response,value);
});

test('review opens every due word and expands a saved eight-card queue',t=>{
  const dir=mkdtempSync(join(tmpdir(),'caiet-review-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=join(dir,'test.sqlite');
  let db=openStore(path);
  const rows=Array.from({length:12},(_,i)=>draft('word','слово '+(i+1),['cuvânt '+(i+1)]));
  const {id:lessonId}=db.saveImport({title:'Перша добірка',original:'Тестові слова',rows});
  db.saveImport({title:'Друга добірка',original:'Окрема картка',rows:[draft('word','понеділок',['luni'])]});
  const global=db.startReview(0);
  assert.equal(global.cards.length,13);
  const original=db.startReview(lessonId);
  assert.equal(original.cards.length,12);
  db.review(original.id,{action:'known',revision:original.revision});
  db.close();

  const raw=new DatabaseSync(path);
  const state=JSON.parse(raw.prepare('SELECT state FROM session WHERE id=?').get(original.id).state);
  delete state.unlimited;
  state.cards=state.cards.slice(0,8);
  raw.prepare('UPDATE session SET state=? WHERE id=?').run(JSON.stringify(state),original.id);
  raw.close();

  db=openStore(path);
  t.after(()=>db.close());
  const resumed=db.startReview(lessonId);
  assert.equal(resumed.id,original.id);
  assert.equal(resumed.index,1);
  assert.deepEqual(resumed.cards.map(card=>card.id),original.cards.map(card=>card.id));
});

test('mixed Telegram draft is editable, atomic and retains source metadata',t=>{
  const db=openStore(':memory:');t.after(()=>db.close());
  const original='Тест, [01 Jan 2000 at 12:00:00]:\nMorcov - морква\nГруша — pară\nEu ___ student.\nПідготуйте діалог.';
  const rows=parseTelegram(original);
  assert.deepEqual(rows.map(r=>r.type),['word','word','gap','note']);assert.deepEqual(rows.slice(0,2).map(r=>r.prompt),['морква','Груша']);
  assert.throws(()=>db.saveImport({original,rows,title:'Новий урок'}));assert.equal(db.dashboard().lessons.length,0);
  rows[2].answers=['sunt'];
  const {id}=db.saveImport({original,rows,title:'Новий урок'});
  assert.equal(db.dashboard().current,id);assert.equal(db.lesson(id).sources[0].original,original);
  const previous=db.saveImport({title:'Інший урок',original:'Нотатка',rows:[draft('note','Нотатка')]}).id;
  db.setCurrent(id);assert.equal(db.dashboard().current,id);
  const book=draft('gap','Tu ___ aici.',['ești'],'Tu ___ aici.',{source:'workbook',page:12});
  db.saveImport({lesson:previous,original:book.original,rows:[book]});
  assert.equal(db.lesson(previous).rows.at(-1).page,12);assert.equal(db.dashboard().current,id);
  const ex=db.lesson(previous).rows.at(-1);
  assert.equal(db.exercise(ex.id,{action:'check',value:' EsTi ',revision:0}).result,'accents');
  assert.equal(db.exercise(ex.id,{action:'check',value:' EȘTI ',revision:1}).result,'correct');
});

test('cards, spelling retry, next-day review and spaced mastery',t=>{
  let day=new Date(2026,11,4,12);
  const db=openStore(':memory:',()=>day);t.after(()=>db.close());
  const {id}=db.saveImport({title:'Тест',original:'Школа — școală',rows:[draft('word','школа',['școală','o școală'])]});
  let s=db.startReview(id);
  const grade=(action,value)=>{s=db.review(s.id,{action,value,revision:s.revision});};
  grade('again');assert.equal(s.phase,'write');assert.equal(db.startReview(id).id,s.id);
  grade('write','scoala');assert.equal(s.result,'accents');grade('write','școală!');assert.equal(s.result,'wrong');
  grade('write',' O   ȘCOALĂ ');assert.equal(s.finished,true);
  const word=()=>db.lesson(id).rows[0];assert.equal(word().due,'2026-12-05');assert.equal(db.startReview(id).id,undefined);
  for(const [date,next,stage] of [[5,'2026-12-06',1],[6,'2026-12-09',2],[9,'2026-12-16',3],[16,'2026-12-30',4]]){
    day=new Date(2026,11,date,12);s=db.startReview(id);grade('known');assert.equal(word().stage,stage);assert.equal(word().due,next);assert.equal(db.dashboard().lessons.at(-1).mastered,stage===4?1:0);
  }
  assert.equal(checkAnswer('  îmi   CER   scuze ',['îmi cer scuze']),'correct');
});
