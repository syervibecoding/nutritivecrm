

# Plano: Ciclos de Follow-Up Customizáveis por Nutricionista

## Problema Atual
Os ciclos de acompanhamento estão **hardcoded** no arquivo `src/lib/follow-up.ts` (Pós-Consulta, 7d, 15d, 30d, 45d, 60d). Todos os usuários usam os mesmos intervalos. Para vender a plataforma, cada nutricionista precisa configurar seus próprios ciclos.

## Solução

### 1. Nova tabela `custom_follow_up_configs`
Armazena as etapas de ciclo configuradas por cada usuário:

```text
custom_follow_up_configs
├── id (uuid, PK)
├── user_id (uuid, FK → auth.users)
├── step_name (text)         — ex: "pos_consulta", "retorno_10d"
├── label (text)             — ex: "Pós-Consulta", "Retorno 10 Dias"
├── days_after (integer)     — dias após a consulta
├── step_order (integer)     — ordem de exibição
├── created_at (timestamptz)
```

RLS: cada usuário só vê/edita suas próprias configs. Ao criar conta, um trigger insere as 6 etapas padrão automaticamente.

### 2. Nova página "Configurações de Ciclo" (`/configuracoes/ciclo`)
- Lista as etapas do ciclo do usuário em ordem
- Botões para **adicionar**, **editar** e **remover** etapas
- Formulário simples: nome da etapa, dias após consulta
- Link na sidebar (seção Configurações)

### 3. Adaptar geração de follow-up steps
- `useCreatePatient` passa a buscar as configs do usuário no banco ao invés de usar o array hardcoded
- `generateFollowUpSteps` recebe as configs dinamicamente
- `stepLabel()` na Agenda e PatientDetail busca labels do banco

### 4. Seed automático para novos usuários
- Trigger `after insert on profiles`: insere as 6 etapas padrão na `custom_follow_up_configs` para que novos usuários já tenham um ciclo funcional

### 5. Sincronização com templates de mensagem
- Ao adicionar/remover uma etapa do ciclo, criar/remover o template correspondente na `message_templates`

## Arquivos Impactados
- **Novo**: migration SQL (tabela + trigger + RLS)
- **Novo**: `src/pages/CycleSettings.tsx` — UI de configuração
- **Novo**: `src/hooks/useFollowUpConfig.ts` — hook CRUD das configs
- **Editar**: `src/lib/follow-up.ts` — tornar `generateFollowUpSteps` dinâmico
- **Editar**: `src/hooks/usePatients.ts` — `useCreatePatient` busca configs do banco
- **Editar**: `src/pages/Agenda.tsx` — `stepLabel` busca do banco
- **Editar**: `src/pages/PatientDetail.tsx` — idem
- **Editar**: `src/App.tsx` — nova rota
- **Editar**: `src/components/AppSidebar.tsx` — novo link na sidebar

