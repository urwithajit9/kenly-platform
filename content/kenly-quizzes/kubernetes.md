<!-- Kenly seed quiz: Kubernetes. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] k8s-b01
What is the smallest deployable unit of compute in Kubernetes?
- [ ] Container
- [x] Pod
- [ ] Node
- [ ] Deployment
> Explanation: A Pod wraps one or more containers that share network and storage and are scheduled together.
> Topics: kubernetes, pods

## [Beginner] k8s-b02
Which command lists the pods in the current namespace?
- [x] kubectl get pods
- [ ] kubectl list pods
- [ ] kubectl show pods
- [ ] kubectl pods
> Explanation: kubectl get lists resources of a type, and -A lists them across all namespaces.
> Topics: kubernetes, kubectl, pods

## [Beginner] k8s-b03
Which object keeps a desired number of identical pod replicas running and supports rolling updates?
- [ ] Pod
- [ ] Service
- [x] Deployment
- [ ] ConfigMap
> Explanation: A Deployment manages ReplicaSets to keep replicas running and roll out new versions.
> Topics: kubernetes, deployments

## [Beginner] k8s-b04
What does a Service provide for a set of pods?
- [x] A stable virtual IP and DNS name that load-balances to matching pods
- [ ] Persistent storage for the pods
- [ ] Automatic scaling of the pods
- [ ] A container image registry
> Explanation: Pods come and go with changing IPs, so a Service selects them by labels and gives clients a stable endpoint.
> Topics: kubernetes, services

## [Beginner] k8s-b05
Which command applies the configuration in `app.yaml` to the cluster, creating or updating resources?
- [ ] kubectl run -f app.yaml
- [x] kubectl apply -f app.yaml
- [ ] kubectl start -f app.yaml
- [ ] kubectl deploy app.yaml
> Explanation: kubectl apply is the declarative way to create or update resources from manifests.
> Topics: kubernetes, kubectl

## [Beginner] k8s-b06
Which object is meant for storing non-confidential configuration data as key-value pairs?
- [ ] Secret
- [x] ConfigMap
- [ ] PersistentVolume
- [ ] Namespace
> Explanation: ConfigMaps hold non-sensitive configuration, while Secrets are intended for sensitive data.
> Topics: kubernetes, configmaps

## [Beginner] k8s-b07
How are the values in a Kubernetes Secret stored in its `data` field by default?
- [ ] Encrypted with AES by default
- [x] Base64-encoded, which is not encryption
- [ ] Hashed with SHA-256
- [ ] As plain text in a ConfigMap
> Explanation: Base64 is only an encoding, so enable encryption at rest and restrict access with RBAC.
> Topics: kubernetes, secrets, security

## [Beginner] k8s-b08
Which command shows the logs of a pod named `web`?
- [ ] kubectl describe web
- [ ] kubectl get logs web
- [x] kubectl logs web
- [ ] kubectl events web
> Explanation: kubectl logs prints container output, with -c to choose a container and -f to follow.
> Topics: kubernetes, kubectl, troubleshooting

## [Beginner] k8s-b09
What is the purpose of a Namespace?
- [ ] To give each pod its own network stack
- [x] To divide cluster resources into logically isolated groups of names
- [ ] To store container images
- [ ] To assign nodes to availability zones
> Explanation: Namespaces scope names and are used with RBAC and quotas to separate teams or environments.
> Topics: kubernetes, namespaces

## [Beginner] k8s-b10
Which command changes the number of replicas of the Deployment `web` to 5?
- [x] kubectl scale deployment web --replicas=5
- [ ] kubectl resize deployment web 5
- [ ] kubectl set replicas web 5
- [ ] kubectl autoscale web --count=5
> Explanation: kubectl scale sets the replica count, while kubectl autoscale creates a HorizontalPodAutoscaler.
> Topics: kubernetes, deployments, kubectl

## [Beginner] k8s-b11
Which component on each worker node starts and monitors the pod containers assigned to that node?
- [ ] kube-scheduler
- [ ] kube-apiserver
- [x] kubelet
- [ ] etcd
> Explanation: The kubelet talks to the container runtime to run the pods the scheduler assigned to its node.
> Topics: kubernetes, architecture

## [Beginner] k8s-b12
Which object manages external HTTP/HTTPS routing to Services based on hostnames and paths?
- [ ] NodePort
- [x] Ingress
- [ ] Endpoint
- [ ] ConfigMap
> Explanation: An Ingress defines HTTP routing rules, which an ingress controller implements.
> Topics: kubernetes, ingress, networking

## [Expert] k8s-e01
What happens when a liveness probe repeatedly fails beyond its failureThreshold?
- [x] The kubelet restarts the container
- [ ] The pod is removed from Service endpoints but keeps running
- [ ] The node is marked NotReady
- [ ] The Deployment is rolled back
> Explanation: Liveness failures trigger restarts, while readiness failures only remove the pod from Service endpoints.
> Topics: kubernetes, probes

