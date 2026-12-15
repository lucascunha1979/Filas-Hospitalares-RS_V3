/* ==========================================================================
   Painel Regulação RS — app.js  (v8)

   Mudança da v8 (15/12/2026, pedido da Marta): INTERATIVIDADE por clique.
   - Clicar numa barra do ranking de Especialidade Mãe ou de Sub Especialidade
     escolhe essa categoria (estado.categoria). A barra fica destacada e
     aparece uma faixa laranja no topo ("Especialidade: X  ✕ limpar").
   - O MAPA de fila e a tabela "Maiores filas" passam a mostrar só a fila
     dessa categoria, por município/região/CRS/macro/estado (soma da fila do
     grupo; taxa = soma da fila ÷ soma da população 2025 × 1000). Só "total"
     e "taxa por 1.000 hab" existem por categoria — 60+ e centrais não vêm
     por especialidade na fonte; o mapa avisa isso.
   - A SÉRIE HISTÓRICA por Especialidade Mãe muda para a especialidade
     clicada. Sub especialidade não tem série na fonte (aviso no painel).
   - Clicar de novo na mesma barra, no "✕ limpar" ou em "Limpar filtros"
     desfaz. Especialidade e sub especialidade filtram de forma
     independente (decisão da Marta; ligação mãe→sub fica para o futuro).

   Mudança da v7 (15/12/2026, achada no teste do site publicado _V3):
   - O mapa "Taxa da fila por 1.000 hab" (aba População) aparecia quebrado —
     só 1 bloco do fundo e nenhum município — porque é criado com a aba
     escondida e, ao trocar de aba, só os outros 2 mapas eram redimensionados
     (invalidateSize). Bug que já existia na v5. Única mudança desta versão.

   Mudanças da v6 (15/12/2026 — dados do preparar_dashboard v3 + robô v9):
   1. Taxa da fila do ESTADO por ano passa a vir pronta de
      dados/taxa_fila_estado_anual.json (fila de dezembro ÷ população do ano).
      O 1º mês da série por especialidade vem ZERADO da própria fonte (hoje
      dez/2023): esse ponto aparece como "sem dado" (barra ausente + nota),
      nunca como taxa 0 — decisão da Marta: respeitar as datas da fonte.
      Gráfico virou barras com eixo começando em zero e altura fixa (300px);
      antes era linha curva com 3 pontos, eixo começando em ~52 e 1.182px de
      altura, o que exagerava a variação. Tabela ao lado com fila/pop/taxa.
   2. Novo nível de comparação "CRS" (Coordenadoria Regional de Saúde) no
      seletor do topo e nos agrupamentos da aba População.
   3. Nova tabela no formato da SES (Município · Região · População · Taxa por
      1.000 hab), em qualquer nível de comparação, com download em CSV.
   4. "Evolução populacional" e "População por região" com altura fixa (antes
      cresciam até ~1.300px).
   5. Tempo mediano: sub especialidades que o filtro do painel da SES não
      alcança aparecem como "não disponível" (status vindo do robô v9), em vez
      de célula em branco; aba "Sobre" explica o motivo e mostra a qualidade
      da extração (meta.json → qualidade).
   6. Botões expandir (⤢) e baixar PNG (⬇) passaram a funcionar nos 9
      gráficos (na v5 só funcionavam em 3: os demais eram guardados com
      outro nome e o botão não achava o gráfico).
   Compatível com dados/ da v2: se os arquivos novos faltarem, cai na lógica
   antiga (calcula a taxa anual no navegador, já com a regra do "sem dado").
   Site estático (sem build). Consome os JSON/GeoJSON em ./dados/.
   Gerados por prep_dados_dashboard_v2.py a partir da extração do robô Power
   BI + mapa_saude_rs.gpkg (ver README.md para regenerar mensalmente).

   Mudanças da v2 (pedidos da Marta em 21/08/2026):
   - Mapas ganharam camada de tiles OpenStreetMap.
   - Série histórica de Central de Regulação ganhou a linha "Total".
   - Rankings por Especialidade/Sub Especialidade mostram TODAS as
     categorias, com scroll no lugar do corte em top 12.
   - Taxa de crescimento populacional por 1.000 habitantes (‰).
   - Todo gráfico ganhou botão de expandir (modal) e baixar como PNG.
   - Botão "Exportar PDF" com banner de filtro ativo sempre visível.

   Mudanças da v3 (pedidos da Marta em 26/08/2026 — painel já validado
   como correto, só ajustes de comparação/usabilidade):
   1. NOVO conceito de "abrangência" (estado.abrangencia): um seletor
      "Nível de comparação" (Estado/Macrorregião/Região/Município) que
      controla o MAPA e as tabelas de ranking (fila e população). Antes,
      filtrar por macrorregião/região só restringia QUAIS municípios
      apareciam, mas cada um continuava colorido/ranqueado pelo seu
      próprio valor — impossível comparar regiões entre si de verdade.
      Agora, quando a abrangência é Região/Macrorregião/Estado, os
      municípios daquele grupo são somados e todos aparecem com a MESMA
      cor/valor do grupo (calculado por `agregarPorAbrangencia()`,
      inteiramente no navegador a partir do próprio `municipios.geojson`
      — não precisa de nenhum arquivo novo além dos agregados de
      população que já existiam). O filtro de macrorregião/região/
      município continua funcionando do jeito de sempre, só que agora é
      ortogonal à abrangência: filtro = "o que entra na conta", 
      abrangência = "como agrupar o que entrou".
   2. Gráficos de ranking (Especialidade Mãe / Sub Especialidade / Taxa de
      crescimento) agora forçam `autoSkip:false` no eixo de categorias —
      antes o Chart.js "pulava" rótulos quando a altura por barra não
      cabia o texto default, dando a impressão de mais barras do que
      especialidades nomeadas. Altura por barra aumentada de 22 para 26px.
   3. Tempo mediano por sub especialidade: campo de busca por texto virou
      um <select> com todas as sub especialidades listadas — o usuário
      escolhe em vez de digitar (texto livre saiu de linha).
   4. NOVA métrica "Taxa da fila por 1.000 habitantes" (Total Geral da
      Lista de Espera dividido pela população x 1000), disponível no
      seletor do mapa de fila e como coluna na tabela de Maiores Filas —
      também respeita a abrangência (a taxa agregada é a soma da fila do
      grupo dividida pela soma da população do grupo, não a média das
      taxas municipais).
   ========================================================================== */

const CAMPO_MUN = "nome_municipio";
const CAMPO_REGIAO = "Região de Saúde";
const CAMPO_MACRO = "Macrorregião de Saúde";

const MESES_ORDEM = { jan:1, fev:2, mar:3, abr:4, mai:5, jun:6, jul:7, ago:8, set:9, out:10, nov:11, dez:12 };

const PALETA = ["#134e79","#e07b28","#2e9e5b","#c1443c","#5fa8d3","#8b5cf6","#0e7490","#a16207","#be185d","#4d7c0f"];

const RAMP_FILA   = ["#fff2cc","#ffd966","#f6b26b","#e07b28","#c1443c","#8b1e1e"];
const RAMP_POP     = ["#e8f3fa","#bcdff0","#8cc7e3","#5fa8d3","#2f7fb0","#134e79"];
const RAMP_DIVERGENTE = ["#c1443c","#e59389","#f4d9d5","#dfeee2","#8fc79e","#2e9e5b"];

const ALTURA_POR_BARRA = 26; // px por barra nos rankings roláveis (v3: era 22, aumentado p/ rótulo não cortar)
const ALTURA_MIN_GRAFICO = 260;

const estado = {
  filtros: { macrorregiao: "", regiao: "", municipio: "" },
  abrangencia: "municipio", // v3: "municipio" | "regiao" | "macrorregiao" | "estado" (v6: + "crs")
  categoria: null, // v8: null | { tipo: "esp" | "sub", nome } — escolhida clicando nas barras dos rankings
  dados: {},
  mapas: {},      // instâncias leaflet
  camadas: {},    // geojson layers
  graficos: {},   // instâncias chart.js
  graficoModal: null,
  ordenacao: {},  // estado de ordenação das tabelas
};

// -------------------------------------------------------------------------
// utilidades
// -------------------------------------------------------------------------
function fmtN(n, casas = 0) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}
function fmtPct(n, casas = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sinal = n > 0 ? "+" : "";
  return `${sinal}${Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}%`;
}
function fmtPermil(n, casas = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const sinal = n > 0 ? "+" : "";
  return `${sinal}${Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}‰`;
}
function fmtTaxaPermil(n, casas = 2) {
  // v5: como fmtPermil, mas sem o sinal "+" -- taxa da fila e' um NIVEL
  // (fila/pop), nao uma variacao/crescimento, entao nao faz sentido mostrar
  // "+29,00‰" como se fosse um aumento.
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `${Number(n).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas })}‰`;
}
function numOuNulo(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  if (s === "" || s === '""' || s.toLowerCase() === "nan") return null;
  const n = Number(s);
  return Number.isNaN(n) ? null : n;
}
async function carregarJSON(caminho) {
  const resp = await fetch(caminho);
  if (!resp.ok) throw new Error(`Falha ao carregar ${caminho}: ${resp.status}`);
  return resp.json();
}
// v6: arquivos novos do preparar v3 -- se não existirem (dados/ antigos), segue sem eles
async function carregarJSONOpcional(caminho) {
  try { return await carregarJSON(caminho); } catch (e) { console.warn(`(opcional) ${e.message}`); return null; }
}
function ordenarMesAno(a, b) {
  // "ago/2023" -> compara ano, depois mês
  const [ma, ya] = a.split("/");
  const [mb, yb] = b.split("/");
  if (ya !== yb) return Number(ya) - Number(yb);
  return (MESES_ORDEM[ma] || 0) - (MESES_ORDEM[mb] || 0);
}
function mediaMovel(valores, janela = 3) {
  return valores.map((_, i) => {
    const ini = Math.max(0, i - janela + 1);
    const fatia = valores.slice(ini, i + 1).filter((v) => v !== null && v !== undefined);
    if (!fatia.length) return null;
    return fatia.reduce((a, b) => a + b, 0) / fatia.length;
  });
}
function quantis(valores, n) {
  const v = valores.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return [];
  const cortes = [];
  for (let i = 1; i < n; i++) {
    const idx = Math.floor((i / n) * (v.length - 1));
    cortes.push(v[idx]);
  }
  return cortes;
}
function corSequencial(valor, cortes, paleta) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "#d9dfe6";
  let i = 0;
  while (i < cortes.length && valor > cortes[i]) i++;
  return paleta[Math.min(i, paleta.length - 1)];
}
function corDivergente(valor, maxAbs, paleta) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "#d9dfe6";
  const meio = (paleta.length - 1) / 2;
  const pos = meio + (valor / (maxAbs || 1)) * meio;
  const i = Math.max(0, Math.min(paleta.length - 1, Math.round(pos)));
  return paleta[i];
}

