# readme-cards

GitHub profile cards as SVG, in five designs, served from one small Vercel app.

I built it for [my own profile](https://github.com/asamgx). You are welcome to copy it and deploy your own, but I don't offer support or take feature requests.

## Cards

| Path | Shows | Its own options |
|---|---|---|
| `/stats` | All-time commits, pull requests, stars, issues | `hide=commits,prs,stars,issues` |
| `/top-langs` | Your most used languages | `langs_count` (1 to 8), `hide=HTML,CSS` |
| `/streak` | Current streak, longest streak, total contributions | `hide=current,longest,total` |
| `/pin` | One public repo | `repo` (required) |

Every card needs `username`. These options work on all of them:

| Option | Values | Default |
|---|---|---|
| `design` | `blocks`, `tidy`, `squares`, `sentences`, `unwrapped` | `blocks` |
| `theme` | `light`, `dark` | `light` |
| `title` | Your own heading. On `/pin` it replaces the repo name | Depends on the design |
| `hide_title` | `true`, `false` | `false` |
| `width` | Pixels, up to 900 | 420, 380, 495 and 400, in the order above |
| `show_icons` | `true`, `false` | `true` |
| `short_numbers` | `true` for 3.9K, `false` for 3,943 | Depends on the design |
| `bg_color`, `title_color`, `icon_color`, `text_color` | Hex color, such as `1F222E` | From the theme |

To follow each visitor's GitHub theme, use both versions of a card:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://YOUR-APP.vercel.app/stats?username=YOU&theme=dark">
  <img alt="GitHub stats" src="https://YOUR-APP.vercel.app/stats?username=YOU">
</picture>
```

## Deploy your own

1. Copy this repo and import it as a new project on Vercel. No build settings are needed.
2. Create a GitHub token. For private contributions, use a [classic token](https://github.com/settings/tokens) with the `repo` and `read:user` scopes. The `repo` scope can also write to your repos, so keep the token safe. If you only want public numbers, leave out `repo`.
3. Add two environment variables in Vercel, then deploy again:
   - `GITHUB_TOKEN`: the token, marked as sensitive.
   - `ALLOWED_USERNAMES`: the usernames to serve, separated by commas. It defaults to `asamgx`, so you need to change it.

Anyone can open your card URLs, so think about what the numbers show. With the `repo` scope, commit counts and languages include your private repos. `/pin` never shows a private repo.

## Caching

Vercel keeps a card fresh for 4 hours. After that, a visitor still gets the old card straight away while a new one is fetched in the background, for up to 30 days. If GitHub fails, the old card stays. Mistakes in a URL give an error card, which is cached for one minute.

## Work on it

You need Node 22.

```sh
npm install
npm test             # fixed sample data, never calls GitHub
npm run samples      # draws every design into samples/index.html
cp .env.example .env.local   # add your token
npm run dev          # http://localhost:3000/stats?username=YOU
```

All colors are in `src/themes.ts`. Each design is one file in `src/designs/`.

## Licenses

The code is under the [MIT license](LICENSE). The fonts in `fonts/`, Rethink Sans and Archivo, are cut down to basic Latin and stay under the SIL Open Font License. The icons are from GitHub's Octicons (MIT). The idea comes from [github-readme-stats](https://github.com/anuraghazra/github-readme-stats) and [github-readme-streak-stats](https://github.com/DenverCoder1/github-readme-streak-stats).
