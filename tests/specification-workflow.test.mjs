import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const specificationWorkflow = readFileSync(
  new URL('../.github/workflows/specification-checks.yml', import.meta.url),
  'utf8',
);

test('specification checks validate the actual event commit range', () => {
  assert.match(specificationWorkflow, /fetch-depth: 0/);
  assert.match(specificationWorkflow, /PR_BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);
  assert.match(specificationWorkflow, /PR_HEAD_SHA: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
  assert.match(specificationWorkflow, /PUSH_BEFORE_SHA: \$\{\{ github\.event\.before \}\}/);
  assert.match(specificationWorkflow, /PUSH_AFTER_SHA: \$\{\{ github\.sha \}\}/);
  assert.match(specificationWorkflow, /git diff --check "\$PR_BASE_SHA\.\.\.\$PR_HEAD_SHA"/);
  assert.match(specificationWorkflow, /git diff --check "\$PUSH_BEFORE_SHA" "\$PUSH_AFTER_SHA"/);
});