## [Expert] k8s-e02
What is the effect of a failing readiness probe?
- [ ] The container is restarted
- [x] The pod is removed from Service endpoints until it passes again
- [ ] The pod is evicted from the node
- [ ] The image is pulled again
> Explanation: Readiness controls whether a pod receives traffic, not whether it is restarted.
> Topics: kubernetes, probes, services

## [Expert] k8s-e03
What is the difference between resource `requests` and `limits` for a container?
- [ ] Requests are enforced at run time, limits are used only for scheduling
- [x] Requests are used for scheduling and guaranteed capacity, limits cap what the container may use
- [ ] They are synonyms
- [ ] Limits apply only to CPU and requests only to memory
> Explanation: The scheduler places pods by requests, and the kubelet and kernel enforce limits.
> Topics: kubernetes, resources

## [Expert] k8s-e04
What happens when a container exceeds its memory limit?
- [ ] It is throttled until usage drops
- [x] It is OOM-killed and shows reason OOMKilled
- [ ] Its limit is automatically raised
- [ ] Its pod is moved to another node
> Explanation: Memory is not compressible, so exceeding the limit kills the process, while CPU over the limit is throttled.
> Topics: kubernetes, resources, troubleshooting

## [Expert] k8s-e05
Which Service type exposes the Service on a static port on every node's IP?
- [ ] ClusterIP
- [x] NodePort
- [ ] ExternalName
- [ ] Headless
> Explanation: NodePort allocates a port (by default 30000-32767) on every node that forwards to the Service.
> Topics: kubernetes, services, networking

## [Expert] k8s-e06
Which command rolls the Deployment `web` back to its previous revision?
- [ ] kubectl rollback deployment web
- [x] kubectl rollout undo deployment/web
- [ ] kubectl apply --previous deployment/web
- [ ] kubectl revert web
> Explanation: kubectl rollout undo restores the prior ReplicaSet template, and --to-revision picks a specific one.
> Topics: kubernetes, deployments, kubectl

## [Expert] k8s-e07
Which workload type is designed for apps needing stable network identities and per-pod persistent storage, such as databases?
- [ ] Deployment
- [ ] DaemonSet
- [x] StatefulSet
- [ ] ReplicaSet
> Explanation: StatefulSets give pods ordinal names like db-0 and per-pod PersistentVolumeClaims from volumeClaimTemplates.
> Topics: kubernetes, statefulsets

## [Expert] k8s-e08
Which workload ensures one copy of a pod runs on every (or every selected) node, for example a log collector?
- [x] DaemonSet
- [ ] StatefulSet
- [ ] Job
- [ ] ReplicaSet
> Explanation: A DaemonSet schedules a pod onto each eligible node, including nodes added later.
> Topics: kubernetes, scheduling

## [Expert] k8s-e09
A pod is stuck in `Pending`; which command is the best first step to find out why?
- [ ] kubectl logs <pod>
- [x] kubectl describe pod <pod>
- [ ] kubectl exec -it <pod> -- sh
- [ ] kubectl rollout status <pod>
> Explanation: A Pending pod has no running containers, so its Events (such as FailedScheduling) in describe explain the cause.
> Topics: kubernetes, troubleshooting, kubectl

## [Expert] k8s-e10
What does the HorizontalPodAutoscaler (autoscaling/v2) adjust?
- [ ] The CPU and memory requests of each pod
- [x] The number of replicas of a scalable workload based on metrics
- [ ] The number of nodes in the cluster
- [ ] The size of PersistentVolumes
> Explanation: HPA scales replicas, while the Vertical Pod Autoscaler adjusts requests and a cluster autoscaler adjusts nodes.
> Topics: kubernetes, hpa, resources

## [Expert] k8s-e11
Which RBAC objects grant permissions only within a single namespace?
- [ ] ClusterRole and ClusterRoleBinding
- [x] Role and RoleBinding
- [ ] ServiceAccount and Secret
- [ ] NetworkPolicy and Ingress
> Explanation: Roles are namespaced, while ClusterRoles are cluster-wide, though a RoleBinding can also reference a ClusterRole within its namespace.
> Topics: kubernetes, rbac, security

## [Expert] k8s-e12
What is the DNS name of the Service `api` in namespace `shop` with the default cluster domain?
- [ ] api.shop.cluster.local
- [x] api.shop.svc.cluster.local
- [ ] shop.api.svc.cluster.local
- [ ] api.svc.shop.local
> Explanation: Service records follow <service>.<namespace>.svc.<cluster-domain>.
> Topics: kubernetes, networking, services

