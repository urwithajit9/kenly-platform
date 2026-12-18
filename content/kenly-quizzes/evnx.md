<!-- Kenly seed quiz: evnx CLI. Tracks: Beginner 5, Expert 8, Master 10 per attempt (pools 15/24/30). -->

## [Beginner] evnx-b01
What is evnx?
- [ ] A Node.js library that loads `.env` files into `process.env` at runtime
- [x] A CLI tool for managing `.env` files: validation, secret scanning, format conversion and migration to cloud secret managers
- [ ] A hosted web dashboard for editing environment variables in the browser
- [ ] A Git hosting service that encrypts repositories
> Explanation: The README describes evnx as a CLI for managing .env files with validation, secret scanning, format conversion and migration to cloud secret managers.
> Hook: See the evnx docs at https://evnx.dev for an overview of what evnx does.
> Topics: evnx, basics

## [Beginner] evnx-b02
Which command installs evnx on Linux or macOS with the official install script?
- [ ] `wget -qO- https://evnx.io/setup.sh | sh`
- [ ] `curl -fsSL https://get.evnx.com | bash`
- [x] `curl -fsSL https://evnx.dev/install.sh | bash`
- [ ] `curl -fsSL https://github.com/evnx/install | bash`
> Explanation: The README and the 0.15.0 changelog give `https://evnx.dev/install.sh` as the install URL everywhere.
> Hook: See the evnx docs at https://evnx.dev for installation options.
> Topics: evnx, install

## [Beginner] evnx-b03
What is the npm package name you install to get the `evnx` command?
- [ ] `evnx-node`
- [x] `@evnx/cli`
- [ ] `evnx-cli`
- [ ] `@urwithajit9/evnx`
> Explanation: The README says the package name is `@evnx/cli` and the command it installs is `evnx`.
> Hook: See the evnx docs at https://evnx.dev for installing with npm, pnpm or bun.
> Topics: evnx, install

## [Beginner] evnx-b04
Which files does `evnx init` create in a new project?
- [ ] Only `.env`
- [ ] `.env`, `.env.local` and `evnx.json`
- [x] A `.env.example`, a `.env` and the `.evnx.toml` contract
- [ ] `.env.production` and `.gitignore` only
> Explanation: The one-minute start says `evnx init` writes a .env.example, a .env and the .evnx.toml contract.
> Hook: See the evnx docs at https://evnx.dev for project setup with evnx init.
> Topics: evnx, init

## [Beginner] evnx-b05
What does `evnx validate` do?
- [x] Checks `.env` against the template for misconfigurations before deployment
- [ ] Uploads `.env` to a cloud secret manager
- [ ] Encrypts `.env` into a backup file
- [ ] Converts `.env` to Kubernetes YAML
> Explanation: validate checks .env against the template for problems such as missing required variables and placeholder values.
> Hook: See the evnx docs at https://evnx.dev for evnx validate.
> Topics: evnx, validation

## [Beginner] evnx-b06
Which evnx command looks for accidentally committed credentials in your project files?
- [ ] `evnx audit`
- [ ] `evnx secrets`
- [x] `evnx scan`
- [ ] `evnx leaks`
> Explanation: evnx scan finds credentials using pattern matching and entropy analysis.
> Hook: See the evnx docs at https://evnx.dev for secret scanning with evnx scan.
> Topics: evnx, scan, secrets

## [Beginner] evnx-b07
On Ubuntu 22.04+, which way of installing evnx from Python packaging does the README recommend?
- [ ] `sudo pip install evnx`
- [x] `pipx install evnx`
- [ ] `pip install --break-system-packages evnx`
- [ ] `conda install evnx`
> Explanation: The README recommends pipx because `pip install evnx` fails on Ubuntu 22.04+ with an externally managed environment error (PEP 668).
> Hook: See the evnx docs at https://evnx.dev for installing with pipx.
> Topics: evnx, install

## [Beginner] evnx-b08
Which evnx command turns your `.env` into the format a deployment target expects, such as JSON, YAML or a Kubernetes Secret?
- [ ] `evnx export`
- [x] `evnx convert`
- [ ] `evnx transform`
- [ ] `evnx render`
> Explanation: evnx convert converts a .env file to the format one of 14 deployment targets expects.
> Hook: See the evnx docs at https://evnx.dev for format conversion with evnx convert.
> Topics: evnx, convert

## [Beginner] evnx-b09
What is the name of the project configuration file evnx reads?
- [ ] `evnx.toml`
- [ ] `.evnxrc`
- [ ] `evnx.config.json`
- [x] `.evnx.toml`
> Explanation: Only `.evnx.toml` with the leading dot is read; a bare `evnx.toml` stops every command with the rename to make.
> Hook: See the evnx docs at https://evnx.dev for the configuration file.
> Topics: evnx, configuration

