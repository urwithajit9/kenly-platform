<!-- Kenly seed quiz: evnx CLI. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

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
