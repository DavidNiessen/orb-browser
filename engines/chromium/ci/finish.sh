#!/usr/bin/env bash
# Collects all parts, does the last step and makes an installable package.
source "$(dirname "$0")/common.sh"
prepare
install_ccache
for file in $work/parts/cache-*.tar; do
  tar -xf "$file" -C $work
  rm "$file"
done
ccache --zero-stats > /dev/null
say "Unpacking"
unpack_source
cd "$src"
watch_memory
code=0
timeout -s INT "${MINUTES:-300}m" third_party/ninja/ninja -C out/o chrome chrome/installer/linux:unstable_deb > $work/build.log 2>&1 || code=$?
say "Ended with code $code"
tail -c 3000 $work/build.log
report_memory
ccache --show-stats --verbose
echo "The longest steps, in seconds:"
awk -F'\t' 'NR > 1 {print int(($2 - $1) / 1000), $4}' out/o/.ninja_log | sort -rn > $work/steps.txt
head -15 $work/steps.txt
df -h $work
mkdir -p $work/result
cp out/o/.ninja_log $work/memory.log $work/result/
cp out/o/*.deb $work/result/ || true
ls -lh $work/result out/o/chrome || true
exit "$code"
