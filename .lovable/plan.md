

# Plano: Dashboard Master com "Entrar" por Nutricionista + 100 Pacientes Demo

## Mudança no Comportamento Master

Atualmente o master vê todos os pacientes misturados com um filtro de nutricionista. A nova abordagem:

1. **Dashboard do Master** — ao invés de mostrar pacientes, mostrar apenas a **lista de nutricionistas** com:
   - Nome/email
   - Quantidade de pacientes ativos
   - Receita total
   - Botão **"Entrar"** que redireciona para uma visão "impersonada" daquele nutricionista

2. **Impersonação** — quando o master clica "Entrar", navega para `/master/nutri/:userId` que renderiza o dashboard normal filtrado por aquele nutricionista. Um banner no topo indica "Visualizando como: [nome]" com botão "Voltar". As demais abas (Pacientes, Agenda, etc.) também filtram por esse nutricionista enquanto impersonado.

3. **Estado de impersonação** — usar um `MasterContext` (ou query param/state) que guarda o `impersonatedUserId`. Hooks como `usePatients`, `usePackages`, `useTodayTasks` verificam se há impersonação ativa e filtram pelo `user_id` correspondente.

## Arquivos Impactados

| Ação | Arquivo |
|------|---------|
| Novo | `src/contexts/MasterContext.tsx` — estado de impersonação |
| Novo | `src/pages/MasterDashboard.tsx` — lista de nutricionistas com botão "Entrar" |
| Editar | `src/pages/Index.tsx` — redirecionar master para MasterDashboard; remover filtro antigo |
| Editar | `src/hooks/usePatients.ts` — aceitar `impersonatedUserId` para filtrar queries |
| Editar | `src/hooks/usePackages.ts` — idem |
| Editar | `src/components/AppLayout.tsx` — wrapping com MasterContext; banner de impersonação |
| Editar | `src/components/AppSidebar.tsx` — remover seletor de nutricionista antigo |
| Editar | `src/App.tsx` — rota master |

## 100 Pacientes Demo

Usar o insert tool para inserir 100 pacientes demo vinculados ao `user_id` do master (`c3b6c137-1759-4dea-acd3-5e5cc00db6c4`) com dados variados (nomes, datas, pacotes, formas de pagamento). Também gerar os follow_up_steps correspondentes.

## Segurança
- A impersonação é apenas visual (client-side filter). O RLS já garante que o admin pode ver todos os dados via `has_role()`.
- Nenhuma alteração de RLS necessária.

