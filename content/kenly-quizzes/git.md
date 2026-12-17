<!-- Kenly seed quiz: Git. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] git-b01
Which command creates a new, empty Git repository in the current folder?
- [x] git init
- [ ] git start
- [ ] git clone
- [ ] git new
> Explanation: git init creates the .git directory; git clone copies an existing repository.
> Topics: git, basics

## [Beginner] git-b02
What does `git status` show?
- [ ] The commit history
- [x] Which files are staged, modified or untracked
- [ ] The remote URLs
- [ ] The current user's settings
> Explanation: status compares the working tree, the index and HEAD.
> Topics: git, basics

## [Beginner] git-b03
Which command stages a file for the next commit?
- [ ] git commit file.txt
- [x] git add file.txt
- [ ] git push file.txt
- [ ] git stage --all
> Explanation: git add copies the current content of the file into the index.
> Topics: git, staging

## [Beginner] git-b04
What does `git clone <url>` do?
- [x] Copies a remote repository, including its history, to a new local folder
- [ ] Copies only the latest files, without history
- [ ] Creates a new branch on the remote
- [ ] Uploads your folder to the URL
> Explanation: clone downloads all objects and sets up origin to point at the URL.
> Topics: git, remotes

## [Beginner] git-b05
Which file lists paths Git should not track?
- [ ] .gitconfig
- [ ] .gitkeep
- [x] .gitignore
- [ ] .gitattributes
> Explanation: .gitignore patterns stop untracked files from being added by accident.
> Topics: git, basics

## [Beginner] git-b06
Which command shows the commit history of the current branch?
- [x] git log
- [ ] git history
- [ ] git show-all
- [ ] git diff
> Explanation: git log lists commits reachable from HEAD, newest first.
> Topics: git, history

## [Beginner] git-b07
Which command uploads your local commits to a remote branch?
- [ ] git pull
- [ ] git fetch
- [x] git push
- [ ] git upload
> Explanation: push sends commits the remote does not have and updates its branch.
> Topics: git, remotes

## [Beginner] git-b08
What does `git pull` do by default?
- [ ] Only downloads new commits without changing your branch
- [x] Fetches from the remote and integrates the changes into your current branch
- [ ] Deletes local changes and copies the remote
- [ ] Pushes and then fetches
> Explanation: pull is fetch followed by a merge (or a rebase, if configured).
> Topics: git, remotes

## [Beginner] git-b09
Which command creates a new branch called `feature` and switches to it?
- [x] git switch -c feature
- [ ] git branch --go feature
- [ ] git checkout feature --new
- [ ] git new-branch feature
> Explanation: git switch -c (or git checkout -b) creates the branch and moves HEAD to it.
> Topics: git, branches

## [Beginner] git-b10
What is a commit in Git?
- [ ] A copy of only the files that changed
- [x] A snapshot of the project with a message, author and parent commits
- [ ] A connection to the remote server
- [ ] A list of staged files waiting to be saved
> Explanation: each commit points to a full tree snapshot plus metadata and its parents.
> Topics: git, basics

## [Beginner] git-b11
Which command shows unstaged changes in your working tree?
- [x] git diff
- [ ] git diff --staged
- [ ] git show
- [ ] git log -p
> Explanation: plain git diff compares the working tree with the index; --staged compares the index with HEAD.
> Topics: git, staging

## [Beginner] git-b12
What is `origin` in a cloned repository?
- [ ] The first commit in the history
- [ ] The main branch
- [x] The default name of the remote you cloned from
- [ ] The local copy of the repository
> Explanation: clone names the source remote origin unless you choose another name.
> Topics: git, remotes

## [Expert] git-e01
What is the main difference between `git merge` and `git rebase` when updating a feature branch?
- [x] Rebase replays your commits on top of the target, rewriting them; merge keeps them and adds a merge commit
- [ ] Merge rewrites history; rebase never changes commits
- [ ] Rebase only works on the main branch
- [ ] They produce identical history
> Explanation: rebasing creates new commits with new hashes; merging preserves the originals.
> Topics: git, history

## [Expert] git-e02
You committed to the wrong branch and have not pushed. Which keeps the changes but moves the branch back one commit?
- [ ] git revert HEAD
- [x] git reset --soft HEAD~1
- [ ] git reset --hard HEAD~1
- [ ] git checkout HEAD~1
> Explanation: --soft moves the branch pointer and leaves the changes staged; --hard would discard them.
> Topics: git, undo

## [Expert] git-e03
Why is `git revert` preferred over `git reset` for undoing a commit that is already on a shared branch?
- [ ] revert is faster
- [x] revert adds a new commit that undoes the change, so others' history is not rewritten
- [ ] reset cannot undo commits
- [ ] revert deletes the commit from the remote
> Explanation: rewriting published history forces everyone else to recover their branches.
> Topics: git, undo

