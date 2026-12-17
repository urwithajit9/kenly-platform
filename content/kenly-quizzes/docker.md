<!-- Kenly seed quiz: Docker. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] dock-b01
Which command lists running containers?
- [x] docker ps
- [ ] docker images
- [ ] docker list
- [ ] docker run --list
> Explanation: docker ps shows running containers; add -a to include stopped ones.
> Topics: docker, containers

## [Beginner] dock-b02
What is the relationship between a Docker image and a container?
- [ ] An image is a running instance of a container
- [x] A container is a running (or stopped) instance created from an image
- [ ] They are two names for the same thing
- [ ] A container is a compressed archive of several images
> Explanation: An image is a read-only template, and each container adds a writable layer on top of it.
> Topics: docker, images, containers

## [Beginner] dock-b03
What is the default filename Docker looks for when you run `docker build .`?
- [x] Dockerfile
- [ ] docker-compose.yml
- [ ] Containerfile.yaml
- [ ] build.docker
> Explanation: docker build uses a file named Dockerfile in the build context unless -f points to another file.
> Topics: docker, dockerfile

## [Beginner] dock-b04
Which Dockerfile instruction sets the base image for a build stage?
- [ ] BASE
- [ ] IMPORT
- [x] FROM
- [ ] USE
> Explanation: FROM starts a build stage and names the image it builds on.
> Topics: docker, dockerfile

## [Beginner] dock-b05
What does the `-p 8080:80` flag do in `docker run -p 8080:80 nginx`?
- [x] Publishes container port 80 on host port 8080
- [ ] Publishes host port 80 on container port 8080
- [ ] Limits the container to 8080 MB of memory
- [ ] Runs 80 replicas behind port 8080
> Explanation: The format is HOST_PORT:CONTAINER_PORT.
> Topics: docker, networks

## [Beginner] dock-b06
Which command downloads an image from a registry without running it?
- [ ] docker fetch
- [x] docker pull
- [ ] docker get
- [ ] docker load
> Explanation: docker pull downloads an image from a registry; docker load imports an image from a tar archive.
> Topics: docker, registries, images

## [Beginner] dock-b07
What does the `-d` flag do in `docker run -d nginx`?
- [ ] Deletes the container when it exits
- [ ] Enables debug logging
- [x] Runs the container in the background (detached)
- [ ] Downloads the image first
> Explanation: -d detaches the container from your terminal and prints its ID.
> Topics: docker, containers

## [Beginner] dock-b08
What is the recommended way to persist data written by a container, such as a database, beyond the container's lifetime?
- [ ] Write it to the container's writable layer
- [x] Store it in a Docker volume
- [ ] Commit the container to a new image after each write
- [ ] Use the EXPOSE instruction
> Explanation: Volumes are managed by Docker and survive container removal, while the writable layer is deleted with the container.
> Topics: docker, volumes

## [Beginner] dock-b09
Which command shows the logs (stdout/stderr) of a container?
- [x] docker logs
- [ ] docker inspect
- [ ] docker events
- [ ] docker history
> Explanation: docker logs prints the output captured by the container's logging driver; -f follows it.
> Topics: docker, containers

## [Beginner] dock-b10
Which command starts all services defined in a `compose.yaml` file in the background?
- [ ] docker compose run -d
- [ ] docker compose start --all
- [x] docker compose up -d
- [ ] docker compose build -d
> Explanation: docker compose up creates and starts the services, and -d runs them detached.
> Topics: docker, compose

## [Beginner] dock-b11
If you run `docker pull nginx` without a tag, which tag is used?
- [ ] stable
- [x] latest
- [ ] main
- [ ] the newest semantic version
> Explanation: Docker defaults to the latest tag, which is just a name and not guaranteed to be the newest build.
> Topics: docker, images, registries

