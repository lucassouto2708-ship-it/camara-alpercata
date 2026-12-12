// Página de consulta: filtro, tabela, ordenação e download. Serve para todas as seções da transparência.
import * as d from './dados.js';
const { esc, url, data } = d;
const id = document.querySelector('[data-conjunto]').dataset.conjunto, raiz = document.getElementById('consulta');
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const sem = t => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const POR_VEZ = 25;

const FASES = ['resultado', 'fase'];
function celula(v, t, rotulo, k) {
  if (v == null || v === '') return '<span class="nota">Não informado</span>';
  if (t === 'data') return data(v);
  if (t === 'moeda') return moeda.format(v);
  if (t === 'numero') return esc(String(v).replace('.', ','));
  if (t === 'pdf') return `<a class="abrir" href="${url(v)}">Abrir<span class="visually-hidden"> ${esc(rotulo)}</span></a>`;
  if (k === 'sessao') v = v.replace(/ de \d\d\/\d\d\/\d{4}$/, '');   // a data já tem coluna própria
  if (FASES.includes(k)) return `<span class="fase${v === 'Aprovado' ? ' ok' : ''}">${esc(v)}</span>`;
  if (String(v).length > 110) return `<span class="longo">${esc(v)}</span><button type="button" class="ler-mais" aria-expanded="false">Ler mais</button>`;
  return esc(v);
}
function baixar(nome, tipo, texto) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// Planilhas executam células que começam com = + - @; o apóstrofo impede isso
const csv = v => { let t = String(v ?? ''); if (/^[=+\-@\t]/.test(t) && isNaN(t)) t = `'${t}`; return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };

// No celular, a aba atual aparece inteira
const abaAtual = document.querySelector('.lateral [aria-current]');
if (abaAtual) { const ul = abaAtual.closest('ul'); ul.scrollLeft = abaAtual.offsetLeft - ul.offsetLeft - (ul.clientWidth - abaAtual.offsetWidth) / 2; }

try {
  const [{ colunas, filtros }, { itens, atualizado, declaracao, fonte }] = await Promise.all([d.conjunto(id), d.registros(id)]);
  if (!itens.length) vazio(colunas, declaracao); else tabela(colunas, filtros, itens, atualizado, fonte);
} catch (e) {
  console.error(e);
  raiz.innerHTML = '<p>Não foi possível carregar agora. Atualize a página para tentar de novo.</p>';
}

function vazio(colunas, dec) {
  raiz.innerHTML = dec
    ? `<div class="declaracao"><h2>Não houve ocorrência</h2><p>${esc(dec.texto)}</p><p class="nota">Atualizado em ${data(dec.data)}</p></div>`
    : `<div class="sem-dados"><h2>Estes dados ainda não foram publicados</h2><p>Quando forem, esta página vai mostrar, com filtro e download:</p>
      <ul>${colunas.map(c => `<li>${esc(c.r)}</li>`).join('')}</ul><p><a href="sic.html">Pedir esta informação pelo e-SIC</a></p></div>`;
}

