/* Sidebar catalogue. A command becomes clickable once a module with the same id is registered
   (see commands/*.js).
   Entries are [id, short description, display name (defaults to id)]. */
const CATALOG = [
  { category: "File management", commands: [
    ["ls", "List files"], ["cd", "Change directory"], ["pwd", "Current directory"], ["mkdir", "Create directory"],
    ["cp", "Copy files"], ["mv", "Move or rename files"], ["rm", "Remove files"], ["touch", "Create file / set time"], ["file", "Identify file type"] ] },
  { category: "Finding files", commands: [
    ["find", "Search for files"], ["locate", "Find by name, instantly"], ["which", "Which program runs"], ["whereis", "Binary and manual locations"] ] },
  { category: "Searching and reading logs", commands: [
    ["grep", "Search FIX logs"], ["cat", "Show a whole file"], ["less", "Read a file page by page"], ["head", "First lines of a file"],
    ["tail", "Last lines, follow logs"], ["zcat", "Read compressed logs"], ["zgrep", "Search compressed logs"] ] },
  { category: "Text processing", commands: [
    ["awk", "Work with fields"], ["sed", "Edit text in a stream"], ["cut", "Extract fields"], ["sort", "Sort lines"],
    ["uniq", "Count repeated lines"], ["wc", "Count lines/words"], ["tr", "Translate characters"] ] },
  { category: "File transfer", commands: [
    ["scp", "Copy between servers"], ["rsync", "Sync efficiently"], ["sftp", "Interactive transfer"] ] },
  { category: "Disk space", commands: [
    ["df", "Free disk space"], ["du", "Space used by folders"], ["mount", "Attach filesystems"], ["lsblk", "List disks"] ] },
  { category: "Processes and services", commands: [
    ["ps", "List processes"], ["top", "Live CPU and memory"], ["htop", "Interactive process view"], ["pgrep", "Find a process"],
    ["kill", "Signal a process"], ["systemctl", "Manage services"], ["journalctl", "Service logs"], ["nice", "Change priority"] ] },
  { category: "Connectivity testing", commands: [
    ["ping", "Check reachability"], ["nc", "Test a TCP port"], ["telnet", "Test a TCP port (classic)"], ["traceroute", "Trace the network path"] ] },
  { category: "IP and network config", commands: [
    ["ip-addr", "IP addresses", "ip addr"], ["ip-route", "Routing table", "ip route"], ["ip-link", "Interface status", "ip link"],
    ["hostname", "Server name and IPs"], ["ifconfig", "Interfaces (legacy)"] ] },
  { category: "Ports and connections", commands: [
    ["ss", "Listening ports and connections"], ["netstat", "Connections (legacy)"], ["lsof", "Process using a port"], ["fuser", "PIDs using a port"] ] },
  { category: "Packet capture", commands: [
    ["tcpdump", "Capture packets"], ["tshark", "Decode packets in the terminal"] ] },
  { category: "DNS", commands: [
    ["nslookup", "Resolve a hostname"], ["dig", "Query DNS records"], ["host", "Simple DNS lookup"] ] },
  { category: "Firewall", commands: [
    ["iptables", "Inspect firewall rules"], ["firewall-cmd", "Inspect firewalld"], ["nft", "Inspect nftables"] ] },
  { category: "TLS and certificates", commands: [
    ["openssl-s_client", "Test a TLS handshake", "openssl s_client"], ["openssl-x509", "Inspect a certificate", "openssl x509"] ] },
  { category: "FIX troubleshooting", commands: [
    ["troubleshoot", "Incident simulator", "troubleshoot"] ] },
  { category: "System information", commands: [
    ["uptime", "Uptime and load"], ["free", "Memory usage"], ["date", "Date and time"], ["timedatectl", "Time zone and NTP"],
    ["who", "Who is logged in"], ["uname", "Kernel and OS"] ] },
  { category: "Permissions", commands: [
    ["chmod", "Change permissions"], ["chown", "Change owner"], ["sudo", "Run as root"], ["chgrp", "Change group"], ["umask", "Default permissions"] ] },
  { category: "Archives", commands: [
    ["tar", "Bundle files"], ["gzip", "Compress"], ["gunzip", "Decompress"], ["zip", "Zip archive"], ["unzip", "Extract zip"] ] },
  { category: "Web and downloads", commands: [
    ["curl", "Call a URL"], ["wget", "Download files"] ] },
  { category: "User management", commands: [
    ["whoami", "Current user"], ["id", "User and groups"], ["useradd", "Create user"], ["passwd", "Change password"] ] },
  { category: "Package management", commands: [
    ["apt", "Debian/Ubuntu packages"], ["yum", "RHEL packages (old)"], ["dnf", "RHEL packages"] ] },
  { category: "Shell utilities", commands: [
    ["xargs", "Build commands from input"], ["tee", "Write and show output"] ] },
];

