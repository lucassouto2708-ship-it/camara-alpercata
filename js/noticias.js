import { noticias, esc, url, hoje, raizes } from './dados.js';
const $ = id => document.getElementById(id);
const LEVA = 5;
let todas = [], quantas = LEVA;
const quando = iso => {
  const n = Math.round((Date.parse(hoje()) - Date.parse(iso)) / 864e5);
  if (n === 0) return 'Hoje';
  if (n === 1) return 'Ontem';
  if (n > 1 && n < 7) return `Há ${n} dias`;
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso));
};
const post = n => `<li><article class="post">
  <header><img src="imagens/brasao/brasao.webp" alt="" width="392" height="407"><p><b>Câmara Municipal de Alpercata</b><time datetime="${esc(n.data)}">${quando(n.data)}</time></p></header>
  <h2><a href="${url(n.origem)}">${esc(n.titulo)}</a></h2>
  <div class="corpo-post">${n.corpo.map(p => `<p>${esc(p)}</p>`).join(' ')}</div>
  <button type="button" class="mais-texto" aria-expanded="false" hidden>Ver mais</button>
  <a class="foto" href="${url(n.origem)}" tabindex="-1" aria-hidden="true"><img src="${esc(n.miniatura)}" alt="" loading="lazy"></a>
  <footer><a href="${url(n.origem)}">Abrir notícia</a><button type="button" data-enviar="${url(n.origem)}" data-titulo="${esc(n.titulo)}"><svg class="icone" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4 4 4M5 13v6h14v-6"/></svg><span role="status">Compartilhar</span></button></footer>
</article></li>`;

function tela() {
  const texto = $('q-noticia').value.trim(), q = raizes(texto), ano = $('ano-noticia').value;
  const achadas = todas.filter(n => (!ano || n.data.startsWith(ano)) && q.every(p => n.palavras.some(w => w.startsWith(p))));
  const vis = achadas.slice(0, quantas), filtrando = Boolean(texto || ano);
  $('lista-noticias').innerHTML = vis.map(post).join('');
  $('contagem').textContent = !achadas.length ? 'Nada encontrado. Tente outra palavra ou outro ano.' : filtrando ? `${achadas.length} ${achadas.length === 1 ? 'notícia encontrada' : 'notícias encontradas'}` : '';
  $('mais').hidden = vis.length === achadas.length;
  $('limpar').hidden = !filtrando;
  // "Ver mais" só onde o texto não coube
  for (const c of $('lista-noticias').querySelectorAll('.corpo-post')) c.nextElementSibling.hidden = c.scrollHeight <= c.clientHeight + 2;
  const p = new URLSearchParams();
  if (texto) p.set('q', texto);
  if (ano) p.set('ano', ano);
  history.replaceState(null, '', p.size ? `?${p}` : location.pathname);
}
const recomecar = () => { quantas = LEVA; tela(); };

try {
  todas = (await noticias()).map(n => ({ ...n, palavras: raizes(`${n.titulo} ${n.corpo.join(' ')}`) }));
  $('ano-noticia').insertAdjacentHTML('beforeend', [...new Set(todas.map(n => n.data.slice(0, 4)))].map(a => `<option>${esc(a)}</option>`).join(''));
  const p = new URLSearchParams(location.search);
  $('q-noticia').value = p.get('q') ?? '';
  $('ano-noticia').value = p.get('ano') ?? '';
  if ($('ano-noticia').selectedIndex < 0) $('ano-noticia').value = '';
  tela();
  $('q-noticia').addEventListener('input', recomecar);
  $('ano-noticia').addEventListener('change', recomecar);
  $('filtro-noticias').addEventListener('submit', e => e.preventDefault());
  $('limpar').addEventListener('click', () => { $('q-noticia').value = $('ano-noticia').value = ''; recomecar(); $('q-noticia').focus(); });
  $('mais').addEventListener('click', () => {
    const antes = quantas;
    quantas += LEVA; tela();
    $('lista-noticias').children[antes].querySelector('h2 a').focus({ preventScroll: true });
  });
  $('lista-noticias').addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('.mais-texto')) {
      const abriu = b.previousElementSibling.classList.toggle('aberto');
      b.setAttribute('aria-expanded', String(abriu));
      b.textContent = abriu ? 'Ver menos' : 'Ver mais';
      return;
    }
    const endereco = new URL(b.dataset.enviar, location.href).href;
    if (navigator.share) { navigator.share({ title: b.dataset.titulo, url: endereco }).catch(() => {}); return; }
    const t = b.querySelector('span');
    try { await navigator.clipboard.writeText(endereco); t.textContent = 'Link copiado'; } catch { t.textContent = 'Não deu para copiar'; }
    setTimeout(() => { t.textContent = 'Compartilhar'; }, 2500);
  });
} catch (e) {
  console.error(e);
  $('contagem').textContent = 'Não foi possível carregar agora. Atualize a página para tentar de novo.';
}
