## [Beginner] env-b01
Which of these files should never be committed to Git?
- [ ] .env.example
- [x] .env
- [ ] .gitignore
- [ ] README.md
> Explanation: .env holds real values, often secrets. .env.example is the committed template.

## [Beginner] env-b02
What is .env.example for?
- [x] Listing the variable names a project needs, with safe placeholder values
- [ ] Storing production secrets in encrypted form
- [ ] Overriding .env when NODE_ENV is "example"
> Explanation: It documents required configuration so a teammate can copy it to .env and fill in their own values.

## [Beginner] env-b03
Which line is valid in a typical .env file?
- [ ] PORT: 3000
- [ ] set PORT 3000
- [x] PORT=3000
- [ ] "PORT" => 3000
> Explanation: .env files use KEY=value lines.

## [Beginner] env-b04
How do you write a comment in a .env file?
- [x] Start the line with #
- [ ] Start the line with //
- [ ] Wrap it in /* */
> Explanation: Lines starting with # are ignored by dotenv-style parsers.

## [Beginner] env-b05
In Node.js, what type is the value of process.env.PORT when PORT=3000?
- [ ] A number
- [x] A string
- [ ] A number or a string, depending on the value
> Explanation: Environment values are always strings (or undefined); convert them yourself.

## [Beginner] env-b06
You pushed an API key to a public repository. What is the most important first step?
- [ ] Delete the .env file and push again
- [ ] Make the repository private
- [x] Revoke or rotate the key
> Explanation: Once public, assume the key is copied. Deleting the file does not remove it from history or from anyone who already cloned it.

## [Beginner] env-b07
Where do you list .env so Git stops offering to commit it?
- [x] .gitignore
- [ ] .gitattributes
- [ ] .env.example
> Explanation: .gitignore tells Git which untracked files to ignore.

## [Beginner] env-b08
Since Node.js 20.6, how can you load a .env file without installing a package?
- [ ] node --dotenv app.js
- [x] node --env-file=.env app.js
- [ ] NODE_ENV=.env node app.js
> Explanation: The built-in --env-file flag reads KEY=value lines into process.env.

## [Beginner] env-b09
By default, if PORT is already set in your shell and also in .env, what does the dotenv package do?
- [x] Keeps the shell's value
- [ ] Replaces it with the .env value
- [ ] Throws an error about the duplicate
> Explanation: dotenv does not override existing variables unless you pass override: true.

## [Beginner] env-b10
Which name follows the usual convention for an environment variable?
- [ ] databaseUrl
- [ ] database-url
- [x] DATABASE_URL
> Explanation: Upper case with underscores is the common, portable convention.

## [Beginner] env-b11
In a Vite app, which value is safe to expose to the browser as a VITE_ variable?
- [ ] The database password
- [ ] A Stripe secret key
- [x] A public analytics site ID
- [ ] The JWT signing secret
> Explanation: Anything exposed to client code ends up in the bundle that every visitor downloads.

## [Beginner] env-b12
Why does the twelve-factor app keep configuration in environment variables?
- [x] Config changes between deploys while the code stays the same
- [ ] Environment variables are encrypted by the operating system
- [ ] It makes the app start faster
> Explanation: Separating config from code lets one build run in development, staging and production.

## [Beginner] env-b13
In a Vite project, how is .env.local usually treated?
- [ ] It is committed so the whole team shares it
- [x] It is loaded in every mode and ignored by Git
- [ ] It is only loaded during tests
> Explanation: Vite loads .env.local in all modes, and *.local files are git-ignored by convention.

## [Beginner] env-b14
How should you write a value that contains spaces?
- [ ] GREETING=hello\ world
- [x] GREETING="hello world"
- [ ] GREETING=hello+world
> Explanation: Wrapping the value in quotes keeps the spaces.

## [Beginner] env-b15
What does process.env.MISSING return when MISSING was never set?
- [ ] An empty string
- [ ] null
- [x] undefined
> Explanation: Unset variables are simply absent from process.env.

