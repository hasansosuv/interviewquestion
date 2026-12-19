# Linux Commands for FIX Engineers

> **Try it interactively:** [linux-academy.html](linux-academy.html) is an interactive Linux academy with lessons, a command builder, challenges and a quiz covering every command in these notes and in RA-linux-networking.md. Download the repo and open the file in a browser.

Examples use these values:

- FIX log: `/var/log/fix/session.log`
- Application log: `/var/log/ra-hub/application.log`
- FIX configuration: `/opt/fix/config/`
- Remote server: `10.10.1.20`

<details>
<summary><b>1. File and directory management</b></summary>

<dl><dd>
<br>

| Command   | Purpose                                  | Example                          |
| --------- | ---------------------------------------- | -------------------------------- |
| `ls -ltr` | List files, oldest first                 | `ls -ltr /var/log/fix/`          |
| `ls -lh`  | Show human-readable file sizes           | `ls -lh`                         |
| `pwd`     | Show current directory                   | `pwd`                            |
| `cd`      | Change directory                         | `cd /var/log/fix/`               |
| `mkdir`   | Create directory                         | `mkdir backup`                   |
| `cp`      | Copy files                               | `cp session.log session.log.bak` |
| `mv`      | Move or rename files                     | `mv old.log new.log`             |
| `rm`      | Delete files                             | `rm old.log`                     |
| `touch`   | Create an empty file or update timestamp | `touch test.log`                 |
| `file`    | Identify file type                       | `file session.log`               |

</dd></dl>

</details>

<details>
<summary><b>2. Finding files and directories</b></summary>

<dl><dd>
<br>

| Command   | Purpose                                  | Example                             |
| --------- | ---------------------------------------- | ----------------------------------- |
| `find`    | Find files by name                       | `find /var/log -name "session.log"` |
| `find`    | Find all FIX logs                        | `find /var/log -name "*.log"`       |
| `find`    | Find files modified in last 24 hours     | `find /var/log -mtime -1`           |
| `find`    | Find files modified in last hour         | `find /var/log/fix -type f -mmin -60` |
| `find`    | Find files larger than 1 GB              | `find /var/log -size +1G`           |
| `locate`  | Quickly search filenames                 | `locate session.log`                |
| `which`   | Find executable location                 | `which java`                        |
| `whereis` | Find binary, source and manual locations | `whereis java`                      |

</dd></dl>

</details>

<details>
<summary><b>3. Searching FIX logs using grep</b></summary>

<dl><dd>
<br>

This is one of the most important command groups for FIX engineers.

| Command   | Purpose                        | Example                                           |
| --------- | ------------------------------ | ------------------------------------------------- |
| `grep`    | Search for text                | `grep "Reject" session.log`                       |
| `grep -i` | Case-insensitive search        | `grep -i "reject" session.log`                    |
| `grep -n` | Show line numbers              | `grep -n "Logout" session.log`                    |
| `grep -v` | Exclude matching lines         | `grep -v "Heartbeat" session.log`                 |
| `grep -c` | Count matching lines           | `grep -c "35=8" session.log`                      |
| `grep -o` | Print only matched text        | `grep -o $'35=[^\001]*' session.log`                 |
| `grep -E` | Search using multiple patterns | `grep -E "Reject\|Logout\|Disconnect" session.log` |
| `grep -r` | Search recursively             | `grep -r "SenderCompID" /opt/fix/`                |
| `grep -A` | Show lines after match         | `grep -A 5 "ERROR" application.log`               |
| `grep -B` | Show lines before match        | `grep -B 5 "ERROR" application.log`               |
| `grep -C` | Show context around match      | `grep -C 5 "ERROR" application.log`               |

**Practical FIX examples**

Count Execution Reports:

```
grep -c "35=8" session.log
```

Find Logout messages:

```
grep "35=5" session.log
```

Find rejected orders:

```
grep "39=8" session.log
```

Find messages for a particular counterparty:

```
grep "TargetCompID=ABC" session.log
```

Count occurrences of each FIX message type:

```
grep -o $'35=[^\001]*' session.log | sort | uniq -c
```

Count New Order Single (`35=D`) and Order Cancel Request (`35=F`) messages:

```
grep -c "35=D" session.log
grep -c "35=F" session.log
```

> **Note:** The simple `grep` examples work as they are because the tags are plain text. Real FIX logs separate fields with the SOH character (`\001`), so patterns that stop at the end of a field use `$'35=[^\001]*'` instead of `|`. The examples assume one FIX message per line.

</dd></dl>

</details>

<details>
<summary><b>4. Reading and monitoring logs</b></summary>

<dl><dd>
<br>