## [Beginner] dock-b12
Which command opens an interactive shell inside an already running container named `web`?
- [ ] docker run -it web sh
- [ ] docker attach web sh
- [x] docker exec -it web sh
- [ ] docker shell web
> Explanation: docker exec runs a new process in a running container; docker run would create a new container.
> Topics: docker, containers

## [Expert] dock-e01
What is the main difference between `COPY` and `ADD` in a Dockerfile?
- [ ] COPY can fetch remote URLs, ADD cannot
- [x] ADD can also fetch remote URLs and auto-extract local tar archives, COPY only copies files
- [ ] ADD is evaluated at run time, COPY at build time
- [ ] There is no difference; ADD is a deprecated alias
> Explanation: Docker recommends COPY unless you specifically need ADD's URL fetching or tar extraction.
> Topics: docker, dockerfile

## [Expert] dock-e02
In a Dockerfile with `ENTRYPOINT ["python", "app.py"]` and `CMD ["--port", "8000"]`, what runs for `docker run myimg --port 9000`?
- [x] python app.py --port 9000
- [ ] python app.py --port 8000 --port 9000
- [ ] --port 9000
- [ ] python app.py --port 8000
> Explanation: Arguments after the image name replace CMD and are appended to the exec-form ENTRYPOINT.
> Topics: docker, dockerfile

## [Expert] dock-e03
Why should you usually copy dependency manifests (e.g. `package.json`) and install dependencies before `COPY . .`?
- [ ] Because COPY . . cannot run before RUN
- [x] So source-code changes do not invalidate the cached dependency-install layer
- [ ] To make the final image smaller
- [ ] Because package managers require an empty directory
> Explanation: A layer's cache is invalidated when its inputs change, so ordering rarely-changing steps first maximises cache reuse.
> Topics: docker, layers, caching

## [Expert] dock-e04
What is the main benefit of a multi-stage build?
- [ ] Builds run in parallel on several hosts
- [ ] The image can run on multiple CPU architectures
- [x] Build tools stay in earlier stages, and only the needed artifacts are copied into a small final image
- [ ] Each stage becomes a separate container at run time
> Explanation: COPY --from=<stage> lets the final stage take only the outputs it needs.
> Topics: docker, multi-stage, images

## [Expert] dock-e05
What does a `.dockerignore` file do?
- [ ] Lists images that docker image prune must keep
- [x] Excludes files from the build context sent to the builder
- [ ] Lists containers that docker ps should hide
- [ ] Tells Compose which services to skip
> Explanation: Excluding files like .git and node_modules shrinks the context, speeds builds and avoids leaking secrets.
> Topics: docker, dockerfile, caching

## [Expert] dock-e06
On a user-defined bridge network, how can containers reach each other?
- [ ] Only by IP address
- [x] By container name, via Docker's embedded DNS
- [ ] Only through ports published on the host
- [ ] They cannot communicate without --link
> Explanation: User-defined networks provide automatic DNS resolution of container names, unlike the default bridge.
> Topics: docker, networks

## [Expert] dock-e07
What is the key difference between a named volume and a bind mount?
- [ ] Bind mounts are always read-only
- [ ] Named volumes cannot be shared between containers
- [x] Docker manages a named volume's storage location, while a bind mount maps a specific host path
- [ ] Bind mounts survive container removal but named volumes do not
> Explanation: Named volumes live in Docker's storage area, whereas bind mounts expose an exact host directory or file.
> Topics: docker, volumes

## [Expert] dock-e08
In Compose, what does `depends_on` with `condition: service_healthy` do?
- [x] Waits for the dependency's healthcheck to pass before starting the dependent service
- [ ] Restarts the dependent service whenever the dependency becomes unhealthy
- [ ] Only checks that the dependency's container has been created
- [ ] Adds a healthcheck to the dependent service
> Explanation: Without a condition, depends_on only orders container startup and does not wait for readiness.
> Topics: docker, compose

