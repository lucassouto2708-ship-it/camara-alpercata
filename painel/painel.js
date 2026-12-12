// Painel da secretaria: publica e edita o que aparece no site.
import { banco, DEMO } from '../js/banco.js';
import { BASE, vereadores, esc, data, hoje, idYoutube } from '../js/dados.js';
const $ = s => document.querySelector(s);
const O = true; // obrigatório

// Cada campo: [chave, rótulo, tipo, obrigatório, opções]
const SECOES = {
  noticias: { nome: 'Notícias', um: 'notícia', f: true, titulo: d => d.titulo, site: 'noticias.html',
    campos: [['titulo', 'Título', 'texto', O], ['data', 'Data', 'data', O], ['resumo', 'Resumo, para a capa', 'longo', O], ['texto', 'Texto completo', 'grande'], ['imagem', 'Foto', 'imagem']] },
  agenda: { nome: 'Agenda', um: 'compromisso', titulo: d => d.titulo, sub: d => [d.hora, d.local].filter(Boolean).join(', '), site: 'agenda.html',
    campos: [['titulo', 'Compromisso', 'texto', O], ['tipo', 'Tipo', 'lista', O, ['Sessão', 'Comissão', 'Audiência pública', 'Evento']], ['data', 'Data', 'data', O], ['hora', 'Hora', 'hora'], ['local', 'Local', 'texto'], ['descricao', 'Descrição', 'longo']] },
  videos: { nome: 'Vídeos', um: 'vídeo', titulo: d => d.titulo, site: 'videos.html',
    campos: [['titulo', 'Título', 'texto', O], ['data', 'Data', 'data', O], ['link', 'Endereço do vídeo no YouTube', 'endereco', O]] },
  diario: { nome: 'Diário Oficial', um: 'edição', f: true, titulo: d => `Edição nº ${d.edicao}`, sub: d => d.titulo, site: 'diario-oficial.html',
    campos: [['edicao', 'Número da edição', 'texto', O], ['data', 'Data', 'data', O], ['titulo', 'O que foi publicado', 'texto', O], ['resumo', 'Resumo', 'longo', O], ['pdf', 'Edição em PDF', 'arquivo', O]] },
  proposicoes: { nome: 'Proposições', um: 'proposição', f: true, titulo: d => `${d.tipo} nº ${d.numero}`, sub: d => d.ementa, site: 'proposicoes.html',
    campos: [['tipo', 'Tipo', 'lista', O, ['Projeto de Lei', 'Projeto de Lei Complementar', 'Projeto de Resolução', 'Projeto de Decreto Legislativo', 'Indicação', 'Requerimento', 'Moção']], ['numero', 'Número', 'texto', O], ['data', 'Data', 'data', O], ['ementa', 'Do que trata', 'longo', O], ['autores', 'Autor', 'autor', O],
      ['fase', 'Situação', 'lista', O, ['Protocolado', 'Nas comissões', 'Aguardando Apreciação Plenária', 'Aprovado', 'Rejeitado', 'Publicado']], ['pdf', 'Documento', 'arquivo']] },
  leis: { nome: 'Leis', um: 'lei', f: true, titulo: d => `${d.tipo} nº ${d.numero}`, sub: d => d.ementa, site: 'leis.html',
    campos: [['tipo', 'Tipo', 'lista', O, ['Lei Ordinária', 'Lei Complementar', 'Lei Orgânica', 'Resolução', 'Decreto Legislativo']], ['numero', 'Número', 'texto', O], ['data', 'Data', 'data', O], ['ementa', 'Do que trata', 'longo', O], ['pdf', 'Texto da lei', 'arquivo']] },
  sessoes: { nome: 'Sessões e presença', um: 'sessão', f: true, titulo: d => d.titulo, sub: d => `${d.presentes} presentes, ${d.ausentes} ausentes`, site: 'sessoes.html',
    campos: [['titulo', 'Nome da sessão', 'texto', O], ['tipo', 'Tipo', 'lista', O, ['Ordinária', 'Extraordinária', 'Solene']], ['data', 'Data', 'data', O], ['inicio', 'Início', 'texto'], ['termino', 'Término', 'texto'], ['pauta', 'Pauta', 'arquivo'], ['boletim', 'Lista de presença assinada', 'arquivo'], ['presenca', 'Presença', 'presenca']] },
  atas: { nome: 'Atas', um: 'ata', f: true, titulo: d => d.titulo, site: 'atas.html',
    campos: [['titulo', 'Título', 'texto', O], ['tipo', 'Tipo da sessão', 'lista', O, ['Ordinária', 'Extraordinária', 'Solene']], ['data', 'Data da sessão', 'data', O], ['pdf', 'Ata', 'arquivo']] },
  votacoes: { nome: 'Votações', um: 'votação', f: true, titulo: d => d.documento, sub: d => `${d.favoraveis} a favor, ${d.contrarios} contra`, site: 'votacoes.html',
    campos: [['documento', 'Matéria votada', 'texto', O], ['sessao', 'Sessão', 'texto', O], ['data', 'Data', 'data', O], ['autoria', 'Autor', 'autor'], ['favoraveis', 'Votos a favor', 'numero', O], ['contrarios', 'Votos contra', 'numero', O], ['abstencoes', 'Abstenções', 'numero', O], ['resultado', 'Resultado', 'lista', O, ['Aprovado', 'Rejeitado']]] },
};
const CAMPO_PORTAL = [['portal', 'Endereço do Portal da Transparência', 'endereco']];
let vs = [], secao = 'noticias', linhas = [], busca = '', aberta = null;