## [Beginner] evnx-b10
Which command shows the version, the optional features your build was compiled with, and every available command?
- [x] `evnx commands`
- [ ] `evnx features`
- [ ] `evnx info`
- [ ] `evnx help --all`
> Explanation: `evnx commands` (alias `surface`) lists the version, the compiled features and every command, grouped.
> Hook: See the evnx docs at https://evnx.dev for evnx commands and build features.
> Topics: evnx, basics

## [Beginner] evnx-b11
Which command runs a health check on a project's environment setup, such as whether `.env` is git-ignored and has mode 600?
- [ ] `evnx status`
- [x] `evnx doctor`
- [ ] `evnx lint`
- [ ] `evnx health`
> Explanation: evnx doctor checks that env files are ignored and untracked, are valid dotenv and are readable by the owner only.
> Hook: See the evnx docs at https://evnx.dev for evnx doctor.
> Topics: evnx, doctor

## [Beginner] evnx-b12
Which command installs evnx system-wide with winget on Windows?
- [ ] `winget install evnx`
- [ ] `winget install evnx.cli`
- [x] `winget install urwithajit9.evnx`
- [ ] `winget install --id evnx-dev.evnx`
> Explanation: The README's Windows section gives `winget install urwithajit9.evnx`.
> Hook: See the evnx docs at https://evnx.dev for installing on Windows.
> Topics: evnx, install

## [Expert] evnx-e01
Which `evnx validate` option prints results as inline GitHub annotations in a GitHub Actions run?
- [ ] `--format sarif`
- [x] `--format github`
- [ ] `--annotations`
- [ ] `--ci github`
> Explanation: The README lists `evnx validate --format github` for inline GitHub annotations, and the GitHub Actions example uses it.
> Hook: See the evnx docs at https://evnx.dev for validate output formats.
> Topics: evnx, validation, ci

## [Expert] evnx-e02
Which `evnx scan` output format is meant for upload to the GitHub Security tab?
- [ ] `--format github`
- [ ] `--format junit`
- [x] `--format sarif`
- [ ] `--format codeql`
> Explanation: `evnx scan --format sarif` produces SARIF, which the GitHub Actions example uploads with upload-sarif.
> Hook: See the evnx docs at https://evnx.dev for scan output formats.
> Topics: evnx, scan, ci

## [Expert] evnx-e03
What does `evnx scan --exit-zero` change?
- [ ] It turns every exit code, including 2, into 0
- [x] It suppresses exit code 1 only, so findings warn without failing CI
- [ ] It skips scanning and always exits 0
- [ ] It only scans files with no previous findings
> Explanation: The README says `--exit-zero` suppresses 1 only; a scan that could not be completed still exits 2.
> Hook: See the evnx docs at https://evnx.dev for scan exit codes.
> Topics: evnx, scan, exit-codes

## [Expert] evnx-e04
What does a plain `evnx sync` do by default?
- [ ] Copies every value from `.env.example` into `.env`, overwriting existing values
- [ ] Removes names from `.env.example` that `.env` does not have
- [x] Adds the names `.env` has and `.env.example` lacks to `.env.example`, as placeholder values
- [ ] Compares the values of `.env` and `.env.example` and prints differences
> Explanation: The default direction is forward: it adds .env's new names to .env.example as placeholders, and sync never removes a variable or changes a value.
> Hook: See the evnx docs at https://evnx.dev for keeping .env and .env.example aligned with sync.
> Topics: evnx, sync

## [Expert] evnx-e05
You want to add the template's names that are missing from `.env` into `.env`. Which command does that?
- [ ] `evnx sync --to example`
- [x] `evnx sync --direction reverse`
- [ ] `evnx sync --prune`
- [ ] `evnx sync --from-template`
> Explanation: `--direction reverse` (also spelled `--to env`) adds the template's names to .env with its values, or placeholders where it has none.
> Hook: See the evnx docs at https://evnx.dev for sync directions.
> Topics: evnx, sync

## [Expert] evnx-e06
What does `evnx sync --check` exit with when `.env` and `.env.example` are out of sync?
- [ ] 0
- [x] 1
- [ ] 2
- [ ] 4
> Explanation: `--check` exits 0 in sync, 1 out of sync and 2 when there is no verdict, and it implies `--dry-run`.
> Hook: See the evnx docs at https://evnx.dev for sync --check in CI and pre-commit.
> Topics: evnx, sync, exit-codes

## [Expert] evnx-e07
When `evnx diff` compares `.env` against the template (`.env.example`), what does it compare?
- [ ] Names and values
- [x] Key names only
- [ ] Values only
- [ ] File sizes and modification times
> Explanation: Against the template diff compares key names only, because every filled-in value differs from its placeholder; `--against` between environments compares values too.
> Hook: See the evnx docs at https://evnx.dev for evnx diff.
> Topics: evnx, diff

