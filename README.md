# readme-cards

GitHub profile cards as SVG, in five designs, served from your own small Vercel app.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/stats?username=asamgx&theme=dark">
  <img alt="GitHub stats: commits, pull requests, stars and issues" src="https://readme-cards-rust.vercel.app/stats?username=asamgx">
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/top-langs?username=asamgx&hide=Jupyter%20Notebook%2CRoff%2CHTML%2CCSS%2CPHP%2CHack&theme=dark">
  <img alt="Most used languages" src="https://readme-cards-rust.vercel.app/top-langs?username=asamgx&hide=Jupyter%20Notebook%2CRoff%2CHTML%2CCSS%2CPHP%2CHack">
</picture>

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fasamgx%2Freadme-cards&project-name=readme-cards&repository-name=readme-cards&env=GITHUB_TOKEN,ALLOWED_USERNAMES&envDescription=A%20GitHub%20token%20to%20read%20your%20numbers,%20and%20the%20usernames%20to%20serve,%20separated%20by%20commas.&envLink=https%3A%2F%2Fgithub.com%2Fasamgx%2Freadme-cards%231-create-a-github-token)

I built this for [my own profile](https://github.com/asamgx). You are welcome to deploy your own copy, but I don't offer support or take feature requests. My copy only serves my username, so you need your own.

## What the deploy button does

It opens Vercel, which walks you through a new project. You need a Vercel account; the free Hobby plan is enough for a personal profile. When you finish the form, Vercel:

1. **Copies this repo** into your own GitHub account. The copy is yours. It does not follow later changes made here.
2. **Creates a Vercel project** connected to that copy.
3. **Asks for two settings** and stores them in your project:
   - `GITHUB_TOKEN`: lets the app read your numbers from GitHub.
   - `ALLOWED_USERNAMES`: the usernames your copy will serve, usually just your own. Everyone else gets an error card.
4. **Deploys it** to a public address such as `https://your-project.vercel.app`. When you push to your copy later, Vercel deploys it again.

The token goes only to your Vercel project, and the app sends it only to GitHub. There is no database and no tracking.

## Set it up

### 1. Create a GitHub token

Create a [classic token](https://github.com/settings/tokens/new?description=readme-cards&scopes=repo,read:user). That link fills in the scopes for you:

| Scope | Why |
|---|---|
| `read:user` | Reads your profile and contributions |
| `repo` | Counts your private repos too. It can also **write** to your repos, so keep the token safe. Leave it out if you only want public numbers |

The cards stop updating when the token expires, until you put a new one in Vercel and deploy again. Every Monday the app checks the date. In the last 30 days it opens an issue in your copy of this repo to remind you. For that, the token needs the `repo` scope, and GitHub Actions and Issues must be on in your copy.

### 2. Deploy

Click the button above, paste the token, and enter your username in `ALLOWED_USERNAMES`.

### 3. Add the cards to your profile README

Replace `YOUR-APP` and `YOU`. This shows the light or dark card to match each visitor's GitHub theme:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://YOUR-APP.vercel.app/stats?username=YOU&theme=dark">
  <img alt="GitHub stats" src="https://YOUR-APP.vercel.app/stats?username=YOU">
</picture>
```

> [!IMPORTANT]
> In these links, write a comma as `%2C`, as in `hide=HTML%2CCSS`. GitHub cuts a `srcset` link at the first comma, so the dark card would lose the rest of its options.

The activity card is wide, so its text gets small on a phone. Add two sources above the others to show a narrow card on small screens. The order matters, because the browser takes the first one that fits:

```html
<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="https://YOUR-APP.vercel.app/activity?username=YOU&width=400&theme=dark">
  <source media="(max-width: 600px)" srcset="https://YOUR-APP.vercel.app/activity?username=YOU&width=400">
  <source media="(prefers-color-scheme: dark)" srcset="https://YOUR-APP.vercel.app/activity?username=YOU&theme=dark">
  <img alt="A year of GitHub contributions" src="https://YOUR-APP.vercel.app/activity?username=YOU">
</picture>
```

## Cards

| Path | Shows | Its own options |
|---|---|---|
| `/stats` | All-time commits, pull requests, stars, issues | `hide`: any of `commits`, `prs`, `stars`, `issues` |
| `/top-langs` | Your most used languages | `langs_count`: 1 to 8. `hide`: language names. `days`: count only repos you pushed to in that many days, such as `90` |
| `/streak` | Current streak, longest streak, total contributions | `hide`: any of `current`, `longest`, `total` |
| `/activity` | Your last year of contributions, week by week | |
| `/year` | This year so far, compared with the same days last year | `hide`: any of `contributions`, `commits`, `prs`, `days` |
| `/pin` | One public repo | `repo`: its name, or `latest` for the one you pushed to last. `hide`: repos that `latest` should skip |

Every card needs `username`. These options work on all of them:

| Option | Values | Default |
|---|---|---|
| `design` | `blocks`, `tidy`, `squares`, `sentences`, `unwrapped` | `blocks` |
| `theme` | `light`, `dark` | `light` |
| `palette` | Colors for the `blocks` design: `sunflower`, `pigeon`, `velvia`, `desert`, `catppuccin` | `sunflower` |
| `title` | Your own heading. On `/pin` it replaces the repo name | Depends on the design |
| `hide_title` | `true`, `false` | `false` |
| `width` | Pixels, up to 900 | 420, 380, 495, 804, 420 and 400, in the order above |
| `show_icons` | `true`, `false` | `true` |
| `short_numbers` | `true` for 3.9K, `false` for 3,943 | Depends on the design |
| `bg_color`, `title_color`, `icon_color`, `text_color` | Hex color, such as `1F222E` | From the theme |

### Show your latest project

`repo=latest` picks the public repo you pushed to last. It skips forks, archived repos and your profile repo. A link in a README can't change by itself, so point it at `/latest`, which sends people to the same repo:

```html
<a href="https://YOUR-APP.vercel.app/latest?username=YOU">
  <img alt="My latest project" src="https://YOUR-APP.vercel.app/pin?username=YOU&repo=latest">
</a>
```

If you use `hide`, add it to both links.

## Designs

**`design=blocks`** The default. Each number gets its own block of color.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=blocks&theme=dark">
  <img alt="Streak card in the blocks design" src="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=blocks">
</picture>

**`design=tidy`** A classic card with rows, icons and a streak ring.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=tidy&theme=dark">
  <img alt="Streak card in the tidy design" src="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=tidy">
</picture>

**`design=squares`** The main number is written in contribution graph squares.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=squares&theme=dark">
  <img alt="Streak card in the squares design" src="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=squares">
</picture>

**`design=sentences`** No card, just text that reads as part of your README.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=sentences&theme=dark">
  <img alt="Streak card in the sentences design" src="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=sentences">
</picture>

**`design=unwrapped`** One huge number on a glowing card.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=unwrapped&theme=dark">
  <img alt="Streak card in the unwrapped design" src="https://readme-cards-rust.vercel.app/streak?username=asamgx&design=unwrapped">
</picture>

### The activity card

It follows the design you choose, like every other card. This is `design=squares`:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://readme-cards-rust.vercel.app/activity?username=asamgx&design=squares&theme=dark">
  <img alt="A year of contributions in the squares design" src="https://readme-cards-rust.vercel.app/activity?username=asamgx&design=squares">
</picture>

## Good to know

- **Your numbers are public.** Anyone can open your card links. With the `repo` scope, commit counts and languages include your private repos. `/pin` never shows a private repo.
- **Cards can be a few hours old.** Vercel keeps a card fresh for 4 hours. After that, a visitor still gets the old card straight away while a new one is fetched in the background, for up to 30 days.
- **If GitHub fails, the old card stays.** A mistake in a link gives an error card that says what to fix.

## Work on it

You need Node 22.

```sh
npm install
npm test                     # fixed sample data, never calls GitHub. Also runs in every Vercel build
npm run samples              # draws every design into samples/index.html
cp .env.example .env.local   # then add your token
npm run dev                  # http://localhost:3000/stats?username=YOU
```

All colors are in `src/themes.ts`. Each design is one file in `src/designs/`.

## Licenses

The code is under the [MIT license](LICENSE). The fonts in `fonts/`, Rethink Sans and Archivo, are cut down to basic Latin and stay under the SIL Open Font License. The icons are from GitHub's Octicons (MIT). The idea comes from [github-readme-stats](https://github.com/anuraghazra/github-readme-stats) and [github-readme-streak-stats](https://github.com/DenverCoder1/github-readme-streak-stats).
