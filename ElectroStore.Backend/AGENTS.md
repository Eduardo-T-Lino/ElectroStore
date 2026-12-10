# Orientações para a API

- Organize os novos casos de uso em `src/ElectroStore.Api/Features/<Feature>`. A rota, sua validação e o acesso ao banco ficam próximos. Compartilhe apenas regras com mais de um consumidor.
- `Infrastructure` concentra EF Core, migrações, health checks e carga fictícia. `Shared` concentra componentes horizontais do contrato HTTP.
- Exponha DTOs explícitos. Evite vazar entidades com hashes, chaves ou dados privados. Proteja consultas de carrinho, pedido e pagamento com o identificador extraído da sessão.
- Atualize o OpenAPI ao mudar o contrato. Use ValidationProblem para campos inválidos e ProblemDetails para conflitos e falhas de domínio.
- Preserve a versão das linhas do carrinho, a do estoque e a chave idempotente. Ao modificar a transação de checkout, valide reenvios e duas confirmações concorrentes.
- Gere migrações PostgreSQL junto de alterações no modelo. Use a variante SQLite somente para desenvolvimento e testes.
- Rode `dotnet test ElectroStore.slnx` a partir deste diretório.
