# Chá de casa nova

Lista colaborativa de presentes para um chá de casa nova. A anfitriã compartilha um link no WhatsApp; cada convidado escolhe um presente, deixa o nome e pronto. A reserva aparece na hora para todos, sem cadastro, sem pagamento e sem presente repetido.

| Convite | Lista | Reserva |
| --- | --- | --- |
| ![Convite no celular](docs/screenshots/convite-mobile.jpg) | ![Lista no computador](docs/screenshots/lista-desktop.jpg) | ![Reserva no celular](docs/screenshots/reserva-mobile.jpg) |

**Tecnologias:** React, Vite, TypeScript, Tailwind CSS, Firebase (Firestore e Authentication), Zod, Lucide, Vitest, Playwright e Vercel.

## Executar localmente

Requisitos: Node 22.12 ou mais novo e Java 21 ou mais novo (só para o emulador).

```bash
npm install
npm run demo
```

Abra <http://localhost:5173>. O comando inicia o emulador do Firebase com dados fictícios; não é preciso ter conta no Firebase. O painel fica em `/admin`, com `anfitria@example.com` e `casanova123`. Essa conta só existe no emulador, e tudo é apagado ao encerrar.

Para usar o seu projeto Firebase, copie `.env.example` para `.env.local`, preencha e rode `npm run dev`. Atenção: assim você mexe nos dados reais.

## Configurar o Firebase

### 1. Criar o projeto

1. Em <https://console.firebase.google.com>, crie um projeto. O Google Analytics não é necessário.
2. Mantenha o plano **Spark** (gratuito) e não cadastre forma de pagamento.
3. Em **Configurações do projeto > Seus apps**, adicione um app **Web** e copie `apiKey`, `authDomain`, `projectId` e `appId` para `.env.local`.

Esses quatro valores são identificadores públicos e ficam visíveis no navegador. A proteção vem das regras de segurança. Já uma **chave de conta de serviço** é secreta: este projeto não usa nenhuma.

### 2. Habilitar o Firestore

Em **Firestore Database > Criar banco de dados**, escolha o **modo de produção** e a região `southamerica-east1` (São Paulo). A região não pode ser trocada depois. Mantenha o nome `(default)`.

### 3. Publicar as regras de segurança

```bash
npx firebase login
npx firebase deploy --only firestore:rules --project SEU_PROJECT_ID
```

Sem este passo a página mostra erro, porque o modo de produção bloqueia tudo. Repita sempre que `firestore.rules` mudar.

### 4. Configurar o Authentication

1. Em **Authentication > Método de login**, ative **E-mail/senha** (sem link por e-mail).
2. Em **Authentication > Configurações > Ações do usuário**, desative a criação de contas, se a opção aparecer. É uma camada extra: mesmo que alguém crie uma conta, ela não ganha nenhuma permissão.
3. Em **Configurações > Domínios autorizados**, adicione o domínio do site.

### 5. Cadastrar o primeiro administrador

Não existe cadastro de administradores no site, de propósito.

1. Em **Authentication > Usuários**, adicione um usuário com e-mail e uma senha forte.
2. Copie o **UID** que aparece na lista.
3. Em **Firestore Database**, crie a coleção `admins`. No **ID do documento**, cole o UID. Adicione um campo `email` (texto) só para identificação.
4. Entre em `/admin`.

Para remover o acesso de alguém, exclua o documento em `admins`.

### 6. Preencher o evento

No painel, abra **Evento** e salve nomes, título, mensagem, data e capa. Depois use **Cadastrar vários** para colar a lista de presentes. Produção começa vazia: os dados de demonstração nunca são enviados para lá.

## Publicar na Vercel

1. Em <https://vercel.com/new>, importe o repositório. As configurações de build já estão em `vercel.json`.
2. Em **Environment Variables**, adicione as quatro variáveis `VITE_FIREBASE_*` e, se quiser, `VITE_OG_TITLE` e `VITE_OG_DESCRIPTION`.
3. Publique e adicione o domínio final aos domínios autorizados do Firebase (passo 4.3).
4. Envie o link para você mesmo no WhatsApp e confira a prévia.

