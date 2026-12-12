import { diario, esc, url, data, raizes, textoDoDiario } from './dados.js';
const raiz = document.getElementById('diario');
const sem = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const ficha = d => [d.valor && ['Valor máximo', d.valor], d.prazo && ['Propostas', d.prazo]].filter(Boolean).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('');
const peso = d => [d.paginas && `${d.paginas} ${d.paginas === 1 ? 'página' : 'páginas'}`, d.tamanho].filter(Boolean).join(', ');
let textos = null;

try {
  const es = await diario();
  if (!es.length) raiz.innerHTML = '<p>Nenhuma edição publicada.</p>';
  else montar(es);
} catch (e) {
  console.error(e);
  raiz.innerHTML = '<p>Não foi possível carregar agora. Atualize a página para tentar de novo.</p>';
}

function montar(es) {
  const u = es[0];
  raiz.innerHTML = `<div class="capa-diario">
      <section class="acao escuro"><p class="numero-edicao">Edição mais recente<b>nº ${esc(u.edicao)}</b><time datetime="${esc(u.data)}">${data(u.data)}</time></p>
        <div><h2>${esc(u.titulo)}</h2><p>${esc(u.resumo)}</p><dl>${ficha(u)}</dl>
        <p class="botoes"><a class="botao grande" href="${url(u.pdf)}">Ler a edição</a><a class="baixar" href="${url(u.pdf)}" download>Baixar PDF</a><span>${esc(peso(u))}</span></p></div></section></div>
    <div class="topo-secao topo-edicoes"><h2>Todas as edições</h2><p class="nota" role="status"></p></div>
      <form class="busca-diario" role="search"><label for="q-diario">Procurar dentro das edições</label>
        <div class="campo-lupa"><svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="q-diario" type="search" placeholder="Patrimônio, proposta, contrato" autocomplete="off"></div>
        <p class="nota">A busca lê o texto inteiro de cada PDF e mostra a página onde a palavra está.</p></form><ul class="edicoes"></ul>`;
  const campo = raiz.querySelector('input'), status = raiz.querySelector('[role="status"]'), lista = raiz.querySelector('.edicoes');

  async function desenhar() {
    const q = sem(campo.value.trim());
    if (q.length > 2) textos ??= await textoDoDiario().catch(() => ({}));
    if (q !== sem(campo.value.trim())) return;   // a pessoa continuou digitando
    const vis = es.map(d => ({ d, trechos: q.length > 2 ? achar(textos[d.pdf] ?? [], q) : [] }))
      .filter(({ d, trechos }) => !q || trechos.length || sem(`${d.edicao} ${d.titulo} ${d.resumo} ${data(d.data)}`).includes(q));
    status.textContent = q ? vis.length ? `${vis.length} ${vis.length === 1 ? 'edição encontrada' : 'edições encontradas'}` : 'Nada encontrado. Tente outra palavra.' : `${es.length} ${es.length === 1 ? 'edição' : 'edições'}`;
    lista.innerHTML = vis.map(({ d, trechos }) => `<li><p class="numero-edicao"><b>nº ${esc(d.edicao)}</b><time datetime="${esc(d.data)}">${data(d.data)}</time></p>
      <div><h3>${esc(d.titulo)}</h3><p>${esc(d.resumo)}</p><dl>${ficha(d)}</dl>
      ${trechos.length ? `<ul class="trechos">${trechos.slice(0, 3).map(t => `<li><a href="${url(d.pdf)}#page=${t.pagina}">Página ${t.pagina}</a> ${t.html}</li>`).join('')}${trechos.length > 3 ? `<li class="nota">E em mais ${trechos.length - 3} ${trechos.length === 4 ? 'página' : 'páginas'}.</li>` : ''}</ul>` : ''}</div>
      <p class="botoes"><a class="secundario" href="${url(d.pdf)}">Ler<span class="visually-hidden"> a edição ${esc(d.edicao)}</span></a><span class="nota">${esc(peso(d))}</span></p></li>`).join('');
  }
  campo.addEventListener('input', desenhar);
  campo.form.addEventListener('submit', e => e.preventDefault());
  desenhar();
}
// Primeira ocorrência em cada página, com um pouco do texto em volta
function achar(paginas, q) {
  return paginas.flatMap((t, i) => {
    const limpo = [...t].map(c => sem(c)[0] ?? c).join('');   // mesma posição do texto original
    const p = limpo.indexOf(q);
    if (p < 0) return [];
    const a = Math.max(0, t.lastIndexOf(' ', Math.max(0, p - 60))), b = t.indexOf(' ', Math.min(t.length, p + q.length + 80));
    return [{ pagina: i + 1, html: `${a ? '…' : ''}${esc(t.slice(a, p))}<mark>${esc(t.slice(p, p + q.length))}</mark>${esc(t.slice(p + q.length, b < 0 ? undefined : b))}…` }];
  });
}
