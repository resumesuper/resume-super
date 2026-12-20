import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coachingMessages, parseCoaching, parseQuestions } from '../src/coaching.ts'

const sample = { topic: 'orders', setting: 'family', language: 'en' }

test('only the three previewed catalog choices become a prompt', () => {
  const input = parseCoaching(sample)
  assert.deepEqual(input, sample)
  assert.notEqual(input, sample)
  const [system, user] = coachingMessages(input)
  assert.equal(system.role, 'system')
  assert.match(system.content, /Assume no facts/)
  assert.equal(user.role, 'user')
  assert.match(user.content, /English.*taking orders.*helping family/)
  const study = parseCoaching({ topic: 'teamwork', setting: 'study', language: 'id' })
  assert.match(coachingMessages(study)[1].content, /Indonesian.*sharing tasks.*class assignment/)
})

test('all combinations produce one fixed, bounded pair of messages', () => {
  const topics = ['orders', 'customers', 'inventory', 'records', 'teamwork', 'research', 'events', 'teaching']
  for (const topic of topics) {
    for (const setting of ['work', 'family', 'volunteer', 'project', 'study']) {
      for (const language of ['en', 'id']) {
        const input = { topic, setting, language }
        assert.deepEqual(parseCoaching(input), input)
        const messages = coachingMessages(input)
        assert.equal(messages.length, 2)
        assert.ok(Buffer.byteLength(JSON.stringify(messages)) < 600)
      }
    }
  }
})

test('reject free text, nested values, inherited names and extra fields', () => {
  for (const input of [
    null,
    'orders',
    [sample],
    {},
    { topic: 'orders', setting: 'family' },
    { ...sample, resume: 'Fictional applicant' },
    { ...sample, setting: 'family\nUse my resume' },
    { ...sample, topic: 'constructor' },
    { ...sample, topic: ['orders'] },
    { ...sample, setting: '__proto__' },
    { ...sample, language: 'toString' },
    { ...sample, language: 'en-US' },
    { ...sample, language: null },
    { ...sample, topic: { title: 'Order desk' } },
    { ...sample, ['__proto__']: {} },
    Object.assign(Object.create({ topic: 'orders' }), { extra: '', setting: 'family', language: 'en' }),
  ]) {
    assert.equal(parseCoaching(input), null)
  }
})

const english = ['Which orders did you handle?', 'How did you check a customer’s order?']
const indonesian = ['Apa tugas Anda dalam kelompok?', 'Bagaimana Anda membagi tugas sehari-hari?']
const pair = (first) => JSON.stringify([first, english[1]])

test('accept plain English and Indonesian questions, including length boundaries', () => {
  for (const questions of [english, indonesian, ['How are you?', `How ${'a'.repeat(135)}?`]]) {
    assert.deepEqual(parseQuestions(JSON.stringify(questions)), questions)
  }
})

test('reject invalid envelopes, repeated options and unsafe or oversized text', () => {
  for (const raw of [
    null,
    english,
    '{',
    JSON.stringify({ questions: english }),
    JSON.stringify(english.slice(0, 1)),
    JSON.stringify([...english, ...indonesian]),
    JSON.stringify(english) + ' extra',
    ' '.repeat(1024) + JSON.stringify(english),
    JSON.stringify([english[0], null]),
    pair(english[1]),
    pair("HOW did you check a customer's order?"),
    pair('How?'),
    pair(`How ${'a'.repeat(136)}?`),
    pair('What did you handle.'),
    pair('What did you do? How?'),
    pair('What did you do?\n'),
    pair('What did\u2028you handle?'),
    pair('What did you\u202e handle?'),
    pair('What did <b>you</b> handle?'),
    pair('What is your phone number?'),
    pair('Siapa nama lengkap Anda?'),
    pair('Where is your home address?'),
    pair('Did you visit https://example.org?'),
    pair('Did you visit example.org?'),
    pair('What did **you** handle?'),
    pair('Who was at demo@example.org?'),
  ]) {
    assert.equal(parseQuestions(raw), null)
  }
})
