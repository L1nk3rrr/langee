import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {after, before, test} from 'node:test';
import {fileURLToPath} from 'node:url';

let server, origin;

before(async () => {
  server = spawn(process.execPath, [fileURLToPath(new URL('../server.js', import.meta.url))], {
    env: {...process.env, CAIET_DB: ':memory:', PORT: '0'},
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  server.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
  const lines = createInterface({input: server.stdout});
  try {
    for await (const line of lines) {
      const match = /^Caiet: (http:\/\/127\.0\.0\.1:\d+)$/.exec(line);
      if (match) {
        origin = match[1];
        return;
      }
    }
    assert.fail(`Caiet did not start: ${stderr}`);
  } finally {
    lines.close();
  }
}, {timeout: 5000});

after(async () => {
  if (!server?.pid || server.exitCode !== null || server.signalCode !== null) return;
  const exited = once(server, 'exit');
  server.kill();
  await exited;
});

async function request(path, data) {
  return fetch(origin + '/api/' + path, data === undefined ? undefined : {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data),
  });
}

async function ok(path, data) {
  const response = await request(path, data);
  const body = await response.json();
  assert.equal(response.status, 200, `${path}: ${JSON.stringify(body)}`);
  return body;
}

async function startWriting(cardCount) {
  const translations = [['школа', 'școală'], ['яблуко', 'măr']].slice(0, cardCount);
  const {id: lesson} = await ok('import', {
    title: 'Письмове повторення',
    original: translations.map(([prompt, answer]) => `${answer} — ${prompt}`).join('\n'),
    rows: translations.map(([prompt, answer]) => ({type: 'word', prompt, answers: [answer]})),
  });
  let session = await ok('review', {lesson});
  const path = `review/${session.id}`;
  for (let i = 0; i < cardCount; i++) {
    session = await ok(path, {action: 'again', revision: session.revision});
  }
  const saved = await ok(path);
  assert.equal(saved.phase, 'write');
  assert.equal(saved.hard.length, cardCount);
  assert.equal(saved.written, 0);
  return {path, saved};
}

for (const {name, value, cardCount} of [
  {name: 'an empty', value: '', cardCount: 1},
  {name: 'a whitespace-only', value: ' \t\n\u00a0', cardCount: 2},
]) {
  test(`HTTP review rejects ${name} answer and accepts a retry at the same revision`, async () => {
    const {path, saved} = await startWriting(cardCount);
    const {revision} = saved;
    const rejected = await request(path, {action: 'write', value, revision});
    const error = await rejected.json();
    assert.equal(rejected.status, 400);
    assert.deepEqual(error, {error: 'Введіть переклад.'});
    assert.deepEqual(await ok(path), saved);

    const retried = await ok(path, {action: 'write', value: saved.hard[0].answers[0], revision});
    assert.equal(retried.result, 'correct');
    assert.equal(retried.revision, revision + 1);
    assert.equal(retried.written, 1);
    assert.equal(retried.finished, cardCount === 1);
    assert.equal(retried.phase, cardCount === 1 ? 'done' : 'write');
    if (cardCount > 1) assert.equal(retried.hard[retried.written].id, saved.hard[1].id);
  });
}

test('HTTP review skips a card with an empty field and finishes after the last skip', async () => {
  const {path, saved} = await startWriting(2);
  const advanced = await ok(path, {action: 'skip', value: '', revision: saved.revision});
  assert.equal(advanced.result, 'skipped');
  assert.equal(advanced.phase, 'write');
  assert.equal(advanced.finished, false);
  assert.equal(advanced.written, 1);
  assert.equal(advanced.hard[advanced.written].id, saved.hard[1].id);

  const finished = await ok(path, {action: 'skip', value: '', revision: advanced.revision});
  assert.equal(finished.result, 'skipped');
  assert.equal(finished.written, 2);
  assert.equal(finished.phase, 'done');
  assert.equal(finished.finished, true);
});

test('HTTP review accepts a skip at the same revision after rejecting an empty answer', async () => {
  const {path, saved} = await startWriting(1);
  const {revision} = saved;
  const rejected = await request(path, {action: 'write', value: '', revision});
  const error = await rejected.json();
  assert.equal(rejected.status, 400);
  assert.deepEqual(error, {error: 'Введіть переклад.'});

  const skipped = await ok(path, {action: 'skip', value: '', revision});
  assert.equal(skipped.result, 'skipped');

  const persisted = await ok(path);
  assert.equal(persisted.revision, revision + 1);
  assert.equal(persisted.written, 1);
  assert.equal(persisted.phase, 'done');
  assert.equal(persisted.finished, true);
});
