import { allAnswered, type Answers, type QContext, type QResult, type Question, type QuestionnaireDef } from "./engine";

const yn = (yes: number, no = 0) => [{ label: "Não", value: no }, { label: "Sim", value: yes }];
const fmt = (v: number, d = 2) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

/* ---------- FINDRISC ---------- */
const findrisc: QuestionnaireDef = {
  key: "findrisc",
  name: "FINDRISC — risco de diabetes tipo 2",
  description: "Estima o risco de desenvolver diabetes tipo 2 em 10 anos. Idade, IMC e cintura são preenchidos com os dados do paciente quando existem.",
  reference: "Lindström J, Tuomilehto J. Diabetes Care, 2003. Recomendado pela Sociedade Brasileira de Diabetes.",
  trackScore: true,
  questions: [
    { id: "age", text: "Idade", type: "single", options: [{ label: "Menos de 45 anos", value: 0 }, { label: "45 a 54 anos", value: 2 }, { label: "55 a 64 anos", value: 3 }, { label: "Mais de 64 anos", value: 4 }] },
    { id: "bmi", text: "IMC", type: "single", options: [{ label: "Menos de 25", value: 0 }, { label: "25 a 30", value: 1 }, { label: "Mais de 30", value: 3 }] },
    { id: "waist", text: "Circunferência da cintura", type: "single", options: [
      { label: "Homens < 94 cm · Mulheres < 80 cm", value: 0 }, { label: "Homens 94–102 cm · Mulheres 80–88 cm", value: 3 }, { label: "Homens > 102 cm · Mulheres > 88 cm", value: 4 },
    ] },
    { id: "activity", text: "Pratica pelo menos 30 minutos de atividade física por dia, no trabalho ou no lazer?", type: "single", options: [{ label: "Sim", value: 0 }, { label: "Não", value: 2 }] },
    { id: "veg", text: "Com que frequência come verduras, legumes ou frutas?", type: "single", options: [{ label: "Todos os dias", value: 0 }, { label: "Nem todos os dias", value: 1 }] },
    { id: "bp", text: "Já tomou remédio para pressão alta regularmente?", type: "single", options: yn(2) },
    { id: "glucose", text: "Já teve glicose alta num exame, numa doença ou na gravidez?", type: "single", options: yn(5) },
    { id: "family", text: "Algum familiar tem ou teve diabetes (tipo 1 ou 2)?", type: "single", options: [
      { label: "Não", value: 0 }, { label: "Sim: avós, tios ou primos de 1º grau", value: 3 }, { label: "Sim: pais, irmãos ou filhos", value: 5 },
    ] },
  ],
  prefill: (c) => {
    const a: Answers = {};
    if (c.age !== null) a.age = c.age < 45 ? 0 : c.age < 55 ? 2 : c.age < 65 ? 3 : 4;
    if (c.bmi) a.bmi = c.bmi < 25 ? 0 : c.bmi <= 30 ? 1 : 3;
    if (c.waistCm && c.sex) {
      const [lo, hi] = c.sex === "masculino" ? [94, 102] : [80, 88];
      a.waist = c.waistCm < lo ? 0 : c.waistCm <= hi ? 3 : 4;
    }
    return a;
  },
  compute(a) {
    if (!allAnswered(this.questions, a)) return null;
    const score = this.questions.reduce((s, q) => s + (a[q.id] ?? 0), 0);
    const band = score < 7 ? { label: "Risco baixo (cerca de 1 em 100)", level: "ok" as const }
      : score <= 11 ? { label: "Risco levemente aumentado (cerca de 1 em 25)", level: "warn" as const }
      : score <= 14 ? { label: "Risco moderado (cerca de 1 em 6)", level: "warn" as const }
      : score <= 20 ? { label: "Risco alto (cerca de 1 em 3)", level: "bad" as const }
      : { label: "Risco muito alto (cerca de 1 em 2)", level: "bad" as const };
    return { score, scoreText: `${score} de 26 pontos`, ...band, guidance: score >= 12 ? "Pontuação a partir de 12: considere pedir glicemia de jejum e HbA1c." : undefined };
  },
};

