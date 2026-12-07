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

### Produção (Render)

O build de produção (`npm run build`) executa `scripts/gerar-environment.js` antes do `ng build`. Ele lê a variável `API_URL` do ambiente de build e grava `src/environments/environment.ts`, que é usado pelo interceptor `apiBaseInterceptor` para prefixar as chamadas `/api`. Sem `API_URL`, as chamadas ficam relativas (usadas pelo proxy do `ng serve` e pelo nginx do Docker).

No Render, defina `API_URL` no Static Site com a URL pública do backend, sem barra final. O arquivo `public/_redirects` envia todas as rotas para `index.html`, para que o refresh em rotas como `/explorar` funcione.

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
