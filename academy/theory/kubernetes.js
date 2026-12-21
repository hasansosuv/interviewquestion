/* Kubernetes theory topics. Format: see academy/theory-engine.js. Markdown copy: theory/kubernetes.md. */

/* Level 0 > Module 1: Kubernetes Fundamentals */
concept({ id: "k8s-fundamentals", track: "kubernetes", category: "Level 0 · Fundamentals", title: "Kubernetes Fundamentals",
  summary: "Level 0, Module 1. What Kubernetes is, why it exists, what container orchestration means, what it does and does not automate, and how it differs from Docker and Docker Compose.",
  links: ["kubectl-get-nodes", "kubectl-get-pods", "kubectl-deployments", "kubectl-scale", "kubectl-rollout", "kubectl-apply",
    "docker-build", "docker-run", "compose-up", "systemd"],
  qa: [
    { q: "1.1 What is Kubernetes?", term: "kubernetes", a: `
      <p><b>Kubernetes (K8s)</b> is an open-source <b>container orchestration platform</b> used to deploy, manage, scale and maintain containerized applications across a <b>cluster</b> of machines.</p>
      <h4>Breaking the definition into its parts</h4>
      <table><tr><th>Word</th><th>Meaning</th></tr>
      <tr><td><b>Open-source</b></td><td>Its source code is publicly available.</td></tr>
      <tr><td><b>Container</b></td><td>An isolated environment in which an application runs.</td></tr>
      <tr><td><b>Orchestration</b></td><td>Coordinating and automating the management of containers.</td></tr>
      <tr><td><b>Platform</b></td><td>A collection of components and APIs that work together to manage workloads.</td></tr></table>
      <h4>Example: a cluster is several machines working as one</h4>
      <pre>$ kubectl get nodes
NAME        STATUS   ROLES           AGE   VERSION
cp-01       Ready    control-plane   90d   v1.31.2
worker-01   Ready    &lt;none&gt;          90d   v1.31.2
worker-02   Ready    &lt;none&gt;          90d   v1.31.2</pre>
      <p>Three machines (<b>nodes</b>). You don't pick which one runs your FIX gateway: Kubernetes does.</p>
      <div class="note">The important point: Kubernetes manages the <b>lifecycle of applications</b>, so you don't have to manage every container by hand.</div>` },
    { q: "1.2 Why does Kubernetes exist?", term: "desired-state", a: `
      <p>A practical example. Suppose you have a trading platform made of:</p>
      <p><code>Frontend</code> <code>Backend API</code> <code>Redis</code> <code>PostgreSQL</code> <code>FIX Gateway</code> <code>Monitoring</code></p>
      <p>Initially you deploy them as Docker containers.</p>
      <table><tr><th>Scenario A: without Kubernetes (manual)</th><th>Scenario B: with Kubernetes (automated)</th></tr>
      <tr><td><pre>Your server
 \u251C\u2500 frontend container
 \u251C\u2500 backend container
 \u251C\u2500 redis container
 \u251C\u2500 postgresql container
 \u251C\u2500 fix-gateway container
 \u2514\u2500 monitoring container</pre>
      <b>You</b> start, monitor, restart, scale and update every container.</td>
      <td><pre>1. You define what you want
   "Keep 3 backend instances running"
2. Kubernetes works to maintain it
   watch \u2192 compare \u2192 correct
   (loop, forever)</pre>
      <b>Kubernetes</b> monitors the state and takes corrective action.</td></tr></table>
      <h4>Now imagine, in Scenario A\u2026</h4>
      <ul><li>The backend container crashes at 3 a.m.</li>
      <li>The frontend needs three instances instead of one.</li>
      <li>A server becomes unavailable.</li>
      <li>You must deploy a new backend version without interrupting service.</li>
      <li>You have multiple servers and dozens of applications.</li></ul>
      <p>Managing all this by hand becomes increasingly difficult.</p>
      <h4>Example: "keep 3 backend instances running", written down</h4>
      <pre># backend.yaml (simplified)
kind: Deployment
metadata:
  name: backend
spec:
  replicas: 3          # \u2190 the desired state
  template:
    spec:
      containers:
      - name: backend
        image: myacr.azurecr.io/backend:1.4</pre>
      <pre>$ kubectl apply -f backend.yaml
$ kubectl get pods
NAME                       READY   STATUS    RESTARTS   AGE
backend-7d9f8c6b5d-4kx2p   1/1     Running   0          40s
backend-7d9f8c6b5d-9wqzt   1/1     Running   0          40s
backend-7d9f8c6b5d-tr6mn   1/1     Running   0          40s</pre>
      <div class="note"><b>The central purpose of Kubernetes:</b> you describe the <b>desired state</b>, and Kubernetes works continuously to maintain it. We will study this mechanism in detail later.</div>` },
    { q: "1.3 What is container orchestration?", term: "orchestration", a: `
      <p><b>Container orchestration</b> is the automated coordination and management of containerized applications. It typically involves:</p>
      <table><tr><th>Responsibility</th><th>What it means</th><th>On our trading platform</th></tr>
      <tr><td>Deployment</td><td>Start applications</td><td>Bring up all six services</td></tr>
      <tr><td>Scheduling</td><td>Decide which machine runs a workload</td><td>Put the FIX gateway on worker-02</td></tr>
      <tr><td>Scaling</td><td>Increase or decrease application instances</td><td>Frontend 1 \u2192 3 at market open</td></tr>
      <tr><td>Recovery</td><td>Replace failed workloads</td><td>Backend crashed \u2192 new one started</td></tr>
      <tr><td>Networking</td><td>Enable communication between workloads</td><td>Backend reaches <code>redis:6379</code> by name</td></tr>
      <tr><td>Load distribution</td><td>Distribute incoming traffic</td><td>Spread API calls over 3 backends</td></tr>
      <tr><td>Updates</td><td>Roll out new application versions</td><td>backend 1.4 \u2192 1.5, one pod at a time</td></tr>
      <tr><td>Configuration</td><td>Manage application configuration</td><td>Counterparty host/port, credentials</td></tr></table>
      <p>Kubernetes provides mechanisms for each of these responsibilities.</p>
      <div class="note">Kubernetes does <b>not</b> guarantee that your application itself is healthy, or that every failure can be fixed automatically.</div>` },
    { q: "1.4 What does Kubernetes automate?", a: `
      <p>Some practical situations:</p>
      <table><tr><th>Situation</th><th>Kubernetes behaviour</th></tr>
      <tr><td>A container crashes</td><td>Attempts to restart it</td></tr>
      <tr><td>A Pod disappears</td><td>Its managing controller can create a replacement</td></tr>
      <tr><td>You request 3 replicas</td><td>Works to maintain 3 replicas</td></tr>
      <tr><td>You deploy a new version</td><td>Can perform a rolling update</td></tr>
      <tr><td>A workload needs a node</td><td>The scheduler selects a suitable node</td></tr></table>
      <h4>Example: a Pod disappears</h4>
      <pre>$ kubectl delete pod backend-7d9f8c6b5d-4kx2p
pod "backend-7d9f8c6b5d-4kx2p" deleted

$ kubectl get pods
NAME                       READY   STATUS    RESTARTS   AGE
backend-7d9f8c6b5d-9wqzt   1/1     Running   0          5m
backend-7d9f8c6b5d-tr6mn   1/1     Running   0          5m
backend-7d9f8c6b5d-<mark>x8hfa</mark>   1/1     Running   0          <mark>3s</mark></pre>
      <p>You asked for 3; there were 2; Kubernetes created a <b>new</b> one (new name, age 3 s). Desired state restored.</p>
      <div class="note">These are examples of orchestration capabilities. The exact behaviour depends on the resource configuration and the type of failure.</div>` },
    { q: "1.5 What Kubernetes does NOT automate", a: `
      <p>This distinction is important. Kubernetes does <b>not</b> automatically:</p>
      <ul><li>Fix bugs in your Java or Node.js application.</li>
      <li>Fix incorrect SQL queries.</li>
      <li>Guarantee database consistency.</li>
      <li>Provide application-level business logic.</li>
      <li>Make an application highly available just by installing Kubernetes.</li>
      <li>Replace monitoring, security and operational engineering.</li></ul>
      <h4>Example: a bug Kubernetes can't fix</h4>
      <pre>$ kubectl get pods
NAME                           READY   STATUS             RESTARTS      AGE
fix-gateway-5c7b9d8f4-q2lmn    0/1     <mark>CrashLoopBackOff</mark>   <mark>7</mark> (2m ago)   15m</pre>
      <p>The FIX gateway has a wrong counterparty port in its config. Kubernetes restarts it <b>7 times</b>, waiting longer each time, but every restart fails the same way. Kubernetes did its job (restart); fixing the config is yours.</p>
      <div class="note">Kubernetes manages <b>infrastructure-level workload orchestration</b>. Application correctness remains your responsibility.</div>` },
    { q: "1.6 Kubernetes vs Docker", term: "k8s-vs-docker", a: `
      <p>One of the most important distinctions:</p>
      <table><tr><th>Docker</th><th>Kubernetes</th></tr>
      <tr><td>Builds container images</td><td>Manages containerized workloads</td></tr>
      <tr><td>Runs containers</td><td>Coordinates workloads across a cluster</td></tr>
      <tr><td>Provides container tooling</td><td>Provides orchestration</td></tr>
      <tr><td>Docker Compose manages multi-container applications</td><td>Kubernetes manages distributed workloads</td></tr>
      <tr><td>Primarily container-level operations</td><td>Cluster-level operations</td></tr></table>
      <p>They are <b>not direct alternatives</b>. You build an image with Docker and run that image in Kubernetes.</p>
      <h4>Example: from laptop to cluster</h4>
      <pre># Docker: build and publish the image
docker build -t myacr.azurecr.io/backend:1.5 .
docker push  myacr.azurecr.io/backend:1.5

# Kubernetes: run it (3 replicas, rolling update)
kubectl set image deployment/backend backend=myacr.azurecr.io/backend:1.5
kubectl rollout status deployment/backend</pre>
      <div class="note">Kubernetes does <b>not</b> require Docker Engine. It can use any compatible container runtime, such as <b>containerd</b>. The images are the same standard (OCI) format either way.</div>` },
    { q: "1.7 Kubernetes vs Docker Compose", a: `
      <p>Imagine your application has five services.</p>
      <table><tr><th>Docker Compose</th><th>Kubernetes</th></tr>
      <tr><td>You define services in a Compose YAML file and manage them together <b>on one Docker host</b>.</td>
      <td>You define Kubernetes resources, and the <b>control plane</b> coordinates their execution <b>across the cluster</b>.</td></tr></table>
      <h4>Example: the same backend, 3 instances</h4>
      <table><tr><th>docker-compose.yml</th><th>Kubernetes Deployment</th></tr>
      <tr><td><pre>services:
  backend:
    image: backend:1.5
    deploy:
      replicas: 3</pre></td>
      <td><pre>kind: Deployment
spec:
  replicas: 3
  template: \u2026
    image: backend:1.5</pre></td></tr>
      <tr><td>All 3 on <b>this</b> host. If the host dies, all 3 die.</td><td>Spread over nodes. If a node dies, Kubernetes reschedules its pods elsewhere.</td></tr></table>
      <div class="note">The key difference is <b>scope and orchestration capabilities</b>, not simply the YAML format.</div>` },
  ],
  cards: [
    { q: "In one sentence: what is the central purpose of Kubernetes?", a: "<p>You describe the <b>desired state</b>, and Kubernetes works continuously to maintain it.</p>" },
    { q: "Name the 8 responsibilities of container orchestration.", a: "<p>Deployment, Scheduling, Scaling, Recovery, Networking, Load distribution, Updates, Configuration.</p>" },
    { q: "A pod shows <code>CrashLoopBackOff</code> with 7 restarts. Is Kubernetes broken?", a: "<p>No. Kubernetes is doing its job (restarting). The <b>application</b> fails every time: a bug or bad config. Application correctness is your responsibility.</p>" },
    { q: "Does Kubernetes need Docker Engine?", a: "<p>No. It uses a compatible container runtime such as <b>containerd</b>. Docker is still commonly used to <b>build</b> the images.</p>" },
    { q: "How is <code>Restart=always</code> in [[systemd]] like Kubernetes, and how is it different?", a: "<p>Both restart a crashed process. systemd does it for one service on <b>one machine</b>; Kubernetes keeps a desired number of replicas running <b>across a cluster</b>, and moves them if a node dies.</p>" },
  ],
  quiz: [
    { q: "What is the primary purpose of Kubernetes?", answer: 1, why: "Kubernetes orchestrates containerized workloads. Docker (or another tool) builds the images.",
      options: ["To build container images", "To orchestrate and manage containerized workloads", "To replace Linux", "To act as a database"] },
    { q: "You have three backend instances configured. One Pod disappears. What is Kubernetes designed to do?", answer: 1, why: "Its controller sees 2 instead of 3 and creates a replacement to restore the desired state.",
      options: ["Fix the application code", "Work to restore the desired number of instances", "Restart the entire server", "Delete the other two Pods"] },
    { q: "What is the relationship between Docker and Kubernetes?", answer: 2, why: "They complement each other: Docker builds images, Kubernetes runs them across a cluster.",
      options: ["They are exactly the same", "Kubernetes is a Docker plugin", "Docker can build images that Kubernetes runs", "Kubernetes builds all Docker images"] },
    { q: "What does container orchestration mean?", answer: 1, why: "Orchestration is the automated coordination and management of containers.",
      options: ["Writing application code", "Automating coordination and management of containers", "Creating database schemas", "Compiling container images"] },
  ],
});
