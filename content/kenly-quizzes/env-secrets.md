<!-- Kenly seed quiz: Environment files and secrets. Tracks: Beginner 5, Expert 8, Master 10 per attempt (pools 15/24/30). -->

## [Beginner] env-b01
What is a `.env` file usually used for?
- [x] Storing configuration values, such as API keys, as environment variables for local development
- [ ] Listing project dependencies
- [ ] Defining the build output folder only
- [ ] Storing Git settings
> Explanation: tools such as dotenv load KEY=value lines into the process environment.
> Topics: env, basics

## [Beginner] env-b02
Should a `.env` file with real secrets be committed to Git?
- [ ] Yes, so teammates get the same values
- [x] No; add it to .gitignore
- [ ] Only in private repositories
- [ ] Only if the values are encoded in base64
> Explanation: anyone with repository access, now or later, could read the secrets.
> Topics: env, secrets, git

## [Beginner] env-b03
What is `.env.example` for?
- [ ] Production values
- [x] Listing the variable names a project needs, with placeholder values, so it can be committed
- [ ] Backing up the real .env file
- [ ] Overriding .env in tests
> Explanation: it documents required variables without exposing real secrets.
> Topics: env, basics

## [Beginner] env-b04
Which line is valid in a typical `.env` file?
- [x] API_URL=https://api.example.com
- [ ] api url: https://api.example.com
- [ ] set API_URL https://api.example.com
- [ ] API_URL => https://api.example.com
> Explanation: the usual format is KEY=value, one per line.
> Topics: env, basics

## [Beginner] env-b05
How does a Node.js program read an environment variable named PORT?
- [ ] env.PORT
- [x] process.env.PORT
- [ ] require("PORT")
- [ ] os.PORT
> Explanation: Node exposes environment variables on process.env, always as strings.
> Topics: env, node

## [Beginner] env-b06
How does a Python program read an environment variable named PORT?
- [x] os.environ.get("PORT")
- [ ] sys.env["PORT"]
- [ ] env("PORT")
- [ ] import PORT
> Explanation: os.environ is a mapping; .get returns None when the variable is missing.
> Topics: env, python

## [Beginner] env-b07
What type is an environment variable's value when a program reads it?
- [ ] Whatever type it looks like (number, boolean)
- [x] A string
- [ ] JSON
- [ ] Binary
> Explanation: "false" and "0" are non-empty strings, so parse them explicitly.
> Topics: env, basics

## [Beginner] env-b08
Where should production secrets live?
- [ ] In the source code
- [ ] In the frontend bundle
- [x] In a secret manager or the hosting platform's secret settings
- [ ] In a README
> Explanation: secret managers control access, audit reads and allow rotation.
> Topics: secrets, deployment

## [Beginner] env-b09
What should an app do when a required environment variable is missing at startup?
- [x] Stop with a clear error naming the variable
- [ ] Continue and hope it is not needed
- [ ] Use a random value
- [ ] Print every environment variable
> Explanation: failing fast avoids a half-working service; printing all variables can leak secrets.
> Topics: env, validation

## [Beginner] env-b10
Variables prefixed with `VITE_` or `NEXT_PUBLIC_` are special because they are...
- [ ] Encrypted automatically
- [x] Included in the browser bundle, so anyone can read them
- [ ] Only available on the server
- [ ] Deleted after the build
> Explanation: never put secrets in variables that the framework exposes to the client.
> Topics: env, frontend, secrets

## [Beginner] env-b11
What does it mean to "rotate" a secret?
- [ ] Encode it differently
- [x] Replace it with a new value and revoke the old one
- [ ] Move it to another file
- [ ] Share it with a teammate
> Explanation: rotation limits the damage from a leaked or old credential.
> Topics: secrets, security

## [Beginner] env-b12
Which is the safest way to share a database password with a new teammate?
- [ ] Paste it in the team chat
- [ ] Email it
- [x] Give them access to the team's secret manager or vault
- [ ] Commit it in a private branch
> Explanation: access can then be audited and revoked without changing everyone's setup.
> Topics: secrets, team

