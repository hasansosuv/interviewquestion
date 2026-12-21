/* Use cases: text processing, file transfer, disk, processes and services, system info, permissions, archives. */

useCases("awk", { intro: "<p>FIX messages are fields separated by SOH. <code>awk -F'\\x01'</code> turns each message into columns you can filter, pick and add up.</p>", sections: [
  { t: "Total quantity for a session", s: "the client asks how much they sent today.", c: "grep '35=D' session.log | awk -F'\\x01' '{for(i=1;i<=NF;i++) if($i ~ /^38=/){split($i,a,\"=\"); s+=a[2]}} END{print s}'", why: "Sums tag 38 (OrderQty) across every NewOrderSingle." },
  { t: "Pull out just the fields you need", c: "awk -F'\\x01' '{print $7, $8}' session.log", why: "Picks columns, e.g. a timestamp and a ClOrdID, for a quick report." },
  { t: "Lines from one time window", c: "awk '$2 >= \"10:00:00\" && $2 <= \"10:05:00\"' app.log", why: "Text comparison on a time column: everything between 10:00 and 10:05." } ] });

useCases("sed", [
  { t: "Make SOH readable", c: "sed 's/\\x01/|/g' session.log | less", why: "Replaces each SOH with a visible <code>|</code> so you can read messages, or paste them into a ticket.", },
  { t: "Print one time range", c: "sed -n '/10:00:00/,/10:05:00/p' app.log", why: "From the first line matching 10:00:00 to the first matching 10:05:00." },
  { t: "Change a value in a config (carefully)", c: ["cp session.cfg session.cfg.bak", "sed -i 's/10.10.1.21/10.10.1.20/' session.cfg"], why: "Edits in place, after a backup.", warn: "<code>-i</code> overwrites the file. Run without <code>-i</code> first to preview." } ]);

useCases("cut", [
  { t: "Quick columns from a CSV", c: "cut -d, -f1,4 trades.csv", why: "Fields 1 and 4, split on commas. Simpler than awk for fixed delimiters." },
  { t: "Fields from FIX messages", c: "cut -d$'\\x01' -f7,8 session.log", why: "<code>$'\\x01'</code> passes a real SOH as the delimiter." } ]);

useCases("sort", [
  { t: "Which message types are most common?", c: "grep -o '35=[^\\x01]*' session.log | sort | uniq -c | sort -rn", why: "The classic count-and-rank pipeline: sort, count, then sort numbers in reverse." },
  { t: "Biggest directories first", c: "du -sh /var/log/* | sort -rh", why: "<code>-h</code> understands sizes like 4.1G and 300M." } ]);

useCases("uniq", [
  { t: "Count messages by type", c: "grep -o '35=[^\\x01]*' session.log | sort | uniq -c", why: "Counts how many of each type: heartbeats, orders, rejects.", warn: "uniq only merges <b>adjacent</b> lines. Always <code>sort</code> first, or the counts are wrong." },
  { t: "List distinct counterparties seen", c: "grep -o '49=[^\\x01]*' session.log | sort -u", why: "<code>sort -u</code> gives the unique values (here SenderCompIDs) in one step." } ]);

useCases("wc", [
  { t: "How many orders today?", c: "grep -c '35=D' session.log", why: "<code>grep -c</code> counts matching lines. <code>| wc -l</code> does the same for any pipeline." },
  { t: "Is the log still growing?", c: ["wc -l session.log", "sleep 30; wc -l session.log"], why: "No growth during market hours means the session or the engine has stalled." } ]);

useCases("tr", [
  { t: "One FIX tag per line", c: "grep 'ORD-1002' session.log | head -1 | tr '\\001' '\\n'", why: "Breaks a message into one tag=value per line, much easier to read field by field." },
  { t: "Remove Windows carriage returns", c: "tr -d '\\r' < session.cfg > session.cfg.unix", why: "Fixes configs edited on Windows." } ]);

useCases("scp", [
  { t: "Send logs to the vendor", c: "scp fix@prod-fix01:/var/log/fix/session.log ./INC-4821/", why: "Copies over SSH, encrypted, using your existing login." },
  { t: "Push a new config to a server", c: "scp session.cfg fix@prod-fix01:/opt/fix/config/session.cfg.new", why: "Upload as <code>.new</code>, compare, then swap. Never overwrite the live file directly." } ]);

