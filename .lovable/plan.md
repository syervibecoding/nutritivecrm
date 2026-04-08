

# Fix: Master Dashboard mostrando 0 pacientes

## Problema
O `MasterDashboard` usa `usePatients()` e `usePackages()`, que internamente chamam `useEffectiveUserId()`. Como nao ha impersonacao ativa nessa tela, o hook retorna o `user_id` do master e filtra com `.eq("user_id", masterUserId)` — mostrando apenas os pacientes do proprio master, nao de todos os nutricionistas.

## Solucao

Criar dois hooks dedicados: `useAllPatients()` e `useAllPackages()` que buscam TODOS os registros sem filtro de `user_id`. O RLS ja garante que apenas admins conseguem ver tudo (policy "Admins can select all").

### Arquivos impactados

| Arquivo | Mudanca |
|---------|---------|
| `src/hooks/usePatients.ts` | Adicionar `useAllPatients()` — query sem filtro de `user_id` |
| `src/hooks/usePackages.ts` | Adicionar `useAllPackages()` — query sem filtro de `user_id` |
| `src/pages/MasterDashboard.tsx` | Trocar `usePatients()` por `useAllPatients()` e `usePackages()` por `useAllPackages()` |

### Detalhe tecnico

```typescript
// usePatients.ts — novo hook
export function useAllPatients() {
  return useQuery({
    queryKey: ["patients-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}
```

Mesma logica para `useAllPackages`. O MasterDashboard importa esses hooks e os totais por nutricionista passam a funcionar corretamente.