// -------------------------------------------------------------------------
// carregamento inicial
// -------------------------------------------------------------------------
async function iniciar() {
  const base = "dados/";
  const [
    meta, municipiosGeo, rankEsp, rankSub, tempoMediano,
    histEsp, histCentral, popMacro, popRegiao, popCrs, taxaAnual,
  ] = await Promise.all([
    carregarJSON(base + "meta.json"),
    carregarJSON(base + "municipios.geojson"),
    carregarJSON(base + "ranking_especialidade_por_mun.json"),
    carregarJSON(base + "ranking_subespecialidade_por_mun.json"),
    carregarJSON(base + "tempo_mediano_subespecialidade.json"),
    carregarJSON(base + "historico_especialidade_mae.json"),
    carregarJSON(base + "historico_central_regulacao.json"),
    carregarJSON(base + "populacao_por_macrorregiao.json"),
    carregarJSON(base + "populacao_por_regiao_saude.json"),
    carregarJSONOpcional(base + "populacao_por_crs.json"),
    carregarJSONOpcional(base + "taxa_fila_estado_anual.json"),
  ]);

  estado.dados = { meta, municipiosGeo, rankEsp, rankSub, tempoMediano, histEsp, histCentral, popMacro, popRegiao, popCrs, taxaAnual };

  preencherMeta();
  montarFiltros();
  montarAbas();
  montarMapaFila();
  montarMapaPopulacao();
  montarMapaTaxaFila();
  montarSeletorHistorico();
  montarSeletorTempoMediano();
  montarSeletoresTaxaFila();
  montarFerramentasGrafico();
  montarExportarPdf();
  document.getElementById("sel-tempo-mediano").addEventListener("change", () => renderTabelaTempoMediano());
  document.getElementById("mapa-fila-metrica").addEventListener("change", () => atualizarCamadaFila());
  document.getElementById("mapa-pop-metrica").addEventListener("change", () => atualizarCamadaPopulacao());
  document.getElementById("pop-agrupamento").addEventListener("change", () => renderGraficoPopRegiao());
  document.getElementById("taxa-agrupamento").addEventListener("change", () => renderGraficoTaxaCrescimento());
  document.getElementById("hist-especialidade").addEventListener("change", () => renderGraficoHistoricoEspecialidade());
  document.getElementById("sel-taxa-fila-historico").addEventListener("change", () => renderGraficoTaxaFilaHistorico());
  // v5: os dois seletores de especialidade (mapa e ranking) ficam
  // sincronizados -- mudar um atualiza o outro e os dois visuais juntos,
  // pra nao dar a impressao de estar vendo especialidades diferentes lado
  // a lado sem perceber.
  document.getElementById("sel-taxa-fila-mapa").addEventListener("change", (e) => {
    document.getElementById("sel-taxa-fila-abrangencia").value = e.target.value;
    atualizarCamadaTaxaFila();
    renderGraficoTaxaFilaAbrangencia();
  });
  document.getElementById("sel-taxa-fila-abrangencia").addEventListener("change", (e) => {
    document.getElementById("sel-taxa-fila-mapa").value = e.target.value;
    atualizarCamadaTaxaFila();
    renderGraficoTaxaFilaAbrangencia();
  });
  document.getElementById("btn-csv-taxa-fila").addEventListener("click", baixarCsvTaxaFila);
  document.getElementById("f-abrangencia").addEventListener("change", (e) => {
    estado.abrangencia = e.target.value;
    atualizarTudo();
  });
  document.getElementById("btn-limpar-filtros").addEventListener("click", limparFiltros);
  document.getElementById("btn-limpar-categoria").addEventListener("click", () => definirCategoria(null));

  renderGraficoTaxaFilaHistorico();
  atualizarTudo();
  document.getElementById("carregando").classList.add("oculto");
}

function preencherMeta() {
  const m = estado.dados.meta;
  document.getElementById("meta-data-fila").textContent = m.data_extracao_fila || "—";
  document.getElementById("meta-data-geracao").textContent = m.gerado_em || "—";
  document.getElementById("meta-n-municipios").textContent = m.municipios ?? "—";
  document.getElementById("sobre-data-fila").textContent = m.data_extracao_fila || "—";
  document.getElementById("sobre-data-geracao").textContent = m.gerado_em || "—";
  // v6: qualidade da extração (robô v9) e nº de sub especialidades sem tempo mediano alcançável
  const nInd = (estado.dados.tempoMediano || []).filter((r) => r.status === "falhou").length;
  if (nInd) document.getElementById("sobre-n-tm-indisponivel").textContent = `${nInd}`;
  const q = m.qualidade || {};
  if (Object.keys(q).length) {
    const partes = [];
    if (q.versao_robo) partes.push(`extraída com o robô ${q.versao_robo}, que confere cada item antes de aceitar`);
    if (q.total_estado_cartao != null && q.soma_municipios != null)
      partes.push(`soma dos municípios ${fmtN(q.soma_municipios)} ${q.soma_municipios === q.total_estado_cartao ? "=" : "≠"} total do estado no painel da SES ${fmtN(q.total_estado_cartao)}`);
    if (q.municipios_falhou != null) partes.push(`${q.municipios_falhou} município(s) com falha`);
    if (q.especialidades_falhou != null) partes.push(`${q.especialidades_falhou} especialidade(s) com falha`);
    if (q.tempo_mediano_falhou != null) partes.push(`${q.tempo_mediano_falhou} sub especialidade(s) sem tempo mediano alcançável`);
    document.getElementById("sobre-qualidade-texto").textContent = partes.join(" · ") + ".";
    document.getElementById("sobre-qualidade").style.display = "";
  }
}

// -------------------------------------------------------------------------
// filtros (macrorregião → região → município), com cascata nos dois sentidos
// -------------------------------------------------------------------------
function montarFiltros() {
  const feats = estado.dados.municipiosGeo.features.map((f) => f.properties);

  const macros = [...new Set(feats.map((p) => p[CAMPO_MACRO]).filter(Boolean))].sort();
  const selMacro = document.getElementById("f-macrorregiao");
  macros.forEach((m) => selMacro.append(new Option(m, m)));

  const datalist = document.getElementById("lista-municipios");
  feats
    .map((p) => p[CAMPO_MUN])
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .forEach((n) => datalist.append(new Option(n, n)));

  preencherRegioes();

  selMacro.addEventListener("change", () => {
    estado.filtros.macrorregiao = selMacro.value;
    // se a região atual não pertence à nova macro, limpa
    const regiaoValida = feats.some(
      (p) => p[CAMPO_REGIAO] === estado.filtros.regiao && (!selMacro.value || p[CAMPO_MACRO] === selMacro.value)
    );
    if (!regiaoValida) estado.filtros.regiao = "";
    preencherRegioes();
    document.getElementById("f-regiao").value = estado.filtros.regiao;
    estado.filtros.municipio = validarMunicipioContraFiltro();
    document.getElementById("f-municipio").value = estado.filtros.municipio;
    atualizarTudo();
  });

  document.getElementById("f-regiao").addEventListener("change", (e) => {
    estado.filtros.regiao = e.target.value;
    estado.filtros.municipio = validarMunicipioContraFiltro();
    document.getElementById("f-municipio").value = estado.filtros.municipio;
    atualizarTudo();
  });

  document.getElementById("f-municipio").addEventListener("change", (e) => {
    const nome = e.target.value.trim();
    const feat = feats.find((p) => p[CAMPO_MUN].toLowerCase() === nome.toLowerCase());
    if (!feat) {
      if (nome === "") { estado.filtros.municipio = ""; atualizarTudo(); }
      return;
    }
    estado.filtros.municipio = feat[CAMPO_MUN];
    estado.filtros.regiao = feat[CAMPO_REGIAO];
    estado.filtros.macrorregiao = feat[CAMPO_MACRO];
    document.getElementById("f-macrorregiao").value = estado.filtros.macrorregiao;
    preencherRegioes();
    document.getElementById("f-regiao").value = estado.filtros.regiao;
    atualizarTudo();
  });
}

function preencherRegioes() {
  const feats = estado.dados.municipiosGeo.features.map((f) => f.properties);
  const macro = estado.filtros.macrorregiao;
  const regioes = [...new Set(
    feats.filter((p) => !macro || p[CAMPO_MACRO] === macro).map((p) => p[CAMPO_REGIAO]).filter(Boolean)
  )].sort();
  const sel = document.getElementById("f-regiao");
  sel.innerHTML = '<option value="">Todas</option>';
  regioes.forEach((r) => sel.append(new Option(r.trim(), r)));
}

function validarMunicipioContraFiltro() {
  if (!estado.filtros.municipio) return "";
  const feats = estado.dados.municipiosGeo.features.map((f) => f.properties);
  const feat = feats.find((p) => p[CAMPO_MUN] === estado.filtros.municipio);
  if (!feat) return "";
  const okMacro = !estado.filtros.macrorregiao || feat[CAMPO_MACRO] === estado.filtros.macrorregiao;
  const okRegiao = !estado.filtros.regiao || feat[CAMPO_REGIAO] === estado.filtros.regiao;
  return okMacro && okRegiao ? estado.filtros.municipio : "";
}

function limparFiltros() {
  estado.filtros = { macrorregiao: "", regiao: "", municipio: "" };
  estado.categoria = null; // v8
  document.getElementById("f-macrorregiao").value = "";
  preencherRegioes();
  document.getElementById("f-regiao").value = "";
  document.getElementById("f-municipio").value = "";
  atualizarTudo();
  renderGraficoHistoricoEspecialidade(); // v8: tira o aviso de categoria da série
}

function municipiosNoFiltro() {
  const feats = estado.dados.municipiosGeo.features;
  return feats.filter((f) => {
    const p = f.properties;
    if (estado.filtros.municipio) return p[CAMPO_MUN] === estado.filtros.municipio;
    if (estado.filtros.regiao) return p[CAMPO_REGIAO] === estado.filtros.regiao;
    if (estado.filtros.macrorregiao) return p[CAMPO_MACRO] === estado.filtros.macrorregiao;
    return true;
  });
}