## [Expert] env-e01
Which variables does Vite expose to client code through import.meta.env by default?
- [ ] All variables in .env
- [x] Only variables starting with VITE_
- [ ] Only variables listed in vite.config.ts
> Explanation: The VITE_ prefix (envPrefix) is the guard against leaking server-side values.

## [Expert] env-e02
You change NEXT_PUBLIC_API_URL on the server after deploying a Next.js app. What happens in the browser?
- [x] Nothing changes until you rebuild, because the value was inlined at build time
- [ ] The new value is used on the next page load
- [ ] The browser reads it from a /env endpoint
> Explanation: NEXT_PUBLIC_ values are replaced with literals in the client bundle during the build.

## [Expert] env-e03
DEBUG=false is set. What does `if (process.env.DEBUG) { ... }` do in Node.js?
- [ ] Skips the block
- [x] Runs the block, because "false" is a non-empty string
- [ ] Throws a type error
> Explanation: Only undefined and the empty string are falsy here; parse booleans explicitly.

## [Expert] env-e04
Why is passing a secret to `docker build` with ARG risky?
- [x] Build arguments can be read back from the image history
- [ ] ARG values are sent to Docker Hub
- [ ] ARG values are limited to 64 characters
> Explanation: Use BuildKit secret mounts (RUN --mount=type=secret) instead.

## [Expert] env-e05
Your Dockerfile runs `COPY . .`. Why add .env to .dockerignore?
- [ ] It speeds up container start
- [x] Otherwise the .env file is copied into the image
- [ ] Docker refuses to build when .env exists
> Explanation: .dockerignore keeps files out of the build context, so they never reach a layer.

## [Expert] env-e06
In Docker Compose, what is the .env file next to compose.yaml used for by default?
- [x] Substituting ${VAR} references inside compose.yaml
- [ ] Setting variables inside every container
- [ ] Storing Docker Hub credentials
> Explanation: Use env_file: or environment: to pass variables into containers.

## [Expert] env-e07
A Kubernetes Secret shows `cGFzc3dvcmQ=`. What protection does that encoding give?
- [ ] AES encryption
- [x] None: it is base64, which anyone can decode
- [ ] It is a one-way hash
> Explanation: Restrict access with RBAC and enable encryption at rest.

## [Expert] env-e08
You ran `git rm --cached .env` and committed. Is the secret gone from the repository?
- [ ] Yes, Git removes it from all commits
- [x] No, it is still in earlier commits until history is rewritten
- [ ] Only if the repository is private
> Explanation: Rewrite history (for example with git filter-repo) and rotate the secret anyway.

## [Expert] env-e09
URL=${HOST}/api is in .env and you use the plain dotenv package. What is URL?
- [x] The literal text ${HOST}/api
- [ ] The value of HOST followed by /api
- [ ] Undefined
> Explanation: Expansion needs dotenv-expand or a loader that supports it.

## [Expert] env-e10
What is the main benefit of validating environment variables with a schema at startup?
- [ ] Smaller bundles
- [x] The app fails fast with a clear message instead of misbehaving later
- [ ] Secrets become encrypted
> Explanation: Libraries such as zod or envalid turn a missing or malformed value into an immediate, readable error.

## [Expert] env-e11
In GitHub Actions, what happens when a step prints a registered secret?
- [ ] The job fails
- [x] The value is masked as *** in the log
- [ ] The secret is rotated automatically
> Explanation: Masking only covers the exact registered value, not transformed versions of it.

## [Expert] env-e12
A pull request from a fork triggers a `pull_request` workflow. Which secrets can it read?
- [ ] All repository secrets
- [x] None, apart from a read-only GITHUB_TOKEN
- [ ] Only secrets whose names start with PUBLIC_
> Explanation: This stops untrusted code from exfiltrating secrets.

## [Expert] env-e13
How do you store a multi-line PEM private key in a .env file read by dotenv?
- [ ] It is not possible
- [x] Wrap the value in double quotes; newlines inside quotes are kept
- [ ] Use one KEY_LINE_1, KEY_LINE_2 variable per line
> Explanation: Double-quoted values may span lines or use \n.

