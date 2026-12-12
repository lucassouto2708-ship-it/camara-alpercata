import { esc } from './dados.js';
const parte = (iso, op) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', ...op }).format(new Date(`${iso}T12:00:00Z`));
export const porExtenso = iso => parte(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
// Cartão de um compromisso, usado na página inicial e na agenda
export const compromisso = a => `<li class="compromisso">
  <time class="folhinha" datetime="${esc(a.data)}"><b aria-hidden="true">${Number(a.data.slice(8))}</b><span aria-hidden="true">${parte(a.data, { month: 'short' }).replace('.', '')}</span><span class="visually-hidden">${porExtenso(a.data)}</span></time>
  <div><h3>${esc(a.titulo)}${a.exemplo ? ' <span class="fase">Exemplo</span>' : ''}</h3>
  <p class="nota">${[parte(a.data, { weekday: 'long' }), a.hora && a.hora.replace(':', 'h').replace(/h00$/, 'h').replace(/^0/, ''), a.local].filter(Boolean).map(esc).join(', ')}</p>
  ${a.descricao ? `<p>${esc(a.descricao)}</p>` : ''}</div></li>`;