// -------------------------------------------------------------------------
// v3 — agregação por abrangência (Município / Região / Macrorregião / Estado)
// -------------------------------------------------------------------------
// "Filtro" (acima) decide O QUE entra na conta. "Abrangência" decide COMO
// agrupar o que entrou: por município (como sempre foi), ou somado por
// região/macrorregião/estado — para comparar regiões entre si, não os
// municípios dentro delas. Nunca calcula taxa como média de taxas
// municipais: sempre soma primeiro (numerador e denominador), divide depois.
const ROTULOS_ABRANGENCIA = {
  municipio: "Município",
  regiao: "Região de Saúde",
  crs: "CRS",
  macrorregiao: "Macrorregião de Saúde",
  estado: "Estado (RS)",
};
function rotuloCrs(v) {
  const n = parseInt(v, 10);
  return Number.isNaN(n) ? "" : `${n}ª CRS`;
}
function chaveAbrangencia(props, abrangencia) {
  if (abrangencia === "estado") return "Rio Grande do Sul";
  if (abrangencia === "macrorregiao") return (props[CAMPO_MACRO] || "").trim();
  if (abrangencia === "regiao") return (props[CAMPO_REGIAO] || "").trim();
  if (abrangencia === "crs") return rotuloCrs(props.CRS);
  return props[CAMPO_MUN];
}
function agregarPorAbrangencia(feats, abrangencia) {
  const grupos = {};
  feats.forEach((f) => {
    const p = f.properties;
    const chave = chaveAbrangencia(p, abrangencia);
    if (!chave) return;
    if (!grupos[chave]) {
      grupos[chave] = {
        nome: chave,
        nMunicipios: 0,
        filaGeral: 0, fila60: 0, filaEstadual: 0, filaMunicipal: 0, filaRegional: 0,
        pop2023: 0, pop2024: 0, pop2025: 0, areaKm2: 0,
      };
    }
    const g = grupos[chave];
    g.nMunicipios += 1;
    g.filaGeral += numOuNulo(p["Total Geral da Lista de Espera"]) || 0;
    g.fila60 += numOuNulo(p["Total Geral da Lista de Espera 60+"]) || 0;
    g.filaEstadual += numOuNulo(p["Total Centrais de Reg Estadual"]) || 0;
    g.filaMunicipal += numOuNulo(p["Total Centrais de Reg Municipal"]) || 0;
    g.filaRegional += numOuNulo(p["Total Centrais de Reg Regional"]) || 0;
    g.pop2023 += numOuNulo(p.pop_2023) || 0;
    g.pop2024 += numOuNulo(p.pop_2024) || 0;
    g.pop2025 += numOuNulo(p.pop_2025) || 0;
    g.areaKm2 += numOuNulo(p.AREA_KM2) || 0;
  });
  return Object.values(grupos).map((g) => ({
    ...g,
    filaGeralPor1000: g.pop2025 ? Math.round((g.filaGeral / g.pop2025) * 1000 * 100) / 100 : null,
    fila60Por1000: g.pop2025 ? Math.round((g.fila60 / g.pop2025) * 1000 * 100) / 100 : null,
    crescimentoPct: g.pop2023 ? Math.round(((g.pop2025 - g.pop2023) / g.pop2023) * 100 * 100) / 100 : null,
    densidade: g.areaKm2 ? Math.round((g.pop2025 / g.areaKm2) * 100) / 100 : null,
  }));
}
// mapeia uma chave de metrica (usada nos seletores do mapa / colunas das
// tabelas) para o campo correspondente de um grupo agregado.
function valorGrupoParaMetrica(grupo, metrica) {
  const mapa = {
    "Total Geral da Lista de Espera": grupo.filaGeral,
    "Total Geral da Lista de Espera 60+": grupo.fila60,
    fila_geral_por_1000_hab: grupo.filaGeralPor1000,
    fila_60_por_1000_hab: grupo.fila60Por1000,
    pop_2025: grupo.pop2025,
    pop_2023: grupo.pop2023,
    crescimento_23_25_pct: grupo.crescimentoPct,
    densidade_2025_hab_km2: grupo.densidade,
  };
  return metrica in mapa ? mapa[metrica] : null;
}

// -------------------------------------------------------------------------
// v8 — filtro por especialidade / sub especialidade (clique nas barras)
// -------------------------------------------------------------------------
const ROTULO_CATEGORIA = { esp: "Especialidade", sub: "Sub especialidade" };
function definirCategoria(nova) {
  const atual = estado.categoria;
  // clicar de novo na mesma barra desfaz
  if (nova && atual && atual.tipo === nova.tipo && atual.nome === nova.nome) nova = null;
  estado.categoria = nova;
  if (nova && nova.tipo === "esp") {
    const sel = document.getElementById("hist-especialidade");
    if ([...sel.options].some((o) => o.value === nova.nome)) sel.value = nova.nome;
  }
  atualizarTudo();
  renderGraficoHistoricoEspecialidade();
}
// fila de UMA categoria por grupo (município/região/CRS/macro/estado), a partir
// dos rankings por município — soma a fila e a população do grupo, divide depois.
function agregarCategoriaPorAbrangencia(feats, abrangencia, categoria) {
  const dic = categoria.tipo === "sub" ? estado.dados.rankSub : estado.dados.rankEsp;
  const campo = categoria.tipo === "sub" ? "SubEspecialidade" : "EspecialidadeMae";
  const grupos = {};
  feats.forEach((f) => {
    const p = f.properties;
    const chave = chaveAbrangencia(p, abrangencia);
    if (!chave) return;
    if (!grupos[chave]) grupos[chave] = { nome: chave, fila: 0, pop2025: 0 };
    const item = (dic[p[CAMPO_MUN]] || []).find((r) => r[campo] === categoria.nome);
    grupos[chave].fila += item ? numOuNulo(item.Total_Fila) || 0 : 0;
    grupos[chave].pop2025 += numOuNulo(p.pop_2025) || 0;
  });
  return Object.values(grupos).map((g) => ({
    ...g,
    taxa: g.pop2025 ? Math.round((g.fila / g.pop2025) * 1000 * 100) / 100 : null,
  }));
}
function renderBannerCategoria() {
  const c = estado.categoria;
  const banner = document.getElementById("banner-categoria");
  banner.classList.toggle("oculto", !c);
  if (c) document.getElementById("banner-categoria-texto").textContent = `${ROTULO_CATEGORIA[c.tipo]}: ${c.nome}`;
}

// -------------------------------------------------------------------------
// abas
// -------------------------------------------------------------------------
function montarAbas() {
  document.querySelectorAll("nav.abas button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("nav.abas button").forEach((b) => b.classList.remove("ativa"));
      document.querySelectorAll("main .secao").forEach((s) => s.classList.remove("ativa"));
      btn.classList.add("ativa");
      document.getElementById(btn.dataset.secao).classList.add("ativa");
      const ehSobre = btn.dataset.secao === "secao-sobre";
      document.getElementById("barra-filtros").style.display = ehSobre ? "none" : "flex";
      document.getElementById("filtro-atual-banner").style.display = ehSobre ? "none" : "block";
      setTimeout(() => {
        if (estado.mapas.fila) estado.mapas.fila.invalidateSize();
        if (estado.mapas.pop) estado.mapas.pop.invalidateSize();
        // v7: o mapa de taxa da fila (aba População) nasce com a aba escondida;
        // sem isto o Leaflet ficava com tamanho 0 e mostrava só 1 bloco do fundo, sem municípios
        if (estado.mapas.taxaFila) estado.mapas.taxaFila.invalidateSize();
      }, 50);
    });
  });
}

// -------------------------------------------------------------------------
// atualização geral (chamada sempre que um filtro muda)
// -------------------------------------------------------------------------
function atualizarTudo() {
  renderChipsFiltro();
  renderBannerCategoria(); // v8
  renderKpisFila();
  atualizarCamadaFila();
  renderTabelaRankingMunicipios();
  renderGraficoRankEspecialidade();
  renderGraficoRankSubespecialidade();

  renderKpisPopulacao();
  atualizarCamadaPopulacao();
  renderTabelaRankingCrescimento();
  renderGraficoPopRegiao();
  renderGraficoPopEvolucao();
  renderGraficoTaxaCrescimento();
  atualizarCamadaTaxaFila();
  renderGraficoTaxaFilaAbrangencia();
}

function rotuloFiltroAtual() {
  return estado.filtros.municipio
    ? `Município: ${estado.filtros.municipio}`
    : estado.filtros.regiao
    ? `Região: ${estado.filtros.regiao.trim()}`
    : estado.filtros.macrorregiao
    ? `Macrorregião: ${estado.filtros.macrorregiao}`
    : "Estado inteiro (RS)";
}

function renderChipsFiltro() {
  // atualiza os sub-títulos que dizem "estado inteiro" vs município
  const rotulo = rotuloFiltroAtual();
  document.getElementById("rank-esp-sub").textContent = `${rotulo} · Especialidade Mãe · todas as categorias, role para ver mais`;
  document.getElementById("rank-sub-sub").textContent = `${rotulo} · Sub Especialidade · todas as categorias, role para ver mais`;
  document.getElementById("ranking-mun-sub").textContent = rotulo;
  document.getElementById("kpi-fila-total-nota").textContent = rotulo;
  document.getElementById("filtro-atual-banner").textContent = `Filtro atual: ${rotulo}`;
}

// -------------------------------------------------------------------------
// FILA DE ESPERA — KPIs
// -------------------------------------------------------------------------
function renderKpisFila() {
  const feats = municipiosNoFiltro();
  const total = feats.reduce((s, f) => s + (numOuNulo(f.properties["Total Geral da Lista de Espera"]) || 0), 0);
  const total60 = feats.reduce((s, f) => s + (numOuNulo(f.properties["Total Geral da Lista de Espera 60+"]) || 0), 0);
  const estadual = feats.reduce((s, f) => s + (numOuNulo(f.properties["Total Centrais de Reg Estadual"]) || 0), 0);
  const municipal = feats.reduce((s, f) => s + (numOuNulo(f.properties["Total Centrais de Reg Municipal"]) || 0), 0);
  const regional = feats.reduce((s, f) => s + (numOuNulo(f.properties["Total Centrais de Reg Regional"]) || 0), 0);

  document.getElementById("kpi-fila-total").textContent = fmtN(total);
  document.getElementById("kpi-fila-60").textContent = fmtN(total60);
  document.getElementById("kpi-fila-60-nota").textContent = total ? `${fmtPct((total60 / total) * 100).replace("+", "")} do total` : "—";
  document.getElementById("kpi-fila-nmun").textContent = feats.length;

  const central = [["Estadual", estadual], ["Municipal", municipal], ["Regional", regional]].sort((a, b) => b[1] - a[1])[0];
  document.getElementById("kpi-fila-central").textContent = `${central[0]} (${fmtN(central[1])})`;
}

