# Arquitetura da ElectroStore

## Visão geral

```mermaid
flowchart LR
    Browser[React Native Web] --> Nginx[Nginx]
    Nginx --> API[ASP.NET Core]
    Native[React Native em Android ou iOS] --> API
    API --> PG[(PostgreSQL)]
    API --> Redis[(Redis)]
```

O Nginx serve a exportação do Expo e encaminha `/api`, `/media`, `/openapi` e `/docs` ao backend no mesmo domínio. Em desenvolvimento local sem Compose, a API usa SQLite com o mesmo modelo de domínio e o cache distribuído é substituído por cache em memória.

## Backend

As Minimal APIs são registradas por funcionalidade. Os recortes de catálogo separam listar, consultar, criar e editar produto. Autenticação, categorias, carrinho, pedidos, pagamentos, estoque, descontos e conta têm rotas, tipos e regras próximas do caso de uso. O `Program.cs` compõe dependências e pipeline. O `StoreDb` é compartilhado para manter uma única fronteira de transação.

- PostgreSQL mantém usuários, catálogo e estoque, linhas de carrinho, cupons e pedidos. Índices únicos protegem e-mail, nome de usuário normalizado, slug e chave de checkout por usuário.
- O pedido guarda o endereço e os itens com preços usados na compra, junto com o resultado de pagamento simulado. Esses dados permanecem consultáveis após uma edição de perfil ou catálogo.
- Redis usa cache-aside para departamentos, com TTL de cinco minutos e consulta ao banco se o cache falhar. Valores de estoque, descontos e pedidos permanecem no PostgreSQL.
- A API usa JWT de uma hora. O frontend web recebe cookie HTTP-only com SameSite=Lax e Secure fora de Development. Escritas com cookie exigem o cabeçalho do cliente web. O cliente nativo armazena o token usando SecureStore. Logout troca a versão de sessão e revoga os tokens vigentes daquela conta.
- A política Admin protege escrita de produtos, ajustes no estoque e manutenção de cupons. O backend usa o ID do token em todas as consultas a dados de clientes.
- O OpenAPI documenta os endpoints e permite informar o JWT no Swagger. O health check consulta o banco.

## Carrinho e confirmação

```mermaid
sequenceDiagram
    actor Cliente
    participant Loja as Expo
    participant API as Orders
    participant DB as PostgreSQL
    Cliente->>Loja: Aplicar cupom e confirmar prévia
    Loja->>API: POST /orders/quote
    API->>DB: Consultar carrinho, estoque e cupom
    API-->>Loja: Subtotal, desconto, frete e total
    Cliente->>Loja: Confirmar pedido
    Loja->>API: POST /orders com UUID e total esperado
    API->>DB: Inserir pedido, atualizar estoque e limpar carrinho
    DB-->>API: Transação confirmada
    API-->>Loja: Pedido e pagamento simulado
```

O carrinho do visitante persiste no dispositivo. A sincronização após autenticação usa o maior valor entre a quantidade local e a remota e limita a entrada local ao estoque atual. A operação é repetível sem somar unidades a cada tentativa. O checkout usa preços autoritativos, valida o cupom e a disponibilidade novamente e compara o total à prévia confirmada. Os tokens de concorrência do produto e da linha de carrinho protegem as atualizações. Um conflito aborta a mesma gravação que insere o pedido. A chave idempotente permite recuperar a resposta de um pedido já processado.

Pagamentos são simulados dentro da transação, mas um gateway real tem ciclo de vida próprio. Essa integração exigirá confirmações por webhook, idempotência ponta a ponta, estados assíncronos, reserva de estoque e reconciliação financeira.

## Frontend

`app` contém as rotas Expo Router. `src/catalog`, `src/cart` e `src/account` contêm componentes de funcionalidade. `src/api` concentra transporte HTTP, erros e contratos. `src/store` concentra a sessão, o carrinho e as notificações. `src/ui` reúne tokens, elementos acessíveis, cabeçalho e rodapé. A grade usa três colunas em desktop e se adapta a telas menores. O destaque respeita a preferência por movimento reduzido e permite interromper a rotação.

## Operação

Compose publica apenas a API e a loja no loopback. As dependências usam health checks e PostgreSQL tem armazenamento persistente. O CI valida a compilação, os testes e a integração por HTTP. O workflow de publicação cria imagens versionadas no GHCR quando recebe uma tag de release. O ambiente de hospedagem, os segredos HTTPS e o destino de implantação devem ser definidos para uma instalação pública.
