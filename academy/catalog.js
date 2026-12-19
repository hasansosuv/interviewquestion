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
