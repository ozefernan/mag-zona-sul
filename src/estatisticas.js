/**
 * Visitas do site no Vercel Web Analytics: sem cookies e sem dados de quem visita.
 * Sai só o caminho da página ("/estudos/"): o resto do endereço pode levar o código
 * de nova senha ou dizer qual tela do MAG Hub a pessoa abriu.
 */

const SCRIPT = '/_vercel/insights/script.js';

/** O endereço sem busca (?...) nem tela (#...) */
export const enderecoLimpo = (url) => {
    const { origin, pathname } = new URL(url);
    return origin + pathname;
};

/** Conta uma visita por abertura de página; testes locais e prévias ficam de fora */
export function contarVisita(janela = window) {
    const { document, location } = janela;
    if (location.hostname !== 'www.magzs.com.br') return;
    // página preparada antes do clique só conta se a pessoa abrir mesmo
    if (document.prerendering) {
        document.addEventListener('prerenderingchange', () => contarVisita(janela), { once: true });
        return;
    }
    janela.va ||= (...pedido) => { (janela.vaq ||= []).push(pedido); };
    janela.va('beforeSend', (evento) => ({ ...evento, url: enderecoLimpo(evento.url) }));
    // a contagem automática desligada evita contar de novo a cada tela do MAG Hub
    janela.va('pageview', { route: location.pathname, path: location.pathname });
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.defer = true;
    script.dataset.disableAutoTrack = '1';
    document.head.append(script);
}
