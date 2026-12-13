// Única porta de entrada dos dados do site. O banco (demonstração ou Supabase) está em banco.js.
import { banco } from './banco.js';
const ler = nome => fetch(import.meta.url.startsWith('file:') ? `dados/${nome}.json` : new URL(`../dados/${nome}.json`, import.meta.url)).then(r => {
  if (!r.ok) throw new Error(`Falha ao ler ${nome}: ${r.status}`);
  return r.json();
});

const NOMES = /\b(alpercata|natal|finados|minas gerais|governador valadares|mg)\b/g;
// Ementas vêm em CAIXA ALTA e entre aspas do sistema antigo; aqui viram texto corrido
export function arrumar(t) {
  t = t.trim().replace(/^[“"]([^“”"]*)[”"]?\.?$/, '$1');
  const letras = t.replace(/[^\p{L}]/gu, '');
  if (letras.replace(/[^\p{Lu}]/gu, '').length > letras.length * 0.6)
    t = t.toLowerCase().replace(NOMES, m => m === 'mg' ? 'MG' : m.replace(/\b\w/g, c => c.toUpperCase()));
  t = t.replace(/(\d)\. (?=\d{3}\b)/g, '$1.').replace(/VicePrefeito/g, 'Vice-Prefeito').replace(/credito especial/g, 'crédito especial').replace(/ e da outras/g, ' e dá outras');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
const nomeProprio = t => t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, e, c) => e + c.toUpperCase())
  .replace(/\s(D[aeo]s?|E)(?=\s)/g, m => m.toLowerCase());

