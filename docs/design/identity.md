# Identidade visual

Matcha Dark estrutura texto, ações e navegação. Vanilla serve de fundo. Lime Cream indica seleção, Strawberry e Soft Pink dão contraste à campanha. Bricolage Grotesque dá forma à marca e aos títulos. Inter atende a leitura funcional. Fraunces Black Italic assina a campanha Berry Good.

Fotografia de campanha tem composição editorial e espaço para tipografia sobreposta. Fotografias de catálogo isolam o produto com enquadramento consistente. Itens sem foto usam espaço reservado com identificação explícita.

O gerador integrado criou a fotografia Berry Good e a grade de catálogo. A matriz JPEG e o recorte da campanha ficam em `assets/campaigns`. Os seis recortes independentes ficam em `assets/products`.

## Prompts das imagens

**Campanha**

> Ads-marketing editorial product photography for a contemporary independent Brazilian matcha cafe. Wide landscape 3:2, no text, no graphics. A single large transparent glass of iced strawberry matcha latte in RIGHT HALF, vivid strawberry puree and cream pink lower strata and rich green matcha upper layer with clear ice, whole and cut strawberries on pink tabletop around glass. Blush warm pink solid backdrop with left half mostly empty blush pink, sunlit hard angled shadows and analog film texture, photorealistic glossy food campaign, vivid strawberry and matcha colors.

**Catálogo**

> Commercial cafe catalog photograph contact sheet, horizontal 3:2 image, EXACTLY equal 3 columns and 2 rows, grid cells filling canvas edge to edge with no gaps, each cell independent solid backdrop, product centered inside each cell with generous room around. Row 1: glass of iced strawberry pink and green matcha latte on blush pink; glass of classic iced green matcha latte on lime cream; glass of tan iced latte on warm beige. Row 2: golden croissant on warm pale yellow; single chocolate chip cookie on blush pink; thick slice of green matcha sponge cake on lime cream. Professional photorealistic studio catalog photography, consistent three-quarter angle, no lettering, no adornments, clear cell boundaries.

**Complemento do catálogo**

> Commercial café catalog contact sheet landscape 3:2 exact 3 columns by 2 rows of equal square cells filling the entire canvas, no gaps, no lines or text. Each product centered in its cell with space around on solid pastel backdrop, photorealistic studio food photography consistent three-quarter view. Top left Iced Matcha, transparent tall glass of uniformly deep grassy green matcha whisked in water with visible ice, no milk, lime cream backdrop. Top middle Cappuccino in neutral ceramic cup with milk foam and saucer, cream backdrop. Top right Espresso single dark shot with crema in a small white ceramic demitasse and saucer on pale pink. Bottom left Vanilla Latte, warm latte with subtle white foam served in a cream ceramic cup on warm beige. Bottom middle Cold Brew black iced coffee in tall transparent glass, no milk, on pale lime backdrop. Bottom right thick fudgy chocolate brownie square on soft dusty pink. No lettering, separate clean backgrounds and subjects.

Os tokens primitivos e semânticos estão em packages/design-tokens. Botões, filtros, cards, seletor de unidade, navegação flutuante e estados vazios nascem com a Home. Entradas usam foco visível. Controles têm alvos de pelo menos 44 px, rótulos legíveis e indicação textual de disponibilidade. Na revisão de cada tela, verificar contraste, ordem de foco, teclado, ampliação e leitor de tela.
