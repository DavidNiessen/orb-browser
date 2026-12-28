#!/usr/bin/env bash
# Fetches the pinned Chromium with its tools and packs it for the other machines.
source "$(dirname "$0")/common.sh"
prepare
cd $work
git clone -q --depth 1 https://chromium.googlesource.com/chromium/tools/depot_tools.git
export PATH=$work/depot_tools:$PATH DEPOT_TOOLS_METRICS=0
mkdir -p c source
cat > c/.gclient <<G
solutions = [{"name": "src", "url": "https://chromium.googlesource.com/chromium/src.git@$version", "managed": False, "custom_vars": {"checkout_pgo_profiles": True}}]
G
cd c
say "Fetching Chromium $version"
gclient sync --no-history --nohooks -j8 > $work/sync.log 2>&1 || { tail -50 $work/sync.log; exit 1; }
sudo src/build/install-build-deps.sh --no-prompt --no-chromeos-fonts --no-arm > $work/deps.log 2>&1 || tail -30 $work/deps.log
gclient runhooks > $work/hooks.log 2>&1 || { tail -50 $work/hooks.log; exit 1; }
# V8's own profiles belong to an official build, but no hook fetches them.
(cd src && vpython3 v8/tools/builtins-pgo/download_profiles.py download --depot-tools third_party/depot_tools --check-v8-revision)
say "Packing $(du -sh . | cut -f1)"
tar --exclude-vcs -cf - src | zstd -T0 -3 -q -o $work/source/source.tar.zst
say "Packed: $(du -h $work/source/source.tar.zst | cut -f1)"

# Two checks before eight machines start: is the work split well, and does the
# cache return a file that was compiled before?
install_ccache
generate
python3 "$here/split.py" "$out" 8
file=obj/third_party/zlib/zlib/adler32.o
for _ in 1 2; do
  rm -f "$out/$file"
  "$src/third_party/ninja/ninja" -C "$out" $file | tail -1
done
ccache --show-stats
ccache --print-stats | grep -qE '^(direct|preprocessed)_cache_hit\s+[1-9]' || { echo "::error::The cache returned nothing."; exit 1; }
