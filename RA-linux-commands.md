# Linux Commands for FIX Engineers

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
| `grep -o` | Print only matched text        | `grep -o "35=[^\|]*" session.log`                 |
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
grep -o "35=[^|]*" session.log | sort | uniq -c
```

Count New Order Single (`35=D`) and Order Cancel Request (`35=F`) messages:

```
grep -c "35=D" session.log
grep -c "35=F" session.log
```

> **Note:** The examples assume the log contains readable FIX tags, uses `|` as the field separator and has one FIX message per line. Actual FIX logs often use the SOH delimiter, which requires a different search pattern.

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
| `cut`     | Extract delimited fields       | `cut -d'\|' -f1,2 session.log`       |
| `sort`    | Sort output                    | `sort messages.txt`                  |
| `uniq`    | Remove consecutive duplicates  | `sort messages.txt \| uniq`          |
| `uniq -c` | Count repeated values          | `sort messages.txt \| uniq -c`       |
| `wc -l`   | Count lines                    | `wc -l session.log`                  |
| `tr`      | Translate or remove characters | `tr -d '\r' < session.log`           |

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
