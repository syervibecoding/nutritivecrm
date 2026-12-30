import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { currencyToWords, formatBRL } from "./extenso";
import { escapeHtml } from "./sanitize";

export type DocumentKind = "anamnese" | "prontuario" | "orientacao" | "manipulado" | "pedido_exame" | "atestado" | "recibo";

export const DOCUMENT_KINDS: Record<DocumentKind, { label: string; plural: string; defaultTitle: string; releasable: boolean; appendTemplates: boolean }> = {
  anamnese: { label: "Anamnese", plural: "Anamneses", defaultTitle: "Anamnese", releasable: false, appendTemplates: true },
  prontuario: { label: "Prontuário", plural: "Registros de prontuário", defaultTitle: "Prontuário", releasable: false, appendTemplates: true },
  orientacao: { label: "Orientação", plural: "Orientações nutricionais", defaultTitle: "Orientação nutricional", releasable: true, appendTemplates: true },
  manipulado: { label: "Manipulado", plural: "Fórmulas manipuladas", defaultTitle: "Formulação", releasable: true, appendTemplates: true },
  pedido_exame: { label: "Pedido de exame", plural: "Pedidos de exames", defaultTitle: "Solicitação de exames", releasable: true, appendTemplates: true },
  atestado: { label: "Atestado / declaração", plural: "Atestados e declarações", defaultTitle: "Declaração", releasable: true, appendTemplates: false },
  recibo: { label: "Recibo", plural: "Recibos", defaultTitle: "Recibo", releasable: true, appendTemplates: false },
};

export interface TagContext {
  patientName: string;
  patientDocument?: string | null;
  professionalName?: string | null;
  professionalCouncil?: string | null;
  professionalDocument?: string | null;
  documentDate: Date;
  amount?: number;
  service?: string;
}

export const TAGS: { tag: string; label: string; kinds?: DocumentKind[] }[] = [
  { tag: "{{NOME_PACIENTE}}", label: "Nome do paciente" },
  { tag: "{{CPF_PACIENTE}}", label: "CPF do paciente" },
  { tag: "{{DATA_DOCUMENTO}}", label: "Data do documento" },
  { tag: "{{NOME_NUTRI}}", label: "Seu nome" },
  { tag: "{{CRN}}", label: "Seu CRN" },
  { tag: "{{DOC_NUTRI}}", label: "Seu CPF/CNPJ", kinds: ["recibo"] },
  { tag: "{{VALOR}}", label: "Valor", kinds: ["recibo"] },
  { tag: "{{VALOR_EXTENSO}}", label: "Valor por extenso", kinds: ["recibo"] },
  { tag: "{{SERVICO}}", label: "Serviço", kinds: ["recibo"] },
];

const BLANK = "________________";

/** Troca as tags pelos valores. Campos vazios viram uma linha para preencher à mão. */
export function resolveTags(content: string, ctx: TagContext): string {
  const v = (s: string | null | undefined) => (s && s.trim() ? escapeHtml(s.trim()) : BLANK);
  const map: Record<string, string> = {
    "{{NOME_PACIENTE}}": v(ctx.patientName),
    "{{CPF_PACIENTE}}": v(ctx.patientDocument),
    "{{DATA_DOCUMENTO}}": format(ctx.documentDate, "d 'de' MMMM 'de' yyyy", { locale: ptBR }),
    "{{NOME_NUTRI}}": v(ctx.professionalName),
    "{{CRN}}": v(ctx.professionalCouncil),
    "{{DOC_NUTRI}}": v(ctx.professionalDocument),
    "{{VALOR}}": ctx.amount ? formatBRL(ctx.amount) : BLANK,
    "{{VALOR_EXTENSO}}": ctx.amount ? currencyToWords(ctx.amount) : BLANK,
    "{{SERVICO}}": v(ctx.service),
  };
  return content.replace(/\{\{[A-Z_]+\}\}/g, (t) => map[t] ?? t);
}

/** Cabeçalho de um bloco acrescentado ao prontuário, como num diário de evolução. */
export function entryHeader(now: Date) {
  return `<p><strong>Registro de ${format(now, "dd/MM/yyyy 'às' HH:mm")}</strong></p>`;
}

export interface BuiltinTemplate { id: string; kind: DocumentKind; name: string; content: string }

const sections = (titles: string[]) => titles.map((t) => `<h3>${t}</h3><p></p>`).join("");

