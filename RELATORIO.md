# Relatório de entrega da ElectroStore

O projeto conecta a vitrine React Native ao backend ASP.NET Core. O fluxo de compra vai da busca no catálogo à confirmação de um pedido fictício. Os valores exibidos no checkout são calculados no servidor.

## Entregas

| Área | Implementação |
| --- | --- |
| Vitrine | Interface escura com detalhes dourados, destaque rotativo animado, categorias, ofertas, topo com busca e grade de três colunas em desktop |
| Catálogo | Nove produtos fictícios em sete categorias, com busca, filtros, ordenação, paginação, detalhes, especificações e 26 imagens de diferentes ângulos |
| Conta | Login, cadastro com telefone e endereço completo, perfil, edição de endereço, logout e histórico de pedidos |
| Carrinho | Quantidade, remoção com desfazer, persistência de visitante, sincronização com a conta e aviso de itens indisponíveis |
| Compra | Prévia com subtotal, cupom, frete e total, confirmação idempotente e comprovante de pagamento simulado |
| Administração | Endpoints protegidos para cadastrar ou editar produto, ajustar estoque por versão e criar ou alterar cupons |
| Infraestrutura | Dockerfile para cada aplicação, Compose com PostgreSQL e Redis, Nginx, OpenAPI, testes .NET e workflows GitHub Actions |

## Pontos mais complexos

- **Carrinho entre dispositivos.** O carrinho de visitante fica no dispositivo. Na autenticação, a API compara as quantidades com as da conta e usa a maior quantidade por item. Repetir essa tentativa após uma falha não duplica unidades. O estoque limita a quantidade importada e a tela informa os ajustes.
- **Consistência de checkout.** A prévia explica o total antes da confirmação. O backend recalcula os valores, confere estoque e cupom, e compara o total esperado. O pedido, os ajustes no estoque e a retirada das linhas de carrinho são gravados juntos. Depois de uma falha de comunicação, o frontend reenvia o mesmo UUID para recuperar o pedido original.
- **Exposição de dados.** A API usa DTOs e aplica autorização por recurso. Endereço e preços ficam registrados no pedido. O cookie web fica inacessível ao JavaScript, o app nativo usa armazenamento seguro, e o logout revoga as sessões da conta.
- **Manutenção da API.** Os casos de uso permanecem próximos dos contratos e dados da funcionalidade em `Features`. A lógica de frete e desconto fica centralizada. A exportação web e o app nativo usam o mesmo catálogo de componentes e navegação.
- **Infraestrutura.** O PostgreSQL é a origem dos dados persistidos. O Redis atende consultas repetidas por categorias e a falha do cache devolve a consulta ao banco. As migrações e as checagens de saúde coordenam a inicialização do Compose.

## Aplicação das heurísticas de Nielsen

| Heurística | Aplicação |
| --- | --- |
| Visibilidade do estado | Indicadores de carregamento, contador do carrinho, estoque e feedback de confirmação |
| Correspondência com o mundo real | Textos em português, valores em reais, CEP e nomes comuns de departamentos |
| Controle e liberdade | Voltar ao catálogo, desfazer remoção e pausar o destaque |
| Consistência e padrões | Mesmos controles de navegação, botões, foco e mensagens entre os fluxos |
| Prevenção de erros | Validação de campos e estoque, limite de quantidade e revisão do total antes de confirmar |
| Reconhecimento em vez de memorização | Galeria com miniaturas, categorias visíveis, resumo do pedido e campos rotulados |
| Flexibilidade e eficiência | Busca no cabeçalho, filtros e ordenação, navegação por teclado e layouts responsivos |
| Estética minimalista | Grade com respiro, paleta restrita, animação discreta e conteúdo concentrado na tarefa |
| Diagnóstico e recuperação | Mensagens específicas, nova tentativa após falha e recuperação de pedido pela chave de checkout |
| Ajuda e documentação | Página de ajuda da loja e documentação para rodar, integrar e manter o código |