## [Expert] k8s-e13
Which command lets you reach port 8080 of the pod `web` on your local machine at localhost:8080 for debugging?
- [x] kubectl port-forward pod/web 8080:8080
- [ ] kubectl expose pod web --local 8080
- [ ] kubectl proxy pod/web 8080
- [ ] kubectl tunnel web 8080
> Explanation: port-forward tunnels a local port through the API server to the pod.
> Topics: kubernetes, kubectl, troubleshooting

## [Expert] k8s-e14
What does a node taint with effect `NoSchedule` do?
- [ ] Evicts all running pods from the node
- [x] Prevents new pods from being scheduled there unless they tolerate the taint
- [ ] Forces matching pods to run only on that node
- [ ] Marks the node for deletion
> Explanation: Taints repel pods without a matching toleration, and NoExecute also evicts existing non-tolerating pods.
> Topics: kubernetes, scheduling

## [Expert] k8s-e15
What does the pod status `CrashLoopBackOff` mean?
- [ ] The image cannot be pulled
- [ ] The pod cannot be scheduled onto any node
- [x] A container keeps exiting and the kubelet is waiting an increasing delay before restarting it
- [ ] The pod is being terminated
> Explanation: Use kubectl logs --previous and describe to see why the container keeps exiting.
> Topics: kubernetes, troubleshooting, pods

## [Master] k8s-m01
A pod has containers whose requests equal their limits for both CPU and memory; which QoS class does it get?
- [x] Guaranteed
- [ ] Burstable
- [ ] BestEffort
- [ ] Critical
> Explanation: Every container must have equal CPU and memory requests and limits for Guaranteed, which is evicted last under node pressure.
> Topics: kubernetes, resources, scheduling

## [Master] k8s-m02
Which Deployment rolling update settings guarantee that no old pod is removed before a new pod is ready, with at most one extra pod?
- [ ] maxSurge: 0, maxUnavailable: 1
- [x] maxSurge: 1, maxUnavailable: 0
- [ ] maxSurge: 0, maxUnavailable: 0
- [ ] maxSurge: 100%, maxUnavailable: 100%
> Explanation: maxUnavailable 0 keeps full capacity, and maxSurge 1 allows one new pod at a time; both cannot be 0.
> Topics: kubernetes, deployments

## [Master] k8s-m03
What is a headless Service (`clusterIP: None`) used for?
- [ ] Exposing a Service without any selector to the internet
- [x] Returning the individual pod IPs from DNS instead of a single virtual IP
- [ ] Load-balancing at layer 7
- [ ] Disabling DNS for the Service
> Explanation: Headless Services give StatefulSet pods stable DNS names like db-0.db.ns.svc.cluster.local.
> Topics: kubernetes, services, statefulsets

## [Master] k8s-m04
Which probe type should you use so that slow-starting containers are not killed by the liveness probe before they finish initialising?
- [ ] A readiness probe with a long timeout
- [x] A startup probe, which disables liveness and readiness checks until it succeeds
- [ ] An exec probe with initialDelaySeconds 0
- [ ] A preStop hook
> Explanation: Liveness and readiness checks only begin after the startup probe succeeds, avoiding premature restarts.
> Topics: kubernetes, probes

## [Master] k8s-m05
How does a pod's CPU limit typically manifest when the container tries to exceed it?
- [ ] The container is killed with exit code 137
- [x] The container is throttled by the CFS quota, which can increase latency
- [ ] The pod is evicted
- [ ] The kubelet raises the limit
> Explanation: CPU is compressible, so the kernel throttles rather than kills, and throttling metrics reveal it.
> Topics: kubernetes, resources, troubleshooting

## [Master] k8s-m06
In a cluster without any NetworkPolicy objects, what is the default pod-to-pod traffic behaviour?
- [ ] All traffic between namespaces is denied
- [x] All pods can communicate with all other pods
- [ ] Only pods in the same namespace can communicate
- [ ] Only traffic through Services is allowed
> Explanation: Pods are non-isolated until a NetworkPolicy selects them, and enforcement requires a CNI plugin that supports it.
> Topics: kubernetes, networking, security

## [Master] k8s-m07
A NetworkPolicy selects pods with `app: db` and lists only `Ingress` in policyTypes with an empty `ingress` list; what is the result?
- [ ] All ingress to the db pods is allowed
- [x] All ingress traffic to the db pods is denied, while egress is unaffected
- [ ] All ingress and egress for the db pods is denied
- [ ] The policy is invalid and rejected
> Explanation: Selecting pods for Ingress with no allow rules isolates them for ingress, and egress isolation needs Egress in policyTypes.
> Topics: kubernetes, networking, security

## [Master] k8s-m08
Which data store does the Kubernetes control plane use to persist all cluster state?
- [ ] PostgreSQL
- [ ] Redis
- [x] etcd
- [ ] ZooKeeper
> Explanation: The kube-apiserver is the only component that talks directly to etcd, a consistent key-value store.
> Topics: kubernetes, architecture