/* ---------- FIB-4 ---------- */
const fib4: QuestionnaireDef = {
  key: "fib4",
  name: "FIB-4 — fibrose hepática",
  description: "Índice para estimar a probabilidade de fibrose hepática avançada, útil na esteatose (MASLD). Usa idade, TGO, TGP e plaquetas.",
  reference: "Sterling RK et al., Hepatology 2006; pontos de corte para MASLD: Shah AG et al., 2009 e McPherson S et al., 2017 (65 anos ou mais).",
  trackScore: true,
  questions: [
    { id: "age", text: "Idade", type: "number", unit: "anos" },
    { id: "ast", text: "TGO (AST)", type: "number", unit: "U/L" },
    { id: "alt", text: "TGP (ALT)", type: "number", unit: "U/L" },
    { id: "plt", text: "Plaquetas", type: "number", unit: "mil/mm³", help: "Ex.: 250 (para 250.000/mm³). Valores digitados por inteiro são convertidos." },
  ],
  prefill: (c) => (c.age !== null ? { age: c.age } : {}),
  compute(a) {
    const { age, ast, alt } = a;
    let plt = a.plt;
    if (!age || !ast || !alt || !plt) return null;
    if (plt >= 1000) plt = plt / 1000;
    const score = Math.round(((age * ast) / (plt * Math.sqrt(alt))) * 100) / 100;
    const low = age >= 65 ? 2.0 : 1.3;
    const r: Pick<QResult, "label" | "level"> = score < low ? { label: "Baixa probabilidade de fibrose avançada", level: "ok" }
      : score > 2.67 ? { label: "Alta probabilidade de fibrose avançada", level: "bad" }
      : { label: "Resultado indeterminado", level: "warn" };
    return { score, scoreText: fmt(score), ...r, details: [`Pontos de corte: < ${fmt(low, 1)} baixa · > 2,67 alta${age >= 65 ? " (corte inferior ajustado para 65 anos ou mais)" : ""}.`],
      guidance: r.level === "ok" ? undefined : "Encaminhe para avaliação médica (elastografia ou outro método)." };
  },
};

/* ---------- SARC-F + SARC-CalF ---------- */
const sarc: QuestionnaireDef = {
  key: "sarcf",
  name: "SARC-F e SARC-CalF — sarcopenia",
  description: "Triagem de risco de sarcopenia. Com a circunferência da panturrilha, calcula também o SARC-CalF, mais sensível.",
  reference: "Malmstrom TK, Morley JE. J Am Med Dir Assoc, 2013. SARC-CalF: Barbosa-Silva TG et al., J Am Med Dir Assoc, 2016.",
  trackScore: true,
  questions: [
    { id: "strength", text: "Quanta dificuldade tem para levantar e carregar cerca de 4,5 kg?", type: "single", options: [{ label: "Nenhuma", value: 0 }, { label: "Alguma", value: 1 }, { label: "Muita ou não consegue", value: 2 }] },
    { id: "walk", text: "Quanta dificuldade tem para atravessar um cômodo andando?", type: "single", options: [{ label: "Nenhuma", value: 0 }, { label: "Alguma", value: 1 }, { label: "Muita, usa apoio ou não consegue", value: 2 }] },
    { id: "chair", text: "Quanta dificuldade tem para levantar de uma cadeira ou da cama?", type: "single", options: [{ label: "Nenhuma", value: 0 }, { label: "Alguma", value: 1 }, { label: "Muita ou não consegue sem ajuda", value: 2 }] },
    { id: "stairs", text: "Quanta dificuldade tem para subir um lance de 10 degraus?", type: "single", options: [{ label: "Nenhuma", value: 0 }, { label: "Alguma", value: 1 }, { label: "Muita ou não consegue", value: 2 }] },
    { id: "falls", text: "Quantas vezes caiu no último ano?", type: "single", options: [{ label: "Nenhuma", value: 0 }, { label: "1 a 3 vezes", value: 1 }, { label: "4 ou mais vezes", value: 2 }] },
    { id: "calf", text: "Circunferência da panturrilha (opcional)", type: "number", unit: "cm" },
  ],
  prefill: (c) => (c.calfCm ? { calf: c.calfCm } : {}),
  compute(a, c) {
    const base = this.questions.filter((q) => q.id !== "calf");
    if (!allAnswered(base, a)) return null;
    const score = base.reduce((s, q) => s + (a[q.id] ?? 0), 0);
    const details = [`SARC-F: ${score} de 10 (${score >= 4 ? "sugestivo de sarcopenia" : "sem sinal de sarcopenia"}).`];
    let level: QResult["level"] = score >= 4 ? "bad" : "ok";
    let label = score >= 4 ? "Risco de sarcopenia" : "Sem indicação de sarcopenia";
    if (a.calf && c.sex) {
      const cut = c.sex === "masculino" ? 34 : 33;
      const calF = score + (a.calf <= cut ? 10 : 0);
      details.push(`SARC-CalF: ${calF} de 20 (panturrilha ${a.calf <= cut ? "≤" : ">"} ${cut} cm). A partir de 11, risco de sarcopenia.`);
      level = calF >= 11 ? "bad" : "ok";
      label = calF >= 11 ? "Risco de sarcopenia" : "Sem indicação de sarcopenia";
    }
    return { score, scoreText: `SARC-F ${score}/10`, label, level, details, guidance: level === "bad" ? "Confirme com força de preensão palmar e avaliação de massa muscular (EWGSOP2)." : undefined };
  },
};

