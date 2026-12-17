<!-- Kenly seed quiz: Vite. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] vite-b01
Which command starts the Vite development server in a new project?
- [x] npm run dev
- [ ] npm run serve-prod
- [ ] vite publish
- [ ] npm start --vite
> Explanation: create-vite sets the dev script to vite, which starts the dev server.
> Topics: vite, dev-server

## [Beginner] vite-b02
In a standard Vite app, which file acts as the entry point that Vite serves and builds from?
- [x] `index.html` at the project root
- [ ] `src/server.js`
- [ ] `public/main.html`
- [ ] `vite.entry.json`
> Explanation: Vite treats the root `index.html` as the entry point and follows the module scripts it references.
> Topics: vite, entry

## [Beginner] vite-b03
By default, which prefix must an environment variable have to be exposed to client-side code in Vite?
- [x] `VITE_`
- [ ] `REACT_APP_`
- [ ] `PUBLIC_`
- [ ] `ENV_`
> Explanation: Only variables prefixed with `VITE_` are exposed to client code by default, to avoid leaking secrets.
> Topics: vite, env-variables

## [Beginner] vite-b04
How do you read the variable `VITE_API_URL` in client code in a Vite app?
- [x] `import.meta.env.VITE_API_URL`
- [ ] `process.env.VITE_API_URL`
- [ ] `window.env.VITE_API_URL`
- [ ] `vite.env("VITE_API_URL")`
> Explanation: Vite exposes environment variables on the special `import.meta.env` object.
> Topics: vite, env-variables, import-meta-env

## [Beginner] vite-b05
Which CLI command creates an optimized production build with Vite?
- [x] `vite build`
- [ ] `vite compile`
- [ ] `vite serve --prod`
- [ ] `vite bundle`
> Explanation: `vite build` produces an optimized, bundled production build.
> Topics: vite, build

## [Beginner] vite-b06
What is the default output directory of `vite build`?
- [x] `dist`
- [ ] `build`
- [ ] `out`
- [ ] `public`
> Explanation: The `build.outDir` option defaults to `dist`.
> Topics: vite, build

## [Beginner] vite-b07
What happens to files placed in the `public` directory of a Vite project?
- [x] They are served at the root path during dev and copied as-is to the output directory
- [ ] They are bundled and minified together with the JavaScript
- [ ] They are ignored unless imported from a module
- [ ] They are only available during development
> Explanation: Files in `public` are served at `/` in dev and copied unchanged to the root of the build output.
> Topics: vite, static-assets, public-dir

## [Beginner] vite-b08
What is the default port of the Vite development server?
- [x] 5173
- [ ] 3000
- [ ] 8080
- [ ] 4200
> Explanation: The Vite dev server listens on port 5173 by default.
> Topics: vite, dev-server

## [Beginner] vite-b09
What does the `vite preview` command do?
- [x] Serves the already built output directory locally so you can check the production build
- [ ] Starts the dev server with HMR enabled
- [ ] Deploys the app to a temporary public URL
- [ ] Builds and serves the app as a production-grade server
> Explanation: `vite preview` serves the built files locally for checking and is not meant as a production server.
> Topics: vite, preview

## [Beginner] vite-b10
Which file name does Vite automatically look for to load project configuration?
- [x] `vite.config.ts` (or `.js`/`.mjs`) in the project root
- [ ] `vite.json` in the `src` folder
- [ ] `.viterc` in the home directory
- [ ] `config/vite.yaml`
> Explanation: Vite automatically resolves a `vite.config.*` file in the project root.
> Topics: vite, vite-config

## [Beginner] vite-b11
What does HMR stand for in the context of Vite?
- [x] Hot Module Replacement
- [ ] Hybrid Module Rendering
- [ ] HTTP Module Routing
- [ ] Hosted Media Resources
> Explanation: HMR is Hot Module Replacement, which updates changed modules in the browser without a full reload.
> Topics: vite, hmr

