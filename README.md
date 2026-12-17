<img width="1857" height="866" alt="image" src="https://github.com/user-attachments/assets/d2ff3155-b03c-4152-a645-7167c99e53de" />


# Carteira de Investimentos

Aplicação **full-stack** desenvolvida para acompanhamento e simulação de carteira de investimentos em tempo real, integrando um back-end em **Java (Spring Boot)** com um front-end em **React (Vite)**.

---

## Funcionalidades

- **Resumo da carteira:** cálculo dinâmico de **Total investido**, **Rentabilidade média (a.a.)** e **Quantidade de ativos**.
- **Integração com APIs externas reais:**
  - **Banco Central do Brasil (SGS 432):** consulta a taxa **Selic** atualizada para ativos ligados ao Tesouro Selic.
  - **Brapi (`brapi.dev`):** consulta a variação diária real de ações e FIIs a partir do *ticker* (ex.: `ITUB4`, `PETR4`, `VALE3`).
- **Resiliência (fallback):** caso alguma API externa falhe ou exija autenticação, o back-end mantém os valores locais de segurança sem quebrar a aplicação.
- **Filtro por classe de ativo:** filtragem dinâmica entre `Todos`, `Renda Fixa`, `Ações` e `FIIs`.
- **Simulador de novos ativos:** formulário controlado para adicionar ativos simulados (`POST /api/investments`) com recálculo imediato da carteira.
- **Restauração rápida:** botão para repor a carteira ao estado inicial de fábrica (`POST /api/investments/reset`).

---

## Tecnologias utilizadas

**Back-end**
- Java
- Spring Boot (`spring-boot-starter-web`)
- `RestClient` nativo do Spring para consumo de APIs REST
- Maven (`mvnw`)

**Front-end**
- React
- Vite
- Hooks (`useState`, `useEffect`)
- CSS modular/semântico

## Como executar localmente
Pré-requisitos
Java (JDK 17+ recomendado)

Node.js e npm

1. Back-end (Spring Boot)
PowerShell
cd backend/investmentsapi
.\mvnw.cmd spring-boot:run
A API ficará disponível em http://localhost:8080.

2. Front-end (React)
Num segundo terminal:

PowerShell
cd frontend
npm install
npm run dev
Acede ao endereço exibido no terminal (por padrão http://localhost:5173).

## Melhorias futuras

- **Dashboard gráfico de faturamento e investimentos:** visualização interativa (gráficos de pizza/rosca para alocação por classe e linha/barra para evolução patrimonial e faturamento ao longo do tempo).

👩‍💻 Autora
Desenvolvido por Adriana Valentina D'Amore.

---

## Estrutura do projeto

```text
investment-dashboard/
├── backend/
│   └── investmentsapi/          # API REST em Spring Boot (porta 8080)
└── frontend/                    # Interface em React + Vite