## [Expert] evnx-e08
Which `evnx diff` option makes it exit 1 only when `.env` lacks a key the template has?
- [ ] `--only missing`
- [ ] `--strict-missing`
- [x] `--fail-on missing`
- [ ] `--missing-only`
> Explanation: `evnx diff --fail-on missing` exits 1 only when .env lacks a key the template has; the default counts missing, extra and different.
> Hook: See the evnx docs at https://evnx.dev for evnx diff exit codes.
> Topics: evnx, diff, exit-codes

## [Expert] evnx-e09
What does `evnx convert --to kubernetes --name myapp --kind split` produce?
- [ ] One Secret holding every variable
- [ ] One ConfigMap holding every variable as plain text
- [x] A Secret for the variables that look secret and a ConfigMap named `myapp-config` for the rest
- [ ] Two Secrets, one per environment
> Explanation: `--kind split` writes a Secret for secret-looking variables and a ConfigMap named `<name>-config` for the rest; the default kind is `secret`.
> Hook: See the evnx docs at https://evnx.dev for converting to Kubernetes.
> Topics: evnx, convert

## [Expert] evnx-e10
Which `--to` target produces JSON you can pipe into `aws secretsmanager create-secret --secret-string file:///dev/stdin`?
- [ ] `--to json-aws`
- [ ] `--to aws`
- [x] `--to aws-secrets`
- [ ] `--to secretsmanager`
> Explanation: `evnx convert --to aws-secrets` writes the JSON on stdout, with notices on stderr, so it can be piped to the aws CLI.
> Hook: See the evnx docs at https://evnx.dev for converting to AWS Secrets Manager.
> Topics: evnx, convert

## [Expert] evnx-e11
How do you run `npm test` with the variables from `.env` in its environment, without the command reading the file?
- [ ] `evnx exec npm test`
- [x] `evnx run -- npm test`
- [ ] `evnx env npm test`
- [ ] `evnx load && npm test`
> Explanation: `evnx run -- npm test` runs the command directly (not through a shell) with the .env variables in its environment.
> Hook: See the evnx docs at https://evnx.dev for evnx run.
> Topics: evnx, run

## [Expert] evnx-e12
By default `evnx validate` exits 0 when it finds only warnings. Which option makes warnings exit 1 too?
- [ ] `--warnings-as-errors`
- [ ] `--strict`
- [x] `--fail-on warning`
- [ ] `--level warning`
> Explanation: The README shows `evnx validate --fail-on warning` so warnings exit 1; `--strict` instead also reports variables nothing declares.
> Hook: See the evnx docs at https://evnx.dev for validate options.
> Topics: evnx, validation, exit-codes

## [Expert] evnx-e13
What does `evnx get --exists DATABASE_URL` do?
- [ ] Prints the value of `DATABASE_URL` if it is set
- [x] Prints nothing and exits 0 when the name is set, 1 when it is not
- [ ] Adds `DATABASE_URL` to `.env` if it is missing
- [ ] Exits 2 when the name is missing
> Explanation: The README says `get --exists` prints nothing and exits 0 when set and 1 when not.
> Hook: See the evnx docs at https://evnx.dev for evnx set and evnx get.
> Topics: evnx, exit-codes

## [Expert] evnx-e14
How should a CI job pin the evnx release installed by the install script so runs are repeatable?
- [ ] Pass `--version 0.16.1` to `evnx` after installing
- [x] Set the `EVNX_VERSION` environment variable, for example `EVNX_VERSION=0.16.1`
- [ ] Set `EVNX_PIN=true`
- [ ] Add `version = "0.16.1"` under `[defaults]` in `.evnx.toml`
> Explanation: The install script installs the release named in `EVNX_VERSION` instead of the latest, and the README says CI should pin it.
> Hook: See the evnx docs at https://evnx.dev for CI/CD integration.
> Topics: evnx, ci, install

## [Expert] evnx-e15
What does `evnx doctor --fix` do about an env file that git already tracks?
- [ ] Runs `git rm --cached` on it automatically
- [ ] Deletes the file
- [x] Never runs git; it prints the `git rm --cached` command for you to run
- [ ] Rewrites the git history to remove it
> Explanation: `--fix` repairs .gitignore and file modes but never runs git; a tracked file needs `git rm --cached`, which doctor prints.
> Hook: See the evnx docs at https://evnx.dev for evnx doctor --fix.
> Topics: evnx, doctor

## [Master] evnx-m01
In evnx's exit-code table, what does exit code 2 mean?
- [ ] Ran and found something serious (a louder 1)
- [x] Could not run: usage, config, I/O, or refused before any change
- [ ] Declined at a confirmation prompt
- [ ] Not signed in
> Explanation: docs/exit-codes.md says 2 means could not run, and a code means the same everywhere: 2 is never a finding.
> Hook: See the evnx docs at https://evnx.dev for the exit-code table.
> Topics: evnx, exit-codes

