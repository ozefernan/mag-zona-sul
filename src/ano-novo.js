/**
 * Ano Novo: no card do topo, a folha do 31 DEZ se solta, aparece o 01 JAN e os fogos escrevem "2027" em faíscas.
 * Começa sozinha à meia-noite do dia 1º (também para quem já está com a página aberta) e sai no fim do dia 3.
 * Toca uma vez por entrada, atrás do texto, e para quando o topo sai da tela. ?ano-novo mostra fora das datas.
 */
import gsap from 'gsap';

const INICIO = Date.parse('2027-01-01T00:00:00-03:00');
const FIM = Date.parse('2027-01-04T00:00:00-03:00');

/** @returns {'agora'|'espera'|'nao'} se os fogos tocam agora, esperam a virada ou não aparecem */
export function quandoTocar(agora, busca = '') {
    if (/[?&]ano-novo\b/.test(busca)) return 'agora';
    if (agora >= FIM) return 'nao';
    if (agora >= INICIO) return 'agora';
    return INICIO - agora < 864e5 ? 'espera' : 'nao';
}

/** @param {boolean} entrada a página acabou de abrir (quem só voltou para ela não vê os fogos de novo) */
export function iniciarAnoNovo(entrada) {
    const quando = quandoTocar(Date.now(), location.search);
    if (quando === 'espera') setTimeout(tocar, INICIO - Date.now());
    else if (quando === 'agora' && entrada) tocar();
}

const ESPERA = 1.3; // segundos até o título e o card terminarem de entrar

function tocar() {
    const hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.fogos')) return;
    folhinha(hero);
}

/**
 * Tela de desenho no topo, atrás do texto (ou na frente). A cada quadro chama desenhar(dt, t, medidas), que devolve
 * false quando acabou. Para quando o topo sai da tela e se remove no fim.
 */
function animar(hero, desenhar, { naFrente = false, espera = ESPERA } = {}) {
    const tela = document.createElement('canvas');
    tela.className = naFrente ? 'fogos na-frente' : 'fogos';
    tela.setAttribute('aria-hidden', 'true');
    hero.querySelector('.luzes').after(tela);
    const c = tela.getContext('2d');
    const m = { c, L: 0, A: 0, chao: 0, celular: false }; // chao: parte de baixo do topo que cabe na tela
    const medir = () => {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        m.L = hero.clientWidth;
        m.A = hero.clientHeight;
        m.chao = Math.min(m.A, innerHeight);
        m.celular = m.L < 700;
        tela.width = m.L * dpr;
        tela.height = m.A * dpr;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.lineCap = 'round';
    };
    medir();
    let t = -espera;
    let antes = 0;
    let quadro = 0;
    const passo = (agora) => {
        const dt = antes ? Math.min((agora - antes) / 1000, 0.05) : 0; // aba parada não pula o show
        antes = agora;
        t += dt;
        c.globalAlpha = 1;
        c.clearRect(0, 0, m.L, m.A);
        if (desenhar(dt, t, m)) { quadro = requestAnimationFrame(passo); return; }
        olho.disconnect();
        removeEventListener('resize', medir);
        tela.remove();
    };
    // só gasta bateria com o topo na tela
    const olho = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(quadro);
        antes = 0;
        if (e.isIntersecting) quadro = requestAnimationFrame(passo);
    });
    olho.observe(hero);
}

function risco(c, x1, y1, x2, y2, cor, alfa, grossura) {
    c.globalAlpha = alfa;
    c.strokeStyle = cor;
    c.lineWidth = grossura;
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2 + 0.1); // o canvas não desenha linha de tamanho zero, e a faísca parada sumiria
    c.stroke();
}

/** Lima, violeta, lilás, destaque e branco. */
function coresDoSite() {
    const estilo = getComputedStyle(document.documentElement);
    return [...['--acento', '--luz-1', '--luz-3', '--destaque'].map((n) => estilo.getPropertyValue(n).trim()), '#ffffff'];
}

const alturaDoAno = (m) => (m.celular ? 126 : 190);

// ---------- Fogos ----------

