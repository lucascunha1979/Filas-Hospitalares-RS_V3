# Painel Regulação RS — deploy no GitHub Pages (v8)

> **v8 (15/12/2026):** interatividade por clique — clicar numa barra do ranking de Especialidade Mãe ou de Sub Especialidade filtra o mapa de fila, a tabela "Maiores filas" e a série histórica (só especialidade mãe; sub especialidade não tem série na fonte). Faixa laranja no topo mostra o que está escolhido, com "✕ limpar". Mudam `index.html`, `style.css`, `app.js` e `README.md`; `dados/` não muda.

> **v7 (15/12/2026):** corrige o mapa "Taxa da fila por 1.000 hab" da aba População, que aparecia vazio (só um pedaço do fundo) — o mapa não era redimensionado ao trocar de aba. Única mudança em relação à v6 (só o `app.js` muda).

Site estático (não precisa de build, servidor, nem Node/Python instalado para
rodar). Só precisa dos arquivos desta pasta publicados em algum lugar que
sirva arquivos estáticos — o GitHub Pages faz isso de graça.

## Novidades desta versão (v6, 15/12/2026)

Feita junto com o robô de extração **v9** e o **preparar_dashboard v3**. Publicar os três juntos.

- **Taxa da fila do estado por ano** vem pronta de `dados/taxa_fila_estado_anual.json`: fila de dezembro de 2023, 2024 e 2025 ÷ população do RS no mesmo ano. O 1º mês da série por especialidade vem zerado da própria fonte (hoje dez/2023) e aparece como **"sem dado"**, nunca como taxa 0. O gráfico virou barras com eixo a partir de zero e altura fixa, com uma tabela ao lado (fila, população, taxa).
- **Novo nível de comparação: CRS** (Coordenadoria Regional de Saúde), no seletor do topo e nos agrupamentos da aba População.
- **Tabela no formato da SES** (Município · Região · CRS · População · Fila · Taxa por 1.000 hab), em qualquer nível de comparação e especialidade, com botão **Baixar CSV**.
- Gráficos "Evolução populacional" e "População por região" com altura fixa (antes cresciam até ~1.300px).
- **Tempo mediano:** sub especialidades que o filtro do painel da SES não alcança aparecem como "não disponível" (status do robô v9). A aba "Sobre" explica o motivo e mostra a qualidade da extração.
- **Correção:** os botões ⤢ (expandir) e ⬇ (baixar PNG) agora funcionam nos 9 gráficos; na v5 só funcionavam em 3.
- Compatível com a pasta `dados/` antiga: sem os arquivos novos, a taxa anual é calculada no navegador com a mesma regra do "sem dado".

## Novidades da v5 (29/08/2026)

Dois ajustes, um de correção e um de análise nova:

- **Corrigido bug visual grave dos gráficos de barra** (rankings de Especialidade Mãe, Sub Especialidade e Taxa de crescimento populacional): os rótulos apareciam sobrepostos/ilegíveis. Causa raiz: a altura calculada em JavaScript era aplicada na mesma `<div>` que tem `max-height` no CSS — quando isso acontece, o menor vence e o conteúdo real ficava sempre travado em 420px, não importa o valor mandado pelo JS. Corrigido movendo a altura calculada para uma `<div>` filha nova, mantendo a `<div>` externa só com a rolagem. Verificado visualmente num navegador real (não só por teste automatizado) antes de entregar.
- **Nova seção "Taxa da fila por 1.000 hab" na aba População** (fila de espera ÷ população, não confundir com a taxa de crescimento populacional que já existia): série histórica estadual 2023–2025 por especialidade (fotografia de dezembro de cada ano ÷ população do mesmo ano) e um parâmetro atual (fila 2026 ÷ população 2025) por Município/Região/Macrorregião/Estado, com mapa e gráfico de barras, ambos por especialidade.

## Novidades da versão anterior (v3, 26/08/2026)

Painel já confirmado como correto pela Marta (números batendo com a página
oficial da SES-RS) — esta leva foi só ajustes de comparação/usabilidade:

- **Seletor "Nível de comparação" (abrangência)**: Estado / Macrorregião /
  Região de Saúde / Município. Antes, filtrar por macrorregião ou região só
  restringia QUAIS municípios apareciam — cada um continuava colorido e
  ranqueado pelo próprio valor, o que não permitia comparar regiões entre
  si de verdade. Agora, ao escolher Região/Macrorregião/Estado, o mapa e as
  duas tabelas de ranking (Maiores Filas, Maior variação populacional)
  mostram o valor **agregado** do grupo inteiro — soma da fila/população de
  todos os municípios daquele grupo, não a média. Clicar num município no
  mapa faz drill-down: de Macrorregião → Região → Município.
