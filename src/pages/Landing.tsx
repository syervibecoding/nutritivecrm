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
  ChevronRight,
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Gestão de Pacientes",
    desc: "Cadastro completo com dados, pacotes e histórico. Acompanhe cada paciente de perto.",
  },
  {
    icon: Calendar,
    title: "Agenda Inteligente",
    desc: "Visualize todos os acompanhamentos no calendário. Nunca perca um follow-up.",
  },
  {
    icon: MessageCircle,
    title: "Mensagens Automatizadas",
    desc: "Templates personalizáveis para WhatsApp. Envie com um clique no momento certo.",
  },
  {
    icon: Package,
    title: "Pacotes Flexíveis",
    desc: "Crie pacotes de consultas sob medida. Gerencie avulsas ou combos facilmente.",
  },
  {
    icon: BarChart3,
    title: "Dashboard Completo",
    desc: "Métricas em tempo real: pacientes ativos, tarefas pendentes, ciclos finalizando.",
  },
  {
    icon: Shield,
    title: "Dados Seguros",
    desc: "Seus dados protegidos na nuvem com criptografia e backups automáticos.",
  },
];

const steps = [
  { num: "01", title: "Cadastre seu paciente", desc: "Adicione dados, selecione o pacote e a data da primeira consulta." },
  { num: "02", title: "Acompanhamento automático", desc: "O sistema gera a timeline de follow-ups para cada etapa do tratamento." },
  { num: "03", title: "Envie mensagens", desc: "Com um clique, envie a mensagem personalizada via WhatsApp." },
];

const testimonials = [
  { name: "Dra. Camila Rocha", role: "Nutricionista Clínica", text: "O Nutritive CRM transformou minha rotina. Economizo 2h por dia com o follow-up automático.", stars: 5 },
  { name: "Dr. Lucas Mendes", role: "Nutricionista Esportivo", text: "Finalmente consigo acompanhar todos os meus atletas sem perder nenhum prazo.", stars: 5 },
  { name: "Dra. Ana Paula", role: "Nutricionista Funcional", text: "A interface é linda e intuitiva. Meus pacientes percebem a diferença no atendimento.", stars: 5 },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15">
              <Leaf className="h-4.5 w-4.5 text-primary" />
            </div>
            <span className="font-serif text-lg font-bold text-primary">Nutritive</span>
            <Badge variant="secondary" className="rounded-full text-[10px] font-medium">CRM</Badge>
          </div>
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#features" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Recursos</a>
            <a href="#how" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Como funciona</a>
            <a href="#testimonials" className="text-sm text-muted-foreground transition-colors hover:text-foreground">Depoimentos</a>
          </nav>
          <Button className="rounded-xl" onClick={() => navigate("/dashboard")}>
            Acessar Plataforma <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-32 pb-20">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.08),transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl px-6 text-center">
          <Badge variant="secondary" className="mb-6 rounded-full px-4 py-1.5 text-xs">
            <Sparkles className="mr-1.5 h-3 w-3 text-accent" /> Plataforma #1 para nutricionistas
          </Badge>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Gerencie seus pacientes com{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              inteligência
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Nutritive CRM automatiza o acompanhamento nutricional, organiza sua agenda e envia mensagens
            personalizadas via WhatsApp — tudo em um só lugar.
          </p>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Button size="lg" className="rounded-xl px-8 text-base" onClick={() => navigate("/dashboard")}>
              Começar Agora <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline" className="rounded-xl px-8 text-base" onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}>
              Ver Recursos
            </Button>
          </div>
          <div className="mt-12 flex items-center justify-center gap-8 text-sm text-muted-foreground">
            {["Grátis para começar", "Sem cartão de crédito", "Setup em 2 min"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-primary" /> {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <Badge variant="secondary" className="mb-4 rounded-full px-3 py-1 text-[11px]">Recursos</Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Tudo o que você precisa</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Ferramentas pensadas especificamente para o dia a dia do nutricionista.
            </p>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Card key={f.title} className="group card-soft transition-all duration-300 hover:shadow-[0_8px_32px_-8px_hsl(var(--primary)/0.12)]">
                <CardContent className="p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 transition-colors group-hover:bg-primary/15">
                    <f.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-y border-border/50 bg-muted/30 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <Badge variant="secondary" className="mb-4 rounded-full px-3 py-1 text-[11px]">Como funciona</Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Simples como deve ser</h2>
          </div>
          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <div key={s.num} className="relative flex flex-col items-center text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10">
                  <span className="font-serif text-2xl font-bold text-primary">{s.num}</span>
                </div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
                {i < steps.length - 1 && (
                  <ChevronRight className="absolute -right-4 top-8 hidden h-5 w-5 text-muted-foreground/40 md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <Badge variant="secondary" className="mb-4 rounded-full px-3 py-1 text-[11px]">Depoimentos</Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Amado por nutricionistas</h2>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {testimonials.map((t) => (
              <Card key={t.name} className="card-soft">
                <CardContent className="p-6">
                  <div className="mb-3 flex gap-0.5">
                    {Array.from({ length: t.stars }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-accent text-accent" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">"{t.text}"</p>
                  <div className="mt-4 border-t border-border pt-4">
                    <p className="text-sm font-semibold">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border/50 bg-muted/30 py-20">
        <div className="mx-auto max-w-2xl px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Pronto para transformar seu consultório?
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
            Junte-se a centenas de nutricionistas que já usam o Nutritive CRM para oferecer um atendimento
            excepcional.
          </p>
          <Button size="lg" className="mt-8 rounded-xl px-10 text-base" onClick={() => navigate("/dashboard")}>
            Começar Gratuitamente <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-primary" />
            <span className="font-serif text-sm font-semibold text-primary">Nutritive CRM</span>
          </div>
          <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Nutritive CRM. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
