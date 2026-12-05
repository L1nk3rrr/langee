// Telegram and future book imports share the same editable draft format.
export function draft(type, prompt, answers = [], original = prompt, extra = {}) {
  return { type, prompt, answers, original, source: 'telegram', page: null, ...extra };
}

export function parseTelegram(text) {
  const rows = [];
  let notes = [];
  const flush = () => {
    const note = notes.join('\n').trim();
    if (note) rows.push(draft('note', note));
    notes = [];
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (/^.+,\s*\[.+\]:$/.test(line)) { flush(); continue; }
    const pair = line.match(/^(.+?)\s*[-–—]\s*(.+)$/u);
    const cyrillic = s => /\p{Script=Cyrillic}/u.test(s);
    if (/_{2,}/.test(line)) {
      flush();
      rows.push(draft('gap', line, [], raw));
    } else if (pair && cyrillic(pair[1]) !== cyrillic(pair[2]) && /\p{Script=Latin}/u.test(cyrillic(pair[1]) ? pair[2] : pair[1])) {
      flush();
      const [, first, second] = pair;
      rows.push(draft('word', cyrillic(first) ? first : second, [cyrillic(first) ? second : first], raw));
    } else notes.push(raw);
  }
  flush();
  return rows;
}

export const normal = s => s.normalize('NFC').trim().toLocaleLowerCase('ro').replace(/\s+/gu, ' ').replaceAll('ş','ș').replaceAll('ţ','ț');
export function checkAnswer(value, answers) {
  const fold = s => s.normalize('NFD').replace(/\p{M}/gu, '');
  const input = normal(value);
  if (answers.some(s => normal(s) === input)) return 'correct';
  if (answers.some(s => fold(normal(s)) === fold(input))) return 'accents';
  return 'wrong';
}