| Command   | Purpose                                   | Example                       |
| --------- | ----------------------------------------- | ----------------------------- |
| `cat`     | Display complete file                     | `cat session.log`             |
| `less`    | Read large files page by page             | `less session.log`            |
| `head`    | Show first lines                          | `head -20 session.log`        |
| `tail`    | Show last lines                           | `tail -50 session.log`        |
| `tail -f` | Monitor log continuously                  | `tail -f session.log`         |
| `tail -F` | Follow log even after rotation/recreation | `tail -F session.log`         |
| `zcat`    | Read compressed log files                 | `zcat session.log.gz`         |
| `zgrep`   | Search compressed logs                    | `zgrep "35=5" session.log.gz` |

**Check live FIX traffic:**

```
tail -f /var/log/fix/session.log
```

**Monitor only rejected orders:**

```
tail -f session.log | grep "39=8"
```

</dd></dl>

</details>

<details>
<summary><b>5. File transfer between servers</b></summary>

<dl><dd>
<br>

| Command  | Purpose                          | Example                                          |
| -------- | -------------------------------- | ------------------------------------------------ |
| `scp`    | Copy file to another server      | `scp session.log user@10.10.1.20:/tmp/`          |
| `scp`    | Download file from remote server | `scp user@10.10.1.20:/var/log/fix/session.log .` |
| `scp -r` | Copy directory recursively       | `scp -r config/ user@10.10.1.20:/tmp/`           |
| `rsync`  | Efficient file synchronisation   | `rsync -av session.log user@10.10.1.20:/tmp/`    |
| `sftp`   | Interactive file transfer        | `sftp user@10.10.1.20`                           |

Example: download a FIX log from another server to your current directory:

```
scp rapid@10.10.1.20:/var/log/fix/session.log .
```

</dd></dl>

</details>

<details>
<summary><b>6. Disk space and storage</b></summary>

<dl><dd>
<br>

| Command               | Purpose                       | Example                                |
| --------------------- | ----------------------------- | -------------------------------------- |
| `df -h`               | Check filesystem disk space   | `df -h`                                |
| `du -sh`              | Check directory size          | `du -sh /var/log/fix/`                 |
| `du -h --max-depth=1` | Check sizes of subdirectories | `du -h --max-depth=1 /var/log/`        |
| `ls -lh`              | Check individual file sizes   | `ls -lh`                               |
| `find`                | Find large files              | `find / -type f -size +1G 2>/dev/null` |
| `df -i`               | Check inode usage             | `df -i`                                |

Example: identify which log directory is consuming the most space:

```
du -h --max-depth=1 /var/log/
```

</dd></dl>

</details>

<details>
<summary><b>7. Process and service monitoring</b></summary>

<dl><dd>
<br>

| Command            | Purpose                      | Example                   |
| ------------------ | ---------------------------- | ------------------------- |
| `ps -ef`           | List running processes       | `ps -ef`                  |
| `ps aux`           | Detailed process information | `ps aux`                  |
| `top`              | Live CPU and memory usage    | `top`                     |
| `htop`             | Interactive process monitor  | `htop`                    |
| `pgrep`            | Find process by name         | `pgrep -af java`          |
| `kill`             | Send signal to process       | `kill 1234`               |
| `kill -9`          | Forcefully terminate process | `kill -9 1234`            |
| `systemctl status` | Check service status         | `systemctl status ra-hub` |
| `journalctl`       | Read systemd service logs    | `journalctl -u ra-hub`    |

</dd></dl>

</details>

<details>
<summary><b>8. Active connections and session checks</b></summary>

<dl><dd>
<br>

| Command                    | Purpose                          | Example                    |
| -------------------------- | -------------------------------- | -------------------------- |
| `ss -ltnp`                 | Show listening TCP ports         | `ss -ltnp`                 |
| `ss -tnp`                  | Show TCP connections             | `ss -tnp`                  |
| `ss -tn state established` | Show established TCP connections | `ss -tn state established` |
| `lsof -i :9876`            | Find process using a port        | `lsof -i :9876`            |
| `netstat -an`              | Display network connections      | `netstat -an`              |

Example: check whether a FIX connection is established on port 9876:

```
ss -tnp | grep 9876
```

Example: find which process is listening on the FIX port:

```
sudo ss -ltnp | grep 9876
```

</dd></dl>

</details>

<details>
<summary><b>9. System information and permissions</b></summary>

<dl><dd>
<br>

| Command       | Purpose                          | Example                         |
| ------------- | -------------------------------- | ------------------------------- |
| `hostname`    | Show server hostname             | `hostname`                      |
| `uptime`      | Show system uptime and load      | `uptime`                        |
| `free -h`     | Check memory usage               | `free -h`                       |
| `date`        | Check server date/time           | `date`                          |
| `timedatectl` | Check timezone and time sync     | `timedatectl`                   |
| `who`         | Show logged-in users             | `who`                           |
| `chmod`       | Change file permissions          | `chmod 640 session.log`         |
| `chown`       | Change file ownership            | `chown rapid:rapid session.log` |
| `sudo`        | Execute with elevated privileges | `sudo systemctl status ra-hub`  |

