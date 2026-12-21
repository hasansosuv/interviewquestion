/* Use cases: file management, finding files, searching and reading logs.
   Section fields: t title, s scenario (html), c command(s), o output, p extra html, why, warn (see ucHtml in engine.js). */

useCases("ls", { intro: "<p>You land on a FIX server during an incident. Before you read anything, you need to know <b>what's there, how big it is and what changed last</b>.</p>", sections: [
  { t: "Which log file is the live one?", s: "the FIX session went quiet at 10:02 and you need today's log, not yesterday's.", c: "ls -ltr /var/log/fix",
    o: "-rw-r--r-- 1 fix fix 4.1M Dec 18 23:59 session.log.2026-12-18.gz\n-rw-r--r-- 1 fix fix  12M Dec 19 10:02 session.log", why: "<code>-t</code> sorts by time and <code>-r</code> puts the newest <b>last</b>, right above your prompt. The live file is the one at the bottom." },
  { t: "Is the disk filling up because of one file?", s: "df shows /var at 95%.", c: "ls -lhS /var/log/fix | head", why: "<code>-S</code> sorts by size, biggest first, and <code>-h</code> prints 4.1G instead of 4400000000. One runaway log is easy to spot." },
  { t: "Was the config changed recently?", s: "the session stopped logging on yesterday after a deployment.", c: "ls -l --time-style=long-iso /opt/fix/config", why: "The modification time tells you whether <code>session.cfg</code> was touched during the deployment window." },
  { t: "Find hidden files", s: "a vendor tells you the engine reads <code>.fixrc</code> from its home directory.", c: "ls -la /home/fix", why: "Files starting with a dot are hidden; <code>-a</code> shows them." } ],
  takeaway: "<code>ls -ltrh</code> is the first command you type in any log directory: newest at the bottom, readable sizes." });

useCases("cd", [
  { t: "Jump straight to the logs", s: "you've just logged in and need the FIX logs.", c: ["cd /var/log/fix", "pwd"], why: "Absolute paths (starting with <code>/</code>) work from anywhere." },
  { t: "Go back where you were", s: "you were in <code>/var/log/fix</code>, popped into <code>/opt/fix/config</code> to check a setting, and want to go back.", c: "cd -", why: "<code>cd -</code> toggles between the last two directories, which saves retyping long paths." },
  { t: "Home in one keystroke", c: "cd", why: "<code>cd</code> with no argument (or <code>cd ~</code>) takes you to your home directory, where your scripts and notes live." } ]);

useCases("pwd", [
  { t: "Before you delete or move anything", s: "you're about to run <code>rm *.tmp</code>.", c: "pwd", o: "/var/log/fix", why: "Always confirm where you are before a wildcard command. The same <code>rm *</code> in the wrong directory is a very different day." },
  { t: "Am I in the real directory or a symlink?", s: "<code>/opt/fix/current</code> is a symlink to the active release.", c: ["cd /opt/fix/current", "pwd -P"], o: "/opt/fix/releases/4.2.1", why: "<code>-P</code> resolves symlinks, so you can see which release is actually live." } ]);

useCases("mkdir", [
  { t: "Collect evidence for a ticket", s: "you need to gather logs and configs for a counterparty incident.", c: "mkdir -p ~/incidents/INC-4821/{logs,config}", why: "<code>-p</code> creates the parents too and doesn't fail if the directory already exists; braces create both subfolders in one go." },
  { t: "Prepare a backup location before a change", c: "mkdir -p /opt/fix/backup/2026-12-21", why: "Make the backup folder first, then copy the config into it before editing." } ]);

useCases("cp", [
  { t: "Back up a config before editing it", s: "you have to change the counterparty IP in <code>session.cfg</code>.", c: "cp -p session.cfg session.cfg.bak.$(date +%F)", why: "If the change goes wrong you can restore in seconds. <code>-p</code> keeps the owner, permissions and timestamp." },
  { t: "Copy a whole directory", c: "cp -r /opt/fix/config ~/incidents/INC-4821/config", why: "<code>-r</code> copies folders recursively." },
  { t: "Don't overwrite by accident", c: "cp -i session.cfg /opt/fix/config/", why: "<code>-i</code> asks before replacing an existing file.", warn: "Without <code>-i</code>, cp silently overwrites the target." } ]);

