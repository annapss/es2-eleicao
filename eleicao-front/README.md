# eleicao-front

App mobile (Ionic + Angular) do Sistema de Simulação de Eleição Eletrônica. Consome a API Spring Boot da pasta [`../eleicao`](../eleicao).

## Requisitos

- Node.js 20 ou mais recente, com npm
- Ionic CLI: `npm install -g @ionic/cli`
- Back-end rodando (Java 21): `cd ../eleicao && ./mvnw spring-boot:run`

## Instalação e execução

```bash
npm install
ionic serve --external   # abre na porta 8100 e aceita acesso de outros aparelhos da rede
```

Login inicial: `chefe` / `trocar123` (definido em `eleicao/src/main/resources/application.properties`).

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run build` | build de produção na pasta `www/` |
| `npm test -- --watch=false` | testes unitários (Vitest) |
| `npm run lint` | lint (ESLint) |

## Configuração do endereço da API

A URL da API fica **só** em `src/environments/api.config.ts`, e os dois environments (desenvolvimento e APK) leem dela:

```ts
export const API_URL = 'http://<IP-DA-MAQUINA>:8080/api';
```

Esse arquivo **não vai para o Git**, porque cada integrante tem o próprio IP. O `npm install` cria o arquivo a partir do modelo `api.config.example.ts`, se ele ainda não existir. Também dá para copiar o modelo à mão.

Use o IP da máquina que roda o back-end, **nunca `localhost`**: no celular, `localhost` é o próprio celular.

Para configurar o IP:

1. No Windows, rode `ipconfig` e copie o "Endereço IPv4" do adaptador Wi-Fi.
2. Coloque o IP em `src/environments/api.config.ts`.
3. Celular e computador precisam estar na mesma rede Wi-Fi.

Se o celular não alcançar a API, libere a porta 8080 no firewall do Windows (PowerShell como administrador):

```powershell
New-NetFirewallRule -DisplayName "API Eleicao 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
```

Para testar no navegador do celular, libere também a porta 8100 e abra `http://<IP>:8100`.

O back-end aceita conexões da rede (o Spring escuta em todas as interfaces) e libera CORS para `/api/**` em `SegurancaConfig`. No APK, o `capacitor.config.ts` usa `androidScheme: 'http'` e `cleartext: true`, para o app chamar a API por HTTP.

## Estrutura do projeto

```
src/app/
  components/   componentes reutilizáveis (ComponentesModule)
  models/       tipos que espelham os DTOs e enums do back-end
  services/     comunicação com a API e sessão (AuthService)
  pages/        telas (cada uma com o seu módulo lazy)
  home/         tela provisória após o login (substituída na FE-05)
src/theme/variables.scss   cores, fontes e modo escuro
src/global.scss            estilos globais (botões, cards, campos, etiquetas)
```

## Componentes reutilizáveis

Importe `ComponentesModule` no módulo da sua página.

| Componente | Para que serve | Exemplo |
|---|---|---|
| `app-cabecalho` | Cabeçalho da página com título, menu ou voltar, e um slot de ações | `<app-cabecalho titulo="Eleitores" voltarPara="/chefe/home">` |
| `app-carregando` | Spinner de carregamento (`[compacto]="true"` para botões) | `<app-carregando texto="Buscando..." />` |
| `app-mensagem-erro` | Erro com botão "Tentar novamente" | `<app-mensagem-erro [mensagem]="erro" (tentarNovamente)="carregar()" />` |
| `app-lista-vazia` | Estado padrão de "dados não encontrados" ou lista vazia | `<app-lista-vazia titulo="Nenhum candidato" />` |
| `app-card-candidato` | Card de candidato com o número no estilo urna | `<app-card-candidato [candidato]="c" [selecionado]="..." (selecionar)="..." />` |

Para converter um erro do `HttpClient` em mensagem legível, use `paraErroApi(erro)` de `models/erro-api.ts`. Ele usa a `mensagem` devolvida pelo back-end e trata o status 0 (API fora do ar ou sem rede).

## Autenticação

`AuthService` (`services/auth.service.ts`):

- `login({login, senha})` chama `POST /api/auth/login`, lê o perfil e a expiração do JWT e guarda a sessão com `@capacitor/preferences`.
- `sessao()`, `perfil()` e `estaLogado()` são signals. `token()` devolve o token, ou `null` se ele expirou. `logout()` limpa a sessão.
- A sessão salva é recuperada ao abrir o app (`provideAppInitializer` em `app.module.ts`).

## Estilo

Inspirado no minhacolinha.com:

- Fundo branco e texto `#1c1c1e`.
- Verde `#2e7d32` como cor primária e amarelo `#f9a825` para destaques.
- Fontes Archivo e Archivo Black, empacotadas via `@fontsource`.
- Cards com raio de 16px e botões em pílula.
- Modo escuro automático, conforme o sistema.

## APK

Seção a ser completada na FE-29.