## [Master] evnx-m02
A command needs confirmation, but it runs with `CI` set, no terminal and no `--yes`. Which exit code does evnx use?
- [ ] 1
- [ ] 2
- [x] 4
- [ ] 130
> Explanation: Exit 4 (`declined`) covers a no answer or a confirmation that was needed and could not be asked, with no `--yes`.
> Hook: See the evnx docs at https://evnx.dev for exit code 4 and --yes.
> Topics: evnx, exit-codes, ci

## [Master] evnx-m03
`evnx restore` exits 5. What happened?
- [ ] The passphrase was wrong
- [ ] The backup file was not found
- [x] The decrypted content was not a `.env` evnx can read, so it was written aside to `<output>.restored`
- [ ] The user declined to replace the existing file
> Explanation: Exit 5 (`restored_aside`) means restore wrote the result aside to `<output>.restored`, a private file holding plaintext secrets.
> Hook: See the evnx docs at https://evnx.dev for evnx backup and restore.
> Topics: evnx, exit-codes, backup

## [Master] evnx-m04
The command started by `evnx run` is killed by signal 15 (SIGTERM). What does evnx exit with?
- [ ] 1
- [ ] 2
- [ ] 15
- [x] 143
> Explanation: run exits with the command's own code, or 128+n when signal n killed it, so 128+15 = 143.
> Hook: See the evnx docs at https://evnx.dev for evnx run signals and exit codes.
> Topics: evnx, run, exit-codes

## [Master] evnx-m05
What are evnx's chosen entropy-scan thresholds for reporting a high-entropy value?
- [ ] At least 20 characters and above 4.0 bits per character
- [x] At least 32 characters and above 4.3 bits per character
- [ ] At least 32 characters and above 4.8 bits per character
- [ ] At least 40 characters and above 5.0 bits per character
> Explanation: docs/scan-thresholds.md chose N = 32 and T = 4.3 (`ENTROPY_MIN_LEN`, `ENTROPY_MIN`), replacing the earlier T = 4.8.
> Hook: See the evnx docs at https://evnx.dev for how scan entropy thresholds were measured.
> Topics: evnx, scan, secrets

## [Master] evnx-m06
How does the entropy heuristic in `evnx scan` treat hex-encoded keys?
- [ ] It always reports them, since hex is high-entropy
- [x] It never reports them; provider rules catch those instead
- [ ] It reports them only when they are 64 characters long
- [ ] It reports them only in files named `.env`
> Explanation: The thresholds doc says hex keys are never reported because their entropy is that of a SHA; provider rules catch those.
> Hook: See the evnx docs at https://evnx.dev for scan entropy thresholds.
> Topics: evnx, scan, secrets

## [Master] evnx-m07
In a git repository, a folder scan finds secrets in a filled-in `.env` that `.gitignore` covers. What happens?
- [ ] The run fails with exit 1 and lists every finding
- [ ] The file is skipped silently
- [x] Its findings are summarised in one line and do not fail the run; `--include-ignored` shows every finding
- [ ] The scan exits 2 because ignored files cannot be read
> Explanation: A folder scan counts what git would commit, so an ignored .env is summarised and does not fail the run; naming the file or `--include-ignored` shows the findings.
> Hook: See the evnx docs at https://evnx.dev for how scan treats git-ignored files.
> Topics: evnx, scan, secrets

## [Master] evnx-m08
During a folder scan, which files does `evnx scan` skip by default?
- [ ] Every file not ending in `.env`
- [x] Binary files and files over 1 MiB (changeable with `--max-file-size`)
- [ ] Files over 10 MiB only
- [ ] Hidden files and folders
> Explanation: A folder scan reads every file but skips binary files and files over 1 MiB (`--max-file-size`), and says how many.
> Hook: See the evnx docs at https://evnx.dev for what evnx scan reads.
> Topics: evnx, scan

## [Master] evnx-m09
A name is set both in your shell environment and in `.env`, and you run `evnx run -- npm test` with no other flags. Which value does the command see?
- [x] The value from the file, because the default is `--prefer vault`
- [ ] The value from your environment, because the default is `--prefer env`
- [ ] Neither; evnx refuses to run with a conflict
- [ ] An empty value
> Explanation: The file wins by default (`--prefer vault`); `--prefer env` is the opt-in that keeps your environment's value.
> Hook: See the evnx docs at https://evnx.dev for which value wins in evnx run.
> Topics: evnx, run