## [Expert] env-e01
In most dotenv libraries, if a variable is already set in the real environment and also in .env, which wins?
- [x] The real environment variable, unless override is enabled
- [ ] The .env value, always
- [ ] Whichever is longer
- [ ] The program crashes
> Explanation: dotenv does not overwrite existing variables by default, so deploy settings take priority.
> Topics: env, node

## [Expert] env-e02
Why are environment variables considered risky for very sensitive secrets?
- [ ] They are slow to read
- [x] They can leak through crash reports, debug pages, child processes and process listings
- [ ] They cannot hold long values
- [ ] They are always public
> Explanation: mounted secret files or a secret manager API reduce accidental exposure.
> Topics: secrets, security

## [Expert] env-e03
What does the twelve-factor app methodology say about configuration?
- [ ] Keep it in a config.json in the repository
- [x] Store it in the environment, separate from code
- [ ] Hard-code it per branch
- [ ] Keep it in the database
> Explanation: the same build can then run in any environment with different settings.
> Topics: env, deployment

## [Expert] env-e04
A teammate set DEBUG=false but the app still runs in debug mode. What is the likely cause?
- [x] The code checks if (process.env.DEBUG), and the string "false" is truthy
- [ ] The variable name is reserved
- [ ] .env files cannot hold booleans
- [ ] DEBUG is ignored by Node
> Explanation: parse booleans explicitly, for example value === "true".
> Topics: env, validation

## [Expert] env-e05
How should a CI pipeline get the secrets it needs to deploy?
- [ ] From a .env file committed for CI only
- [x] From the CI system's encrypted secrets, scoped to the jobs that need them
- [ ] From the build logs
- [ ] By asking a developer each time
> Explanation: CI secret stores mask values in logs and limit which workflows can read them.
> Topics: secrets, ci

## [Expert] env-e06
What does a pre-commit secret scanner (such as gitleaks) do?
- [ ] Encrypts secrets in commits
- [x] Blocks commits that contain strings matching known secret patterns
- [ ] Rotates leaked secrets
- [ ] Deletes .env files
> Explanation: catching a secret before the commit is far cheaper than cleaning history later.
> Topics: secrets, git, tooling

## [Expert] env-e07
Why validate environment variables with a schema (for example zod or pydantic) at startup?
- [x] To fail early with clear errors and get correctly typed values
- [ ] To encrypt them
- [ ] To hide them from logs automatically
- [ ] Because the operating system requires it
> Explanation: a schema catches missing, misspelled and malformed values before requests arrive.
> Topics: env, validation

## [Expert] env-e08
In Docker, what is the risk of passing secrets with `ARG` or `ENV` in a Dockerfile?
- [ ] None; they disappear after the build
- [x] They can be stored in image layers or metadata that anyone with the image can read
- [ ] The build fails
- [ ] They only work on Linux
> Explanation: use build secrets (--secret) or runtime injection instead.
> Topics: secrets, docker

## [Expert] env-e09
What does `docker compose` do with a `.env` file in the project folder?
- [ ] Ignores it
- [x] Uses it for variable substitution in the compose file
- [ ] Copies it into every container automatically
- [ ] Encrypts it
> Explanation: containers only get variables you pass with environment or env_file.
> Topics: env, docker

## [Expert] env-e10
Your app needs different settings for development, staging and production. What is a good approach?
- [ ] One .env file with all values and if-statements in code
- [x] The same code with each environment providing its own variables
- [ ] A separate branch per environment
- [ ] Hard-coded values chosen by hostname
> Explanation: configuration differs per deploy; code and builds stay the same.
> Topics: env, deployment

## [Expert] env-e11
A secret appears in your server logs. What should you do?
- [ ] Delete the log line
- [x] Rotate the secret, then fix the logging so it is redacted
- [ ] Make the logs private
- [ ] Nothing, logs are internal
> Explanation: log storage and log readers are usually wider than the people meant to see the secret.
> Topics: secrets, logging

## [Expert] env-e12
What is the main benefit of short-lived credentials (for example OIDC tokens in CI)?
- [x] A leaked credential stops working soon, and there is no long-lived secret to store
- [ ] They are shorter to type
- [ ] They never need permissions
- [ ] They work offline
> Explanation: CI can exchange an identity token for cloud credentials that expire in minutes.
> Topics: secrets, ci

