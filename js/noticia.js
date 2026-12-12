import { noticias, esc, data } from './dados.js';
const alvo = document.getElementById('noticia');
try {
  const todas = await noticias();
  const n = todas.find(x => [x.slug, x.id].includes(new URLSearchParams(location.search).get('n')));
  document.getElementById('outras').innerHTML = todas.filter(x => x !== n).slice(0, 5).map(x => `<li><a href="${esc(x.origem)}"><img src="${esc(x.miniatura)}" alt="" loading="lazy"><span><time datetime="${esc(x.data)}">${data(x.data)}</time><b>${esc(x.titulo)}</b></span></a></li>`).join('');
  if (!n) alvo.innerHTML = '<p>Esta notícia não existe ou saiu do ar. <a href="noticias.html">Ver todas as notícias</a></p>';
  else {
    document.title = `${n.titulo} | Câmara Municipal de Alpercata`;
    document.querySelector('.cab-pagina h1').textContent = n.titulo;
    document.querySelector('.cab-pagina h1 + p').textContent = data(n.data);
    document.querySelector('.caminho [aria-current]').textContent = n.titulo;
    alvo.innerHTML = `${n.imagem ? `<img class="foto-noticia" src="${esc(n.miniatura)}" alt="">` : ''}${n.corpo.map(p => `<p>${esc(p)}</p>`).join('')}<p><a href="noticias.html">Ver todas as notícias</a></p>`;
  }
} catch (e) {
  console.error(e);
  alvo.innerHTML = '<p>Não foi possível carregar agora. Atualize a página para tentar de novo.</p>';
}