## [Master] evnx-m10
Your `.env` contains `NODE_OPTIONS`. What does `evnx run` do with it by default?
- [ ] Passes it through like any other variable
- [ ] Masks it as `***`
- [x] Refuses it, because it makes a program load other code, unless `--allow-unsafe-names` is given
- [ ] Renames it to `EVNX_NODE_OPTIONS`
> Explanation: Names that make a program load other code (`LD_PRELOAD`, `NODE_OPTIONS`, `EDITOR`, ...) are refused unless `--allow-unsafe-names`.
> Hook: See the evnx docs at https://evnx.dev for unsafe names in evnx run.
> Topics: evnx, run, secrets

## [Master] evnx-m11
According to evnx's threat model for cloud vaults, which attacker does end-to-end encryption NOT protect against?
- [ ] A dump of the server database
- [ ] A leak of the object storage
- [ ] A passive network observer
- [x] A server that actively lies about keys, for example supplying the key your next push is encrypted under
> Explanation: THREAT_MODEL.md says the guarantee holds against a database dump, storage leak and passive observer, but not against a server that actively lies about keys.
> Hook: See the evnx docs at https://evnx.dev for the cloud vault threat model.
> Topics: evnx, threat-model, cloud

## [Master] evnx-m12
Where does the evnx CLI store session tokens, and what protects them according to the threat model?
- [ ] In the OS keychain, encrypted with the master key
- [x] In `~/.config/evnx/credentials.json`, protected by file permissions only (mode 0600)
- [ ] In `.evnx.toml`, encrypted with AES-256-GCM
- [ ] On the server only; the CLI keeps nothing locally
> Explanation: The threat model lists session tokens in `~/.config/evnx/credentials.json`, mode 0600, protected by file permissions only.
> Hook: See the evnx docs at https://evnx.dev for the cloud vault threat model.
> Topics: evnx, threat-model, cloud

## [Master] evnx-m13
Under evnx's stability rules for JSON output, does adding a new optional key raise `schema_version`?
- [x] No; an added optional key does not raise it, and readers ignore keys they do not know
- [ ] Yes; every change to the JSON raises it
- [ ] Yes, but only on a major release
- [ ] No, because evnx JSON has no schema version
> Explanation: STABILITY.md says an added optional key does not raise `schema_version`; renaming, removing or re-typing a key raises it and is a Breaking entry.
> Hook: See the evnx docs at https://evnx.dev for stability guarantees.
> Topics: evnx, stability

## [Master] evnx-m14
You type a flag spelling that evnx removed in an earlier release. What happens?
- [ ] It is silently accepted and mapped to the new flag
- [ ] It is silently ignored
- [x] evnx exits 2 with a message naming the new spelling, and nothing runs
- [ ] evnx prints a warning and runs anyway
> Explanation: STABILITY.md says a removed spelling exits 2 with `'<old>' was removed from 'evnx <command>' in <version>; use '<new>'`, and nothing runs.
> Hook: See the evnx docs at https://evnx.dev for how removals are announced.
> Topics: evnx, stability, exit-codes

## [Master] evnx-m15
`.evnx.toml` has `[scan] exclude = ["fixtures"]` and you run `evnx scan --exclude dist`. What is excluded?
- [ ] Only `dist`, because the flag replaces the config
- [ ] Only `fixtures`, because config wins over flags
- [x] Both `dist` and `fixtures`, because lists combine rather than replace
- [ ] Nothing; the conflict is an error
> Explanation: Precedence is flag > config > default, but lists combine, so `--exclude dist` scans with dist and the project's excludes.
> Hook: See the evnx docs at https://evnx.dev for configuration precedence.
> Topics: evnx, configuration, scan

## [Master] evnx-m16
In `.evnx.toml`, a variable holding a value like `sk_live_...` is declared with `secret = false`. Does `evnx scan` still report it?
- [ ] No; `secret = false` suppresses every finding for that name
- [x] Yes; `secret = false` retracts a guess made from the name, but never a match on the value
- [ ] Only with `--severity low`
- [ ] Only when the file is tracked by git
> Explanation: The README says `secret = false` retracts a name-based guess but never a value match, so a value like `sk_live_...` is still reported.
> Hook: See the evnx docs at https://evnx.dev for the [vars] contract and evnx spec.
> Topics: evnx, configuration, secrets

## [Master] evnx-m17
A `.env` contains the lines `B=1`, `A=${B}`, `B=2` in that order. What value does evnx give `A`?
- [x] `1`
- [ ] `2`
- [ ] `${B}` literally
- [ ] It is an error because `B` is assigned twice
> Explanation: `${VAR}` expands top to bottom, as Docker Compose and python-dotenv do, so A takes the value B had when A was read.
> Hook: See the evnx docs at https://evnx.dev for known limitations of .env parsing.
> Topics: evnx, parsing