/* ---------- Cronotipo (MEQ reduzido) ---------- */
const chronotype: QuestionnaireDef = {
  key: "rmeq",
  name: "Cronotipo — questionário reduzido de matutinidade",
  description: "Cinco perguntas que identificam se a pessoa é mais matutina ou vespertina, para ajustar horários de refeições, treino e sono.",
  reference: "Adan A, Almirall H. Personality and Individual Differences, 1991 (versão reduzida do MEQ de Horne e Östberg, 1976).",
  trackScore: true,
  questions: [
    { id: "wake", text: "Se pudesse planejar o dia livremente, a que horas acordaria?", type: "single", options: [
      { label: "5h00 às 6h30", value: 5 }, { label: "6h30 às 7h45", value: 4 }, { label: "7h45 às 9h45", value: 3 }, { label: "9h45 às 11h00", value: 2 }, { label: "11h00 ao meio-dia", value: 1 },
    ] },
    { id: "tired", text: "Na primeira meia hora depois de acordar, como se sente?", type: "single", options: [
      { label: "Muito cansado", value: 1 }, { label: "Um pouco cansado", value: 2 }, { label: "Razoavelmente disposto", value: 3 }, { label: "Muito disposto", value: 4 },
    ] },
    { id: "bed", text: "A que horas da noite sente cansaço e vontade de dormir?", type: "single", options: [
      { label: "20h00 às 21h00", value: 5 }, { label: "21h00 às 22h15", value: 4 }, { label: "22h15 às 0h45", value: 3 }, { label: "0h45 às 2h00", value: 2 }, { label: "2h00 às 3h00", value: 1 },
    ] },
    { id: "peak", text: "Em que horário do dia se sente no seu melhor?", type: "single", options: [
      { label: "5h00 às 8h00", value: 5 }, { label: "8h00 às 10h00", value: 4 }, { label: "10h00 às 17h00", value: 3 }, { label: "17h00 às 22h00", value: 2 }, { label: "22h00 às 5h00", value: 1 },
    ] },
    { id: "self", text: "Você se considera uma pessoa…", type: "single", options: [
      { label: "Claramente matutina", value: 6 }, { label: "Mais matutina que vespertina", value: 4 }, { label: "Mais vespertina que matutina", value: 2 }, { label: "Claramente vespertina", value: 0 },
    ] },
  ],
  compute(a) {
    if (!allAnswered(this.questions, a)) return null;
    const score = this.questions.reduce((s, q) => s + (a[q.id] ?? 0), 0);
    const label = score <= 7 ? "Vespertino extremo" : score <= 11 ? "Moderadamente vespertino" : score <= 17 ? "Intermediário" : score <= 21 ? "Moderadamente matutino" : "Matutino extremo";
    const evening = score <= 11;
    return {
      score, scoreText: `${score} de 25 pontos`, label, level: "info",
      guidance: evening
        ? "Sugestão: respeitar um café da manhã mais leve se houver pouca fome, distribuir melhor a energia entre almoço e lanche da tarde e evitar refeições volumosas perto da hora de dormir. Manter horários regulares mesmo nos fins de semana."
        : score >= 18
          ? "Sugestão: concentrar mais energia no café da manhã e no almoço, com jantar mais leve e cedo. Treinos pela manhã tendem a encaixar melhor na rotina."
          : "Sugestão: distribuição equilibrada da energia ao longo do dia, com horários regulares de refeições e sono.",
    };
  },
};