useCases("rsync", [
  { t: "Copy a big log directory, resumably", c: "rsync -avz --progress /var/log/fix/archive/ backup01:/backup/fix/", why: "Only changed files are sent, and an interrupted transfer picks up where it stopped." },
  { t: "Preview before you sync", c: "rsync -avn --delete src/ dest/", why: "<code>-n</code> is a dry run: see what would change, especially with <code>--delete</code>.", warn: "A trailing slash on the source means \"the contents of\". Without it you get an extra directory level." } ]);

useCases("sftp", [
  { t: "Fetch a file from a counterparty drop box", c: ["sftp ftpuser@files.counterparty.com", "cd outbound", "get eod-report-2026-12-18.csv"], why: "Many counterparties exchange end-of-day files over SFTP." },
  { t: "Test SFTP credentials", c: "sftp -oBatchMode=yes ftpuser@files.counterparty.com", why: "Fails fast if key-based login isn't working, instead of waiting at a password prompt." } ]);

useCases("df", { sections: [
  { t: "Engine stopped writing logs", s: "<code>app.log</code> shows \"No space left on device\".", c: "df -h /var", o: "Filesystem  Size  Used Avail Use% Mounted on\n/dev/sdb1    50G   50G     0 100% /var", why: "Confirms the filesystem is full. Next, <code>du</code> finds what filled it." },
  { t: "Space free but still \"No space left\"", c: "df -i /var", why: "You can run out of <b>inodes</b> (file slots) with millions of tiny files, even when there's free space." } ],
  takeaway: "<code>df</code> tells you <b>which</b> filesystem is full; <code>du</code> tells you <b>what</b> filled it." });

useCases("du", [
  { t: "Which directory is the space hog?", c: "du -h --max-depth=1 /var | sort -rh | head", why: "Drill down one level at a time until you find it." },
  { t: "How big is the archive?", c: "du -sh /var/log/fix/archive", why: "<code>-s</code> gives one total for the directory." } ]);

useCases("ps", [
  { t: "Is the FIX engine running?", c: "ps -ef | grep [j]ava", why: "Shows the PID, user and full command line. The <code>[j]</code> trick stops grep matching itself." },
  { t: "Which config did it start with?", c: "ps -o pid,args -p 1234", why: "The command line shows the config path and JVM options actually in use." },
  { t: "Top memory users", c: "ps aux --sort=-%mem | head", why: "Finds the process eating RAM before the OOM killer does." } ]);

useCases("top", [
  { t: "Server is slow", c: "top", why: "Press <code>P</code> to sort by CPU and <code>M</code> by memory. Check the load average and <code>wa</code> (I/O wait) at the top." },
  { t: "Watch only the engine", c: "top -p 1234", why: "Live CPU and memory for one PID." } ]);

useCases("htop", [
  { t: "Find a runaway thread", c: "htop -p 1234", why: "Press <code>H</code> to show threads: one Java thread at 100% points to a busy loop." },
  { t: "Tree view of what started what", c: "htop", why: "<code>F5</code> shows the parent and child tree, e.g. the wrapper script that launched the JVM." } ]);

useCases("pgrep", [
  { t: "Get the engine's PID for a script", c: "pgrep -f 'ra-hub.jar'", o: "1234", why: "Cleaner than <code>ps | grep</code>, and no self-match." },
  { t: "Is it running as the right user?", c: "pgrep -u fix -l java", why: "Lists only processes owned by <b>fix</b>." } ]);

useCases("kill", [
  { t: "Engine is hung: get a thread dump first", c: "kill -3 1234", why: "Signal 3 makes the JVM print all thread stacks to its log without stopping it. Send this to the vendor." },
  { t: "Stop gracefully", c: ["kill 1234", "sleep 10; ps -p 1234"], why: "SIGTERM lets the engine send Logout and save its sequence numbers." },
  { t: "Last resort", c: "kill -9 1234", warn: "SIGKILL gives the engine no chance to clean up: no Logout, and possibly unsaved sequence numbers. Use it only when SIGTERM fails, and expect to check sequence numbers on the next logon." } ]);

useCases("systemctl", [
  { t: "Is the service up, and why not?", c: "systemctl status ra-hub", why: "State, PID, uptime and the last log lines, all in one view." },
  { t: "Restart after a config change", c: ["sudo systemctl restart ra-hub", "systemctl status ra-hub"], why: "Always check the status afterwards. \"active (running)\" is what you want." },
  { t: "Will it come back after a reboot?", c: "systemctl is-enabled ra-hub", why: "<code>enabled</code> means it starts at boot." } ]);