## [Expert] env-e13
Which file pattern should normally be in .gitignore for a project using env files?
- [ ] .env.example
- [x] .env and .env.*.local
- [ ] .gitignore
- [ ] package.json
> Explanation: keep the example committed and the real or local files ignored.
> Topics: env, git

## [Expert] env-e14
What is the principle of least privilege for an API key?
- [ ] Give every key admin rights for convenience
- [x] Give each key only the permissions and resources it needs
- [ ] Use one key for all services
- [ ] Never expire keys
> Explanation: a leaked narrow key does far less damage.
> Topics: secrets, security

## [Expert] env-e15
Why should secrets not be passed as command-line arguments?
- [ ] Arguments have a length limit of 8 characters
- [x] Other users and tools can see process arguments, and shells save them in history
- [ ] Programs cannot read arguments
- [ ] Arguments are always logged by Git
> Explanation: ps output and shell history can expose them.
> Topics: secrets, security

## [Master] env-m01
A secret was pushed to a public repository an hour ago and then deleted in a new commit. What is true?
- [ ] It is safe, because the latest commit no longer contains it
- [x] It must be treated as compromised and rotated; bots scan public pushes within minutes
- [ ] Making the repository private removes all copies
- [ ] Only the repository owner could have seen it
> Explanation: history, forks, caches and scanners may all hold copies.
> Topics: secrets, git, incident

## [Master] env-m02
What is "envelope encryption" in secret management?
- [x] Data is encrypted with a data key, and the data key is encrypted with a master key held in a KMS
- [ ] Putting secrets in a sealed .env file
- [ ] Encrypting the same data twice with the same key
- [ ] Sending secrets by post
> Explanation: the master key never leaves the KMS, and data keys can be rotated cheaply.
> Topics: secrets, encryption

## [Master] env-m03
Why might an app read secrets from mounted files (for example /run/secrets/db_password) instead of env vars?
- [ ] Files are faster
- [x] Files are not inherited by child processes or dumped with the environment, and can be rotated in place
- [ ] Env vars cannot hold passwords
- [ ] Files are encrypted automatically
> Explanation: Docker and Kubernetes secrets are commonly mounted as files for this reason.
> Topics: secrets, docker

## [Master] env-m04
Kubernetes Secrets are, by default...
- [ ] Encrypted with a key only the pod knows
- [x] Base64-encoded and readable by anyone with access to them, unless encryption at rest and RBAC are configured
- [ ] Stored only in memory
- [ ] Impossible to read with kubectl
> Explanation: base64 is an encoding, not encryption.
> Topics: secrets, kubernetes

## [Master] env-m05
What is the main advantage of dynamic secrets (for example a vault issuing database credentials per service)?
- [ ] They never expire
- [x] Each consumer gets unique, short-lived credentials that can be revoked individually
- [ ] They avoid the need for a database password
- [ ] They are stored in the code
> Explanation: a leak is traced to one consumer and expires on its own.
> Topics: secrets, vault

## [Master] env-m06
You need to remove a leaked secret from all of Git history. Which tool is designed for this?
- [ ] git revert
- [ ] git stash
- [x] git filter-repo (or BFG Repo-Cleaner)
- [ ] git gc --secret
> Explanation: rewrite history, force push, and still rotate the secret.
> Topics: secrets, git

## [Master] env-m07
A frontend build embeds `VITE_STRIPE_SECRET_KEY`. What is the impact?
- [ ] None, Vite hides it
- [x] The secret key ships to every visitor's browser and must be rotated
- [ ] It only affects development builds
- [ ] Stripe blocks it automatically
> Explanation: only publishable keys belong in client code; secret keys stay on the server.
> Topics: secrets, frontend

## [Master] env-m08
Why compare secrets and tokens with a constant-time comparison?
- [x] To avoid timing attacks that reveal how many leading characters matched
- [ ] Because normal comparison is case-insensitive
- [ ] To make comparison faster
- [ ] Because tokens contain binary data
> Explanation: an early exit on the first different byte leaks information through response time.
> Topics: secrets, security

