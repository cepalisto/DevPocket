
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { TextEncoder, TextDecoder } = require('node:util');

const html = fs.readFileSync('index.html', 'utf8');
const match = html.match(/<script>([\s\S]*?)<\/script>/i);

if (!match) {
  throw new Error('Could not find JavaScript in index.html');
}

const elements = {};

function getElement(id) {
  if (!elements[id]) {
    elements[id] = {
      value: '',
      textContent: '',
      innerHTML: '',
      addEventListener() {},
      select() {}
    };
  }
  return elements[id];
}

const document = {
  getElementById: getElement
};

const context = {
  document,
  navigator: {},
  window: {},
  TextEncoder,
  TextDecoder,
  Uint8Array,
  btoa,
  atob
};

vm.createContext(context);
vm.runInContext(match[1], context);

test('JSON formatter creates valid formatted JSON', () => {
  getElement('input').value = '{"name":"DevPocket","version":1}';

  context.formatJSON();

  const result = JSON.parse(getElement('output').value);

  assert.equal(result.name, 'DevPocket');
  assert.equal(result.version, 1);
  assert.match(getElement('output').value, /\n/);
});

test('JSON formatter reports invalid JSON', () => {
  getElement('input').value = '{invalid}';

  context.formatJSON();

  assert.match(getElement('jsonStatus').textContent, /Invalid JSON/);
});

test('Base64 encoder and decoder work', () => {
  getElement('base64Input').value = 'Hello DevPocket';

  context.encodeBase64();

  assert.equal(
    getElement('base64Output').value,
    'SGVsbG8gRGV2UG9ja2V0'
  );

  getElement('base64Input').value =
    getElement('base64Output').value;

  context.decodeBase64();

  assert.equal(
    getElement('base64Output').value,
    'Hello DevPocket'
  );
});

test('Markdown renderer creates headings and bold text', () => {
  const result = context.renderMarkdown('# Hello\n\n**DevPocket**');

  assert.match(result, /<h1>Hello<\/h1>/);
  assert.match(result, /<strong>DevPocket<\/strong>/);
});

test('Markdown renderer escapes HTML', () => {
  const result = context.renderMarkdown('<script>alert(1)</script>');

  assert.doesNotMatch(result, /<script>/);
  assert.match(result, /&lt;script&gt;/);
});

test('Diff checker detects added and removed lines', () => {
  getElement('originalText').value = 'A\nB\nC';
  getElement('modifiedText').value = 'A\nC\nD';

  context.compareText();

  assert.match(getElement('diffStats').innerHTML, /\+ 1 Added/);
  assert.match(getElement('diffStats').innerHTML, /- 1 Removed/);
  assert.match(getElement('diffStats').innerHTML, /= 2 Unchanged/);
});
     
