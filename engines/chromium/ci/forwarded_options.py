"""Lists the compiler options that ccache leaves out on Windows.

    forwarded_options.py <build folder>

Chromium passes some options as /clang:<option>. ccache does not keep files that
are compiled with such an option, unless it is told to ignore them. Then a
changed option would go unnoticed and an outdated file could come back. This
list becomes part of every comparison, so a new combination of options empties
the cache. What it does not notice: a file that moves from one combination in
the list to another, with nothing else about it changed.
"""

import pathlib
import re
import sys

found = set()
for file in pathlib.Path(sys.argv[1]).rglob("*.ninja"):
    for line in file.read_text(encoding="utf8", errors="surrogateescape").split("\n"):
        options = re.findall(r"\s/clang\$?:(-\S+)", line)
        if options:
            found.add(" ".join(options))
print("\n".join(sorted(found)))
