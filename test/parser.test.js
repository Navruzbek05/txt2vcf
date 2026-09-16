const test = require('node:test');
const assert = require('node:assert/strict');
const { parseLine, buildVCard, normalizePhone, isUnusualLength } = require('../parser.js');

const NORM = { enabled: true, countryCode: '998', nationalLength: 9 };

test('name + comma + phone with country code already present', () => {
  const c = parseLine('Дронов Иван Алексеевич, +998935390615', NORM);
  assert.equal(c.name, 'Дронов Иван Алексеевич');
  assert.equal(c.phone1, '+998935390615');
  assert.equal(c.phone2, '');
});

test('name + two comma-separated phones', () => {
  const c = parseLine('Смайлова Аделя, 950599666, adelya@mail.com', NORM);
  assert.equal(c.name, 'Смайлова Аделя');
  assert.equal(c.phone1, '+998950599666');
  assert.equal(c.email, 'adelya@mail.com');
});

test('no separators: phone then name, spaced groups', () => {
  const c = parseLine('+998 90 123 45 67 Тестов Тест', NORM);
  assert.equal(c.name, 'Тестов Тест');
  assert.equal(c.phone1, '+998901234567');
  assert.equal(c.phone2, '');
});

test('no separators: name then two bare phones', () => {
  const c = parseLine('Иванов Петр 901234567 902345678', NORM);
  assert.equal(c.name, 'Иванов Петр');
  assert.equal(c.phone1, '+998901234567');
  assert.equal(c.phone2, '+998902345678');
});

test('email extracted regardless of position in the line', () => {
  const c = parseLine('foo@bar.com Иванов Иван', NORM);
  assert.equal(c.email, 'foo@bar.com');
  assert.equal(c.name, 'Иванов Иван');
});

test('normalization disabled leaves bare 9-digit number untouched', () => {
  const p = normalizePhone('901234567', { enabled: false, countryCode: '998', nationalLength: 9 });
  assert.equal(p, '901234567');
});

test('empty country code leaves bare number untouched even if enabled', () => {
  const p = normalizePhone('901234567', { enabled: true, countryCode: '', nationalLength: 9 });
  assert.equal(p, '901234567');
});

test('country code prepended only when digit length matches nationalLength', () => {
  assert.equal(normalizePhone('901234567', NORM), '+998901234567');
  assert.equal(normalizePhone('90123', NORM), '90123');
});

test('already-prefixed 998 number gets a leading + without duplication', () => {
  assert.equal(normalizePhone('998901234567', NORM), '+998901234567');
});

test('isUnusualLength flags lengths outside 9/12/13 digits', () => {
  assert.equal(isUnusualLength('+998901234567'), false); // 12 digits
  assert.equal(isUnusualLength('12345'), true);
  assert.equal(isUnusualLength(''), false);
});

test('blank line yields null', () => {
  assert.equal(parseLine('   ', NORM), null);
});

test('name-only line', () => {
  const c = parseLine('Просто Имя', NORM);
  assert.equal(c.name, 'Просто Имя');
  assert.equal(c.phone1, '');
});

test('phone-only line falls back to phone as name', () => {
  const c = parseLine('+998901234567', NORM);
  assert.equal(c.phone1, '+998901234567');
  assert.equal(c.name, '+998901234567');
});

test('buildVCard produces well-formed CRLF vCards', () => {
  const vcf = buildVCard([
    { name: 'Иванов Иван', phone1: '+998901234567', phone2: '', email: 'ivan@mail.com' },
  ]);
  assert.match(vcf, /BEGIN:VCARD\r\nVERSION:3\.0\r\n/);
  assert.match(vcf, /N:Иванов;Иван;;;\r\n/);
  assert.match(vcf, /FN:Иванов Иван\r\n/);
  assert.match(vcf, /TEL;TYPE=CELL:\+998901234567\r\n/);
  assert.match(vcf, /EMAIL;TYPE=INTERNET:ivan@mail\.com\r\n/);
  assert.match(vcf, /END:VCARD\r\n$/);
});

test('buildVCard omits TEL/EMAIL lines when fields are empty', () => {
  const vcf = buildVCard([{ name: 'Без Контактов', phone1: '', phone2: '', email: '' }]);
  assert.equal(/TEL/.test(vcf), false);
  assert.equal(/EMAIL/.test(vcf), false);
});