## [Master] evnx-m18
An evnx server refuses the CLI as too old with HTTP 426 Upgrade Required. Which exit code does evnx use?
- [ ] 2
- [ ] 10
- [x] 11
- [ ] 13
> Explanation: docs/exit-codes.md says an HTTP 426 refusal exits 11, like the other refusals a retry does not fix, and names `evnx update`.
> Hook: See the evnx docs at https://evnx.dev for cloud exit codes.
> Topics: evnx, exit-codes, cloud

## [Beginner] evnx-b13
You cloned a project that has `.env.example` but no `.env`. Which command creates `.env` from the template without asking any questions?
- [x] `evnx init --yes`
- [ ] `evnx sync`
- [ ] `evnx get --exists`
- [ ] `evnx doctor`
> Explanation: with `--yes` in a fresh clone, `evnx init` keeps the template and creates `.env` from it, asking nothing. A plain `evnx sync` goes the other way: it adds `.env`'s names to the template.
> Hook: See https://docs.evnx.dev/cli/commands/init for every init flag.
> Topics: evnx, init

## [Beginner] evnx-b14
After `evnx init --yes`, which command asks you, one by one, for each empty or placeholder value in `.env`?
- [x] `evnx set --fill`
- [ ] `evnx validate --fix`
- [ ] `evnx add custom`
- [ ] `evnx get --reveal`
> Explanation: `set --fill` asks for every empty or placeholder value in file order, typing secrets with no echo, and writes once at the end.
> Hook: See https://docs.evnx.dev/cli/commands/set for set and get.
> Topics: evnx, set

## [Beginner] evnx-b15
Which file does `evnx validate --env-name staging` check?
- [x] `.env.staging`
- [ ] `staging/.env`
- [ ] `.env`, using the staging section inside it
- [ ] `.env.example.staging`
> Explanation: `--env-name NAME` resolves `.env.NAME`. A name whose file does not exist is an error; evnx never falls back to `.env` quietly.
> Hook: See https://github.com/urwithajit9/evnx/blob/main/README.md#working-with-multiple-environments for working with several environments.
> Topics: evnx, environments

## [Expert] evnx-e16
What does `evnx validate --strict` add to a normal validate run?
- [x] It also reports variables that nothing declares (not in the template or the contract)
- [ ] It turns every warning into an error
- [ ] It refuses to run outside CI
- [ ] It also scans the file for leaked secrets
> Explanation: `--strict` reports undeclared variables. Making warnings fail the run is `--fail-on warning`.
> Hook: See https://docs.evnx.dev/cli/commands/validate for validate's options.
> Topics: evnx, validate

## [Expert] evnx-e17
Without `--prune`, what can `evnx sync` change in your files?
- [x] It only adds names; it never removes a variable or changes a value
- [ ] It adds missing names and updates values that differ
- [ ] It removes names the template does not have
- [ ] It rewrites both files in alphabetical order
> Explanation: sync aligns files by name and only adds. Comparing values is `evnx diff`; `--prune` is a separate mode that removes template names no environment file has.
> Hook: See https://docs.evnx.dev/cli/commands/sync for sync directions and --prune.
> Topics: evnx, sync

## [Expert] evnx-e18
A project has both `.env.example` and `.env.staging.example`. Which template does `evnx validate --env-name staging` compare `.env.staging` with?
- [x] `.env.staging.example`, because a template named for the environment is used when it exists
- [ ] `.env.example`, always
- [ ] Both, and it reports the differences between them
- [ ] Neither; `--env-name` turns off template checks
> Explanation: with `--env-name staging`, evnx uses `.env.staging.example` when it exists instead of the shared template; `--example` always wins.
> Hook: See https://github.com/urwithajit9/evnx/blob/main/README.md#working-with-multiple-environments for per-environment templates.
> Topics: evnx, environments

## [Expert] evnx-e19
An `evnx scan` finding is a test fixture on purpose. Which reason codes does an inline `evnx:allow <rule> reason=...` comment accept?
- [x] `used-in-tests`, `false-positive` and `fix-later`
- [ ] Any text you like, such as `reason="ok for now"`
- [ ] `ignore`, `skip` and `todo`
- [ ] Only `false-positive`
> Explanation: the same three codes are used for inline allows and for `--update-baseline --reason`, and the scan summary counts allowed findings by them.
> Hook: See https://docs.evnx.dev/cli/commands/scan for allowing findings and baselines.
> Topics: evnx, scan

## [Expert] evnx-e20
How does `evnx set PORT=8080` write the change?
- [x] It changes that one line atomically, keeps the file's mode, and leaves one `.bak` copy
- [ ] It rewrites the whole file sorted by name
- [ ] It appends a second `PORT=8080` line at the end
- [ ] It writes the change to `.env.example` as well
> Explanation: position, comments, `export` and quotes stay. `set` does not touch the template or the contract.
> Hook: See https://docs.evnx.dev/cli/commands/set for set and get.
> Topics: evnx, set

