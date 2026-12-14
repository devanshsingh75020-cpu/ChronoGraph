# Production Deployment Guide: Hybrid Agentic RAG

This guide details zero-downtime, production-ready cloud deployment across frontend, backend API, vector database, and graph database.

---

## 1. Managed Databases

### A. PostgreSQL + pgvector (Neon or Supabase)
1. **Neon Serverless Postgres**:
   - Create a project on [Neon.tech](https://neon.tech).
   - Enable the `pgvector` extension in SQL Editor:
     ```sql
     CREATE EXTENSION IF NOT EXISTS vector;
     ```
   - Execute the schema initialization script from `backend/sql/schema.sql`.
   - Copy connection parameters into `POSTGRES_HOST`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`.

2. **Supabase**:
   - Enable pgvector under Database Extensions.
   - Run `schema.sql` in the Supabase SQL editor.

### B. Neo4j Knowledge Graph (Neo4j AuraDB)
1. Sign up at [Neo4j Aura](https://neo4j.com/cloud/platform/aura-graph-database/).
2. Create an **AuraDB Free or Professional** instance.
3. Save the generated credentials:
   - `NEO4J_URI`: `neo4j+s://<your-instance-id>.databases.neo4j.io`
   - `NEO4J_USER`: `neo4j`
   - `NEO4J_PASSWORD`: `<your-generated-password>`

---

## 2. Backend Deployment (Render, Railway, or Fly.io)

### Option A: Railway
1. Fork or push your project repository to GitHub.
2. In Railway dashboard, click **New Project** -> **Deploy from GitHub repo**.
3. Set the **Root Directory** to `/backend`.
4. Add environment variables:
   - `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
   - `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`
   - `OPENAI_API_KEY`
5. Custom Start Command:
   ```bash
   uvicorn agent.api:app --host 0.0.0.0 --port $PORT
   ```

### Option B: Render Web Service
1. Create a **Web Service** on Render.
2. Select Docker environment using `backend/Dockerfile`.
3. Set health check path to `/health`.
4. Attach environment variables as secret environment group.

---

## 3. Frontend Deployment (Vercel or Netlify)

### Option A: Vercel
1. Import repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Configure Environment Variables:
   - `VITE_API_URL`: `https://your-backend-api-production.up.railway.app`
   - `VITE_ENABLE_MOCK_FALLBACK`: `true`

### Option B: Netlify
1. Connect repository in Netlify dashboard.
2. Base directory: `frontend`
3. Build command: `npm run build`
4. Publish directory: `frontend/dist`
5. Add `_redirects` file:
   ```text
   /*    /index.html   200
   ```