// -------------------------------------------------------------------------
// MAPA — fila de espera
// -------------------------------------------------------------------------
function adicionarCamadaBase(mapa) {
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> colaboradores',
    maxZoom: 18,
  }).addTo(mapa);
}
function montarMapaFila() {
  const mapa = L.map("mapa", { scrollWheelZoom: false }).setView([-29.3, -53.2], 6.4);
  estado.mapas.fila = mapa;
  adicionarCamadaBase(mapa);
  const camada = L.geoJSON(estado.dados.municipiosGeo, {
    style: () => estiloPadrao(),
    onEachFeature: (feature, layer) => {
      layer.on("click", () => {
        // v3: clique respeita a abrangência atual — se estou comparando
        // macrorregiões, clicar numa entra nela e passa a comparar as
        // regiões de saúde daquela macrorregião (drill-down); se estou
        // comparando regiões, clicar numa entra nela e passa a comparar
        // os municípios daquela região; se já estou em município (ou
        // estado), clicar seleciona o município normalmente.
        const p = feature.properties;
        if (estado.abrangencia === "macrorregiao") {
          estado.filtros.municipio = "";
          estado.filtros.regiao = "";
          estado.filtros.macrorregiao = p[CAMPO_MACRO];
          estado.abrangencia = "regiao";
        } else if (estado.abrangencia === "regiao") {
          estado.filtros.municipio = "";
          estado.filtros.macrorregiao = p[CAMPO_MACRO];
          estado.filtros.regiao = p[CAMPO_REGIAO];
          estado.abrangencia = "municipio";
        } else {
          estado.filtros.municipio = p[CAMPO_MUN];
          estado.filtros.regiao = p[CAMPO_REGIAO];
          estado.filtros.macrorregiao = p[CAMPO_MACRO];
          estado.abrangencia = "municipio";
        }
        document.getElementById("f-abrangencia").value = estado.abrangencia;
        document.getElementById("f-municipio").value = estado.filtros.municipio;
        document.getElementById("f-macrorregiao").value = estado.filtros.macrorregiao;
        preencherRegioes();
        document.getElementById("f-regiao").value = estado.filtros.regiao;
        atualizarTudo();
      });
      layer.on("mouseover", () => layer.setStyle({ weight: 2, color: "#0b2e4f" }));
      layer.on("mouseout", () => camada.resetStyle(layer));
    },
  }).addTo(mapa);
  estado.camadas.fila = camada;
  atualizarCamadaFila();
}
function estiloPadrao() {
  return { fillColor: "#d9dfe6", weight: 0.6, color: "#ffffff", fillOpacity: 0.75 };
}
function atualizarCamadaFila() {
  if (!estado.camadas.fila) return;
  const metrica = document.getElementById("mapa-fila-metrica").value;
  const abrangencia = estado.abrangencia;
  const escopo = new Set(municipiosNoFiltro().map((f) => f.properties[CAMPO_MUN]));
  const emFiltro = escopo.size < estado.dados.municipiosGeo.features.length;

  // v3: se a abrangência não é município, cada município do mapa mostra o
  // valor AGREGADO do seu grupo (região/macrorregião/estado) — calculado
  // sobre TODOS os municípios (não só o filtro atual), para a escala de
  // cores comparar os grupos de forma justa. O filtro continua controlando
  // só a opacidade (destaque) de quem está "dentro" ou "fora" da seleção.
  let valorPorMunicipio, tituloPorGrupo;
  // v8: com especialidade/sub escolhida, o mapa mostra só a fila dela
  // (ou a taxa dela, se a métrica escolhida for uma taxa)
  const cat = estado.categoria;
  const nota = document.getElementById("nota-mapa-categoria");
  if (cat) {
    const usaTaxa = metrica.startsWith("fila_") && metrica.endsWith("_por_1000_hab");
    const grupos = agregarCategoriaPorAbrangencia(estado.dados.municipiosGeo.features, abrangencia, cat);
    const porNome = {};
    grupos.forEach((g) => { porNome[g.nome] = g; });
    const val = (g) => (g ? (usaTaxa ? g.taxa : g.fila) : null);
    const cortesCat = quantis(grupos.map((g) => val(g)), RAMP_FILA.length);
    const rotulo = usaTaxa ? `${cat.nome} — taxa por 1.000 hab` : `${cat.nome} — total na fila`;
    const metricaSemCategoria = !usaTaxa && metrica !== "Total Geral da Lista de Espera";
    nota.textContent = `Mostrando só ${ROTULO_CATEGORIA[cat.tipo].toLowerCase()} ${cat.nome} (${usaTaxa ? "taxa por 1.000 hab" : "total na fila"}).` +
      (metricaSemCategoria || metrica === "fila_60_por_1000_hab"
        ? " A fonte não traz 60+ nem centrais de regulação por especialidade — por isso o mapa mostra o " + (usaTaxa ? "total geral da taxa" : "total") + " dela."
        : "");
    nota.classList.remove("oculto");
    estado.camadas.fila.eachLayer((layer) => {
      const p = layer.feature.properties;
      const noFiltro = !emFiltro || escopo.has(p[CAMPO_MUN]);
      const chave = chaveAbrangencia(p, abrangencia);
      const valor = val(porNome[chave]);
      const cor = noFiltro ? corSequencial(valor, cortesCat, RAMP_FILA) : "#eef1f4";
      layer.setStyle({ fillColor: cor, fillOpacity: noFiltro ? 0.78 : 0.25, weight: 0.6, color: "#fff" });
      layer.bindTooltip(
        `<div class="tooltip-municipio"><b>${chave}</b><br>${rotulo}: ${usaTaxa ? fmtTaxaPermil(valor) : fmtN(valor)}</div>`,
        { sticky: true }
      );
    });
    renderLegenda("legenda-mapa-fila", cortesCat, RAMP_FILA);
    return;
  }
  nota.classList.add("oculto");
  if (abrangencia === "municipio") {
    valorPorMunicipio = (p) => numOuNulo(p[metrica]);
    tituloPorGrupo = (p) => p[CAMPO_MUN];
  } else {
    const todosGrupos = agregarPorAbrangencia(estado.dados.municipiosGeo.features, abrangencia);
    const porNome = {};
    todosGrupos.forEach((g) => { porNome[g.nome] = g; });
    valorPorMunicipio = (p) => {
      const g = porNome[chaveAbrangencia(p, abrangencia)];
      return g ? valorGrupoParaMetrica(g, metrica) : null;
    };
    tituloPorGrupo = (p) => chaveAbrangencia(p, abrangencia);
  }
  const todosValores =
    abrangencia === "municipio"
      ? estado.dados.municipiosGeo.features.map((f) => valorPorMunicipio(f.properties))
      : agregarPorAbrangencia(estado.dados.municipiosGeo.features, abrangencia).map((g) => valorGrupoParaMetrica(g, metrica));
  const cortes = quantis(todosValores, RAMP_FILA.length);

  estado.camadas.fila.eachLayer((layer) => {
    const p = layer.feature.properties;
    const noFiltro = !emFiltro || escopo.has(p[CAMPO_MUN]);
    const valor = valorPorMunicipio(p);
    const cor = noFiltro ? corSequencial(valor, cortes, RAMP_FILA) : "#eef1f4";
    layer.setStyle({ fillColor: cor, fillOpacity: noFiltro ? 0.78 : 0.25, weight: 0.6, color: "#fff" });
    const rotuloMetrica = document.getElementById("mapa-fila-metrica").selectedOptions[0].text;
    layer.bindTooltip(
      `<div class="tooltip-municipio"><b>${tituloPorGrupo(p)}</b><br>${rotuloMetrica}: ${fmtN(valor)}<br>${abrangencia === "municipio" && p[CAMPO_REGIAO] ? p[CAMPO_REGIAO].trim() : ""}</div>`,
      { sticky: true }
    );
  });
  renderLegenda("legenda-mapa-fila", cortes, RAMP_FILA);
}
function renderLegenda(idEl, cortes, paleta) {
  const el = document.getElementById(idEl);
  if (!cortes.length) { el.innerHTML = ""; return; }
  const faixas = [Math.min(...cortes), ...cortes];
  el.innerHTML =
    `<span>${fmtN(faixas[0])}</span>` +
    `<span class="legenda-escala">${paleta.map((c) => `<span style="background:${c}"></span>`).join("")}</span>` +
    `<span>${fmtN(cortes[cortes.length - 1])}+</span>`;
}

// -------------------------------------------------------------------------
// MAPA — população
// -------------------------------------------------------------------------
function montarMapaPopulacao() {
  const mapa = L.map("mapa-pop", { scrollWheelZoom: false }).setView([-29.3, -53.2], 6.4);
  estado.mapas.pop = mapa;
  adicionarCamadaBase(mapa);
  const camada = L.geoJSON(estado.dados.municipiosGeo, {
    style: () => estiloPadrao(),
    onEachFeature: (feature, layer) => {
      layer.on("mouseover", () => layer.setStyle({ weight: 2, color: "#0b2e4f" }));
      layer.on("mouseout", () => camada.resetStyle(layer));
    },
  }).addTo(mapa);
  estado.camadas.pop = camada;
  atualizarCamadaPopulacao();
}
function atualizarCamadaPopulacao() {
  if (!estado.camadas.pop) return;
  const metrica = document.getElementById("mapa-pop-metrica").value;
  const abrangencia = estado.abrangencia;
  const divergente = metrica === "crescimento_23_25_pct";
  const escopo = new Set(municipiosNoFiltro().map((f) => f.properties[CAMPO_MUN]));
  const emFiltro = escopo.size < estado.dados.municipiosGeo.features.length;
  const rotuloMetrica = document.getElementById("mapa-pop-metrica").selectedOptions[0].text;

  // v3: mesmo princípio do mapa de fila — abrangência diferente de
  // município mostra o valor agregado do grupo em cada polígono.
  let valorPorMunicipio, tituloPorGrupo, todosValores;
  if (abrangencia === "municipio") {
    valorPorMunicipio = (p) => numOuNulo(p[metrica]);
    tituloPorGrupo = (p) => p[CAMPO_MUN];
    todosValores = estado.dados.municipiosGeo.features.map((f) => valorPorMunicipio(f.properties));
  } else {
    const todosGrupos = agregarPorAbrangencia(estado.dados.municipiosGeo.features, abrangencia);
    const porNome = {};
    todosGrupos.forEach((g) => { porNome[g.nome] = g; });
    valorPorMunicipio = (p) => {
      const g = porNome[chaveAbrangencia(p, abrangencia)];
      return g ? valorGrupoParaMetrica(g, metrica) : null;
    };
    tituloPorGrupo = (p) => chaveAbrangencia(p, abrangencia);
    todosValores = todosGrupos.map((g) => valorGrupoParaMetrica(g, metrica));
  }
  const maxAbs = Math.max(...todosValores.map((v) => Math.abs(v || 0)));
  const cortes = divergente ? [] : quantis(todosValores, RAMP_POP.length);

  estado.camadas.pop.eachLayer((layer) => {
    const p = layer.feature.properties;
    const v = valorPorMunicipio(p);
    const noFiltro = !emFiltro || escopo.has(p[CAMPO_MUN]);
    const cor = !noFiltro ? "#eef1f4" : divergente ? corDivergente(v, maxAbs, RAMP_DIVERGENTE) : corSequencial(v, cortes, RAMP_POP);
    layer.setStyle({ fillColor: cor, fillOpacity: noFiltro ? 0.78 : 0.25, weight: 0.6, color: "#fff" });
    layer.bindTooltip(
      `<div class="tooltip-municipio"><b>${tituloPorGrupo(p)}</b><br>${rotuloMetrica}: ${metrica === "crescimento_23_25_pct" ? fmtPct(v) : fmtN(v)}<br>${abrangencia === "municipio" && p[CAMPO_REGIAO] ? p[CAMPO_REGIAO].trim() : ""}</div>`,
      { sticky: true }
    );
  });
  if (divergente) {
    document.getElementById("legenda-mapa-pop").innerHTML =
      `<span>${fmtPct(-maxAbs)}</span><span class="legenda-escala">${RAMP_DIVERGENTE.map((c) => `<span style="background:${c}"></span>`).join("")}</span><span>${fmtPct(maxAbs)}</span>`;
  } else {
    renderLegenda("legenda-mapa-pop", cortes, RAMP_POP);
  }
}

