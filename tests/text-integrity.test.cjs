const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

test('app copy contains no damaged punctuation, replacement characters, or broken word spacing', () => {
  const errors = [];
  function inspect(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory()) { inspect(filename); continue; }
      if (!/\.tsx?$/.test(filename)) continue;
      const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
      function visit(node) {
        if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isJsxText(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
          const copy = node.text.trim();
          const isUrl = /https?:\/\/|^\/query\?/.test(copy);
          const corrupt = /\uFFFD|\u00C2[\u0080-\u00BF]|\u00C3[\u0080-\u00BF]|\u00E2\u20AC|[a-zA-Z0-9]\?[a-zA-Z0-9]|\?explorable\?| \? |^\?\s|^\?$/.test(copy);
          const badSpacing = /\S[\t ]{2,}\S|[a-z][,;][a-z]/.test(copy) && !/[{}=<>]|^\./.test(copy);
          if (!isUrl && (corrupt || badSpacing)) errors.push(`${filename}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}: ${copy}`);
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  inspect(path.join(__dirname, '../src'));
  assert.deepEqual(errors, []);
});
