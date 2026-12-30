"""Splits the files of the browser into equal parts, one for each machine.

    split.py <build folder> <parts>          prints what each part has to do
    split.py <build folder> <parts> <part>   prints the files of one part

The name of a file decides which machine compiles it. When a new version adds or
removes files, all others stay where they were, and kept parts still fit.

A file can only be compiled after the build has made what it includes, and some
of that is made by tools which the build compiles first. Some of these tools
contain a large piece of the browser, and only a few files wait for them. Every
machine that gets one such file compiles the whole piece again, so they are left
to the last machine, which has all the other files by then.
"""

import collections
import os
import re
import sys
import zlib

WORD = re.compile(r"(?:\$.|[^\s$])+")
RULE = re.compile(r"build ((?:\$.|[^$:])*):\s*(.*)$")


def plain(name):
    return re.sub(r"\$(.)", r"\1", name).removeprefix("./")


def read(folder):
    """Returns the steps of the build as (rule, results, needed names)."""
    steps = []
    waiting, seen = ["build.ninja"], set()
    while waiting:
        file = waiting.pop()
        if file in seen:
            continue
        seen.add(file)
        # Some names in the source are not valid UTF-8. They pass through unchanged.
        with open(os.path.join(folder, file), encoding="utf8", errors="surrogateescape") as f:
            text = f.read().replace("$\n", "")
        for line in text.split("\n"):
            if line.startswith(("subninja ", "include ")):
                waiting.append(plain(line.split(" ", 1)[1]))
            elif match := RULE.match(line):
                results = [plain(w) for w in WORD.findall(match[1]) if w != "|"]
                rule, *needs = WORD.findall(match[2])
                # What follows |@ is only checked, and not needed first.
                if "|@" in needs:
                    needs = needs[: needs.index("|@")]
                steps.append((rule, results, [plain(w) for w in needs if w not in ("|", "||")]))
    return steps


def main():
    folder, parts = sys.argv[1], int(sys.argv[2])
    steps = read(folder)
    made_by = {name: i for i, (_, results, _) in enumerate(steps) for name in results}
    needs = [[made_by[n] for n in names if n in made_by] for _, _, names in steps]
    is_object = [results[0].endswith((".o", ".obj")) for _, results, _ in steps]

    def everything_for(start):
        found, todo = set(start), list(start)
        while todo:
            for i in needs[todo.pop()]:
                if i not in found:
                    found.add(i)
                    todo.append(i)
        return found

    def objects(found):
        return sum(is_object[i] for i in found)

    browser = everything_for([made_by["chrome.exe" if "chrome.exe" in made_by else "chrome"]])
    # Only the browser's own files, without those of tools for the build machine.
    files = sorted((i for i in browser if is_object[i] and steps[i][1][0].startswith("obj/")), key=lambda i: steps[i][1][0])

    used_by = collections.defaultdict(list)
    for i in browser:
        for n in needs[i]:
            used_by[n].append(i)
    late = set()
    for i in browser:
        name, rule = steps[i][1][0], steps[i][0]
        # Programs only. The browser itself is not needed by any file.
        if not rule.endswith("link") or rule.endswith("alink") or not used_by[i]:
            continue
        size = objects(everything_for([i]))
        found, todo = {i}, [i]
        while todo:
            for user in used_by[todo.pop()]:
                if user not in found:
                    found.add(user)
                    todo.append(user)
        waiting = {f for f in found if is_object[f]}
        # Worth it only when a large tool is made for the sake of a few files.
        if not waiting or size < 100 * len(waiting):
            continue
        print(f"{name} needs {size} files, and {len(waiting)} files wait for it", file=sys.stderr)
        late |= waiting
    files = [i for i in files if i not in late]
    shares = [[] for _ in range(parts)]
    for i in files:
        shares[zlib.crc32(steps[i][1][0].encode("utf8", "surrogateescape")) % parts].append(i)
    if len(sys.argv) > 3:
        print("\n".join(steps[i][1][0] for i in shares[int(sys.argv[3]) - 1]))
        return
    print(f"{len(files)} files in {parts} parts, {len(late)} files for the last machine")
    most = 0
    for n, share in enumerate(shares, 1):
        count = objects(everything_for(share))
        most = max(most, count)
        print(f"Part {n}: {len(share)} files, {count} with those that must be made first")
    if most > len(files) / 2:
        sys.exit("One part needs more than half of all files. The split does not work.")


main()