// -------------------------------------------------------------------------
// tabelas genéricas (ordenáveis)
// -------------------------------------------------------------------------
function renderTabelaGenerica(idTabela, linhas, colunas) {
  const tabela = document.getElementById(idTabela);
  const tbody = tabela.querySelector("tbody");
  const ordAtual = estado.ordenacao[idTabela] || { col: colunas[colunas.length - 1].chave, dir: -1 };
  estado.ordenacao[idTabela] = ordAtual;

  const linhasOrdenadas = [...linhas].sort((a, b) => {
    const va = a[ordAtual.col], vb = b[ordAtual.col];
    if (typeof va === "string") return va.localeCompare(vb, "pt-BR") * ordAtual.dir;
    return ((va ?? -Infinity) - (vb ?? -Infinity)) * ordAtual.dir;
  });

  if (!linhasOrdenadas.length) {
    tbody.innerHTML = `<tr><td colspan="${colunas.length}" class="aviso-vazio">Sem dados para este filtro</td></tr>`;
  } else {
    tbody.innerHTML = linhasOrdenadas
      .slice(0, 30)
      .map((r) => `<tr>${colunas.map((c) => `<td>${c.fmt ? c.fmt(r[c.chave]) : r[c.chave]}</td>`).join("")}</tr>`)
      .join("");
  }

  tabela.querySelectorAll("th[data-col]").forEach((th) => {
    th.onclick = () => {
      const col = th.dataset.col;
      const chaveReal = colunas.find((c) => c.rotuloCol === col)?.chave || col;
      if (ordAtual.col === chaveReal) ordAtual.dir *= -1;
      else { ordAtual.col = chaveReal; ordAtual.dir = -1; }
      renderTabelaGenerica(idTabela, linhas, colunas);
    };
  });
}

function renderTabelaRankingMunicipios() {
  const cat = estado.categoria;
  let linhas;
  if (cat) {
    // v8: só a fila da especialidade/sub escolhida (60+ não existe por categoria)
    linhas = agregarCategoriaPorAbrangencia(municipiosNoFiltro(), estado.abrangencia, cat)
      .filter((g) => g.fila > 0)
      .map((g) => ({ nome: g.nome, total: g.fila, p60: null, taxa: g.taxa }));
  } else {
    linhas = agregarPorAbrangencia(municipiosNoFiltro(), estado.abrangencia).map((g) => ({
      nome: g.nome,
      total: g.filaGeral,
      p60: g.fila60,
      taxa: g.filaGeralPor1000,
    }));
  }
  const titulo = document.getElementById("ranking-mun-titulo");
  if (titulo) titulo.textContent = cat
    ? `Maiores filas de ${cat.nome} por ${ROTULOS_ABRANGENCIA[estado.abrangencia]}`
    : `Maiores filas por ${ROTULOS_ABRANGENCIA[estado.abrangencia]}`;
  const sub = document.getElementById("ranking-mun-sub");
  if (sub && cat) sub.textContent = `${rotuloFiltroAtual()} · ${ROTULO_CATEGORIA[cat.tipo]}: ${cat.nome} · 60+ não existe por especialidade na fonte (—)`;
  renderTabelaGenerica("tabela-ranking-municipios", linhas, [
    { chave: "nome", rotuloCol: "nome" },
    { chave: "total", rotuloCol: "total", fmt: fmtN },
    { chave: "p60", rotuloCol: "p60", fmt: fmtN },
    { chave: "taxa", rotuloCol: "taxa", fmt: (v) => (v == null ? "—" : fmtN(v, 2)) },
  ]);
}

function renderTabelaRankingCrescimento() {
  const grupos = agregarPorAbrangencia(municipiosNoFiltro(), estado.abrangencia);
  const linhas = grupos.map((g) => ({
    nome: g.nome,
    pop: g.pop2025,
    cresc: g.crescimentoPct,
  }));
  const titulo = document.getElementById("ranking-cresc-titulo");
  if (titulo) {
    titulo.textContent =
      estado.abrangencia === "municipio"
        ? "Municípios — maior variação populacional"
        : `${ROTULOS_ABRANGENCIA[estado.abrangencia]} — maior variação populacional`;
  }
  renderTabelaGenerica("tabela-ranking-crescimento", linhas, [
    { chave: "nome", rotuloCol: "nome" },
    { chave: "pop", rotuloCol: "pop", fmt: fmtN },
    { chave: "cresc", rotuloCol: "cresc", fmt: fmtPct },
  ]);
}