useCases("journalctl", [
  { t: "Why did the service stop?", c: "journalctl -u ra-hub --since '10:00' --until '10:10'", why: "The service's own logs for the incident window." },
  { t: "Follow the service log live", c: "journalctl -u ra-hub -f", why: "Like tail -f, for systemd services." },
  { t: "Was it killed for memory?", c: "journalctl -k | grep -i 'out of memory'", why: "Kernel messages show OOM-killer activity." } ]);

useCases("uptime", [
  { t: "Did the server reboot overnight?", c: "uptime", o: " 10:15:02 up 2 min,  1 user,  load average: 0.85, 0.40, 0.15", why: "\"up 2 min\" explains why every session dropped at once." },
  { t: "Is the server overloaded?", c: "uptime", why: "Load averages over 1, 5 and 15 minutes. Compare them with the CPU count (<code>nproc</code>)." } ]);

useCases("free", [
  { t: "Is memory the problem?", c: "free -h", why: "Look at the <b>available</b> column, not <i>free</i>: Linux uses spare RAM as cache." },
  { t: "Is the server swapping?", c: "free -h", why: "Swap in use while the engine is slow points to memory pressure, which means GC pauses and late heartbeats." } ]);

useCases("date", [
  { t: "Compare log times with UTC", c: ["date", "date -u"], why: "FIX timestamps (tag 52) are UTC. The server log may be in local time (EST here, UTC-5)." },
  { t: "Timestamped file names", c: "cp session.cfg session.cfg.$(date +%Y%m%d-%H%M)", why: "Unique, sortable backup names." } ]);

useCases("timedatectl", [
  { t: "Counterparty rejects with SendingTime accuracy problem", s: "35=3 with 58=SendingTime accuracy problem.", c: "timedatectl", why: "<code>System clock synchronized: no</code> means the clock has drifted, so tag 52 is wrong." },
  { t: "Which time zone is the server in?", c: "timedatectl | grep 'Time zone'", why: "Explains why scheduled session times look an hour or five off." } ]);

useCases("who", [
  { t: "Is someone else working on the server?", c: "who", why: "Before restarting anything, check whether a colleague is logged in and mid-change." },
  { t: "Who rebooted it?", c: "last -x | head", why: "A related command: recent logins, reboots and shutdowns." } ]);

useCases("chmod", [
  { t: "Script won't run", s: "<code>./start-fix.sh: Permission denied</code>", c: "chmod u+x start-fix.sh", why: "Adds execute permission for the owner." },
  { t: "Lock down a config that holds passwords", c: "chmod 600 session.cfg", why: "Only the owner can read or write it.", warn: "<code>chmod -R 640</code> on a directory removes its execute bit and locks everyone out of it." } ]);

useCases("chown", [
  { t: "Engine can't read a file you copied", s: "you copied a config as root; the engine runs as <b>fix</b>.", c: "sudo chown fix:fix /opt/fix/config/session.cfg", why: "Files you create belong to you. Give them back to the service user." } ]);

useCases("sudo", [
  { t: "Run one command as root", c: "sudo systemctl restart ra-hub", why: "Root for just one command, and it's logged." },
  { t: "Act as the service user", c: "sudo -u fix tail -F /var/log/fix/session.log", why: "Read files only the fix user can access, without becoming root." },
  { t: "What am I allowed to do?", c: "sudo -l", why: "Lists the commands your account may run with sudo." } ]);

useCases("tar", [
  { t: "Bundle logs and config for the vendor", c: "tar -czf INC-4821.tar.gz session.log app.log /opt/fix/config", why: "One compressed file to attach to the ticket." },
  { t: "Look inside before extracting", c: "tar -tzf release-4.2.1.tar.gz | head", why: "Check the paths so you don't extract over live files." } ]);

useCases("gzip", [
  { t: "Free space by compressing an old log", c: "gzip session.log.2026-12-18", why: "FIX logs compress around 10:1." },
  { t: "Keep the original too", c: "gzip -k bigfile.log", why: "<code>-k</code> keeps the uncompressed file." } ]);

useCases("gunzip", [
  { t: "Unpack a log a tool can't read compressed", c: "gunzip -k session.log.2026-12-18.gz", why: "<code>-k</code> keeps the .gz. Check that the disk has room first." },
  { t: "Is the archive corrupt?", c: "gunzip -t session.log.2026-12-18.gz", why: "<code>-t</code> tests integrity without extracting." } ]);
