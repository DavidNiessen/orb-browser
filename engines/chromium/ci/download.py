"""Runs a download and starts it again when it fails or stands still.

download.py <minutes per try> <folder to empty before another try, or -> <command>...

A complete download of Chromium takes less than ten minutes. One stood still
without an error until GitHub cancelled the job after 90 minutes.
"""
import os
import shutil
import signal
import stat
import subprocess
import sys

TRIES = 3


def stop(process):
    """Stops the command together with everything it has started."""
    if os.name == "nt":
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(process.pid)], capture_output=True)
    else:
        os.killpg(process.pid, signal.SIGKILL)
    process.wait()


def writable(function, path, _):
    """Git's own files are write-protected, and Windows does not delete such files."""
    os.chmod(path, stat.S_IWRITE)
    function(path)


def main():
    minutes, folder, command = float(sys.argv[1]), sys.argv[2], sys.argv[3:]
    # A transfer of less than 1 KB a second for a minute ends with an error,
    # and gclient then repeats only that one.
    environment = {**os.environ, "GIT_HTTP_LOW_SPEED_LIMIT": "1000", "GIT_HTTP_LOW_SPEED_TIME": "60"}
    # The commands of depot_tools are .bat files on Windows.
    command[0] = shutil.which(command[0]) or command[0]
    for number in range(1, TRIES + 1):
        with open("download.log", "wb") as log:
            process = subprocess.Popen(command, stdout=log, stderr=subprocess.STDOUT, env=environment, start_new_session=os.name != "nt")
            try:
                code = process.wait(minutes * 60)
            except subprocess.TimeoutExpired:
                stop(process)
                code = f"no end after {minutes:g} minutes"
        if code == 0:
            return 0
        with open("download.log", encoding="utf-8", errors="replace") as log:
            print("".join(log.readlines()[-50:]))
        print(f"Try {number} of {TRIES} failed: {code}", flush=True)
        if folder != "-" and os.path.isdir(folder):
            shutil.rmtree(folder, **{"onexc" if sys.version_info >= (3, 12) else "onerror": writable})
    return 1


if __name__ == "__main__":
    sys.exit(main())
