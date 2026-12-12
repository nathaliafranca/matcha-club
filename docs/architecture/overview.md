# Arquitetura

O ecossistema terá um monólito modular FastAPI, com módulos de catálogo, unidades, pedidos, pagamentos e operação. PostgreSQL armazena os dados, SQLAlchemy mapeia entidades e Alembic versiona migrações. Pydantic valida os limites da API. O OpenAPI será a fonte do cliente TypeScript.

O catálogo usa produto, categoria, opções e uma oferta por unidade. O pedido registra preço, opções e descrição de cada item no momento da compra. O valor monetário usa centavos inteiros. Mudanças de oferta posteriores preservam os pedidos registrados.

Pedidos e pagamentos têm máquinas de estado distintas. A confirmação idempotente do pagamento e a entrada do pedido na fila são tratadas em uma transação. Chaves de idempotência têm escopo por operação e ator, e eventos de pagamento têm identificador único. Reutilizar uma chave com payload diferente deve gerar conflito. O acompanhamento usa identificador público imprevisível e devolve apenas dados necessários.

Expo atende app e prévia web. Next.js atende site editorial, totem e administração em fases posteriores. Os canais compartilham tokens, contratos e operações de negócio. O assistente terá um adaptador de provedor e ferramentas tipadas que operam pela API com escopo do usuário. Cartão usa tokenização no provedor quando integrado. A fundação só usa dados locais e Compose opcional para PostgreSQL.