## [Master] env-m09
What is the purpose of a key ID (kid) when signing tokens or records?
- [ ] It hides the key
- [x] It tells the verifier which key to use, so keys can be rotated while old signatures still verify
- [ ] It encrypts the payload
- [ ] It is required by HTTP
> Explanation: new signatures use the new kid; old ones still name the retired key.
> Topics: secrets, signing

## [Master] env-m10
Which is the best way to store user passwords?
- [ ] Encrypted with AES and a key in an env var
- [ ] As SHA-256 hashes
- [x] Hashed with a slow, salted algorithm such as Argon2id or bcrypt
- [ ] In plain text in a restricted table
> Explanation: slow, salted hashes make offline guessing expensive; fast hashes do not.
> Topics: security, passwords

## [Master] env-m11
A config loader reads .env, then .env.local, then real environment variables. Which value wins for a key set in all three, if each later source overrides?
- [ ] .env
- [ ] .env.local
- [x] The real environment variable
- [ ] The first one found
> Explanation: with "later overrides earlier", the last source applied wins.
> Topics: env, config

## [Master] env-m12
What should happen to secrets when an employee with access leaves?
- [ ] Nothing, if their account is disabled
- [x] Rotate any shared secrets they could read, in addition to removing their access
- [ ] Ask them to delete their copies
- [ ] Change only the production password
> Explanation: they may still have copies of shared secrets outside your systems.
> Topics: secrets, team

## [Master] env-m13
Which design keeps a webhook signing secret safest?
- [x] Store it server-side only and verify an HMAC of the raw request body with a constant-time compare
- [ ] Send it in the webhook payload so receivers can check it
- [ ] Put it in the webhook URL
- [ ] Store it in the browser's localStorage
> Explanation: the secret never travels; only the signature does.
> Topics: secrets, webhooks

## [Master] env-m14
Why is `printenv` in a CI job's debug step dangerous?
- [ ] It slows the job
- [x] It can print secrets into build logs that many people or tools can read
- [ ] It changes environment variables
- [ ] It fails on Windows runners
> Explanation: masking does not catch derived or partial values reliably.
> Topics: secrets, ci

## [Master] env-m15
What does "secret sprawl" describe?
- [ ] Secrets that are too long
- [x] Copies of the same secrets spread across repos, chats, CI systems and laptops with no clear owner
- [ ] Rotating secrets too often
- [ ] Using many secret managers at once deliberately
> Explanation: sprawl makes rotation and leak response slow and incomplete.
> Topics: secrets, team

## [Master] env-m16
In a monorepo, how can you stop one service from reading another service's secrets in CI?
- [ ] Use one shared secret set for speed
- [x] Scope secrets per environment or job, and give each service only its own
- [ ] Prefix variable names differently
- [ ] Encrypt secrets with the same key
> Explanation: naming is not access control; scoping is.
> Topics: secrets, ci

## [Master] env-m17
Which statement about encrypting a .env file and committing it (for example with sops) is true?
- [ ] It is unsafe in every case
- [x] It can be safe if keys are managed in a KMS or per-person keys, and access is revoked by re-encrypting
- [ ] Anyone can decrypt it without a key
- [ ] It replaces the need to ever rotate secrets
> Explanation: encrypted files move the problem to key management; rotation is still needed after a leak.
> Topics: secrets, tooling

## [Master] env-m18
A library logs its full configuration object at startup. What is the safest fix?
- [x] Redact secret fields in the logger, or log only non-secret fields, and rotate anything already logged
- [ ] Turn off all logging
- [ ] Rename the secret fields
- [ ] Only run it in production
> Explanation: redaction prevents future leaks; rotation handles the ones that already happened.
> Topics: secrets, logging

## [Beginner] env-b13
Why keep an API key in an environment variable instead of writing it in the source code?
- [x] The key stays out of the repository, and each environment (laptop, staging, production) can use its own
- [ ] Environment variables encrypt the key automatically
- [ ] Code that reads environment variables runs faster
- [ ] Git refuses to commit files that contain API keys
> Explanation: config that varies between deploys, credentials above all, belongs outside the code. Environment variables are not encrypted; they just keep the value out of the codebase. Reference: https://12factor.net/config
> Topics: env, basics

