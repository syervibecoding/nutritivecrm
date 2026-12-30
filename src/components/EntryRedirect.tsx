import { Navigate } from "react-router-dom";
import { useUserRole } from "@/hooks/useUserRole";
import { useSubscription } from "@/hooks/useSubscription";
import { useMyFreeAccess } from "@/hooks/useFreeAccess";
import { entryDestination } from "@/lib/reservations";
export function EntryRedirect() {
  const role=useUserRole();
  const subscription=useSubscription();
  const free=useMyFreeAccess();
  if(role.isLoading || subscription.isLoading || free.isLoading) return <p className="p-8 text-center text-muted-foreground">Abrindo sua conta...</p>;
  if(role.isError) return <p className="p-8 text-center">Não foi possível verificar seu acesso. Recarregue a página.</p>;
  return <Navigate to={entryDestination(!!role.data?.isMaster,subscription.isActive,free.hasFreeAccess)} replace />;
}
