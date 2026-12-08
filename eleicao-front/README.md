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
  components/     componentes reutilizáveis (ComponentesModule)
  guards/         proteção das rotas por perfil (perfilGuard, visitanteGuard)
  interceptors/   token em toda requisição e tratamento central de erros
  models/         tipos que espelham os DTOs e enums do back-end
  services/       ApiService, AuthService, MensagemService
  pages/
    login/
    chefe/        telas do Chefe da Seção (home, ...)
    eleitor/      telas do Eleitor
    candidato/    telas do Candidato
  menu.ts         itens do menu lateral, por perfil
  app-routing.module.ts   rotas agrupadas por perfil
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
| `app-status-eleicao` | Selo da situação da eleição: Agendada (amarelo), Aberta (verde), Encerrada (cinza) | `<app-status-eleicao [status]="eleicao.status" />` |
| `app-acoes-eleicao` | Botões "Abrir votação" (eleição agendada) e "Encerrar votação" (aberta), com confirmação; emite a eleição atualizada pela API | `<app-acoes-eleicao [eleicao]="e" (alterada)="trocar($event)" (desatualizada)="carregar()" />` |
| pipe `dataBr` | Data da API (`2026-12-03`) no formato brasileiro (`03/12/2026`), sem erro de fuso horário | `{{ eleicao.data \| dataBr }}` |
| pipe `cpf` | CPF da API (`12345678901`) com máscara (`123.456.789-01`) | `{{ eleitor.cpf \| cpf }}` |

## Comunicação com a API

Todas as chamadas passam pelo `ApiService` (`services/api.service.ts`). Os caminhos são relativos a `apiUrl`, que já termina em `/api`:

```ts
@Injectable({ providedIn: 'root' })
export class EleitorService {
  private readonly api = inject(ApiService);

  listar() { return this.api.get<Eleitor[]>('/eleitores'); }
  buscar(id: number) { return this.api.get<Eleitor>(`/eleitores/${id}`); }
  criar(dados: NovoEleitor) { return this.api.post<Eleitor>('/eleitores', dados); }
  excluir(id: number) { return this.api.delete(`/eleitores/${id}`); }
}
```

Dois interceptors (`interceptors/`, registrados em `app.module.ts`) atuam em toda requisição:

- **`authInterceptor`** envia `Authorization: Bearer <token>` quando há sessão.
- **`erroInterceptor`** converte todo erro em `ErroApi` (`{status, mensagem}`, com a mensagem do back-end quando existe) e faz o tratamento global:

| Status | O que acontece |
|---|---|
| 0 (API fora do ar ou sem rede) | aviso "Não foi possível conectar ao servidor..." |
| 401 (token ausente ou expirado) | encerra a sessão, volta ao login e avisa "Sua sessão expirou" |
| 403 (perfil sem permissão) | aviso "Acesso negado" |
| 404 | sem aviso global: a tela mostra `app-lista-vazia` ou `app-mensagem-erro` |
| 400, 409, 422 | sem aviso global: a tela mostra `erro.mensagem` (ex.: "Já votou para este cargo") |

Na tela, o erro chega pronto:

```ts
this.eleitorService.buscar(id).subscribe({
  next: (e) => this.eleitor.set(e),
  error: (erro: ErroApi) => this.erro.set(erro),   // erro.status, erro.mensagem
});
```

Os status 0, 401 e 403 já foram avisados pelo interceptor. Para não repetir a mensagem na tela, use `ehErroGlobal(erro)` de `models/erro-api.ts`:

```ts
error: (erro: ErroApi) => {
  if (!ehErroGlobal(erro)) this.erro.set(erro.mensagem);   // ex.: 409 "Já existe eleição nessa data e turno"
},
```

Se a própria tela mostra o erro e não quer os avisos globais, passe `{ erroNaTela: true }` (ex.: o login, em que 401 é senha errada): `api.post('/auth/login', dados, { erroNaTela: true })`.

### Mensagens e confirmações

`MensagemService` (`services/mensagem.service.ts`):

- `sucesso(texto)`, `erro(texto)` e `aviso(texto)` mostram um aviso rápido (toast).
- `await confirmar(titulo, texto, textoBotao)` abre uma confirmação e devolve `true` ou `false`.

