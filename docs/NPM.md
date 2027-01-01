# Publishing the npm packages

Four packages are public, in the npm organization `kenly-dev`: `@kenly-dev/react`, `@kenly-dev/docusaurus`,
`@kenly-dev/astro` and `@kenly-dev/vitepress`. `@kenly/api`, `@kenly/shared` and `@kenly/widget` are private
workspace names and are never published.

## A normal release

1. With your change, run `pnpm changeset`, pick the packages and patch/minor/major, and commit the file it adds.
2. Push to `main`. `release.yml` opens or updates a "Version packages" pull request.
3. Merge that pull request. `release.yml` tests, packs and publishes, then adds git tags and GitHub releases.

GitHub doesn't start CI on pull requests opened by a workflow. `release.yml` runs the package tests again before
it packs, and you can start CI by hand on the `changeset-release/main` branch.

## Once, to set it up

npm only accepts trusted publishing for packages that already exist, so the first version is published by hand.
Leave the repository variable `RELEASE_ENABLED` unset until step 3.

1. From an up-to-date `main`, log in and publish (npm asks for your second factor):

   ```sh
   pnpm install --frozen-lockfile
   pnpm --filter "@kenly-dev/*" test
   npm login
   for p in react docusaurus astro vitepress; do (cd packages/$p && npm publish) || break; done
   ```

2. Let GitHub Actions publish the next versions. Needs npm 11.15 or later:

   ```sh
   for p in react docusaurus astro vitepress; do
     npx npm@latest trust github @kenly-dev/$p --file release.yml --repo urwithajit9/kenly-platform --allow-publish
   done
   ```

   Or on npmjs.com, for each package: Settings → Trusted publisher → GitHub Actions, user `urwithajit9`,
   repository `kenly-platform`, workflow `release.yml`, environment empty, allowed action `npm publish`.

3. On github.com, in this repository's settings: Actions → General → turn on "Allow GitHub Actions to create and
   approve pull requests"; Secrets and variables → Actions → Variables → add `RELEASE_ENABLED` = `true`.
4. Make one small release (above) within 2 days. npm drops a trusted publisher that hasn't published by then.
5. When that release works, set each package on npmjs.com to Settings → Publishing access → "Require two-factor
   authentication and disallow tokens".
