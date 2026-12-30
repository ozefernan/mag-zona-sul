import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { contarVisita, enderecoLimpo } from '../src/estatisticas.js';

const abrir = (url) => new JSDOM('<head></head>', { url }).window;
const visitas = (janela) => (janela.vaq || []).filter(([tipo]) => tipo === 'pageview');

test('a estatística leva só o caminho, sem código de senha nem tela do MAG Hub', () => {
    assert.equal(enderecoLimpo('https://www.magzs.com.br/estudos/?token=segredo#/diario/123'), 'https://www.magzs.com.br/estudos/');
    const janela = abrir('https://www.magzs.com.br/estudos/?token=segredo#/diario/123');
    contarVisita(janela);
    assert.deepEqual(visitas(janela), [['pageview', { route: '/estudos/', path: '/estudos/' }]]);
    const [, limpar] = janela.vaq.find(([tipo]) => tipo === 'beforeSend');
    assert.equal(limpar({ type: 'pageview', url: janela.location.href }).url, 'https://www.magzs.com.br/estudos/');
    assert.equal(janela.document.querySelector('script').dataset.disableAutoTrack, '1');
});

test('testes locais e prévias não contam', () => {
    for (const url of ['http://localhost:5173/', 'https://magzs-lp-x.vercel.app/']) {
        const janela = abrir(url);
        contarVisita(janela);
        assert.equal(janela.vaq, undefined);
        assert.equal(janela.document.querySelector('script'), null);
    }
});

test('página preparada antes do clique só conta quando a pessoa abre', () => {
    const janela = abrir('https://www.magzs.com.br/estudos/');
    janela.document.prerendering = true;
    contarVisita(janela);
    assert.equal(visitas(janela).length, 0);
    janela.document.prerendering = false;
    janela.document.dispatchEvent(new janela.Event('prerenderingchange'));
    assert.equal(visitas(janela).length, 1);
});