## [Expert] env-e14
In Vite, which source wins for the same variable in production mode?
- [ ] .env
- [ ] .env.local
- [ ] .env.production
- [x] .env.production.local
> Explanation: Mode-specific beats generic, .local beats shared; variables already in the environment beat all files.

## [Expert] env-e15
How do you give a systemd service environment variables?
- [ ] Put them in ~/.bashrc
- [x] Use Environment= or EnvironmentFile= in the unit file
- [ ] systemd reads .env from the working directory automatically
> Explanation: Services do not start a login shell, so shell profiles are not read.

## [Expert] env-e16
Why does the twelve-factor app advise against grouping config into named sets like "staging" or "qa"?
- [x] Each new deploy needs a new set, which does not scale; independent variables do
- [ ] Named sets are slower to load
- [ ] Cloud providers forbid them
> Explanation: Variables managed one by one avoid a growing matrix of environments.

## [Expert] env-e17
Why is logging the whole process.env at startup a bad idea?
- [ ] It slows the app down
- [x] It copies secrets into log storage that many people can read
- [ ] Node.js forbids it
> Explanation: Logs are kept, shipped and shared; log only the names you need.

## [Expert] env-e18
What does npm install do differently when NODE_ENV=production?
- [x] It skips devDependencies
- [ ] It installs packages globally
- [ ] It ignores package-lock.json
> Explanation: That can break builds that need devDependencies, such as TypeScript.

## [Expert] env-e19
What is the difference between `export FOO=bar` and `FOO=bar node app.js`?
- [ ] There is none
- [x] The second sets FOO only for that one command
- [ ] The first only works in zsh
> Explanation: export sets it for the rest of the shell session and its child processes.

## [Expert] env-e20
By default, what environment does a child process started with Node's child_process.spawn get?
- [x] A copy of the parent's environment
- [ ] An empty environment
- [ ] Only PATH and HOME
> Explanation: Pass an explicit env option if the child should not see every secret.

## [Expert] env-e21
After rotating a leaked cloud access key, what else should you do?
- [ ] Nothing; rotation is enough
- [x] Review access logs for use of the leaked key
- [ ] Rename the environment variable
> Explanation: Someone may have used the key before you rotated it.

## [Expert] env-e22
What does GitHub push protection do?
- [x] Blocks a push that contains a detected secret
- [ ] Encrypts .env files on push
- [ ] Rewrites history to remove secrets
> Explanation: It catches common token formats before they reach the remote.

## [Expert] env-e23
How do tools like SOPS let a team commit an env file safely?
- [ ] By compressing it
- [x] By encrypting the values with keys from a KMS or age, so only key holders can read them
- [ ] By moving it to a private branch
> Explanation: The file stays in Git, but its values are ciphertext.

## [Expert] env-e24
On Linux, who can usually read a running process's environment from /proc/<pid>/environ?
- [ ] Nobody
- [x] The same user and root
- [ ] Every user on the machine
> Explanation: Environment variables are not hidden from other processes run by the same user.

## [Master] env-m01
You start a container with `docker run -e DB_PASSWORD=...`. Who can see that value?
- [ ] Only processes inside the container
- [x] Anyone who can run docker inspect on the host
- [ ] Nobody; Docker encrypts -e values
> Explanation: Docker stores it in the container config.

## [Master] env-m02
In Next.js client code, `process.env[name]` with name = "NEXT_PUBLIC_API_URL". What happens?
- [ ] It works like process.env.NEXT_PUBLIC_API_URL
- [x] It is not inlined, so it is undefined in the browser
- [ ] The build fails
> Explanation: Only literal property references are replaced at build time.

## [Master] env-m03
What does dotenv's `override: true` option change?
- [x] Values from the file replace variables already set in the environment
- [ ] Later lines in the file replace earlier ones
- [ ] It writes the file back to disk
> Explanation: By default existing environment variables win.

