import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Leaf, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StripeEmbeddedCheckout } from "@/components/StripeEmbeddedCheckout";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { MONTHLY_PRICE_ID, getStripeEnvironment } from "@/lib/stripe";
import { supabase } from "@/integrations/supabase/client";

const BENEFITS = [
  "Pacientes e pacotes ilimitados",
  "Follow-up automático no WhatsApp",
  "Agenda diária de retornos",
  "Mensagens personalizáveis",
  "Painel financeiro e indicadores",
];

export default function Assinatura() {
  const { user, signOut } = useAuth();
  const { isActive, subscription, periodEnd, isLoading } = useSubscription();
  const [searchParams] = useSearchParams();
  const [showCheckout, setShowCheckout] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const justReturned = !!searchParams.get("session_id");

  const openPortal = async () => {
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-portal-session", {
        body: { returnUrl: `${window.location.origin}/assinatura`, environment: getStripeEnvironment() },
      });
      if (error || !data?.url) throw new Error(error?.message || "Não foi possível abrir o portal");
      window.open(data.url, "_blank");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPortalLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PaymentTestModeBanner />
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <Leaf className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-2xl font-semibold text-foreground">Nutritive CRM</span>
          </Link>
        </div>

        {isLoading ? (
          <div className="mt-16 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : isActive ? (
          <Card className="card-soft mt-12">
            <CardContent className="space-y-4 p-8 text-center">
              <h1 className="font-display text-3xl font-semibold">Assinatura ativa</h1>
              <p className="text-muted-foreground">
                {subscription?.cancel_at_period_end
                  ? `Seu acesso permanece até ${periodEnd?.toLocaleDateString("pt-BR")}.`
                  : `Próxima renovação em ${periodEnd?.toLocaleDateString("pt-BR") ?? "—"}.`}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button asChild className="rounded-xl">
                  <Link to="/dashboard">Ir para o painel</Link>
                </Button>
                <Button variant="outline" className="rounded-xl" onClick={openPortal} disabled={portalLoading}>
                  {portalLoading ? "Abrindo..." : "Gerenciar assinatura"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="mt-12 text-center">
              <h1 className="font-display text-4xl font-semibold tracking-tight">
                Acesso completo por <em className="italic">R$ 49,90</em>/mês
              </h1>
              <p className="mt-3 text-muted-foreground">
                {justReturned
                  ? "Estamos confirmando seu pagamento. Isso pode levar alguns segundos."
                  : "Assine para liberar a plataforma. Cancele quando quiser."}
              </p>
            </div>

            <Card className="card-soft mt-8">
              <CardContent className="p-8">
                <ul className="space-y-3">
                  {BENEFITS.map((b) => (
                    <li key={b} className="flex items-start gap-3 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>

                {showCheckout ? (
                  <div className="mt-8">
                    <StripeEmbeddedCheckout
                      priceId={MONTHLY_PRICE_ID}
                      quantity={1}
                      customerEmail={user?.email}
                      userId={user?.id}
                      returnUrl={`${window.location.origin}/assinatura?session_id={CHECKOUT_SESSION_ID}`}
                    />
                  </div>
                ) : (
                  <Button className="mt-8 w-full rounded-xl" onClick={() => setShowCheckout(true)}>
                    Assinar por R$ 49,90/mês
                  </Button>
                )}
              </CardContent>
            </Card>
          </>
        )}

        <div className="mt-8 rounded-2xl border border-border bg-card p-5 text-center">
          <p className="text-sm text-muted-foreground">Você pode reunir interessados gratuitamente, sem assinatura.</p>
          <Button asChild variant="outline" className="mt-3 rounded-xl"><Link to="/reservas">Ir para a Lista de espera (gratuita)</Link></Button>
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          <button onClick={signOut} className="hover:underline">
            Sair da conta
          </button>
        </p>
      </div>
    </div>
  );
}
