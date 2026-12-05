import {DatabaseSync} from 'node:sqlite';
import {checkAnswer} from './content.js';

export function fail(message, status = 400) {
  throw Object.assign(new Error(message), {status});
}
const localDay = (offset = 0, date = new Date()) => {
  const d = new Date(date);
  d.setDate(d.getDate()+offset);
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
};

export function openStore(path, now = () => new Date(), loadCourse = () => null) {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA journal_mode=WAL;
    PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS lesson(id INTEGER PRIMARY KEY, title TEXT NOT NULL, romanian TEXT, description TEXT, manual INT, workbook INT, resume INT);
    CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1), current INT REFERENCES lesson);
    CREATE TABLE IF NOT EXISTS source(id INTEGER PRIMARY KEY, lesson INT REFERENCES lesson, original TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS item(id INTEGER PRIMARY KEY, lesson INT REFERENCES lesson, source_id INT REFERENCES source, type TEXT, prompt TEXT, answers TEXT, original TEXT, origin TEXT, page INT, language TEXT, response TEXT DEFAULT '', revision INT DEFAULT 0, done INT DEFAULT 0, stage INT DEFAULT 0, due TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS session(id INTEGER PRIMARY KEY, scope INT, state TEXT NOT NULL, revision INT DEFAULT 0, finished INT DEFAULT 0);
  `);
  const run = (sql,...args)=>db.prepare(sql).run(...args);
  const all = (sql,...args)=>db.prepare(sql).all(...args);
  const get = (sql,...args)=>db.prepare(sql).get(...args);
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {const result=fn(); db.exec('COMMIT'); return result;}
    catch(e){db.exec('ROLLBACK');throw e;}
  }
  const today = () => localDay(0,now());
  const requireLesson = id => get('SELECT * FROM lesson WHERE id=?',id) || fail('Урок не знайдено.',404);
  const requireItem = id => get('SELECT * FROM item WHERE id=?',id) || fail('Завдання не знайдено.',404);
  const cleanRow = r => ({...r, answers:JSON.parse(r.answers)});
  function insertRows(id,original,rows) {
    const source = Number(run('INSERT INTO source(lesson,original) VALUES(?,?)',id,original).lastInsertRowid);
    for(const row of rows) {
      if(!['word','gap','translation','note'].includes(row.type) || !row.prompt?.trim() || !Array.isArray(row.answers) || row.answers.some(a=>typeof a!=='string' || !a.trim()) || (row.type!=='note' && !row.answers.length)) fail('Заповніть завдання та допустимі відповіді.');
      run('INSERT INTO item(lesson,source_id,type,prompt,answers,original,origin,page,language) VALUES(?,?,?,?,?,?,?,?,?)',id,source,row.type,row.prompt.trim(),JSON.stringify(row.answers.map(a=>a.trim())),row.original??row.prompt,row.source??'telegram',row.page??null,row.language==='uk'?'uk':'ro');
    }
  }
  if(!get('SELECT id FROM settings')) transaction(()=>{
    if(get('SELECT id FROM settings'))return;
    const course=loadCourse();
    let lastLesson=null;
    for(const l of course?.lessons??[]){
      const id=Number(run('INSERT INTO lesson(title,romanian,description,manual,workbook) VALUES(?,?,?,?,?)',l.title,l.romanian,l.description,l.manual,l.workbook).lastInsertRowid);
      insertRows(id,l.original,l.rows);
      lastLesson=id;
    }
    run('INSERT INTO settings VALUES(1,?)',course?.current??lastLesson);
  });
  const dueCards = scope => all(`SELECT id,prompt,answers FROM item
    WHERE type='word' AND due<=? AND (?=0 OR lesson=?)
    ORDER BY CASE WHEN due='' THEN 1 ELSE 0 END,due,id`,today(),scope,scope).map(cleanRow);
  // Expand old eight-card sessions while keeping their place and spelling progress.
  transaction(()=>{
    for (const session of all("SELECT * FROM session WHERE finished=0 AND json_extract(state,'$.unlimited') IS NULL")) {
      const state=JSON.parse(session.state);
      const queued=new Set(state.cards.map(card=>card.id));
      const additional=dueCards(session.scope).filter(card=>!queued.has(card.id));
      state.cards.push(...additional);
      if (additional.length) state.phase='cards';
      state.unlimited=true;
      run('UPDATE session SET state=?,revision=revision+1 WHERE id=?',JSON.stringify(state),session.id);
    }
  });
  const sessionView = s => ({...JSON.parse(s.state), id:s.id, scope:s.scope, revision:s.revision, finished:!!s.finished});
  function getSession(id) {
    const s = get('SELECT * FROM session WHERE id=?',id) || fail('Сесію не знайдено.',404);
    return sessionView(s);
  }
  return {
    close:()=>db.close(),
    dashboard() {
      const current = get('SELECT current FROM settings').current;
      const lessons = all(`SELECT l.*, COUNT(CASE WHEN i.type='word' THEN 1 END) words,
        COUNT(CASE WHEN i.type='word' AND i.stage>=4 THEN 1 END) mastered,
        COUNT(CASE WHEN i.type='word' AND i.due<=? THEN 1 END) due,
        COUNT(CASE WHEN i.type IN ('gap','translation') THEN 1 END) exercises,
        COUNT(CASE WHEN i.done=1 THEN 1 END) completed FROM lesson l LEFT JOIN item i ON i.lesson=l.id GROUP BY l.id ORDER BY l.id`,today());
      for(const l of lessons){
        l.next=get("SELECT id,type,language FROM item WHERE lesson=? AND done=0 AND type IN ('translation','gap') ORDER BY (id=?) DESC,id LIMIT 1",l.id,l.resume??0)??null;
      }
      return {current,lessons, date:today()};
    },
    lesson(id){return {...requireLesson(id),rows:all('SELECT * FROM item WHERE lesson=? ORDER BY id',id).map(cleanRow),sources:all('SELECT * FROM source WHERE lesson=? ORDER BY id',id)};},
    words:()=>all("SELECT id,lesson,prompt,answers,stage,due FROM item WHERE type='word' ORDER BY id").map(cleanRow),
    setCurrent(id){requireLesson(id);run('UPDATE settings SET current=?',id);return {id};},
    saveImport(p){return transaction(()=>{
      if(typeof p.original!=='string'||!p.original.trim() || !Array.isArray(p.rows)||!p.rows.length) fail('Додайте текст та хоча б один матеріал.');
      let id=p.lesson;
      if(id){requireLesson(id);}
      else {
        if(typeof p.title!=='string'||!p.title.trim())fail('Введіть назву нового уроку.');
        id=Number(run("INSERT INTO lesson(title,romanian,description) VALUES(?,'','')",p.title.trim()).lastInsertRowid);
        run('UPDATE settings SET current=?',id);
      }
      insertRows(id,p.original,p.rows);
      return {id};
    });},
    exercise(id,p){return transaction(()=>{
      const r=requireItem(id);
      if(!['gap','translation'].includes(r.type) || typeof p.value!=='string')fail('Некоректна відповідь.');
      if(p.revision!==r.revision)fail('Відповідь змінилася в іншій вкладці. Оновіть сторінку.',409);
      let result='saved',done=r.done;
      if(p.action==='check'){
        if(!p.value.trim())fail('Спочатку введіть свою відповідь.');
        result=r.type==='gap'?checkAnswer(p.value,JSON.parse(r.answers)):'sample';
        if(result==='correct')done=1;
      }else if(p.action==='complete'){
        if(r.type!=='translation'||!p.value.trim())fail('Спочатку введіть переклад.');
        done=1;result='correct';
      }else if(p.action==='reopen'){
        if(r.type!=='translation')fail('Ця дія доступна для письмового перекладу.');
        done=0;result='reopened';
      }else if(p.action!=='draft')fail('Невідома дія.');
      run('UPDATE item SET response=?, revision=revision+1,done=? WHERE id=?',p.value,done,id);
      run('UPDATE lesson SET resume=? WHERE id=?',id,r.lesson);
      return {revision:r.revision+1,done,result};
    });},
    startReview(scope){return transaction(()=>{
      if(scope)requireLesson(scope);
      const old=get('SELECT * FROM session WHERE scope=? AND finished=0 ORDER BY id DESC LIMIT 1',scope);
      if(old)return sessionView(old);
      const cards=dueCards(scope);
      if(!cards.length)return {finished:true,cards:[],hard:[]};
      const state={cards,index:0,hard:[],written:0,phase:'cards',unlimited:true};
      const id=Number(run('INSERT INTO session(scope,state) VALUES(?,?)',scope,JSON.stringify(state)).lastInsertRowid);
      return getSession(id);
    });},
    getSession,
    review(id,p){return transaction(()=>{
      const s=getSession(id);
      if(s.finished || s.revision!==p.revision)fail('Сесію оновлено. Відкрийте її знову.',409);
      let result='saved';
      if(s.phase==='cards'){
        if(!['again','known'].includes(p.action))fail('Оберіть оцінку.');
        const card=s.cards[s.index],item=requireItem(card.id);
        const stage=p.action==='again'?0:Math.min(item.stage+1,4);
        const delay=[1,1,3,7,14][stage];
        // Another open session may have graded the same word today.
        if(item.due<=today() || p.action==='again')run('UPDATE item SET stage=?,due=? WHERE id=?',stage,localDay(delay,now()),card.id);
        if(p.action==='again')s.hard.push(card);
        if(++s.index===s.cards.length)s.phase=s.hard.length?'write':'done';
      }else{
        if(p.action==='write'){
          const value=String(p.value??'');
          if(!value.trim())fail('Введіть переклад.');
          result=checkAnswer(value,s.hard[s.written].answers);
        }else if(p.action==='skip')result='skipped';
        else fail('Введіть переклад.');
        if(['correct','skipped'].includes(result) && ++s.written===s.hard.length)s.phase='done';
      }
      const {id:unused,scope,revision,finished,...state}=s;
      run('UPDATE session SET state=?,revision=revision+1,finished=? WHERE id=?',JSON.stringify(state),s.phase==='done'?1:0,id);
      return {...getSession(id),result};
    });}
  };
}
