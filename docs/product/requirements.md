# Requisitos do produto

Matcha Club conecta duas cafeterias a uma experiência de pedidos para retirada. Objetivos: reduzir filas, aumentar recorrência, automatizar atendimento e manter catálogo e operação consistentes. O projeto também serve como case de portfólio.

| Canal | Escopo |
| --- | --- |
| Aplicativo | Onboarding, login, campanhas, unidade, catálogo, busca, filtros, produto, personalização, sacola, checkout Pix/cartão, acompanhamento, perfil, histórico e assistente interativo. Fidelidade em versão futura. |
| Website | Marca, campanhas, cardápio, localização e compra responsiva para retirada. |
| Totem | Tela vertical, unidade vinculada, compra como visitante, catálogo, personalização, pagamento local, número do pedido e reinício por conclusão ou inatividade. |
| Administração | Catálogo, categorias, campanhas, unidades, preços, disponibilidade, preparo e indicadores por canal. |
| Assistente | Preferências, recomendações, ingredientes e alergênicos verificados, carrinho, checkout e status por tool calling. App com cards e seletores, WhatsApp em integração futura e encaminhamento humano. |

O cliente escolhe a unidade antes de finalizar. Catálogo reúne cafés, matchas, chás, bebidas especiais, doces e salgados. A oferta por unidade determina preço e disponibilidade, e adicionais e tamanhos podem alterar o total. O backend valida e calcula todos os valores. Pedidos online entram na fila somente com pagamento confirmado.

O estado de preparo progride de aguardando pagamento a recebido, em preparo, pronto para retirada e retirado, com cancelamento conforme as regras da operação. O pagamento tem estados próprios. A consulta por identificador precisa proteger dados pessoais. Criação de pedidos e processamento de cobranças são idempotentes.

## Critérios da fundação

A Home abre em navegador sem emulador, adapta-se a telas estreitas e largas, apresenta Berry Good, unidades e os 12 produtos iniciais. Filtros e busca respondem ao catálogo local. A sacola demonstra inclusão e remoção de itens disponíveis na unidade. A foto de cada produto deve corresponder ao item ou ser identificada como pendente.

## Sequência

Fundação → jornada mobile → API e pagamento simulado → administrativo → website → totem → assistente → qualidade e publicação autorizada.

## Retirada e conta no protótipo mobile

A jornada mobile oferece retirada na unidade selecionada no checkout. A previsão usa uma contagem regressiva de demonstração. O app aberto mostra um aviso ao mudar o status. Pix e cartão virtual dependem de confirmação simulada antes do preparo. Dinheiro e maquininha são pagos na retirada e permitem iniciar o preparo antes da confirmação. O valor para troco deve superar o total.

Visitantes podem comprar e acompanhar o pedido. Um perfil de demonstração local habilita histórico de pagamentos e carteira de cartões fictícios. Autenticação de produção e tokenização ficam para a integração com a API e o provedor.
