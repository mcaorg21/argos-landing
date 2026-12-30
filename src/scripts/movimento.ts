// Movimento da página: títulos que se compõem letra a letra, números que contam, linhas que se desenham, leitura que
// acende palavra por palavra e as páginas que trocam de lado. Com "reduzir movimento", nada disso roda.
// Acessibilidade: todo texto animado tem uma versão inteira para leitor de tela, nenhuma página fica escondida da
// navegação por teclado, e as teclas de rolagem trocam de página.

const calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const compor = [...document.querySelectorAll<HTMLElement>('[data-compor]')];

// Quebra o texto de um elemento em palavras (e, se pedido, em letras), mantendo os filhos (destaques) no lugar.
function dividir(el: HTMLElement, porLetra: boolean): HTMLElement[] {
  const unidades: HTMLElement[] = [];
  const andar = (no: Node) => {
    for (const filho of [...no.childNodes]) {
      if (filho.nodeType === Node.ELEMENT_NODE) { andar(filho); continue; }
      if (filho.nodeType !== Node.TEXT_NODE) continue;
      const pedaco = document.createDocumentFragment();
      for (const parte of (filho.textContent ?? '').split(/(\s+)/)) {
        if (!parte) continue;
        if (/^\s+$/.test(parte)) { pedaco.append(' '); continue; }
        const palavra = document.createElement('span');
        palavra.className = 'pl';
        if (porLetra) {
          for (const letra of parte) {
            const l = document.createElement('span');
            l.className = 'lt'; l.textContent = letra; palavra.append(l); unidades.push(l);
          }
        } else { palavra.classList.add('lt'); palavra.textContent = parte; unidades.push(palavra); }
        pedaco.append(palavra);
      }
      filho.replaceWith(pedaco);
    }
  };
  andar(el);
  return unidades;
}

// Um texto partido em letras seria soletrado pelo leitor de tela. Aqui o texto inteiro fica disponível para ele, e a
// parte animada (devolvida pela função) fica só para os olhos. Em títulos, o nome vem por aria-label; nos demais
// elementos, por um trecho invisível, porque aria-label não vale em parágrafo.
function paraLeitor(el: HTMLElement): HTMLElement {
  const texto = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  const visual = document.createElement('span');
  visual.setAttribute('aria-hidden', 'true');
  visual.append(...el.childNodes);
  if (/^H[1-6]$/.test(el.tagName)) { el.setAttribute('aria-label', texto); el.append(visual); }
  else { const lido = document.createElement('span'); lido.className = 'sr-only'; lido.textContent = texto; el.append(lido, visual); }
  return visual;
}