## [Expert] git-e04
What does `git stash` do?
- [x] Saves uncommitted changes and restores a clean working tree
- [ ] Deletes all untracked files
- [ ] Creates a hidden branch on the remote
- [ ] Commits changes without a message
> Explanation: git stash pop or apply brings the saved changes back later.
> Topics: git, workflow

## [Expert] git-e05
What does `git fetch` change in your repository?
- [ ] Your current branch and working tree
- [x] Only remote-tracking branches such as origin/main
- [ ] Nothing at all
- [ ] The remote repository
> Explanation: fetch downloads objects and updates remote-tracking refs; it never touches your work.
> Topics: git, remotes

## [Expert] git-e06
What is a "detached HEAD"?
- [ ] A corrupted repository
- [x] HEAD points directly at a commit instead of a branch
- [ ] A branch with no remote
- [ ] A commit with two parents
> Explanation: new commits made there belong to no branch until you create one.
> Topics: git, branches

## [Expert] git-e07
Which command applies one specific commit from another branch onto the current branch?
- [ ] git merge <commit>
- [x] git cherry-pick <commit>
- [ ] git apply <commit>
- [ ] git rebase --onto <commit>
> Explanation: cherry-pick creates a new commit with the same changes.
> Topics: git, history

## [Expert] git-e08
A file is already tracked. You add it to .gitignore. What happens?
- [ ] Git deletes it from the repository
- [x] Git keeps tracking it until you run git rm --cached on it
- [ ] Git stops tracking it automatically
- [ ] The commit fails
> Explanation: .gitignore only affects untracked files.
> Topics: git, basics

## [Expert] git-e09
What does `git push --force-with-lease` protect against compared with `--force`?
- [x] Overwriting commits on the remote that you have not seen yet
- [ ] Pushing to the wrong remote
- [ ] Pushing without a commit message
- [ ] Pushing large files
> Explanation: it refuses if the remote branch moved since your last fetch.
> Topics: git, remotes

## [Expert] git-e10
What is a fast-forward merge?
- [ ] A merge that skips conflict checks
- [x] Moving the branch pointer forward because the target already contains its history
- [ ] A merge done with --squash
- [ ] A merge that runs hooks faster
> Explanation: no merge commit is needed when one branch is an ancestor of the other.
> Topics: git, branches

## [Expert] git-e11
Which command shows who last changed each line of a file?
- [ ] git log --lines
- [ ] git who
- [x] git blame
- [ ] git annotate --author
> Explanation: blame prints the commit, author and date for every line.
> Topics: git, history

## [Expert] git-e12
What does `git commit --amend` do?
- [x] Replaces the last commit with a new one that includes staged changes or a new message
- [ ] Adds a new commit after the last one
- [ ] Edits any commit in the history
- [ ] Reverts the last commit
> Explanation: amend creates a new commit, so avoid it on commits others already have.
> Topics: git, undo

## [Expert] git-e13
What does a squash merge do?
- [ ] Deletes the feature branch's commits from the remote
- [x] Combines all changes from a branch into a single new commit on the target
- [ ] Merges without checking for conflicts
- [ ] Keeps every commit and adds a merge commit
> Explanation: the target gets one commit; the branch's individual commits are not part of its history.
> Topics: git, branches

## [Expert] git-e14
Where is per-repository configuration stored?
- [ ] ~/.gitconfig
- [x] .git/config
- [ ] /etc/gitconfig
- [ ] .gitattributes
> Explanation: ~/.gitconfig is per user and /etc/gitconfig is system-wide.
> Topics: git, config

## [Expert] git-e15
What does `git restore --staged file.txt` do?
- [ ] Deletes file.txt
- [x] Removes file.txt from the index but keeps your changes in the working tree
- [ ] Restores file.txt from the last commit, discarding changes
- [ ] Stages file.txt
> Explanation: it unstages; git restore without --staged would discard working-tree changes.
> Topics: git, staging

## [Master] git-m01
You ran `git reset --hard` and lost a commit. Where can you most likely find it?
- [x] git reflog
- [ ] git stash list
- [ ] The remote's history
- [ ] It is gone permanently
> Explanation: the reflog records where HEAD has been, so the commit can be recovered until it expires.
> Topics: git, undo

## [Master] git-m02
What does `git bisect` help you do?
- [ ] Split a large commit into two
- [x] Binary-search the history to find the commit that introduced a bug
- [ ] Divide a repository into submodules
- [ ] Compare two branches line by line
> Explanation: you mark commits good or bad and Git halves the range each step.
> Topics: git, debugging

## [Master] git-m03
What are the four object types Git stores?
- [x] blob, tree, commit, tag
- [ ] file, folder, commit, branch
- [ ] blob, branch, ref, tag
- [ ] diff, tree, commit, stash
> Explanation: branches are refs (pointers), not objects.
> Topics: git, internals

## [Master] git-m04
What is a branch in Git, internally?
- [ ] A copy of all files
- [ ] A separate database
- [x] A movable reference to a commit
- [ ] A list of diffs
> Explanation: a branch is a small ref file (or packed ref) holding a commit hash.
> Topics: git, internals

