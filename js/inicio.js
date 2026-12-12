import * as d from './dados.js';
import { carrossel } from './carrossel.js';
import { mostrarVideos } from './video.js';
import { compromisso } from './compromisso.js';
const { esc, url, data } = d;
const $ = id => document.getElementById(id);
// Cada bloco carrega sozinho: se um falhar, o resto da página continua
const bloco = (id, f) => f().catch(e => {
  console.error(e);
  $(id).innerHTML = '<li>Não foi possível carregar agora. Atualize a página para tentar de novo.</li>';
});

// Abas da busca
const DICAS = { '': 'Assunto, número ou nome', leis: 'Número ou assunto da lei', proposicoes: 'Número, assunto ou autor', vereadores: 'Nome ou partido' };
document.querySelector('.busca-abas').addEventListener('change', e => { $('q').placeholder = DICAS[e.target.value]; $('q').focus(); });

bloco('noticias', async () => {
  const ns = (await d.noticias()).slice(0, 6);
  const curto = t => t.length > 190 ? t.slice(0, 190).replace(/\s+\S*$/, '') + '…' : t;
  $('noticias').innerHTML = ns.map((n, i) => `<li role="group" aria-roledescription="slide"><a class="manchete" href="${url(n.origem)}">
    <span class="capa" style="--foto:url('${esc(n.miniatura.startsWith('imagens/') ? `../${n.miniatura}` : n.miniatura)}')"><img src="${esc(n.miniatura)}" alt="" ${i ? 'loading="lazy"' : ''}></span>
    <span class="texto"><time datetime="${n.data}">${data(n.data)}</time><strong>${esc(n.titulo)}</strong><span class="resumo">${esc(curto(n.resumo))}</span><span class="ler">Ler notícia</span></span></a></li>`).join('');
  carrossel($('carrossel-noticias'), { auto: true, nome: 'Notícia' });
});

bloco('agora', async () => {
  const ps = (await d.proposicoes()).filter(p => !/^(Exmo|O Vereador que)/.test(p.ementa)).slice(0, 2);
  $('agora').innerHTML = ps.map(p => `<li><a href="${url(p.pdf || p.origem)}"><b>${esc(p.tipo)} nº ${esc(p.numero)}</b><span class="fase${p.resultado ? ' ok' : ''}">${esc(p.resultado || p.fase)}</span><span class="ementa">${esc(p.ementa)}</span></a></li>`).join('');
});

bloco('agenda', async () => {
  const as = (await d.agenda()).filter(a => a.data >= d.hoje()).reverse().slice(0, 3);
  $('agenda').innerHTML = as.map(compromisso).join('') || '<li>Nenhum compromisso marcado.</li>';
});
bloco('videos', async () => mostrarVideos($('videos'), (await d.videos()).slice(0, 3)));

bloco('materias', async () => {
  // Ementas que são só fórmula de abertura não dizem o assunto: ficam para a busca
  const ps = (await d.proposicoes()).filter(p => !/^(Exmo|O Vereador que)/.test(p.ementa)).slice(2, 7);
  $('materias').innerHTML = ps.map(p => `<li>
    <h3><a href="${url(p.pdf || p.origem)}">${esc(p.tipo)} nº ${esc(p.numero)}</a></h3>
    <p>${esc(p.ementa)}</p>
    <span class="fase${p.resultado ? ' ok' : ''}">${esc(p.resultado || p.fase)}</span>
    <p class="meta">${esc(p.autores)}, ${data(p.data)}</p></li>`).join('');
});

bloco('votos', async () => {
  const vs = (await d.votacoes()).filter(v => !v.documento.startsWith('Ata'));
  const sessao = vs[0].sessao;
  $('votos-sessao').textContent = sessao;
  const traco = (n, c, de) => Array.from({ length: n }, (_, i) => `<i class="${c}" style="--n:${i + de}"></i>`).join('');
  $('votos').innerHTML = vs.filter(v => v.sessao === sessao).map(v => `<li>
    <div class="linha"><span>${esc(v.documento)}</span><span class="fase ok">${esc(v.resultado)}</span></div>
    <div class="placar" aria-hidden="true">${traco(v.favoraveis, '', 0)}${traco(v.contrarios, 'sem', v.favoraveis)}</div>
    <p class="nota">${v.favoraveis} a favor, ${v.contrarios} contra${v.abstencoes ? `, ${v.abstencoes} abstenções` : ''}</p></li>`).join('');
});