## [Beginner] vite-b12
Which command scaffolds a new Vite project using the official template tool?
- [x] `npm create vite@latest`
- [ ] `npx vite init`
- [ ] `npm install -g vite-cli && vite new`
- [ ] `npx create-vite-app-template`
> Explanation: `npm create vite@latest` runs the official create-vite scaffolding tool.
> Topics: vite, scaffolding

## [Expert] vite-e01
By default, what is the value of `import.meta.env.MODE` when you run `vite build` without flags?
- [x] `'production'`
- [ ] `'build'`
- [ ] `'development'`
- [ ] `undefined`
> Explanation: The build command runs in production mode by default, so `MODE` is `'production'`.
> Topics: vite, modes, import-meta-env

## [Expert] vite-e02
When running `vite build` in production mode, which of these env files has the highest priority?
- [x] `.env.production.local`
- [ ] `.env.production`
- [ ] `.env.local`
- [ ] `.env`
> Explanation: Mode-specific local files (`.env.[mode].local`) take priority over the other `.env` files.
> Topics: vite, env-variables, modes

## [Expert] vite-e03
Which config option changes the prefix that Vite uses to decide which env variables are exposed to client code?
- [x] `envPrefix`
- [ ] `define`
- [ ] `envDir`
- [ ] `server.env`
> Explanation: `envPrefix` controls which variable prefixes are exposed through `import.meta.env`.
> Topics: vite, env-variables, vite-config

## [Expert] vite-e04
In a Vite app, what does `import logo from './logo.png'` give you in `logo`?
- [x] The resolved public URL of the image as a string
- [ ] The image as a base64 string in every case
- [ ] A `Blob` object containing the image data
- [ ] An `HTMLImageElement` ready to append to the DOM
> Explanation: Importing a static asset returns its resolved URL, which may be inlined as a data URL only when it is small enough.
> Topics: vite, static-assets

## [Expert] vite-e05
Which import suffix makes Vite import a file's contents as a plain string?
- [x] `?raw`
- [ ] `?url`
- [ ] `?inline-js`
- [ ] `?text-only`
> Explanation: The `?raw` suffix imports the file contents as a string.
> Topics: vite, static-assets

## [Expert] vite-e06
How does Vite decide that a CSS file should be treated as a CSS Module?
- [x] The file name ends in `.module.css`
- [ ] The file is placed inside `src/modules`
- [ ] It is imported with a `?module` suffix
- [ ] It contains a `@module` at-rule at the top
> Explanation: Any CSS file ending with `.module.css` is treated as a CSS Module and its import returns the class name mapping.
> Topics: vite, css, css-modules

## [Expert] vite-e07
Your app will be deployed under `https://example.com/app/` instead of the domain root. Which Vite option should you set?
- [x] `base: '/app/'`
- [ ] `root: '/app/'`
- [ ] `publicDir: '/app/'`
- [ ] `build.outDir: 'app'`
> Explanation: The `base` option sets the public base path used when rewriting asset URLs in the build.
> Topics: vite, vite-config, build

## [Expert] vite-e08
During development, how do you forward requests from `/api` to a backend at `http://localhost:8000` with Vite?
- [x] Configure `server.proxy` in the Vite config
- [ ] Set `base: 'http://localhost:8000'`
- [ ] Add the backend URL to `optimizeDeps.include`
- [ ] Set `VITE_PROXY=http://localhost:8000` in `.env`
> Explanation: `server.proxy` sets up custom proxy rules for the dev server.
> Topics: vite, dev-server, vite-config

## [Expert] vite-e09
What is the main benefit of wrapping your config in `defineConfig()`?
- [x] It provides type hints and autocompletion for config options
- [ ] It is required for the config file to be loaded at all
- [ ] It deep-merges your config with framework presets automatically
- [ ] It validates the config at runtime and aborts on unknown keys
> Explanation: `defineConfig` is a helper that mainly gives TypeScript intellisense for the config object.
> Topics: vite, vite-config

