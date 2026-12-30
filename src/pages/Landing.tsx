import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Leaf,
  Users,
  MessageCircle,
  Calendar,
  Package,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  BarChart3,
  Shield,
  Star,
} from "lucide-react";

const features = [
  { icon: Users, title: "Gestão de Pacientes", desc: "Cadastro completo com dados, pacotes e histórico clínico organizado." },
  { icon: Calendar, title: "Agenda Inteligente", desc: "Visualize todos os acompanhamentos em um calendário unificado." },
  { icon: MessageCircle, title: "WhatsApp Automatizado", desc: "Templates personalizáveis enviados no momento certo, com um clique." },
  { icon: Package, title: "Pacotes Flexíveis", desc: "Crie combos sob medida — avulsas, mensais ou ciclos completos." },
  { icon: BarChart3, title: "Métricas em Tempo Real", desc: "Receita ativa, inadimplência e ciclos finalizando em um só painel." },
  { icon: Shield, title: "Dados Protegidos", desc: "Criptografia, isolamento por profissional e backups automáticos." },
];

const steps = [
  { num: "01", title: "Cadastre o paciente", desc: "Dados básicos, pacote contratado e data da primeira consulta." },
  { num: "02", title: "Acompanhe o ciclo", desc: "A timeline de follow-ups é gerada automaticamente para você." },
  { num: "03", title: "Envie no momento certo", desc: "Mensagens prontas via WhatsApp, com personalização automática." },
];

const testimonials = [
  { name: "Dra. Camila Rocha", role: "Nutricionista Clínica", text: "Economizo duas horas por dia desde que comecei a usar. O follow-up roda sozinho.", stars: 5 },
  { name: "Dr. Lucas Mendes", role: "Nutricionista Esportivo", text: "Acompanho todos os atletas sem perder um único prazo. Mudou minha rotina.", stars: 5 },
  { name: "Dra. Ana Paula", role: "Nutricionista Funcional", text: "A interface é elegante e direta. Meus pacientes notam o cuidado no atendimento.", stars: 5 },
];

