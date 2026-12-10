# Relatório de entrega da ElectroStore

## Retoques no carregamento, na rolagem e na identidade

- Na inicial e no catálogo, a grade mantém o espaço dos resultados anteriores enquanto a busca está pendente. Quando os dados chegam, os novos cards entram com opacidade gradual, a altura da grade se ajusta suavemente e o desfoque diminui até desaparecer. A preferência por movimento reduzido mantém a troca imediata.
- A trilha de rolagem ficou transparente. O indicador da loja pode engrossar no hover. Em Minha conta, os indicadores da página e do carrossel mantêm a espessura fixa.
- A aba do navegador usa o [favicon da ElectroStore](ElectroStore.Frontend/assets/favicon.png), com o raio do logo sobre o quadrado dourado.
- A [arte do hero](ElectroStore.Frontend/assets/hero.webp) foi editada com a ferramenta integrada de geração de imagens. O pedido foi remover a jaqueta e o headset e retratar a mesma raposa como animal quadrúpede, com pelagem laranja e creme. A edição manteve o PC, o aro âmbar, o reflexo no piso e a área escura à esquerda.

## Ajustes no carrinho, na conta e nas avaliações

| Área | Entrega |
| --- | --- |
| Quantidade | Os controles de adição e remoção de unidades exibem o destaque só durante o pressionamento. O teclado mantém o indicador de foco. |
| Itens removidos | A seção no fim do carrinho mostra preço unitário, quantidade anterior e opção para restaurar cada produto. O histórico é local e separado entre visitante e contas. A restauração consulta preço e estoque atuais. |
| Minha conta | Endereço e pedidos ficam em painéis, com carrossel de recomendações abaixo. O carrossel prioriza categorias dos itens no carrinho e dos cinco pedidos mais recentes que puderem ser associados à lista carregada. Faz a seleção entre até 48 produtos e oferece destaques como alternativa. |
| Categorias | Os atalhos na página inicial filtram a grade ali mesmo. No catálogo, os filtros e a posição da tela são mantidos enquanto a grade existente aguarda o novo resultado. |
| Avaliações | Sete exemplos fictícios identificados no modo demonstração. O formulário apresenta estrelas, comentário e botão de publicação. Somente avaliações de compradores entram na média. |
| Botões | O mouse destaca a borda dos botões e vínculos da navegação, com exceção dos controles de quantidade, que respondem ao pressionamento. |
| Carregamento | Uma camada de desfoque com indicador central bloqueia a interação nas operações de dados, inicialização e persistência do carrinho. Requisições simultâneas mantêm a camada até a última terminar. Operações com duração inferior a 140 ms dispensam a transição para evitar piscadas. |

Os exemplos de avaliação são fornecidos pela API apenas no ambiente de demonstração. O comportamento de compra verificada e a unicidade por cliente e produto continuam validados pela API.

**Verificação desta revisão.** Os sete fluxos foram conferidos no Chrome. Para o carregamento, duas requisições ficaram pendentes em paralelo, uma delas falhou e a camada só saiu depois do fim de ambas. O teste também conferiu o bloqueio de rolagem pelo mouse e pelo teclado. Passaram os oito testes .NET, o TypeScript, as exportações Expo para web, Android e iOS e o smoke do Compose. A execução visual em dispositivos nativos fica pendente.

## Segunda revisão da interface

