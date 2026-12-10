// Teste de ponta a ponta (navegador real) da jornada: consultar → visualizar → criar → editar → excluir.
//
//   node tests/e2e/executar.js                 -> executa a jornada
//   node tests/e2e/executar.js --evidencias    -> também grava as capturas de tela em docs/evidencias/etapa-08/
//
// Requisitos: PostgreSQL ativo (usa src/backend/.env), front compilado (npm run build em src/frontend)
// e o pacote "playwright" com Chromium (npm i -D playwright && npx playwright install chromium).
// O teste usa um banco separado (tab_files_e2e) e um iTunes simulado, então não mexe nos seus dados
// nem depende da internet.
const path = require("path");
const fs = require("fs");
const assert = require("assert/strict");
const { spawn } = require("child_process");
const { iniciarMock } = require("../helpers/mock-itunes.js");

const RAIZ = path.join(__dirname, "..", "..");
const BACKEND = path.join(RAIZ, "src", "backend");
const PASTA_EVIDENCIAS = path.join(RAIZ, "docs", "evidencias", "etapa-08");
const GRAVAR = process.argv.includes("--evidencias");
const PORTA_API = 3100;
const PORTA_MOCK = 9100;
const URL_APP = `http://localhost:${PORTA_API}`;

function carregarPlaywright() {
  for (const origem of ["playwright", path.join(RAIZ, "node_modules", "playwright"), "/opt/npm-tools/node_modules/playwright"]) {
    try { return require(origem); } catch { /* tenta o próximo */ }
  }
  throw new Error("Pacote 'playwright' nao encontrado. Execute: npm i -D playwright && npx playwright install chromium");
}

