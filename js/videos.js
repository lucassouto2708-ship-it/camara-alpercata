import { videos } from './dados.js';
import { mostrarVideos } from './video.js';
const lista = document.getElementById('videos');
videos().then(vs => mostrarVideos(lista, vs)).catch(e => {
  console.error(e);
  lista.innerHTML = '<li>Não foi possível carregar agora. Atualize a página para tentar de novo.</li>';
});