## [Master] k8s-m09
In what order are the containers of a pod with two regular init containers started?
- [ ] All init and app containers start in parallel
- [x] Init containers run sequentially, each to successful completion, before the app containers start
- [ ] App containers start first, then init containers
- [ ] Init containers run in parallel and app containers wait for any one to finish
> Explanation: If an init container fails, the kubelet restarts it according to the pod's restartPolicy before continuing.
> Topics: kubernetes, pods

## [Master] k8s-m10
How are native sidecar containers declared in current Kubernetes versions?
- [ ] As a regular container with the annotation sidecar: "true"
- [x] As an init container with restartPolicy: Always
- [ ] As an ephemeral container
- [ ] In a separate Sidecar object
> Explanation: Such init containers start before app containers, keep running alongside them and are stopped after them.
> Topics: kubernetes, pods

## [Master] k8s-m11
Which command checks whether the user `alice` is allowed to create Deployments in namespace `dev`?
- [ ] kubectl get rolebindings --user=alice
- [x] kubectl auth can-i create deployments -n dev --as alice
- [ ] kubectl describe user alice
- [ ] kubectl rbac check alice
> Explanation: kubectl auth can-i evaluates RBAC for a verb and resource, and --as impersonates another user.
> Topics: kubernetes, rbac, kubectl

## [Master] k8s-m12
What does a PodDisruptionBudget limit?
- [ ] Pod restarts caused by liveness probe failures
- [x] Voluntary disruptions such as node drains, keeping a minimum number of pods available
- [ ] Involuntary disruptions such as node hardware failure
- [ ] The CPU usage of pods during rollouts
> Explanation: PDBs are honoured by the eviction API used by kubectl drain, but cannot prevent involuntary failures.
> Topics: kubernetes, scheduling

## [Master] k8s-m13
A pod shows `ImagePullBackOff`; which cause is ruled out by this status alone?
- [ ] A misspelled image tag
- [ ] Missing imagePullSecrets for a private registry
- [ ] Registry rate limiting
- [x] The application crashing on startup
> Explanation: ImagePullBackOff means the image could not be pulled, so the container never started and could not crash.
> Topics: kubernetes, troubleshooting

## [Master] k8s-m14
When you update a ConfigMap that a running pod consumes through environment variables, what happens?
- [ ] The env vars update within about a minute
- [x] The env vars do not change until the pod is restarted or recreated
- [ ] The pod is restarted automatically
- [ ] The update is rejected while the pod is running
> Explanation: Environment variables are set at container start, while ConfigMaps mounted as volumes (not via subPath) are eventually refreshed.
> Topics: kubernetes, configmaps

## [Master] k8s-m15
In what order does the scheduler process a pending pod when choosing a node?
- [ ] Score nodes, then bind to the highest, then filter
- [x] Filter out infeasible nodes, score the remaining ones, then bind the pod to the best node
- [ ] Pick a random node and retry on failure
- [ ] Ask each kubelet to accept or reject the pod
> Explanation: Filtering applies constraints such as resources, taints and affinity, then scoring ranks feasible nodes.
> Topics: kubernetes, scheduling, architecture

## [Master] k8s-m16
How is pod deletion handled by default when you run `kubectl delete pod web`?
- [ ] The containers receive SIGKILL immediately
- [x] preStop hooks run and SIGTERM is sent, then SIGKILL after terminationGracePeriodSeconds (default 30)
- [ ] The pod is paused and its state saved to etcd
- [ ] The kubelet waits for all client connections to close with no time limit
> Explanation: The grace period covers the preStop hook and the SIGTERM handling, and the pod is removed from endpoints in parallel.
> Topics: kubernetes, pods

## [Master] k8s-m17
Pods of a StatefulSet with the default `podManagementPolicy: OrderedReady` are scaled from 0 to 3; how are they created?
- [ ] All three at once in parallel
- [x] One at a time in order 0, 1, 2, each waiting until the previous is Running and Ready
- [ ] In reverse order 2, 1, 0
- [ ] In random order
> Explanation: OrderedReady creates pods sequentially and deletes them in reverse order, while Parallel removes that ordering.
> Topics: kubernetes, statefulsets

## [Master] k8s-m18
A Service exists, but `kubectl get endpointslices -l kubernetes.io/service-name=web` shows no endpoints; what is the most likely cause?
- [ ] The cluster DNS is down
- [x] The Service selector does not match the pod labels, or matching pods are not Ready
- [ ] The Service type should be LoadBalancer
- [ ] kube-proxy needs more memory
> Explanation: Endpoints are built from Ready pods matching the selector, so compare selector and labels with kubectl get pods --show-labels.
> Topics: kubernetes, services, troubleshooting
