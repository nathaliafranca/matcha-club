---
version: alpha
name: Matcha Club
description: Identidade da cafeteria para o app, o totem e o futuro site.
colors:
  primary: "#35451C"
  matcha-dark: "#35451C"
  matcha-green: "#8CA847"
  lime-cream: "#DDE99C"
  strawberry: "#ED8FAE"
  soft-pink: "#F3D9E8"
  vanilla: "#FAF7EC"
  white: "#FFFFFF"
  ink: "#252D18"
  olive: "#546045"
  line: "#D9D9C5"
  blush: "#F5BCD0"
typography:
  headline:
    fontFamily: Bricolage Grotesque
    fontWeight: 800
  body:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
  label:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 600
  campaign:
    fontFamily: Fraunces
    fontWeight: 900
rounded:
  card: 24px
  panel: 32px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
  section: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
  size-selected:
    backgroundColor: "{colors.lime-cream}"
    textColor: "{colors.matcha-dark}"
  order-status:
    backgroundColor: "{colors.white}"
    textColor: "{colors.matcha-dark}"
    rounded: "{rounded.card}"
    padding: "{spacing.xl}"
  kiosk-action:
    backgroundColor: "{colors.matcha-dark}"
    textColor: "{colors.white}"
    rounded: 18px
    height: 60px
  screen:
    backgroundColor: "{colors.vanilla}"
    textColor: "{colors.ink}"
  campaign-hero:
    backgroundColor: "{colors.blush}"
    textColor: "{colors.matcha-dark}"
    rounded: "{rounded.panel}"
---

## Overview

Matcha Club tem a personalidade de uma cafeteria independente. As campanhas usam fotografia editorial, verde e rosa. Cardápio, checkout e acompanhamento mantêm a mesma identidade e dão prioridade à escolha do produto, ao preço e à próxima ação.

## Colors

Vanilla é o fundo principal e branco é a superfície dos cards. Matcha Dark é a cor das ações e dos títulos. Ink e Olive dão contraste aos textos funcionais. Lime Cream indica seleção e destaca a previsão de retirada. Strawberry, Soft Pink e Blush pertencem principalmente às campanhas.

## Typography

Bricolage Grotesque nos títulos e na marca. Inter em preços, instruções e controles. Fraunces Black Italic nas campanhas editoriais. Use a escala de títulos apropriada a cada tela.

## Layout

No app, preserve os rótulos da navegação e reserve espaço para a barra flutuante. Em detalhes de pedido, agrupe status, tempo e ação; pagamento e itens vêm em seguida. No totem vertical, use alvos de toque de pelo menos 60 × 60 px nas ações principais e mostre a unidade fixa no cabeçalho.

## Elevation & Depth

Separe superfícies com fundo, bordas e espaçamento. Reserve a sombra discreta para a navegação flutuante.

## Shapes

Cards e avisos usam cantos arredondados. Ações primárias do app e filtros usam formato de cápsula. O totem usa botões retangulares arredondados, com área de toque maior.

## Motion & Micro-interaction

O ícone de status e o aviso central animam na transição de etapa por 180 ms com a curva `cubic-bezier(0.33, 1, 0.68, 1)`. O cronômetro atualiza em texto. Respeite a preferência de movimento reduzido.

## Voice & Content Strategy

Escreva em português do Brasil, com frases curtas e ações em voz ativa. Use “Sacola”, “Pedidos” e “Retirada”. Mostre tamanhos como **300 ml** e **450 ml**. Formate os valores em reais. Use textos claros, como “Pague na retirada” e “Pronto para retirada”, junto dos ícones.

## Components

- Na campanha, mantenha o produto inteiro visível nos recortes para desktop e celular.
- No catálogo, use uma fotografia individual por item, com fundo simples e enquadramento consistente.
- Em pedidos, o ícone identifica a etapa e o texto é suficiente para entender o status. O aviso de mudança deve poder ser dispensado.
- Consuma os tokens do pacote [design-tokens](packages/design-tokens/index.ts). Ao alterar os valores, sincronize este documento com o código. Consulte também a [direção de fotografia](docs/design/identity.md).

## Do's and Don'ts

- Dê destaque à ação principal com texto específico e foco visível.
- Garanta contraste legível e alvos de toque de pelo menos 44 × 44 px no app.
- Evite usar cor ou movimento como único indicador de seleção, disponibilidade ou status.
