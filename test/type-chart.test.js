import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, effectiveness, incomingDamage, coveredTypes, coverageGain, coverageSuggestions, resistedTargets, resistanceCoverage } from '../app.js';

test('the chart contains all 18 distinct types', () => {
  assert.equal(TYPES.length, 18);
  assert.equal(new Set(TYPES).size, 18);
});

test('dual type multipliers multiply and immunities prevail', () => {
  assert.equal(effectiveness('Ice', ['Grass', 'Flying']), 4);
  assert.equal(effectiveness('Fire', ['Water', 'Grass']), 1);
  assert.equal(effectiveness('Electric', ['Water', 'Ground']), 0);
  assert.equal(effectiveness('Normal', ['Ghost', 'Rock']), 0);
});

test('every type matchup has a valid single type multiplier', () => {
  for (const attacker of TYPES) for (const defender of TYPES) {
    assert.ok([0, .5, 1, 2].includes(effectiveness(attacker, [defender])), `${attacker} vs ${defender}`);
  }
});

test('defence uses the strongest incoming move when two attacks are selected', () => {
  assert.equal(incomingDamage(['Normal', 'Fighting'], 'Ghost'), 0);
  assert.equal(incomingDamage(['Electric', 'Water'], 'Ground'), 2);
  assert.equal(incomingDamage(['Fire', 'Water'], 'Dragon'), 0.5);
});

test('coverage prioritizes targets that resist all selected attacks', () => {
  assert.deepEqual(coveredTypes(['Fire']), ['Grass', 'Ice', 'Bug', 'Steel']);
  assert.deepEqual(resistedTargets(['Fire', 'Water']), ['Water', 'Dragon']);
  assert.equal(coveredTypes(['Fire', 'Water']).length, 7);
  assert.equal(coverageGain(['Fire'], 'Water'), 3);
  assert.equal(coverageGain(['Fire', 'Water'], 'Ground'), 2);
  assert.equal(resistanceCoverage(['Fire', 'Water'], 'Fairy'), 1);
  assert.equal(resistanceCoverage(['Fire', 'Water'], 'Ground'), 0);
  const ranked = coverageSuggestions(['Fire', 'Water']);
  assert.equal(ranked.length, 16);
  assert.ok(!ranked.includes('Fire') && !ranked.includes('Water'));
  assert.equal(ranked[0], 'Fairy');
  assert.ok(ranked.indexOf('Fairy') < ranked.indexOf('Ground'));
});

test('coverage ranks additions for a four-type selection', () => {
  const selected = ['Fire', 'Water', 'Electric', 'Grass'];
  const suggestions = coverageSuggestions(selected);
  assert.equal(suggestions.length, 14);
  assert.ok(selected.every(type => !suggestions.includes(type)));
  assert.ok(suggestions.every((type, index) => index === 0 ||
    resistanceCoverage(selected, suggestions[index - 1]) >= resistanceCoverage(selected, type)));
});
