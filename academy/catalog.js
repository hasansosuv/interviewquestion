/* Sidebar catalogue. A command becomes clickable once a module with the same id is registered
   (see commands/find.js and commands/network.js).
   Entries are [id, short description, display name (defaults to id)]. */
const CATALOG = [
  { category: "File management", commands: [
    ["ls", "List files"], ["cd", "Change directory"], ["pwd", "Current directory"], ["mkdir", "Create directory"],
    ["cp", "Copy files"], ["mv", "Move or rename files"], ["rm", "Remove files"], ["find", "Search for files"] ] },
  { category: "Text processing", commands: [
    ["cat", "Show a whole file"], ["less", "Read a file page by page"], ["head", "First lines of a file"], ["tail", "Last lines, follow logs"],
    ["grep", "Search text"], ["sed", "Edit text in a stream"], ["awk", "Work with columns"], ["cut", "Extract fields"] ] },
  { category: "Permissions", commands: [
    ["chmod", "Change permissions"], ["chown", "Change owner"], ["chgrp", "Change group"], ["umask", "Default permissions"] ] },
  { category: "Process management", commands: [
    ["ps", "List processes"], ["top", "Live process view"], ["htop", "Interactive process view"], ["kill", "Stop a process"], ["nice", "Change priority"] ] },
  { category: "Disk management", commands: [
    ["df", "Free disk space"], ["du", "Space used by files"], ["mount", "Attach filesystems"], ["lsblk", "List disks"] ] },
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
  { category: "Web and downloads", commands: [
    ["curl", "Call a URL"], ["wget", "Download files"] ] },
  { category: "System information", commands: [
    ["uname", "Kernel and OS"], ["uptime", "Uptime and load"], ["free", "Memory usage"] ] },
  { category: "Archives", commands: [
    ["tar", "Bundle files"], ["gzip", "Compress"], ["gunzip", "Decompress"], ["zip", "Zip archive"], ["unzip", "Extract zip"] ] },
  { category: "User management", commands: [
    ["whoami", "Current user"], ["id", "User and groups"], ["useradd", "Create user"], ["passwd", "Change password"] ] },
  { category: "Services", commands: [
    ["systemctl", "Manage services"], ["journalctl", "Service logs"] ] },
  { category: "Package management", commands: [
    ["apt", "Debian/Ubuntu packages"], ["yum", "RHEL packages (old)"], ["dnf", "RHEL packages"] ] },
  { category: "Shell utilities", commands: [
    ["xargs", "Build commands from input"], ["sort", "Sort lines"], ["uniq", "Remove duplicates"], ["wc", "Count lines/words"], ["tee", "Write and show output"] ] },
];
