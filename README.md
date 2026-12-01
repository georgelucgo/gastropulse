# GastroPulse — Gourmet & Delivery

O **GastroPulse** é um aplicativo de descoberta gastronômica e pedidos rápidos desenvolvido para a avaliação N2 de **Programação para Dispositivos Móveis**, do IFMS. Permite explorar pratos, salvar favoritos, resgatar cupons, acompanhar pedidos e gerenciar o cardápio. Também possui plano PRO de demonstração, animações e recursos nativos do dispositivo.

O projeto utiliza **React Native, Expo Router e TypeScript**. Funciona pelo **Expo Go** e também possui uma versão web instalável como **PWA (Progressive Web App)**.

> **Projeto acadêmico:** assinaturas e pedidos são simulados. Não há pagamento real nem autenticação. A API demonstrativa não oferece armazenamento durável no servidor; a persistência local não deve ser confundida com a de um sistema comercial.

## Aplicação e repositório

- **PWA publicada:** [Abrir GastroPulse](https://gastropulse.expo.app)
- **Repositório GitHub:** [Código-fonte](https://github.com/georgelucgo/gastropulse)
- **Vídeo de demonstração:** [Assistir à apresentação](https://youtube.com/shorts/UYGFGR6VNZE)

## Integrantes e divisão das tarefas

| Integrante | Principais contribuições |
| --- | --- |
| **George Lucas Goulart** | Desenvolvimento da **tela de Pedidos**: criação de pedidos, cálculo do total, acompanhamento de status, histórico, lista de salvos e cupons, armazenamento local e testes do funcionamento offline. |
| **Gabriel Ferreira Rangel** | Desenvolvimento da **Home/Explorar** e da **exibição do cardápio e detalhes dos pratos**: busca, categorias, carrossel, apresentação de fotos e informações e interface das telas. |
| **Josef Ferreira Melcher** | Desenvolvimento da **Gestão do Cardápio (CRUD)**: cadastro, edição, listagem e exclusão de pratos, integração com câmera/galeria, prévia e compressão das imagens. |
| **Lucas Silva Dias** | Implementação e ajustes dos blocos de **PWA e funcionamento offline**, **animações e desempenho**, e **recursos Free/PRO e APIs nativas**, incluindo integração e testes desses recursos. |

As atividades foram realizadas em equipe, com integração e testes conjuntos. O histórico de commits do GitHub registra as contribuições.

## Funcionalidades

### Explorar

- Buscar pratos ou restaurantes e filtrar por categoria.
- Navegar pelo carrossel de pratos, favoritar e resgatar cupons.
- Visualizar preços, informações e tempo estimado de preparo.
- Utilizar animações de carregamento, atualização por gesto e microinterações nos cards.

### Detalhes e GastroPulse Pass

- Ver fotos e informações do prato e compartilhar pelo dispositivo.
- **Free:** até dois cupons relâmpago por dia; informações nutricionais e alérgenos bloqueados.
- **PRO (simulado):** acesso aos dados exclusivos, resgates além do limite gratuito, prioridade de preparo e zoom da imagem até **3x**, inclusive por gesto de pinça no celular.
- Os dados nutricionais podem ser informados no cadastro/edição do prato, quando disponíveis.
- O estado PRO e os favoritos são mantidos localmente.

### Pedidos

- Criar pedidos de demonstração, escolher quantidade e calcular o total.
- Acompanhar os estados **Recebido → Preparando → Saiu para entrega → Entregue**.
- Consultar histórico, pratos salvos e cupons resgatados.
- Criar pedidos offline, armazená-los localmente e tentar sincronizá-los ao recuperar a conexão na PWA publicada.
- Exibir prioridade de preparo para pedidos PRO.

### Gestão do Cardápio

- **CRUD completo:** cadastrar, listar, editar e excluir pratos.
- Informar nome, categoria, preço, tempo de preparo, endereço e, opcionalmente, informações nutricionais e alérgenos.
- Capturar foto pela câmera ou escolher imagem da galeria, conferir prévia e comprimir antes de salvar.
- Manter alterações no armazenamento local após fechar e reabrir o aplicativo.

## Tecnologias e organização

| Tecnologia | Uso no projeto |
| --- | --- |
| React Native, Expo SDK 58 e Expo Router | Interface, navegação e execução no celular/web |
| TypeScript | Tipagem de pratos e pedidos (`Dish` e `Order`) |
| AsyncStorage | Armazenamento local no Android/iOS e preferências |
| IndexedDB | Persistência do cardápio e fila de pedidos na web |
| Service Worker e Cache Storage | Cache, recursos offline e sincronização na PWA |
| Web App Manifest | Instalação e ícones da PWA |
| Expo Camera, Image Picker e Image Manipulator | Câmera, galeria e compressão de imagens |
| Web Share, Vibration / Expo Haptics | Compartilhamento e feedback tátil conforme plataforma |
| Gesture Handler e animações | Zoom por pinça, transições e microinterações |

Estrutura principal:

```text
src/
  app/
    (tabs)/index.tsx       # Home / Explorar
    (tabs)/pedidos.tsx     # Pedidos e histórico
    (tabs)/gestao.tsx      # CRUD do cardápio
    prato/[id].tsx         # Detalhes e plano PRO
    api/                   # Rotas demonstrativas da versão web
    +html.tsx              # HTML e registro do Service Worker
  components/              # Cards, modais, zoom e animações
  data/                    # Pratos de exemplo e armazenamento
  types/                   # Interfaces TypeScript
public/
  manifest.json            # Instalação PWA
  sw.js                    # Service Worker
  offline.html             # Página de fallback offline
assets/images/dishes/      # Fotos dos pratos
```

## Como executar

Instale as dependências e verifique os tipos:

```bash
npm install
npx tsc --noEmit
```

Para abrir no navegador:

```bash
npx expo start --web
```

Para abrir no **Expo Go**:

```bash
npx expo start
```

Se o celular estiver em outra rede:

```bash
npx expo start --tunnel
```

Para gerar a versão web de produção e publicar em hospedagem compatível com as rotas de API:

```bash
npx expo export --platform web
eas deploy
```

A versão web utiliza rotas de API e renderização no servidor. Portanto, sua publicação requer hospedagem compatível; servir somente os arquivos estáticos não reproduz toda a aplicação.

## PWA e funcionamento offline

A versão web publicada usa `manifest.json`, `sw.js`, Cache Storage e IndexedDB para instalação, cache e persistência local. A sincronização em segundo plano é tentada quando há suporte do navegador, com alternativa de envio após a conexão retornar.

**Teste realizado:** a PWA foi instalada, abriu telas previamente armazenadas sem conexão e enviou/confirmou um pedido criado offline após a reconexão. Trata-se de uma demonstração; a API do servidor não oferece persistência durável.

## Testes realizados

- Navegação entre Home, Detalhes, Pedidos e Gestão.
- Busca, categorias, carrossel, favoritos e cupons.
- Bloqueios Free/PRO, informações nutricionais e prioridade de preparo.
- Zoom por botões e por pinça, compartilhamento e vibração no Android.
- Cadastro, edição e exclusão de pratos, câmera, galeria e persistência local.
- Criação de pedidos, alteração de status, histórico e uso offline.
- Instalação da PWA, Service Worker, cache e reconexão na versão HTTPS publicada.

Alguns recursos dependem das permissões do usuário, navegador e dispositivo.

## Resultados do Lighthouse / PageSpeed Insights

**Data das medições:** 01/12/2026. **Ambiente:** versão HTTPS publicada, em auditoria de laboratório do PageSpeed Insights.

| Categoria | Celular | Computador |
| --- | ---: | ---: |
| **Desempenho** | **69** | **81** |
| Acessibilidade | 96 | 96 |
| Boas práticas | 96 | 96 |
| SEO | 100 | 100 |

O desempenho mobile subiu de **53 para 69 pontos** após a otimização de imagens e ajustes de metadados. Os três arquivos de imagem dos pratos originais foram reduzidos em aproximadamente **69,7% no conjunto**, mantendo resolução de 1.200 × 896 pixels.

O relatório ainda indica oportunidades de melhoria na execução de JavaScript, priorização da imagem de LCP e tempo de cache. As pontuações podem variar entre execuções.

![Lighthouse — Celular](docs/prints/lighthouse-celular.webp)

![Lighthouse — Computador](docs/prints/lighthouse-computador.webp)

## Capturas de tela

### Home

![Home do GastroPulse](docs/prints/home.jpeg)

### Detalhes do prato

![Detalhes do prato](docs/prints/detalhe.jpeg)

### Plano PRO

![Plano PRO](docs/prints/pro.jpeg)

### Pedidos

![Tela de Pedidos](docs/prints/pedidos.jpeg)

### Gestão do Cardápio

![Gestão do Cardápio](docs/prints/gestao.jpeg)

### Versão Desktop

![Home no computador](docs/prints/desktop.png)

## Vídeo de demonstração

O vídeo apresenta o uso do GastroPulse: navegação, busca e carrossel, plano Free/PRO, zoom, compartilhamento, vibração, CRUD com câmera, pedidos offline, instalação da PWA e resultados do Lighthouse.

**[Assistir ao vídeo de demonstração do GastroPulse](https://youtube.com/shorts/UYGFGR6VNZE)**

## Limitações

- O plano PRO é uma ativação virtual, sem pagamento real.
- A API demonstrativa não mantém pedidos em um banco durável no servidor.
- Background Sync, câmera, vibração e compartilhamento dependem do navegador e do dispositivo.
- O Lighthouse não comprova 60 FPS constantes; a fluidez das animações foi verificada visualmente.