function montarSeletorTempoMediano() {
  // v3: usuário escolhe entre as sub especialidades que realmente existem
  // nos dados — sem digitar texto livre (evita nome errado/typo).
  const sel = document.getElementById("sel-tempo-mediano");
  const nomes = [...new Set(estado.dados.tempoMediano.map((r) => r.sub_especialidade))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  nomes.forEach((nome) => sel.append(new Option(nome, nome)));
}
function renderTabelaTempoMediano() {
  const selecionada = document.getElementById("sel-tempo-mediano").value;
  const linhas = estado.dados.tempoMediano
    .filter((r) => !selecionada || r.sub_especialidade === selecionada)
    .map((r) => ({
      nome: r.sub_especialidade,
      geral: numOuNulo(r["Tempo Mediano na Lista de Espera Geral (dias)"]),
      p60: numOuNulo(r["Tempo Mediano na Lista de Espera 60+ (dias)"]),
      indisponivel: r.status === "falhou",
    }));
  const tabela = document.getElementById("tabela-tempo-mediano");
  const ord = estado.ordenacao["tabela-tempo-mediano"] || { col: "geral", dir: -1 };
  estado.ordenacao["tabela-tempo-mediano"] = ord;
  const ordenado = [...linhas].sort((a, b) => {
    const va = a[ord.col], vb = b[ord.col];
    if (typeof va === "string") return va.localeCompare(vb, "pt-BR") * ord.dir;
    return ((va ?? -Infinity) - (vb ?? -Infinity)) * ord.dir;
  });
  const tbody = tabela.querySelector("tbody");
  tbody.innerHTML = ordenado.length
    ? ordenado.map((r) => r.indisponivel
        ? `<tr><td>${r.nome}</td><td colspan="2" class="celula-indisponivel">não disponível no painel da SES (ver "Sobre os dados")</td></tr>`
        : `<tr><td>${r.nome}</td><td>${fmtN(r.geral)}</td><td>${fmtN(r.p60)}</td></tr>`).join("")
    : `<tr><td colspan="3" class="aviso-vazio">Nenhuma sub especialidade encontrada</td></tr>`;
  tabela.querySelectorAll("th[data-col]").forEach((th) => {
    th.onclick = () => {
      const mapaCol = { nome: "nome", geral: "geral", p60: "p60" };
      const col = mapaCol[th.dataset.col];
      if (ord.col === col) ord.dir *= -1; else { ord.col = col; ord.dir = -1; }
      renderTabelaTempoMediano();
    };
  });
}

// -------------------------------------------------------------------------
// gráficos — rankings por especialidade / sub especialidade
// -------------------------------------------------------------------------
function agregarRanking(dicionario, campoCategoria) {
  // v2: não corta mais em top N — devolve TODAS as categorias com total > 0,
  // ordenadas do maior para o menor. O painel usa scroll pra mostrar tudo.
  const escopo = municipiosNoFiltro().map((f) => f.properties[CAMPO_MUN]);
  const soma = {};
  escopo.forEach((mun) => {
    (dicionario[mun] || []).forEach((item) => {
      const cat = item[campoCategoria];
      soma[cat] = (soma[cat] || 0) + (numOuNulo(item.Total_Fila) || 0);
    });
  });
  return Object.entries(soma)
    .filter(([, total]) => total > 0)
    .sort((a, b) => b[1] - a[1]);
}
function graficoBarraHorizontal(idCanvas, pares, cor, tipoCategoria) {
  const canvas = document.getElementById(idCanvas);
  // altura dinâmica: uma barra legível por categoria, com um mínimo pra não
  // ficar minúsculo quando há poucas categorias no filtro atual.
  const altura = Math.max(ALTURA_MIN_GRAFICO, pares.length * ALTURA_POR_BARRA);
  canvas.parentElement.style.height = `${altura}px`;
  if (estado.graficos[idCanvas]) estado.graficos[idCanvas].destroy();
  estado.graficos[idCanvas] = new Chart(canvas, {
    type: "bar",
    data: {
      labels: pares.map((p) => p[0]),
      datasets: [{
        label: "Total na fila",
        data: pares.map((p) => p[1]),
        // v8: com uma categoria escolhida neste gráfico, ela fica com a cor cheia e as outras esmaecidas
        backgroundColor: pares.map((p) => {
          const c = estado.categoria;
          if (!tipoCategoria || !c || c.tipo !== tipoCategoria) return cor;
          return p[0] === c.nome ? cor : `${cor}40`;
        }),
        borderRadius: 4,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      // v8: clicar numa barra (ou no nome dela) escolhe a categoria
      onClick: tipoCategoria ? (evt, elementos, chart) => {
        let idx = elementos.length ? elementos[0].index : null;
        if (idx === null) {
          const y = chart.scales.y;
          const pos = Chart.helpers.getRelativePosition(evt, chart);
          if (pos.x < chart.chartArea.left) idx = y.getValueForPixel(pos.y);
        }
        if (idx === null || idx === undefined || !pares[idx]) return;
        const nome = pares[idx][0];
        // fora do ciclo do evento: definirCategoria redesenha (destrói) este mesmo gráfico
        setTimeout(() => definirCategoria({ tipo: tipoCategoria, nome }), 0);
      } : undefined,
      onHover: tipoCategoria ? (evt, elementos) => {
        evt.native.target.style.cursor = elementos.length ? "pointer" : "default";
      } : undefined,
      plugins: { legend: { display: false }, tooltip: { callbacks: {
        label: (c) => ` ${fmtN(c.raw)}`,
        footer: () => (tipoCategoria ? "clique para filtrar o painel" : ""),
      } } },
      scales: {
        x: { ticks: { callback: (v) => fmtN(v) } },
        y: { ticks: { autoSkip: false, font: { size: 11 } } },
      },
    },
  });
}
function renderGraficoRankEspecialidade() {
  const pares = agregarRanking(estado.dados.rankEsp, "EspecialidadeMae");
  graficoBarraHorizontal("grafico-rank-especialidade", pares, "#134e79", "esp");
}
function renderGraficoRankSubespecialidade() {
  const pares = agregarRanking(estado.dados.rankSub, "SubEspecialidade");
  graficoBarraHorizontal("grafico-rank-subespecialidade", pares, "#e07b28", "sub");
}

// -------------------------------------------------------------------------
// gráficos — séries históricas (estaduais, não filtram por município)
// -------------------------------------------------------------------------
function montarSeletorHistorico() {
  const categorias = [...new Set(estado.dados.histEsp.map((r) => r.EspecialidadeMae))].sort();
  const sel = document.getElementById("hist-especialidade");
  categorias.forEach((c) => sel.append(new Option(c, c)));
  if (categorias.includes("OFTALMOLOGIA")) sel.value = "OFTALMOLOGIA";
  renderGraficoHistoricoEspecialidade();
  renderGraficoHistoricoCentral();
}
function renderGraficoHistoricoEspecialidade() {
  // v8: avisa quando a escolha veio de um clique (ou quando é sub especialidade, que não tem série)
  const nota = document.getElementById("nota-hist-categoria");
  const cat = estado.categoria;
  if (nota) {
    if (cat && cat.tipo === "sub") {
      nota.textContent = `A sub especialidade ${cat.nome} não tem série histórica no painel da SES (só existe por especialidade mãe). A série abaixo continua na especialidade escolhida na lista.`;
      nota.classList.remove("oculto");
    } else if (cat && cat.tipo === "esp" && document.getElementById("hist-especialidade").value === cat.nome) {
      nota.textContent = `Série de ${cat.nome}, escolhida clicando no ranking.`;
      nota.classList.remove("oculto");
    } else nota.classList.add("oculto");
  }
  const categoria = document.getElementById("hist-especialidade").value;
  const linhas = estado.dados.histEsp
    .filter((r) => r.EspecialidadeMae === categoria)
    .sort((a, b) => ordenarMesAno(a["Mes Ano Abrev"], b["Mes Ano Abrev"]));
  const labels = linhas.map((r) => r["Mes Ano Abrev"]);
  const valores = linhas.map((r) => numOuNulo(r["Fila Top 6 Especialidades_FiltroPeriodo"]));
  const tendencia = mediaMovel(valores, 3);

  const ctx = document.getElementById("grafico-historico-especialidade");
  if (estado.graficos.histEsp) estado.graficos.histEsp.destroy();
  estado.graficos.histEsp = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: categoria, data: valores, borderColor: "#134e79", backgroundColor: "#134e7922", fill: true, tension: 0.25, pointRadius: 2 },
        { label: "Tendência (média móvel 3m)", data: tendencia, borderColor: "#e07b28", borderDash: [6, 4], pointRadius: 0, tension: 0.25 },
      ],
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: { tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtN(c.raw)}` } } },
      scales: { x: { ticks: { maxRotation: 60, minRotation: 60 } }, y: { ticks: { callback: (v) => fmtN(v) } } },
    },
  });
}
function renderGraficoHistoricoCentral() {
  const linhas = [...estado.dados.histCentral].sort((a, b) => ordenarMesAno(a["Mes Ano Abrev"], b["Mes Ano Abrev"]));
  const labels = linhas.map((r) => r["Mes Ano Abrev"]);
  const ctx = document.getElementById("grafico-historico-central");
  if (estado.graficos.histCentral) estado.graficos.histCentral.destroy();
  estado.graficos.histCentral = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Total", data: linhas.map((r) => numOuNulo(r["Total Fila de Espera"])), borderColor: "#1c2530", borderWidth: 3, tension: 0.25, pointRadius: 2 },
        { label: "Estadual", data: linhas.map((r) => numOuNulo(r["Total Estadual"])), borderColor: PALETA[0], tension: 0.25, pointRadius: 2 },
        { label: "Municipal", data: linhas.map((r) => numOuNulo(r["Total Municipal"])), borderColor: PALETA[1], tension: 0.25, pointRadius: 2 },
        { label: "Regional", data: linhas.map((r) => numOuNulo(r["Total Regional"])), borderColor: PALETA[2], tension: 0.25, pointRadius: 2 },
      ],
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      plugins: { tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtN(c.raw)}` } } },
      scales: { x: { ticks: { maxRotation: 60, minRotation: 60 } }, y: { ticks: { callback: (v) => fmtN(v) } } },
    },
  });
}

// -------------------------------------------------------------------------
// POPULAÇÃO — KPIs e gráficos
// -------------------------------------------------------------------------
function renderKpisPopulacao() {
  const feats = municipiosNoFiltro();
  const p23 = feats.reduce((s, f) => s + (numOuNulo(f.properties.pop_2023) || 0), 0);
  const p25 = feats.reduce((s, f) => s + (numOuNulo(f.properties.pop_2025) || 0), 0);
  const area = feats.reduce((s, f) => s + (numOuNulo(f.properties.AREA_KM2) || 0), 0);
  document.getElementById("kpi-pop-2025").textContent = fmtN(p25);
  document.getElementById("kpi-pop-2025-nota").textContent = rotuloFiltroAtual();
  document.getElementById("kpi-pop-cresc").textContent = p23 ? fmtPct(((p25 - p23) / p23) * 100) : "—";
  document.getElementById("kpi-pop-densidade").textContent = area ? fmtN(p25 / area, 1) : "—";
  document.getElementById("kpi-pop-area").textContent = fmtN(area);
}

// v6: macrorregião / CRS / região. CRS vem de populacao_por_crs.json (preparar v3);
// se o arquivo não existir, é montado no navegador a partir do geojson.
function dadosAgrupamento(agrup) {
  if (agrup === "macrorregiao") return { dados: estado.dados.popMacro, campo: CAMPO_MACRO };
  if (agrup === "crs") {
    if (estado.dados.popCrs) return { dados: estado.dados.popCrs, campo: "nome" };
    const g = agregarPorAbrangencia(estado.dados.municipiosGeo.features, "crs")
      .map((x) => ({ nome: x.nome, pop_2023: x.pop2023, pop_2024: x.pop2024, pop_2025: x.pop2025 }));
    return { dados: g, campo: "nome" };
  }
  return { dados: estado.dados.popRegiao, campo: CAMPO_REGIAO };
}

function renderGraficoPopRegiao() {
  const agrup = document.getElementById("pop-agrupamento").value;
  const { dados, campo } = dadosAgrupamento(agrup);
  const ordenado = [...dados].sort((a, b) => b.pop_2025 - a.pop_2025);
  const selecionado = agrup === "macrorregiao" ? estado.filtros.macrorregiao : agrup === "regiao" ? estado.filtros.regiao : "";

  const ctx = document.getElementById("grafico-pop-regiao");
  if (estado.graficos.popRegiao) estado.graficos.popRegiao.destroy();
  estado.graficos.popRegiao = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ordenado.map((r) => (r[campo] || "").trim()),
      datasets: [{
        label: "População 2025",
        data: ordenado.map((r) => r.pop_2025),
        backgroundColor: ordenado.map((r) => (selecionado && r[campo] === selecionado ? "#e07b28" : "#5fa8d3")),
        borderRadius: 4,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${fmtN(c.raw)} hab.` } } },
      scales: {
        x: { ticks: { callback: (v) => fmtN(v) } },
        y: { ticks: { autoSkip: false, font: { size: 11 } } },
      },
    },
  });
}

function renderGraficoPopEvolucao() {
  const dados = estado.dados.popMacro;
  const labels = ["2023", "2024", "2025"];
  const totalRS = [0, 0, 0];
  const datasets = dados.map((r, i) => {
    totalRS[0] += r.pop_2023; totalRS[1] += r.pop_2024; totalRS[2] += r.pop_2025;
    return {
      label: r[CAMPO_MACRO],
      data: [r.pop_2023, r.pop_2024, r.pop_2025],
      borderColor: PALETA[i % PALETA.length],
      backgroundColor: "transparent",
      tension: 0.2,
      pointRadius: 3,
    };
  });
  datasets.push({
    label: "Total RS (tendência)",
    data: totalRS,
    borderColor: "#1c2530",
    borderDash: [6, 4],
    pointRadius: 0,
    yAxisID: "yTotal",
  });

  const ctx = document.getElementById("grafico-pop-evolucao");
  if (estado.graficos.popEvolucao) estado.graficos.popEvolucao.destroy();
  estado.graficos.popEvolucao = new Chart(ctx, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtN(c.raw)}` } } },
      scales: {
        y: { ticks: { callback: (v) => fmtN(v) } },
        yTotal: { position: "right", ticks: { callback: (v) => fmtN(v) }, grid: { drawOnChartArea: false } },
      },
    },
  });
}

