/* Sidebar catalogue. A command becomes clickable once a module with the same id is registered
   (see commands/find.js). To add a command: write commands/<id>.js and add a <script> tag for it. */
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
  { category: "Networking", commands: [
    ["ping", "Test reachability"], ["curl", "Call a URL"], ["wget", "Download files"], ["ss", "Sockets and ports"], ["netstat", "Connections (legacy)"], ["tcpdump", "Capture packets"] ] },
  { category: "System information", commands: [
    ["uname", "Kernel and OS"], ["hostname", "Server name"], ["uptime", "Uptime and load"], ["free", "Memory usage"] ] },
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