function tabela(colunas, filtros, itens, atualizado, fonte) {
  const colData = colunas.find(c => c.t === 'data')?.k;
  const doItem = { ano: i => String(i.ano ?? i[colData]?.slice(0, 4) ?? ''), mes: i => i.mes ?? MESES[Number(i[colData]?.slice(5, 7)) - 1] ?? '' };
  const valor = (i, f) => doItem[f] ? doItem[f](i) : String(i[f] ?? '');
  const rot = f => ({ ano: 'Ano', mes: 'Mês' })[f] ?? colunas.find(c => c.k === f)?.r ?? f;
  const p = new URLSearchParams(location.search), est = { q: p.get('q') ?? '', ordem: '', desce: false, ate: POR_VEZ };
  for (const f of filtros) est[f] = p.get(f) ?? '';

  raiz.innerHTML = `<form class="filtros"><label class="largo">Palavra-chave <input type="search" name="q" autocomplete="off"></label>
    ${filtros.map(f => {
      const ops = [...new Set(itens.map(i => valor(i, f)).filter(Boolean))].sort((a, b) => f === 'ano' ? b - a : f === 'mes' ? MESES.indexOf(a) - MESES.indexOf(b) : a.localeCompare(b, 'pt-BR'));
      return `<label>${esc(rot(f))} <select name="${f}"><option value="">Todos</option>${ops.map(o => `<option>${esc(o)}</option>`).join('')}</select></label>`;
    }).join('')}<button type="reset" class="secundario">Limpar</button></form>
    <div class="barra-consulta"><p role="status"></p><div><button type="button" class="secundario" data-baixar="csv">Baixar planilha (CSV)</button> <button type="button" class="secundario" data-baixar="json">Baixar JSON</button></div></div>
    <div class="rolagem" tabindex="0" role="region" aria-label="Resultados"><table class="dados"><thead><tr>${colunas.map(c => `<th scope="col" class="${c.t} c-${c.k}">${c.t === 'pdf' ? esc(c.r) : `<button type="button" data-ordem="${c.k}">${esc(c.r)}</button>`}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <p class="vazio" hidden>Nada encontrado com esses filtros.</p>
    <button type="button" class="secundario" data-mais hidden>Mostrar mais</button>
    ${fonte ? `<p class="nota">${esc(fonte)}</p>` : ''}
    ${atualizado ? `<p class="nota">Dados atualizados em ${data(atualizado)}</p>` : ''}`;
  const form = raiz.querySelector('form');
  for (const el of form.elements) if (el.name) el.value = est[el.name];
  let lista = [];

  const desenhar = () => {
    const ts = sem(est.q).split(/\s+/).filter(Boolean);
    lista = itens.filter(i => filtros.every(f => !est[f] || valor(i, f) === est[f]) && ts.every(t => sem(colunas.filter(c => c.t !== 'pdf').map(c => c.t === 'data' && i[c.k] ? data(i[c.k]) : i[c.k]).join(' ')).includes(t)));
    if (est.ordem) lista = [...lista].sort((a, b) => {
      const x = a[est.ordem] ?? '', y = b[est.ordem] ?? '';
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'pt-BR', { numeric: true })) * (est.desce ? -1 : 1);
    });
    raiz.querySelector('tbody').innerHTML = lista.slice(0, est.ate).map(i => `<tr>${colunas.map(c => `<td class="${c.t} c-${c.k}" data-rotulo="${esc(c.r)}">${celula(i[c.k], c.t, c.r, c.k)}</td>`).join('')}</tr>`).join('');
    raiz.querySelector('[role="status"]').textContent = `${lista.length} ${lista.length === 1 ? 'registro' : 'registros'}`;
    raiz.querySelector('.vazio').hidden = lista.length > 0;
    raiz.querySelector('.rolagem').hidden = !lista.length;
    raiz.querySelector('[data-mais]').hidden = lista.length <= est.ate;
    for (const b of raiz.querySelectorAll('[data-baixar]')) b.disabled = !lista.length;
    for (const th of raiz.querySelectorAll('th')) {
      const k = th.querySelector('button')?.dataset.ordem;
      k && k === est.ordem ? th.setAttribute('aria-sort', est.desce ? 'descending' : 'ascending') : th.removeAttribute('aria-sort');
    }
    const s = new URLSearchParams(['q', ...filtros].filter(f => est[f]).map(f => [f, est[f]])).toString();
    history.replaceState(null, '', s ? `?${s}` : location.pathname);
  };
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => { if (e.target.name) { est[e.target.name] = e.target.value.trim(); est.ate = POR_VEZ; desenhar(); } });
  form.addEventListener('reset', () => { for (const f of ['q', ...filtros]) est[f] = ''; setTimeout(() => { for (const el of form.elements) if (el.name) el.value = ''; desenhar(); }); });
  raiz.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('.ler-mais')) {
      const abriu = b.previousElementSibling.classList.toggle('aberto');
      b.setAttribute('aria-expanded', String(abriu)); b.textContent = abriu ? 'Ler menos' : 'Ler mais';
    }
    if (b.dataset.ordem) { est.desce = est.ordem === b.dataset.ordem && !est.desce; est.ordem = b.dataset.ordem; desenhar(); }
    if ('mais' in b.dataset) { est.ate += POR_VEZ; desenhar(); }
    if (b.dataset.baixar === 'csv') baixar(`${id}.csv`, 'text/csv;charset=utf-8', '﻿' + [colunas.map(c => csv(c.r)), ...lista.map(i => colunas.map(c => csv(c.t === 'data' && i[c.k] ? data(i[c.k]) : c.t === 'moeda' && i[c.k] != null ? String(i[c.k]).replace('.', ',') : i[c.k])))].map(l => l.join(';')).join('\r\n'));
    if (b.dataset.baixar === 'json') baixar(`${id}.json`, 'application/json', JSON.stringify(lista.map(i => Object.fromEntries(colunas.map(c => [c.k, i[c.k] ?? null]))), null, 2));
  });
  desenhar();
}