/* ---------- NRS-2002 ---------- */
const nrs: QuestionnaireDef = {
  key: "nrs2002",
  name: "NRS-2002 — risco nutricional (adultos hospitalizados)",
  description: "Use quando a triagem inicial tiver alguma resposta \"sim\": IMC abaixo de 20,5, perda de peso nos últimos 3 meses, ingestão reduzida na última semana ou doença grave.",
  reference: "Kondrup J et al. Clinical Nutrition, 2003 (ESPEN).",
  trackScore: true,
  questions: [
    { id: "status", text: "Prejuízo do estado nutricional", type: "single", options: [
      { label: "Ausente: estado nutricional normal", value: 0 },
      { label: "Leve: perda > 5% em 3 meses ou ingestão de 50–75% da necessidade na última semana", value: 1 },
      { label: "Moderado: perda > 5% em 2 meses, ou IMC 18,5–20,5 com estado geral prejudicado, ou ingestão de 25–60%", value: 2 },
      { label: "Grave: perda > 5% em 1 mês (> 15% em 3 meses), ou IMC < 18,5 com estado geral prejudicado, ou ingestão de 0–25%", value: 3 },
    ] },
    { id: "severity", text: "Gravidade da doença (aumento da necessidade)", type: "single", options: [
      { label: "Ausente: necessidade normal", value: 0 },
      { label: "Leve: fratura de quadril, doença crônica com complicação aguda (cirrose, DPOC, hemodiálise, diabetes, câncer)", value: 1 },
      { label: "Moderada: cirurgia abdominal de grande porte, AVC, pneumonia grave, neoplasia hematológica", value: 2 },
      { label: "Grave: traumatismo craniano, transplante de medula óssea, UTI (APACHE > 10)", value: 3 },
    ] },
    { id: "age70", text: "Idade de 70 anos ou mais", type: "single", options: yn(1) },
  ],
  prefill: (c) => (c.age !== null ? { age70: c.age >= 70 ? 1 : 0 } : {}),
  compute(a) {
    if (!allAnswered(this.questions, a)) return null;
    const score = (a.status ?? 0) + (a.severity ?? 0) + (a.age70 ?? 0);
    return score >= 3
      ? { score, scoreText: `${score} de 7 pontos`, label: "Em risco nutricional", level: "bad", guidance: "Iniciar plano de cuidado nutricional." }
      : { score, scoreText: `${score} de 7 pontos`, label: "Sem risco nutricional no momento", level: "ok", guidance: "Repetir a triagem semanalmente durante a internação." };
  },
};

/* ---------- Escala de Bristol ---------- */
const bristol: QuestionnaireDef = {
  key: "bristol",
  name: "Escala de Bristol — formato das fezes",
  description: "Classifica o formato predominante das fezes, para acompanhar o funcionamento intestinal.",
  reference: "Lewis SJ, Heaton KW. Scandinavian Journal of Gastroenterology, 1997.",
  trackScore: true,
  questions: [
    { id: "type", text: "Qual formato descreve melhor as fezes na maior parte das vezes?", type: "single", options: [
      { label: "Tipo 1: caroços duros e separados", value: 1 }, { label: "Tipo 2: formato de salsicha, mas encaroçado", value: 2 },
      { label: "Tipo 3: salsicha com rachaduras na superfície", value: 3 }, { label: "Tipo 4: salsicha ou cobra, lisa e macia", value: 4 },
      { label: "Tipo 5: pedaços macios com bordas definidas", value: 5 }, { label: "Tipo 6: pedaços fofos com bordas irregulares, pastoso", value: 6 },
      { label: "Tipo 7: aquoso, sem pedaços sólidos", value: 7 },
    ] },
    { id: "freq", text: "Quantas vezes evacua por semana?", type: "number", unit: "vezes" },
  ],
  compute(a) {
    if (a.type === undefined) return null;
    const t = a.type;
    const r: Pick<QResult, "label" | "level"> = t <= 2 ? { label: "Tendência à constipação", level: "warn" } : t <= 4 ? { label: "Formato considerado ideal", level: "ok" } : t === 5 ? { label: "Tendência a fezes amolecidas", level: "warn" } : { label: "Tendência à diarreia", level: "bad" };
    const details = a.freq !== undefined ? [`${a.freq} evacuações por semana${a.freq < 3 ? " (menos de 3: sinal de constipação)" : ""}.`] : undefined;
    return { score: t, scoreText: `Tipo ${t}`, ...r, details };
  },
};

