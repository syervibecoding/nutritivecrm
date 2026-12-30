# Reservas: lista de interessados para recém-nutricionistas

## Objetivo
Criar uma aba gratuita **Reservas**, com um formulário compartilhável por nutricionista. A pessoa deixa informações sobre seu interesse e a nutricionista pode entrar em contato depois para explicar planos e combinar as primeiras consultas.

Não é um agendamento: o formulário não reserva dia ou horário, não cobra valores e não inicia acompanhamento clínico. Os interessados ficam separados dos pacientes e não entram nos indicadores financeiros ou nos ciclos de mensagens.

## 1. Acesso gratuito à nova aba
- Exigir conta e login apenas da nutricionista; quem preenche o formulário não precisa criar conta.
- Disponibilizar Reservas sem assinatura, inclusive para quem ainda não começou a atender.
- Manter as demais áreas sob as regras atuais de assinatura, acesso concedido pelo master e acesso administrativo.
- Ajustar a entrada após login: conta sem acesso às áreas pagas vai para Reservas; conta com acesso continua no painel habitual. Preservar o acesso administrativo.
- Mostrar Reservas no menu e permitir que uma conta gratuita veja as demais opções com indicação de acesso pago, direcionando-as à página de assinatura.
- Dar acesso à nova aba pela página de assinatura, evitando que a nutricionista fique presa no checkout.

## 2. Link e formulário público
- Cada nutricionista poderá ativar seu formulário e copiar um link próprio para divulgar, inclusive na bio e por WhatsApp.
- Permitir definir o nome de apresentação e um texto curto de convite; oferecer prévia e opção de pausar novos envios.
- Campos:
  - Nome e WhatsApp obrigatórios.
  - Objetivo da consulta: texto curto opcional, orientando a não enviar exames ou informações clínicas detalhadas.
  - Preferência: on-line, presencial ou sem preferência; cidade obrigatória quando escolher presencial.
  - Disponibilidade para contato: manhã, tarde, noite ou sem preferência.
- Incluir autorização obrigatória para guardar os dados e receber contato da nutricionista sobre a futura consulta.
- Confirmar o envio somente depois que os dados forem salvos. Explicar que a consulta será combinada posteriormente, sem prometer prazo de retorno ou vaga garantida.
- Formulário pausado ou link inválido mostra mensagem clara e não aceita envios.

## 3. Organização dos interessados
- Lista com nome, WhatsApp, data de entrada, preferência de atendimento e situação.
- Busca por nome ou telefone e filtro por situação: Novo, Em contato, Consulta combinada e Sem interesse.
- Detalhes com todas as respostas, autorização registrada e espaço para anotações internas curtas.
- Botão **Conversar no WhatsApp**, abrindo uma mensagem editável com apresentação e referência ao interesse; o envio depende da nutricionista.
- Permitir atualizar a situação e excluir um registro com confirmação.
- Mostrar quantidade de novos interessados e um botão Atualizar. Não incluir mensagens automáticas, horários disponíveis ou conversão automática em paciente nesta primeira versão.

## 4. Visual e privacidade
- Seguir Sora/Manrope, as quatro paletas existentes, cantos arredondados e movimento sutil.
- Formulário confortável no celular; nova aba compatível com o espaço de navegação da plataforma.
- Guardar os registros no Lovable Cloud e exibi-los na aba da respectiva nutricionista.
- Nunca mostrar contatos, respostas, anotações ou lista de interessados no link público.
- Não encaminhar respostas por e-mail ao proprietário do projeto ou a outras nutricionistas. Avisos por e-mail para a nutricionista ficam como opção futura, com destinatário e envio configurados especificamente para esse fluxo.

## 5. Detalhes técnicos
### Dados propostos
- `reservation_forms`: uma configuração por nutricionista, com `user_id`, identificador público aleatório, nome público, texto de convite e indicador de formulário ativo.
- `reservation_requests`: cada envio, com `user_id`, `reservation_form_id`, nome, telefone normalizado, objetivo opcional, preferência de atendimento, cidade condicional, disponibilidade, autorização e sua versão/data, situação e anotações internas.
- Usar valores padrão para situação e datas, limites de tamanho e validação coerente entre tela e servidor.
- Criar somente essas estruturas necessárias, sem alterar os dados de pacientes ou pacotes. Índices por proprietário/data e na referência ao formulário.
- Antes de criar a migração, confirmar o esquema real e as políticas relevantes; aplicar alterações com a ferramenta de migração do Lovable Cloud e regenerar os tipos.

### Acesso e envio
- Nova página autenticada `/reservas`, fora do bloqueio por assinatura, reutilizando a estrutura de navegação e o contexto administrativo.
- Página pública `/reservar/:token`, acima da página de caminho não encontrado.
- Função pública com operações limitadas: retornar somente apresentação autorizada do formulário ativo e receber um novo envio validado.
- No servidor, resolver o proprietário pelo identificador do formulário: nunca confiar em `user_id`, situação ou anotações enviados pelo visitante.
- Nenhuma permissão anônima de leitura ou alteração das tabelas; inserção pública somente pelo fluxo validado no servidor. A nutricionista lê, atualiza e exclui apenas seus registros. Acesso master deve seguir a autorização administrativa verificada, sem permitir que uma conta comum se passe por outra.
- Validar corpo e parâmetros com Zod, normalizar telefone, verificar autorização e campos condicionais; não registrar respostas pessoais nos logs nem renderizar HTML informado pelo visitante.
- Evitar duplicação causada por clique repetido com envio idempotente, estado de envio e campo-armadilha contra robôs. Isso não equivale a proteção completa contra spam; limitação personalizada de requisições ou CAPTCHA ficam fora desta versão e exigem decisão específica.
- Carregar e atualizar dados por TanStack Query; contatos e filtros respeitam o usuário efetivo e o contexto master.

### Entrada e assinatura
Hoje `App.tsx` coloca as áreas internas dentro de `SubscriptionGate`, e `Login.tsx` direciona o login bem-sucedido a `/dashboard`. Separar a nova aba dessa exigência e ajustar a decisão de destino sem liberar as áreas pagas.

A integração de pagamentos foi desconectada após a expiração do ambiente de teste, conforme o aviso do projeto. A nova aba gratuita não dependerá de reconectá-la. Reativar o checkout é uma tarefa separada, não incluída neste plano.

## 6. Verificação antes de concluir
- Testes das regras: Reservas acessível a conta gratuita; áreas pagas continuam protegidas; visitante sem conta pode enviar apenas para formulário ativo; cidade exigida para presencial; autorização obrigatória; validação de telefone e limites; repetição do mesmo envio não duplica registros.
- Testar privacidade com duas nutricionistas: uma não consegue ler ou alterar os registros da outra; visitante não consegue consultar a lista; conferir separadamente o acesso master.
- No navegador, copiar o link, abrir o formulário sem login, enviar uma entrada de teste e confirmar o registro salvo e visível à nutricionista correta.
- Exercitar busca, filtros, detalhes, alteração de situação, abertura do WhatsApp, pausa do formulário e navegação entre a aba gratuita e as áreas pagas.
- Remover apenas o registro de teste ao finalizar. Conferir celular, quatro paletas e os erros de compilação.

## Fora do escopo
Agendamento por horários, pagamento de reserva, envio automático de WhatsApp, questionário clínico, anexos de exames e alterações na landing page.