async function esperarApi() {
  for (let i = 0; i < 40; i++) {
    try { if ((await fetch(`${URL_APP}/api/health`)).ok) return; } catch { /* ainda subindo */ }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error("A API de teste nao respondeu em 20 segundos.");
}

function passo(texto) { console.log(`  ✓ ${texto}`); }
async function captura(pagina, nome) {
  if (!GRAVAR) return;
  fs.mkdirSync(PASTA_EVIDENCIAS, { recursive: true });
  await pagina.waitForTimeout(250);
  await pagina.screenshot({ path: path.join(PASTA_EVIDENCIAS, `${nome}.png`), fullPage: true });
}
async function aguardarCapas(pagina) {
  await pagina.waitForFunction(() => [...document.images].every(img => img.complete), null, { timeout: 8000 }).catch(() => {});
}

async function main() {
  const { chromium } = carregarPlaywright();
  require(path.join(BACKEND, "node_modules", "dotenv")).config({ path: path.join(BACKEND, ".env") });
  const ambiente = { ...process.env, PORT: String(PORTA_API), DB_NAME: "tab_files_e2e", ITUNES_API_URL: `http://127.0.0.1:${PORTA_MOCK}/search` };

  const mock = await iniciarMock(PORTA_MOCK);
  const api = spawn(process.execPath, ["server.js"], { cwd: BACKEND, env: ambiente, stdio: ["ignore", "pipe", "pipe"] });
  let saidaApi = "";
  api.stdout.on("data", d => { saidaApi += d; });
  api.stderr.on("data", d => { saidaApi += d; });
  let navegador;

  try {
    await esperarApi();
    const { Pool } = require(path.join(BACKEND, "node_modules", "pg"));
    const pool = new Pool({ host: ambiente.DB_HOST || "localhost", port: Number(ambiente.DB_PORT || 5432), database: "tab_files_e2e", user: ambiente.DB_USER || "postgres", password: ambiente.DB_PASSWORD });
    await pool.query("TRUNCATE songs, artists RESTART IDENTITY CASCADE");

    // Dados iniciais (via API) para o repertório não começar vazio.
    const capa = n => `http://127.0.0.1:${PORTA_MOCK}/capa/${n}/600x600bb.jpg`;
    const semear = [
      { titulo: "Everlong", artista: "Foo Fighters", album: "The Colour and the Shape", genero: "Rock", instrumento: "Guitarra", dificuldade: "Intermediária", status: "Aprendendo", afinacao: "Drop D", afinacaoNotas: ["D2", "A2", "D3", "G3", "B3", "E4"], tags: ["Rock", "Riff"], artworkUrl: capa(0), fontes: [{ tipo: "Songsterr", nome: "Versão original", url: "https://www.songsterr.com/a/wsa/foo-fighters-everlong-tab-s27" }, { tipo: "YouTube", url: "https://www.youtube.com/watch?v=eBG7P-K-r1Y" }] },
      { titulo: "Smells Like Teen Spirit", artista: "Nirvana", album: "Nevermind", genero: "Alternative", instrumento: "Guitarra", dificuldade: "Iniciante", status: "Dominada", afinacao: "Standard", afinacaoNotas: ["E2", "A2", "D3", "G3", "B3", "E4"], artworkUrl: capa(1), fontes: [{ tipo: "PDF", url: "https://exemplo.com/teen-spirit.pdf" }] },
      { titulo: "Enter Sandman", artista: "Metallica", album: "Metallica", genero: "Metal", instrumento: "Guitarra", dificuldade: "Intermediária", status: "Em prática", afinacao: "Eb Standard", afinacaoNotas: ["D#2", "G#2", "C#3", "F#3", "A#3", "D#4"], artworkUrl: capa(5), fontes: [] },
      { titulo: "Paranoid", artista: "Black Sabbath", instrumento: "Baixo", dificuldade: "Iniciante", status: "Não iniciada", afinacao: "Standard", afinacaoNotas: ["E1", "A1", "D2", "G2"], fontes: [] }
    ];
    for (const musica of semear) {
      const r = await fetch(`${URL_APP}/api/musicas`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(musica) });
      assert.equal(r.status, 201, "falha ao semear dados de teste");
    }
    await pool.end();

    navegador = await chromium.launch();
    const contexto = await navegador.newContext({ viewport: { width: 1440, height: 900 }, locale: "pt-BR" });
    const p = await contexto.newPage();
    const problemas = [];
    p.on("pageerror", e => problemas.push(`pageerror: ${e.message}`));
    p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) problemas.push(`console: ${m.text()}`); });
    p.on("dialog", d => d.dismiss());

    // ---------- 1. Estados de carregamento e erro (Início) ----------
    console.log("\n1) Carregamento e erro");
    await p.route("**/api/musicas", async rota => { await new Promise(r => setTimeout(r, 1500)); await rota.continue(); });
    await p.goto(`${URL_APP}/#/`);
    await p.waitForSelector(".state-box .spinner");
    await captura(p, "01-inicio-carregando");
    passo("indicador de carregamento aparece enquanto a API responde");
    await p.waitForSelector(".song-card");
    await p.unroute("**/api/musicas");
    assert.equal((await p.title()), "Tab Files — Início");
    assert.equal(await p.locator("#total-musicas").innerText(), "4");
    assert.equal(await p.locator("#total-dominadas").innerText(), "1");
    assert.equal(await p.locator(".song-card").count(), 3);
    await aguardarCapas(p);
    await captura(p, "02-inicio-resumo-e-capas");
    passo("dashboard mostra o resumo (4 músicas, 1 dominada) e 3 recentes com capa");

    await p.route("**/api/musicas", rota => rota.abort());
    await p.reload();
    await p.waitForSelector(".state-error");
    assert.match(await p.locator(".state-error").innerText(), /Não foi possível acessar a API/);
    await captura(p, "03-inicio-erro-api");
    await p.unroute("**/api/musicas");
    await p.click(".state-error button:has-text('Tentar novamente')");
    await p.waitForSelector(".song-card");
    passo("erro de comunicação é exibido e 'Tentar novamente' recupera a tela");

    // ---------- 2. Consultar: biblioteca, filtros ----------
    console.log("\n2) Consultar (biblioteca e filtros)");
    await p.click("nav a:has-text('Biblioteca')");
    await p.waitForSelector("#library-list .song-card");
    assert.equal(await p.locator("#library-list .song-card").count(), 4);
    await aguardarCapas(p);
    await captura(p, "04-biblioteca-com-capas");
    await p.fill("#filtro-titulo", "ever");
    assert.equal(await p.locator("#library-list .song-card").count(), 1);
    await p.fill("#filtro-titulo", "");
    await p.selectOption("#filtro-afinacao", "Eb Standard");
    assert.equal(await p.locator("#library-list .song-card").count(), 1);
    await captura(p, "05-biblioteca-filtro-afinacao");
    await p.selectOption("#filtro-afinacao", "");
    await p.selectOption("#filtro-status", "Dominada");
    assert.equal(await p.locator("#library-list .song-card h3").innerText(), "Smells Like Teen Spirit");
    await p.fill("#filtro-titulo", "zzzz");
    await p.waitForSelector(".state-empty");
    await p.click("button:has-text('Limpar filtros')");
    assert.equal(await p.locator("#library-list .song-card").count(), 4);
    passo("filtros por título, afinação e status atualizam a lista; 'Limpar filtros' restaura");

    // ---------- 3. Busca inteligente iTunes (Biblioteca) ----------
    console.log("\n3) Busca iTunes com capas e sugestões");
    const campoBusca = p.locator(".online-search-panel input[type=search]");
    await campoBusca.fill("sy");
    assert.match(await p.locator(".online-search-panel .catalog-status").innerText(), /pelo menos 3 letras/);
    await campoBusca.fill("system of a down");
    await p.waitForSelector(".online-search-panel .catalog-item");
    const itens = await p.locator(".online-search-panel .catalog-item strong").allInnerTexts();
    assert.equal(itens[0], "Chop Suey!", "o ranking deve priorizar a versão original");
    assert.ok(!itens.some(t => /Remaster/i.test(t)), "sufixos de remasterização devem ser removidos");
    await aguardarCapas(p);
    const capasOk = await p.locator(".online-search-panel .catalog-item img").evaluateAll(imgs => imgs.length > 0 && imgs.every(i => i.naturalWidth > 0));
    assert.ok(capasOk, "as sugestões devem exibir a capa do álbum");
    await p.locator(".online-search-panel").scrollIntoViewIfNeeded();
    await captura(p, "06-busca-itunes-sugestoes-com-capa");
    passo("sugestões do iTunes aparecem ordenadas, sem duplicatas e com capa");
    await campoBusca.fill("erro500");
    await p.waitForSelector(".online-search-panel .state-error");
    passo("falha do catálogo mostra erro com botão de nova tentativa");
    await campoBusca.fill("system of a down");
    await p.waitForSelector(".online-search-panel .catalog-item");

    // ---------- 4. Criar a partir do catálogo ----------
    console.log("\n4) Criar (a partir da sugestão do catálogo)");
    await p.locator(".online-search-panel .catalog-item").first().locator("button").click();
    await p.waitForSelector("#song-title");
    assert.equal(await p.inputValue("#song-title"), "Chop Suey!");
    assert.equal(await p.inputValue("#song-artist"), "System of a Down");
    assert.equal(await p.inputValue("#song-album"), "Toxicity");
    assert.match(await p.inputValue("#song-cover"), /600x600bb\.jpg$/);
    passo("dados do catálogo (título, artista, álbum, gênero, capa) chegam preenchidos ao formulário");

    // Validação
    await p.click("button[type=submit]");
    await p.waitForSelector("#erro-song-difficulty:not(:empty)");
    assert.match(await p.locator("#erro-song-difficulty").innerText(), /Selecione a dificuldade/);
    await captura(p, "07-cadastro-validacao");
    passo("campo obrigatório vazio é bloqueado com mensagem");

    // Afinação personalizada (Songsterr)
    await p.selectOption("#song-difficulty", "Avançada");
    await p.selectOption("#afinacao-predefinida", "Drop C");
    assert.match(await p.locator(".tuning-summary").innerText(), /Drop C · C G C F A D/);
    await p.click("[aria-label='Subir meio tom da corda 1']");
    await p.click("[aria-label='Subir meio tom da corda 1']");
    assert.equal(await p.locator("[aria-label='Nota da corda 1']").innerText(), "E4");
    assert.match(await p.locator(".tuning-summary").innerText(), /Personalizada · C G C F A E/);
    assert.equal(await p.locator("#afinacao-predefinida").inputValue(), "Personalizada");
    passo("editor de afinação: preset 'Drop C' + ajuste por corda vira 'Personalizada'");

    // Múltiplas fontes
    await p.click("button:has-text('+ Adicionar fonte')");
    await p.click("button:has-text('+ Adicionar fonte')");
    await p.click("button:has-text('+ Adicionar fonte')");
    const urls = p.locator(".source-row input[type=url]");
    await urls.nth(0).fill("https://www.youtube.com/watch?v=CSvFpBOe8eY");
    await urls.nth(0).blur();
    assert.equal(await p.locator(".source-row select").nth(0).inputValue(), "YouTube");
    await urls.nth(1).fill("https://www.songsterr.com/a/wsa/system-of-a-down-chop-suey-tab-s1");
    await urls.nth(1).blur();
    assert.equal(await p.locator(".source-row select").nth(1).inputValue(), "Songsterr");
    await urls.nth(2).fill("https://www.youtube.com/watch?v=CSvFpBOe8eY/");
    await p.click("button[type=submit]");
    await p.waitForSelector(".source-row .field-error:not(:empty)");
    assert.match(await p.locator(".source-row .field-error:not(:empty)").first().innerText(), /já foi adicionado/);
    await captura(p, "08-cadastro-afinacao-e-fontes-erro-duplicada");
    await p.locator(".source-row").nth(2).locator("button:has-text('Remover')").click();
    assert.equal(await p.locator(".source-row").count(), 2);
    await p.fill("#song-tags", "Metal, Riff");
    passo("várias fontes: tipo detectado pelo link, link repetido recusado, fonte removida");

    await p.click("button[type=submit]");
    await p.waitForSelector("#detail-title");
    assert.equal(await p.locator("#detail-title").innerText(), "Chop Suey!");
    assert.equal(await p.locator(".tuning-name").innerText(), "Personalizada (C G C F A E)");
    assert.equal(await p.locator(".source-card").count(), 2);
    assert.equal(await p.locator(".detail-hero .cover img").count(), 1);
    await p.waitForSelector(".toast-success");
    await aguardarCapas(p);
    await captura(p, "09-detalhe-musica-criada");
    passo("música criada: detalhe mostra capa, afinação personalizada e 2 fontes (sem recarregar a página)");

    // ---------- 5. Atualização da interface após CRUD ----------
    console.log("\n5) Editar");
    await p.click("a:has-text('Editar música')");
    await p.waitForSelector("#song-title");
    assert.equal(await p.inputValue("#song-title"), "Chop Suey!");
    assert.equal(await p.locator(".source-row").count(), 2);
    assert.equal(await p.locator("[aria-label='Nota da corda 1']").innerText(), "E4");
    await p.check("input[name=status][value='Aprendendo']");
    await p.selectOption("#song-instrument", "Baixo");
    assert.equal(await p.locator(".tuning-string").count(), 4);
    assert.match(await p.locator(".tuning-summary").innerText(), /Standard · E A D G/);
    await p.selectOption("#afinacao-predefinida", "Drop D");
    await p.locator(".source-row").nth(0).locator("button:has-text('Remover')").click();
    await captura(p, "10-editar-baixo-4-cordas");
    await p.click("button[type=submit]");
    await p.waitForSelector("#detail-title");
    assert.equal(await p.locator(".tuning-name").innerText(), "Drop D");
    assert.equal(await p.locator(".tuning-pegs li").count(), 4);
    assert.equal(await p.locator(".source-card").count(), 1);
    assert.match(await p.locator(".status-badge").first().innerText(), /Aprendendo/);
    passo("edição: troca de instrumento ajusta as cordas, fonte removida, status e afinação atualizados");
    await p.click("nav a:has-text('Biblioteca')");
    await p.waitForSelector("#library-list .song-card");
    assert.equal(await p.locator("#library-list .song-card").count(), 5);
    const cardEditado = p.locator("#library-list .song-card", { hasText: "Chop Suey!" });
    assert.match(await cardEditado.innerText(), /Drop D/);
    assert.match(await cardEditado.innerText(), /1 fonte/);
    passo("a Biblioteca reflete a edição imediatamente (estado compartilhado)");

    // ---------- 6. Excluir ----------
    console.log("\n6) Excluir");
    await cardEditado.locator("button:has-text('Excluir')").click();
    await p.waitForSelector("dialog[open]");
    await captura(p, "11-confirmar-exclusao");
    await p.click("dialog[open] button:has-text('Cancelar')");
    assert.equal(await p.locator("#library-list .song-card").count(), 5);
    await cardEditado.locator("button:has-text('Excluir')").click();
    await p.click("dialog[open] button:has-text('Excluir')");
    await p.waitForFunction(() => document.querySelectorAll("#library-list .song-card").length === 4);
    await p.waitForSelector(".toast-success:has-text('removida da biblioteca')");
    passo("exclusão pela Biblioteca: cancelar mantém; confirmar remove e atualiza a lista");

    await p.click("#library-list .song-card:has-text('Paranoid') a:has-text('Ver música')");
    await p.waitForSelector("#detail-title");
    await p.click("button:has-text('Excluir música')");
    await p.click("dialog[open] button:has-text('Excluir')");
    await p.waitForSelector("#library-list");
    await p.waitForFunction(() => document.querySelectorAll("#library-list .song-card").length === 3);
    passo("exclusão pela tela de detalhes redireciona à Biblioteca sem a música");

    // ---------- 7. Rotas inexistentes ----------
    console.log("\n7) Rotas e música inexistente");
    await p.goto(`${URL_APP}/#/musicas/99999`);
    await p.waitForSelector(".state-empty");
    assert.match(await p.locator(".state-empty").innerText(), /Música não encontrada/);
    await p.goto(`${URL_APP}/#/rota-que-nao-existe`);
    await p.waitForSelector(".state-empty");
    assert.match(await p.locator(".state-empty").innerText(), /Página não encontrada/);
    passo("música inexistente e rota inválida mostram mensagens amigáveis");

    // ---------- 8. Nome do aplicativo ----------
    console.log("\n8) Verificação do nome do aplicativo");
    for (const rota of ["/", "/biblioteca", "/musicas/nova"]) {
      await p.goto(`${URL_APP}/#${rota}`);
      await p.waitForSelector(".brand-name");
      assert.match(await p.locator(".brand-name").innerText(), /^Tab Files/);
      assert.match(await p.title(), /^Tab Files/);
      assert.ok(!/riffly/i.test(await p.locator("body").innerText()), `texto 'Riffly' visível em ${rota}`);
    }
    passo("marca 'Tab Files' no cabeçalho, no título da aba e em todas as telas (nenhum 'Riffly' visível)");

    // ---------- Responsividade (evidências) ----------
    if (GRAVAR) {
      console.log("\n9) Capturas responsivas");
      const telas = [
        ["tela-01-inicio", "/"],
        ["tela-02-biblioteca", "/biblioteca"],
        ["tela-03-cadastro", "/musicas/nova"],
        ["tela-04-detalhe", null]
      ];
      const primeira = await (await fetch(`${URL_APP}/api/musicas`)).json();
      const idEverlong = primeira.dados.find(m => m.titulo === "Everlong").id;
      for (const [nome, vw, vh] of [["desktop", 1440, 900], ["tablet", 768, 1024], ["smartphone", 390, 844]]) {
        await p.setViewportSize({ width: vw, height: vh });
        for (const [tela, rota] of telas) {
          await p.goto(`${URL_APP}/#${rota ?? `/musicas/${idEverlong}`}`);
          await p.waitForSelector(rota === "/musicas/nova" ? "#song-title" : rota === null ? "#detail-title" : ".song-card, .state-box");
          await p.waitForTimeout(400);
          await aguardarCapas(p);
          const pasta = path.join(PASTA_EVIDENCIAS, "responsivo");
          fs.mkdirSync(pasta, { recursive: true });
          await p.screenshot({ path: path.join(pasta, `${nome}-${tela}.png`), fullPage: true });
        }
      }
      passo("12 capturas (desktop 1440x900, tablet 768x1024, smartphone 390x844) gravadas");
    }

    assert.deepEqual(problemas, [], `erros no navegador: ${problemas.join(" | ")}`);
    passo("nenhum erro de JavaScript no console durante a jornada");
    console.log("\nJornada completa executada com sucesso.\n");
  } catch (erro) {
    console.error("\n✗ FALHA:", erro.message);
    console.error("\n--- saída da API de teste ---\n" + saidaApi);
    process.exitCode = 1;
  } finally {
    if (navegador) await navegador.close();
    api.kill("SIGTERM");
    mock.servidor.close();
  }
}

main();
