// MAG Hub na tela do celular (#/instalar): instala pelo navegador, sem loja de aplicativos.
// A tela abre também para quem não entrou na conta, para o link poder ser mandado para a galera.
// Nome, ícone e endereço do app ficam em public/estudos/manifest.webmanifest.

const DEPOIS = 'mag-instalar-depois';

/** 'iphone', 'android' ou 'computador'; o iPad se apresenta como Macintosh, mas tem toque */
export function aparelho({ userAgent, maxTouchPoints = 0 } = navigator) {
    if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'iphone';
    return /Android/.test(userAgent) ? 'android' : 'computador';
}

/** Aberto pelo ícone, e não numa aba do navegador */
export const instalado = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// dentro do Instagram e do Facebook não existe a opção de instalar
const dentroDeOutroApp = () => /Instagram|FBAN|FBAV/.test(navigator.userAgent);

const naoOferecer = () => {
    try {
        localStorage.setItem(DEPOIS, '1');
    } catch {
        // sem localStorage o convite só não fica lembrado
    }
};

function podeOferecer() {
    try {
        return aparelho() !== 'computador' && !instalado() && !localStorage.getItem(DEPOIS);
    } catch {
        return false;
    }
}

// o Chrome entrega a janela de instalação neste evento, às vezes antes de a tela existir
let pedido = null;

/** Chamar uma vez, ao abrir o site. aoMudar: redesenha a tela quando o botão passa a funcionar ou o app é instalado */
export function iniciarInstalacao(aoMudar) {
    if (instalado()) naoOferecer(); // no Android, o Chrome também deixa de convidar
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        pedido = e;
        aoMudar();
    });
    window.addEventListener('appinstalled', () => {
        pedido = null;
        naoOferecer();
        aoMudar();
    });
}

/** Convite no Início, só no celular e até a pessoa instalar ou dispensar */
export const conviteInstalar = () => (podeOferecer() ? `
            <section class="card i-instalar">
                <img src="/assets/icons/hub-192.png" alt="" width="56" height="56">
                <div class="col">
                    <h2 class="grande">MAG Hub no seu celular</h2>
                    <p>Abra direto pelo ícone, como um app.</p>
                </div>
                <div class="acoes">
                    <a class="btn pequeno" href="#/instalar">Ver como</a>
                    <button class="btn pequeno borda" type="button" data-instalar-depois>Agora não</button>
                </div>
            </section>` : '');

export const ligarConvite = (app) =>
    app.querySelector('[data-instalar-depois]')?.addEventListener('click', (e) => {
        naoOferecer();
        e.currentTarget.closest('.i-instalar').remove();
    });

const COMPARTILHAR = '<svg class="in-icone" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';

const PASSOS = {
    iphone: [
        ['Toque em Compartilhar', `É o ícone ${COMPARTILHAR} do Safari. Se ele não aparecer, toque em “•••” primeiro.`],
        ['Adicionar à Tela de Início', 'Role a lista até achar. Se aparecer “Abrir como app web”, deixe ligado e toque em “Adicionar”.'],
        ['Abra pelo ícone', 'Na primeira vez, entre com a sua conta de novo. O que você já marcou e escreveu continua lá.'],
    ],
    android: [
        ['Abra o menu do Chrome', 'São os três pontinhos “⋮” no alto da tela.'],
        ['Adicionar à tela inicial', 'Em alguns celulares o nome é “Instalar app”. Depois, confirme em “Instalar”.'],
        ['Abra pelo ícone', 'Ele aparece na tela inicial ou junto dos outros apps.'],
    ],
};

const passos = (tipo) => `
        <div class="grade tiles in-passos">
            ${PASSOS[tipo].map(([titulo, texto], i) => `
            <div class="tile"><span class="num">PASSO ${i + 1}</span><b>${titulo}</b><span>${texto}</span></div>`).join('')}
        </div>`;

function comoInstalar() {
    const tipo = aparelho();
    if (instalado()) return '<p class="lead">Tudo certo: você já está usando pelo ícone.</p>';
    if (dentroDeOutroApp()) {
        return `<p class="e-aviso ok">Você abriu por dentro de outro app. Toque no menu dele e escolha abrir no ${tipo === 'iphone' ? 'Safari' : 'Chrome'} para conseguir instalar.</p>`;
    }
    if (pedido) return '<button class="btn in-botao" type="button" id="instalar">Instalar o MAG Hub</button>';
    if (tipo !== 'computador') return passos(tipo);
    return `
        <p class="lead">Abra no celular: <b>www.magzs.com.br/estudos/#/instalar</b></p>
        <h2 class="e-secao-titulo">No iPhone</h2>${passos('iphone')}
        <h2 class="e-secao-titulo">No Android</h2>${passos('android')}`;
}

export function telaInstalar({ app, estado, voltar }) {
    app.innerHTML = `
        ${estado.usuario ? voltar() : ''}
        <section class="e-topo-pagina in-topo">
            <img src="/assets/icons/hub-192.png" alt="" width="96" height="96">
            <div class="col">
                <h1 class="titulo">MAG Hub no <span class="o">celular</span></h1>
                <p class="lead">Um ícone na tela inicial, sem baixar nada de loja e quase sem ocupar espaço.</p>
            </div>
        </section>
        ${comoInstalar()}
        ${estado.usuario ? '' : '<a class="e-escrever" href="#/">Entrar no MAG Hub →</a>'}`;
    app.querySelector('#instalar')?.addEventListener('click', async () => {
        const janela = pedido;
        pedido = null; // cada pedido só vale uma vez; recusou, ficam os passos
        await janela?.prompt();
        await janela?.userChoice;
        if (app.querySelector('.in-topo')) telaInstalar({ app, estado, voltar });
    });
}
