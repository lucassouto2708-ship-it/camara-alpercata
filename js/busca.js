import * as d from './dados.js';
const { esc, url, data, raizes } = d;
const $ = id => document.getElementById(id);
const semAcento = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const TIPOS = { '': 'Tudo', paginas: 'Páginas', leis: 'Leis', proposicoes: 'Proposições', vereadores: 'Vereadores', noticias: 'Notícias', regimento: 'Regimento', perguntas: 'Perguntas' };
const ROTULO = { paginas: 'Página do site', leis: 'Lei', proposicoes: 'Proposição', vereadores: 'Vereador', noticias: 'Notícia', regimento: 'Regimento Interno', perguntas: 'Pergunta frequente' };

const est = {};
function lerEndereco() {
  const p = new URLSearchParams(location.search);
  for (const k of ['q', 'tipo', 'ano', 'autor']) est[k] = p.get(k) ?? '';
  if (!Object.hasOwn(TIPOS, est.tipo)) est.tipo = '';
}
let itens = [];

async function carregar() {
  const [leis, props, vers, nots, pergs, pags, reg] = await Promise.all([d.leis(), d.proposicoes(), d.vereadores(), d.noticias(), d.perguntas(), d.paginas(), d.regimento()]);
  itens = [
    ...pags.map(p => ({ tipo: 'paginas', titulo: p.titulo, texto: p.descricao, termos: p.termos, link: p.arquivo })),
    ...leis.map(l => ({ tipo: 'leis', titulo: `${l.tipo} nº ${l.numero}`, texto: l.ementa, data: l.data, autor: l.autoria, link: l.pdf || l.origem })),
    ...props.map(p => ({ tipo: 'proposicoes', titulo: `${p.tipo} nº ${p.numero}`, texto: p.ementa, data: p.data, autor: p.autores, extra: p.resultado || p.fase, link: p.pdf || p.origem })),
    ...vers.map(v => ({ tipo: 'vereadores', titulo: v.nome, texto: [v.partido, v.cargoMesa, v.nomePopular && `conhecido como ${v.nomePopular}`].filter(Boolean).join(', '), foto: v.foto, link: `vereador-${v.slug}.html` })),
    ...nots.map(n => ({ tipo: 'noticias', titulo: n.titulo, texto: n.resumo, data: n.data, link: n.origem })),
    ...pergs.map(p => ({ tipo: 'perguntas', titulo: p.pergunta, texto: [p.destaque, p.resposta, ...p.passos.map(x => x.join(': '))].filter(Boolean).join(' ') })),
    ...reg.map(a => ({ tipo: 'regimento', titulo: `Art. ${a.art}${a.art < 10 ? 'º' : ''} do Regimento Interno`, texto: a.texto.join(' '), link: `regimento.html#art-${a.art}` })),
  ];
  for (const i of itens) {
    i.bTitulo = raizes(i.titulo);
    i.bTudo = raizes([i.titulo, i.texto, i.autor, i.extra, i.termos, i.titulo.replace(/(\d)\.(\d)/g, '$1$2')].filter(Boolean).join(' '));   // "1065" acha "1.065"
  }
}

// Destaca as palavras encontradas, mesmo com acento ou plural diferente
const destacar = (t, ts) => t.split(/([^\p{L}\p{N}.]+)/u).map(p => ts.length && raizes(p).some(r => ts.some(x => r.startsWith(x))) ? `<mark>${esc(p)}</mark>` : esc(p)).join('');

function desenhar() {
  $('q').value = est.q; $('ano').value = est.ano; $('autor').value = est.autor;
  const LIGACAO = ['a', 'o', 'e', 'de', 'da', 'do', 'dos', 'das', 'em', 'no', 'na', 'para', 'por', 'com', 'como', 'que', 'quem', 'um', 'uma'];
  const todas = raizes(est.q), uteis = todas.filter(t => !LIGACAO.includes(t)), ts = uteis.length ? uteis : todas, tem = (onde, t) => onde.some(x => x.startsWith(t)), autor = semAcento(est.autor);
  const achados = itens.filter(i => ts.every(t => tem(i.bTudo, t))
    && (!est.ano || i.data?.startsWith(est.ano)) && (!autor || (i.autor && semAcento(i.autor).includes(autor))));
  const peso = i => ts.length && ts.every(t => tem(i.bTitulo, t)) ? 1 : 0;
  const visiveis = achados.filter(i => !est.tipo || i.tipo === est.tipo)
    .sort((a, b) => peso(b) - peso(a) || (b.data ?? '').localeCompare(a.data ?? ''));

  for (const b of $('abas').children) {
    const t = b.dataset.tipo;
    b.textContent = `${TIPOS[t]} (${t ? achados.filter(i => i.tipo === t).length : achados.length})`;
    b.setAttribute('aria-pressed', t === est.tipo);
  }
  $('contagem').textContent = `${visiveis.length} ${visiveis.length === 1 ? 'resultado' : 'resultados'}${est.q ? ` para “${est.q}”` : ''}`;
  $('limpar').hidden = !(est.ano || est.autor || est.q);
  $('resultados').innerHTML = visiveis.map(i => {
    const t = destacar(i.titulo, ts);
    return `<li${i.foto ? ' class="com-foto"' : ''}>${i.foto ? `<img src="${esc(i.foto)}" alt="" loading="lazy">` : ''}
      <span class="tipo">${[ROTULO[i.tipo], i.data && data(i.data), i.extra].filter(Boolean).map(esc).join(', ')}</span>
      <h2>${i.link ? `<a href="${url(i.link)}">${t}</a>` : t}</h2>
      <p>${destacar(i.texto, ts)}</p>${i.autor ? `<span class="nota">${destacar(i.autor, ts)}</span>` : ''}</li>`;
  }).join('');
  $('vazio').hidden = visiveis.length > 0;
  document.title = `${est.q || TIPOS[est.tipo]} | Pesquisa | Câmara Municipal de Alpercata`;
}
function mudar(novo) {
  Object.assign(est, novo);
  const s = new URLSearchParams(Object.entries(est).filter(([, v]) => v)).toString();
  history.pushState(null, '', s ? `?${s}` : location.pathname);
  desenhar();
}

try {
  await carregar();
  lerEndereco();
  $('abas').innerHTML = Object.keys(TIPOS).map(t => `<button type="button" data-tipo="${t}"></button>`).join('');
  const opcoes = (id, vs) => $(id).insertAdjacentHTML('beforeend', vs.map(v => `<option>${esc(v)}</option>`).join(''));
  opcoes('ano', [...new Set(itens.map(i => i.data?.slice(0, 4)).filter(Boolean))].sort().reverse());
  opcoes('autor', [...new Set([...itens.filter(i => i.tipo === 'vereadores').map(i => i.titulo), ...itens.map(i => i.autor).filter(a => a && !a.includes(','))])].sort((a, b) => a.localeCompare(b, 'pt-BR')));
  desenhar();
  $('form-busca').addEventListener('submit', e => { e.preventDefault(); mudar({ q: $('q').value.trim() }); });
  $('abas').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mudar({ tipo: b.dataset.tipo }); });
  for (const k of ['ano', 'autor']) $(k).addEventListener('change', e => mudar({ [k]: e.target.value }));
  for (const k of ['limpar', 'limpar-2']) $(k).addEventListener('click', () => { mudar({ q: '', ano: '', autor: '' }); $('q').focus(); });
  addEventListener('popstate', () => { lerEndereco(); desenhar(); });
} catch (e) {
  console.error(e);
  $('contagem').textContent = 'Não foi possível carregar a busca agora. Atualize a página para tentar de novo.';
}
