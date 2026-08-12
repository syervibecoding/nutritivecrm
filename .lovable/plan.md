# Tipografia nova, temas de cor e movimento sutil

## 1. Nova tipografia (Sora + Manrope)

- Títulos em **Sora** (pesos 500/600, tracking levemente negativo em títulos grandes).
- Corpo em **Manrope** (400/500, 600 para rótulos e botões).
- Escala tipográfica consistente aplicada em todas as telas: página (título + subtítulo), seção, card, rótulo e número.
- Números financeiros e métricas ganham variante tabular (alinhamento perfeito de colunas), corrigindo o desalinhamento visto nos cards de pacotes.
- A serifa Fraunces sai da plataforma; a landing mantém o mesmo par para consistência de marca.

## 2. Aba de paletas (4 temas)

Nova página **Aparência** (acessível pela sidebar, em Configurações) com 4 cartões de tema clicáveis, cada um mostrando as cores e uma mini prévia:

1. **Oliva & Sálvia** — atual (padrão)
2. **Terracota & Sage** — quente, argila com verde calmo
3. **Floresta & Musgo** — verdes profundos, mais sóbrio
4. **Areia Quente** — neutros aquecidos, bem claro

- Troca instantânea, sem recarregar a página.
- Escolha salva por usuário e restaurada no próximo login.
- Todos os temas passam por checagem de contraste em texto, botões, badges de status (Em dia / Hoje / Atrasado) e gráficos.

## 3. Movimento sutil e elegante

- Entrada de página com fade-up curto; listas e grids de cards entram em leve cascata.
- Hover em cards: elevação e borda suaves; botões com resposta de escala mínima.
- Transições de estado (abas, modais, sheets) mais curtas e consistentes.
- Skeletons no lugar de telas vazias durante carregamento.
- Tudo respeita `prefers-reduced-motion`.

## 4. Onde aparece

Dashboard, Pacientes, Detalhe do paciente, Pacotes, Agenda, Mensagens, Configurações de ciclo, Assinatura, Login/Signup e Landing.

## Detalhes técnicos

- Fontes trocadas no `@import` do `src/index.css` e em `fontFamily` do `tailwind.config.ts` (`sans: Manrope`, `display/heading: Sora`).
- Cada paleta é um bloco de tokens HSL (`[data-theme="terracota"]` etc.) no `src/index.css`, sobrescrevendo as mesmas variáveis semânticas já existentes (`--background`, `--primary`, `--accent`, `--sidebar-*`, `--success`, `--warning`). Nenhuma cor fixa em componentes.
- `ThemeProvider` leve (contexto + `data-theme` no `<html>`), com persistência em `localStorage` e, para usuários logados, em uma coluna `theme` na tabela de perfil/preferências com RLS por `user_id`.
- Nova rota `/aparencia` + item na sidebar; página lista os temas a partir de um único array de definição.
- Animações via utilitários Tailwind já existentes (`animate-fade-in`, `hover-scale`) mais 2 ou 3 novos utilitários de stagger no `index.css`.