const stats = [
  { value: "+500", label: "Nutricionistas" },
  { value: "12k", label: "Pacientes ativos" },
  { value: "98%", label: "Retenção mensal" },
  { value: "2h", label: "Economizadas/dia" },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground antialiased">
      {/* Nav */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border/40 bg-background/70 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-primary/10 ring-1 ring-primary/15">
              <Leaf className="h-4 w-4 text-primary" />
            </div>
            <span className="type-section-title tracking-tight text-foreground">Nutritive</span>
            <span className="ml-1 rounded-full border border-border/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">CRM</span>
          </div>
          <nav className="hidden items-center gap-10 md:flex">
            {[
              { href: "#features", label: "Recursos" },
              { href: "#how", label: "Como funciona" },
              { href: "#testimonials", label: "Depoimentos" },
            ].map((l) => (
              <a key={l.href} href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" className="hidden rounded-xl text-sm sm:inline-flex" onClick={() => navigate("/login")}>
              Entrar
            </Button>
            <Button className="rounded-xl shadow-sm" onClick={() => navigate("/signup")}>
              Começar <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-36 pb-24 lg:pt-44 lg:pb-32">
        <div className="absolute inset-0 gradient-mesh" />
        <div className="absolute inset-0 grain opacity-50" />
        <div className="relative mx-auto max-w-6xl px-6 lg:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/60 px-3.5 py-1.5 text-xs text-muted-foreground backdrop-blur">
              <Sparkles className="h-3 w-3 text-accent" />
              <span>Plataforma feita para nutricionistas</span>
              <span className="h-1 w-1 rounded-full bg-border" />
              <span className="font-medium text-foreground">v2.0</span>
            </div>
            <h1 className="animate-fade-up delay-100 mt-8 text-balance font-display text-5xl font-medium leading-[1.05] tracking-tight sm:text-6xl lg:text-[80px]">
              O cuidado nutricional,<br />
              <span className="italic text-primary">organizado com elegância.</span>
            </h1>
            <p className="animate-fade-up delay-200 mx-auto mt-7 max-w-xl text-balance text-base leading-relaxed text-muted-foreground sm:text-lg">
              Nutritive automatiza o follow-up, organiza a agenda e mantém o relacionamento com seus pacientes
              vivo — sem você precisar pensar nisso.
            </p>
            <div className="animate-fade-up delay-300 mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="rounded-xl px-7 text-base shadow-lg shadow-primary/20" onClick={() => navigate("/signup")}>
                Assinar por R$ 49,90/mês <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button size="lg" variant="ghost" className="rounded-xl px-6 text-base text-muted-foreground hover:text-foreground" onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}>
                Ver recursos →
              </Button>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-muted-foreground">
              {["Acesso imediato", "Cancele quando quiser", "Setup em 2 minutos"].map((t) => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary" /> {t}
                </span>
              ))}
            </div>
          </div>

          {/* Stats strip */}
          <div className="mx-auto mt-24 grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border/40 bg-border/40 sm:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="bg-card/80 px-6 py-7 text-center backdrop-blur">
                <div className="font-display text-3xl font-semibold tracking-tight text-foreground">{s.value}</div>
                <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative py-28">
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary/70">Recursos</span>
            <h2 className="mt-4 font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Tudo o que você precisa.<br />
              <span className="text-muted-foreground">Nada do que não precisa.</span>
            </h2>
          </div>
          <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-border/40 bg-border/40 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="group relative bg-card/90 p-8 transition-colors hover:bg-card">
                <div className="mb-6 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/10 transition-all group-hover:scale-105 group-hover:bg-primary/15">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-medium tracking-tight">{f.title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How */}
      <section id="how" className="relative border-y border-border/40 bg-muted/30 py-28">
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary/70">Como funciona</span>
            <h2 className="mt-4 font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Simples, do início ao fim.
            </h2>
          </div>
          <div className="mt-16 grid gap-10 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.num} className="relative">
                <div className="flex items-baseline gap-4">
                  <span className="font-display text-5xl font-light text-primary/40">{s.num}</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <h3 className="mt-6 font-display text-2xl font-medium tracking-tight">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-28">
        <div className="mx-auto max-w-6xl px-6 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-primary/70">Depoimentos</span>
            <h2 className="mt-4 font-display text-4xl font-medium tracking-tight sm:text-5xl">
              Adorado por quem cuida.
            </h2>
          </div>
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {testimonials.map((t) => (
              <Card key={t.name} className="card-elevated">
                <CardContent className="flex h-full flex-col p-7">
                  <div className="flex gap-0.5">
                    {Array.from({ length: t.stars }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-accent text-accent" />
                    ))}
                  </div>
                  <p className="mt-5 flex-1 font-display text-lg font-light italic leading-relaxed text-foreground/90">
                    "{t.text}"
                  </p>
                  <div className="mt-6 flex items-center gap-3 border-t border-border/60 pt-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-semibold text-primary">
                      {t.name.split(" ").slice(-1)[0][0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.role}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-border/40 py-28">
        <div className="absolute inset-0 gradient-mesh opacity-70" />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <Badge variant="secondary" className="rounded-full border border-border/60 bg-background/60 px-3 py-1 text-[10px] font-medium uppercase tracking-wider backdrop-blur">
            <Sparkles className="mr-1 h-3 w-3 text-accent" /> Comece hoje
          </Badge>
          <h2 className="mt-6 font-display text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
            Seu consultório merece<br />
            <span className="italic text-primary">um sistema à altura.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-md text-balance text-muted-foreground">
            Acesso completo à plataforma por <strong className="font-medium text-foreground">R$ 49,90/mês</strong>. Cancele quando quiser.
          </p>
          <Button size="lg" className="mt-9 rounded-xl px-9 text-base shadow-lg shadow-primary/20" onClick={() => navigate("/signup")}>
            Criar conta e assinar <ArrowRight className="ml-2 h-4 w-4" />
          </Button>

        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 sm:flex-row lg:px-10">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-primary/10">
              <Leaf className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="font-display text-sm font-semibold">Nutritive CRM</span>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Nutritive. Cuidado, organizado.</p>
        </div>
      </footer>
    </div>
  );
}
