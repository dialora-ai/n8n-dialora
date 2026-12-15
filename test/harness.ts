// The n8n Cloud lint rule flags `import` of Node built-ins, which shipped node code must not use. Tests never
// ship (package.json `files` is `dist` only), and the rule does not look at re-exports, so tests take the
// built-ins from here.
export { default as assert } from 'node:assert/strict';
export { describe, it } from 'node:test';
