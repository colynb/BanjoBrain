import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

test('React DOM renderer loads with the installed React version', () => {
  // Loading the real renderer exercises React DOM's own version guard.
  const renderer = require('react-dom/server');
  const react = require('react');
  assert.equal(renderer.renderToString(react.createElement('span', null, 'ready')), '<span>ready</span>');
});
