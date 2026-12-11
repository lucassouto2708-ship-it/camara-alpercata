// Carrossel em cima da rolagem nativa: dedo no celular, arrastar com o mouse, setas, pontos e troca automática.
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

export function carrossel(raiz, { auto = false, nome = 'Item' } = {}) {
  const trilho = raiz.querySelector('.trilho'), itens = [...trilho.children];
  const pontos = raiz.querySelector('.pontos'), barra = raiz.querySelector('.progresso'), aviso = raiz.querySelector('[role="status"]');
  if (itens.length < 2) return;
  itens.forEach((el, i) => { el.setAttribute('aria-label', `${i + 1} de ${itens.length}`); });

  const pos = i => itens[i].offsetLeft - itens[0].offsetLeft;
  const max = () => trilho.scrollWidth - trilho.clientWidth;
  const perto = x => itens.reduce((m, _, i) => Math.abs(pos(i) - x) < Math.abs(pos(m) - x) ? i : m, 0);
  const noFim = () => trilho.scrollLeft >= max() - 4;
  let alvo = null, marcado = -1, espera;

  function marcar(i) {
    if (i === marcado) return;
    marcado = i;
    if (pontos) [...pontos.children].forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  }
  function aoRolar() {
    if (barra) barra.style.setProperty('--p', max() ? Math.min(1, trilho.scrollLeft / max()) : 1);
    if (alvo === null) marcar(noFim() && pontos ? itens.length - 1 : perto(trilho.scrollLeft));
    clearTimeout(espera);
    espera = setTimeout(() => { alvo = null; aoRolar.fim?.(); }, 140);
  }
  trilho.addEventListener('scroll', aoRolar, { passive: true });

  async function ir(i, pessoa) {
    const daVolta = i < 0 || i >= itens.length || (i > (alvo ?? perto(trilho.scrollLeft)) && alvo === null && noFim());
    if (daVolta) {
      // Dá a volta com um esmaecer, em vez de correr todos os itens para trás
      i = i < 0 ? itens.length - 1 : 0;
      if (!calmo.matches) await trilho.animate({ opacity: [1, 0] }, { duration: 180, easing: 'ease-in' }).finished;
      trilho.scrollTo({ left: Math.min(pos(i), max()), behavior: 'instant' });
      if (!calmo.matches) trilho.animate({ opacity: [0, 1] }, { duration: 320, easing: 'ease-out' });
    } else {
      alvo = i;
      trilho.scrollTo({ left: Math.min(pos(i), max()), behavior: calmo.matches ? 'instant' : 'smooth' });
    }
    marcar(i);
    if (pessoa && aviso) aviso.textContent = `${nome} ${i + 1} de ${itens.length}`;
  }
  const aqui = () => alvo ?? perto(trilho.scrollLeft);
  for (const b of raiz.querySelectorAll('[data-ir]')) b.addEventListener('click', () => ir(aqui() + Number(b.dataset.ir), true));

  if (pontos) {
    pontos.innerHTML = itens.map((_, i) => `<button type="button" aria-label="Ir para ${nome.toLowerCase()} ${i + 1}"><i></i></button>`).join('');
    [...pontos.children].forEach((b, i) => b.addEventListener('click', () => ir(i, true)));
  }

  // Arrastar com o mouse (no toque, a rolagem nativa já faz isso)
  let ini = null, arrastou = false;
  trilho.addEventListener('dragstart', e => e.preventDefault());
  trilho.addEventListener('pointerdown', e => {
    arrastou = false;
    if (e.pointerType === 'mouse' && e.button === 0) ini = { x: e.clientX, s: trilho.scrollLeft, ux: e.clientX, t: e.timeStamp, v: 0 };
  });
  trilho.addEventListener('pointermove', e => {
    if (!ini) return;
    if (!arrastou) {
      if (Math.abs(e.clientX - ini.x) < 6) return;
      arrastou = true;
      trilho.setPointerCapture(e.pointerId);
      trilho.classList.add('arrastando');
    }
    const dt = e.timeStamp - ini.t;
    if (dt > 0) ini.v = 0.7 * ((ini.ux - e.clientX) / dt) + 0.3 * ini.v;
    ini.ux = e.clientX; ini.t = e.timeStamp;
    trilho.scrollLeft = ini.s + ini.x - e.clientX;
  });
  const soltar = () => {
    if (!ini) return;
    const { v, s } = ini;
    ini = null;
    if (!arrastou) return;
    // Solta com o embalo do movimento e encaixa no item mais próximo
    let i = perto(trilho.scrollLeft + v * 260);
    const de = perto(s);
    if (i === de && Math.abs(trilho.scrollLeft - s) > 50) i = Math.max(0, Math.min(itens.length - 1, de + Math.sign(trilho.scrollLeft - s)));
    aoRolar.fim = () => { trilho.classList.remove('arrastando'); aoRolar.fim = null; };
    alvo = i; marcar(i);
    trilho.scrollTo({ left: Math.min(pos(i), max()), behavior: calmo.matches ? 'instant' : 'smooth' });
    aoRolar();
  };
  trilho.addEventListener('pointerup', soltar);
  trilho.addEventListener('pointercancel', soltar);
  trilho.addEventListener('click', e => { if (arrastou) { e.preventDefault(); e.stopPropagation(); arrastou = false; } }, true);

  // Troca automática: o tempo é a própria barrinha do ponto ativo enchendo
  const pausa = raiz.querySelector('.pausa');
  if (auto && pontos && !calmo.matches) {
    raiz.classList.add('auto');
    pontos.addEventListener('animationend', () => ir(aqui() + 1));
    new IntersectionObserver(([e]) => raiz.classList.toggle('fora', !e.isIntersecting), { threshold: 0.4 }).observe(raiz);
    pausa.addEventListener('click', () => {
      const parado = raiz.classList.toggle('parado');
      pausa.setAttribute('aria-label', parado ? 'Continuar troca automática' : 'Pausar troca automática');
    });
  } else if (pausa) pausa.hidden = true;
  aoRolar();
}
