import { useForm } from "react-hook-form";
import { todayIso } from "@/lib/dates";
import { DateInput } from "@/components/ui/date-input";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { useCreatePatient } from "@/hooks/usePatients";
import { usePackages } from "@/hooks/usePackages";

const schema = z.object({
  name: z.string().min(2, "Nome é obrigatório"),
  phone: z.string().min(8, "Telefone é obrigatório"),
  email: z.string().email("Email inválido").or(z.literal("")),
  birth_date: z.string().optional(),
  first_consultation_date: z.string().min(1, "Data da consulta é obrigatória"),
  package_id: z.string().min(1, "Selecione um pacote"),
  payment_method: z.string().optional(),
  installments: z.coerce.number().min(1).max(12).optional(),
  payment_status: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function NewPatient() {
  const navigate = useNavigate();
  const createPatient = useCreatePatient();
  const { data: packages = [] } = usePackages();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", email: "", birth_date: "", first_consultation_date: todayIso(), package_id: "", payment_method: "", installments: 1, payment_status: "pendente" },
  });

  const paymentMethod = form.watch("payment_method");

  async function onSubmit(values: FormData) {
    try {
      await createPatient.mutateAsync({
        name: values.name,
        phone: values.phone,
        email: values.email || null,
        birth_date: values.birth_date || null,
        first_consultation_date: values.first_consultation_date,
        package_id: values.package_id,
        payment_method: values.payment_method || null,
        installments: values.payment_method === "cartao" ? (values.installments || 1) : 1,
        payment_status: values.payment_status || "pendente",
      } as any);
      toast.success("Paciente cadastrado!");
      navigate("/pacientes");
    } catch { toast.error("Não foi possível cadastrar o paciente. Tente de novo."); }
  }

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="type-page-title">Novo Paciente</h1>
        <p className="mt-1 text-sm text-muted-foreground">Cadastre um paciente e o acompanhamento será calculado automaticamente</p>
      </div>

      <Card className="card-soft interactive-card">
        <CardContent className="p-4 sm:p-6">
          <h2 className="mb-5 type-section-title">Dados do Paciente</h2>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Nome completo</FormLabel><FormControl><Input className="rounded-xl" placeholder="Maria Silva" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem><FormLabel>Telefone (WhatsApp)</FormLabel><FormControl><Input className="rounded-xl" placeholder="5511999999999" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem><FormLabel>Email</FormLabel><FormControl><Input className="rounded-xl" type="email" placeholder="email@exemplo.com" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="birth_date" render={({ field }) => (
                  <FormItem><FormLabel>Data de Nascimento</FormLabel><FormControl><DateInput className="rounded-xl" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="first_consultation_date" render={({ field }) => (
                  <FormItem><FormLabel>Data da Primeira Consulta</FormLabel><FormControl><DateInput className="rounded-xl" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="package_id" render={({ field }) => (
                  <FormItem><FormLabel>Pacote</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Selecione um pacote" /></SelectTrigger></FormControl>
                      <SelectContent>{packages.map((pkg) => (<SelectItem key={pkg.id} value={pkg.id}>{pkg.name}</SelectItem>))}</SelectContent>
                    </Select><FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="payment_method" render={({ field }) => (
                  <FormItem><FormLabel>Forma de Pagamento</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="pix">PIX</SelectItem>
                        <SelectItem value="cartao">Cartão</SelectItem>
                        <SelectItem value="dinheiro">Dinheiro</SelectItem>
                        <SelectItem value="transferencia">Transferência</SelectItem>
                      </SelectContent>
                    </Select><FormMessage />
                  </FormItem>
                )} />
                {paymentMethod === "cartao" && (
                  <FormField control={form.control} name="installments" render={({ field }) => (
                    <FormItem><FormLabel>Parcelas</FormLabel>
                      <Select onValueChange={(v) => field.onChange(Number(v))} value={String(field.value || 1)}>
                        <FormControl><SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger></FormControl>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                            <SelectItem key={n} value={String(n)}>{n}x</SelectItem>
                          ))}
                        </SelectContent>
                      </Select><FormMessage />
                    </FormItem>
                  )} />
                )}
                <FormField control={form.control} name="payment_status" render={({ field }) => (
                  <FormItem><FormLabel>Status do Pagamento</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger className="rounded-xl"><SelectValue placeholder="Selecione" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="pendente">Pendente</SelectItem>
                        <SelectItem value="pago">Pago</SelectItem>
                        <SelectItem value="atrasado">Atrasado</SelectItem>
                      </SelectContent>
                    </Select><FormMessage />
                  </FormItem>
                )} />
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="submit" className="rounded-xl" disabled={createPatient.isPending}>{createPatient.isPending ? "Salvando..." : "Cadastrar Paciente"}</Button>
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => navigate(-1)}>Cancelar</Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