## [Expert] vite-e10
What do you need to do to use `.scss` files in a Vite project?
- [x] Install a Sass preprocessor package such as `sass` or `sass-embedded`; no Vite plugin is required
- [ ] Install and register a dedicated Vite Sass plugin in the `plugins` array
- [ ] Nothing, because Vite bundles a Sass compiler internally
- [ ] Rename the files to `.module.scss` so Vite can compile them
> Explanation: Vite has built-in support for Sass files but requires the corresponding preprocessor to be installed as a dependency.
> Topics: vite, css

## [Expert] vite-e11
How do you make a Vite plugin run before Vite's core plugins?
- [x] Set `enforce: 'pre'` on the plugin object
- [ ] Set `order: 0` on the plugin object
- [ ] Put it in `optimizeDeps.plugins`
- [ ] Name it with a `vite:` prefix
> Explanation: `enforce: 'pre'` places a plugin before Vite's core plugins in the pipeline.
> Topics: vite, plugins

## [Expert] vite-e12
Which plugin property limits a plugin so it only runs during `vite build` and not in the dev server?
- [x] `apply: 'build'`
- [ ] `enforce: 'post'`
- [ ] `mode: 'production'`
- [ ] `buildOnly: true`
> Explanation: The `apply` property set to `'build'` makes the plugin apply only to the build command.
> Topics: vite, plugins

## [Expert] vite-e13
By default, what does `import.meta.glob('./pages/*.js')` return?
- [x] An object mapping each matched path to a function that dynamically imports the module
- [ ] An array of the matched modules already loaded
- [ ] An array of file path strings only
- [ ] A single module that re-exports all matches
> Explanation: Glob imports are lazy by default and return loader functions unless `eager: true` is passed.
> Topics: vite, glob-import

## [Expert] vite-e14
Which config option is used to build a reusable library (for example, publishing a component package) with Vite?
- [x] `build.lib`
- [ ] `build.library: true`
- [ ] `ssr.library`
- [ ] `optimizeDeps.lib`
> Explanation: Library mode is enabled with `build.lib`, which specifies the entry, name and output formats.
> Topics: vite, library-mode, build

## [Expert] vite-e15
You run `vite build --mode staging`. Which env file will Vite additionally load compared with a default build?
- [x] `.env.staging`
- [ ] `.env.production.staging`
- [ ] `staging.env`
- [ ] `.env.build`
> Explanation: The `--mode` flag makes Vite load `.env.[mode]` files, so `staging` loads `.env.staging`.
> Topics: vite, modes, env-variables

## [Master] vite-m01
What is the main reason Vite pre-bundles dependencies before serving them in development?
- [x] To convert CommonJS/UMD packages to ESM and collapse packages with many internal modules into fewer requests
- [ ] To type-check dependencies before the app starts
- [ ] To minify dependencies so that the dev server sends fewer bytes
- [ ] To produce the final chunks that `vite build` will reuse
> Explanation: Pre-bundling provides ESM compatibility for CommonJS code and avoids request waterfalls from packages with hundreds of internal modules.
> Topics: vite, dependency-pre-bundling

## [Master] vite-m02
By default, where does Vite cache pre-bundled dependencies on disk?
- [x] `node_modules/.vite`
- [ ] `dist/.cache`
- [ ] `.vite-cache` in the user's home directory
- [ ] `public/deps`
> Explanation: Pre-bundled dependencies are cached in `node_modules/.vite` and can be rebuilt with the `--force` flag.
> Topics: vite, dependency-pre-bundling

## [Master] vite-m03
In dev, a dependency only reached through a dynamic import triggers "new dependencies optimized" and a full page reload the first time it is loaded. What is the recommended fix?
- [x] Add the dependency to `optimizeDeps.include`
- [ ] Add the dependency to `build.rollupOptions.external`
- [ ] Move the dependency to `devDependencies`
- [ ] Set `server.hmr: false`
> Explanation: `optimizeDeps.include` forces the dependency to be pre-bundled at startup so it is not discovered late.
> Topics: vite, dependency-pre-bundling

