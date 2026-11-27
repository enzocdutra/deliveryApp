# Black Friday da La Burguer

## Campanha

A configuração inicial fica desativada. O período padrão vai de **27/11/2026 às 00h a 28/11/2026 às 00h**, no horário de São Paulo, com fim exclusivo. O PostgreSQL fornece o relógio de vigência. O painel permite editar o período e o percentual. O padrão é **10% sobre o preço unitário do produto** e o arredondamento ocorre ao centavo mais próximo, com empate para cima.

O preço-base permanece em `produtos.preco`. Catálogo, categoria, detalhe e cotação usam o mesmo cálculo em `backend/services/promotionPricing.js`. Adicionais mantêm o preço integral. O subtotal é a soma das linhas já descontadas. Para entrega, a loja informa o frete pelo WhatsApp.

### Auditoria do catálogo

A consulta de leitura à API pública da La Burguer, em 27/11/2026, encontrou 83 registros em dez categorias. A categoria `Bebidas` contém 16 produtos, incluindo cervejas, refrigerantes, águas e suco. O resolvedor exclui essa categoria, seus códigos conhecidos e caminhos descendentes. Categorias sem classificação reconhecida ficam pendentes de revisão.

| Item | Tratamento inicial |
| --- | --- |
| Combo kids, ID 82 | Excluído porque a composição inclui refrigerante. |
| Combo LB, ID 108 | Pendente de revisão. A descrição lista hambúrgueres, fritas, nuggets e maionese. A Fran precisa confirmar a composição completa. |
| Rodízio na caixa LB | Pendente de revisão. O item de fallback continua disponível de segunda a sexta-feira e exige seis sabores distintos. |
| Extreme LB, ID 109 | Indisponível conforme a regra vigente da loja. |

A aprovação de um combo vale para sua descrição, nome e categoria revisados. Alterações nesses dados invalidam a aprovação. O painel aceita exclusões por ID de produto e por código de categoria. O catálogo atual usa categorias em texto e um registro por produto. Sabores e adicionais são opções do item. O repositório tem checkout por WhatsApp e carece de cadastro de cupons, gateway, webhook e ERP.

## Publicação

1. Em staging, prepare o PostgreSQL e configure `DATABASE_URL`. Mantenha o `JWT_SECRET` privado e configure `STORE_OPERATOR_IDS` com os IDs numéricos das contas autorizadas, separados por vírgulas. Esse conjunto autoriza tanto a campanha quanto as operações de escrita do catálogo. Cadastro e login continuam disponíveis pelo fluxo atual.
2. Instale as dependências em `backend` e inicie com `npm start`. O bootstrap aditivo cria `black_friday_campaign`, `black_friday_changes` e `whatsapp_order_handoffs`. Faça o backup operacional do PostgreSQL antes de atualizar o serviço. O setup precisa de permissão para criar as tabelas.
3. Configure `VITE_API_URL` para a API de staging e compile o frontend. Para publicar a campanha com a apresentação anterior, defina **`VITE_STOREFRONT_REDESIGN=false`** antes do build. Com a variável ausente, o redesign fica disponível.
4. Em **Painel da loja → Promoções** (`/admin/promocoes`), revise elegibilidade, extras, combos, período final e regra de acúmulo com a Fran. Envie a arte oficial em JPG, PNG ou WebP de até 2 MB e 6.000 px por lado e preencha a descrição alternativa. A arte mobile é opcional. A fachada da La Burguer fica no fundo do hero. A arte oficial, quando publicada, aparece abaixo do hero. Escolha entre a imagem clicável e a imagem com o botão **Ver ofertas**. Os dois formatos abrem a seção de ofertas.
5. Depois da revisão em staging, publique a API antes do frontend. Com a campanha desativada, valide um produto comum, uma bebida, o rodízio e o fluxo do WhatsApp. O responsável habilita a campanha e confirma no painel. Verifique uma oferta, um carrinho misto, a reprecificação e um pedido de teste.
6. Antes de cobrar, cole a referência recebida no WhatsApp em **Conferir pedido do WhatsApp**. Compare itens, adicionais e subtotal com o registro do servidor e combine o frete separadamente. A referência registra a preparação do pedido. O envio, a aceitação e o pagamento acontecem com a loja pelo WhatsApp.

