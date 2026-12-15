const test = require('node:test');
const assert = require('node:assert/strict');
const {validLocation} = require('../src/lib/locations.ts');
test('accepts towns outside the suggested list while requiring a real country and nonempty city', () => {
  assert.equal(validLocation('Kazakhstan', 'Small local village'), true);
  assert.equal(validLocation('Nepal', 'Country-wide'), true);
  assert.equal(validLocation('Kazakhstan', ''), false);
  assert.equal(validLocation('Unknown country', 'Town'), false);
  assert.equal(validLocation('Kazakhstan', '<invalid>'), false);
});
