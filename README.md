# Barberis - Frontend

Aplicação Angular 22 (componentes standalone) que consome a API REST do backend.

## Pré-requisitos

- [Node.js 24 LTS](https://nodejs.org/) (o Angular 22 exige Node 22.22+, 24.15+ ou 26+; inclui o npm; a imagem Docker usa `node:24-alpine`)
- Git
- Backend em execução (veja o [README do backend](https://github.com/sanfergio/barberis-backend#readme))
- Google Chrome, apenas para rodar os testes unitários

## Instalação

```bash
git clone https://github.com/sanfergio/barberis-frontend.git
cd barberis-frontend
npm ci
```

## Executar localmente

1. Suba o backend primeiro, em `http://localhost:5000`.
2. Na raiz do frontend:

```bash
npm start
```

3. Acesse `http://localhost:4200`.

O `npm start` roda `ng serve` com o arquivo `proxy.conf.js`. Todas as chamadas para `/api` são encaminhadas para o endereço definido em `API_URL` no arquivo `.env` (padrão `http://localhost:5000`). Para apontar para outro backend ou porta, edite a variável:

```bash
cp .env.example .env
```

Se o backend não estiver no ar, as telas que carregam dados ficam vazias ou com erro.

Para usar outra porta: `npx ng serve --port 4300`.

## Áreas de acesso

- Parceiros entram em `/partner/entrar` e acessam o painel em `/partner/painel`. A agenda permite selecionar barbeiro e dia, consultar agendamentos e criar ou remover bloqueios.
- O painel está dividido em `/partner/painel/agenda`, `/partner/painel/barbeiros`, `/partner/painel/pagina`, `/partner/painel/feedbacks`, `/partner/painel/servicos` e `/partner/painel/pacotes`. Feedbacks ainda não estão disponíveis.
- Em Barbeiros, o parceiro pode editar nomes ou remover profissionais sem agendamentos confirmados futuros ou em andamento. A remoção preserva o histórico.
- Em Página, o nome pode ser alterado e o endereço é preenchido pelo ViaCEP. O backend usa a BrasilAPI para obter coordenadas aproximadas pelo CEP, não pelo número. Sem coordenadas disponíveis, o endereço não é salvo.
- Em Página, envie até cinco fotos PNG, JPG/JPEG ou WebP de até 5 MB e escolha a foto de perfil exibida no painel e na busca. Fotos podem ser removidas para abrir espaço.
- Serviços e pacotes podem ser editados ou removidos em suas respectivas páginas. Um serviço usado em pacote ativo não pode ser removido até que o pacote seja alterado ou removido.
- O anúncio só aparece para clientes após cadastrar endereço validado, foto, barbeiro e serviço ativo. Endereços existentes precisam ser confirmados novamente após a migração.
- No painel, **Visualizar meu anúncio** abre uma prévia privada em modo de leitura, inclusive antes da publicação.
- O cadastro de parceiros e de novas barbearias está temporariamente desativado no frontend; parceiros existentes continuam acessando o painel.
- Clientes entram em `/cliente/entrar`, cadastram-se em `/cliente/cadastro`, acessam a busca em `/explorar` e consultam ou alteram seus agendamentos em `/cliente/agendamentos`.
- O cadastro de clientes, inclusive durante o agendamento, exige aceite dos termos disponíveis em `/termos`. O aceite é verificado no frontend e não é registrado no banco.
- A busca usa a localização atual do dispositivo quando autorizada. As distâncias são aproximadas, em linha reta, pois a posição da barbearia é obtida pelo CEP; sem localização, a lista é exibida sem distâncias.
- Os endereços antigos `/painel` e `/barbeiro/entrar` ou `/barbeiro/cadastro` redirecionam para a área de parceiros.
- No anúncio, o agendamento segue a ordem barbeiro, serviço, data e horário. Serviços incluídos em um pacote selecionado não podem ser adicionados novamente. As avaliações são públicas; clientes autenticados escolhem um barbeiro e enviam nota e comentário. Parceiros podem visualizar anúncios em modo de leitura.
- Falhas de carregamento aparecem na própria página, com opção de tentar novamente quando disponível. Confirmações e resultados de ações importantes aparecem em modal.
- Na primeira visita é apresentada uma escolha sobre armazenamento opcional, guardada no navegador. O mapa do Google é carregado automaticamente no anúncio e pode receber dados e utilizar cookies independentemente dessa escolha.

## Build de produção

```bash
npm run build
```

Os arquivos são gerados em `dist/`.

## Testes

Os testes usam Karma e Jasmine e precisam de um Chrome instalado. Para rodar uma vez, sem modo watch, em Chrome headless:

```bash
npx ng test --watch=false --browsers=ChromeHeadless
```

Se o Karma não encontrar o Chrome, defina a variável `CHROME_BIN` apontando para o executável.

## Estrutura

```
src/app/
  core/       serviços compartilhados: api (BarbershopApiService) e auth (AuthService)
  pages/      telas (ex.: explore, barbershop, dashboard)
  components/ componentes reutilizáveis
```

## Problemas comuns

- **Erros em `/api` ou tela sem dados:** o backend não está rodando em `localhost:5000`.
- **Porta 4200 ocupada:** use `npx ng serve --port 4300`.
- **PowerShell bloqueia `npm`:** execute pelo Git Bash ou use `npm.cmd` / `npx.cmd`.
- **Testes não abrem o navegador:** instale o Chrome ou defina `CHROME_BIN`.
