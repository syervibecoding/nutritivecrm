

# Plano: Forma de Pagamento, Dashboard Financeiro e Usuário Master

## 1. Forma de Pagamento nos Pacientes

**Banco de dados** — adicionar 2 colunas na tabela `patients`:
- `payment_method` (text, nullable) — valores: `pix`, `cartao`, `dinheiro`, `transferencia`
- `installments` (integer, nullable, default 1) — número de parcelas (relevante quando cartão)

**UI** — atualizar `NewPatient.tsx` e `PatientDetail.tsx` (edição) para incluir:
- Select "Forma de Pagamento" (PIX, Cartão, Dinheiro, Transferência)
- Campo "Parcelas" (1-12) que aparece condicionalmente quando Cartão é selecionado

## 2. Dashboard Financeiro Melhorado

Reformular os cards do `Index.tsx` com métricas mais ricas:
- **Pacientes Ativos** (mantém)
- **Receita Total** — soma dos preços dos pacotes dos pacientes ativos
- **Receita por Forma de Pagamento** — breakdown visual (PIX, Cartão, Dinheiro)
- **Aniversariantes do Mês** (mantém)
- **Tarefas Pendentes** (mantém)

Adicionar uma seção com mini-cards ou tabela mostrando:
- Distribuição por forma de pagamento
- Receita parcelada vs à vista

## 3. Usuário Master (syerbr@gmail.com)

**Banco de dados:**
- Criar tabela `user_roles` com enum `app_role` (`admin`, `user`) seguindo o padrão de segurança
- Criar função `has_role(uuid, app_role)` como security definer
- Inserir role `admin` para o usuário `syerbr@gmail.com`

**Lógica:**
- Criar hook `useUserRole` que verifica o papel do usuário
- No `AuthContext`, expor `isMaster`
- Se master: queries de pacientes, pacotes, templates buscam **todos** os registros (sem filtro de `user_id` via uma função security definer ou view)
- Na sidebar, mostrar um seletor de nutricionista para o master filtrar por profissional
- Página master: lista de todos os nutricionistas com totais

**Impacto nos hooks:**
- `usePatients`, `usePackages` etc. — quando master, usar função RPC ou remover filtro via role-based query
- Dashboard do master mostra dados agregados de todos os nutricionistas

## Arquivos Impactados

| Ação | Arquivo |
|------|---------|
| Novo | Migration SQL (colunas + user_roles + has_role) |
| Novo | `src/hooks/useUserRole.ts` |
| Editar | `src/pages/NewPatient.tsx` — campos pagamento |
| Editar | `src/pages/PatientDetail.tsx` — campos pagamento na edição |
| Editar | `src/pages/Index.tsx` — dashboard financeiro |
| Editar | `src/hooks/usePatients.ts` — lógica master |
| Editar | `src/hooks/usePackages.ts` — lógica master |
| Editar | `src/contexts/AuthContext.tsx` — expor isMaster |
| Editar | `src/components/AppSidebar.tsx` — menu master |
| Editar | `src/components/ProtectedRoute.tsx` — sem mudança estrutural |

## Segurança
- Roles armazenados em tabela separada `user_roles` (nunca no profiles)
- Verificação server-side via `has_role()` security definer
- RLS policies adaptadas para permitir admin ver todos os dados