useCases("mv", [
  { t: "Roll back to the previous config", s: "the new config broke logon; the backup is <code>session.cfg.bak</code>.", c: ["mv session.cfg session.cfg.broken", "mv session.cfg.bak session.cfg"], why: "Keep the broken one for the post-mortem and put the good one back." },
  { t: "Archive an old log", c: "mv session.log.2026-12-18 /var/log/fix/archive/", why: "A move within the same filesystem is instant, whatever the file size." } ],
  );

useCases("rm", { sections: [
  { t: "Clean up after yourself", s: "you created temp extracts in your home directory during an investigation.", c: "rm ~/incidents/INC-4821/extract-*.txt", why: "Remove what you created, nothing else." },
  { t: "Free disk space safely", s: "/var is full. Old compressed logs are past their retention date.", c: ["ls -l /var/log/fix/archive/*2026-10*", "rm -i /var/log/fix/archive/*2026-10*"], why: "List first with exactly the same pattern, then delete. <code>-i</code> confirms each file.",
    warn: "Never delete the <b>live</b> log the engine has open: the space isn't freed until the process closes it, and you lose the evidence. Check retention rules with the team first." },
  { t: "Space not freed after rm?", c: "lsof +L1 | grep /var/log", why: "A process still holds the deleted file open. The space returns when the process restarts or closes it." } ],
  takeaway: "There is no recycle bin. <code>ls</code> the pattern first, then <code>rm</code> it." });

useCases("touch", [
  { t: "Create a marker file for a script", s: "the restart script skips the start if <code>/opt/fix/MAINTENANCE</code> exists.", c: "touch /opt/fix/MAINTENANCE", why: "An empty file is a simple on/off switch." },
  { t: "Test write permission", s: "the engine fails with \"cannot write to /var/log/fix\".", c: "sudo -u fix touch /var/log/fix/.write-test && echo OK", why: "Proves whether the <b>fix</b> user can write there, without starting the engine." } ]);

useCases("file", [
  { t: "Is this log compressed?", s: "<code>cat session.log.1</code> prints garbage.", c: "file session.log.1", o: "session.log.1: gzip compressed data", why: "Now you know to use <code>zcat</code> or <code>zgrep</code>." },
  { t: "Windows line endings in a config?", c: "file session.cfg", o: "session.cfg: ASCII text, with CRLF line terminators", why: "CRLF endings, from a config edited on Windows, break many Linux parsers. That one line explains a \"setting not found\" error." } ]);

useCases("locate", [
  { t: "Where is that config, somewhere?", s: "a runbook mentions <code>client-ABC.cfg</code> but not where it lives.", c: "locate client-ABC.cfg", why: "Searches a prebuilt index, so it's instant, even across the whole disk." },
  { t: "It says not found, but the file is new", c: ["sudo updatedb", "locate client-ABC.cfg"], why: "The index is usually rebuilt nightly. Brand-new files need <code>updatedb</code>, or use <code>find</code>." } ]);

useCases("which", [
  { t: "Which java does the engine actually run?", s: "the engine fails after a JDK upgrade.", c: ["which java", "java -version"], o: "/usr/local/bin/java", why: "The first match in your PATH wins. If it isn't the JDK you expected, that's your answer." },
  { t: "Is the tool installed at all?", c: "which tcpdump || echo 'not installed'", why: "A quick check before you plan an investigation around a tool." } ]);

useCases("whereis", [
  { t: "Find the binary, source and manual together", c: "whereis openssl", o: "openssl: /usr/bin/openssl /usr/share/man/man1/openssl.1ssl.gz", why: "Handy when several versions are installed and you need to know where each one lives." } ]);

useCases("find", { intro: "<p>Use <code>find</code> when you know <b>something about a file</b> (name, age, size, owner) but not exactly where it is.</p>", sections: [
  { t: "Which logs changed in the last hour?", s: "something started failing at 10:00. Which files were written since then?", c: "find /var/log/fix -mmin -60 -type f", why: "Shows exactly which files are active right now." },
  { t: "What's eating the disk?", c: "find /var/log -type f -size +500M -exec ls -lh {} \\;", why: "Lists every file over 500 MB with its size: the usual suspects when a disk fills." },
  { t: "Old logs past retention", c: ["find /var/log/fix/archive -name '*.gz' -mtime +30", "find /var/log/fix/archive -name '*.gz' -mtime +30 -delete"], why: "Run it without <code>-delete</code> first to see what would go.", warn: "<code>-delete</code> is permanent. Always do the dry run first." },
  { t: "Find every config that mentions the old IP", s: "the counterparty moved from 10.10.1.21 to 10.10.1.20.", c: "find /opt/fix -name '*.cfg' -exec grep -l '10.10.1.21' {} +", why: "Combines find (which files) with grep (what's in them)." } ],
  takeaway: "<code>find</code> narrows down by attributes; pair it with <code>-exec</code> or <code>grep</code> to act on the results." });