const avisar = (t, erro) => { const a = $('#aviso'); a.textContent = t; a.className = erro ? 'toast erro' : 'toast'; if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); clearTimeout(avisar.t); avisar.t = setTimeout(() => { a.hidePopover(); }, erro ? 7000 : 3500); };
const falhou = e => { console.error(e); avisar(e.message, true); };

async function entrou(quem) {
  $('#entrada').hidden = true; $('#painel').hidden = false;
  $('#quem').textContent = quem.nome;
  vs = await vereadores();
  $('#menu-painel').innerHTML = Object.entries(SECOES).map(([k, s]) => `<li><button type="button" data-secao="${k}">${s.nome}</button></li>`).join('') + '<li><button type="button" data-secao="ajustes">Portal da Transparência</button></li>';
  abrirSecao('noticias');
}
async function abrirSecao(k) {
  secao = k; busca = '';
  for (const b of document.querySelectorAll('[data-secao]')) b.dataset.secao === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  $('#conteudo-painel').innerHTML = '<p>Carregando…</p>';
  try {
    linhas = await banco.listar(k, BASE[k] ?? (async () => []), true);
    k === 'ajustes' ? telaAjustes() : telaLista();
  } catch (e) { falhou(e); $('#conteudo-painel').innerHTML = '<p>Não foi possível carregar. Tente de novo.</p>'; }
}

function telaLista() {
  const s = SECOES[secao];
  $('#conteudo-painel').innerHTML = `<div class="topo-secao"><div><h1>${s.nome}</h1><p class="nota" id="total"></p></div>
    <button type="button" class="botao" data-novo>${s.f ? 'Nova' : 'Novo'} ${s.um}</button></div>
    <label class="visually-hidden" for="achar">Procurar</label><input id="achar" type="search" placeholder="Procurar" autocomplete="off"><ul id="linhas" class="linhas"></ul>
    <p class="nota">Veja como ficou em <a href="../${s.site}" target="_blank">${s.nome} no site</a>.</p>`;
  $('#achar').addEventListener('input', e => { busca = e.target.value; desenhar(); });
  desenhar();
}
const limpo = t => String(t).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function desenhar() {
  const s = SECOES[secao], vis = linhas.filter(l => limpo(JSON.stringify(l.dados)).includes(limpo(busca))).sort((a, b) => (b.dados.data ?? '').localeCompare(a.dados.data ?? ''));
  $('#total').textContent = `${vis.length} ${vis.length === 1 ? 'item' : 'itens'}`;
  $('#linhas').innerHTML = vis.slice(0, 100).map(l => `<li><button type="button" data-editar="${esc(l.id)}"><span><b>${esc(s.titulo(l.dados))}</b>${s.sub ? `<span class="nota">${esc(s.sub(l.dados))}</span>` : ''}</span>
    <span class="fase${l.publicado ? ' ok' : ''}">${l.publicado ? 'No site' : 'Rascunho'}</span><time>${l.dados.data ? data(l.dados.data) : ''}</time></button></li>`).join('') || '<li class="vazio">Nada por aqui.</li>';
}

