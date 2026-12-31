import test from 'node:test';
import assert from 'node:assert/strict';
import { quandoTocar } from '../src/ano-novo.js';

const em = (data) => Date.parse(`${data}-03:00`);

test('os fogos esperam a virada e saem no fim do dia 3', () => {
    assert.equal(quandoTocar(em('2026-12-30T12:00:00')), 'nao');
    assert.equal(quandoTocar(em('2026-12-31T23:59:59')), 'espera');
    assert.equal(quandoTocar(em('2027-01-01T00:00:00')), 'agora');
    assert.equal(quandoTocar(em('2027-01-03T23:59:59')), 'agora');
    assert.equal(quandoTocar(em('2027-01-04T00:00:00')), 'nao');
});

test('?ano-novo mostra fora das datas', () => {
    assert.equal(quandoTocar(em('2027-05-01T12:00:00'), '?ano-novo'), 'agora');
});
