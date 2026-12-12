import { esc, data } from './dados.js';
// Mostra só a capa; o player do YouTube entra quando a pessoa clica
export function mostrarVideos(lista, vs) {
  lista.innerHTML = vs.map(v => `<li class="video"><div class="tela"><button type="button" data-yt="${v.yt}" data-titulo="${esc(v.titulo)}" aria-label="Assistir: ${esc(v.titulo)}">
    <img src="https://i.ytimg.com/vi/${v.yt}/maxresdefault.jpg" alt="" loading="lazy" width="1280" height="720"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7Z"/></svg></i></button></div>
    <h3>${esc(v.titulo)}</h3><time class="nota" datetime="${v.data}">${data(v.data)}</time></li>`).join('') || '<li>Nenhum vídeo por enquanto.</li>';
  // Vídeo antigo pode não ter capa grande: o YouTube devolve uma imagem cinza de 120 px
  for (const im of lista.querySelectorAll('img')) im.addEventListener('load', () => { if (im.naturalWidth <= 120) im.src = im.src.replace('maxres', 'hq'); }, { once: true });
  lista.addEventListener('click', e => {
    const b = e.target.closest('[data-yt]');
    if (!b) return;
    const f = Object.assign(document.createElement('iframe'), {
      title: b.dataset.titulo, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true,
      referrerPolicy: 'strict-origin-when-cross-origin', src: `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`,
    });
    b.replaceWith(f);
    f.focus();
  });
}