## [Master] vite-m04
Inside `vite.config.ts`, `process.env.VITE_PORT` is undefined even though it is set in `.env`. Why, and what is the fix?
- [x] Vite does not load `.env` files before evaluating the config; use `loadEnv(mode, process.cwd(), '')`
- [ ] The config file runs in the browser; read `import.meta.env.VITE_PORT` instead
- [ ] Only `.env.local` is read for config files; rename the file
- [ ] Variables with the `VITE_` prefix are deleted from `process.env`; remove the prefix
> Explanation: The env files to load depend on the resolved mode, so the config must call `loadEnv` explicitly if it needs them.
> Topics: vite, env-variables, vite-config

## [Master] vite-m05
In dev, you edit a module and the change does not reach any module that accepts HMR updates. What does Vite do?
- [x] It performs a full page reload
- [ ] It silently ignores the change until the next manual refresh
- [ ] It restarts the dev server process
- [ ] It re-runs dependency pre-bundling
> Explanation: When an update propagates without hitting an HMR boundary, Vite falls back to a full page reload.
> Topics: vite, hmr

## [Master] vite-m06
Why should custom HMR code be wrapped in `if (import.meta.hot) { ... }`?
- [x] `import.meta.hot` is undefined in production, and the guard lets that code be tree-shaken from the build
- [ ] Without the guard, HMR updates are applied twice
- [ ] The guard is required for the dev server to detect the module as an HMR boundary
- [ ] It enables HMR inside web workers
> Explanation: The conditional guard prevents runtime errors in production and allows the HMR code to be dropped from the bundle.
> Topics: vite, hmr

## [Master] vite-m07
Which Vite-specific plugin hook lets you add custom middleware to the dev server?
- [x] `configureServer`
- [ ] `transformIndexHtml`
- [ ] `resolveId`
- [ ] `generateBundle`
> Explanation: `configureServer` receives the dev server instance, whose `middlewares` can be extended.
> Topics: vite, plugins, dev-server

## [Master] vite-m08
By convention, how should a plugin mark the resolved id of a virtual module such as `virtual:my-module`?
- [x] Prefix it with `\0` so other plugins and sourcemap tooling skip it
- [ ] Prefix it with `/@fs/` so Vite loads it from disk
- [ ] Add a `?virtual` query to the id
- [ ] Return it from `load` without implementing `resolveId`
> Explanation: The Rollup convention is to prefix virtual module ids with `\0` in `resolveId` so other plugins do not try to process them.
> Topics: vite, plugins, virtual-modules

## [Master] vite-m09
In a custom SSR dev server using Vite in middleware mode, which method loads a server entry such as `/src/entry-server.js` with Vite's transforms applied?
- [x] `vite.ssrLoadModule()`
- [ ] `vite.import()`
- [ ] `vite.build({ ssr: true })`
- [ ] `vite.preview()`
> Explanation: `ssrLoadModule` transforms ESM source for Node and invalidates it on change, so no bundling is needed in dev.
> Topics: vite, ssr

## [Master] vite-m10
When building for SSR, Vite externalizes most dependencies by default. Which option forces a dependency to be bundled into the SSR build instead?
- [x] `ssr.noExternal`
- [ ] `ssr.external`
- [ ] `optimizeDeps.include`
- [ ] `build.commonjsOptions`
> Explanation: `ssr.noExternal` lists dependencies that must go through Vite's transform pipeline and be bundled in the SSR build.
> Topics: vite, ssr

## [Master] vite-m11
In a custom SSR dev setup, why do you call `vite.transformIndexHtml(url, template)` on the HTML template?
- [x] To apply HTML transforms from Vite and plugins, such as injecting the HMR client
- [ ] To minify the HTML before it is sent to the browser
- [ ] To render the React or Vue app into the template
- [ ] To hash the asset URLs for long-term caching
> Explanation: `transformIndexHtml` applies Vite's built-in and plugin HTML transforms, including the HMR client injection.
> Topics: vite, ssr, plugins

