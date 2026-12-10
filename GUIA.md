# Guia de desenvolvimento da ElectroStore

Este guia ajuda você a rodar a loja, encontrar o arquivo certo e verificar cada mudança.

## Antes de editar

1. Abra no editor a pasta que contém `compose.yaml` e `README.md`.
2. Escolha [Docker para abrir a loja](README.md#começar-com-docker) ou [Expo e API em dois terminais para editar com recarga](README.md#rodar-sem-docker).
3. Abra [127.0.0.1:8081](http://127.0.0.1:8081) para o Compose ou o endereço informado pelo Expo. Teste primeiro com um dado conhecido, como buscar por **Volt H7**.
4. Mantenha o terminal aberto durante o desenvolvimento. Use **Ctrl+C** para encerrar cada servidor iniciado por você.

## Onde mexer

| Quero alterar | Comece por aqui |
| --- | --- |
| Página inicial e ordem das seções | [app/index.tsx](ElectroStore.Frontend/app/index.tsx) |
| Imagens, frases e rotação do hero | [src/catalog/Hero.tsx](ElectroStore.Frontend/src/catalog/Hero.tsx) |
| Menu, fundo, barra de rolagem e animações web | [src/ui](ElectroStore.Frontend/src/ui), com `Navigation.web.tsx` e `store.css` |
| Cores, fontes e espaçamentos compartilhados | [theme.ts](ElectroStore.Frontend/src/ui/theme.ts) e [components.tsx](ElectroStore.Frontend/src/ui/components.tsx) |
| Filtros e tela de produto | [app/produtos](ElectroStore.Frontend/app/produtos) |
| Frete e avaliações na tela do produto | [src/catalog](ElectroStore.Frontend/src/catalog) |
| Tela de cadastro e login | [AuthScreen.tsx](ElectroStore.Frontend/src/account/AuthScreen.tsx) |
| Carrinho na interface | [app/carrinho.tsx](ElectroStore.Frontend/app/carrinho.tsx) |
| Itens removidos e restauração | [RemovedItems.tsx](ElectroStore.Frontend/src/cart/RemovedItems.tsx) e [app/carrinho.tsx](ElectroStore.Frontend/app/carrinho.tsx) |
| Recomendações da conta | [Recommendations.tsx](ElectroStore.Frontend/src/account/Recommendations.tsx) |
| Camada global de carregamento | [LoadingOverlay.web.tsx](ElectroStore.Frontend/src/ui/LoadingOverlay.web.tsx), [LoadingOverlay.tsx](ElectroStore.Frontend/src/ui/LoadingOverlay.tsx) e [activity.ts](ElectroStore.Frontend/src/api/activity.ts) |
| Chamadas HTTP e tipos TypeScript | [client.ts](ElectroStore.Frontend/src/api/client.ts) e [types.ts](ElectroStore.Frontend/src/api/types.ts) |
| Catálogo fictício e fotos | [DemoCatalog.cs](ElectroStore.Backend/src/ElectroStore.Api/Infrastructure/DemoCatalog.cs) e [wwwroot/media](ElectroStore.Backend/src/ElectroStore.Api/wwwroot/media) |
| Regras e rotas do produto | [Features/Products](ElectroStore.Backend/src/ElectroStore.Api/Features/Products) |
| Cupom, frete e total do checkout | [CheckoutPricing.cs](ElectroStore.Backend/src/ElectroStore.Api/Features/Orders/CheckoutPricing.cs) |

Uma rota em `app/` organiza a tela. Os componentes em `src/` exibem os dados. O cliente HTTP chama a API. A API confirma as quantidades, os preços, os cupons e o frete que serão gravados no pedido.

## Ajustar a interface

- Para trocar uma arte de conta, coloque o WebP em `ElectroStore.Frontend/assets` e altere `artwork` em `AuthScreen.tsx`. A altura mínima do formulário é compartilhada com o outro modo. Confira a troca em telas estreitas, onde os campos de endereço ocupam uma coluna.
- Para editar itens do menu, altere a lista em `NavigationLinks.tsx`. A abertura pelo ponteiro e pelo teclado está em `Navigation.web.tsx`, e o estilo da barra lateral está em `store.css`.
- Para ajustar o espaço lateral, comece pelo componente `Frame`. As colunas de catálogo dependem de `useCatalogColumns` e dividem a largura disponível depois dos espaçamentos.
- Para mudar uma campanha, edite a lista `slides` em `Hero.tsx`. O deslocamento acontece no painel inteiro e usa a largura medida do hero. Para mudar a descarga do fundo, ajuste a aparência em `store.css` e o acompanhamento do mouse em `Ambient.web.tsx`.

## Adicionar um item fictício

1. Coloque uma imagem `.webp` em `wwwroot/media/`, com nome como `meu-produto-1.webp`.
2. Em `DemoCatalog.cs`, use uma chamada `Item` semelhante e crie um identificador exclusivo, em letras minúsculas e com hífens. Inclua a descrição longa no método `About`.
3. Confira a categoria, o preço, o estoque, as especificações e o número de imagens. A API monta os endereços a partir do nome-base e da quantidade de ângulos.
4. Reinicie a API e busque pelo nome na loja. O seed acrescenta itens novos pela chave do produto. Para alterar preço, estoque ou fotos de um item já salvo, use os endpoints de administração no [Swagger](http://localhost:5080/docs), conforme a [referência da API](ElectroStore.Backend/README.md).

## Rodar em outro endereço

- **Expo em outra porta.** Se o Expo usar a porta 8082, inclua essa origem no terminal da API antes de executar `dotnet run`: `$env:Web__Origins__4 = 'http://localhost:8082'`. Use no navegador o mesmo host definido nessa origem.
- **Emulador Android.** O frontend usa `http://10.0.2.2:5080` por padrão. Em iOS, o padrão é `http://localhost:5080`. Inicie o Metro com `npx expo start` no diretório do frontend.
- **Telefone físico.** Use a mesma rede local confiável. Defina `EXPO_PUBLIC_API_URL` no terminal do Expo com `http://IP-DO-SEU-COMPUTADOR:5080` e inicie a API com `--urls http://0.0.0.0:5080`. Use um cliente nativo compatível com o Expo SDK 54.

## Diagnosticar erros comuns

| Sintoma | Primeira verificação |
| --- | --- |
| A loja abre, mas os produtos ficam indisponíveis | Abra [a saúde da API](http://localhost:5080/health). Se estiver usando Expo, confira a porta e a configuração da origem web. |
| A página mostra uma versão antiga no Docker | Execute `docker compose up -d --build --wait` na raiz. |
| Outra loja abre em `localhost:8081` | Use [127.0.0.1:8081](http://127.0.0.1:8081) para chegar ao Compose pelo IPv4. A porta em `localhost` também pode apontar para uma instância local no IPv6. |
| O produto aparece sem comentários | Complete um pedido simulado com esse produto e volte com a mesma conta para publicar a primeira avaliação. |
| Quero conferir o que quebrou após uma edição | Rode o [typecheck ou os testes](README.md#verificar-antes-de-enviar-ao-github) e abra o arquivo e a linha apontados na primeira falha. |

Use endereços e dados fictícios. O arquivo `.env`, os bancos locais e as dependências instaladas ficam fora do Git. `docker compose down` para os serviços e mantém os dados.