## [Beginner] env-b14
Which name follows the usual convention for an environment variable?
- [x] `DATABASE_URL`
- [ ] `databaseUrl`
- [ ] `database-url`
- [ ] `Database Url`
> Explanation: environment variable names are conventionally UPPER_SNAKE_CASE. Hyphens and spaces are not valid in names most shells can export.
> Topics: env, basics

## [Beginner] env-b15
A value contains a space, for example a greeting. How is it usually written in a `.env` file?
- [x] `GREETING="hello world"`
- [ ] `GREETING=hello world` (dotenv files never need quotes)
- [ ] `GREETING=hello_world`, because values cannot contain spaces
- [ ] `"GREETING"=hello world`
> Explanation: quoting the value keeps it as one string in dotenv loaders and shells; an unquoted space is read differently by different tools.
> Topics: env, syntax

## [Expert] env-e16
`.env` was committed last month. Today you add `.env` to `.gitignore`. What happens to the committed file?
- [x] Git keeps tracking it: you must untrack it (`git rm --cached .env`) and rotate the secrets it held
- [ ] Git deletes it from the repository and from history
- [ ] Git stops tracking it from the next commit on
- [ ] Nothing needs to be done, because `.gitignore` also hides it from people who clone the repository
> Explanation: `.gitignore` only affects untracked files. A tracked file stays tracked, and its old contents stay in history, so the secrets must be rotated. Reference: https://git-scm.com/docs/gitignore
> Topics: git, secrets

## [Expert] env-e17
`.env` contains `DB_URL=postgres://${DB_HOST}/app`. Will every loader replace `${DB_HOST}` with its value?
- [x] No: some loaders expand references (for example python-dotenv and Docker Compose); Node's `dotenv` needs `dotenv-expand` for it
- [ ] Yes, `${VAR}` expansion is part of every dotenv format
- [ ] No loader expands references; the value is always the literal text
- [ ] Only when the file is named `.env.local`
> Explanation: there is no single dotenv standard. Expansion is a feature of particular loaders, so a file that relies on it can behave differently in another tool.
> Topics: env, syntax

## [Expert] env-e18
A pull request comes from a fork of your public repository. Why can its GitHub Actions workflow not read your repository secrets?
- [x] GitHub does not pass repository secrets to workflows triggered by pull requests from forks, so untrusted code cannot read them
- [ ] Secrets are only available on Fridays and release branches
- [ ] Fork pull requests run without any environment variables at all
- [ ] The secrets are passed, but GitHub hides them in the log
> Explanation: workflows from forked pull requests run without the base repository's secrets (except a read-only GITHUB_TOKEN), because the code in the pull request is untrusted. Reference: https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions
> Topics: ci, secrets

## [Expert] env-e19
A Docker build needs a private registry token. What does `RUN --mount=type=secret,id=npmrc ...` give you?
- [x] The secret is available only while that RUN step runs, and is not stored in any image layer
- [ ] The secret is baked into the final image, but encrypted
- [ ] The secret becomes an environment variable in the running container
- [ ] The secret is uploaded to the registry with the image
> Explanation: build secrets are mounted for one instruction and never written into a layer, unlike ARG or ENV. Reference: https://docs.docker.com/build/building/secrets/
> Topics: docker, secrets

## [Expert] env-e20
A Dockerfile has `COPY . .` and the project folder holds a filled-in `.env`. What prevents the secrets from ending up in the image?
- [x] Listing `.env` in `.dockerignore`
- [ ] Listing `.env` in `.gitignore`
- [ ] Nothing is needed; Docker never copies dotfiles
- [ ] Adding `ENV` lines after the COPY
> Explanation: the build context is decided by `.dockerignore`, not `.gitignore`. Without it, `COPY . .` copies `.env` into a layer anyone with the image can read. Reference: https://docs.docker.com/build/concepts/context/#dockerignore-files
> Topics: docker, secrets