As cotações duram até cinco minutos e expiram na próxima fronteira da campanha quando ela ocorre antes disso. Na preparação do pedido, o servidor recalcula todos os preços a partir dos IDs, quantidades, sabores e adicionais. Se o carrinho mudar de valor, a interface pede nova confirmação. A referência preserva o subtotal autorizado pelo cliente e o preço-base e o desconto de cada linha. Nome, endereço, forma de pagamento e observações seguem na mensagem do WhatsApp.

## Rollback

- Campanha. Desabilite no painel para passar a calcular o preço-base imediatamente. A loja aberta consulta a campanha a cada 20 segundos e na volta à aba. O checkout consulta o servidor a cada preparação. Confira a retirada da tarja, dos selos e da arte. Mantenha as referências já preparadas para consulta.
- Redesign. Faça um novo build do frontend com `VITE_STOREFRONT_REDESIGN=false`. Tarja, preços, painel, cotação e referência permanecem disponíveis.
- Backend. Caso seja necessário restaurar a versão anterior da API, desabilite a campanha e restaure uma versão do frontend compatível com ela. Preserve as tabelas da campanha, seu log e as referências para conferência. Use o backup e o procedimento de recuperação da infraestrutura.

## Arquivos e verificação

- `backend/services`, `backend/routes` e `backend/models/promotionModel.js` implementam precificação, vigência, operação administrativa, cotação e persistência.
- `frontend/src/components`, `frontend/src/hooks` e `frontend/src/pages/admin/Promotions.jsx` exibem campanha, revisão comercial, carrinho e painel.
- `frontend/src/storefront` contém a apresentação alternativa e as animações GSAP. O modal nativo mantém foco e Escape. GSAP entra sob demanda e respeita a preferência de movimento reduzido.

Execute `npm test` em `backend` com `TEST_DATABASE_URL` apontando para um PostgreSQL descartável. A integração usa um esquema isolado. Em `frontend`, execute `npm run lint`, `npm run build` e `npm run test:e2e`, usando a mesma URL de teste. Instale o Chromium de teste com `npx playwright install chromium` ou defina `E2E_CHANNEL=msedge` para o Edge instalado. A suíte de navegador usa um catálogo representativo, captura o link preparado e não abre o WhatsApp. Teste também com `VITE_STOREFRONT_REDESIGN=false` para validar a publicação independente.

Foram aplicadas Frontend Design, Web Design Guidelines, Taste, Animate e Emil Design Eng. Fotografias e Lexend vêm do acervo da loja. O fechamento da campanha, a aprovação dos itens pendentes e a arte oficial dependem da revisão da Fran antes de habilitar.

### Resultados de revisão

O Lighthouse mobile rodou sobre builds de produção locais e um catálogo de teste em PostgreSQL. A configuração simulou rede de 150 ms de RTT, 1,64 Mbps e CPU quatro vezes mais lenta. A campanha estava ativa no cenário depois. As medições antecedem a troca da foto principal pela fachada.

| Medida | Antes | Depois |
| --- | ---: | ---: |
| Desempenho | 76 | 92 |
| Acessibilidade | 88 | 100 |
| LCP | 4,21 s | 3,36 s |
| CLS | 0,000 | 0,029 |
| TBT | 403 ms | 51 ms |
| JavaScript inicial, gzip | 118,58 kB | 110,90 kB |

O LCP de laboratório ficou acima da referência de 2,5 s. INP p75 depende de tráfego real. O axe-core retornou zero violações automatizadas em home e catálogo, produto, carrinho e checkout e painel de campanha. O navegador de teste foi o Edge em desktop e mobile emulado, com larguras de 320, 375, 390, 768, 1024 e 1440 px e simulação de zoom a 200%.

A suíte do backend passou 6 testes, incluindo integração com PostgreSQL. O Playwright passou 5 cenários por configuração, com e sem redesign. Lint e build passaram. O projeto usa JavaScript e os manifests oferecem lint e build para validação estática. O `npm audit --omit=dev` registrou 10 alertas no frontend e 18 no backend, os mesmos totais observados nas dependências anteriores.