const ficha = $('ficha');
bloco('lista-vereadores', async () => {
  const [vs, cs] = await Promise.all([d.vereadores(), d.comissoes()]);
  $('lista-vereadores').innerHTML = vs.map(v => `<li role="group" aria-roledescription="slide"><button type="button" class="pessoa" data-slug="${esc(v.slug)}">
    <span class="retrato"><img src="${esc(v.foto)}" alt="" width="${v.fotoLargura}" height="${v.fotoAltura}" loading="lazy">${v.cargoMesa ? `<span class="cargo">${esc(v.cargoMesa)}</span>` : ''}</span>
    <span class="nome">${esc(v.nome)}</span><span class="partido">${esc(v.partido)}</span></button></li>`).join('');
  carrossel($('carrossel-vereadores'), { nome: 'Vereador' });

  // Comissões em abas
  const CURTO = { CLJR: 'Legislação e Justiça', CFCPO: 'Finanças e Orçamento', COESSP: 'Obras, Educação e Saúde' };
  const lista = $('abas-comissoes');
  lista.innerHTML = cs.map((c, i) => `<button type="button" role="tab" id="aba-${esc(c.sigla)}" aria-controls="painel-comissao" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${esc(CURTO[c.sigla] ?? c.nome)}</button>`).join('');
  const abrirAba = (i, foco) => {
    [...lista.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1; });
    if (foco) lista.children[i].focus();
    $('painel-comissao').setAttribute('aria-labelledby', lista.children[i].id);
    $('painel-comissao').innerHTML = `<h3>${esc(cs[i].nome)}</h3><ul class="membros">${cs[i].membros.map((m, n) => {
      const v = vs.find(x => x.slug === m.vereador);
      return `<li style="--n:${n}"><button type="button" class="membro" data-slug="${esc(v.slug)}"><img src="${esc(v.foto)}" alt="" width="${v.fotoLargura}" height="${v.fotoAltura}"><span><b>${esc(m.funcao)}</b>${esc(v.nome)}<small>${esc(v.partido)}</small></span></button></li>`;
    }).join('')}</ul>`;
  };
  lista.addEventListener('click', e => { const b = e.target.closest('button'); if (b) abrirAba([...lista.children].indexOf(b)); });
  lista.addEventListener('keydown', e => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    abrirAba(([...lista.children].indexOf(document.activeElement) + passo + cs.length) % cs.length, true);
  });
  abrirAba(0);

  const abrir = slug => {
    const v = vs.find(x => x.slug === slug);
    if (!v) return;
    $('ficha-corpo').innerHTML = `<img src="${esc(v.foto)}" alt="Foto de ${esc(v.nome)}" width="${v.fotoLargura}" height="${v.fotoAltura}">
      <div><h1 id="ficha-nome">${esc(v.nome)}</h1>
      ${v.nomePopular ? `<p class="nota">Conhecido como ${esc(v.nomePopular)}</p>` : ''}
      <dl><dt>Partido</dt><dd>${esc(v.partido)}</dd>
      ${v.cargoMesa ? `<dt>Cargo na Mesa Diretora</dt><dd>${esc(v.cargoMesa)}</dd>` : ''}
      ${v.comissoes.length ? `<dt>Comissões</dt>${v.comissoes.map(c => `<dd>${esc(cs.find(x => x.sigla === c.sigla)?.nome ?? c.sigla)} (${esc(c.funcao.toLowerCase())})</dd>`).join('')}` : ''}
      <dt>Mandatos</dt>${v.mandatos.map(m => `<dd>${m.inicio.slice(0, 4)} a ${m.fim.slice(0, 4)}, ${esc(m.partido)}</dd>`).join('')}</dl>
      <p class="mais"><a class="botao" href="vereador-${esc(v.slug)}.html">Ver perfil completo</a></p></div>`;
    ficha.showModal();
  };
  document.querySelector('main').addEventListener('click', e => { const b = e.target.closest('[data-slug]'); if (b) abrir(b.dataset.slug); });
  const pedido = new URLSearchParams(location.search).get('vereador');
  if (pedido) abrir(pedido);
});
// Safari ainda não fecha sozinho ao clicar fora
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const fora = e => { const r = ficha.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; };
  let apertou = false;
  ficha.addEventListener('pointerdown', e => { apertou = fora(e); });
  ficha.addEventListener('pointerup', e => { if (apertou && fora(e)) ficha.close(); });
}

bloco('perguntas', async () => {
  const quais = ['A população pode acompanhar', 'Posso falar', 'Como solicitar acesso', 'Quantos votos', 'Como entrar em contato com um vereador'];
  const fs = await d.perguntas();
  $('perguntas').innerHTML = quais.map(q => fs.find(f => f.pergunta.startsWith(q))).filter(Boolean)
    .map(f => `<li><details name="faq"><summary>${esc(f.pergunta)}</summary><p><b>${esc(f.destaque)}</b> ${esc(f.resposta || f.passos.map(p => `${p[0]}: ${p[1]}`).join(' '))}</p></details></li>`).join('');
});
