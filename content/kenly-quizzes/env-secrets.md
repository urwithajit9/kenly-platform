<!-- Kenly seed quiz: Environment files and secrets. Tracks: Beginner 4, Expert 5, Master 6 (pools 12/15/18). -->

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
