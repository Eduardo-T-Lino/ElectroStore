# Guia do workspace ElectroStore

- Mantenha a documentação e os textos da loja em português. Código, contratos e identificadores usam inglês.
- Siga as convenções de Vertical Slice em `ElectroStore.Backend/AGENTS.md` antes de alterar a API.
- Mantenha `ElectroStore.Frontend/app` para rotas do Expo. Coloque regras da interface, estados e componentes em `src`, próximos da funcionalidade.
- Use `src/api/client.ts` para HTTP e `src/ui` para tokens e componentes compartilhados. Preserve navegação por teclado, labels acessíveis, estados de erro, foco visível e preferência por movimento reduzido.
- Use dinheiro em centavos ou `decimal` nos cálculos persistidos. O backend tem autoridade sobre preço, cupom, frete e quantidade.
- Preserve a cobertura de checkout e propriedade de dados. Execute os testes .NET, o typecheck, a exportação Expo web e o smoke do Compose quando alterar as integrações.
- Commite apenas dados fictícios e exemplos de configuração. Mantenha `.env`, bancos, binários e dependências locais fora do controle de versão.