## [Master] git-m05
What does `git rebase -i HEAD~5` let you do?
- [x] Reorder, squash, edit or drop the last five commits
- [ ] Rebase onto five branches at once
- [ ] Show the last five commits interactively without changing them
- [ ] Revert the last five commits
> Explanation: interactive rebase rewrites those commits according to the todo list you edit.
> Topics: git, history

## [Master] git-m06
What does `git rerere` do when enabled?
- [ ] Retries failed pushes
- [x] Records how you resolved a conflict and reuses it when the same conflict appears again
- [ ] Rewrites commit authors
- [ ] Removes unreachable objects
> Explanation: "reuse recorded resolution" helps during repeated rebases.
> Topics: git, workflow

## [Master] git-m07
What is a three-way merge based on?
- [ ] The two branch tips only
- [x] The two branch tips and their merge base (common ancestor)
- [ ] The last three commits on each branch
- [ ] The remote, local and staged versions
> Explanation: comparing each side with the merge base tells Git which side changed a line.
> Topics: git, internals

## [Master] git-m08
What does `git worktree add ../hotfix main` do?
- [x] Checks out main into a second working folder that shares the same repository
- [ ] Clones the repository again into ../hotfix
- [ ] Creates a branch named hotfix
- [ ] Moves the current working tree
> Explanation: worktrees let you work on several branches at once without stashing.
> Topics: git, workflow

## [Master] git-m09
Which statement about signed commits is true?
- [ ] Signing hides the commit contents
- [x] A signature lets others verify the commit was made by the key's owner and not changed since
- [ ] Signing is required to push to GitHub
- [ ] Signing changes the commit hash of every parent commit
> Explanation: GPG or SSH signatures prove authorship and integrity of that commit.
> Topics: git, security

## [Master] git-m10
A secret was committed and pushed. What is the correct first step?
- [ ] Delete the file in a new commit
- [ ] Run git revert
- [x] Revoke or rotate the secret, then rewrite history if needed
- [ ] Make the repository private
> Explanation: anyone may already have copied it; removing it from history does not make it safe again.
> Topics: git, security, secrets

## [Master] git-m11
What does `git gc` do?
- [ ] Deletes branches that were merged
- [x] Packs objects and removes unreachable ones that have expired
- [ ] Garbage-collects the remote
- [ ] Clears the reflog immediately
> Explanation: it compresses loose objects into packfiles and prunes old unreachable objects.
> Topics: git, internals

## [Master] git-m12
What is `git submodule` used for?
- [ ] Splitting a repository into branches
- [x] Embedding another repository at a fixed commit inside your repository
- [ ] Mirroring a repository to a second remote
- [ ] Storing large files outside Git
> Explanation: the parent records the submodule's URL and the exact commit it uses.
> Topics: git, workflow

## [Master] git-m13
What problem does Git LFS solve?
- [x] Large binary files bloating the repository history
- [ ] Slow merges of text files
- [ ] Missing commit signatures
- [ ] Conflicts in lock files
> Explanation: LFS stores pointers in Git and the file contents on a separate server.
> Topics: git, workflow

## [Master] git-m14
What does `git log --first-parent main` show?
- [ ] Only the first commit
- [x] The history followed only through each merge's first parent, as main saw it
- [ ] Commits authored by the first contributor
- [ ] The merge base of main and HEAD
> Explanation: it hides the individual commits brought in by merged branches.
> Topics: git, history

## [Master] git-m15
After `git commit --amend` on a pushed commit, what must happen for the remote to accept it?
- [ ] Nothing; a normal push works
- [x] A force push, because the branch no longer contains the old commit
- [ ] A git pull first, which keeps both versions safely
- [ ] A new branch must be created
> Explanation: amending rewrites the commit; a normal push is rejected as non-fast-forward.
> Topics: git, remotes

## [Master] git-m16
What does a `pre-commit` hook do?
- [x] Runs a script before a commit is created and can stop the commit
- [ ] Runs on the server before a push is accepted
- [ ] Runs after a commit to send notifications
- [ ] Signs the commit
> Explanation: hooks in .git/hooks run locally; a non-zero exit aborts the commit.
> Topics: git, workflow

## [Master] git-m17
What is the difference between `HEAD~2` and `HEAD^2`?
- [ ] They are the same
- [x] HEAD~2 is the grandparent via first parents; HEAD^2 is the second parent of a merge commit
- [ ] HEAD^2 is two commits ahead
- [ ] HEAD~2 is the second branch
> Explanation: ~ walks first parents; ^n picks the nth parent of one commit.
> Topics: git, internals

## [Master] git-m18
Which command removes untracked files from the working tree?
- [ ] git reset --hard
- [ ] git rm -r .
- [x] git clean -fd
- [ ] git stash drop
> Explanation: reset --hard does not delete untracked files; git clean does (preview with -n first).
> Topics: git, workflow
