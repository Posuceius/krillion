import { test } from 'node:test';
import assert from 'node:assert/strict';
import prompts from './prompts.js';
import { matchAnswer } from './answers.js';

const hotel = [['Bed'], ['Television', 'TV'], ['Bathroom'], ['Towels'], ['Kettle']];
test('hotel television matches articles, common equivalents and one typo', () => {
  for (const answer of ['a tv', 'T.V.', 'the television', 'televsion', 'teleivsion']) {
    assert.deepEqual(matchAnswer(answer, hotel), { rank: 1, label: 'Television' });
  }
});
test('matches authored forms and conservative plural forms', () => {
  const choices = [['Cat', 'kitty'], ['Dog'], ['Café']];
  for (const input of ['kitty', 'cats', 'The cat']) assert.equal(matchAnswer(input, choices)?.rank, 0);
  assert.equal(matchAnswer('cafe', choices)?.rank, 2);
  assert.equal(matchAnswer('dishes', [['Dish'], ['Box']])?.rank, 0);
  assert.equal(matchAnswer('boxes', [['Dish'], ['Box']])?.rank, 1);
  assert.equal(matchAnswer('tv', [['TV'], ['Television']])?.rank, 0);
});
test('rejects ambiguous or unsafe approximations', () => {
  const choices = [['Car'], ['Cart'], ['Plate'], ['Plates']];
  for (const input of ['no car', 'carpet', 'ca', 'platees']) assert.equal(matchAnswer(input, choices), null);
  assert.equal(matchAnswer('plates', [['Plate'], ['Plate']]), null);
  assert.equal(matchAnswer('hourse', [['House'], ['Horse']]), null);
  assert.equal(matchAnswer('bowels', [['Towels']]), null);
  assert.equal(matchAnswer('televisio', [['Television']]), null);
  assert.equal(matchAnswer('call', [['Phone'], ['Keys']]), null);
  assert.equal(matchAnswer('see', [['Watch'], ['Keys']]), null);
  assert.equal(matchAnswer('call charger', [['Phone charger'], ['Keys']]), null);
  assert.equal(matchAnswer('sofa', [['Couch'], ['Desk']])?.rank, 0);
  assert.equal(matchAnswer('sofa', [['Couch'], ['Lounge']]), null);
  assert.equal(matchAnswer('turn fan off', [['Turn on fan'], ['Open window']]), null);
  assert.equal(matchAnswer('waterproof', [['Raincoat'], ['Waterproof shoes'], ['Waterproof bag']]), null);
  assert.equal(matchAnswer('lounge', [['Couch'], ['Lounge cushion']]), null);
});

test('all authored canonical answers and aliases keep their ranks', () => {
  for (const prompt of prompts) {
    prompt.answers.forEach((forms, rank) => forms.forEach(form => {
      assert.equal(matchAnswer(form, prompt.answers)?.rank, rank, `${prompt.id}: ${form}`);
    }));
  }
});

test('accepts unlisted WordNet equivalents on current boards', () => {
  const evenings = prompts.find(prompt => prompt.id === 'survey-living-room-evening-noise').answers;
  const homeOffice = prompts.find(prompt => prompt.id === 'survey-work-from-home-noise').answers;
  assert.deepEqual(matchAnswer('the telly', evenings), { rank: 0, label: 'Television' });
  assert.deepEqual(matchAnswer('washer', homeOffice), { rank: 7, label: 'Washing machine' });
});

test('resolves whole phrases without confusing reception actions or cinema choices', () => {
  const cinema = [['Choose another session', 'book later session'], ['See another film', 'choose another movie'], ['Book another cinema'], ['Come back another day'], ['Choose another activity']];
  const key = [['Ask reception for another', 'get replacement', 'go to the front desk'], ['Search their bag', 'look for it'], ['Check pockets'], ['Call reception'], ['Ask their travelling companion']];
  for (const answer of ['watch another movie', 'watch a different movie']) assert.equal(matchAnswer(answer, cinema)?.rank, 1);
  for (const answer of ['later showing', 'reserve a later showing']) assert.equal(matchAnswer(answer, cinema)?.rank, 0);
  assert.equal(matchAnswer('book a different theater', cinema)?.rank, 2);
  assert.equal(matchAnswer('go to the front desk', key)?.rank, 0);
  assert.equal(matchAnswer('phone the front desk', key)?.rank, 3);
  assert.equal(matchAnswer('a flat-screen tv', hotel)?.rank, 1);
  assert.equal(matchAnswer('wash cloths', hotel)?.rank, 3);
});

test('preserves actions, modifiers, negation and ambiguous siblings', () => {
  const choices = [['Call reception'], ['Visit reception'], ['Cancel the reservation']];
  assert.equal(matchAnswer('do not call reception', choices), null);
  assert.equal(matchAnswer('call reception or cancel reservation', choices), null);
  assert.equal(matchAnswer('reception', choices), null);
  assert.equal(matchAnswer('phone reception', choices)?.rank, 0);
  assert.equal(matchAnswer('visit reception', choices)?.rank, 1);
  assert.equal(matchAnswer('carpet', [['Car'], ['Cart']]), null);
});
