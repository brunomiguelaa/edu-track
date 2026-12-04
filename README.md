# EduTrack — Gestão de Ocorrências e Acompanhamento Estudantil

![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![CSS3](https://img.shields.io/badge/Design%20System-Slate%20%2B%20Indigo-4F46E5?style=flat-square)

---

## Resumo Executivo

O **EduTrack** é uma aplicação web SaaS desenvolvida para instituições de ensino centralizarem o registro de ocorrências disciplinares, o acompanhamento pedagógico individual e os encaminhamentos de estudantes em tempo real. Ele substitui planilhas dispersas e anotações manuais por um painel autenticado com motor automático de alertas — destacando imediatamente estudantes que atingem o limite de ocorrências ou entram em reincidência —, histórico cronológico unificado pronto para impressão e exportação consolidada para Excel.

---

## Screenshots

> ⚠️ **Aviso sobre privacidade e dados:** Todas as capturas de tela abaixo foram geradas a partir do **Modo Demonstração** utilizando exclusivamente **dados hipotéticos e 100% fictícios** (nomes, turmas, ocorrências e encaminhamentos simulados apenas para fins de portfólio).

### Tela de Login (Acesso Restrito + Modo Demonstração)
![Screenshot - Tela de Login](docs/screenshots/login.png)

### Painel Principal e Alertas de Encaminhamento (Simulação com Dados Hipotéticos)
![Screenshot - Painel e Alertas](docs/screenshots/dashboard-alertas.png)

### Gestão de Estudantes e Filtros
![Screenshot - Módulo de Estudantes](docs/screenshots/estudantes.png)

### Registro e Histórico de Ocorrências
![Screenshot - Módulo de Ocorrências](docs/screenshots/ocorrencias.png)

### Ficha Individual e Linha do Tempo (Timeline)
![Screenshot - Ficha Individual do Estudante](docs/screenshots/ficha-timeline.png)

---

## Como Funciona (Fluxo do Usuário)

### Perfis de Acesso e Segurança
O sistema opera em modelo **100% autenticado (perfil administrativo/coordenação pedagógica)** com **Modo Demonstração interativo** para avaliação rápida:
- **Modo Demonstração (Portfólio):** acessível diretamente na tela de login através do botão **"Explorar Modo Demonstração"**, carrega dados fictícios em memória (incluindo estudantes em alerta de 1º ciclo e de reincidência) e permite testar CRUD completo, timeline, impressão e exportação Excel sem precisar configurar um projeto Firebase.
- **Usuários não autenticados:** não possuem acesso a dados reais. A aplicação exibe exclusivamente a tela de login, e as regras do Firestore (`firestore.rules`) bloqueiam qualquer leitura ou escrita sem sessão válida no Firebase Authentication.
- **Equipe Pedagógica / Administradores:** acessam o painel completo com e-mail e senha cadastrados no Firebase Authentication, mantendo persistência local de sessão e identificação automática do autor em cada ocorrência ou encaminhamento registrado.

### Passo a Passo das Principais Funcionalidades

1. **Login Seguro**
   - Autenticação via e-mail e senha com tratamento amigável de erros do Firebase Auth e exibição do nome formatado do usuário no cabeçalho.
2. **Painel & Motor de Alertas de Encaminhamento**
   - Exibe 4 indicadores em tempo real: total de estudantes cadastrados, ocorrências registradas, estudantes em alerta e encaminhamentos concluídos.
   - **Regra de negócio automatizada:**
     - **1º ciclo (sem encaminhamentos prévios):** ao registrar a **3ª ocorrência**, o estudante entra automaticamente em **Alerta de Encaminhamento** e aparece em destaque no topo do painel e no badge da aba.
     - **Ciclos de reincidência (após 1 ou mais encaminhamentos):** qualquer **nova ocorrência** (4ª, 5ª, etc.) dispara imediatamente um alerta de **Reincidência**.
   - Tabela de acompanhamento priorizando estudantes em alerta e ordenados por volume acumulado de ocorrências, com busca rápida e exportação para Excel.
3. **Módulo de Estudantes**
   - Cadastro, edição e exclusão de estudantes com dados de turma/série, coordenador responsável e sinalizadores de acompanhamento especializado (**Laudo Médico/Pedagógico** e **Tutor/Monitor de Apoio**).
   - Busca textual por nome, turma ou coordenador, além de filtro dinâmico por turma.
   - Exclusão com **integridade referencial em cascata** (remove automaticamente ocorrências e encaminhamentos vinculados ao estudante excluído).
4. **Registro e Edição de Ocorrências**
   - Lançamento rápido por modal (a partir do cabeçalho, da tabela ou da aba Ocorrências) com categorização por motivo (indisciplina, conflito, uso de celular, atraso reiterado, dano ao patrimônio, etc.), data/hora personalizável e descrição detalhada.
   - Possibilidade de editar ocorrências existentes tanto na tabela geral quanto diretamente na linha do tempo do estudante.
5. **Encaminhamentos Pedagógicos**
   - Registro formal de intervenções (reunião com responsáveis, orientação pedagógica, apoio psicológico, termo de compromisso, conselho de classe ou plano personalizado).
   - Ao concluir o encaminhamento, as ocorrências pendentes do ciclo atual são zeradas (`status: "normal"`), removendo o estudante do alerta enquanto todo o histórico permanece intacto.
6. **Ficha Individual (Timeline & Impressão) e Exportação Excel**
   - Modal com a ficha completa do estudante unificando ocorrências e encaminhamentos em ordem cronológica reversa.
   - Layout otimizado com `@media print` para impressão limpa de relatórios pedagógicos.
   - Exportação de relatório consolidado em `.csv` com separador `;` e **UTF-8 BOM (`\uFEFF`)** para abertura direta no Microsoft Excel sem quebra de acentuação.

---

## Tecnologias e Arquitetura

### Stack Utilizada
- **Front-end:** HTML5 semântico, CSS3 moderno (Design System customizado em Slate + Indigo) e JavaScript (ES Modules).
- **Build Tool & Dev Server:** [Vite](https://vitejs.dev/) para empacotamento otimizado e gerenciamento seguro de variáveis de ambiente (`import.meta.env`).
- **Autenticação:** Firebase Authentication (e-mail/senha com `browserLocalPersistence`).
- **Banco de Dados:** Cloud Firestore (NoSQL em tempo real via `onSnapshot`), compatível com o plano gratuito (Spark).
- **Hospedagem:** Preparado para deploy no Firebase Hosting (`firebase.json` apontando para `dist/`).

### Estrutura de Pastas

```text
edutrack/
├── public/
│   ├── favicon.svg          # Ícone vetorial da aplicação
│   └── manifest.json        # Web App Manifest (PWA metadata)
├── css/
│   └── style.css            # Design System (Slate + Indigo), modais, timeline e @media print
├── js/
│   ├── firebase-config.js   # Inicialização modular do Firebase via variáveis de ambiente
│   ├── auth.js              # Controle de sessão, validação, Modo Demo e formatação de usuário
│   ├── demo-data.js         # Dados fictícios iniciais para o Modo Demonstração interativo
│   ├── db.js                # Operações CRUD no Firestore (e store em memória no Modo Demo)
│   └── app.js               # Estado em memória, listeners em tempo real, filtros e exportação CSV
├── index.html               # Interface SPA com abas e modais
├── firestore.rules          # Regras de segurança exigindo autenticação
├── firebase.json            # Configuração de Hosting e Firestore
├── vite.config.js           # Configuração de build e servidor de desenvolvimento
├── .env.example             # Template de variáveis de ambiente do Firebase
├── .gitignore               # Exclusão de credenciais (.env), build e caches
└── package.json             # Dependências e scripts npm
```

### Modelagem de Dados (Cloud Firestore)

- **`students`**: dados cadastrais (`nome`, `turma`, `coordenador`, `possuiLaudo`, `possuiTutor`), contadores (`activeOccurrences`, `totalOccurrences`, `totalEncaminhamentos`), `status` (`"normal" | "alerta_encaminhamento"`) e timestamps.
- **`occurrences`**: registros vinculados por `studentId`, contendo `tipo`, `descricao`, `dataHora`, `criadoPor`, `occurrenceNumber` e `activeOccNumber`.
- **`encaminhamentos`**: intervenções vinculadas por `studentId`, contendo `tipoEncaminhamento`, `observacoes`, `responsavelAtendimento`, `encaminhamentoNumero`, `occurrencesAtendidas` e `dataHora`.

### Decisões Técnicas Relevantes
- **Sincronização reativa sem reload:** uso de `onSnapshot` nas três coleções para atualizar métricas, alertas e tabelas em tempo real entre múltiplos operadores simultâneos.
- **Consistência de dados no client-side:** exclusão em cascata ao remover estudantes e rotina `purgeOrphanedRecords()` na inicialização para evitar registros órfãos.
- **Zero credenciais no repositório:** todas as chaves do Firebase são lidas exclusivamente via `import.meta.env` com validação preventiva caso o `.env` não esteja configurado.
- **Prevenção de XSS:** sanitização via `escapeHtml()` antes da renderização dinâmica dos dados nas tabelas e na timeline.

---

## Como Rodar Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) (v18+ recomendada) e `npm`
- Uma conta gratuita no [Firebase Console](https://console.firebase.google.com/)

### 1. Clone o repositório e instale as dependências

```bash
git clone https://github.com/brunomiguelaa/edu-track.git
cd edu-track
npm install
```

### 2. Configure o Firebase
1. No [Firebase Console](https://console.firebase.google.com/), crie um novo projeto.
2. Ative o **Authentication** com o provedor **E-mail/senha** e crie ao menos um usuário administrador na aba *Users*.
3. Ative o **Cloud Firestore** (modo de produção) e publique as regras contidas no arquivo `firestore.rules`.
4. Em *Configurações do projeto > Seus aplicativos*, registre um aplicativo **Web** e copie as chaves de configuração.

### 3. Configure as variáveis de ambiente

Copie o arquivo de exemplo para `.env` na raiz do projeto:

```bash
cp .env.example .env
```

Preencha o `.env` com as credenciais do seu projeto Firebase:

```env
VITE_FIREBASE_API_KEY=sua_api_key
VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=seu-projeto
VITE_FIREBASE_STORAGE_BUCKET=seu-projeto.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=000000000000
VITE_FIREBASE_APP_ID=1:000000000000:web:xxxxxxxxxxxx
```

> **Importante:** o arquivo `.env` já está listado no `.gitignore` e nunca deve ser versionado.

### 4. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

Acesse a URL exibida no terminal (por padrão `http://localhost:5173`). Você pode fazer login com o usuário criado no Firebase Authentication ou clicar em **"Explorar Modo Demonstração"** para testar imediatamente com dados fictícios (mesmo sem criar o arquivo `.env`).

### 5. Build de Produção

```bash
npm run build
```

Os arquivos otimizados serão gerados na pasta `dist/`, prontos para deploy no Firebase Hosting, Vercel ou Netlify.
