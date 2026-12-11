import { noticias, esc, url, data } from './dados.js';
const lista = document.getElementById('lista-noticias');
try {
  lista.innerHTML = (await noticias()).map(n => `<li><a href="${url(n.origem)}"><img src="${esc(n.miniatura)}" alt="" loading="lazy" width="720" height="540">
    <time datetime="${n.data}">${data(n.data)}</time><h3>${esc(n.titulo)}</h3></a></li>`).join('');
} catch (e) {
  console.error(e);
  lista.innerHTML = '<li>Não foi possível carregar agora. Atualize a página para tentar de novo.</li>';
}