// [segundo, posição na largura, altura do estouro em relação ao topo, tamanho]
const FOGOS = [
    [0, 0.14, 0.3, 0.9], [0.5, 0.88, 0.24, 1],
    [3.6, 0.8, 0.42, 0.8], [4.3, 0.2, 0.2, 1], [5.4, 0.62, 0.16, 0.9],
    [6.4, 0.1, 0.5, 0.8], [7.1, 0.9, 0.2, 1.1], [7.5, 0.4, 0.22, 1.1], [7.9, 0.68, 0.34, 0.9],
];
const SUBIDA = 0.8; // segundos do foguete até o estouro
const ANO = { em: 1.2, segura: 2.6 };

function fogos(hero, espera) {
    const cores = coresDoSite();
    const faiscas = [];
    const foguetes = FOGOS.map(([t, x, y, tam], i) => ({ t, x, y, tam, cor: cores[i % cores.length] }));
    foguetes.push({ t: ANO.em, x: 0.5, ano: true, cor: cores[0] });

    const estourar = (f, x, y, m) => {
        if (f.ano) { faiscas.push(...escreverAno(x, y, m.L, cores)); return; }
        const n = m.celular ? 46 : 80;
        const forca = (m.celular ? 190 : 330) * f.tam;
        for (let i = 0; i < n; i++) {
            const ang = (i / n) * Math.PI * 2 + Math.random() * 0.1;
            const v = forca * (i % 3 ? 0.85 + Math.random() * 0.15 : 0.35 + Math.random() * 0.25);
            faiscas.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, vida: 0, dura: 1.1 + Math.random() * 0.7, cor: i % 3 ? f.cor : '#ffffff' });
        }
    };

    animar(hero, (dt, t, m) => {
        const { c, L, chao } = m;
        c.globalCompositeOperation = 'lighter';
        for (let i = foguetes.length - 1; i >= 0; i--) {
            const f = foguetes[i];
            const p = (t - f.t) / SUBIDA;
            if (p < 0) continue;
            const x = f.x * L;
            const topo = f.ano ? alturaDoAno(m) : f.y * chao;
            if (p >= 1) { foguetes.splice(i, 1); estourar(f, x, topo, m); continue; }
            const y = chao + (topo - chao) * (1 - (1 - p) ** 2);
            risco(c, x, y, x, y + 46 * (1 - p) + 4, f.cor, 0.9 - p * 0.4, 2);
        }
        for (let i = faiscas.length - 1; i >= 0; i--) {
            const s = faiscas[i];
            s.vida += dt;
            if (s.vida >= s.dura) { faiscas.splice(i, 1); continue; }
            if (s.alvo && s.vida < s.solta) {
                const p = 1 - 2 ** (-9 * Math.min(s.vida / 0.9, 1));
                const x = s.ox + (s.alvo[0] - s.ox) * p;
                const y = s.oy + (s.alvo[1] - s.oy) * p;
                risco(c, s.x, s.y, x, y, s.cor, 0.75 + 0.25 * Math.sin(s.vida * 9 + s.fase), s.g);
                s.x = x;
                s.y = y;
                continue;
            }
            cair(s, dt, 2.4, 130);
            const resta = 1 - (s.vida - (s.solta || 0)) / (s.dura - (s.solta || 0));
            risco(c, s.x, s.y, s.x - s.vx * 0.06, s.y - s.vy * 0.06, s.cor, Math.min(1, resta * 1.6), s.g || 2);
        }
        return foguetes.length || faiscas.length;
    }, { espera });
}

function cair(s, dt, freio, peso) {
    const f = Math.exp(-freio * dt);
    s.vx *= f;
    s.vy = s.vy * f + peso * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
}