function campo([k, rot, tipo, obr, ops], d) {
  const v = d[k] ?? '', id = `c-${k}`, r = obr ? ' required' : '', rotulo = `<label for="${id}">${rot}${obr ? '' : ' <span class="nota">(opcional)</span>'}</label>`;
  if (tipo === 'lista') return `<div>${rotulo}<select id="${id}" name="${k}"${r}><option value="">Escolha</option>${[...new Set([...ops, v].filter(Boolean))].map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
  if (tipo === 'longo' || tipo === 'grande') return `<div class="todo">${rotulo}<textarea id="${id}" name="${k}" rows="${tipo === 'longo' ? 3 : 8}"${r}>${esc(v)}</textarea></div>`;
  if (tipo === 'autor') return `<div>${rotulo}<input id="${id}" name="${k}" list="autores" value="${esc(v)}" autocomplete="off"${r}><datalist id="autores">${vs.map(x => `<option>${esc(x.nome)}</option>`).join('')}<option>Poder Executivo</option><option>Mesa Diretora</option></datalist></div>`;
  if (tipo === 'imagem') return `<div class="todo">${rotulo}<div class="anexo"><img alt="Foto atual"${v ? ` src="${esc(v.startsWith('imagens/') ? `../${v}` : v)}"` : ' hidden'}><input id="${id}" type="file" accept="image/jpeg,image/png,image/webp" data-envia="${k}"><input type="hidden" name="${k}" value="${esc(v)}"></div></div>`;
  if (tipo === 'arquivo') return `<div class="todo">${rotulo}<div class="anexo"><input id="${id}" name="${k}" type="url" pattern="https://.*" placeholder="https://" value="${esc(v)}"><label class="secundario">Enviar PDF<input type="file" accept="application/pdf" data-envia="${k}" class="visually-hidden"></label></div></div>`;
  if (tipo === 'presenca') return `<fieldset class="todo"><legend>Presença</legend><div class="chamada-lista">${vs.map(x => `<label>${esc(x.nome)}<select name="p:${x.slug}">${['Presente', 'Ausente', 'Justificado'].map(o => `<option${(v || {})[x.slug] === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`).join('')}</div></fieldset>`;
  const t = { data: 'date', numero: 'number', hora: 'time', endereco: 'url' }[tipo] ?? 'text';
  return `<div${tipo === 'endereco' ? ' class="todo"' : ''}>${rotulo}<input id="${id}" name="${k}" type="${t}"${t === 'number' ? ' min="0" max="99"' : ''}${t === 'url' ? ' pattern="https://.*" placeholder="https://"' : ''} value="${esc(v)}"${r}></div>`;
}
function editar(l) {
  aberta = l;
  const s = SECOES[secao];
  $('#form-titulo').textContent = l.id ? `Editar ${s.um}` : `${s.f ? 'Nova' : 'Novo'} ${s.um}`;
  $('#campos').innerHTML = s.campos.map(c => campo(c, l.dados)).join('');
  $('#publicado').checked = l.publicado;
  $('#excluir').hidden = !l.id;
  $('#editor').showModal();
}
function colher(form, campos, antes) {
  const f = new FormData(form), d = { ...antes };
  for (const [k, , tipo] of campos) {
    if (tipo === 'presenca') d.presenca = Object.fromEntries(vs.map(v => [v.slug, f.get(`p:${v.slug}`)]));
    else { const v = String(f.get(k) ?? '').trim(); d[k] = tipo === 'numero' ? Number(v) : v || null; }
  }
  if (d.presenca) { const p = Object.values(d.presenca); d.presentes = p.filter(x => x === 'Presente').length; d.ausentes = p.length - d.presentes; }
  if (secao === 'noticias') {
    if (d.imagem !== antes.imagem) d.miniatura = d.imagem;
  }
  if (secao === 'agenda') delete d.exemplo;   // editado pela secretaria, deixa de ser exemplo
  if (secao === 'videos' && !idYoutube(d.link)) throw new Error('Este endereço não é de um vídeo do YouTube.');
  if (secao === 'proposicoes') d.resultado = ['Aprovado', 'Rejeitado'].includes(d.fase) ? d.fase : null;
  return d;
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.secao) abrirSecao(b.dataset.secao);
  if ('novo' in b.dataset) editar({ dados: { data: hoje() }, publicado: true });
  if (b.dataset.editar) editar(linhas.find(l => l.id === b.dataset.editar));
  if (b.id === 'cancelar') $('#editor').close();
  if (b.id === 'sair') { await banco.sair(); location.reload(); }
  if (b.id === 'desfazer' && confirm('Desfazer todas as mudanças feitas nesta demonstração?')) { await banco.desfazer(); abrirSecao(secao); avisar('Tudo voltou ao começo.'); }
  if (b.id === 'excluir' && confirm('Excluir de vez? Não dá para desfazer. Para só tirar do site, desmarque "Mostrar no site".')) {
    try { await banco.excluir(secao, aberta.id); $('#editor').close(); await abrirSecao(secao); avisar('Excluído.'); } catch (x) { falhou(x); }
  }
});
document.addEventListener('change', async e => {
  const k = e.target.dataset.envia, arq = e.target.files?.[0]; if (!k || !arq) return;
  const salvar = $('#salvar'); salvar.disabled = true;
  try {
    const u = await banco.enviar(arq), c = $('#editor form').elements[k];
    c.value = u;
    const im = e.target.closest('.anexo').querySelector('img'); if (im) { im.src = u; im.hidden = false; }
    avisar('Arquivo pronto. Agora salve.');
  } catch (x) { falhou(x); }
  e.target.value = ''; salvar.disabled = false;
});
$('#editor form').addEventListener('submit', async e => {
  e.preventDefault();
  const salvar = $('#salvar'); salvar.disabled = true;
  try {
    const publicado = $('#publicado').checked;
    await banco.salvar(secao, { id: aberta.id, dados: colher(e.target, SECOES[secao].campos, aberta.dados), publicado });
    $('#editor').close(); await abrirSecao(secao);
    avisar(publicado ? 'Salvo. Já está no site.' : 'Salvo como rascunho.');
  } catch (x) { falhou(x); }
  salvar.disabled = false;
});

function telaAjustes() {
  const l = linhas[0] ?? { dados: {}, publicado: true };
  $('#conteudo-painel').innerHTML = `<h1>Portal da Transparência</h1><p>Cole o endereço do portal no sistema contábil da Câmara. Os botões do site passam a abrir esse endereço.</p>
    <form id="ajustes" class="campos">${campo(CAMPO_PORTAL[0], l.dados)}<div class="todo"><button class="botao">Salvar</button></div></form>`;
  $('#ajustes').addEventListener('submit', async e => {
    e.preventDefault();
    try { await banco.salvar('ajustes', { id: l.id, dados: colher(e.target, CAMPO_PORTAL, l.dados), publicado: true }); await abrirSecao('ajustes'); avisar('Salvo. Os botões já mudaram.'); } catch (x) { falhou(x); }
  });
}

$('#form-entrada').addEventListener('submit', async e => {
  e.preventDefault();
  const b = e.target.querySelector('button'); b.disabled = true;
  try { await banco.entrar($('#email').value.trim(), $('#senha').value); $('#senha').value = ''; await entrou(await banco.sessao()); } catch (x) { falhou(x); }
  b.disabled = false;
});
for (const el of document.querySelectorAll('[data-demo]')) el.hidden = !DEMO;
for (const el of document.querySelectorAll('[data-real]')) { el.hidden = DEMO; for (const i of el.querySelectorAll('input')) i.disabled = DEMO; }
const quem = await banco.sessao();
quem ? entrou(quem) : $('#entrada').hidden = false;
