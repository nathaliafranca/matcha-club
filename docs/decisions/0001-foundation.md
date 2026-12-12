# ADR 0001 · Fundação

**Status** Aceita.

Mantemos Expo e TypeScript para validar a Home no navegador e reaproveitar a implementação nativa. Usamos npm workspaces para o aplicativo e o pacote de tokens. A Home usa estado em memória e catálogo tipado para validar a interação sem depender da API.

Mantemos Next.js para os canais web futuros, com Tailwind no site conforme necessário. O compartilhamento de componentes será avaliado dentro da plataforma web. O cliente comum nasce quando houver contrato OpenAPI.

Mantemos FastAPI, PostgreSQL, SQLAlchemy e Alembic. Começamos com fronteiras de domínio dentro de um processo e um banco. A reserva de `services/ai-agent` representa uma fronteira de integração e permite uma execução separada quando houver necessidade operacional.

A configuração Compose prepara PostgreSQL localmente. A primeira interface funciona de forma independente.
