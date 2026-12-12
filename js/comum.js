// ---------- Menu em abas: em linha quando cabe, botão quando não cabe
const barra = document.querySelector('.barra'), linha = barra.querySelector('.miolo'), menu = document.getElementById('menu');
const abas = [...menu.querySelectorAll('.aba')].map(botao => ({ botao, li: botao.parentElement, sub: botao.nextElementSibling, previa: false }));
let anterior = 0, largo = null;

function ajustarMenu() {
  const w = barra.clientWidth;
  if (largo === false && w <= anterior) { anterior = w; return; }
  anterior = w;
  const aberto = menu.hasAttribute('popover') && menu.matches(':popover-open');
  barra.classList.add('largo');
  menu.removeAttribute('popover');
  const cabe = linha.scrollWidth <= linha.clientWidth;
  barra.classList.toggle('largo', cabe);
  if (!cabe) { menu.setAttribute('popover', 'auto'); if (aberto) menu.showPopover(); }
  if (cabe === largo) return;
  largo = cabe;
  for (const { botao, sub } of abas) {
    cabe ? sub.setAttribute('popover', 'auto') : sub.removeAttribute('popover');
    sub.hidden = !cabe;
    botao.setAttribute('aria-expanded', 'false');
  }
}
const obs = new ResizeObserver(ajustarMenu);
obs.observe(barra);
obs.observe(menu);
ajustarMenu();
setTimeout(() => barra.classList.add('pronta'), 300);

const temMouse = matchMedia('(hover: hover)');
for (const a of abas) {
  const { botao, li, sub } = a;
  botao.addEventListener('click', e => {
    if (!largo) { sub.hidden = !sub.hidden; botao.setAttribute('aria-expanded', String(!sub.hidden)); return; }
    if (a.previa) { a.previa = false; e.preventDefault(); }   // o clique fixa o que o mouse abriu
  });
  sub.addEventListener('toggle', e => {
    botao.setAttribute('aria-expanded', String(e.newState === 'open'));
    if (e.newState === 'closed') a.previa = false;
    else if (!CSS.supports('position-area', 'block-end')) {
      const r = botao.getBoundingClientRect();
      sub.style.top = `${r.bottom}px`;
      sub.style.left = `${Math.max(0, Math.min(r.left, innerWidth - sub.offsetWidth))}px`;
    }
  });
  li.addEventListener('pointerenter', e => {
    if (largo && temMouse.matches && e.pointerType !== 'touch' && !sub.matches(':popover-open')) { sub.showPopover({ source: botao }); a.previa = true; }
  });
  li.addEventListener('pointerleave', () => { if (a.previa) sub.hidePopover(); });
  li.addEventListener('focusout', e => { if (largo && e.relatedTarget && !li.contains(e.relatedTarget) && sub.matches(':popover-open')) sub.hidePopover(); });
}
menu.addEventListener('click', e => {
  if (!e.target.closest('a')) return;
  for (const p of [menu, ...abas.map(a => a.sub)]) if (p.hasAttribute('popover') && p.matches(':popover-open')) p.hidePopover();
});

// ---------- Preferências
const guardar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

// O site abre sempre no claro; o escuro só entra se a pessoa pedir
const meta = document.querySelector('meta[name="color-scheme"]'), tema = document.querySelector('.tema');
tema.addEventListener('click', () => {
  const alvo = meta.content === 'dark' ? 'light' : 'dark';
  guardar('tema', alvo === 'dark' ? 'dark' : null);
  const trocar = () => { meta.content = alvo; };
  if (!document.startViewTransition || calmo.matches) return trocar();
  const r = tema.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(trocar).ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
    { duration: 520, easing: 'cubic-bezier(.3,.7,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
});
addEventListener('storage', e => { if (e.key === 'tema') meta.content = e.newValue ?? 'light'; });

const raiz = document.documentElement;
for (const b of document.querySelectorAll('[data-letra]')) b.addEventListener('click', () => {
  const atual = parseFloat(raiz.style.getPropertyValue('--escala')) || 1;
  const v = Math.min(1.5, Math.max(.9, atual + Number(b.dataset.letra))).toFixed(1);
  raiz.style.setProperty('--escala', v);
  guardar('escala', v);
});

const contraste = document.querySelector('.contraste-botao');
contraste.setAttribute('aria-pressed', raiz.classList.contains('contraste'));
contraste.addEventListener('click', () => {
  const on = raiz.classList.toggle('contraste');
  contraste.setAttribute('aria-pressed', on);
  guardar('contraste', on ? '1' : null);
});

// O endereço do Portal da Transparência pode ser trocado pelo painel
import('./dados.js').then(d => d.ajustes()).then(({ portal }) => {
  if (!/^https:\/\//.test(portal ?? '')) return;
  for (const a of document.querySelectorAll('[data-portal]')) { a.href = portal; a.hidden = false; }
  for (const el of document.querySelectorAll('[data-sem-portal]')) el.hidden = true;
}).catch(console.error);

// VLibras: serviço oficial do governo federal. Entra depois da página, para não atrasar a abertura
addEventListener('load', () => setTimeout(() => {
  const caixa = document.createElement('div');
  caixa.setAttribute('vw', ''); caixa.className = 'enabled';
  caixa.innerHTML = '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
  document.body.append(caixa);
  const s = document.createElement('script');
  s.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
  s.onload = () => { new window.VLibras.Widget('https://vlibras.gov.br/app'); window.onload?.(); };
  document.body.append(s);
}, 1200));

document.getElementById('hoje').textContent = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'America/Sao_Paulo' }).format(new Date());

// ---------- Entrada dos blocos ao rolar (sem script ou com movimento reduzido, tudo já aparece)
if (!calmo.matches) {
  const ver = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('visto'); ver.unobserve(e.target); if (e.target.matches('.numeros')) contar(e.target); }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const el of document.querySelectorAll('[data-revela]')) { el.classList.add('anima'); ver.observe(el); }
}
function contar(bloco) {
  const ns = [...bloco.querySelectorAll('b')].map(el => ({ el, fim: Number(el.textContent.replace(/\D/g, '')) }));
  const t0 = performance.now();
  (function passo(t) {
    const p = Math.max(0, Math.min(1, (t - t0) / 1100)), k = 1 - (1 - p) ** 3;
    for (const { el, fim } of ns) el.textContent = Math.round(fim * k).toLocaleString('pt-BR');
    if (p < 1) requestAnimationFrame(passo);
  })(t0);
}
