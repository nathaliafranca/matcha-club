# Matcha Club

- Entregue por fase. A Home inicial roda com dados locais via Expo Web.
- Preserve a identidade definida em DESIGN.md e a direção de fotografia em docs/design/identity.md. Compartilhe tokens e contratos e use componentes nativos de cada plataforma.
- Novos pedidos são para retirada na unidade selecionada. A API central é a autoridade sobre unidades, disponibilidade, valores em centavos, personalizações e transições.
- Separe pagamento e preparo. Use idempotência persistente para criar pedidos e processar pagamentos.
- Use integrações simuladas no ambiente local. Cobranças reais, serviços pagos e deploy público exigem autorização.
- Mantenha segredos em variáveis de ambiente e dados pessoais fora de logs e fixtures. O agente usa ferramentas autorizadas e fontes do backend para informações comerciais e alergênicos.
- Valide mudanças com testes e verifique teclado, leitores de tela e layouts estreitos quando alterar interfaces. Registre resultados efetivamente observados.
- Atualize requisitos e decisões quando mudarem. Preserve alterações e assets existentes.
