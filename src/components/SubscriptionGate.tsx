import { Navigate } from "react-router-dom";
import { useSubscription } from "@/hooks/useSubscription";
import { useUserRole } from "@/hooks/useUserRole";

export function SubscriptionGate({ children }: { children: React.ReactNode }) {
  const { isActive, isLoading } = useSubscription();
  const { data: roleData, isLoading: roleLoading } = useUserRole();

  if (isLoading || roleLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isActive && !roleData?.isMaster) {
    return <Navigate to="/assinatura" replace />;
  }

  return <>{children}</>;
}
