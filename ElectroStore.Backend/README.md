# ElectroStore API

API ASP.NET Core 10 com Minimal APIs, Vertical Slice, OpenAPI e PostgreSQL. O perfil local sem Docker tem SQLite. Veja o [README geral](../README.md) para inicialização.

## Contrato

Base `/api/v1`. Swagger em `/docs`. A sessão web usa cookie HTTP-only. Clientes nativos e chamadas programáticas usam JWT Bearer.

| Acesso | Método e rota | Operação |
| --- | --- | --- |
| Público | GET /categories | Lista de departamentos |
| Público | GET /products | Busca, filtros e paginação |
| Público | GET /products/{slug} | Descrição, condição, imagens e especificações |
| Público | GET /products/{slug}/shipping | Simulação por CEP e quantidade |
| Público | GET /products/{slug}/reviews | Até 30 avaliações recentes e exemplos em modo de demonstração |
| Comprador | POST /products/{slug}/reviews | Avaliação única do produto comprado |
| Público | POST /auth/register, /auth/login | Inicia sessão |
| Sessão opcional | POST /auth/logout | Revoga a sessão e remove o cookie |
| Cliente | GET /users/me, PUT /users/me/address | Consulta de perfil e edição de endereço |
| Cliente | GET /cart, POST /cart/merge | Consulta e sincronização do carrinho |
| Cliente | PUT e DELETE /cart/items/{productId} | Quantidade absoluta ou remoção |
| Cliente | POST /orders/quote, POST /orders | Prévia e confirmação idempotente |
| Cliente | GET /orders, GET /orders/{id} | Últimos 50 pedidos e detalhes |
| Cliente | GET /orders/{orderId}/payment | Pagamento simulado do próprio pedido |
| Admin | POST /admin/products, PUT /admin/products/{id} | Cadastro e manutenção de produtos |
| Admin | GET e PUT /admin/inventory/{id} | Leitura de estoque e atualização com versão |
| Admin | PUT /admin/discounts/{code} | Criação e edição de cupom |

### Busca e autenticação

`GET /products?q=gamer&category=mouses&offers=true&sort=price-asc&page=1&pageSize=9` combina busca por termos, categoria, ofertas, ordenação e paginação. Também aceita `featured=true`. O limite por página é 48. No Swagger, execute `POST /auth/login` com e-mail e senha, copie `accessToken` e use **Authorize**. O frontend web envia `X-Store-Client: web` nas requisições para usar o cookie e permitir operações de escrita protegidas pela política CORS.

Para criar a conta administrativa local, preencha `ELECTROSTORE_ADMIN_EMAIL` e `ELECTROSTORE_ADMIN_PASSWORD` no `.env` antes de subir a API. A senha deve ter pelo menos 12 caracteres. Um registro existente com o mesmo e-mail nunca é promovido pelo bootstrap. Produtos novos entram com estoque zero e podem ser ativados no catálogo quando estiverem prontos.

### Checkout e erros

Em `GET /products/{slug}/shipping?postalCode=01001-000&quantity=2`, a API valida o CEP e o estoque. O frete nacional simulado é de R$ 24,90 e fica grátis a partir de R$ 999 em produtos, antes do desconto. O checkout recalcula o valor para o carrinho inteiro.

Em `POST /products/{slug}/reviews`, envie `rating` (1 a 5) e `comment` (10 a 1.000 caracteres). A API exige um pedido aprovado da própria conta contendo o produto. A resposta pública inclui nome de usuário, nota, comentário e data. Para cadastrar ou editar produtos, use `details` para a descrição longa e `condition` com `new`, `used`, `refurbished` ou `unspecified`. Omitir esses campos na edição preserva seus valores. Enviar `details` vazio limpa a descrição longa.

O campo `isDemo` identifica opiniões fictícias servidas exclusivamente em desenvolvimento com `Seed:Demo` ativo. Elas vêm de `Infrastructure/DemoProductReviews.cs` e ficam fora das avaliações persistidas e da média de compradores.

`POST /orders/quote` recebe `couponCode` opcional. A confirmação recebe `requestKey` (UUID), `method` (`pix` ou `card`), `couponCode` e `expectedTotal`. Após falha de comunicação, reenvie o mesmo corpo com a mesma chave. Se o preço ou item mudar, recalcule e confirme novamente. A API usa 400 para validação, 401 para sessão ausente ou vencida, 403 para autorização insuficiente, 404 para recurso indisponível, 409 para conflitos e 429 para excesso de tentativas de autenticação.

### Migrações

A partir deste diretório:

```powershell
dotnet tool restore
dotnet ef migrations add NomeDaMudanca --project src/ElectroStore.Api --output-dir Infrastructure/Migrations
dotnet ef migrations has-pending-model-changes --project src/ElectroStore.Api
```

O gerador usa PostgreSQL. Para aplicar alterações fora do Compose, configure `ConnectionStrings__Store` e execute `dotnet ef database update --project src/ElectroStore.Api`. Em produção, prefira aplicar a migração antes de iniciar as réplicas. O SQLite de desenvolvimento usa o esquema corrente na criação. Use um novo arquivo de banco ao testar alterações incompatíveis de esquema.

- [Arquitetura e decisões](ARCHITECTURE.md)
