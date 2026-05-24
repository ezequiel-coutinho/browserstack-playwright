// @ts-check
// Importamos os módulos necessários do Playwright:
// - 'test' é a função usada para criar e estruturar um caso de teste.
// - 'expect' é o mecanismo de asserção, usado para fazer verificações (ex: "espero que o título seja X").
import { test, expect } from '@playwright/test';

// Criamos o nosso primeiro caso de teste chamado 'has title' (tem o título correto)
// 'async ({ page })' significa que o teste é assíncrono (espera as páginas carregarem) e recebe o objeto 'page' (a aba do navegador).
test('has title', async ({ page }) => {
  
  // Passo 1: Comanda o navegador a navegar para a URL do site do Playwright.
  // O 'await' avisa o código para esperar a página carregar completamente antes de ir para o próximo passo.
  await page.goto('https://playwright.dev/');

  // Passo 2: Fazemos uma verificação (asserção).
  // Dizemos: "Espero (expect) que a página (page) tenha o título (toHaveTitle) contendo 'Beautiful Bardeen'".
  // NOTA: Como o título real do site contém "Playwright" e não "Beautiful Bardeen", este teste vai falhar de propósito
  // para que possamos testar o envio de erros para o n8n e o nosso Agente de IA!
  await expect(page).toHaveTitle(/Beautiful Bardeen/);
});

// Criamos o nosso segundo caso de teste chamado 'get started link' (link de introdução)
test('get started link', async ({ page }) => {
  
  // Passo 1: Navega até o site oficial do Playwright.
  await page.goto('https://playwright.dev/');

  // Passo 2: Encontra o link "Get started" na tela e clica nele.
  // - 'getByRole' busca um elemento pelo papel HTML (neste caso, um link) com o texto visível "Get started".
  // - '.click()' realiza o clique do mouse sobre o elemento encontrado.
  await page.getByRole('link', { name: 'Get started' }).click();

  // Passo 3: Verifica se fomos redirecionados para a página correta.
  // - Buscamos um elemento de título (heading, que são as tags h1, h2, h3...) com o texto "Installation".
  // - '.toBeVisible()' garante que esse título está de fato aparecendo na tela para o usuário.
  await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible();
});

// Criamos um terceiro caso de teste para simular uma falha de seletor / Timeout do Localizador
test('realizar login com seletor inexistente', async ({ page }) => {
  // Passo 1: Navega até o site oficial do Playwright.
  await page.goto('https://playwright.dev/');

  // Passo 2: Tenta interagir com um botão de login completamente inexistente.
  // Definimos um timeout curto de 5000ms para acelerar a falha e o relatório.
  await page.click('#botao-login-inexistente', { timeout: 5000 });
});

// Criamos um quarto caso de teste para simular uma falha de asserção de texto (Text Mismatch)
test('verificar texto de botao incorreto', async ({ page }) => {
  // Passo 1: Navega até o site oficial do Playwright.
  await page.goto('https://playwright.dev/');

  // Passo 2: Seleciona o link "Get started" e verifica se ele possui o texto "Iniciar Configuração".
  // Como o texto real é "Get started", este teste falhará por incompatibilidade de texto após o timeout de 3 segundos.
  const getStartedLink = page.getByRole('link', { name: 'Get started' });
  await expect(getStartedLink).toHaveText('Iniciar Configuração', { timeout: 3000 });
});

// Criamos um quinto caso de teste para simular uma falha de rede/navegação (Network Error)
test('erro de conexao ou navegacao', async ({ page }) => {
  // Passo 1: Tenta navegar para uma URL/domínio que sabidamente não existe.
  // Isso gera um erro de rede do tipo ERR_NAME_NOT_RESOLVED ou semelhante.
  await page.goto('https://this-domain-does-not-exist-at-all-xyz.com', { timeout: 5000 });
});