- **Rótulos das barras não são mais cortados.** Os gráficos de ranking
  (Especialidade Mãe, Sub Especialidade, População por região, Taxa de
  crescimento) agora forçam `autoSkip:false` no eixo de categorias — antes
  o Chart.js "pulava" nomes quando a barra não cabia o texto no tamanho
  padrão, dando a impressão de menos especialidades do que realmente
  existiam. Altura por barra aumentada de 22 para 26px.
- **Tempo mediano por sub especialidade agora é um `<select>`**, não mais
  um campo de texto livre — o usuário escolhe entre as sub especialidades
  que realmente existem nos dados, sem risco de digitar um nome errado.
- **Nova métrica: Taxa da fila por 1.000 habitantes** (Total Geral da Lista
  de Espera ÷ população × 1000), disponível no seletor do mapa de Fila de
  Espera e como coluna "Taxa/1.000 hab" na tabela de Maiores Filas —
  calculável em qualquer abrangência (município, região, macrorregião,
  estado). A taxa agregada é sempre soma da fila do grupo dividida pela
  soma da população do grupo — nunca a média das taxas municipais.

## Passo a passo (GitHub Pages)

1. Crie um repositório novo no GitHub (pode ser público), por exemplo
   `regulacao-rs-dashboard`.
2. Copie **todo o conteúdo desta pasta** (`index.html`, `style.css`, `app.js`
   e a pasta `dados/` inteira) para dentro do repositório — na raiz, sem
   subpasta.
3. Suba (commit + push) esses arquivos para a branch `main`.
4. No GitHub: **Settings → Pages → Build and deployment → Source** = "Deploy
   from a branch", **Branch** = `main` / pasta `/ (root)`. Salve.
5. Em 1–2 minutos o site fica no ar em
   `https://SEU-USUARIO.github.io/regulacao-rs-dashboard/`.

Não precisa de nenhuma chave de API nem configuração adicional — os gráficos
(Chart.js) e o mapa (Leaflet, com tiles OpenStreetMap) são carregados de um
CDN público, e os dados são os arquivos JSON/GeoJSON da pasta `dados/`.

## Como testar localmente antes de publicar

Navegadores bloqueiam `fetch()` de arquivo local por segurança
(`file:///…`), então abrir o `index.html` com duplo clique pode não carregar
os dados. O jeito certo de testar localmente:

**Com Python (já vem no Windows/Mac/Linux geralmente):**
```
cd dashboard_rs
python -m http.server 8000
```
Depois abra `http://localhost:8000` no navegador.

**Com VS Code:** extensão "Live Server", botão direito no `index.html` →
"Open with Live Server".

Se algo não carregar, aperte F12 no navegador (aba Console) e me mande a
mensagem de erro.

## Como atualizar os dados todo mês

Não precisa mexer no `index.html`/`style.css`/`app.js` — só trocar o
conteúdo da pasta `dados/`:

1. Rode o robô de extração (`robo_extrair_completo_colab_v9.ipynb`,
   o mais recente) → gera um novo `extracao_regulacao_rs_AAAA-MM-DD.xlsx`.
   Confira a célula de validação: nenhum `falhou` em municípios/especialidades.
2. Rode `preparar_dashboard_colab_v3.ipynb` (ou `preparar_dashboard_v3.py`)
   apontando para esse novo xlsx (e o mesmo `mapa_saude_rs.gpkg`, que não
   muda) → gera uma nova pasta `dados_site/`.
3. Substitua o conteúdo de `dados/` no repositório pelos novos arquivos e
   suba (commit + push). O `meta.json` novo já vem com a data de extração
   atualizada, que aparece automaticamente no cabeçalho do site.

## Estrutura de dados esperada pelo site (`dados/`)

