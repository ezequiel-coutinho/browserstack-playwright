// @ts-check

/**
 * CLASSE N8N_REPORTER:
 * Este é um "Reporter" (Relator) customizado para o Playwright.
 * O Playwright nos permite criar uma classe que "escuta" os eventos dos testes (como quando um teste começa ou termina).
 * Usamos essa classe para capturar qualquer falha e avisar o n8n imediatamente via internet!
 */
class N8NReporter {
  
  /**
   * Método 'onTestEnd':
   * É executado automaticamente pelo Playwright toda vez que QUALQUER caso de teste finaliza.
   * @param {import('@playwright/test/reporter').TestCase} test - Contém informações sobre o teste (nome, arquivo, etc.)
   * @param {import('@playwright/test/reporter').TestResult} result - Contém o resultado do teste (se passou, falhou, duração, erros)
   */
  async onTestEnd(test, result) {
    
    // Verificamos se o resultado do teste foi 'failed' (falhou) ou 'timedOut' (estourou o tempo limite)
    if (result.status === 'failed' || result.status === 'timedOut') {
      
      // Buscamos a URL do Webhook do n8n que você configurou no seu arquivo oculto .env
      const webhookUrl = process.env.N8N_WEBHOOK_URL;
      
      // Se você não configurou a URL de webhook no arquivo .env, avisamos no console e saímos sem fazer nada
      if (!webhookUrl) {
        console.warn('\n⚠️  [n8n-reporter] N8N_WEBHOOK_URL não está configurada no arquivo .env. Ignorando envio para o n8n.');
        return;
      }

      // Pegamos o primeiro erro da lista de erros gerados por esse teste
      const error = result.errors[0];
      const errorMessage = error ? error.message : 'Erro desconhecido';
      const errorStack = error ? error.stack : '';

      const project = test.parent?.project();
      const metadata = project?.metadata || {};
      
      // Fallback inteligente para extração de detalhes do S.O. e Navegador
      let os = metadata.os;
      let osVersion = metadata.osVersion;
      let browserName = metadata.browserName;
      let browserVersion = metadata.browserVersion;

      if (!os && project?.name) {
        const name = project.name;
        if (name.startsWith('bs-')) {
          // Ex: bs-windows-chrome -> ['bs', 'windows', 'chrome']
          const parts = name.split('-');
          os = parts[1] === 'windows' ? 'Windows' : 'OS X';
          osVersion = parts[1] === 'windows' ? '11/10' : 'Sonoma/Ventura';
          browserName = parts[2] === 'chrome' ? 'Chrome' : parts[2] === 'safari' ? 'Safari' : 'Firefox';
          browserVersion = 'latest';
        } else {
          os = 'Local';
          osVersion = 'Local';
          browserName = name.replace('local-', '');
          browserVersion = 'Local';
        }
      }

      // Montamos o "Payload" (o pacote de dados JSON) com todos os detalhes do erro que a IA precisará ler:
      const payload = {
        testName: test.title, // Nome do teste (ex: 'has title')
        projectName: test.titlePath().slice(1).join(' > '), // Caminho completo do teste dentro das suítes
        projectNameOnly: project?.name || 'Local', // Qual navegador/sistema operacional (ex: 'bs-windows-chrome')
        os: os || 'Desconhecido',
        osVersion: osVersion || 'Desconhecida',
        browserName: browserName || 'Desconhecido',
        browserVersion: browserVersion || 'Desconhecida',
        durationMs: result.duration, // Quanto tempo o teste demorou para rodar e falhar (em milissegundos)
        status: result.status, // O status da execução ('failed')
        errorMessage: errorMessage, // A mensagem curta explicando o erro
        errorStack: errorStack, // A stack trace (detalhes técnicos de em qual linha e arquivo o erro estourou)
        timestamp: new Date().toISOString(), // O horário exato em que a falha aconteceu
        dashboardUrl: 'https://automate.browserstack.com/dashboard/v2/' // Link de conveniência para você abrir o painel do BrowserStack
      };

      console.log(`\n🚀 [n8n-reporter] Enviando falha do teste "${test.title}" para o n8n...`);
      
      try {
        // Disparamos uma requisição HTTP do tipo POST para a URL do Webhook do seu n8n
        // Usamos o 'fetch' nativo do Node.js (que funciona igual ao fetch do navegador)
        const response = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }, // Avisamos o n8n que estamos enviando dados em formato JSON
          body: JSON.stringify(payload) // Convertemos o nosso objeto Javascript em uma string de texto JSON
        });
        
        // Verificamos se o servidor do n8n recebeu com sucesso (resposta na faixa dos status 200)
        if (response.ok) {
          console.log('✅ [n8n-reporter] Alerta enviado com sucesso para o n8n!');
        } else {
          console.error(`❌ [n8n-reporter] Erro ao enviar para o n8n: ${response.status} ${response.statusText}`);
        }
      } catch (err) {
        // Se o seu n8n estiver desligado ou sem internet, o 'fetch' vai disparar uma exceção de rede.
        // Capturamos ela aqui para que o teste continue e NÃO quebre a sua pipeline principal por causa de uma falha de rede do n8n.
        console.error('❌ [n8n-reporter] Falha ao se conectar com o webhook do n8n:', err.message);
      }
    }
  }
}

// Exportamos a nossa classe do relator para que o Playwright consiga lê-la a partir do arquivo 'playwright.config.js'
module.exports = N8NReporter;
