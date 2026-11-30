<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/d6cdafd9-c72e-4193-bf87-a330383a9fd8

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Rotas e SEO

As páginas públicas ficam em `src/lib/routes.ts` (`/`, `/empresas`, `/vagas`, `/curriculo`, `/sobre-nos`, `/simulador`), cada uma com título, descrição, canonical e JSON-LD próprios.

`npm run build` gera o bundle do navegador, o bundle SSR (`dist-ssr/`) e roda `scripts/prerender.mjs`, que grava um HTML pré-renderizado por rota, o `sitemap.xml` e o `404.html`. Em produção, `server/index.mjs` serve esses arquivos, renderiza `/` e `/vagas` com as vagas reais do banco (cache de 5 minutos) e entrega `robots.txt`/`sitemap.xml` conforme o domínio (`dnawork.ai` ou `curriculo.dnawork.ai`).

### Páginas de vaga

Cada vaga publicada tem a página `/vagas/<titulo-da-vaga>-<id>`, renderizada pelo servidor com os dados do banco e o JSON-LD `JobPosting` (Google Vagas). Slug antigo redireciona (301) para o atual; vaga despublicada devolve 404 e sai do `sitemap.xml`, que inclui as vagas abertas automaticamente.
