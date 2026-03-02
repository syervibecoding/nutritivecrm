import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCreatePatient } from "@/hooks/usePatients";
import { usePackages } from "@/hooks/usePackages";

const schema = z.object({
  name: z.string().min(2, "Nome é obrigatório"),
  phone: z.string().min(8, "Telefone é obrigatório"),
  email: z.string().email("Email inválido").or(z.literal("")),
  birth_date: z.string().optional(),
  first_consultation_date: z.string().min(1, "Data da consulta é obrigatória"),
  package_id: z.string().min(1, "Selecione um pacote"),
});

type FormData = z.infer<typeof schema>;

export default function NewPatient() {
  const navigate = useNavigate();
  const createPatient = useCreatePatient();
  const { data: packages = [] } = usePackages();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      birth_date: "",
      first_consultation_date: new Date().toISOString().split("T")[0],
      package_id: "",
    },
  });

  async function onSubmit(values: FormData) {
    try {
      await createPatient.mutateAsync({
        name: values.name,
        phone: values.phone,
        email: values.email || null,
        birth_date: values.birth_date || null,
        first_consultation_date: values.first_consultation_date,
        package_id: values.package_id,
      });
      toast.success("Paciente cadastrado com sucesso!");
      navigate("/pacientes");
    } catch (err) {
      toast.error("Erro ao cadastrar paciente");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Novo Paciente</h1>
        <p className="mt-1 text-muted-foreground">Cadastre um paciente e o acompanhamento será calculado automaticamente</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Dados do Paciente</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome completo</FormLabel>
                      <FormControl><Input placeholder="Maria Silva" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone (WhatsApp)</FormLabel>
                      <FormControl><Input placeholder="5511999999999" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl><Input type="email" placeholder="email@exemplo.com" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="birth_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data de Nascimento</FormLabel>
                      <FormControl><Input type="date" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="first_consultation_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Data da Primeira Consulta</FormLabel>
                      <FormControl><Input type="date" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="package_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Pacote</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger><SelectValue placeholder="Selecione um pacote" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {packages.map((pkg) => (
                            <SelectItem key={pkg.id} value={pkg.id}>{pkg.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button type="submit" disabled={createPatient.isPending}>
                  {createPatient.isPending ? "Salvando..." : "Cadastrar Paciente"}
                </Button>
                <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