/** Faíscas que saem do estouro, formam o "2027" e depois caem. */
function escreverAno(ox, oy, L, cores) {
    const largura = L < 700 ? 210 : 380;
    const passo = L < 700 ? 5 : 7;
    const molde = document.createElement('canvas');
    molde.width = largura;
    molde.height = Math.ceil(largura * 0.4);
    const m = molde.getContext('2d', { willReadFrequently: true });
    m.textAlign = 'center';
    m.textBaseline = 'middle';
    m.font = '800 100px "Anybody Variable", sans-serif';
    m.font = `800 ${(100 * largura * 0.96) / m.measureText('2027').width}px "Anybody Variable", sans-serif`;
    m.fillText('2027', largura / 2, molde.height / 2);
    const px = m.getImageData(0, 0, molde.width, molde.height).data;
    const faiscas = [];
    for (let y = 0; y < molde.height; y += passo) {
        for (let x = 0; x < largura; x += passo) {
            if (px[(y * largura + x) * 4 + 3] < 128) continue;
            const solta = ANO.segura + Math.random() * 0.5;
            faiscas.push({
                x: ox, y: oy, ox, oy,
                alvo: [ox - largura / 2 + x, oy - molde.height / 2 + y],
                vx: (Math.random() - 0.5) * 60, vy: -Math.random() * 40,
                vida: 0, solta, dura: solta + 0.8 + Math.random() * 0.6,
                fase: Math.random() * 6, g: L < 700 ? 2.4 : 3.2,
                cor: Math.random() < 0.72 ? cores[0] : '#ffffff',
            });
        }
    }
    return faiscas;
}

// ---------- Folhinha: o 31 DEZ se solta do card e aparece o 01 JAN, com faíscas ----------

function folhinha(hero) {
    const dia = document.getElementById('feriasDia');
    if (!dia) { fogos(hero); return; } // o card já virou a contagem do próximo encontro
    const cores = coresDoSite();
    const folha = document.createElement('div');
    folha.className = 'hero-card-dia folha';
    folha.setAttribute('aria-hidden', 'true');
    folha.innerHTML = '<b>31</b><small>DEZ</small>';
    dia.append(folha);
    let soltou = false;
    gsap.timeline({ delay: ESPERA + 0.6, onComplete: () => folha.remove() })
        .set(folha, { transformOrigin: '12% 0%' })
        .to(folha, { rotate: 5, duration: 0.16, ease: 'sine.inOut', yoyo: true, repeat: 3 })
        .to(folha, { rotate: 24, duration: 0.45, ease: 'back.in(2)', onComplete: () => { soltou = true; fogos(hero, 0); } })
        .from(dia.querySelectorAll(':scope > b, :scope > small'), { scale: 0.6, duration: 0.7, ease: 'back.out(3)' })
        .to(folha, { y: 420, duration: 1.5, ease: 'power1.in' }, '<')
        .to(folha, { x: -70, rotate: -50, duration: 1.5, ease: 'sine.inOut' }, '<')
        .to(folha, { opacity: 0, duration: 0.5 }, '<1');

    const faiscas = [];
    let estourou = false;
    animar(hero, (dt, t, m) => {
        const { c } = m;
        c.globalCompositeOperation = 'lighter';
        if (soltou && !estourou) {
            estourou = true;
            const r = dia.getBoundingClientRect();
            const h = hero.getBoundingClientRect();
            for (let i = 0; i < 110; i++) {
                const ang = Math.random() * Math.PI * 2;
                const v = (m.celular ? 420 : 620) * (0.3 + Math.random() * 0.9);
                // saem da borda do quadradinho, para não cobrir o número
                faiscas.push({ x: r.left - h.left + r.width * (0.5 + Math.cos(ang) * 0.5), y: r.top - h.top + r.height * (0.5 + Math.sin(ang) * 0.5), vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 60, vida: 0, dura: 0.9 + Math.random() * 1.1, cor: cores[i % cores.length] });
            }
        }
        for (let i = faiscas.length - 1; i >= 0; i--) {
            const s = faiscas[i];
            s.vida += dt;
            if (s.vida >= s.dura) { faiscas.splice(i, 1); continue; }
            cair(s, dt, 2.8, 150);
            risco(c, s.x, s.y, s.x - s.vx * 0.06, s.y - s.vy * 0.06, s.cor, Math.min(1, (1 - s.vida / s.dura) * 1.6), 2.2);
        }
        return !estourou || faiscas.length;
    }, { naFrente: true });
}
