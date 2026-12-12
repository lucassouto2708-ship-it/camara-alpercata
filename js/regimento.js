import { raizes } from './dados.js';
const $ = id => document.getElementById(id);
const campo = $('q-regimento'), caixa = $('regimento');
const artigos = [...caixa.querySelectorAll('article')].map(el => ({ el, n: el.dataset.art, palavras: null }));
const indice = document.querySelector('.indice');
let espera, inteiras = new Set();
const casa = (p, t) => inteiras.has(t) ? p === t : p.startsWith(t);

function marcar(raiz, termos) {
  const nos = [], w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) nos.push(w.currentNode);
  for (const no of nos) {
    const partes = no.data.split(/([\p{L}\p{N}]+)/u);
    if (!partes.some(p => bate(p, termos))) continue;
    const f = document.createDocumentFragment();
    for (const p of partes) {
      if (bate(p, termos)) { const m = document.createElement('mark'); m.textContent = p; f.append(m); } else f.append(p);
    }
    no.replaceWith(f);
  }
}
const bate = (p, termos) => /[\p{L}\p{N}]/u.test(p) && raizes(p).some(r => termos.some(t => casa(r, t)));
function desmarcar() {
  for (const m of caixa.querySelectorAll('mark')) { const pai = m.parentNode; m.replaceWith(m.textContent); pai.normalize(); }
}
function procurar() {
  desmarcar();
  const texto = campo.value.trim(), num = texto.match(/^(?:art(?:igo)?\.?\s*)?(\d{1,3})\s*[ºo]?$/i)?.[1], termos = raizes(texto).filter(t => t.length > 1);
  const filtra = Boolean(num || termos.length);
  caixa.parentElement.classList.toggle('filtrando', filtra);
  let total = 0;
  for (const a of artigos) a.palavras ??= raizes(a.el.textContent);
  // Palavra inteira vale mais: "tribuna" não traz "tribunal". Sem palavra inteira, vale o começo
  inteiras = new Set(termos.filter(t => artigos.some(a => a.palavras.includes(t))));
  for (const a of artigos) {
    const ok = !filtra || (num ? a.n === String(Number(num)) : termos.every(t => a.palavras.some(p => casa(p, t))));
    a.el.hidden = !ok;
    if (ok && filtra) { total++; if (!num) marcar(a.el, termos); }
  }
  // Título só aparece se sobrar artigo debaixo dele
  let dentro = [];
  for (const el of caixa.children) {
    if (/^H\d$/.test(el.tagName)) { const n = Number(el.tagName[1]); dentro = dentro.filter(h => Number(h.tagName[1]) < n); dentro.push(el); el.hidden = filtra; }
    else if (el.tagName === 'ARTICLE' && !el.hidden) for (const h of dentro) h.hidden = false;
  }
  $('achados').textContent = !filtra ? '' : total ? `${total} ${total === 1 ? 'artigo encontrado' : 'artigos encontrados'}` : 'Nenhum artigo encontrado. Tente uma palavra só.';
}
campo.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(procurar, 180); });
$('busca-regimento').addEventListener('submit', e => { e.preventDefault(); clearTimeout(espera); procurar(); caixa.scrollIntoView({ block: 'start' }); });

// Clicar num atalho ou no índice com a busca ligada: mostra tudo de novo antes de ir
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#art-"], a[href^="#p-"]');
  if (a && campo.value) { campo.value = ''; procurar(); }
});

// O índice acompanha a leitura
const links = new Map([...indice.querySelectorAll('a[href^="#p-"]')].map(a => [a.hash.slice(1), a]));
const titulos = [...links.keys()].map(id => $(id));
let marcado = null, pedido = false;
function acompanhar() {
  pedido = false;
  const t = titulos.findLast(h => !h.hidden && h.getBoundingClientRect().top < 160), a = t && links.get(t.id);
  if (!a || a === marcado) return;
  marcado?.removeAttribute('aria-current');
  marcado = a; a.setAttribute('aria-current', 'true');
  const grupo = a.closest('details');
  for (const d of indice.querySelectorAll('details')) d.open = d === grupo;
  if (getComputedStyle(indice).position === 'sticky') indice.scrollTop = grupo.offsetTop - indice.clientHeight / 3;
}
addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(acompanhar); } }, { passive: true });
acompanhar();
