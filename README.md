# Câmara de Alpercata: site de transparência
<!-- Feliz Ano Novo! -->

Projeto de site de transparência para a Câmara de Alpercata, com atas, agenda, comissões, atividade dos vereadores, atos, diário oficial, documentos, perguntas frequentes e dados abertos.

## Situação atual

O site de demonstração foi retirado do ar no commit `2e644eb` ("Tira o site de demonstração do ar"). Por isso, o branch `main` não tem mais arquivos. Os arquivos continuam no histórico, a partir do commit `7ba0c5f`.

Para ver o último estado do site:

```bash
git checkout 7ba0c5f
```

## Estrutura do site (conforme o último estado com arquivos)

- Páginas: `agenda.html`, `atas.html`, `atividade-dos-vereadores.html`, `busca.html`, `carta-de-servicos.html`, `comissoes.html`, `contato.html`, `dados-abertos.html`, `acessibilidade.html`, entre outras.
- `dados/`: os conteúdos em JSON (agenda, atas, atos, comissões, diário, FAQ, filtros de busca) e os PDFs do diário oficial e do regimento.
- `css/estilo.css`: o visual do site.

## Como voltar a publicar

1. Restaure os arquivos a partir do commit `7ba0c5f` ou de um commit posterior, se houver.
2. Ative o GitHub Pages em Settings → Pages, com a origem no branch `main`.
3. Confira os dados em `dados/` antes de publicar, porque são o conteúdo do site.