| Ajuste | O que foi entregue |
| --- | --- |
| Login e cadastro | A imagem do setup foi mantida no login. O cadastro ganhou uma arte própria com a montagem de um teclado. Os dois modos usam a mesma área externa por largura de tela. Mensagens de erro e fontes ampliadas podem aumentar a altura do conteúdo. |
| Rodapé | Fundo transparente e divisória superior de 1 px. |
| Menu | Barra de 11 ícones no centro da lateral esquerda da web. Expande por aproximação do mouse ou foco pelo teclado, sem deslocar a página. Em tela de toque, os ícones abrem as páginas e uma seta revela os rótulos. |
| Fundo | Descarga discreta que acompanha o mouse, com brilho suave e sem piscar. A preferência por movimento reduzido mantém o fundo estático. |
| Alinhamento | As páginas usam a mesma margem lateral. A grade preenche a largura disponível, e os últimos cartões mantêm seu tamanho em uma linha incompleta. |
| Hero | O painel inteiro, com imagem, título, texto e botões, entra por uma lateral enquanto o anterior sai pela outra. Os indicadores ficam no lugar. |
| Busca e logo | O foco da busca aparece no contêiner externo. O clique no logo retorna ao início sem borda dourada. O logo sinaliza o foco quando acessado pelo teclado. |
| Manutenção | Acrescentei comentários sobre a margem, o fundo, a rotação, a grade, o menu e a validação do formulário. O [guia](GUIA.md#ajustar-a-interface) indica onde editar cada parte. |

A nova [arte de cadastro](ElectroStore.Frontend/assets/cadastro-setup.webp) foi feita com a ferramenta integrada de geração de imagens. O prompt pediu uma foto vertical de mãos montando um teclado mecânico marfim sobre uma mesa grafite, com luz âmbar e um reflexo azul. A parte superior ficou escura para receber o texto da interface.

### Validação da segunda revisão

- **Chrome** Comparei as dimensões e as imagens de login e cadastro em 390, 820 e 1440 px. Medi o alinhamento em 320, 390, 820, 1024, 1440 e 1920 px. Também verifiquei menu por mouse, teclado e toque, rodapé, movimento reduzido, passagem lateral do hero, busca com Enter e retorno pelo logo.
- **Build e regressão** TypeScript, exportação Expo web, oito testes .NET e smoke do Compose passaram. A loja está em [127.0.0.1:8081](http://127.0.0.1:8081), com a [API em 127.0.0.1:5080](http://127.0.0.1:5080/docs).
- **Verificador de design** A checagem automatizada registrou 37 apontamentos e 10 avisos. Entre eles estão regras do template sobre largura do hero, menu com rótulos sempre expostos e foco no próprio campo de busca. A conferência específica no Chrome mediu a passagem do hero, a abertura da barra e a borda externa da busca. Os detalhes estão no log local `.harness/logs/refinamento-visual.log`.
- **Escopo de verificação** Os efeitos interativos do ponteiro e a barra de ícones foram ajustados na web. Builds e testes em dispositivos nativos seguem pendentes.

## O que mudou

| Área | Entrega |
| --- | --- |
| Vitrine | Hero mais largo, três campanhas e transições de imagem e texto. Removi a faixa de benefícios e levei o aviso de frete grátis para o rodapé. |
| Movimento | Fundo com luz ambiente em âmbar e azul, transições nos botões e cartões e redução de movimento conforme a preferência do sistema. |
| Navegação | Menu lateral sobreposto, aberto por aproximação do mouse ou pelo botão. Também responde a toque, teclado e Escape. A rolagem usa uma barra discreta em grafite e dourado, mais visível na interação. |
| Catálogo | 17 produtos em oito categorias. Oito itens novos incluem SSD, memória, fonte, placa-mãe, cooler, pelúcia, cartas e uma miniatura. As fotos do catálogo usam iluminação neutra. |
| Produto | Condição de uso, descrição longa, especificações, fotos e simulação de frete por CEP e quantidade. A página também mostra avaliações e permite publicar após uma compra. |
| Interface | Filtros com largura e altura consistentes, controle de quantidade centralizado no carrinho e esqueletos durante o carregamento. |
| Conta | Nova imagem com cobertura integral do painel, apresentação responsiva e texto de boas-vindas. |
| Código | Migração de PostgreSQL, atualização aditiva do SQLite local, contrato OpenAPI, comentários pontuais no código, [README](README.md) e [guia para manutenção](GUIA.md). |

## Abertura local

| Serviço | Endereço |
| --- | --- |
| Loja | [127.0.0.1:8081](http://127.0.0.1:8081) |
| API e Swagger | [127.0.0.1:5080/docs](http://127.0.0.1:5080/docs) |
| Saúde | [127.0.0.1:5080/health](http://127.0.0.1:5080/health) |

## Decisões, dificuldades e pontos de atenção

- Usei as páginas de varejo como referência para dispor condição e entrega junto da compra, com descrição, ficha técnica e avaliações abaixo. A interface segue a identidade da ElectroStore. [Produto no Mercado Livre](https://www.mercadolivre.com.br/placa-de-video-inno3d-geforce-rtx-5060-twin-x2-8gb-gddr7-128-bit/p/MLB52175612) · [Catálogo de hardware da Pichau](https://www.pichau.com.br/hardware/placa-de-video)
- O frete é simulado. A API valida o formato do CEP e a disponibilidade, calcula R$ 24,90 para o Brasil e aplica frete grátis a partir de R$ 999 em produtos antes do cupom. O checkout recalcula o frete com o subtotal do carrinho completo. O CEP ainda não consulta serviço postal, prazo ou transportadora.
- Cada conta pode avaliar um produto uma vez após um pedido aprovado que o inclua. Uma instalação nova começa sem avaliações. Os comentários são públicos com o nome de usuário. Moderação e paginação de avaliações ficam em aberto para um eventual uso público.
- O controle Nexus Pro demonstra a condição recondicionada. Os colecionáveis são originais da ElectroStore, incluindo o pacote fictício Reinos de Voltagem. As imagens, descrições e especificações representam o catálogo demonstrativo.
- Os arquivos de imagem e os identificadores de produtos existentes preservam links e carrinhos. A extensão do seed acrescenta itens e preenche metadados ausentes dos produtos fictícios existentes. O ambiente SQLite também atualiza o esquema anterior, preservando dados locais.
- A exportação inicial no Windows encontrou uma restrição para subprocessos do Metro. O comando com um único worker contorna essa restrição: `npm run build:web -- --max-workers 1`.
- Nesta máquina, outra instância responde a `localhost:8081` via IPv6. Os endereços desta entrega apontam diretamente para a ElectroStore do Compose em IPv4.

## Imagens geradas

Usei a ferramenta integrada de geração de imagens. Os arquivos finais estão em [assets do frontend](ElectroStore.Frontend/assets) e [mídia da API](ElectroStore.Backend/src/ElectroStore.Api/wwwroot/media). Os pedidos de imagem foram:

1. Folha de seis imagens com um setup acolhedor em luz de fim de tarde, dois painéis de campanha com periféricos e hardware, um SSD, módulos de RAM e três colecionáveis originais. O texto de boas-vindas é renderizado pela interface.
2. Folha de doze fotos de estúdio para o catálogo. Cada produto centralizado em grafite neutro, com iluminação de softbox branca e sem logotipos nem reflexo âmbar. Equipamentos em preto, grafite, marfim ou acabamento metálico.
3. Folha de nove ângulos alternativos dos mesmos produtos, preservando as cores e os materiais da primeira vista. As ampliações da galeria usam recortes de detalhes.

## Verificações

- **Backend** Oito testes .NET passaram, sendo três unitários e cinco de integração. Os testes cobrem preço, frete, catálogo, imagens, sessão, estoque, reenvio do checkout e autorização das avaliações.
- **Migrações** O modelo EF Core coincide com o snapshot PostgreSQL. Uma cópia do SQLite anterior passou por duas inicializações com 17 produtos e preservou identificadores, preços, estoques e a contagem das tabelas existentes.
- **Frontend** O TypeScript e a exportação Expo web passaram. Inspecionei a interface no Chrome em 1440 e 390 px. O teste verificou menu por mouse, teclado e toque, hero, esqueletos, filtros, consulta de frete, carrinho, cadastro e preferência por redução de movimento.
- **Compose** PostgreSQL, Redis, API e Nginx passaram pelo smoke. A API respondeu pelo proxy, incluindo OpenAPI, imagens, rota direta e leitura de categorias em cache.
- **Verificador visual** `GATE: FAIL 37 (round 2 of 3)`, com 12 avisos. O verificador do template sinalizou imagens inativas do carrossel, margens do hero ampliado e do menu lateral, agrupamento das seções, estilo de botões e ausência de rótulo visual separado na busca. Os apontamentos completos estão em `.harness/logs/design-gate-final.log`. A inspeção no Chrome confirmou as imagens visíveis, o rótulo acessível da busca, o foco pelo teclado e os fluxos responsivos.
- **Verificação pendente** Builds e testes em dispositivos nativos Android e iOS.