if (calmo) {
  compor.forEach((el) => el.classList.add('pronto'));
  document.querySelectorAll('.rv').forEach((el) => el.classList.add('on'));
} else {
  // 1. títulos: letra a letra
  for (const el of compor) {
    dividir(paraLeitor(el), true).forEach((l, i) => l.style.setProperty('--k', String(i)));
    el.classList.add('pronto');
  }

  // 2. números: contam de zero até o valor
  const contadores = [...document.querySelectorAll<HTMLElement>('[data-conta]')].map((el) => {
    const m = (el.textContent ?? '').trim().match(/^(\D*)(\d[\d.]*)(.*)$/);
    if (!m) return null;
    const alvo = Number(m[2].replace(/\./g, ''));
    // o valor verdadeiro continua no texto (para leitor de tela e buscadores); só a cópia visual conta a partir de zero
    const visual = paraLeitor(el);
    visual.textContent = `${m[1]}0${m[3]}`;
    return { el, visual, antes: m[1], alvo, depois: m[3] };
  });
  const contar = (el: Element) => {
    const c = contadores.find((x) => x?.el === el);
    if (!c) return;
    const t0 = performance.now(), DUR = c.alvo >= 10 ? 3200 : 1700; // números maiores (45, 70) contam mais devagar
    const quadro = (t: number) => {
      const k = Math.min(1, (t - t0) / DUR);
      c.visual.textContent = `${c.antes}${Math.round(c.alvo * (1 - Math.pow(1 - k, 4))).toLocaleString('pt-BR')}${c.depois}`;
      if (k < 1) requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  };

  // 3. entrada ao rolar (blocos, títulos, linhas e números usam a mesma classe .on)
  const revelar = (el: Element) => {
    if (el.classList.contains('on')) return;
    el.classList.add('on');
    if ((el as HTMLElement).dataset.conta !== undefined) contar(el);
    ver.unobserve(el);
  };
  // (sem margem de corte embaixo: no celular o último número da faixa fica rente à base da tela e nunca "entrava")
  const ver = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) revelar(e.target);
  }, { threshold: 0.01 });
  const animados = '.rv, [data-compor], [data-conta]';
  document.querySelectorAll(animados).forEach((el) => ver.observe(el));

  // 4. leitura: as palavras acendem conforme a rolagem; o destaque se pinta quando todas as palavras dele foram lidas
  const leituras = [...document.querySelectorAll<HTMLElement>('[data-ler]')].map((el) => ({
    el, palavras: dividir(paraLeitor(el), false), marcas: [...el.querySelectorAll<HTMLElement>('mark')],
  }));

  // 5. o que acompanha a rolagem quadro a quadro
  const main = document.querySelector<HTMLElement>('main');
  const laminas = [...document.querySelectorAll<HTMLElement>('[data-slide]')];
  const miolos = laminas.map((s) => s.firstElementChild as HTMLElement);
  let reancorar = false;
  const alt = (el: HTMLElement) => el.getBoundingClientRect().height;
  // Cada lâmina é uma página: se o conteúdo passar da altura da tela, ele é reduzido até caber (no máximo 20%).
  // Abaixo disso o texto ficaria pequeno demais, então a lâmina mantém o tamanho e rola na vertical antes de trocar.
  // Depois, cada lâmina gruda quando o seu final encosta na base da tela.
  // Alturas da tela em pixels: 'lvh' é a tela sem a barra de endereço do celular (não muda), 'svh' é com a barra.
  const sonda = document.createElement('div');
  sonda.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none';
  document.body.append(sonda);
  const tela = (unidade: 'lvh' | 'svh') => { sonda.style.height = `100${unidade}`; return sonda.getBoundingClientRect().height || window.innerHeight; };
  const prender = () => {
    // a lâmina tem a altura cheia (lvh); o conteúdo precisa caber na altura com a barra (svh). A diferença é a sobra.
    const cheia = tela('lvh'), sobra = Math.max(0, cheia - tela('svh'));
    miolos.forEach((m, i) => {
      // (as curvas decorativas da faixa preta são SVG soltos na lâmina: não entram no ajuste de tamanho)
      const filhos = ([...m.children] as HTMLElement[]).filter((f) => !(f instanceof SVGElement));
      filhos.forEach((f) => { f.style.zoom = ''; });
      // altura natural do conteúdo (sem o mínimo de uma tela), já contando a sobra de baixo
      m.style.minHeight = '0px';
      const h = alt(m);
      m.style.minHeight = '';
      const cabe = cheia - (i === 0 && main ? main.offsetTop : 0);
      if (h > cabe + 1) {
        const z = Math.max(0.8, Math.floor(((cabe - 2 - sobra) / Math.max(1, h - sobra)) * 1000) / 1000);
        filhos.forEach((f) => { f.style.zoom = z.toFixed(3); });
      }
    });
    // altura da faixa preta dos números, para a rampa da página seguinte começar exatamente na mesma altura
    const faixa = miolos[0]?.querySelector<HTMLElement>('section[aria-label]');
    if (faixa) document.documentElement.style.setProperty('--faixa', `${alt(faixa).toFixed(1)}px`);
    laminas.forEach((s) => { s.style.top = `${Math.min(0, cheia - alt(s))}px`; });
    reancorar = true;
  };
  prender();
  window.addEventListener('resize', prender);
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(() => { prender(); aoRolar(); }); laminas.forEach((s) => ro.observe(s)); }
  const nomes = laminas.map((s) => s.querySelector('section[id]')?.id ?? '');
  let pagina = -1;
  const rodape = document.querySelector('footer');
  const pedida = nomes.indexOf(location.hash.slice(1)); // lido antes de o endereço começar a ser atualizado
  // tira a âncora do endereço já no início: assim o navegador não tenta rolar até ela por conta própria no fim do
  // carregamento (o que deixava a página fora do lugar). O endereço volta sozinho quando a página encaixa.
  if (pedida > 0) history.replaceState(null, '', location.pathname + location.search);
  let pedido = 0, ys = window.scrollY, folgaAtual = 1, animando = false;
  const inicios: number[] = [];
  const atualizar = () => {
    pedido = 0;
    const y = window.scrollY, vh = window.innerHeight;
    // Rolagem horizontal: quem prende as lâminas na tela é o CSS (sticky). Aqui só o deslize lateral: na
    // troca, a atual sai pela esquerda e a seguinte entra pela direita, coladas. ys é a rolagem levemente amortecida.
    ys += (y - ys) * 0.3;
    if (animando || Math.abs(y - ys) < 0.4) ys = y; // no encaixe o movimento já é suavizado
    if (laminas.length > 1) {
      // largura útil da página, sem a barra de rolagem: com a largura da janela, as páginas ficavam separadas por
      // uma fresta do tamanho da barra durante a troca
      const vw = document.documentElement.clientWidth, folga = alt(laminas[1]) - alt(miolos[1]);
      let topo = main ? main.offsetTop : 0;
      const ps = laminas.map((s, i) => {
        inicios[i] = topo - i * folga; // rolagem em que começa a troca para a lâmina i
        const p = i === 0 ? 1 : Math.max(0, Math.min(1, (ys - inicios[i]) / Math.max(1, folga)));
        topo += alt(s);
        return p;
      });
      folgaAtual = folga;
      // se as alturas mudaram (janela redimensionada, fontes carregadas), a página em que a pessoa está continua
      // encaixada no lugar, em vez de ficar a meio caminho de uma troca
      if (reancorar) {
        reancorar = false;
        const lugar = inicios[pagina] + folga;
        if (pagina > 0 && !animando && Math.abs(y - lugar) > 1 && Math.abs(y - lugar) < vh * 0.4) {
          ys = lugar; window.scrollTo({ top: lugar, behavior: 'instant' });
        }
      }
      miolos.forEach((m, i) => {
        const entra = ps[i], sai = ps[i + 1] ?? 0;
        const x = sai > 0 ? -sai * vw : (1 - entra) * vw;
        // As páginas fora da tela ficam só deslocadas para o lado (o <main> recorta o que sobra). Não são escondidas
        // com visibility/display, para continuarem no leitor de tela e na ordem da tecla Tab.
        m.style.transform = x ? `translate3d(${x.toFixed(1)}px, 0, 0)` : '';
      });
      (window as unknown as { __laminas?: number[] }).__laminas = ps;
      // o endereço acompanha a página em que a pessoa está (#o-que-entrega, #como-funciona...), sem criar histórico
      const atual = ps.reduce((m, p, i) => (p >= 0.5 ? i : m), 0);
      // sobre a última página (a preta) o cabeçalho fica escuro também
      // (ao descer até o rodapé, que é claro, o cabeçalho volta a ficar claro como ele)
      const noRodape = (rodape?.getBoundingClientRect().top ?? 1e6) < vh - 56; // já aparece um bom pedaço do rodapé
      document.getElementById('topo')?.classList.toggle('escuro', atual === laminas.length - 1 && !noRodape);
      if (atual !== pagina) {
        pagina = atual;
        // garantia: tudo o que anima na página que acabou de chegar aparece, mesmo o que ficou fora da área visível
        // (com a barra de endereço do celular aberta, a base da página fica abaixo da tela)
        laminas[atual].querySelectorAll(animados).forEach(revelar);
        const id = atual > 0 ? nomes[atual] : '';
        history.replaceState(null, '', id ? `#${id}` : location.pathname + location.search);
      }
    }
    if (ys !== y) aoRolar();
    const ps = (window as unknown as { __laminas?: number[] }).__laminas;
    for (const { el, palavras, marcas } of leituras) {
      const r = el.getBoundingClientRect();
      // numa lâmina a página não anda na vertical: a leitura acende conforme a lâmina entra pela lateral
      const n = ps ? laminas.findIndex((s) => s.contains(el)) : -1;
      if (n < 0 && (r.top > vh || r.bottom < 0)) continue;
      const p = n >= 0 ? Math.max(0, Math.min(1, (ps![n] - 0.3) / 0.65))
        : Math.max(0, Math.min(1, (vh * 0.88 - r.top) / (r.height + vh * 0.05)));
      const ate = Math.round(p * palavras.length);
      palavras.forEach((w, i) => w.classList.toggle('lido', i < ate));
      marcas.forEach((m) => m.classList.toggle('on', !m.querySelector('.lt:not(.lido)')));
    }
  };
  const aoRolar = () => { if (!pedido) pedido = requestAnimationFrame(atualizar); };
  // Encaixe: a troca de página é um movimento só. Na roda do mouse ou no touchpad, o primeiro giro já leva até a
  // página seguinte (ou a anterior) e ela para certinha no lugar. Com o dedo, o teclado ou a barra de rolagem, se a
  // rolagem parar no meio de uma troca, a página termina o movimento sozinha no sentido em que ia.
  let ultimoY = window.scrollY, sentido = 1, espera = 0, tocando = false, fimAnim = 0, ultimaRoda = 0;
  let vez = 0; // um novo destino cancela o movimento anterior
  const irPara = (alvo: number) => {
    animando = true;
    const esta = ++vez, y0 = window.scrollY, t0 = performance.now(), DUR = 1300;
    const quadro = (t: number) => {
      if (esta !== vez) return;
      const k = Math.min(1, (t - t0) / DUR), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo({ top: y0 + (alvo - y0) * e, behavior: 'instant' });
      if (k < 1) requestAnimationFrame(quadro); else { animando = false; fimAnim = performance.now(); }
    };
    requestAnimationFrame(quadro);
  };
  // para onde uma "rolagem" no sentido d (1 desce, -1 sobe) leva, se a pessoa está na divisa de uma troca de página
  const vizinha = (d: number) => {
    const y = window.scrollY;
    for (let i = 1; i < laminas.length; i++) {
      const ini = inicios[i], fim = ini + folgaAtual;
      if (d > 0 ? y >= ini - 2 && y < fim - 2 : y > ini + 2 && y <= fim + 2) return d > 0 ? fim : ini;
    }
    return null;
  };
  // Teclado: as teclas de rolagem trocam de página (fora das divisas, a rolagem normal do navegador continua valendo)
  window.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const alvoTecla = ev.target as HTMLElement | null;
    if (alvoTecla?.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const interativo = !!alvoTecla?.closest?.('a, button');
    let destino: number | null = null;
    if (ev.key === 'PageDown' || ev.key === 'ArrowDown' || (ev.key === ' ' && !ev.shiftKey && !interativo)) destino = vizinha(1);
    else if (ev.key === 'PageUp' || ev.key === 'ArrowUp' || (ev.key === ' ' && ev.shiftKey && !interativo)) destino = vizinha(-1);
    else if (ev.key === 'Home') destino = 0;
    else if (ev.key === 'End') destino = inicios[laminas.length - 1] + folgaAtual;
    else return;
    if (animando) { ev.preventDefault(); return; }
    if (destino === null) return;
    ev.preventDefault();
    irPara(destino);
  });
  // Foco (tecla Tab, leitor de tela): quando o foco entra num link de outra página, essa página vem para a tela
  document.addEventListener('focusin', (ev) => {
    const n = laminas.findIndex((s) => s.contains(ev.target as Node));
    if (n < 0) return;
    const lugar = n === 0 ? 0 : inicios[n] + folgaAtual, fimDela = inicios[n + 1] ?? Infinity, y = window.scrollY;
    if (y >= lugar - 2 && y <= fimDela + 2) return; // já está nela
    irPara(lugar);
  });
  window.addEventListener('wheel', (ev) => {
    if (ev.ctrlKey) return; // zoom do navegador
    const agora = performance.now(), novoGesto = agora - ultimaRoda > 90;
    ultimaRoda = agora;
    if (animando) { ev.preventDefault(); return; }
    const d = Math.sign(ev.deltaY);
    if (!d) return;
    const destino = vizinha(d);
    if (destino === null) return;
    ev.preventDefault();
    // a inércia do touchpad continua mandando giros depois da troca: só um gesto novo dispara a próxima
    if (novoGesto || agora - fimAnim > 700) irPara(destino);
  }, { passive: false });
  // links internos (ex.: "Como funciona") levam à página certa, já encaixada
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener('click', (ev) => {
    const destino = document.getElementById(a.getAttribute('href')!.slice(1));
    const n = destino ? laminas.findIndex((s) => s.contains(destino)) : -1;
    if (n < 1) return;
    ev.preventDefault();
    irPara(inicios[n] + folgaAtual);
  }));
  const assentar = () => {
    if (tocando || animando) return;
    const y = window.scrollY;
    for (let i = 1; i < laminas.length; i++) {
      const ini = inicios[i], fim = ini + folgaAtual;
      if (y <= ini + 2 || y >= fim - 2) continue;
      const p = (y - ini) / folgaAtual;
      // só segue no sentido da rolagem se foi a pessoa que rolou há pouco; um deslocamento vindo do próprio
      // navegador (âncora do endereço, mudança de altura) volta para a página mais próxima
      const gesto = performance.now() - ultimoGesto < 1500;
      irPara((gesto ? (sentido > 0 ? p > 0.03 : p > 0.97) : p > 0.5) ? fim : ini);
      return;
    }
  };
  let ultimoGesto = 0;
  for (const tipo of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
    window.addEventListener(tipo, () => { ultimoGesto = performance.now(); }, { passive: true });
  }
  const agendar = () => { clearTimeout(espera); espera = window.setTimeout(assentar, 110); };
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y !== ultimoY) { sentido = y > ultimoY ? 1 : -1; ultimoY = y; }
    if (!animando) agendar();
  }, { passive: true });
  window.addEventListener('touchstart', () => { tocando = true; clearTimeout(espera); }, { passive: true });
  // No celular, deslizar o dedo para os lados também troca de página: a página acompanha o dedo e, ao soltar, o
  // encaixe termina o movimento. Vale na página inteira, inclusive sobre os cartões 3D (que trocam só por toque).
  // Um gesto, uma página: no celular, um deslize rápido na vertical não pode sair rolando por várias páginas com o
  // embalo. Nas divisas entre páginas a rolagem nativa é barrada e o gesto só dispara a troca para a página vizinha.
  let tx0 = 0, ty0 = 0, sy0 = 0, lateral = 0; // lateral: 0 indefinido, 1 arrasto lateral, -1 vertical
  let disparou = false, paginaDoToque = 0, ultimoToque = 0;
  window.addEventListener('touchstart', (ev) => {
    tx0 = ev.touches[0].clientX; ty0 = ev.touches[0].clientY; sy0 = window.scrollY;
    lateral = animando ? -1 : 0;
    disparou = false; paginaDoToque = Math.max(0, pagina); ultimoToque = performance.now();
  }, { passive: true });
  window.addEventListener('touchmove', (ev) => {
    const dx = ev.touches[0].clientX - tx0, dy = ev.touches[0].clientY - ty0;
    ultimoToque = performance.now();
    if (animando) { if (ev.cancelable) ev.preventDefault(); return; }
    if (lateral === 0) {
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { lateral = 1; sy0 = window.scrollY; tx0 = ev.touches[0].clientX; }
      else if (Math.abs(dy) > 10) lateral = -1;
    }
    if (lateral === 1) {
      // dedo para a esquerda = avançar: cada pixel do dedo move a página um pixel para o lado
      if (ev.cancelable) ev.preventDefault();
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: Math.max(0, Math.min(max, sy0 - dx * (folgaAtual / window.innerWidth))), behavior: 'instant' });
      return;
    }
    // vertical (ou ainda indefinido): dedo para cima = descer. Se nesse sentido há uma troca de página, a rolagem do
    // navegador é barrada desde o primeiro movimento e, passado um pequeno limiar, a página vizinha vem inteira.
    if (!dy) return;
    const destino = vizinha(dy < 0 ? 1 : -1);
    if (destino === null) return; // dentro de uma página mais alta que a tela, ou no rodapé: rolagem normal
    if (ev.cancelable) ev.preventDefault();
    if (!disparou && lateral === -1 && Math.abs(dy) > 22) { disparou = true; irPara(destino); }
  }, { passive: false });
  // Rede de segurança para o embalo: se a rolagem nativa (numa página alta, ou vinda do rodapé) passar da página
  // vizinha àquela em que o dedo começou, ela é contida ali.
  window.addEventListener('scroll', () => {
    if (animando || performance.now() - ultimoToque > 3000 || lateral === 1) return;
    const ultima = laminas.length - 1, p = paginaDoToque, y = window.scrollY;
    const maximo = p >= ultima ? Infinity : inicios[p + 1] + folgaAtual;
    const minimo = p <= 1 ? 0 : inicios[p - 1] + folgaAtual;
    if (y > maximo + 2) window.scrollTo({ top: maximo, behavior: 'instant' });
    else if (y < minimo - 2) window.scrollTo({ top: minimo, behavior: 'instant' });
  }, { passive: true });
  window.addEventListener('touchend', () => { tocando = false; agendar(); }, { passive: true });
  window.addEventListener('scroll', aoRolar, { passive: true });
  window.addEventListener('resize', aoRolar);
  atualizar();
  // abrir o endereço de uma página (ex.: /#como-funciona) já cai nela, encaixada
  if (pedida > 0) {
    const cair = () => { window.scrollTo({ top: inicios[pedida] + folgaAtual, behavior: 'instant' }); };
    // o navegador também tenta rolar até a âncora, em momentos diferentes do carregamento: reposiciona depois dele
    animando = true; // segura o encaixe automático enquanto isso
    cair(); window.addEventListener('load', () => { cair(); setTimeout(cair, 80); }, { once: true });
    setTimeout(() => { cair(); animando = false; }, 600);
  }

}