// Taxa de crescimento populacional por 1.000 habitantes (‰), por período,
// agregável por região ou macrorregião de saúde. Calculada a partir da
// própria população de cada nível (já soma os municípios do grupo).
function calcularTaxasPermil(lista, campo) {
  return lista
    .map((r) => {
      const t2324 = r.pop_2023 ? ((r.pop_2024 - r.pop_2023) / r.pop_2023) * 1000 : null;
      const t2425 = r.pop_2024 ? ((r.pop_2025 - r.pop_2024) / r.pop_2024) * 1000 : null;
      return { nome: (r[campo] || "").trim(), t2324, t2425 };
    })
    .sort((a, b) => (b.t2425 ?? -Infinity) - (a.t2425 ?? -Infinity));
}
function renderGraficoTaxaCrescimento() {
  const agrup = document.getElementById("taxa-agrupamento").value;
  const { dados, campo } = dadosAgrupamento(agrup);
  const linhas = calcularTaxasPermil(dados, campo);

  const canvas = document.getElementById("grafico-taxa-crescimento");
  const altura = Math.max(ALTURA_MIN_GRAFICO, linhas.length * ALTURA_POR_BARRA);
  canvas.parentElement.style.height = `${altura}px`;

  if (estado.graficos.taxaCrescimento) estado.graficos.taxaCrescimento.destroy();
  estado.graficos.taxaCrescimento = new Chart(canvas, {
    type: "bar",
    data: {
      labels: linhas.map((r) => r.nome),
      datasets: [
        { label: "2023→2024", data: linhas.map((r) => r.t2324), backgroundColor: "#5fa8d3", borderRadius: 4 },
        { label: "2024→2025", data: linhas.map((r) => r.t2425), backgroundColor: "#134e79", borderRadius: 4 },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${fmtPermil(c.raw)}` } } },
      scales: {
        x: { ticks: { callback: (v) => fmtPermil(v, 0) } },
        y: { ticks: { autoSkip: false, font: { size: 11 } } },
      },
    },
  });
}

// -------------------------------------------------------------------------
// v5 — TAXA DA FILA (fila / população), pedido separado da taxa de
// crescimento populacional acima: aqui o numerador é sempre a fila de
// espera, nunca a população. Vive na aba População por pedido da Marta,
// mas mede outra coisa. Duas visões:
//   1) série histórica ESTADUAL 2023/2024/2025, por especialidade —
//      snapshot de dezembro de cada ano ÷ população daquele ano.
//   2) parâmetro ATUAL (fila 2026 ÷ pop 2025), por abrangência
//      (município/região/macrorregião/estado), também por especialidade —
//      reaproveita o filtro e o seletor de abrangência já existentes.
// -------------------------------------------------------------------------
function montarSeletoresTaxaFila() {
  const especialidades = [...new Set(estado.dados.histEsp.map((r) => r.EspecialidadeMae))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, "pt-BR"));
  ["sel-taxa-fila-historico", "sel-taxa-fila-mapa", "sel-taxa-fila-abrangencia"].forEach((id) => {
    const sel = document.getElementById(id);
    sel.append(new Option("Todas as especialidades", ""));
    especialidades.forEach((nome) => sel.append(new Option(nome, nome)));
  });
}

// snapshot de dezembro de cada ano (2023/2024/2025) para o RS inteiro.
// "Todas as especialidades" usa o Total já validado de historico_central_
// regulacao.json (evita somar 74 categorias e arriscar dupla contagem);
// uma especialidade específica usa o próprio histórico por especialidade.
function calcularTaxaFilaHistoricoEstado(especialidade) {
  // v6: usa a taxa pronta do preparar v3 (taxa_fila_estado_anual.json); se o
  // arquivo não existir (dados/ antigos), calcula aqui com a MESMA regra:
  // 1º mês da série zerado na fonte => "sem dado" (null), nunca 0.
  const chave = especialidade || "Todas as especialidades";
  const pronta = estado.dados.taxaAnual && estado.dados.taxaAnual[chave];
  if (pronta) {
    return pronta.map((p) => ({
      ano: p.ano, mes: p.mes_referencia, fila: p.fila, pop: p.pop,
      taxa: p.taxa_por_1000, status: p.status, motivo: p.motivo,
    }));
  }
  const anos = [2023, 2024, 2025];
  const pop = { 2023: 0, 2024: 0, 2025: 0 };
  estado.dados.municipiosGeo.features.forEach((f) => {
    anos.forEach((a) => { pop[a] += numOuNulo(f.properties[`pop_${a}`]) || 0; });
  });
  const serie = especialidade
    ? estado.dados.histEsp.filter((r) => r.EspecialidadeMae === especialidade)
        .map((r) => ({ mes: r["Mes Ano Abrev"], v: numOuNulo(r["Fila Top 6 Especialidades_FiltroPeriodo"]) }))
    : estado.dados.histCentral.map((r) => ({ mes: r["Mes Ano Abrev"], v: numOuNulo(r["Total Fila de Espera"]) }));
  const primeiroMes = serie.length ? [...serie].sort((a, b) => ordenarMesAno(a.mes, b.mes))[0].mes : null;
  return anos.map((ano) => {
    const mes = `dez/${ano}`;
    const reg = serie.find((r) => r.mes === mes);
    if (!reg) return { ano, mes, fila: null, pop: pop[ano], taxa: null, status: "sem_dado", motivo: `${mes} fora da janela de 36 meses da fonte` };
    if (mes === primeiroMes && !reg.v)
      return { ano, mes, fila: null, pop: pop[ano], taxa: null, status: "sem_dado", motivo: `${mes} é o 1º mês da série e a fonte o entrega zerado` };
    return { ano, mes, fila: reg.v, pop: pop[ano], taxa: pop[ano] ? Math.round((reg.v / pop[ano]) * 1000 * 100) / 100 : null, status: "ok", motivo: "" };
  });
}

function renderGraficoTaxaFilaHistorico() {
  const especialidade = document.getElementById("sel-taxa-fila-historico").value;
  const pontos = calcularTaxaFilaHistoricoEstado(especialidade);
  const ctx = document.getElementById("grafico-taxa-fila-historico");
  if (estado.graficos["grafico-taxa-fila-historico"]) estado.graficos["grafico-taxa-fila-historico"].destroy();
  estado.graficos["grafico-taxa-fila-historico"] = new Chart(ctx, {
    type: "bar",
    data: {
      labels: pontos.map((p) => (p.status === "sem_dado" ? [String(p.ano), "(sem dado)"] : String(p.ano))),
      datasets: [{
        label: especialidade || "Todas as especialidades",
        data: pontos.map((p) => p.taxa),
        backgroundColor: "#134e79",
        borderRadius: 4,
        maxBarThickness: 90,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: (c) => ` ${fmtTaxaPermil(c.raw)} (fila ${fmtN(pontos[c.dataIndex].fila)} ÷ pop. ${fmtN(pontos[c.dataIndex].pop)})` } },
      },
      scales: { y: { beginAtZero: true, ticks: { callback: (v) => fmtTaxaPermil(v, 0) } } },
    },
  });
  // tabela ao lado
  document.querySelector("#tabela-taxa-fila-historico tbody").innerHTML = pontos.map((p) =>
    `<tr><td>${p.ano}</td><td>${p.status === "sem_dado" ? '<span class="celula-indisponivel">sem dado</span>' : fmtN(p.fila)}</td><td>${fmtN(p.pop)}</td><td>${p.status === "sem_dado" ? '<span class="celula-indisponivel">sem dado</span>' : fmtTaxaPermil(p.taxa)}</td></tr>`
  ).join("");
  const semDado = pontos.filter((p) => p.status === "sem_dado");
  document.getElementById("nota-taxa-fila-historico").textContent = semDado.length
    ? `Sem dado: ${semDado.map((p) => `${p.ano} — ${p.motivo}`).join("; ")}.`
    : "";
}

// agrega fila-de-uma-especialidade (ou o total geral, se especialidade for
// "") por abrangência, e divide pela população 2025 do mesmo grupo -- soma
// primeiro, divide depois, nunca a média das taxas municipais.
function agregarTaxaFilaPorEspecialidade(feats, abrangencia, especialidade) {
  if (!especialidade) {
    return agregarPorAbrangencia(feats, abrangencia).map((g) => ({
      nome: g.nome,
      fila: g.filaGeral,
      pop2025: g.pop2025,
      taxa: g.filaGeralPor1000,
    }));
  }
  const grupos = {};
  feats.forEach((f) => {
    const p = f.properties;
    const chave = chaveAbrangencia(p, abrangencia);
    if (!chave) return;
    if (!grupos[chave]) grupos[chave] = { nome: chave, fila: 0, pop2025: 0 };
    const registros = estado.dados.rankEsp[p[CAMPO_MUN]] || [];
    const item = registros.find((r) => r.EspecialidadeMae === especialidade);
    grupos[chave].fila += item ? numOuNulo(item.Total_Fila) || 0 : 0;
    grupos[chave].pop2025 += numOuNulo(p.pop_2025) || 0;
  });
  return Object.values(grupos).map((g) => ({
    ...g,
    taxa: g.pop2025 ? Math.round((g.fila / g.pop2025) * 1000 * 100) / 100 : null,
  }));
}

function montarMapaTaxaFila() {
  const mapa = L.map("mapa-taxa-fila", { scrollWheelZoom: false }).setView([-29.3, -53.2], 6.4);
  estado.mapas.taxaFila = mapa;
  adicionarCamadaBase(mapa);
  const camada = L.geoJSON(estado.dados.municipiosGeo, {
    style: () => estiloPadrao(),
    onEachFeature: (feature, layer) => {
      layer.on("mouseover", () => layer.setStyle({ weight: 2, color: "#0b2e4f" }));
      layer.on("mouseout", () => camada.resetStyle(layer));
    },
  }).addTo(mapa);
  estado.camadas.taxaFila = camada;
  atualizarCamadaTaxaFila();
}
function atualizarCamadaTaxaFila() {
  if (!estado.camadas.taxaFila) return;
  const especialidade = document.getElementById("sel-taxa-fila-mapa").value;
  const abrangencia = estado.abrangencia;
  const escopo = new Set(municipiosNoFiltro().map((f) => f.properties[CAMPO_MUN]));
  const emFiltro = escopo.size < estado.dados.municipiosGeo.features.length;

  const todosGrupos = agregarTaxaFilaPorEspecialidade(estado.dados.municipiosGeo.features, abrangencia, especialidade);
  const porNome = {};
  todosGrupos.forEach((g) => { porNome[g.nome] = g; });
  const cortes = quantis(todosGrupos.map((g) => g.taxa), RAMP_FILA.length);
  const rotuloEspecialidade = especialidade || "todas as especialidades";

  estado.camadas.taxaFila.eachLayer((layer) => {
    const p = layer.feature.properties;
    const chave = chaveAbrangencia(p, abrangencia);
    const g = porNome[chave];
    const valor = g ? g.taxa : null;
    const noFiltro = !emFiltro || escopo.has(p[CAMPO_MUN]);
    const cor = noFiltro ? corSequencial(valor, cortes, RAMP_FILA) : "#eef1f4";
    layer.setStyle({ fillColor: cor, fillOpacity: noFiltro ? 0.78 : 0.25, weight: 0.6, color: "#fff" });
    layer.bindTooltip(
      `<div class="tooltip-municipio"><b>${chave}</b><br>Taxa da fila (${rotuloEspecialidade}): ${fmtTaxaPermil(valor)}</div>`,
      { sticky: true }
    );
  });
  renderLegenda("legenda-mapa-taxa-fila", cortes, RAMP_FILA);
}

function renderGraficoTaxaFilaAbrangencia() {
  const especialidade = document.getElementById("sel-taxa-fila-abrangencia").value;
  const grupos = agregarTaxaFilaPorEspecialidade(municipiosNoFiltro(), estado.abrangencia, especialidade);
  const pares = grupos
    .filter((g) => g.taxa != null)
    .sort((a, b) => b.taxa - a.taxa)
    .map((g) => [g.nome, g.taxa]);

  const titulo = document.getElementById("ranking-taxa-fila-titulo");
  if (titulo) titulo.textContent = `Taxa da fila por 1.000 hab — por ${ROTULOS_ABRANGENCIA[estado.abrangencia]}`;

  const canvas = document.getElementById("grafico-taxa-fila-abrangencia");
  const altura = Math.max(ALTURA_MIN_GRAFICO, pares.length * ALTURA_POR_BARRA);
  canvas.parentElement.style.height = `${altura}px`;
  if (estado.graficos["grafico-taxa-fila-abrangencia"]) estado.graficos["grafico-taxa-fila-abrangencia"].destroy();
  estado.graficos["grafico-taxa-fila-abrangencia"] = new Chart(canvas, {
    type: "bar",
    data: {
      labels: pares.map((p) => p[0]),
      datasets: [{ label: "Taxa por 1.000 hab", data: pares.map((p) => p[1]), backgroundColor: "#8b5cf6", borderRadius: 4 }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => ` ${fmtTaxaPermil(c.raw)}` } } },
      scales: {
        x: { ticks: { callback: (v) => fmtTaxaPermil(v, 0) } },
        y: { ticks: { autoSkip: false, font: { size: 11 } } },
      },
    },
  });
  renderTabelaTaxaFila();
}

// -------------------------------------------------------------------------
// v6 — tabela no formato da SES (nome · região · população · fila · taxa)
// -------------------------------------------------------------------------
function linhasTabelaTaxaFila() {
  const especialidade = document.getElementById("sel-taxa-fila-abrangencia").value;
  const abr = estado.abrangencia;
  const feats = municipiosNoFiltro();
  const grupos = agregarTaxaFilaPorEspecialidade(feats, abr, especialidade);
  // região/macro de cada grupo (para município e CRS a região/macro vem do 1º município do grupo)
  const contexto = {};
  feats.forEach((f) => {
    const p = f.properties;
    const ch = chaveAbrangencia(p, abr);
    if (!contexto[ch]) contexto[ch] = { regiao: (p[CAMPO_REGIAO] || "").trim(), macro: p[CAMPO_MACRO] || "", crs: rotuloCrs(p.CRS), n: 0 };
    contexto[ch].n += 1;
  });
  return grupos.map((g) => ({
    nome: g.nome,
    regiao: contexto[g.nome]?.regiao || "",
    crs: contexto[g.nome]?.crs || "",
    macro: contexto[g.nome]?.macro || "",
    n: contexto[g.nome]?.n || 0,
    pop: g.pop2025,
    fila: g.fila,
    taxa: g.taxa,
  }));
}
function colunasTabelaTaxaFila() {
  const abr = estado.abrangencia;
  const cols = [{ chave: "nome", rotulo: ROTULOS_ABRANGENCIA[abr] }];
  if (abr === "municipio") cols.push({ chave: "regiao", rotulo: "Região de Saúde" }, { chave: "crs", rotulo: "CRS" });
  if (abr === "regiao" || abr === "crs") cols.push({ chave: "macro", rotulo: "Macrorregião" });
  if (abr !== "municipio") cols.push({ chave: "n", rotulo: "Municípios", fmt: fmtN });
  cols.push(
    { chave: "pop", rotulo: "População 2025", fmt: fmtN },
    { chave: "fila", rotulo: "Fila", fmt: fmtN },
    { chave: "taxa", rotulo: "Taxa por 1.000 hab", fmt: (v) => (v == null ? "—" : fmtN(v, 1)) },
  );
  return cols;
}
function renderTabelaTaxaFila() {
  const tabela = document.getElementById("tabela-taxa-fila");
  if (!tabela) return;
  const especialidade = document.getElementById("sel-taxa-fila-abrangencia").value;
  const cols = colunasTabelaTaxaFila();
  const linhas = linhasTabelaTaxaFila();
  document.getElementById("tabela-taxa-fila-titulo").textContent =
    `Tabela — taxa da fila por 1.000 hab, por ${ROTULOS_ABRANGENCIA[estado.abrangencia]}`;
  document.getElementById("tabela-taxa-fila-sub").textContent =
    `${especialidade || "Todas as especialidades"} · fila atual (${estado.dados.meta.data_extracao_fila || "—"}) ÷ população 2025 × 1.000 · ${rotuloFiltroAtual()} · clique no cabeçalho para ordenar`;

  const id = "tabela-taxa-fila";
  let ord = estado.ordenacao[id];
  if (!ord || !cols.some((c) => c.chave === ord.col)) ord = { col: "taxa", dir: -1 };
  estado.ordenacao[id] = ord;
  const ordenadas = [...linhas].sort((a, b) => {
    const va = a[ord.col], vb = b[ord.col];
    if (typeof va === "string") return va.localeCompare(vb, "pt-BR") * ord.dir;
    return ((va ?? -Infinity) - (vb ?? -Infinity)) * ord.dir;
  });
  const cab = document.getElementById("tabela-taxa-fila-cab");
  cab.innerHTML = cols.map((c) => `<th data-col="${c.chave}">${c.rotulo}${ord.col === c.chave ? (ord.dir < 0 ? " ▾" : " ▴") : ""}</th>`).join("");
  cab.querySelectorAll("th").forEach((th) => {
    th.onclick = () => {
      const col = th.dataset.col;
      if (ord.col === col) ord.dir *= -1; else { ord.col = col; ord.dir = typeof linhas[0]?.[col] === "string" ? 1 : -1; }
      renderTabelaTaxaFila();
    };
  });
  tabela.querySelector("tbody").innerHTML = ordenadas.length
    ? ordenadas.map((r) => `<tr>${cols.map((c) => `<td>${c.fmt ? c.fmt(r[c.chave]) : (r[c.chave] ?? "")}</td>`).join("")}</tr>`).join("")
    : `<tr><td colspan="${cols.length}" class="aviso-vazio">Sem dados para este filtro</td></tr>`;
}
function baixarCsvTaxaFila() {
  const cols = colunasTabelaTaxaFila();
  const linhas = linhasTabelaTaxaFila().sort((a, b) => (b.taxa ?? -Infinity) - (a.taxa ?? -Infinity));
  const especialidade = document.getElementById("sel-taxa-fila-abrangencia").value || "Todas as especialidades";
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const num = (v, casas) => (v == null ? "" : Number(v).toFixed(casas).replace(".", ","));
  const cabecalho = cols.map((c) => esc(c.rotulo)).join(";");
  const corpo = linhas.map((r) => cols.map((c) => {
    const v = r[c.chave];
    if (c.chave === "taxa") return num(v, 2);
    return typeof v === "number" ? String(v) : esc(v);
  }).join(";")).join("\n");
  const topo = `# Taxa da fila por 1.000 hab · ${especialidade} · ${rotuloFiltroAtual()} · fila extraída em ${estado.dados.meta.data_extracao_fila || ""} · população 2025`;
  const blob = new Blob(["\ufeff" + topo + "\n" + cabecalho + "\n" + corpo], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const nomeEsp = especialidade.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w]+/g, "_");
  a.download = `taxa_fila_${estado.abrangencia}_${nomeEsp}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// -------------------------------------------------------------------------
// gráficos — expandir (modal) e baixar como PNG
// -------------------------------------------------------------------------
function montarFerramentasGrafico() {
  document.querySelectorAll(".btn-expandir-grafico").forEach((btn) => {
    const wrap = btn.closest(".ferramentas-grafico");
    btn.addEventListener("click", () => expandirGrafico(wrap.dataset.grafico, wrap.dataset.titulo));
  });
  document.querySelectorAll(".btn-baixar-grafico").forEach((btn) => {
    const wrap = btn.closest(".ferramentas-grafico");
    btn.addEventListener("click", () => baixarGrafico(wrap.dataset.grafico, wrap.dataset.titulo));
  });
  document.getElementById("modal-grafico-fechar").addEventListener("click", fecharModalGrafico);
  document.getElementById("modal-grafico").addEventListener("click", (e) => {
    if (e.target.id === "modal-grafico") fecharModalGrafico();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fecharModalGrafico();
  });
}
// v6: localiza o gráfico pelo próprio <canvas> (Chart.getChart). Antes procurava
// estado.graficos[idOrigem], mas 6 dos 9 gráficos eram guardados com outro nome
// (ex.: "popEvolucao" em vez de "grafico-pop-evolucao") e os botões ⤢/⬇ não faziam nada.
function graficoPorCanvas(idOrigem) {
  const el = document.getElementById(idOrigem);
  return (el && window.Chart && Chart.getChart(el)) || estado.graficos[idOrigem] || null;
}
function expandirGrafico(idOrigem, titulo) {
  const original = graficoPorCanvas(idOrigem);
  if (!original) return;
  document.getElementById("modal-grafico-titulo").textContent = titulo || "Gráfico";
  document.getElementById("modal-grafico").classList.remove("oculto");
  if (estado.graficoModal) estado.graficoModal.destroy();
  const config = {
    type: original.config.type,
    data: original.config.data,
    options: { ...original.config.options, maintainAspectRatio: false, responsive: true },
  };
  estado.graficoModal = new Chart(document.getElementById("modal-grafico-canvas"), config);
}
function fecharModalGrafico() {
  document.getElementById("modal-grafico").classList.add("oculto");
  if (estado.graficoModal) { estado.graficoModal.destroy(); estado.graficoModal = null; }
}
function baixarGrafico(idOrigem, nomeArquivo) {
  const g = graficoPorCanvas(idOrigem);
  if (!g) return;
  const link = document.createElement("a");
  link.href = g.toBase64Image("image/png", 1);
  const nomeSeguro = (nomeArquivo || idOrigem).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "_");
  link.download = `${nomeSeguro}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// -------------------------------------------------------------------------
// exportar PDF (impressão do navegador) — mostra o filtro ativo no topo
// -------------------------------------------------------------------------
function montarExportarPdf() {
  document.getElementById("btn-exportar-pdf").addEventListener("click", () => window.print());
  window.addEventListener("beforeprint", () => {
    const el = document.getElementById("impressao-data");
    if (el) el.textContent = new Date().toLocaleString("pt-BR");
  });
}

// -------------------------------------------------------------------------
iniciar().catch((e) => {
  document.getElementById("carregando").innerHTML = `<div style="color:#c1443c;max-width:420px;text-align:center">Erro ao carregar os dados do painel:<br>${e.message}<br><br>Confira se a pasta <b>dados/</b> está junto do index.html.</div>`;
  console.error(e);
});