/* ---------- Frequência alimentar ---------- */
const FREQ = [
  { label: "Nunca", value: 0 }, { label: "1 a 3 vezes por mês", value: 0.5 }, { label: "1 vez por semana", value: 1 },
  { label: "2 a 4 vezes por semana", value: 3 }, { label: "5 a 6 vezes por semana", value: 5.5 }, { label: "1 vez por dia", value: 7 },
  { label: "2 vezes ou mais por dia", value: 14 },
];
const FOOD_GROUPS: { section: string; items: [string, string][] }[] = [
  { section: "Feijão e outras leguminosas", items: [["feijao", "Feijão"], ["leguminosas", "Lentilha, grão-de-bico, ervilha ou soja"]] },
  { section: "Cereais, raízes e tubérculos", items: [["arroz", "Arroz"], ["pao", "Pão"], ["massa", "Macarrão"], ["tuberculos", "Batata, mandioca, inhame ou batata-doce"], ["aveia", "Aveia, granola ou outros cereais integrais"]] },
  { section: "Frutas", items: [["frutas", "Frutas frescas"], ["suco_natural", "Suco natural de fruta"]] },
  { section: "Verduras e legumes", items: [["folhas", "Verduras cruas (alface, rúcula, couve...)"], ["legumes", "Legumes (cenoura, abobrinha, brócolis...)"]] },
  { section: "Leite e derivados", items: [["leite", "Leite"], ["iogurte", "Iogurte"], ["queijo", "Queijo"]] },
  { section: "Carnes, peixes e ovos", items: [["carne", "Carne vermelha"], ["frango", "Frango"], ["peixe", "Peixe"], ["ovo", "Ovo"]] },
  { section: "Gorduras e oleaginosas", items: [["castanhas", "Castanhas, amendoim ou sementes"], ["azeite", "Azeite"], ["manteiga", "Manteiga ou margarina"]] },
  { section: "Ultraprocessados", items: [["refri", "Refrigerante ou suco de caixinha/pó"], ["biscoito", "Biscoito recheado, bolo pronto ou doces industrializados"], ["salgadinho", "Salgadinho de pacote"], ["embutidos", "Presunto, salsicha, linguiça ou mortadela"], ["prontos", "Congelados prontos, macarrão instantâneo ou fast food"]] },
  { section: "Doces e bebidas", items: [["doces", "Doces caseiros ou sobremesas"], ["acucar", "Açúcar adicionado ao café, chá ou suco"], ["cafe", "Café"], ["alcool", "Bebida alcoólica"]] },
];
const ffqQuestions: Question[] = FOOD_GROUPS.flatMap((g) => g.items.map(([id, text]) => ({ id, text, section: g.section, type: "single" as const, options: FREQ })));

const ffq: QuestionnaireDef = {
  key: "qfa",
  name: "Frequência alimentar",
  description: "Com que frequência a pessoa consome cada grupo de alimentos. O resultado soma as vezes por semana de cada grupo e aponta os marcadores de alimentação saudável e não saudável.",
  reference: "Marcadores de consumo regular (5 dias ou mais por semana) do Vigitel/Ministério da Saúde e do Guia Alimentar para a População Brasileira (2014).",
  questions: ffqQuestions,
  compute(a) {
    if (!allAnswered(this.questions, a)) return null;
    const perGroup = FOOD_GROUPS.map((g) => ({ group: g.section, times: g.items.reduce((s, [id]) => s + (a[id] ?? 0), 0) }));
    const t = (id: string) => a[id] ?? 0;
    const alerts: string[] = [];
    if (t("feijao") < 5) alerts.push("Feijão em menos de 5 dias por semana.");
    if (t("frutas") < 5) alerts.push("Frutas em menos de 5 dias por semana.");
    if (t("folhas") + t("legumes") < 5) alerts.push("Verduras e legumes em menos de 5 dias por semana.");
    if (t("refri") >= 5) alerts.push("Refrigerante ou suco artificial em 5 dias ou mais por semana.");
    const ultra = perGroup.find((g) => g.group === "Ultraprocessados")!.times;
    if (ultra >= 7) alerts.push(`Ultraprocessados cerca de ${fmt(ultra, 0)} vezes por semana.`);
    return {
      score: alerts.length, scoreText: `${alerts.length} ${alerts.length === 1 ? "alerta" : "alertas"}`,
      label: alerts.length === 0 ? "Marcadores de alimentação saudável em dia" : "Pontos de atenção na alimentação",
      level: alerts.length === 0 ? "ok" : alerts.length <= 2 ? "warn" : "bad",
      details: [...alerts, ...perGroup.map((g) => `${g.group}: ${fmt(g.times, 1)} vezes por semana`)],
    };
  },
};

export const BUILTIN_QUESTIONNAIRES: QuestionnaireDef[] = [findrisc, fib4, sarc, nrs, chronotype, bristol, ffq];
export const getBuiltin = (key: string) => BUILTIN_QUESTIONNAIRES.find((q) => q.key === key);
export type { QContext };