## [Expert] dock-e09
Which Dockerfile instruction makes subsequent instructions and the container's process run as a non-root user?
- [ ] RUNAS
- [x] USER
- [ ] CHOWN
- [ ] SECURITY
> Explanation: USER sets the user (and optionally group) for later RUN, CMD and ENTRYPOINT instructions.
> Topics: docker, security, dockerfile

## [Expert] dock-e10
What does the `EXPOSE 8080` instruction actually do?
- [ ] Publishes port 8080 on the host automatically
- [ ] Opens port 8080 in the host firewall
- [x] Documents the port as metadata; it is published only with -p or -P
- [ ] Restricts the container to listening only on 8080
> Explanation: EXPOSE is informational, though docker run -P publishes all exposed ports to random host ports.
> Topics: docker, dockerfile, networks

## [Expert] dock-e11
What is the difference between `ARG` and `ENV` in a Dockerfile?
- [x] ARG is only available during the build, while ENV persists into the running container
- [ ] ENV is only available during the build, while ARG persists into the running container
- [ ] ARG values are encrypted, ENV values are not
- [ ] They are identical
> Explanation: ARG values can be set with --build-arg and are not present in the container environment unless copied into ENV.
> Topics: docker, dockerfile

## [Expert] dock-e12
Which restart policy restarts a container unless you stopped it explicitly, including after the Docker daemon restarts?
- [ ] no
- [ ] on-failure
- [x] unless-stopped
- [ ] always-once
> Explanation: unless-stopped behaves like always except a manually stopped container stays stopped after a daemon restart.
> Topics: docker, containers

## [Expert] dock-e13
Which command removes all stopped containers, unused networks, dangling images and unused build cache?
- [ ] docker rm --all
- [x] docker system prune
- [ ] docker image prune -a
- [ ] docker clean
> Explanation: docker system prune does this by default; add -a for all unused images and --volumes for volumes.
> Topics: docker, images

## [Expert] dock-e14
How do you tag a local image `app:1.0` so it can be pushed to the registry `registry.example.com` under the repository `team/app`?
- [ ] docker push app:1.0 registry.example.com/team/app
- [x] docker tag app:1.0 registry.example.com/team/app:1.0
- [ ] docker rename app:1.0 registry.example.com/team/app:1.0
- [ ] docker commit app:1.0 registry.example.com/team/app:1.0
> Explanation: The registry host is part of the image reference, so you tag first and then docker push that reference.
> Topics: docker, registries

## [Expert] dock-e15
Which command builds and pushes an image for both linux/amd64 and linux/arm64 in one step?
- [ ] docker build --arch amd64,arm64 --push .
- [x] docker buildx build --platform linux/amd64,linux/arm64 --push .
- [ ] docker manifest build --platform all .
- [ ] docker compose build --multiarch
> Explanation: Buildx with --platform produces a multi-platform image index, which needs a builder and storage that support it.
> Topics: docker, buildkit, registries

## [Master] dock-m01
What is the safest way to use an API token during a BuildKit build without it ending up in any image layer?
- [ ] Pass it with --build-arg and unset it in a later RUN
- [ ] COPY it in, use it, then RUN rm it in a later instruction
- [x] Use RUN --mount=type=secret and pass it with docker build --secret
- [ ] Set it with ENV and override it at run time
> Explanation: Secret mounts are only available for the duration of that RUN and are never written to a layer, while build args and deleted files remain in image history or earlier layers.
> Topics: docker, buildkit, security

## [Master] dock-m02
What does `RUN --mount=type=cache,target=/root/.cache/pip pip install -r requirements.txt` provide?
- [ ] It stores pip's cache inside the final image layer
- [x] A persistent build cache directory reused across builds but not included in the image
- [ ] It skips the RUN step if requirements.txt is unchanged
- [ ] It shares the cache with running containers
> Explanation: Cache mounts persist on the builder between builds, speeding up package installs even when the layer cache is invalidated.
> Topics: docker, buildkit, caching