</dd></dl>

</details>

<details>
<summary><b>10. Text processing: awk, sed, cut, sort and uniq</b></summary>

<dl><dd>
<br>

These are especially useful when analysing large FIX logs.

| Command   | Purpose                        | Example                              |
| --------- | ------------------------------ | ------------------------------------ |
| `awk`     | Extract columns or fields      | `awk '{print $1}' session.log`       |
| `sed`     | Replace text                   | `sed 's/ERROR/WARNING/g' app.log`    |
| `cut`     | Extract delimited fields       | `cut -d$'\001' -f1,2 session.log`       |
| `sort`    | Sort output                    | `sort messages.txt`                  |
| `uniq`    | Remove consecutive duplicates  | `sort messages.txt \| uniq`          |
| `uniq -c` | Count repeated values          | `sort messages.txt \| uniq -c`       |
| `wc -l`   | Count lines                    | `wc -l session.log`                  |
| `tr`      | Translate or remove characters | `tr -d '\r' < session.log`           |

### Practical examples with dummy FIX messages

Real FIX logs use the **SOH** character (ASCII `0x01`, octal `\001`) as the field separator. Many tools show it as `^A`, and it is invisible in a normal terminal. The dummy `session.log` below is shown with `^A` for each SOH. Each line has a timestamp followed by one FIX message.

```
2026-12-19 09:30:00 8=FIX.4.2^A9=70^A35=A^A34=1^A49=CLIENT1^A56=BROKER^A98=0^A108=30^A10=101^A
2026-12-19 09:30:05 8=FIX.4.2^A9=95^A35=D^A34=2^A49=CLIENT1^A56=BROKER^A11=ORD1^A55=AAPL^A54=1^A38=100^A44=150.25^A10=102^A
2026-12-19 09:30:05 8=FIX.4.2^A9=110^A35=8^A34=2^A49=BROKER^A56=CLIENT1^A11=ORD1^A37=EX1^A39=0^A55=AAPL^A54=1^A38=100^A10=103^A
2026-12-19 09:30:20 8=FIX.4.2^A9=95^A35=D^A34=3^A49=CLIENT1^A56=BROKER^A11=ORD2^A55=MSFT^A54=2^A38=200^A44=310.50^A10=104^A
2026-12-19 09:30:20 8=FIX.4.2^A9=120^A35=8^A34=3^A49=BROKER^A56=CLIENT1^A11=ORD2^A39=8^A55=MSFT^A58=Insufficient buying power^A10=105^A
2026-12-19 09:30:35 8=FIX.4.2^A9=60^A35=0^A34=4^A49=CLIENT1^A56=BROKER^A10=106^A
2026-12-19 09:30:50 8=FIX.4.2^A9=95^A35=D^A34=5^A49=CLIENT1^A56=BROKER^A11=ORD3^A55=AAPL^A54=1^A38=50^A44=150.30^A10=107^A
2026-12-19 09:30:50 8=FIX.4.2^A9=110^A35=8^A34=4^A49=BROKER^A56=CLIENT1^A11=ORD3^A37=EX2^A39=2^A55=AAPL^A54=1^A38=50^A10=108^A
2026-12-19 09:31:10 8=FIX.4.2^A9=60^A35=5^A34=6^A49=CLIENT1^A56=BROKER^A10=109^A
```

The message types are: `35=A` Logon, `35=D` New Order Single, `35=8` Execution Report, `35=0` Heartbeat and `35=5` Logout.

How the tools handle SOH (run these in `bash` or `zsh`):

- `awk -F'\001'` splits on SOH.
- `cut -d$'\001'` splits on SOH. The `$'...'` form is needed because `cut` cannot take `\001` directly.
- `grep -o $'35=[^\001]*'` extracts a tag value, meaning everything up to the next SOH.
- `tr '\001' '|'` converts SOH to `|` so the log is readable.

The timestamp and `8=FIX.4.2` sit together in field 1, so `35=` is field 3.

**tr: make the log readable first (SOH to `|`)**

```
tr '\001' '|' < session.log | head -2
```

```
2026-12-19 09:30:00 8=FIX.4.2|9=70|35=A|34=1|49=CLIENT1|56=BROKER|98=0|108=30|10=101|
2026-12-19 09:30:05 8=FIX.4.2|9=95|35=D|34=2|49=CLIENT1|56=BROKER|11=ORD1|55=AAPL|54=1|38=100|44=150.25|10=102|
```