## [Master] env-m04
With `node --env-file=.env`, PORT is set both in the shell and in .env. Which value does the app see?
- [ ] The value from .env
- [x] The value from the shell environment
- [ ] Node.js exits with an error
> Explanation: Node's documentation says the existing environment takes precedence.

## [Master] env-m05
You pass `--env-file=.env --env-file=.env.local` and both define API_URL. Which value wins?
- [ ] .env
- [x] .env.local, the file given last
- [ ] Neither; duplicates are dropped
> Explanation: Later files override earlier ones.

## [Master] env-m06
After rewriting history to remove a leaked secret, why must you still rotate it?
- [ ] History rewriting only affects your local copy
- [x] Clones, forks, caches and CI logs may already hold the old commits
- [ ] Rewriting changes the secret's value
> Explanation: You cannot recall copies that already exist.

## [Master] env-m07
By default, how are Kubernetes Secrets stored in etcd?
- [x] Unencrypted, unless encryption at rest is configured
- [ ] Encrypted with the cluster CA key
- [ ] Hashed with SHA-256
> Explanation: Configure an EncryptionConfiguration or a KMS provider.

## [Master] env-m08
A Secret is exposed to a pod as an env var and also as a mounted file. You update the Secret. What changes without a restart?
- [ ] Both
- [x] Only the mounted file
- [ ] Only the env var
> Explanation: Env vars are fixed when the container starts; the kubelet refreshes mounted Secret files.

## [Master] env-m09
Why scrub environment data in error-tracking tools?
- [x] Crash reports can include environment variables and send secrets to a third party
- [ ] It makes stack traces shorter
- [ ] Error trackers reject reports with environment data
> Explanation: Configure the SDK to drop or redact sensitive keys.

## [Master] env-m10
A CI step base64-encodes a registered secret and prints it. Is the output masked?
- [ ] Yes, all derived values are masked
- [x] No, only the exact registered value is masked
- [ ] The step is blocked
> Explanation: Register derived values as secrets too, or never print them.

## [Master] env-m11
Why is a `pull_request_target` workflow that checks out and runs the PR's code dangerous?
- [ ] It runs without network access
- [x] It runs with the base repository's secrets, so untrusted code can read them
- [ ] It cannot access the PR's code
> Explanation: pull_request_target runs in the context of the base repository.

## [Master] env-m12
What does OIDC federation from CI to a cloud provider replace?
- [x] Long-lived cloud keys stored as CI secrets
- [ ] The need for any cloud permissions
- [ ] Environment variables in the app
> Explanation: The job exchanges a short-lived identity token for temporary credentials.

## [Master] env-m13
Stage 1 copies a secret, uses it, then runs `rm`. The final stage copies only /app/dist from stage 1. Is the secret in the final image?
- [ ] Yes, every stage's layers are shipped
- [x] No, only the final stage's layers end up in the image
- [ ] Only if BuildKit is disabled
> Explanation: Builder layers can still sit in the build cache, so secret mounts are safer.

## [Master] env-m14
A single-stage Dockerfile does `COPY .env .` and then `RUN rm .env`. Is the file in the image?
- [x] Yes, it is still in the earlier layer
- [ ] No, rm removes it from the image
- [ ] Only if you use --squash
> Explanation: Each instruction adds a layer, and later layers only hide earlier files.

## [Master] env-m15
In compose.yaml, how do you write a literal $ so Compose does not interpolate it?
- [ ] \$
- [x] $$
- [ ] '$'
> Explanation: $$ is Compose's escape for a literal dollar sign.

## [Master] env-m16
In dotenv, how does `A='line1\nline2'` differ from `A="line1\nline2"`?
- [x] Single quotes keep \n literally; double quotes turn it into a newline
- [ ] They are identical
- [ ] Single quotes are invalid
> Explanation: Only double-quoted values expand \n.