## [Master] vite-m12
In a monorepo, the dev server refuses to serve a file from a sibling folder and reports it is outside the serving allow list. Which option controls this?
- [x] `server.fs.allow`
- [ ] `server.cors`
- [ ] `resolve.preserveSymlinks`
- [ ] `publicDir`
> Explanation: `server.fs.allow` restricts which directories the dev server may serve files from via `/@fs/`.
> Topics: vite, dev-server, security

## [Master] vite-m13
You lower `build.target` to an older browser, but the build still fails on those browsers because `Promise.allSettled` is missing. Why?
- [x] `build.target` only transforms syntax and does not add polyfills; use something like `@vitejs/plugin-legacy`
- [ ] `build.target` only applies in dev; production always targets the latest browsers
- [ ] The target must also be set in `optimizeDeps.target` for polyfills to apply
- [ ] Polyfills are only injected when `build.minify` is disabled
> Explanation: The build target controls syntax lowering only, so missing runtime APIs need polyfills from a plugin such as plugin-legacy.
> Topics: vite, build, build-target

## [Master] vite-m14
With default settings, what happens to CSS imported only by a dynamically imported (async) chunk during `vite build`?
- [x] It is extracted into its own CSS file that is loaded together with the async chunk
- [ ] It is merged into the single entry CSS file loaded on page start
- [ ] It is inlined into the HTML as a `<style>` tag
- [ ] It is dropped unless listed in `build.cssEntries`
> Explanation: With `build.cssCodeSplit` enabled by default, CSS of async chunks is emitted separately and loaded alongside the chunk.
> Topics: vite, css, build

## [Master] vite-m15
By default, how large can an imported asset be before Vite stops inlining it as a base64 data URL in the build?
- [x] 4 KiB (4096 bytes)
- [ ] 1 KiB (1024 bytes)
- [ ] 16 KiB (16384 bytes)
- [ ] 100 KiB (102400 bytes)
> Explanation: `build.assetsInlineLimit` defaults to 4096 bytes, and assets below it are inlined.
> Topics: vite, static-assets, build

## [Master] vite-m16
After redeploying a changed `public/logo.png`, some users still see the old image while changed imported images update fine. What is the likely cause?
- [x] Files in `public` are copied without a content hash, so cached URLs do not change
- [ ] Vite skips files in `public` when they have changed since the last build
- [ ] Imported images are served from a CDN while public files are not
- [ ] The `public` folder is only copied when `build.copyPublicDir` is set to `'always'`
> Explanation: Imported assets get content-hashed filenames while `public` files keep their names, so browser caches may serve stale copies.
> Topics: vite, static-assets, public-dir

## [Master] vite-m17
With `define: { __APP_VERSION__: '1.2.0' }`, the build fails with a syntax error where `__APP_VERSION__` is used. What is the fix?
- [x] Use `JSON.stringify('1.2.0')`, because define values are inserted as raw expressions
- [ ] Rename the constant to `VITE_APP_VERSION`
- [ ] Move the value into `.env` and keep the `define` entry unchanged
- [ ] Declare `__APP_VERSION__` with `let` in the entry file
> Explanation: Define replacements are inserted as JavaScript expressions, so string values must be quoted, for example with `JSON.stringify`.
> Topics: vite, vite-config, define

## [Master] vite-m18
A TypeScript type error does not stop the Vite dev server or `vite build` from succeeding. Why?
- [x] Vite only transpiles TypeScript and does not type-check; run `tsc --noEmit` separately
- [ ] Vite type-checks only files under `src/types`
- [ ] Type errors are reported only when `build.minify` is set to `false`
- [ ] Vite downgrades type errors to warnings unless `strict` is enabled in the config
> Explanation: Vite performs transpile-only TypeScript transforms, so type checking must be done by a separate `tsc` process or plugin.
> Topics: vite, typescript
