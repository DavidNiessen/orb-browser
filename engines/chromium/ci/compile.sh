#!/usr/bin/env bash
# Compiles one of several equal parts into the cache: compile.sh <part> <parts>
source "$(dirname "$0")/common.sh"
part=$1
parts=$2
prepare
install_ccache
say "Unpacking"
unpack_source
cd "$src"
ninja=third_party/ninja/ninja
# The files of the browser itself, without the tools that the build makes for
# its own use. Every machine makes the same list and takes every n-th file.
$ninja -C out/o -t inputs chrome | grep -E '^(\./)?obj/.*\.o$' | LC_ALL=C sort -u > $work/all.txt
awk -v p="$part" -v n="$parts" 'NR % n == p % n' $work/all.txt > $work/mine.txt
say "$(wc -l < $work/mine.txt) of $(wc -l < $work/all.txt) files"
watch_memory
# A job may run for 6 hours. It stops by itself before that and keeps its work.
code=0
mapfile -t files < $work/mine.txt
timeout -s INT "${MINUTES:-270}m" $ninja -C out/o "${files[@]}" > $work/build.log 2>&1 || code=$?
say "Ended with code $code"
tail -c 1500 $work/build.log
report_memory
ccache --show-stats --verbose
mkdir -p $work/part
cp out/o/.ninja_log "$work/part/ninja-$part.log"
tar -cf "$work/part/cache-$part.tar" -C $work ccache
say "Packed: $(du -h "$work/part/cache-$part.tar" | cut -f1)"
# 124: the time was up. The last machine compiles what is missing.
((code == 0 || code == 124))
