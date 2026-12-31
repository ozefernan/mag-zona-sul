/**
 * Ano Novo: queima de fogos no topo da página inicial, com um "2027" escrito em faíscas.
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

/** Opções em teste: ?ano-novo=fogos, folhinha, confete ou estrelinha. */
function tocar() {
    const hero = document.querySelector('.hero');
    if (!hero || hero.querySelector('.fogos')) return;
    const opcao = new URLSearchParams(location.search).get('ano-novo');
    ({ folhinha, confete, estrelinha }[opcao] || fogos)(hero);
}

/**
 * Tela de desenho no topo, atrás do texto (ou na frente). A cada quadro chama desenhar(dt, t, medidas), que devolve
 * false quando acabou. Para quando o topo sai da tela e se remove no fim.
 */
function animar(hero, desenhar, naFrente = false) {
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
    let t = -ESPERA;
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

function fogos(hero) {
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
    });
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
        .to(folha, { rotate: 24, duration: 0.45, ease: 'back.in(2)', onComplete: () => { soltou = true; } })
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
    }, true);
}

// ---------- Confete: dois canhões nos cantos e papel picado caindo ----------

function confete(hero) {
    const cores = coresDoSite();
    const papeis = [];
    const canhao = (x, y, lado, m) => {
        for (let i = 0; i < (m.celular ? 38 : 80); i++) {
            const ang = -Math.PI / 2 + lado * (0.08 + Math.random() * (m.celular ? 0.45 : 0.95));
            const v = (m.celular ? 1700 : 2300) * (0.45 + Math.random() * 0.75);
            papeis.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, l: 5 + Math.random() * 5, a: 8 + Math.random() * 7, giro: Math.random() * 6, vg: (Math.random() - 0.5) * 9, tomba: Math.random() * 6, vt: 5 + Math.random() * 7, cor: cores[Math.floor(Math.random() * cores.length)] });
        }
    };
    const tiros = [0, 0.35, 2.6];
    animar(hero, (dt, t, m) => {
        const { c } = m;
        while (tiros.length && t >= tiros[0]) {
            tiros.shift();
            canhao(-10, m.chao * 0.95, 1, m);
            canhao(m.L + 10, m.chao * 0.95, -1, m);
        }
        for (let i = papeis.length - 1; i >= 0; i--) {
            const p = papeis[i];
            cair(p, dt, 1.9, 260);
            p.giro += p.vg * dt;
            p.tomba += p.vt * dt;
            p.x += Math.sin(p.tomba * 0.5) * 22 * dt;
            if (p.y > m.A + 20 && p.vy > 0) { papeis.splice(i, 1); continue; }
            c.save();
            c.translate(p.x, p.y);
            c.rotate(p.giro);
            c.scale(1, Math.cos(p.tomba)); // o papel tomba no ar
            c.globalAlpha = 0.9;
            c.fillStyle = p.cor;
            c.fillRect(-p.l / 2, -p.a / 2, p.l, p.a);
            c.restore();
        }
        return tiros.length || papeis.length;
    });
}

// ---------- Estrelinha: uma vela de faísca escreve 2027 à mão ----------

const LETRA = [ // um traço por número, em caixa de 56 x 100
    'M4 26 C8 -6 52 -4 48 28 C45 54 16 74 3 97 C18 90 34 101 54 94',
    'M34 3 C6 2 -2 44 6 74 C14 106 44 102 51 66 C57 32 50 4 30 4',
    'M4 26 C8 -6 52 -4 48 28 C45 54 16 74 3 97 C18 90 34 101 54 94',
    'M3 8 C20 3 36 9 54 4 C40 32 26 62 20 98',
];

function estrelinha(hero) {
    const [lima] = coresDoSite();
    const pontos = [];
    LETRA.forEach((d, n) => {
        const traco = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        traco.setAttribute('d', d);
        const total = traco.getTotalLength();
        for (let k = 0; k <= 60; k++) {
            const p = traco.getPointAtLength((total * k) / 60);
            pontos.push({ x: p.x + n * 70 - 133, y: p.y - 50, comeco: k === 0 });
        }
    });
    const ESCREVE = 2.8;
    const APAGA = 5.8;
    const faiscas = [];
    animar(hero, (dt, t, m) => {
        const { c } = m;
        c.globalCompositeOperation = 'lighter';
        const escala = m.celular ? 0.76 : 1.15;
        const px = (p) => m.L / 2 + p.x * escala;
        const py = (p) => alturaDoAno(m) + p.y * escala;
        const ate = Math.min(pontos.length, Math.floor((t / ESCREVE) * pontos.length));
        const alfa = Math.max(0, Math.min(1, (APAGA + 1 - t)));
        // o traço de luz: brilho largo e fraco por baixo, miolo claro por cima
        for (const [cor, g, a] of [[lima, 12, 0.16], [lima, 5, 0.55], ['#ffffff', 2, 0.9]]) {
            c.globalAlpha = a * alfa * (0.9 + 0.1 * Math.sin(t * 23));
            c.strokeStyle = cor;
            c.lineWidth = g * (m.celular ? 0.75 : 1);
            c.lineJoin = 'round';
            c.beginPath();
            for (let i = 0; i < ate; i++) c[pontos[i].comeco ? 'moveTo' : 'lineTo'](px(pontos[i]), py(pontos[i]));
            c.stroke();
        }
        const solta = (x, y, v) => {
            const ang = Math.random() * Math.PI * 2;
            const f = v * (0.3 + Math.random());
            faiscas.push({ x, y, vx: Math.cos(ang) * f, vy: Math.sin(ang) * f, vida: 0, dura: 0.25 + Math.random() * 0.55, cor: Math.random() < 0.5 ? lima : '#ffffff' });
        };
        if (ate > 0 && ate < pontos.length) {
            const p = pontos[ate - 1];
            for (let i = 0; i < 240 * dt; i++) solta(px(p), py(p), m.celular ? 190 : 270);
        } else if (t > ESCREVE && t < APAGA && Math.random() < 30 * dt) {
            const p = pontos[Math.floor(Math.random() * pontos.length)]; // brasas que ainda estalam
            for (let i = 0; i < 4; i++) solta(px(p), py(p), 90);
        }
        for (let i = faiscas.length - 1; i >= 0; i--) {
            const s = faiscas[i];
            s.vida += dt;
            if (s.vida >= s.dura) { faiscas.splice(i, 1); continue; }
            cair(s, dt, 3, 240);
            risco(c, s.x, s.y, s.x - s.vx * 0.05, s.y - s.vy * 0.05, s.cor, 1 - s.vida / s.dura, 1.6);
        }
        return t < APAGA + 1;
    });
}