As variáveis `VITE_*` são gravadas durante o build. Depois de alterá-las, faça um novo deploy.

**Prévia no WhatsApp:** o robô do WhatsApp não executa JavaScript, então título e descrição da prévia vêm das variáveis `VITE_OG_*`, e não do painel. O WhatsApp também guarda a prévia por um tempo; para testar uma mudança, acrescente `?v=2` ao link. A imagem é `public/og-image.jpg`, gerada por `npm run og-image`.

**Uso comercial:** o plano Hobby da Vercel é restrito a uso pessoal e não comercial. Se o site for um serviço pago por um cliente, confira os [termos](https://vercel.com/docs/limits/fair-use-guidelines) antes de publicar.

## Limites gratuitos

| Recurso (Spark) | Limite | Uso deste projeto |
| --- | --- | --- |
| Leituras do Firestore | 50 mil por dia | Cada visita lê a lista inteira mais o evento |
| Gravações | 20 mil por dia | Uma por reserva ou edição |
| Armazenamento | 1 GiB | Alguns KB |

Com 40 presentes, cada visita usa cerca de 41 leituras, o que dá perto de 1.200 visitas por dia. Cada reserva soma uma leitura por pessoa com a página aberta. Se o limite diário acabar, o Spark pausa o serviço até o dia seguinte, sem cobrança.

As imagens são endereços externos, sem Firebase Storage. Confirme os valores atuais em <https://firebase.google.com/pricing>.

## Testes

```bash
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm run test:unit   # validações, filtros, busca e cadastro em lote
npm run test:rules  # regras e serviços no emulador do Firestore
npm run test:e2e    # Playwright em celular e computador
npm run check       # tudo acima, mais o build de produção
```

Na primeira vez, instale o navegador com `npx playwright install chromium`. Os testes de navegador usam o build de produção com os mesmos cabeçalhos de segurança da Vercel e verificam acessibilidade com o axe.

`firebase-tools` está na versão 15 porque a 16 exige Java 25.

## Como funciona

```
src/
  lib/        validações, filtros, formatação e conexão com o Firebase
  services/   leitura e gravação no Firestore
  hooks/      dados em tempo real e sessão do administrador
  components/ peças visuais compartilhadas
  features/   página pública e painel
firestore.rules   quem pode ler e gravar o quê
scripts/          dados de demonstração, imagem de prévia e screenshots
tests/            unit, rules e e2e
```

| Documento | Campos |
| --- | --- |
| `gifts/{id}` | `name`, `description`, `category`, `imageUrl`, `purchaseUrl`, `reservedBy`, `reservedAt`, `createdAt`, `updatedAt`, `order` |
| `settings/event` | `hosts`, `title`, `message`, `date`, `coverImageUrl`, `updatedAt` |
| `admins/{uid}` | `email` (só para identificação) |

### Decisões técnicas

- **Reserva em duas camadas.** O navegador usa uma transação que confere se o presente está livre. As regras repetem a checagem no servidor, então nem quem ignora o site consegue sobrescrever uma reserva.
- **`reservedBy: null` significa disponível.** Não há um campo de estado que possa ficar em desacordo.
- **Administrador é quem está em `admins`.** Ter uma conta não basta, e a coleção só muda pelo console.
- **Dados do administrador também são validados** pelas regras, inclusive os links, que só aceitam `http` e `https`.
- **Convidados não baixam o código do painel** nem o do Authentication.
- **O site pede para não ser indexado** por buscadores, já que mostra nomes de convidados.
- **Sem imagem de capa,** a página mostra a fachada de uma casinha na mesma etiqueta.

### Limitações conhecidas

- Quem tem o link pode reservar com qualquer nome, porque não há cadastro. A anfitriã corrige cancelando a reserva no painel.
- Nomes e reservas são visíveis para qualquer pessoa com o link.
- Convidados não cancelam a própria reserva: o site orienta a falar com os anfitriões.

## Créditos

Fotos de demonstração: [Unsplash](https://unsplash.com/license), carregadas por link. Fontes: Rosarivo e Figtree, sob a SIL Open Font License.