**awk: print the message type of every line**

```
awk -F'\001' '{print $3}' session.log
```

```
35=A
35=D
35=8
35=D
35=8
35=0
35=D
35=8
35=5
```

**awk: show only the New Order Single messages (ClOrdID, Symbol, Side, Qty, Price)**

```
awk -F'\001' '/35=D/ {print $7, $8, $9, $10, $11}' session.log
```

```
11=ORD1 55=AAPL 54=1 38=100 44=150.25
11=ORD2 55=MSFT 54=2 38=200 44=310.50
11=ORD3 55=AAPL 54=1 38=50 44=150.30
```

**awk: show rejected orders with the reject reason (Tag 39 = 8, Tag 58)**

```
grep "39=8" session.log | awk -F'\001' '{print $7, $8, $10}'
```

```
11=ORD2 39=8 58=Insufficient buying power
```

**awk: add up the total order quantity (Tag 38)**

```
awk -F'\001' '/35=D/ {split($10,a,"="); s+=a[2]} END {print "Total order qty:", s}' session.log
```

```
Total order qty: 350
```

**cut: extract only ClOrdID and Symbol from the orders**

```
grep "35=D" session.log | cut -d$'\001' -f7,8 | tr '\001' '|'
```

```
11=ORD1|55=AAPL
11=ORD2|55=MSFT
11=ORD3|55=AAPL
```

**sort and uniq: count messages by type**

```
grep -o $'35=[^\001]*' session.log | sort | uniq -c
```

```
   1 35=0
   1 35=5
   3 35=8
   1 35=A
   3 35=D
```

Add `sort -rn` to put the most frequent first:

```
grep -o $'35=[^\001]*' session.log | sort | uniq -c | sort -rn
```

```
   3 35=D
   3 35=8
   1 35=A
   1 35=5
   1 35=0
```

**sort and uniq: count messages per sender (Tag 49)**

```
grep -o $'49=[^\001]*' session.log | sort | uniq -c
```

```
   3 49=BROKER
   6 49=CLIENT1
```

**sort and uniq: count orders per symbol**

```
grep "35=D" session.log | grep -o $'55=[^\001]*' | sort | uniq -c
```

```
   2 55=AAPL
   1 55=MSFT
```

`uniq` only removes consecutive duplicates, so always run `sort` before it.

**sed: replace SOH with ` | ` to make a line easier to read**

```
sed $'s/\001/ | /g' session.log | head -1
```

```
2026-12-19 09:30:00 8=FIX.4.2 | 9=70 | 35=A | 34=1 | 49=CLIENT1 | 56=BROKER | 98=0 | 108=30 | 10=101 |
```

**tr: print each tag on its own line (pretty-print a single message)**

```
sed -n 2p session.log | tr '\001' '\n'
```

```
2026-12-19 09:30:05 8=FIX.4.2
9=95
35=D
34=2
49=CLIENT1
56=BROKER
11=ORD1
55=AAPL
54=1
38=100
44=150.25
10=102
```

**sed: mask a value before sharing the log**

```
sed 's/49=CLIENT1/49=XXXX/' session.log | sed -n 2p | tr '\001' '|'
```

```
2026-12-19 09:30:05 8=FIX.4.2|9=95|35=D|34=2|49=XXXX|56=BROKER|11=ORD1|55=AAPL|54=1|38=100|44=150.25|10=102|
```

**sed: print a single line (here line 5, the rejected order)**

```
sed -n '5p' session.log | tr '\001' '|'
```

```
2026-12-19 09:30:20 8=FIX.4.2|9=120|35=8|34=3|49=BROKER|56=CLIENT1|11=ORD2|39=8|55=MSFT|58=Insufficient buying power|10=105|
```

> **Note:** These examples assume one FIX message per line. The field numbers (`$7`, `$10`, `-f7,8`) depend on which tags a message contains and in what order, so check a real line first (`tr '\001' '|'`) or search by tag with `grep -o $'tag=[^\001]*'` instead of relying on positions.

</dd></dl>

</details>

<details>
<summary><b>11. Archive and compression commands</b></summary>

<dl><dd>
<br>

| Command     | Purpose                    | Example                       |
| ----------- | -------------------------- | ----------------------------- |
| `tar -cvf`  | Create archive             | `tar -cvf logs.tar logs/`     |
| `tar -xvf`  | Extract archive            | `tar -xvf logs.tar`           |
| `tar -czvf` | Create compressed archive  | `tar -czvf logs.tar.gz logs/` |
| `tar -xzvf` | Extract compressed archive | `tar -xzvf logs.tar.gz`       |
| `gzip`      | Compress file              | `gzip session.log`            |
| `gunzip`    | Decompress file            | `gunzip session.log.gz`       |

</dd></dl>

</details>