/** Modelos que acompanham o sistema. Textos próprios; a estrutura do prontuário segue os itens da Resolução CFN 594/2017. */
export const BUILTIN_TEMPLATES: BuiltinTemplate[] = [
  { id: "pront-primeira", kind: "prontuario", name: "Primeira consulta", content: sections([
    "Identificação e motivo da consulta", "Triagem / risco nutricional", "Anamnese alimentar e nutricional",
    "Avaliação do estado nutricional (antropometria, exame físico, exames)", "Diagnóstico nutricional",
    "Necessidades nutricionais", "Prescrição dietética e conduta", "Orientações e próximos passos",
  ]) },
  { id: "pront-retorno", kind: "prontuario", name: "Retorno", content: sections([
    "Adesão e tolerância ao plano", "Evolução (antropometria, exame físico, exames)", "Diagnóstico nutricional na reavaliação",
    "Alteração ou manutenção da conduta", "Observações",
  ]) },
  { id: "pront-breve", kind: "prontuario", name: "Evolução breve", content: sections(["Evolução", "Conduta"]) },
  { id: "anam-geral", kind: "anamnese", name: "Anamnese geral", content: sections([
    "Objetivo e queixa principal", "História clínica e familiar", "Medicamentos e suplementos em uso",
    "Alergias e intolerâncias", "Funcionamento intestinal", "Sono e estresse", "Atividade física",
    "Consumo de água e bebidas", "Rotina e local das refeições", "Recordatório de 24 horas", "Preferências e aversões",
  ]) },
  { id: "anam-esportiva", kind: "anamnese", name: "Anamnese esportiva", content: sections([
    "Modalidade, frequência e horário dos treinos", "Objetivo de desempenho e composição corporal",
    "Alimentação antes, durante e depois do treino", "Suplementos em uso", "Hidratação e sudorese", "Lesões e recuperação",
  ]) },
  { id: "orient-hidratacao", kind: "orientacao", name: "Hidratação", content:
    "<h3>Hidratação</h3><ul><li>Tenha sempre uma garrafa de água por perto e beba ao longo do dia, sem esperar a sede.</li><li>Aumente a ingestão em dias quentes e quando praticar atividade física.</li><li>Prefira água a sucos e refrigerantes. Chás sem açúcar também contam.</li><li>A urina clara é um bom sinal de que você está bem hidratado.</li></ul>" },
  { id: "orient-rotina", kind: "orientacao", name: "Rotina alimentar saudável", content:
    "<h3>No dia a dia</h3><ul><li>Faça dos alimentos in natura e minimamente processados a base das refeições.</li><li>Use óleos, sal e açúcar com moderação ao cozinhar.</li><li>Limite os ultraprocessados, como biscoitos recheados, salgadinhos e refrigerantes.</li><li>Coma devagar, com atenção e, sempre que possível, em companhia.</li><li>Planeje as compras e o preparo das refeições da semana.</li></ul><p>Baseado no Guia Alimentar para a População Brasileira (Ministério da Saúde, 2014).</p>" },
  { id: "manip-branco", kind: "manipulado", name: "Estrutura de fórmula", content:
    "<h3>Composição</h3><ul><li>Ativo — dose</li></ul><p><strong>Forma farmacêutica e quantidade:</strong> </p><p><strong>Posologia:</strong> </p><p><strong>Observações:</strong> </p>" },
  { id: "atest-comparecimento", kind: "atestado", name: "Declaração de comparecimento", content:
    "<p>Declaro, para os devidos fins, que <strong>{{NOME_PACIENTE}}</strong>, CPF {{CPF_PACIENTE}}, compareceu a consulta nutricional nesta data, {{DATA_DOCUMENTO}}, no período de ____ às ____.</p>" },
  { id: "atest-acompanhamento", kind: "atestado", name: "Declaração de acompanhamento", content:
    "<p>Declaro, para os devidos fins, que <strong>{{NOME_PACIENTE}}</strong>, CPF {{CPF_PACIENTE}}, está em acompanhamento nutricional comigo desde ____/____/______.</p>" },
  { id: "recibo-padrao", kind: "recibo", name: "Recibo padrão", content:
    "<p>Recebi de <strong>{{NOME_PACIENTE}}</strong>, CPF {{CPF_PACIENTE}}, a quantia de <strong>{{VALOR}}</strong> ({{VALOR_EXTENSO}}), referente a {{SERVICO}}.</p><p>Para clareza, firmo o presente recibo.</p><p>{{NOME_NUTRI}} — {{CRN}} — CPF/CNPJ {{DOC_NUTRI}}</p>" },
  { id: "pedido-rotina", kind: "pedido_exame", name: "Rotina laboratorial", content:
    "<p>Solicito para <strong>{{NOME_PACIENTE}}</strong> os seguintes exames:</p><ul><li>Hemograma completo</li><li>Glicemia de jejum</li><li>Hemoglobina glicada (HbA1c)</li><li>Colesterol total e frações (HDL, LDL, VLDL)</li><li>Triglicerídeos</li><li>TSH e T4 livre</li><li>Ferritina</li><li>Vitamina D (25-OH)</li><li>Vitamina B12</li><li>Creatinina e ureia</li><li>TGO (AST) e TGP (ALT)</li></ul><p>Indicação: avaliação do estado nutricional.</p>" },
];

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Modelos prontos que ainda valem: um modelo próprio de mesmo tipo e nome substitui o pronto. */
export function visibleBuiltins(mine: { kind: string; name: string }[], kind?: DocumentKind) {
  return BUILTIN_TEMPLATES.filter((b) => (!kind || b.kind === kind) && !mine.some((m) => m.kind === b.kind && sameName(m.name, b.name)));
}

/** O modelo próprio é uma versão editada de um modelo pronto? */
export function customizesBuiltin(t: { kind: string; name: string }) {
  return BUILTIN_TEMPLATES.some((b) => b.kind === t.kind && sameName(b.name, t.name));
}

/** Monta o texto de um pedido a partir dos exames marcados. */
export function examRequestHtml(exams: string[], clinicalIndication?: string) {
  const list = exams.map((e) => `<li>${escapeHtml(e)}</li>`).join("");
  return `<p>Solicito os seguintes exames para <strong>{{NOME_PACIENTE}}</strong>:</p><ul>${list}</ul>${clinicalIndication ? `<p><strong>Indicação clínica:</strong> ${escapeHtml(clinicalIndication)}</p>` : ""}`;
}
