# Matcha Club

Seu café, seu momento. Ecossistema para pedidos com retirada em duas unidades. O aplicativo demonstra catálogo, personalização, sacola local, pagamento simulado e acompanhamento de pedidos.

## Executar localmente

Com Node.js 22.18.0 ou superior e npm, na raiz de `matcha-club`:

```sh
npm ci
npm run web
```

Abra o endereço impresso pelo Expo, normalmente http://localhost:8081. O Expo Web usa o mesmo código da Home React Native.

```sh
npm test
npm run typecheck
npm run build:web
```

A exportação estática vai para `apps/mobile/dist`. A Home funciona com os dados locais. Para preparar o PostgreSQL da futura API, com Docker instalado, use `docker compose up -d postgres`.

## Testar a retirada

Abra um produto, selecione as opções disponíveis e adicione à sacola. Em **Finalizar pedido**, selecione a unidade de retirada e pague via Pix, cartão virtual, maquininha ou dinheiro. Para dinheiro, o checkout calcula o troco se solicitado. Pix e cartão virtual liberam o preparo após confirmação simulada. Dinheiro e maquininha são confirmados na retirada.

O preparo aparece após 10 segundos e o pedido fica pronto para retirada após 30 segundos. O app aberto mostra um aviso a cada mudança de status. Abra a aba **Pedidos** e selecione um pedido para acompanhar o andamento.

Na aba **Conta**, crie ou acesse um perfil local de demonstração. Os submenus abrem **Carteira**, **Histórico de pagamentos** e **Meus pedidos**. Visitantes também podem finalizar e acompanhar pedidos. Unidade, sacolas, pedidos e perfis ficam no armazenamento local do navegador ou dispositivo. Use nome, e-mail e endereço de teste.

## Modo Totem

Com o Expo Web aberto, acesse `/?mode=kiosk&store=pinheiros` ou `/?mode=kiosk&store=vila-madalena`. A unidade fica fixa durante a sessão. Use **Tela cheia** onde o navegador oferecer suporte.

O totem usa o catálogo e os preços da unidade, recebe pedidos como visitante e simula o pagamento na maquininha. Toque em **Simular inserção do cartão** para avançar de **Insira o cartão** a **Compra aprovada**. A aprovação gera um número de pedido de demonstração. A sessão recomeça após 12 segundos na confirmação ou após 90 segundos de inatividade.

## Estrutura

- `apps/mobile` contém a interface e os dados demonstrativos.
- `packages/design-tokens` contém os tokens compartilhados.
- `assets` contém a mídia, por finalidade.
- `tests` contém verificações do catálogo.
- `apps/{web,kiosk,admin}`, `services/{api,ai-agent}`, `packages/{ui,api-client}` e `database` estão reservados para as próximas fases.

Consulte os [requisitos](docs/product/requirements.md), a [arquitetura](docs/architecture/overview.md), as [decisões](docs/decisions/0001-foundation.md) e a [identidade visual](docs/design/identity.md).