const dataDaSessao = t => t.match(/(\d\d)\/(\d\d)\/(\d{4})/)?.slice(1).reverse().join('-') ?? null;
export const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
function diaUtil(n) {
  const d = new Date(`${hoje()}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  while ([0, 6].includes(d.getUTCDay())) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
// Conteúdo de partida, já arrumado. No Supabase ele entra por supabase/semente.sql
export const BASE = {
  noticias: async () => (await ler('noticias')).map(n => ({ ...n, titulo: arrumar(n.titulo.replace(/\p{Extended_Pictographic}/gu, '').replace(' | ', ': ')), resumo: n.resumo.replace(/([.!?])(?=\p{Lu}\p{Ll})/gu, '$1 ') })),
  leis: async () => (await ler('legislacoes.amostra')).map(l => ({ ...l, ementa: arrumar(l.ementa) })),
  proposicoes: async () => (await ler('proposicoes.amostra')).filter(p => !p.teste).map(p => ({ ...p, ementa: arrumar(p.ementa), autores: nomeProprio(p.autores), fase: p.resultado || p.fase })),
  // Os exemplos da agenda guardam "daqui a N dias", para a demonstração sempre ter o que mostrar
  agenda: async () => (await ler('agenda')).map(({ emDias, ...a }) => emDias ? { ...a, data: diaUtil(emDias) } : a),
  videos: () => ler('videos'),
  diario: () => ler('diario'),
  sessoes: () => ler('sessoes'),
  atas: () => ler('atas'),
  votacoes: async () => (await ler('votacoes')).map(v => ({ ...v, documento: v.documento.replace(' Nº ', ' nº ').replace('Extraordinaria', 'Extraordinária'), autoria: nomeProprio(v.autoria), data: dataDaSessao(v.sessao) })),
};
// Banco fora do ar: o site mostra o conteúdo de partida em vez de ficar vazio
const doBanco = async c => (await banco.listar(c, BASE[c] ?? (async () => [])).catch(async e => {
  console.error(e);
  return ((await BASE[c]?.()) ?? []).map((dados, i) => ({ id: `base-${i}`, dados, publicado: true }));
})).filter(l => l.publicado)
  .map(l => ({ ...l.dados, id: l.id })).sort((a, b) => (b.data ?? '').localeCompare(a.data ?? ''));

export const vereadores = () => ler('vereadores');
export const comissoes = () => ler('comissoes');
export const perguntas = () => ler('faq');
export const votacoes = () => doBanco('votacoes');
export const leis = () => doBanco('leis');
export const proposicoes = () => doBanco('proposicoes');
export const noticias = async () => (await doBanco('noticias')).map(n => ({ ...n, miniatura: n.miniatura || 'imagens/brasao/brasao.webp', origem: `noticia.html?n=${encodeURIComponent(n.slug ?? n.id)}`, corpo: corpo(n) }));
// Resumo e texto em parágrafos, sem repetir quando o resumo é só o começo do texto
function corpo({ resumo, texto }) {
  const junto = t => t.replace(/\s/g, '').slice(0, 60);
  const partes = !texto ? [resumo] : junto(texto) === junto(resumo) ? [texto] : [resumo, texto];
  return partes.join('\n').split(/\n+/);
}
export const diario = () => doBanco('diario');
export const textoDoDiario = () => ler('diario-texto');
export const regimento = async () => (await ler('regimento')).filter(x => x.art);
// Sem nenhum compromisso futuro cadastrado, entram os exemplos (marcados como "Exemplo"). Tirar ao fechar o contrato
export const agenda = async () => {
  const as = await doBanco('agenda');
  return as.some(a => a.data >= hoje()) ? as : [...as, ...(await BASE.agenda()).filter(a => a.exemplo)];
};
// Aceita qualquer endereço do YouTube: youtu.be/…, watch?v=…, shorts/…, live/…, embed/…
export const idYoutube = u => String(u ?? '').match(/^https:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/)?.[1] ?? null;
export const videos = async () => (await doBanco('videos')).map(v => ({ ...v, yt: idYoutube(v.link) })).filter(v => v.yt);
export const ajustes = async () => (await doBanco('ajustes'))[0] ?? {};

const sessoes = () => doBanco('sessoes');
const CURTO = { CLJR: 'Legislação e Justiça', CFCPO: 'Finanças e Orçamento', COESSP: 'Obras, Educação e Saúde' };
const REGISTROS = {
  leis, votacoes,
  proposicoes: async () => (await proposicoes()).map(p => ({ ...p, pdf: p.pdf || p.origem })),
  atas: () => doBanco('atas'),
  async sessoes() {
    const n = Object.fromEntries((await vereadores()).map(v => [v.slug, v.nome]));
    return (await sessoes()).map(s => ({ ...s, lista: Object.entries(s.presenca).filter(([, p]) => p !== 'Presente').map(([k]) => n[k]).join(', ') || 'Ninguém' }));
  },
  async 'atividade-dos-vereadores'() {
    const [vs, at, ss] = await Promise.all([vereadores(), ler('atividade'), sessoes()]);
    return vs.map(v => {
      const presencas = ss.filter(s => s.presenca[v.slug] === 'Presente').length;
      return { nome: v.nome, partido: v.partido, total: at[v.slug].total, presencas, faltas: ss.length - presencas, comissoes: v.comissoes.map(c => `${CURTO[c.sigla]} (${c.funcao.toLowerCase()})`).join(', ') || 'Nenhuma' };
    });
  },
};
export const conjunto = async id => (await ler('conjuntos'))[id];
export const registros = async id => ({ itens: REGISTROS[id] ? await REGISTROS[id]() : [] });
export const paginas = () => ler('paginas');

// "Licitações", "licitacao" e "LICITAÇÃO" viram a mesma raiz
export const raizes = t => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z0-9.]+/).map(p => p.replace(/^\.+|\.+$/g, '')).filter(Boolean)
  .map(p => p.length < 4 ? p : p.replace(/(oes|aes)$/, 'ao').replace(/ais$/, 'al').replace(/eis$/, 'el').replace(/ns$/, 'm').replace(/([rz])es$/, '$1').replace(/s$/, ''));

const trocas = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => trocas[c]);
export const url = u => /^(https:|dados\/|[a-z0-9-]+\.html)/.test(u) ? esc(u) : '#';
export const data = iso => iso.split('-').reverse().join('/');