## [Expert] env-e21
What does GitHub's secret scanning push protection do?
- [x] It blocks a push that contains a supported secret before the secret reaches the repository
- [ ] It deletes secrets from the repository's history once a week
- [ ] It encrypts every `.env` file that is pushed
- [ ] It rotates leaked secrets automatically with the provider
> Explanation: push protection checks pushes for known secret formats and refuses them unless the person bypasses it, which stops the leak instead of reporting it afterwards. Reference: https://docs.github.com/en/code-security/secret-scanning
> Topics: git, scanning

## [Expert] env-e22
In Vite and Next.js projects, what is `.env.local` normally for?
- [x] Settings for your own machine, which git ignores and which take priority over `.env`
- [ ] Production secrets that are committed with the project
- [ ] A backup copy of `.env` that the framework writes
- [ ] Variables that are exposed to the browser
> Explanation: both frameworks load `.env.local` after `.env` so local values win, and their templates git-ignore it. References: https://vite.dev/guide/env-and-mode and https://nextjs.org/docs/app/guides/environment-variables
> Topics: env, frameworks

## [Expert] env-e23
What should `.env.example` contain for a secret such as `STRIPE_SECRET_KEY`?
- [x] The name with an empty value or an obvious placeholder, and a comment saying where to get a real key
- [ ] A real test-mode key, because test keys are harmless
- [ ] The production key, so new developers can start at once
- [ ] Nothing: secrets should not be listed in the template at all
> Explanation: the template documents which names exist without holding any credential; even test keys belong to an account and can be abused.
> Topics: env, templates

## [Expert] env-e24
Several services share one database password. Why is one credential per service better?
- [x] One service's credential can be revoked or rotated without breaking the others, and access can be traced to a service
- [ ] Databases allow only one connection per password
- [ ] Shared passwords expire faster
- [ ] It makes backups smaller
> Explanation: separate credentials limit what one leak exposes and make rotation and auditing possible service by service. Reference: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
> Topics: secrets, access

## [Master] env-m19
On Linux, which other processes can read a running program's environment variables through `/proc/<pid>/environ`?
- [x] Processes running as the same user, and root
- [ ] No other process; the kernel hides them completely
- [ ] Every user on the machine
- [ ] Only the program's parent shell, and only before the program starts
> Explanation: the environment of a process is readable by its owner and by root. That is one reason very sensitive secrets are often read from files with tight permissions instead.
> Topics: secrets, linux

## [Master] env-m20
Your app starts a third-party command-line tool as a child process. What happens to the app's environment variables by default?
- [x] The child process inherits all of them, secrets included, unless you pass it a filtered environment
- [ ] The child process starts with an empty environment
- [ ] Only variables whose names start with `PUBLIC_` are passed
- [ ] The operating system strips anything that looks like a secret
> Explanation: child processes inherit the parent's environment. Pass only what the tool needs (for example the env option of a spawn call) to avoid handing it every secret.
> Topics: secrets, processes

## [Master] env-m21
A Kubernetes Secret is changed. A pod uses it both as a mounted volume and as an environment variable. What does the running pod see?
- [x] The mounted files are updated after a short delay; the environment variable keeps the old value until the pod restarts
- [ ] Both update immediately
- [ ] Neither updates until the pod restarts
- [ ] The environment variable updates; the mounted files do not
> Explanation: kubelet refreshes Secret volumes (not subPath mounts), but environment variables are set once when the container starts. Reference: https://kubernetes.io/docs/concepts/configuration/secret/
> Topics: kubernetes, secrets

## [Master] env-m22
A secret manager rotates the database password every 30 days. Your app reads the password once at startup. What goes wrong after rotation, and what is the usual fix?
- [x] New connections fail with the old password; the app should re-fetch the secret on authentication failure, or rotation should keep the old credential valid for an overlap period
- [ ] Nothing: rotation updates the password inside running processes
- [ ] The database keeps both passwords forever, so nothing changes
- [ ] The app crashes immediately at the moment of rotation
> Explanation: a cached secret goes stale. Re-reading on failure, or rotating with two valid credentials for a while, keeps the app working. Reference: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
> Topics: secrets, rotation

