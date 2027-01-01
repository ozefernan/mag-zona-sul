import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { aparelho } from '../src/estudos/instalar.js';
import { secaoDa } from '../src/estudos/navegacao.js';

const raiz = new URL('../', import.meta.url);

test('o app abre o MAG Hub e todos os ícones existem', () => {
    const app = JSON.parse(readFileSync(new URL('public/estudos/manifest.webmanifest', raiz)));
    assert.equal(app.start_url, '/estudos/');
    assert.equal(app.display, 'standalone');
    assert.deepEqual(app.icons.map((i) => i.sizes), ['192x192', '512x512', '512x512']);
    for (const { src } of app.icons) assert.ok(existsSync(new URL(`public${src}`, raiz)), src);
});

test('cada aparelho recebe os passos dele, e o iPad não passa por computador', () => {
    assert.equal(aparelho({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X)' }), 'iphone');
    assert.equal(aparelho({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 }), 'iphone');
    assert.equal(aparelho({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 }), 'computador');
    assert.equal(aparelho({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9)' }), 'android');
});

test('a tela de instalar fica junto de Minha conta', () => assert.equal(secaoDa('instalar'), 'conta'));