## Decisões para a loja fictícia e escopo em aberto

- **Pagamento e frete.** Pix, cartão e entrega são simulados. O frete doméstico é R$ 24,90 e fica grátis a partir de R$ 999 de subtotal. O cupom de teste `VOLTS10` dá 10% em compras a partir de R$ 150. Um gateway, a transportadora, nota fiscal e políticas comerciais reais exigem parâmetros e contratos da empresa.
- **Operação comercial.** O fluxo cobre vitrine, conta, checkout e consulta de pedidos. Painel administrativo, rastreio de entrega, cancelamentos e devoluções, favoritos, avaliações e parcelamento comercial ficaram fora do fluxo implementado. A referência visual exibia alguns desses elementos como inspiração.
- **Identidade e privacidade.** O cadastro armazena o endereço digitado. A demonstração não integra busca de CEP, confirmação de e-mail ou recuperação de senha. Para um ambiente público, ainda precisam ser definidos fluxo de identidade, políticas de retenção e privacidade, observabilidade, backup e hospedagem.
- **Mascote.** A geração da imagem com Pikachu foi rejeitada pelo serviço de imagens. A arte entregue usa uma raposa original com headset, integrada à paleta preto e dourado. A cor de referência, a tipografia e os padrões de navegação orientaram o desenho próprio da ElectroStore.
- **Entrega contínua.** Os workflows estão no workspace. A publicação de imagens fica vinculada a tags de versão em um repositório GitHub configurado.

## Imagens e referências visuais

As imagens anexadas orientaram o tema, a hierarquia e os fluxos. As referências de varejo abertas ajudaram a confirmar a presença de busca e navegação por categoria no topo. [Pichau](https://www.pichau.com.br/) · [Magalu](https://www.magazineluiza.com.br/)

A arte foi gerada com a ferramenta integrada de imagem. Os prompts pediram uma campanha escura em preto e âmbar com um PC ao lado de uma raposa original e três folhas de fotografia de estúdio em grade. As folhas descreviam os mesmos equipamentos em diferentes ângulos, sem logotipos ou texto, sobre fundo grafite. As imagens finais estão em `ElectroStore.Frontend/assets/hero.webp` e `ElectroStore.Backend/src/ElectroStore.Api/wwwroot/media/`.

## Como testar

- **Loja** [http://localhost:8081](http://localhost:8081)
- **Swagger** [http://localhost:5080/docs](http://localhost:5080/docs)
- **Instruções completas** [README](README.md)

## Validação da entrega

- **Backend** passou em três testes unitários e três testes de integração. Os testes cobrem preços e cupom, filtros, fotos, OpenAPI, sessão web, autorização por usuário, atualização de estoque e reenvio do checkout.
- **Frontend** passou no TypeScript e na exportação Expo web. No Chrome, o fluxo de teste percorreu galeria, carrinho, cadastro, cupom, pedido confirmado, sessão após recarregar, novo login e histórico. A busca e a navegação do catálogo também foram verificadas em uma viewport de 390 px. As builds nativas Android e iOS ainda não passaram por verificação em dispositivos.
- **PostgreSQL e Docker** têm migração inicial gerada, modelo EF Core sem alterações pendentes e Compose com configuração validada. O motor Linux do Docker Desktop retornou HTTP 500 nas tentativas locais. A execução demonstrada usa SQLite e cache em memória. O workflow inclui uma verificação do catálogo e do cache com PostgreSQL e Redis no Compose.
- **Dependências** receberam atualizações compatíveis para os avisos encontrados na restauração .NET e para PostCSS. A auditoria npm final registrou cinco entradas de severidade alta e 18 moderadas na árvore do Expo SDK 54. Entre as entradas altas estão dependências de build e a cadeia de dependências de navegação. A revisão da pilha Expo é um ponto de atenção para uma publicação pública.
