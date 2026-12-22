# APP-GYM

Backend: Java 21 · Spring Boot 3.4 · Spring Security + JWT · JPA · Flyway · PostgreSQL · Swagger  
Frontend: Angular 20 (mobile-first, paleta branco e azul) na pasta `frontend/`

## Rodando

### 1. Banco de dados (PostgreSQL via Docker)
```bash
docker compose up -d
```
- Banco: `gymdb` · Porta: `5432` · Usuário: `gym` · Senha: `gym`

### 2. Backend
```bash
mvn spring-boot:run
```
- API: http://localhost:8080/api
- Swagger: http://localhost:8080/swagger-ui.html

### 3. Frontend
```bash
cd frontend
npm start
```
- App: http://localhost:4200 (as chamadas `/api` são redirecionadas para `http://localhost:8080` via `proxy.conf.json`)
- Para testar no celular na mesma rede Wi-Fi: `npx ng serve --host 0.0.0.0` e acesse `http://<IP-DO-SEU-PC>:4200`

## Fluxo
1. `POST /api/auth/register` → `POST /api/auth/login` (copie o token e clique em **Authorize** no Swagger)
2. `POST /api/exercises` – cadastre exercícios (ex.: Supino reto, CHEST)
3. `POST /api/workouts` – crie o treino modelo com séries/repetições/carga planejadas
4. `POST /api/sessions` – registre o treino executado; a resposta traz os `records` conquistados
5. `GET /api/records?exerciseId=&type=MAX_WEIGHT|LOAD_INCREASE` – histórico de PRs
6. `GET /api/exercises/{id}/history` – evolução de cargas do exercício

## Regras de PR
- **MAX_WEIGHT**: maior carga da sessão supera a maior carga de todo o histórico do exercício.
- **LOAD_INCREASE**: maior carga da sessão supera a maior carga da última sessão daquele exercício.
- O primeiro registro de um exercício é a base (não gera PR).

## Deploy no Render (serviço único + Neon Postgres)
O `Dockerfile` compila o Angular e embute o frontend dentro do Spring Boot, servindo tudo na mesma URL (`https://<seu-app>.onrender.com`).

1. Suba o projeto para um repositório no GitHub.
2. No [Render](https://dashboard.render.com), clique em **New + → Blueprint** (usando o `render.yaml`) ou **New + → Web Service** (runtime **Docker**, Health Check Path `/api/health`).
3. Configure as variáveis de ambiente no Render:
   - `SPRING_PROFILES_ACTIVE` = `prod`
   - `DB_URL` = URL JDBC do Neon (`jdbc:postgresql://...-pooler.../neondb?sslmode=require&channelBinding=require&prepareThreshold=0`)
   - `FLYWAY_URL` = URL JDBC *direct* do Neon (sem `-pooler`)
   - `DB_USER` = usuário do Neon
   - `DB_PASSWORD` = senha do Neon
   - `JWT_SECRET` = chave forte (>= 32 caracteres; gerada automaticamente via Blueprint)

## Camadas
`domain` (entidades) · `repository` · `service` (regras) · `controller` (REST) · `dto` · `security` · `config` · `exception`
Migrations em `src/main/resources/db/migration`.