```ts
if (await this.mensagem.confirmar('Excluir eleitor', 'Esta ação não pode ser desfeita.', 'Excluir')) {
  this.eleitorService.excluir(id).subscribe({
    next: () => this.mensagem.sucesso('Eleitor excluído.'),
    error: (erro: ErroApi) => this.mensagem.erro(erro.mensagem),
  });
}
```

## Autenticação

`AuthService` (`services/auth.service.ts`):

- `login({login, senha})` chama `POST /api/auth/login`, lê o perfil e a expiração do JWT e guarda a sessão com `@capacitor/preferences`.
- `sessao()`, `perfil()` e `estaLogado()` são signals. `token()` devolve o token, ou `null` se ele expirou.
- `sair()` limpa a sessão e volta ao login sem deixar a tela anterior no histórico. `encerrarSessao(motivo)` faz o mesmo e mostra o motivo; é usado no 401.
- A sessão salva é recuperada ao abrir o app (`provideAppInitializer` em `app.module.ts`).

## Perfis, rotas e menu

Depois do login, cada perfil vai para a sua home (`HOME_DO_PERFIL` em `models/perfil.ts`):

| Perfil | Home | Grupo de rotas |
|---|---|---|
| Chefe da Seção (`CHEFE_SECAO`) | `/chefe/home` | `/chefe/...` |
| Eleitor (`ELEITOR`) | `/eleitor/home` | `/eleitor/...` |
| Candidato (`CANDIDATO`) | `/candidato/home` | `/candidato/...` |

Os guards (`guards/`) controlam o acesso:

- **`perfilGuard(...perfis)`**: sem sessão, vai para o login; com perfil errado, mostra "Acesso negado" e volta para a home do próprio perfil.
- **`visitanteGuard`**: quem já está logado e abre o login vai direto para a sua home.

### Como criar uma tela do seu perfil

1. Crie a página em `src/app/pages/<perfil>/<tela>/`, com o próprio módulo, como em `pages/chefe/home/`.
2. Acrescente a rota em `children` do grupo do seu perfil, em `app-routing.module.ts`. O `perfilGuard` do grupo já protege a tela:

   ```ts
   { path: 'eleitores', loadChildren: () => import('./pages/chefe/eleitores/eleitores.module').then((m) => m.EleitoresPageModule) },
   ```

3. Acrescente o item no menu, em `menu.ts`:

   ```ts
   { titulo: 'Eleitores', rota: '/chefe/eleitores', icone: 'people-outline', perfis: ['CHEFE_SECAO'] },
   ```

Uma tela aberta a mais de um perfil (ex.: resultado, FE-27) fica fora dos grupos e recebe o guard com todos os perfis permitidos:

```ts
{ path: 'resultado', canActivate: [perfilGuard('CHEFE_SECAO', 'ELEITOR', 'CANDIDATO')], loadChildren: ... },
```

O menu lateral (`app.component.html`) só aparece com usuário logado, mostra só os itens do perfil e tem o botão "Sair".

## Estilo

Inspirado no minhacolinha.com:

- Fundo branco e texto `#1c1c1e`.
- Verde `#2e7d32` como cor primária e amarelo `#f9a825` para destaques.
- Fontes Archivo e Archivo Black, empacotadas via `@fontsource`.
- Cards com raio de 16px e botões em pílula.
- Modo escuro automático, conforme o sistema.

## APK

Seção a ser completada na FE-29.

### Ícone do app

O ícone fica em `src/assets/icon/icone.png`, um recorte quadrado de 512 px da foto `src/assets/icon/urna.jpg`. No navegador ele é usado direto pelo `index.html`. No APK, o `npx cap sync android` roda `scripts/gerar-icones.mjs` (script `capacitor:sync:after` do `package.json`), que gera os PNGs de `android/app/src/main/res/mipmap-*` a partir desse PNG. Como a pasta `android/` fica fora do Git, cada máquina gera os seus. Para trocar o ícone, substitua o `icone.png` por outro PNG quadrado (RGB ou RGBA de 8 bits, de 512 px ou mais) e rode `npx cap sync android` ou `npm run icones`.