## [Master] dock-m03
An image's Dockerfile runs `RUN apt-get update` and `RUN apt-get install -y curl` as separate instructions; why can this install stale packages?
- [ ] apt-get update does not work in containers
- [x] The cached apt-get update layer may be reused while the install layer is rebuilt, so the package index is outdated
- [ ] Separate RUN instructions run in different base images
- [ ] BuildKit runs the two steps in reverse order
> Explanation: Combining update and install in one RUN ensures the index is refreshed whenever the install step changes.
> Topics: docker, layers, caching

## [Master] dock-m04
A Dockerfile does `COPY big.tar /tmp/` and then `RUN rm /tmp/big.tar` in the next instruction; what happens to the image size?
- [ ] The file is removed and the image shrinks accordingly
- [x] The file still occupies space in the earlier layer, so the image does not shrink
- [ ] The build fails because COPY'd files are read-only
- [ ] Docker automatically squashes the two layers
> Explanation: Layers are immutable, so a deletion only adds a whiteout in a new layer while the earlier layer keeps the data.
> Topics: docker, layers, images

## [Master] dock-m05
Your container uses `CMD node server.js` (shell form) and takes 10 seconds to stop on `docker stop`; what is the most likely cause?
- [ ] Node.js ignores all signals by design
- [x] The shell runs as PID 1 and does not forward SIGTERM to node, so Docker sends SIGKILL after the timeout
- [ ] docker stop always waits 10 seconds before sending any signal
- [ ] The container's healthcheck is blocking shutdown
> Explanation: Use exec form (CMD ["node", "server.js"]) or an init like --init so the app receives SIGTERM directly.
> Topics: docker, containers, dockerfile

## [Master] dock-m06
Which Linux kernel features do containers primarily rely on for isolation and resource limits?
- [ ] Hypervisor VMs and paravirtualised drivers
- [x] Namespaces for isolation and cgroups for resource limits
- [ ] chroot only
- [ ] SELinux for isolation and swap for resource limits
> Explanation: Namespaces isolate process views such as PIDs, network and mounts, while cgroups limit CPU, memory and I/O.
> Topics: docker, containers, security

## [Master] dock-m07
A container exits with code 137; what is the most likely meaning?
- [ ] The image's entrypoint was not found
- [x] The process was killed with SIGKILL, often by the OOM killer or after a stop timeout
- [ ] The application returned a permission error
- [ ] The container lost network connectivity
> Explanation: Exit codes above 128 mean termination by signal 128+N, and 137 corresponds to signal 9 (SIGKILL).
> Topics: docker, containers

## [Master] dock-m08
A container exits immediately with code 127 right after starting; what does this usually indicate?
- [x] The command to run was not found in the container
- [ ] The container ran out of memory
- [ ] The command was found but is not executable
- [ ] The container was stopped by docker stop
> Explanation: 127 is the shell's "command not found" code, while 126 means found but not executable.
> Topics: docker, containers

## [Master] dock-m09
Why can `-p 8080:80` make a container reachable from outside even when a host firewall like ufw blocks port 8080?
- [ ] Docker disables the host firewall on startup
- [x] Docker inserts its own iptables rules in the nat and DOCKER chains that bypass ufw's INPUT rules
- [ ] Published ports use a kernel bypass that ignores iptables entirely
- [ ] ufw only filters UDP traffic
> Explanation: Traffic to published ports is DNAT'd and passes through FORWARD, so use the DOCKER-USER chain or bind to 127.0.0.1 to restrict it.
> Topics: docker, networks, security

## [Master] dock-m10
Which storage driver is the default and recommended for Docker Engine on modern Linux distributions when not using the containerd image store?
- [ ] aufs
- [ ] devicemapper
- [x] overlay2
- [ ] vfs
> Explanation: overlay2 uses OverlayFS to stack image layers with a writable upper layer, and aufs and devicemapper have been removed.
> Topics: docker, layers

