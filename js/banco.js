// Banco do site e do painel. Duas versões com as mesmas funções: demonstração (navegador) e Supabase.
import { SUPABASE } from './config.js';
export const DEMO = !SUPABASE.url;

// ---------- Demonstração: guarda só o que mudou em relação aos JSON de /dados
const CHAVE = 'camara-demo';
const abrir = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) ?? {}; } catch { return {}; } };
const gravar = o => {
  try { localStorage.setItem(CHAVE, JSON.stringify(o)); }
  catch { throw new Error('O espaço da demonstração acabou. Use "Desfazer tudo" ou uma imagem menor.'); }
};
function mesclar(conjunto, base) {
  const m = abrir()[conjunto] ?? {};
  const linhas = base.map((dados, i) => m[`base-${i}`] ?? { id: `base-${i}`, dados, publicado: true });
  const novas = Object.values(m).filter(l => !l.id.startsWith('base-'));
  return [...novas, ...linhas].filter(l => !l.excluido);
}
const demo = {
  sessao: async () => sessionStorage.getItem('demo') ? { nome: 'Secretaria (demonstração)' } : null,
  entrar: async () => sessionStorage.setItem('demo', '1'),
  sair: async () => sessionStorage.removeItem('demo'),
  listar: async (conjunto, base) => mesclar(conjunto, await base()),
  async salvar(conjunto, { id = `novo-${Date.now()}`, dados, publicado }) {
    const o = abrir(); (o[conjunto] ??= {})[id] = { id, dados, publicado }; gravar(o);
  },
  async excluir(conjunto, id) {
    const o = abrir(); o[conjunto] ??= {};
    if (id.startsWith('base-')) o[conjunto][id] = { id, excluido: true }; else delete o[conjunto][id];
    gravar(o);
  },
  async enviar(arquivo) {
    if (!arquivo.type.startsWith('image/')) throw new Error('Na demonstração, só imagens podem ser enviadas. Para documentos, cole o endereço.');
    const im = await createImageBitmap(arquivo), k = Math.min(1, 1000 / Math.max(im.width, im.height));
    const c = Object.assign(document.createElement('canvas'), { width: im.width * k, height: im.height * k });
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .8);
  },
  desfazer: async () => localStorage.removeItem(CHAVE),
};

// ---------- Supabase, pela API REST
const lerSessao = () => { try { return JSON.parse(sessionStorage.getItem('sb')); } catch { return null; } };
async function pedir(caminho, { corpo, token = SUPABASE.chave, ...op } = {}) {
  const r = await fetch(SUPABASE.url + caminho, { signal: AbortSignal.timeout(corpo instanceof Blob ? 120000 : 10000), ...op, body: corpo instanceof Blob ? corpo : corpo && JSON.stringify(corpo),
    headers: { apikey: SUPABASE.chave, Authorization: `Bearer ${token}`, 'Content-Type': corpo instanceof Blob ? corpo.type : 'application/json', ...op.headers } });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(r.status === 401 || r.status === 403 ? 'Sem permissão. Entre de novo.' : j?.message ?? `Erro ${r.status}`), { status: r.status });
  return j;
}
const guardarSessao = s => { const v = { token: s.access_token, renovar: s.refresh_token, ate: Date.now() + s.expires_in * 1000 - 60000, id: s.user.id }; sessionStorage.setItem('sb', JSON.stringify(v)); return v; };
async function token() {
  let s = lerSessao();
  if (!s) throw new Error('Sua sessão acabou. Entre de novo.');
  if (Date.now() > s.ate) {
    try { s = guardarSessao(await pedir('/auth/v1/token?grant_type=refresh_token', { method: 'POST', corpo: { refresh_token: s.renovar } })); }
    catch { throw new Error('Sua sessão acabou. Entre de novo.'); }
  }
  return s.token;
}
async function tudo(consulta, tk) {
  const out = [];
  for (let i = 0; ; i += 1000) {
    const p = await pedir(`/rest/v1/registros?${consulta}&order=data.desc.nullslast,criado_em.desc,id&limit=1000&offset=${i}`, { token: tk });
    out.push(...p);
    if (p.length < 1000) return out;
  }
}
const supabase = {
  async sessao() {
    const s = lerSessao();
    if (!s) return null;
    try {
      const [p] = await pedir(`/rest/v1/perfis?select=nome,ativo&id=eq.${s.id}`, { token: await token() });
      if (p?.ativo) return p;
    } catch (e) { console.error(e); }
    sessionStorage.removeItem('sb');
    return null;
  },
  async entrar(email, senha) {
    try { guardarSessao(await pedir('/auth/v1/token?grant_type=password', { method: 'POST', corpo: { email, password: senha } })); }
    catch (e) { throw new Error(e.status === 400 ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar agora. Tente de novo.'); }
    if (!await this.sessao()) throw new Error('Este usuário ainda não foi liberado.');
  },
  async sair() { try { await pedir('/auth/v1/logout', { method: 'POST', token: await token() }); } catch {} sessionStorage.removeItem('sb'); },
  listar: async (conjunto, _, painel) => tudo(`select=id,dados,publicado&conjunto=eq.${conjunto}${painel ? '' : '&publicado=is.true'}`, painel ? await token() : undefined),
  async salvar(conjunto, { id, dados, publicado }) {
    const alvo = id ? `?id=eq.${encodeURIComponent(id)}` : '';
    const r = await pedir(`/rest/v1/registros${alvo}`, { method: id ? 'PATCH' : 'POST', corpo: { conjunto, dados, publicado }, token: await token(), headers: { Prefer: 'return=representation' } });
    if (!r?.length) throw new Error('Sem permissão para salvar.');
  },
  async excluir(_, id) {
    const r = await pedir(`/rest/v1/registros?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', token: await token(), headers: { Prefer: 'return=representation' } });
    if (!r?.length) throw new Error('Sem permissão para excluir.');
  },
  async enviar(arquivo) {
    const ext = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[arquivo.type];
    if (!ext) throw new Error('Envie PDF, JPG, PNG ou WebP.');
    if (arquivo.size > 20 * 1024 * 1024) throw new Error('O arquivo passa de 20 MB.');
    const nome = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
    await pedir(`/storage/v1/object/documentos/${nome}`, { method: 'POST', corpo: arquivo, token: await token() });
    return `${SUPABASE.url}/storage/v1/object/public/documentos/${nome}`;
  },
};
export const banco = DEMO ? demo : supabase;
