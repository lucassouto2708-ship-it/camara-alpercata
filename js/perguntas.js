import { raizes } from './dados.js';
const campo = document.getElementById('q-faq'), nada = document.getElementById('faq-nada');
const itens = [...document.querySelectorAll('#faq details')].map(d => ({ li: d.parentElement, palavras: raizes(d.textContent) }));
campo.addEventListener('input', () => {
  const ts = raizes(campo.value);
  for (const i of itens) i.li.hidden = !ts.every(t => i.palavras.some(p => p.startsWith(t)));
  for (const g of document.querySelectorAll('.grupo-faq')) g.hidden = !g.querySelector('li:not([hidden]) details');
  nada.hidden = itens.some(i => !i.li.hidden);
});
