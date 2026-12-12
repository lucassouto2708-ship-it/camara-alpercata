import { agenda, hoje, esc } from './dados.js';
import { compromisso, porExtenso } from './compromisso.js';
const $ = id => document.getElementById(id);
const dia = hoje();
let todos = [], mes = dia.slice(0, 7), escolhido = null;

const somar = (m, n) => new Date(Date.UTC(m.slice(0, 4), m.slice(5) - 1 + n, 1)).toISOString().slice(0, 7);
const filtrados = () => todos.filter(a => !$('tipo').value || a.tipo === $('tipo').value);

function calendario() {
  const doTipo = filtrados(), [a, m] = mes.split('-').map(Number);
  const inicio = new Date(Date.UTC(a, m - 1, 1)), dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
  $('mes').textContent = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(inicio);
  const celulas = [...Array(inicio.getUTCDay()).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)];
  while (celulas.length % 7) celulas.push(null);
  const celula = n => {
    if (!n) return '<td></td>';
    const iso = `${mes}-${String(n).padStart(2, '0')}`, q = doTipo.filter(c => c.data === iso).length, classe = iso === dia ? ' class="hoje"' : '';
    return q ? `<td${classe}><button type="button" data-dia="${iso}" aria-pressed="${iso === escolhido}" aria-label="${porExtenso(iso)}, ${q} ${q === 1 ? 'compromisso' : 'compromissos'}">${n}</button></td>` : `<td${classe}><span>${n}</span></td>`;
  };
  let html = '';
  for (let i = 0; i < celulas.length; i += 7) html += `<tr>${celulas.slice(i, i + 7).map(celula).join('')}</tr>`;
  $('dias').innerHTML = html;
}
function lista() {
  const as = filtrados().filter(a => !escolhido || a.data === escolhido);
  const bloco = (t, ls) => ls.length ? `<h2>${t}</h2><ul class="compromissos">${ls.map(compromisso).join('')}</ul>` : '';
  const ordem = (x, y) => (x.data + (x.hora ?? '')).localeCompare(y.data + (y.hora ?? ''));
  $('compromissos').innerHTML = escolhido
    ? `${bloco(porExtenso(escolhido), as.sort(ordem))}<button type="button" class="secundario" id="todos">Ver todos os dias</button>`
    : bloco('Próximos', as.filter(a => a.data >= dia).sort(ordem)) + bloco('Anteriores', as.filter(a => a.data < dia)) || '<p>Nenhum compromisso marcado.</p>';
}
const tela = () => { calendario(); lista(); };

try {
  todos = await agenda();
  $('tipo').insertAdjacentHTML('beforeend', [...new Set(todos.map(a => a.tipo))].sort().map(t => `<option>${esc(t)}</option>`).join(''));
  $('aviso-exemplo').hidden = !todos.some(a => a.exemplo);
  tela();
  $('tipo').addEventListener('change', () => { escolhido = null; tela(); });
  for (const b of document.querySelectorAll('[data-mes]')) b.addEventListener('click', () => { mes = somar(mes, Number(b.dataset.mes)); calendario(); });
  $('dias').addEventListener('click', e => {
    const d = e.target.closest('[data-dia]')?.dataset.dia;
    if (!d) return;
    escolhido = escolhido === d ? null : d;
    tela();
    $('dias').querySelector(`[data-dia="${d}"]`).focus();
  });
  $('compromissos').addEventListener('click', e => { if (e.target.id === 'todos') { escolhido = null; tela(); } });
} catch (e) {
  console.error(e);
  $('compromissos').innerHTML = '<p>Não foi possível carregar agora. Atualize a página para tentar de novo.</p>';
}
