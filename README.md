# root36

Website for **root36** ([root36.co](https://root36.co)). A static site (plain HTML, CSS and JS, with no build step) hosted on GitHub Pages.

## Structure

```
index.html            Home page (all sections)
404.html              Not-found page
assets/css/styles.css Styles (colours/fonts are CSS variables at the top)
assets/js/main.js     Interactions (menu, hero animations, scroll reveals, contact form)
assets/img/           Favicon / images
CNAME                 Custom domain for GitHub Pages
robots.txt, sitemap.xml
```

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy (GitHub Pages)

1. Push to GitHub.
2. **Settings → Pages**: Source = *Deploy from a branch*, Branch = `main` / `(root)`.
3. Custom domain is set by the `CNAME` file (`root36.co`). At your DNS provider add:
   - `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` record for `www` → `<your-github-username>.github.io`
4. Once DNS resolves, tick **Enforce HTTPS**.

## Contact form

The form is static. On submit it opens the visitor's email app with a pre-filled message to `hello@root36.co`.
To receive submissions without relying on the visitor's mail app, point the form at a service such as Formspree or Web3Forms.
