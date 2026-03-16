

## NutriTrack — Plataforma de Acompanhamento de Pacientes

### 1. Dashboard Principal
- **Resumo visual** com cards: total de pacientes ativos, pacientes perto do fim do ciclo, aniversariantes do mês
- Lista de **tarefas do dia**: mensagens que precisam ser enviadas hoje (baseado no cálculo automático das etapas)
- Acesso rápido para cadastrar novo paciente

### 2. Cadastro de Pacientes
- Formulário com: nome, telefone (WhatsApp), email, data de nascimento, data da primeira consulta, tipo de pacote (consulta avulsa ou pacote)
- Ao salvar, o sistema **calcula automaticamente** todas as etapas de follow-up: pós-consulta, 7 dias, 15 dias, 30 dias (+ebook), 45 dias, 60 dias
- Status do paciente: ativo, finalizado, reagendado

### 3. Timeline de Acompanhamento
- Visualização clara de cada paciente com suas etapas de follow-up
- Status de cada etapa: pendente, enviado, atrasado
- Botão para **marcar como enviado** + botão para **abrir WhatsApp** com mensagem pré-preenchida
- Ao final do ciclo de 60 dias, o sistema pergunta o cenário:
  - **Pacote**: registrar próxima consulta e reiniciar ciclo
  - **Avulsa**: enviar mensagem de encerramento ou reagendar

### 4. Lista de Pacientes (CRM)
- Tabela com busca e filtros (ativos, inativos, tipo de pacote)
- Indicador de aniversariantes próximos
- Indicador de pacientes perto do fim do ciclo (oportunidade de recompra)
- Clique para ver detalhes e histórico completo do paciente

### 5. Mensagens Pré-configuradas
- Templates editáveis para cada etapa (pós-consulta, 7d, 15d, 30d, 45d, 60d, encerramento, reagendamento)
- Variáveis automáticas: nome do paciente, data da próxima consulta
- Botão que abre o WhatsApp Web com a mensagem pronta para enviar

### 6. Backend (Supabase)
- Banco de dados com tabelas: pacientes, etapas de follow-up, templates de mensagens
- Autenticação simples (1 conta de nutricionista)
- Cálculo automático das datas de cada etapa ao cadastrar consulta