## [Master] env-m23
A config file stores a token as base64 "so nobody can read it". What is true?
- [x] Base64 is an encoding, not encryption: anyone can decode it, so it gives no protection
- [ ] Base64 with padding is as strong as AES-128
- [ ] Base64 protects the value as long as the file name is secret
- [ ] Secret scanners cannot detect base64 values, so it is safe to commit
> Explanation: base64 changes only the representation. Kubernetes Secrets use it for the same reason (binary-safe storage), not for secrecy.
> Topics: secrets, encryption

## [Master] env-m24
What is a "canary token" (honeytoken) in secret management?
- [x] A fake credential placed where an attacker might find it, which raises an alert when someone uses it
- [ ] A token that expires after its first use
- [ ] The first secret created in a new vault
- [ ] A token used only in staging environments
> Explanation: a canary token has no real access; any use of it is a signal that the place it was stored has been read by someone who should not have.
> Topics: secrets, detection

## [Master] env-m25
You type `export API_KEY=sk_live_...` in an interactive bash shell. What is the risk beyond the current session?
- [x] The whole line, key included, is saved in the shell's history file (such as `~/.bash_history`)
- [ ] bash sends exported variables to the system log
- [ ] The key becomes visible to every user on the machine
- [ ] There is no risk; exported variables disappear when the shell exits
> Explanation: interactive shells record commands in a history file. Read the value from a prompt or a file instead, or make sure the command is not recorded.
> Topics: secrets, shell

## [Master] env-m26
After deploying a static Vite build, you change `VITE_API_URL` in the server's environment. What changes in the running site?
- [x] Nothing, until you rebuild: Vite replaces `import.meta.env.VITE_*` with the values at build time
- [ ] The site picks up the new value on the next page load
- [ ] The browser reads the server's environment when the page loads
- [ ] The value changes only for new visitors
> Explanation: browser-exposed variables are inlined into the bundle when it is built, so a static build needs a rebuild to change them. Reference: https://vite.dev/guide/env-and-mode
> Topics: frameworks, env

## [Master] env-m27
The twelve-factor app gives a quick test for whether configuration is properly separated from code. What is it?
- [x] Whether the codebase could be made open source at any moment without exposing any credentials
- [ ] Whether the app starts in under ten seconds
- [ ] Whether every setting has a default value
- [ ] Whether the config is stored in a single YAML file
> Explanation: twelve-factor's litmus test: if publishing the code today would leak a credential, config is still mixed into the code. Reference: https://12factor.net/config
> Topics: env, principles

## [Master] env-m28
In GitHub Actions, how do you limit what the automatic `GITHUB_TOKEN` can do in a workflow?
- [x] Set a `permissions:` block, for example `contents: read`, at the workflow or job level
- [ ] Delete the token in the repository settings
- [ ] Rename it to `GITHUB_TOKEN_READONLY`
- [ ] Pass `--read-only` to `actions/checkout`
> Explanation: the `permissions` key sets the token's scopes for that workflow or job; granting only what is needed is least privilege for CI. Reference: https://docs.github.com/en/actions/security-guides/automatic-token-authentication
> Topics: ci, access

## [Master] env-m29
An error tracker (such as Sentry) receives crash reports from your backend. How can secrets leak there, and what prevents it?
- [x] Reports can include environment data, request headers and local variables; configure the tracker's data scrubbing and a before-send filter
- [ ] They cannot leak; error trackers never receive runtime data
- [ ] Only by email, so turning off notifications is enough
- [ ] Encrypting `.env` on disk prevents it
> Explanation: crash reports capture context to help debugging, which can include secret values. Scrub known secret fields before the event leaves the server.
> Topics: secrets, logging

## [Master] env-m30
A mobile app needs to call a paid API. Is it safe to ship the API's secret key inside the app if the code is obfuscated?
- [x] No: anything in the app binary can be extracted; call the API through your backend, or give the app short-lived, limited tokens
- [ ] Yes, obfuscation makes extraction practically impossible
- [ ] Yes, as long as the key is stored in a `.env` file inside the app bundle
- [ ] Yes, app stores scan for and remove exposed keys
> Explanation: a client you ship is under the user's control. Secrets that grant real access must stay on a server you run. Reference: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
> Topics: secrets, clients