## [Master] env-m17
How does dotenv parse `SECRET=abc#123`?
- [ ] Always as abc#123
- [x] It may treat # as the start of a comment, so quote values that contain #
- [ ] It throws a parse error
> Explanation: Write SECRET="abc#123" to be safe.

## [Master] env-m18
Which variable name is portable across POSIX shells?
- [ ] 2FA_SECRET
- [ ] API-KEY
- [x] API_KEY_2
> Explanation: Use letters, digits and underscores, and do not start with a digit.

## [Master] env-m19
A webpack config sets `'process.env': JSON.stringify(process.env)` in DefinePlugin. What is the risk?
- [x] Every build-time environment variable, secrets included, is embedded in the client bundle
- [ ] Builds become non-deterministic
- [ ] None
> Explanation: Define only the specific public keys you need.

## [Master] env-m20
A server-rendered page passes config to the client for hydration. What should you assume?
- [ ] It stays on the server
- [x] Anything serialised into the HTML is public
- [ ] It is encrypted by the framework
> Explanation: Users can read hydration data in the page source.

## [Master] env-m21
How do you rotate a signing secret without breaking tokens already issued?
- [ ] Change it and restart everything at once
- [x] Accept both old and new keys during an overlap, identified by a key id, then retire the old one
- [ ] Store both in a single variable separated by a comma and try them at random
> Explanation: Key ids let verifiers pick the right key while signing moves to the new one.

## [Master] env-m22
Why prefer short-lived credentials over static keys in environment variables?
- [x] A leaked credential stops working soon, which limits the damage
- [ ] They are shorter strings
- [ ] Environment variables cannot hold long keys
> Explanation: The blast radius of a leak is bounded by the credential's lifetime.

## [Master] env-m23
How do environment variable names behave on Windows compared with Linux?
- [ ] Case-sensitive on both
- [x] Case-insensitive on Windows, case-sensitive on Linux
- [ ] Case-insensitive on both
> Explanation: Node mirrors this: process.env lookups ignore case on Windows.

## [Master] env-m24
The database password in DATABASE_URL contains @ and /. What must you do?
- [ ] Nothing
- [x] Percent-encode those characters in the URL
- [ ] Wrap the password in quotes inside the URL
> Explanation: Unencoded @ and / change how the URL is parsed.

## [Master] env-m25
Why can't an environment variable act as a runtime feature flag?
- [ ] Environment variables are read-only
- [x] Changing it needs a restart or redeploy before the process sees it
- [ ] Flags must be booleans
> Explanation: A process reads its environment at start-up.

## [Master] env-m26
A misconfigured web server serves the project root. What can happen to .env?
- [x] Anyone can download it from https://example.com/.env, and scanners look for it
- [ ] Browsers refuse to download dotfiles
- [ ] It is served but encrypted
> Explanation: Keep .env outside the web root and deny dotfiles.

## [Master] env-m27
.env was committed once and later added to .gitignore. You edit it and run `git add -A`. What happens?
- [ ] Git ignores the change
- [x] The change is staged, because .gitignore does not affect tracked files
- [ ] Git deletes the file from the index
> Explanation: Untrack it with git rm --cached first.

## [Master] env-m28
In a Turborepo monorepo, why declare the env vars your build reads in turbo.json?
- [ ] To encrypt them
- [x] So they are part of the cache key; otherwise a cached build made with other values may be reused
- [ ] So turbo can set them in CI
> Explanation: Undeclared variables do not invalidate the build cache.

## [Master] env-m29
In Python, what happens when X is not set?
- [ ] os.environ["X"] and os.getenv("X") both return None
- [x] os.environ["X"] raises KeyError; os.getenv("X") returns None
- [ ] Both raise KeyError
> Explanation: Use getenv with a default for optional values and indexing for required ones.

## [Master] env-m30
What does Rust's `std::env::var("X")` return?
- [x] Result<String, VarError>: Err if X is missing or not valid Unicode
- [ ] Option<String>: None if X is missing
- [ ] An empty String when X is missing
> Explanation: Use env::var_os for non-Unicode values.