## [Master] dock-m11
Why is pinning a base image as `FROM python:3.12@sha256:<digest>` more reproducible than `FROM python:3.12`?
- [x] A digest identifies immutable content, while a tag can be moved to point to a different image
- [ ] Digests download faster because they skip authentication
- [ ] Tags are deleted after 30 days
- [ ] Digest references disable layer caching
> Explanation: Tags are mutable pointers, so pinning by digest guarantees the same bytes on every build.
> Topics: docker, images, registries

## [Master] dock-m12
What does mounting the host's `/var/run/docker.sock` into a container effectively grant that container?
- [ ] Read-only access to container logs
- [x] Root-equivalent control of the host, since it can start privileged containers via the Docker API
- [ ] Only the ability to list images
- [ ] Nothing, unless the container runs as root
> Explanation: Anyone who can talk to the Docker daemon can mount the host filesystem into a new container, so the socket is effectively root access.
> Topics: docker, security

## [Master] dock-m13
In a multi-stage Dockerfile, which stages does BuildKit build when you run `docker build --target final .`?
- [ ] Every stage in the file, in order
- [x] Only the stages that the target stage depends on, skipping unused ones
- [ ] Only the target stage, ignoring COPY --from references
- [ ] All stages, but in parallel
> Explanation: BuildKit builds a dependency graph from the target and skips stages it does not need, unlike the legacy builder.
> Topics: docker, buildkit, multi-stage

## [Master] dock-m14
What does the `--init` flag on `docker run` do?
- [ ] Re-initialises the image from its base layer
- [x] Runs a tiny init process as PID 1 that forwards signals and reaps zombie processes
- [ ] Runs the image's ENTRYPOINT twice
- [ ] Runs the HEALTHCHECK before starting
> Explanation: Docker's --init uses tini so applications not written to be PID 1 still handle signals and orphaned children correctly.
> Topics: docker, containers

## [Master] dock-m15
Which `docker run` option set drops all Linux capabilities and only adds back the ability to bind ports below 1024?
- [ ] --privileged --cap-drop=NET_BIND_SERVICE
- [x] --cap-drop=ALL --cap-add=NET_BIND_SERVICE
- [ ] --security-opt no-caps --port-low
- [ ] --user root --cap-add=ALL
> Explanation: Dropping all capabilities and adding only what is needed follows least privilege, and --privileged does the opposite.
> Topics: docker, security

## [Master] dock-m16
Why might `docker build --cache-from myrepo/app:latest` still rebuild every layer on a fresh CI runner?
- [ ] --cache-from only works with local images
- [x] The pushed image lacked cache metadata, for example it was not built with BUILDKIT_INLINE_CACHE=1 or a cache export
- [ ] CI runners always disable caching
- [ ] --cache-from requires the same container ID
> Explanation: BuildKit can only reuse a remote image as cache if cache metadata was embedded or exported with --cache-to.
> Topics: docker, buildkit, caching

## [Master] dock-m17
Which statement about Docker Compose's default networking is correct?
- [ ] All services share the host network namespace
- [x] Compose creates one network for the project, and services reach each other by service name
- [ ] Each service gets its own isolated network with no connectivity by default
- [ ] Services can only communicate through published ports
> Explanation: By default Compose creates a project_default network on which each service is discoverable by its service name.
> Topics: docker, compose, networks

## [Master] dock-m18
With user namespace remapping (`userns-remap`) enabled on the daemon, what does root (UID 0) inside a container map to on the host?
- [ ] Host root (UID 0)
- [x] An unprivileged subordinate UID on the host, such as one from the 100000 range
- [ ] The user who ran docker run
- [ ] The nobody user, always UID 65534
> Explanation: userns-remap maps container UIDs to a subordinate range defined in /etc/subuid, reducing the impact of a container breakout.
> Topics: docker, security
