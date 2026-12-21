# Kubernetes Theory

> **Interactive version:** open [linux-academy.html](../linux-academy.html) → Kubernetes → *Theory*. There, every topic links both ways to the related commands, key terms show hover previews, and every question is also a flashcard in **Review** (spaced repetition). Press **⌘K / Ctrl K** to search everything.

---

## Level 0 · Fundamentals

<details>
<summary><b>Module 1: Kubernetes Fundamentals</b>: what it is, why it exists, what it does and doesn't automate</summary>

<dl><dd>
<br>

**Related:** kubectl get nodes · kubectl get pods · kubectl get deploy · kubectl scale · kubectl rollout · kubectl apply · docker build · docker run · docker compose up · [systemd](linux.md#services--processes)

<details>
<summary><b>1.1 What is Kubernetes?</b></summary>

<dl><dd>

**Kubernetes (K8s)** is an open-source **container orchestration platform** used to deploy, manage, scale and maintain containerized applications across a **cluster** of machines.

| Word | Meaning |
|---|---|
| **Open-source** | Its source code is publicly available. |
| **Container** | An isolated environment in which an application runs. |
| **Orchestration** | Coordinating and automating the management of containers. |
| **Platform** | A collection of components and APIs that work together to manage workloads. |

**Example: a cluster is several machines working as one**

```
$ kubectl get nodes
NAME        STATUS   ROLES           AGE   VERSION
cp-01       Ready    control-plane   90d   v1.31.2
worker-01   Ready    <none>          90d   v1.31.2
worker-02   Ready    <none>          90d   v1.31.2
```

Three machines (**nodes**). You don't pick which one runs your FIX gateway: Kubernetes does.

> The important point: Kubernetes manages the **lifecycle of applications**, so you don't have to manage every container by hand.
</dd></dl>
</details>

<details>
<summary><b>1.2 Why does Kubernetes exist?</b></summary>

<dl><dd>

A practical example. Suppose you have a trading platform made of: `Frontend` · `Backend API` · `Redis` · `PostgreSQL` · `FIX Gateway` · `Monitoring`. Initially you deploy them as Docker containers.

**Scenario A: without Kubernetes (manual management)**

```
Your server
 ├─ frontend container
 ├─ backend container
 ├─ redis container
 ├─ postgresql container
 ├─ fix-gateway container
 └─ monitoring container
```

**You** start, monitor, restart, scale and update every container. Now imagine:

- The backend container crashes at 3 a.m.
- The frontend needs three instances instead of one.
- A server becomes unavailable.
- You must deploy a new backend version without interrupting service.
- You have multiple servers and dozens of applications.

Managing all this by hand becomes increasingly difficult.

**Scenario B: with Kubernetes (automated management)**

1. You define what you want, e.g. *"Keep 3 backend instances running."*
2. Kubernetes works to maintain it: it monitors the state and takes corrective action (watch → compare → correct, in a loop).

**Example: "keep 3 backend instances running", written down**

```yaml
# backend.yaml (simplified)
kind: Deployment
metadata:
  name: backend
spec:
  replicas: 3          # ← the desired state
  template:
    spec:
      containers:
      - name: backend
        image: myacr.azurecr.io/backend:1.4
```

```
$ kubectl apply -f backend.yaml
$ kubectl get pods
NAME                       READY   STATUS    RESTARTS   AGE
backend-7d9f8c6b5d-4kx2p   1/1     Running   0          40s
backend-7d9f8c6b5d-9wqzt   1/1     Running   0          40s
backend-7d9f8c6b5d-tr6mn   1/1     Running   0          40s
```

> **The central purpose of Kubernetes:** you describe the **desired state**, and Kubernetes works continuously to maintain it. We will study this mechanism in detail later.
</dd></dl>
</details>

<details>
<summary><b>1.3 What is container orchestration?</b></summary>

<dl><dd>

**Container orchestration** is the automated coordination and management of containerized applications. It typically involves:

| Responsibility | What it means | On our trading platform |
|---|---|---|
| Deployment | Start applications | Bring up all six services |
| Scheduling | Decide which machine runs a workload | Put the FIX gateway on worker-02 |
| Scaling | Increase or decrease application instances | Frontend 1 → 3 at market open |
| Recovery | Replace failed workloads | Backend crashed → new one started |
| Networking | Enable communication between workloads | Backend reaches `redis:6379` by name |
| Load distribution | Distribute incoming traffic | Spread API calls over 3 backends |
| Updates | Roll out new application versions | backend 1.4 → 1.5, one pod at a time |
| Configuration | Manage application configuration | Counterparty host/port, credentials |

Kubernetes provides mechanisms for each of these responsibilities.

> Kubernetes does **not** guarantee that your application itself is healthy, or that every failure can be fixed automatically.
</dd></dl>
</details>

<details>
<summary><b>1.4 What does Kubernetes automate?</b></summary>

<dl><dd>

| Situation | Kubernetes behaviour |
|---|---|
| A container crashes | Attempts to restart it |
| A Pod disappears | Its managing controller can create a replacement |
| You request 3 replicas | Works to maintain 3 replicas |
| You deploy a new version | Can perform a rolling update |
| A workload needs a node | The scheduler selects a suitable node |

**Example: a Pod disappears**

```
$ kubectl delete pod backend-7d9f8c6b5d-4kx2p
pod "backend-7d9f8c6b5d-4kx2p" deleted

$ kubectl get pods
NAME                       READY   STATUS    RESTARTS   AGE
backend-7d9f8c6b5d-9wqzt   1/1     Running   0          5m
backend-7d9f8c6b5d-tr6mn   1/1     Running   0          5m
backend-7d9f8c6b5d-x8hfa   1/1     Running   0          3s
```

You asked for 3; there were 2; Kubernetes created a **new** one (new name, age 3 s). Desired state restored.

> These are examples of orchestration capabilities. The exact behaviour depends on the resource configuration and the type of failure.
</dd></dl>
</details>

<details>
<summary><b>1.5 What Kubernetes does NOT automate</b></summary>

<dl><dd>

Kubernetes does **not** automatically:

- Fix bugs in your Java or Node.js application.
- Fix incorrect SQL queries.
- Guarantee database consistency.
- Provide application-level business logic.
- Make an application highly available just by installing Kubernetes.
- Replace monitoring, security and operational engineering.

**Example: a bug Kubernetes can't fix**

```
$ kubectl get pods
NAME                           READY   STATUS             RESTARTS      AGE
fix-gateway-5c7b9d8f4-q2lmn    0/1     CrashLoopBackOff   7 (2m ago)    15m
```

The FIX gateway has a wrong counterparty port in its config. Kubernetes restarts it **7 times**, waiting longer each time, but every restart fails the same way. Kubernetes did its job (restart); fixing the config is yours.

> Kubernetes manages **infrastructure-level workload orchestration**. Application correctness remains your responsibility.
</dd></dl>
</details>

<details>
<summary><b>1.6 Kubernetes vs Docker</b></summary>

<dl><dd>

| Docker | Kubernetes |
|---|---|
| Builds container images | Manages containerized workloads |
| Runs containers | Coordinates workloads across a cluster |
| Provides container tooling | Provides orchestration |
| Docker Compose manages multi-container applications | Kubernetes manages distributed workloads |
| Primarily container-level operations | Cluster-level operations |

They are **not direct alternatives**. You build an image with Docker and run that image in Kubernetes.

**Example: from laptop to cluster**

```
# Docker: build and publish the image
docker build -t myacr.azurecr.io/backend:1.5 .
docker push  myacr.azurecr.io/backend:1.5

# Kubernetes: run it (3 replicas, rolling update)
kubectl set image deployment/backend backend=myacr.azurecr.io/backend:1.5
kubectl rollout status deployment/backend
```

> Kubernetes does **not** require Docker Engine. It can use any compatible container runtime, such as **containerd**. The images are the same standard (OCI) format either way.
</dd></dl>
</details>

<details>
<summary><b>1.7 Kubernetes vs Docker Compose</b></summary>

<dl><dd>

Imagine your application has five services.

- **Docker Compose:** you define services in a Compose YAML file and manage them together **on one Docker host**.
- **Kubernetes:** you define Kubernetes resources, and the **control plane** coordinates their execution **across the cluster**.

**Example: the same backend, 3 instances**

| docker-compose.yml | Kubernetes Deployment |
|---|---|
| `services: backend: image: backend:1.5, deploy: replicas: 3` | `kind: Deployment, spec: replicas: 3, image: backend:1.5` |
| All 3 on **this** host. If the host dies, all 3 die. | Spread over nodes. If a node dies, Kubernetes reschedules its pods elsewhere. |

> The key difference is **scope and orchestration capabilities**, not simply the YAML format.
</dd></dl>
</details>

<details>
<summary><b>Knowledge checkpoint: Module 1 assessment</b></summary>

<dl><dd>

1. **What is the primary purpose of Kubernetes?** To orchestrate and manage containerized workloads. *(Not: build images, replace Linux, act as a database.)*
2. **You have three backend instances configured. One Pod disappears. What is Kubernetes designed to do?** Work to restore the desired number of instances.
3. **What is the relationship between Docker and Kubernetes?** Docker can build images that Kubernetes runs.
4. **What does container orchestration mean?** Automating coordination and management of containers.

**Flashcards**

- **Central purpose of Kubernetes, in one sentence?** You describe the desired state; Kubernetes works continuously to maintain it.
- **The 8 responsibilities of orchestration?** Deployment, Scheduling, Scaling, Recovery, Networking, Load distribution, Updates, Configuration.
- **`CrashLoopBackOff` with 7 restarts: is Kubernetes broken?** No. It is restarting as designed; the application fails every time (bug or bad config).
- **Does Kubernetes need Docker Engine?** No: it uses a compatible runtime such as containerd. Docker is still commonly used to build images.
- **systemd `Restart=always` vs Kubernetes?** Both restart a crashed process. systemd does it for one service on one machine; Kubernetes keeps N replicas running across a cluster and moves them if a node dies.
</dd></dl>
</details>

</dd></dl>
</details>