/* Docker and Kubernetes: planned commands (they show as "soon" until a module with the same id is registered). */
const DOCKER_CATALOG = [
  { category: "Images", commands: [
    ["docker-images", "List local images", "docker images"], ["docker-pull", "Download an image", "docker pull"],
    ["docker-build", "Build an image", "docker build"], ["docker-rmi", "Remove an image", "docker rmi"], ["docker-tag", "Name and version an image", "docker tag"] ] },
  { category: "Running containers", commands: [
    ["docker-run", "Start a new container", "docker run"], ["docker-ps", "List containers", "docker ps"],
    ["docker-stop-start", "Stop, start, restart", "docker stop / start"], ["docker-rm", "Remove a container", "docker rm"] ] },
  { category: "Inside a container", commands: [
    ["docker-logs", "Container logs", "docker logs"], ["docker-exec", "Run a command inside", "docker exec"],
    ["docker-cp", "Copy files in and out", "docker cp"] ] },
  { category: "Inspecting", commands: [
    ["docker-inspect", "Full configuration", "docker inspect"], ["docker-stats", "Live CPU and memory", "docker stats"],
    ["docker-top", "Processes in a container", "docker top"], ["docker-events", "What happened, when", "docker events"] ] },
  { category: "Networking and storage", commands: [
    ["docker-network", "Container networks", "docker network"], ["docker-port", "Published ports", "docker port"],
    ["docker-volume", "Persistent data", "docker volume"] ] },
  { category: "Compose", commands: [
    ["compose-up", "Start the whole stack", "docker compose up"], ["compose-ps", "Services in the stack", "docker compose ps"],
    ["compose-logs", "Logs for all services", "docker compose logs"], ["compose-down", "Stop and remove the stack", "docker compose down"] ] },
  { category: "Housekeeping", commands: [
    ["docker-system-df", "Disk used by Docker", "docker system df"], ["docker-prune", "Clean up unused data", "docker system prune"] ] },
];
const KUBERNETES_CATALOG = [
  { category: "Cluster and context", commands: [
    ["kubectl-config", "Which cluster am I on?", "kubectl config"], ["kubectl-get-nodes", "Cluster nodes", "kubectl get nodes"],
    ["kubectl-namespaces", "Namespaces", "kubectl get ns"], ["kubectl-cluster-info", "Cluster endpoints", "kubectl cluster-info"] ] },
  { category: "Pods", commands: [
    ["kubectl-get-pods", "List pods and status", "kubectl get pods"], ["kubectl-describe", "Details and events", "kubectl describe"],
    ["kubectl-logs", "Pod logs", "kubectl logs"], ["kubectl-exec", "Shell into a pod", "kubectl exec"], ["kubectl-delete", "Delete a pod", "kubectl delete"] ] },
  { category: "Workloads", commands: [
    ["kubectl-deployments", "Deployments", "kubectl get deploy"], ["kubectl-rollout", "Status, restart, undo", "kubectl rollout"],
    ["kubectl-scale", "Change replicas", "kubectl scale"], ["kubectl-statefulsets", "Stateful apps", "kubectl get sts"] ] },
  { category: "Services and networking", commands: [
    ["kubectl-services", "Services", "kubectl get svc"], ["kubectl-port-forward", "Reach a pod locally", "kubectl port-forward"],
    ["kubectl-ingress", "External access", "kubectl get ingress"], ["kubectl-endpoints", "Which pods back a service", "kubectl get endpoints"] ] },
  { category: "Configuration", commands: [
    ["kubectl-configmaps", "Settings", "kubectl get configmap"], ["kubectl-secrets", "Credentials", "kubectl get secret"],
    ["kubectl-apply", "Apply a manifest", "kubectl apply"] ] },
  { category: "Troubleshooting", commands: [
    ["kubectl-events", "Recent cluster events", "kubectl get events"], ["kubectl-top", "CPU and memory", "kubectl top"],
    ["kubectl-debug", "Debug a running pod", "kubectl debug"] ] },
];
const FIX_CATALOG = [];   // FIX is taught as interactive modules (academy/course-engine.js + academy/courses/fix/*), not commands
const TRACKS = [
  { id: "linux", label: "Linux", sub: "Interactive Linux for FIX engineers", catalog: CATALOG,
    intro: "Every command from the RA Linux notes, on a simulated FIX server: lessons, a command lab, practice incidents, a reference and real-world use cases." },
  { id: "docker", label: "Docker", sub: "Containers for FIX engineers", catalog: DOCKER_CATALOG,
    intro: "Run, inspect and troubleshoot containerised FIX engines: images, containers, logs, networking and Compose. These modules are coming soon. The plan is below." },
  { id: "kubernetes", label: "Kubernetes", sub: "kubectl for FIX engineers", catalog: KUBERNETES_CATALOG,
    intro: "Find and troubleshoot FIX workloads on a cluster with kubectl: pods, deployments, services, configuration and events. These modules are coming soon. The plan is below." },
  { id: "fix", label: "FIX Protocol", short: "FIX", sub: "FIX 4.2 for connectivity engineers", catalog: FIX_CATALOG,
    intro: "Interactive FIX modules: explore real messages field by field, click any tag for its definition, and check yourself after every lesson. Module 1 covers message structure and tags; later modules build on it." },
];