| Arquivo | Precisa ter |
|---|---|
| `municipios.geojson` | 1 feature por município, com geometria + campos de fila, população e as taxas por 1.000 hab (`fila_geral_por_1000_hab`, `fila_60_por_1000_hab`) |
| `ranking_especialidade_por_mun.json` | objeto `{ "nome do município": [ {EspecialidadeMae, Total_Fila, ...} ] }` |
| `ranking_subespecialidade_por_mun.json` | igual, com `SubEspecialidade` |
| `tempo_mediano_subespecialidade.json` | lista de objetos por sub especialidade (estadual) |
| `historico_especialidade_mae.json` | lista de objetos, 1 por (mês, especialidade) |
| `historico_central_regulacao.json` | lista de objetos, 1 por mês (precisa do campo `Total Fila de Espera`, usado na linha "Total") |
| `populacao_por_macrorregiao.json` / `populacao_por_regiao_saude.json` | agregados por grupo: população (`pop_2023/2024/2025`) **e, desde a v2 do prep, também fila** (`fila_geral`, `fila_60`, `fila_geral_por_1000_hab`, `fila_60_por_1000_hab`) |
| `populacao_por_crs.json` *(v6, opcional)* | igual aos de região/macro, com `CRS` (número) e `nome` ("1ª CRS") |
| `taxa_fila_estado_anual.json` *(v6, opcional)* | `{ "Todas as especialidades" \| especialidade: [ {ano, mes_referencia, pop, fila, taxa_por_1000, status, motivo} ] }` |
| `meta.json` | `{ data_extracao_fila, municipios, gerado_em }` (+ v6: `qualidade`, `serie_historica`, `pop_estado`) |

O nível "Estado (RS)" da abrangência não precisa de arquivo próprio: o
`app.js` soma os 497 municípios do próprio `municipios.geojson` na hora, no
navegador, via a função `agregarPorAbrangencia()`.

Se os nomes dos campos dentro desses arquivos mudarem, é preciso ajustar
`app.js` (as constantes `CAMPO_MUN`, `CAMPO_REGIAO`, `CAMPO_MACRO` no topo do
arquivo, e os nomes de coluna usados em cada função `render...`/`agregarPorAbrangencia`).

## Como isso foi verificado antes de entregar

**v6 (15/12/2026):** testado num **navegador real** (Google Chrome headless,
via Playwright) com os dados gerados pelo preparar v3 a partir da extração
de 15/12/2026 (robô v9). Só os tiles do OpenStreetMap ficaram bloqueados no
ambiente de teste. O teste conferiu: nível CRS no ranking e na tabela (18
CRS, a 1ª com 350.737 na fila e taxa 78,97); taxa anual "Todas" =
52,38 / 61,32 / 54,96 ‰; OFTALMOLOGIA com 2023 "sem dado"; alturas fixas de
300px; tabela estilo SES com 497 municípios e CSV baixado; modal ⤢ abrindo
em "Evolução populacional"; tempo mediano "não disponível" para
DERMATOLOGIA GERAL MUTIRÃO e 1.145 / 1.156 dias para GENÉTICA MÉDICA - CASA
DOS RAROS; aba "Sobre" com a qualidade da extração. Nenhum erro de
JavaScript no console.

**Versões anteriores:**

- HTML validado (tags balanceadas) e todos os `id` usados no `app.js`
  conferidos contra o `index.html`.
- `app.js` validado sintaticamente (`node --check`).
- **Teste automatizado com `jsdom`** simulando um navegador real: carrega o
  `index.html`, injeta os dados reais de `dados/`, roda o `app.js` de ponta
  a ponta e confere, entre outras coisas:
  - o seletor de abrangência tem as 4 opções e, ao trocar para
    Macrorregião/Estado, as tabelas de ranking passam a mostrar um valor
    agregado por grupo (não mais 1 linha por município);
  - a taxa da fila por macrorregião bate com "soma da fila do grupo ÷ soma
    da população do grupo × 1000" (não a média das taxas municipais);
  - clicar num município no mapa, com abrangência em Macrorregião, faz
    drill-down para Região (e depois para Município);
  - todos os gráficos de barra horizontal (ranking de especialidade, sub
    especialidade, população por região, taxa de crescimento) têm
    `autoSkip:false` no eixo de categorias;
  - o campo de busca de tempo mediano virou um `<select>` populado com
    todas as sub especialidades, e filtrar por uma delas funciona;
  - nenhum erro JS não tratado foi lançado durante todo o teste.
- **Ainda não testado num navegador real** (o ambiente onde isso foi gerado
  não tem acesso à internet para carregar tiles/CDN de verdade) — recomendo
  testar localmente (ver seção acima) antes de publicar, e me avisar se
  algo parecer errado visualmente (o teste automatizado confere a lógica,
  não a aparência).

## Pendências conhecidas (não bloqueiam o deploy)

- 39 sub especialidades sem tempo mediano: o nome delas no ranking da SES
  não existe na lista do filtro do próprio painel (limitação da fonte; ver
  `nota_tempo_mediano_T1_2026-12-15_v1.md`).
- Gráfico de distribuição por faixa etária: depende de um laço novo no robô
  (campo `DWD_FaixaEtaria.DS_FaixaEtariaCompleta`) — em definição.