useCases("grep", { intro: "<p><code>grep</code> is the most-used command in FIX support: every investigation starts with \"find the lines that mention X\".</p>", sections: [
  { t: "Find the rejects", s: "the client says orders are being rejected.", c: "grep '35=3' session.log", why: "35=3 is a session-level Reject. Add <code>-c</code> to count them, or search <code>35=j</code> for business rejects." },
  { t: "Follow one order through the log", s: "the client asks about order ORD-1002.", c: "grep 'ORD-1002' session.log", why: "Every message with that ClOrdID: the NewOrderSingle, the acks, the fills, the cancels." },
  { t: "See what happened around an error", c: "grep -n -B 2 -A 2 'Logout' session.log", why: "<code>-B</code> and <code>-A</code> show lines before and after, and <code>-n</code> adds line numbers, so you can see what led to the logout." },
  { t: "Search every log at once", c: "grep -r 'SenderCompID=CLIENT_ABC' /opt/fix/config", why: "<code>-r</code> searches the whole directory tree, which is how you find which config holds a session." },
  { t: "Filter out the noise", c: "grep -v '35=0' session.log", why: "<code>-v</code> inverts the match. Heartbeats (35=0) hide the interesting messages." } ],
  takeaway: "Start broad (<code>grep ORD-1002</code>), then narrow with <code>-c</code>, <code>-v</code>, <code>-A/-B</code> and <code>-E</code>." });

useCases("cat", [
  { t: "Read a short config", c: "cat /opt/fix/config/session.cfg", why: "For small files, cat is the fastest way to see everything." },
  { t: "Spot hidden characters", s: "a setting looks right but isn't picked up.", c: "cat -A session.cfg", o: "SocketConnectPort=9876^M$", why: "<code>^M</code> is a Windows carriage return. <code>-A</code> shows invisible characters, and in FIX logs SOH shows up as <code>^A</code>." },
  { t: "Number the lines for a ticket", c: "cat -n session.cfg", why: "\"See line 14\" is clearer than \"the line about the port\"." } ]);

useCases("less", [
  { t: "Read a 2 GB log without freezing", c: "less session.log", why: "less doesn't load the whole file. <code>G</code> jumps to the end, <code>g</code> to the start." },
  { t: "Search inside the file", c: "less +/35=5 session.log", why: "Opens at the first Logout. Press <code>n</code> for the next match and <code>N</code> for the previous one." },
  { t: "Follow live, then stop and scroll", c: "less +F session.log", why: "<code>Shift+F</code> follows like tail -f. <code>Ctrl+C</code> stops following so you can scroll back and search." } ]);

useCases("head", [
  { t: "What's at the top of the log?", c: "head -n 20 session.log", why: "See the startup banner, version and first Logon of the day." },
  { t: "Peek at a huge CSV header", c: "head -1 trades-export.csv", why: "Shows the column names without opening a huge file." } ]);

useCases("tail", { sections: [
  { t: "Watch the session live", s: "the counterparty is about to reconnect.", c: "tail -F session.log", why: "You see the Logon (35=A) and the first heartbeats as they happen. <code>-F</code> keeps following even if the log rotates." },
  { t: "Watch only what matters", c: "tail -F session.log | grep --line-buffered -E '35=(3|5|j)'", why: "Live view of rejects and logouts only." },
  { t: "What just happened?", c: "tail -n 100 app.log", why: "The last 100 lines usually hold the stack trace after a crash." } ],
  takeaway: "Use <code>-F</code>, not <code>-f</code>, on logs that rotate." });

useCases("zcat", [
  { t: "Read yesterday's compressed log", s: "the client asks about an order from yesterday; the log is already gzipped.", c: "zcat session.log.2026-12-18.gz | less", why: "No need to unzip to disk, which may be full anyway." },
  { t: "Count yesterday's messages", c: "zcat session.log.2026-12-18.gz | wc -l", why: "Pipe compressed logs into any tool." } ]);

useCases("zgrep", [
  { t: "Search a week of archives at once", c: "zgrep 'ORD-1002' /var/log/fix/archive/session.log.*.gz", why: "grep across compressed files, with the filename shown on each match." },
  { t: "When did the rejects start?", c: "zgrep -c '35=3' session.log.2026-12-1*.gz", why: "A count per day shows when the problem began." } ]);
