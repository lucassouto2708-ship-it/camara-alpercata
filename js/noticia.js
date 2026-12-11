import { noticias, esc, data } from './dados.js';
const alvo = document.getElementById('noticia');
try {
  const n = (await noticias()).find(x => x.id === new URLSearchParams(location.search).get('n'));
  if (!n) alvo.innerHTML = '<p>Esta notícia não existe ou saiu do ar. <a href="noticias.html">Ver todas as notícias</a></p>';
  else {
    document.title = `${n.titulo} | Câmara Municipal de Alpercata`;
    document.querySelector('.cab-pagina h1').textContent = n.titulo;
    document.querySelector('.cab-pagina h1 + p').textContent = data(n.data);
    document.querySelector('.caminho [aria-current]').textContent = n.titulo;
    alvo.innerHTML = `${n.imagem ? `<img class="foto-noticia" src="${esc(n.miniatura)}" alt="">` : ''}${(n.texto || n.resumo).split(/\n+/).map(p => `<p>${esc(p)}</p>`).join('')}<p><a href="noticias.html">Ver todas as notícias</a></p>`;
  }
} catch (e) {
  console.error(e);
  alvo.innerHTML = '<p>Não foi possível carregar agora. Atualize a página para tentar de novo.</p>';
}