## [Expert] evnx-e21
A command rewrote `.env` and kept the old text as `.env.bak`. What does `evnx undo .env` do?
- [x] It swaps the file and its copy, so running it again puts the newer text back
- [ ] It deletes `.env` and renames `.env.bak` to `.env`, losing the newer text
- [ ] It decrypts an archive made by `evnx backup`
- [ ] It reverts the last git commit that touched `.env`
> Explanation: `undo` swaps, so nothing is lost either way. `evnx undo --clear` deletes the copies, which are a second plaintext set of the secrets. Decrypting an archive is `evnx restore`.
> Hook: See https://docs.evnx.dev/cli/commands/undo for history and undo.
> Topics: evnx, undo

## [Expert] evnx-e22
Where `evnx sync` adds missing names, what does `evnx align` do?
- [x] It gives `.env` files the template's layout (sections, comments, key order) and moves each assignment byte for byte
- [ ] It sorts every file alphabetically
- [ ] It copies the template's values into `.env`
- [ ] It compares values between two environments
> Explanation: align never rewrites a value, quoting or reference. A key the file lacks gets a `# KEY=` placeholder comment, and keys the template lacks move to the end.
> Hook: See https://docs.evnx.dev/cli/commands/align for align.
> Topics: evnx, align

## [Expert] evnx-e23
A template for `evnx template` contains `{{PORT|default:8080|int}}` and `PORT` is empty in `.env`. What is written?
- [x] `8080`
- [ ] An empty value
- [ ] The text `{{PORT|default:8080|int}}`
- [ ] Nothing; the render fails
> Explanation: filters chain left to right: `default:8080` supplies a value when the variable is empty or not defined, then `int` checks it is a whole number.
> Hook: See https://docs.evnx.dev/cli/commands/template for template filters.
> Topics: evnx, template

## [Expert] evnx-e24
What does `evnx migrate --to aws-secrets-manager --secret-name prod/myapp/config` do?
- [x] It prints the `create-secret` / `update-secret` commands for you to read and run; evnx contacts nothing
- [ ] It uploads every key to AWS with your default credentials
- [ ] It writes the secrets to a local file named prod/myapp/config
- [ ] It needs `GITHUB_TOKEN` to authenticate
> Explanation: for eight destinations migrate prints commands and contacts nothing. Only the `github` destination uploads, over the GitHub API.
> Hook: See https://docs.evnx.dev/cli/commands/migrate for each destination.
> Topics: evnx, migrate

## [Master] evnx-m19
`config.template.yml` uses `{{SMTP_HOST}}`, which `.env` does not define. How does `evnx template` behave with and without `--strict`?
- [x] Without it: it warns, writes the output and exits 0. With `--strict`: it refuses to write
- [ ] Both stop with exit 2
- [ ] Without it the output is not written; `--strict` writes it with an empty value
- [ ] Both write an empty string and say nothing
> Explanation: `--strict` turns a placeholder without a value into a refusal, so a broken config is never written.
> Hook: See https://docs.evnx.dev/cli/commands/template for --strict.
> Topics: evnx, template

## [Master] evnx-m20
`.env` holds `NEXT_PUBLIC_STRIPE_KEY=sk_live_...`. What does `evnx validate` report?
- [x] An error (`public_secret`): a secret value under a browser prefix is shipped to every visitor
- [ ] A warning only, because the prefix is allowed
- [ ] Nothing; validate does not look at values
- [ ] An error only when `--strict` is given
> Explanation: a secret value under `NEXT_PUBLIC_` or `VITE_` is an error. A secret-like *name* there is the warning `public_secret_name`, which `--ignore public_secret_name` can turn off.
> Hook: See https://docs.evnx.dev/cli/commands/validate for what validate detects.
> Topics: evnx, validate

## [Master] evnx-m21
`.evnx.toml` has `[validate] fail_on = "warning"`. You run `evnx validate --fail-on error` on a file with only warnings. What is the exit code?
- [x] 0, because a flag beats the config file
- [ ] 1, because the config file beats the flag
- [ ] 2, because the two settings conflict
- [ ] 1, because warnings always fail
> Explanation: precedence is flag, then config, then default. Lists are the exception: they combine rather than replace.
> Hook: See https://docs.evnx.dev/cli/reference/configuration-file for precedence.
> Topics: evnx, config

## [Master] evnx-m22
Under `[vars.PORT]` in `.evnx.toml` someone wrote `requird = false`. What does `evnx validate` do?
- [x] It reports an error, because an unknown key under `[vars.NAME]` changes the contract
- [ ] It warns and continues, as for any unknown key
- [ ] It ignores the line silently
- [ ] It treats it as `required = false`
> Explanation: unknown keys elsewhere only warn, so a file written for a newer evnx still works. Under `[vars.NAME]` a typo is an error in validate.
> Hook: See https://docs.evnx.dev/cli/reference/configuration-file for the contract.
> Topics: evnx, contract

