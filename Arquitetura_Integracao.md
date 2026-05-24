# Arquitetura de Integração: Playwright, BrowserStack & n8n AI Agent

Este documento explica de forma detalhada e visual como o **Playwright**, o **BrowserStack** e o **n8n** se comunicam e trabalham em conjunto para criar uma pipeline de testes automatizados extremamente moderna, com execuções na nuvem e análise de falhas inteligente via Inteligência Artificial.

---

## 📊 Fluxo de Trabalho (Arquitetura)

O fluxograma abaixo demonstra o ciclo de vida completo de uma execução de testes, desde o disparo no terminal do desenvolvedor até a tomada de decisão inteligente e abertura de alertas pelo agente de IA.

```mermaid
flowchart TD
    Start["Inicio: Execução do Teste"] --> Trigger["Qual script rodar?"]
    Trigger -->|"npm run test"| LocalExec["Execucao Local"]
    Trigger -->|"npm run test:browserstack"| BSExec["Execucao na Nuvem"]
    
    LocalExec --> LocalBrowser["Navegador Local (Chromium / Firefox)"]
    BSExec --> BSCloud["BrowserStack Cloud (Windows / macOS)"]
    BSCloud --> CloudBrowsers["Chrome / Firefox / Safari"]
    
    LocalBrowser --> TestResult["O teste passou?"]
    CloudBrowsers --> TestResult
    
    TestResult -->|Sim| SuccessEnd["Fim: Sucesso (Relatorio gerado)"]
    TestResult -->|Nao| FailIntercept["Custom Reporter (tests/n8n-reporter.js)"]
    
    FailIntercept --> WebhookSend["Requisicao HTTP POST para n8n"]
    WebhookSend --> N8NWebhook["n8n Webhook Node"]
    
    subgraph n8n_Workflow ["Workflow do n8n"]
        N8NWebhook --> AI_Agent["Agente de IA / LLM"]
        AI_Agent --> Translate["Explica o erro e sugere correcao"]
        Translate --> ActionJira["Cria Ticket no Jira"]
        Translate --> ActionSlack["Envia Alerta no Slack"]
    end
    
    ActionJira --> EndFail["Fim: Falha Notificada"]
    ActionSlack --> EndFail
```

---

## 🔍 Detalhes dos Componentes e Conexões

### 1. Conexão do Playwright com o BrowserStack (Onde e Como?)

A conexão **não** requer nenhuma instalação de software adicional no seu computador. Tudo acontece via **WebSockets** (através do protocolo CDP) configurados diretamente no arquivo **`playwright.config.js`**.

- **Configuração das Capacidades (Capabilities):**
  Definimos quais ambientes queremos simular no arquivo `playwright.config.js` através da função `getBrowserStackEndpoint`:
  ```javascript
  const caps = {
    'browser': browserName,          // ex: 'chrome', 'playwright-webkit' (Safari)
    'os': os,                        // ex: 'Windows', 'OS X'
    'os_version': osVersion,          // ex: '11', 'Sonoma'
    'browserstack.username': username,
    'browserstack.accessKey': accessKey,
    'browserstack.debug': 'true',    // Tira prints durante a execução para o painel
    'browserstack.console': 'info',  // Captura erros de console.log do navegador
    'browserstack.networkLogs': 'true' // Grava logs de requisições de rede
  };
  ```
- **Ponto de Conexão (wsEndpoint):**
  O Playwright se conecta a esse navegador remoto usando a propriedade `connectOptions`:
  ```javascript
  use: {
    connectOptions: {
      wsEndpoint: `wss://cdp.browserstack.com/playwright?caps=...`
    }
  }
  ```

### 2. Ambientes de Teste Configurados

Tanto o arquivo `browserstack.yml` (metadados do SDK) quanto o `playwright.config.js` espelham os seguintes ambientes de execução:

| Ambiente | Sistema Operacional | Navegador | Versão | Objetivo |
| :--- | :--- | :--- | :--- | :--- |
| **`bs-windows-chrome`** | Windows 11 | Google Chrome | Mais recente (`latest`) | Testar compatibilidade corporativa Windows/Chrome. |
| **`bs-osx-safari`** | macOS Sonoma | Safari (WebKit) | Mais recente (`latest`) | Garantir que o sistema funcione perfeitamente no ecossistema Apple. |
| **`bs-windows-firefox`** | Windows 10 | Mozilla Firefox | Mais recente (`latest`) | Validar comportamento em um motor de renderização alternativo (Gecko). |

---

### 3. A Integração com o n8n (O Repórter Inteligente)

Quando um teste falha (seja localmente ou no BrowserStack), o Playwright dispara o nosso **Repórter Customizado** localizado em `tests/n8n-reporter.js`.

#### Como o `n8n-reporter.js` funciona:
1. Ele monitora a finalização de cada caso de teste via evento `onTestEnd(test, result)`.
2. Se o status for `'failed'` ou `'timedOut'`, ele monta um objeto JSON (Payload) contendo:
   - **Nome do teste** (`testName`)
   - **Plataforma/Navegador** onde falhou (`projectNameOnly`, ex: `bs-windows-chrome`)
   - **Duração** (`durationMs`)
   - **Mensagem do Erro** (`errorMessage`)
   - **Rastro do Erro** (`errorStack` - a linha exata do código que causou a quebra)
   - **Link do Painel do BrowserStack** (`dashboardUrl`)
3. Dispara uma requisição **HTTP POST** para a URL do Webhook do n8n configurada na variável `N8N_WEBHOOK_URL` no arquivo `.env`.

#### O que o n8n faz com esses dados?
Ao receber a requisição no **Webhook Node**, o workflow do n8n entra em ação:
1. **Ativação da IA (LLM Agent):** O n8n passa o erro técnico (a Stack Trace e a mensagem original) para um modelo de linguagem (LLM).
2. **Análise de Causa Raiz:** O Agente de IA lê o erro e gera um relatório em português do Brasil explicando de forma simples:
   - *O que quebrou?*
   - *Por que quebrou?*
   - *Como corrigir?* (ex: "O seletor `#botao-login-inexistente` não foi encontrado. Verifique se o ID está correto ou adicione um tempo de espera extra").
3. **Notificação de Alerta (Slack):** Formata um card visualmente elegante no Slack com a análise da IA e o link para ver o vídeo da execução no painel do BrowserStack.
4. **Criação de Ticket (Jira):** Abre de forma 100% automatizada um bug no Jira anexando todos os detalhes técnicos e a sugestão de correção da IA para que o time de desenvolvimento possa agir imediatamente.

---

## 🛠️ Como Utilizar no Dia a Dia

Certifique-se de que seu arquivo `.env` possui todas as variáveis de ambiente necessárias:

```env
BROWSERSTACK_USERNAME=seu_usuario
BROWSERSTACK_ACCESS_KEY=sua_chave_de_acesso
N8N_WEBHOOK_URL=https://sua-instancia-n8n.webhook.office/ou/local
```

### Comandos Úteis no Terminal:
* **Executar testes locais** (Sem consumir limites do BrowserStack):
  ```bash
  npm run test
  ```
* **Executar testes em paralelo na nuvem** (BrowserStack + Envio automático de erros para o n8n):
  ```bash
  npm run test:browserstack
  ```
