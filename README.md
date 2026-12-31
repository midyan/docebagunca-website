# Doce Bagunça — site institucional

Site estático (HTML, CSS e JS) da Doce Bagunça: locação de playgrounds softplay.

## Desenvolvimento local

```bash
python3 -m http.server 8080
```

Abra [http://localhost:8080](http://localhost:8080).

## Regressão visual

Comparação pixel a pixel com referências Canva: ver [docs/VISUAL-REGRESSION.md](docs/VISUAL-REGRESSION.md) (`pnpm visual:compare`).

## Publicar na Vercel (projeto novo)

Não use o projeto Vercel do **docebagunca-contract-maker**. Crie um projeto separado:

1. [Vercel → Add New → Project](https://vercel.com/new)
2. Importe o repositório **midyan/docebagunca-website** (branch `main`).
3. **Framework Preset:** Other
4. **Root Directory:** `.` (raiz do repositório)
5. **Build Command:** deixe vazio (site estático, sem build)
6. **Output Directory:** `.`
7. Deploy → URL padrão `*.vercel.app` (domínio customizado depois, se quiser)

## Estrutura

- `index.html` — página única com seções e navegação por âncora
- `css/styles.css`, `js/main.js`
- `assets/` — imagens e ícones extraídos do Canva