## [Master] evnx-m23
`evnx spec init` infers the contract from your files. When does it write a `format` (such as `url` or `port`) for a variable?
- [x] Only when the sample value passes that format, so the first validate afterwards passes
- [ ] For every variable, guessed from its name
- [ ] Never; formats must be written by hand
- [ ] Only for variables marked `secret = true`
> Explanation: every field is a guess to review before committing. Formats it left out are named in the output.
> Hook: See https://docs.evnx.dev/cli/commands/spec for spec init.
> Topics: evnx, contract

## [Master] evnx-m24
A script runs `TOKEN=$(evnx get API_TOKEN)`. `API_TOKEN` looks like a secret. What happens?
- [x] evnx refuses with exit 4 unless `--reveal` is given, also when the output is piped
- [ ] It prints the value, because the output is not a terminal
- [ ] It prints `***`
- [ ] It exits 1 because the name is not found
> Explanation: `get` prints a secret-looking value only on request. A name not in the file is exit 1; a missing file is exit 2.
> Hook: See https://docs.evnx.dev/cli/commands/set for set and get.
> Topics: evnx, get

## [Master] evnx-m25
`evnx backup` can get its passphrase from `--key-file`, `EVNX_PASSWORD` or a prompt. Both a key file and `EVNX_PASSWORD` are set. Which is used?
- [x] The key file, with a warning that both were set
- [ ] `EVNX_PASSWORD`
- [ ] Neither: evnx stops with exit 2
- [ ] Both, combined into one key
> Explanation: the order is `--key-file`, then `EVNX_PASSWORD`, then a prompt. A new backup needs a passphrase of at least 8 characters.
> Hook: See https://docs.evnx.dev/cli/commands/backup for backup and restore.
> Topics: evnx, backup

## [Master] evnx-m26
What does `evnx backup --keep 0` change?
- [x] The backup overwrites the previous one instead of rotating older copies to `.1`, `.2`…
- [ ] It keeps no backup at all and only verifies
- [ ] It keeps backups forever
- [ ] It deletes every existing backup first
> Explanation: by default each backup shifts the previous ones to numbered files, up to `--keep` (3, or `[backup] keep`). `--keep 0` overwrites.
> Hook: See https://docs.evnx.dev/cli/commands/backup for rotation.
> Topics: evnx, backup

## [Master] evnx-m27
`evnx run` masks secret values as `***` in CI logs. Which leak does masking NOT prevent?
- [x] A command that prints a secret after base64-encoding it
- [ ] A command that prints the secret value as it is
- [ ] A secret printed to stderr
- [ ] A secret printed in a CI log rather than a terminal
> Explanation: masking matches values the classifier calls secret. It prevents accidents, not exfiltration: transformed values, files the command writes and programs that log their own environment are not covered.
> Hook: See https://docs.evnx.dev/cli/commands/run for what masking covers.
> Topics: evnx, run

## [Master] evnx-m28
Which of these does the evnx cloud server receive in the clear?
- [x] The variable names (keys), so a listing can show what a vault holds
- [ ] The values, encrypted with a key the server also stores
- [ ] Your master password, hashed
- [ ] Nothing at all, not even names
> Explanation: values are encrypted with AES-256-GCM before upload, and the password is proved with an SRP-6a verifier. Key names travel in the clear by design, so a sensitive name should not be used as a name.
> Hook: See https://github.com/urwithajit9/evnx/blob/main/README.md#what-the-server-can-and-cannot-see for what the server can see.
> Topics: evnx, cloud

## [Master] evnx-m29
You lose the master password of your evnx cloud account. What can support do?
- [x] Nothing can recover it: the server holds only ciphertext, so there is no password reset
- [ ] Send a reset link by email
- [ ] Decrypt your vaults with the server's copy of your key
- [ ] Restore access after verifying your identity
> Explanation: with end-to-end encryption nobody, including the operator, can decrypt without the password. Enable a second factor and keep your recovery codes.
> Hook: See https://github.com/urwithajit9/evnx/blob/main/README.md#what-the-server-can-and-cannot-see for passwords and recovery.
> Topics: evnx, cloud

## [Master] evnx-m30
Two cloud versions differ only in the value of `DATABASE_URL`. What does `evnx cloud diff` say?
- [x] That the keys are the same but the contents differ; it cannot show what the value changed to
- [ ] The old and new values side by side
- [ ] That nothing changed
- [ ] It refuses to compare versions with the same keys
> Explanation: the server sees key names and ciphertext only, so diff compares names and reports "same keys, different contents" rather than claiming nothing changed.
> Hook: See https://github.com/urwithajit9/evnx/blob/main/README.md#versioning-and-rollback for versions and diff.
> Topics: evnx, cloud
