# Guia de Acompanhamento: Playwright, BrowserStack & n8n AI Agent

Este documento serve para acompanharmos o progresso do nosso projeto passo a passo. À medida que completarmos cada etapa, marcaremos o item como concluído.

---

## 📋 Lista de Tarefas (Checklist)

### 🚀 Fase 1: Introdução e Playwright Local
- [x] Inicializar o projeto Node.js (`npm init -y`)
- [x] Instalar o Playwright e seus navegadores
- [x] Criar o primeiro script de teste simples (`tests/exemplo.spec.js`)
- [x] Executar o teste localmente (modo com e sem interface gráfica)
- [ ] Explorar o relatório gerado pelo Playwright (`npx playwright show-report`)

### ☁️ Fase 2: Integração com BrowserStack
- [x] Configurar credenciais do BrowserStack via arquivo .env (Ação do Usuário)
- [x] Adaptar a configuração do Playwright para rodar testes na nuvem (browserstack.yml e scripts)
- [x] Executar um teste simulando diferentes sistemas operacionais (Windows, macOS) e navegadores (Safari, Chrome, Edge)
- [x] Acessar o dashboard do BrowserStack para analisar a gravação de vídeo e logs do teste executado

### 🤖 Fase 3: n8n e Agente de IA (Erro inteligente)
- [x] Configurar o n8n (pode ser local via npm/Docker ou n8n Cloud)
- [x] Importar o modelo de workflow e configurar a URL de Webhook no `.env` como `N8N_WEBHOOK_URL` (Ação do Usuário)
- [x] Configurar o Playwright para enviar os dados de falha (stack trace, detalhes) para o n8n quando um teste falhar (`tests/n8n-reporter.js`)
- [x] Desenhar o workflow do Agente de IA no n8n (`n8n/workflow_template.json` criado!)
  - [x] Receber o erro
  - [x] Usar um nó de LLM/Agente para explicar o erro em português e sugerir a correção
- [x] Integrar o envio do relatório formatado para um canal do Slack
- [x] Integrar a criação automatizada de tickets no Jira para falhas críticas

### 💡 Fase 4: Ideias Extras com Agente de IA (Opcional & Avançado)
- [ ] **Análise Visual Avançada**: Enviar o print da tela com erro para a IA descrever visualmente o bug (ex: layout quebrado, botão desalinhado)
- [ ] **Auto-healing (Auto-correção)**: Fazer o agente sugerir o código do seletor corrigido em formato diff
- [ ] **Human-in-the-loop**: Adicionar botões no Slack para aprovação antes de abrir o ticket no Jira

---

## 🛠️ Como usar este arquivo
Toda vez que finalizarmos uma etapa, atualizaremos este arquivo marcando `[ ]` como `[x]` e salvaremos o progresso.
