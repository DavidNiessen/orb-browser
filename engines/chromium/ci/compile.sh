#!/usr/bin/env bash
# Compiles one of several equal parts into the cache: compile.sh <part> <parts>
source "$(dirname "$0")/common.sh"
part=$1
parts=$2
prepare
install_ccache
# With the parts of an earlier build, only what changed is compiled and kept.
unpack_parts $work/base
# ccache also touches what it only reads, so new files are told by their number.
list_cache() { (cd $work && find ccache -type f -printf '%i %p\n' | LC_ALL=C sort); }
list_cache > $work/before.txt
say "Unpacking"
unpack_source
cd "$src"
ninja=third_party/ninja/ninja
python3 "$here/split.py" out/o "$parts" "$part" > $work/mine.txt
say "$(wc -l < $work/mine.txt) files"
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
list_cache | LC_ALL=C comm -13 $work/before.txt - | cut -d' ' -f2- > $work/new.txt
tar -cf "$work/part/cache-$part.tar" -C $work -T $work/new.txt
say "Packed: $(du -h "$work/part/cache-$part.tar" | cut -f1)"
# 124: the time was up. The last machine compiles what is missing.
((code == 0 || code == 124))
