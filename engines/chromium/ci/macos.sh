#!/bin/bash
# The build on GitHub's Macs: macos.sh source, compile <part> <parts> <round> or finish.
# See common.sh for the same steps on Linux. These machines have 3 processors,
# 7 GB of memory and the old Bash 3.2.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
version=${CHROMIUM_VERSION:-$(tr -d '\r\n ' < "$here/../VERSION")}
work=$WORK
src=$work/c/src
out=$src/out/o
ninja=$src/third_party/ninja/ninja
xcode=/Applications/Xcode_26.6.app
export CCACHE_DIR=$work/ccache
# Every machine has its own copy of the compiler with its own date, so the cache
# compares contents. The builds do not use the date and time of compiling.
export CCACHE_COMPILERCHECK=content CCACHE_SLOPPINESS=time_macros CCACHE_NOHASHDIR=1
export CCACHE_MAXSIZE=60G CCACHE_COMPRESSLEVEL=3
export PATH=$work/bin:$PATH DEPOT_TOOLS_METRICS=0

say() { echo "$(date -u +%H:%M:%S) $*"; }
free_storage() { df -g "$work" | tail -1 | awk '{print $4}'; }

# The large storage is not promised by GitHub, so it is checked first.
prepare() {
  say "$(free_storage) GB of storage free before removing anything"
  local keep app
  keep=$(cd $xcode && pwd -P)
  for app in /Applications/Xcode*.app; do
    if [[ -L $app || $app == "$keep" ]]; then continue; fi
    sudo rm -rf "$app"
  done
  sudo xcode-select -s "$keep"
  xcrun simctl runtime delete all > /dev/null 2>&1 || true
  sudo rm -rf ~/Library/Android ~/hostedtoolcache ~/.dotnet /usr/local/share/dotnet /Library/Developer/CoreSimulator/Caches
  # Apple delivers the tools for its graphics language separately.
  xcrun metal --version > /dev/null 2>&1 || xcodebuild -downloadComponent MetalToolchain | tail -1
  xcrun metal --version | head -1
  say "$(free_storage) GB of storage free, $(sysctl -n hw.ncpu) processors, $(($(sysctl -n hw.memsize) / 1073741824)) GB of memory, $(xcodebuild -version | tr '\n' ' ')"
  if (($(free_storage) < 70)); then
    echo "::error::Only $(free_storage) GB of storage are free. The build needs 70."
    exit 1
  fi
}

install_ccache() {
  local name=ccache-4.14.4-darwin
  mkdir -p "$work/bin" "$work/ccache-files"
  curl -sSfL -o "$work/ccache.tar.gz" "https://github.com/ccache/ccache/releases/download/v4.14.4/$name.tar.gz"
  echo "de1429cbcd37d761c5b01153aa99f6f7df7b9a6796d0bd6661bea72782954c72  $work/ccache.tar.gz" | shasum -a 256 -c -
  tar -xzf "$work/ccache.tar.gz" -C "$work/ccache-files"
  cp "$(find "$work/ccache-files" -name ccache -type f | head -1)" "$work/bin/ccache"
  ccache --version | head -1
}

generate() {
  mkdir -p "$out"
  cp "$here/../args/macos-ci.gn" "$out/args.gn"
  (cd "$src" && buildtools/mac/gn gen out/o)
}

# ccache also touches what it only reads, so new files are told by their number.
list_cache() { (cd "$work" && find ccache -type f -print0 | xargs -0 stat -f '%i %N' | LC_ALL=C sort); }

# Puts the parts of an earlier build into the cache, then those of the other
# machines. Both have the same names, so each has its own folder.
unpack_parts() {
  local file
  for file in "$work"/base/cache-*.tar "$work"/parts/cache-*.tar; do
    [[ -e $file ]] || continue
    gtar -xf "$file" -C "$work"
    rm "$file"
  done
  mkdir -p "$CCACHE_DIR"
  ccache --zero-stats > /dev/null
  list_cache > "$work/before.txt"
  say "In the cache: $(du -sh "$CCACHE_DIR" | cut -f1)"
}

# Packs only what this machine has added to the cache.
pack_part() {
  mkdir -p "$work/part"
  cp "$out/.ninja_log" "$work/part/ninja-$1.log"
  list_cache | LC_ALL=C comm -13 "$work/before.txt" - | cut -d' ' -f2- > "$work/new.txt"
  gtar -cf "$work/part/cache-$1.tar" -C "$work" -T "$work/new.txt"
  if [[ $code == 0 ]]; then echo "Every file of this part is compiled." > "$work/part/complete-$1.txt"; fi
  say "Packed: $(du -h "$work/part/cache-$1.tar" | cut -f1)"
}

unpack_source() {
  say "Unpacking"
  mkdir -p "$work/c"
  zstd -dc "$work/source/source.tar.zst" | gtar -xf - -C "$work/c"
  rm -r "$work/source"
  generate
}

# Runs ninja until it is done or the time is up, and notes the memory in use.
# The result is in $code, and $time_up says whether it was stopped.
run_ninja() {
  local minutes=$1 begin=$SECONDS pid
  shift
  code=0
  time_up=
  "$ninja" -C "$out" "$@" > "$work/build.log" 2>&1 &
  pid=$!
  while kill -0 $pid 2> /dev/null; do
    sleep 5
    echo "$(sysctl -n vm.swapusage | awk '{print int($6)}') $(ps -axo rss=,comm= | sort -rn | head -1)" >> "$work/memory.log"
    if [[ -z $time_up ]] && ((SECONDS - begin > minutes * 60)); then
      say "The time is up"
      time_up=yes
      kill -INT $pid
    fi
  done
  wait $pid || code=$?
  say "Ended with code $code after $(((SECONDS - begin) / 60)) minutes"
  tail -c 3000 "$work/build.log"
  echo "Most storage used as memory: $(sort -rn "$work/memory.log" | head -1 | cut -d' ' -f1) MB"
  echo "Largest process: $(sort -k2 -rn "$work/memory.log" | head -1 | awk '{print int($2 / 1024) " MB " $3}')"
  ccache --show-stats --verbose
}

source_step() {
  prepare
  cd "$work"
  python3 "$here/download.py" 5 depot_tools git clone --depth 1 https://chromium.googlesource.com/chromium/tools/depot_tools.git
  export PATH=$work/depot_tools:$PATH
  mkdir -p c source
  cat > c/.gclient <<G
solutions = [{"name": "src", "url": "https://chromium.googlesource.com/chromium/src.git@$version", "managed": False, "custom_vars": {"checkout_pgo_profiles": True}}]
G
  cd c
  say "Fetching Chromium $version"
  python3 "$here/download.py" 30 src gclient sync --no-history --nohooks -j8
  python3 "$here/download.py" 20 - gclient runhooks
  # V8's own profiles belong to an official build, but no hook fetches them.
  (cd src && vpython3 v8/tools/builtins-pgo/download_profiles.py download --depot-tools third_party/depot_tools --check-v8-revision)

  # Two checks before other machines start: is the work split well, and does the
  # cache return files that were compiled before?
  install_ccache
  generate
  python3 "$here/split.py" "$out" "$1"
  local files="obj/third_party/zlib/zlib/adler32.o obj/third_party/re2/re2/bitstate.o"
  for _ in 1 2; do
    (cd "$out" && rm -f $files)
    "$ninja" -C "$out" $files | tail -1
  done
  ccache --show-stats
  ccache --print-stats | grep -qE '^direct_cache_hit[[:space:]]+2$' || { echo "::error::The cache did not return both files."; exit 1; }
  rm -rf "$src/out"

  say "Packing $(du -sh . | cut -f1)"
  gtar --exclude-vcs -cf - src | zstd -T0 -3 -q -o "$work/source/source.tar.zst"
  say "Packed: $(du -h "$work/source/source.tar.zst" | cut -f1)"
}

compile_step() {
  prepare
  install_ccache
  unpack_parts
  unpack_source
  # The list is too long for a command, so it becomes a target of its own.
  python3 "$here/split.py" "$out" "$2" "$1" > "$work/mine.txt"
  say "$(wc -l < "$work/mine.txt" | tr -d ' ') files"
  printf 'include build.ninja\nbuild orb_part: phony %s\n' "$(tr '\n' ' ' < "$work/mine.txt")" > "$out/part.ninja"
  # Four at once instead of five, because of the small memory.
  run_ninja "${MINUTES:-290}" -j4 -f part.ninja orb_part
  pack_part "$1-$3"
  # What is missing after the time was up is left to the next round.
  [[ $code == 0 || -n $time_up ]]
}

finish_step() {
  prepare
  install_ccache
  unpack_parts
  unpack_source
  run_ninja "${MINUTES:-315}" -j4 chrome
  echo "The longest steps, in seconds:"
  awk -F'\t' 'NR > 1 {print int(($2 - $1) / 1000), $4}' "$out/.ninja_log" | sort -rn > "$work/steps.txt"
  head -15 "$work/steps.txt"
  mkdir -p "$work/result"
  cp "$out/.ninja_log" "$work/result/ninja.log"
  cp "$work/memory.log" "$work/result/"
  if [[ -d $out/Chromium.app && $code == 0 ]]; then
    codesign --force --deep --sign - "$out/Chromium.app"
    "$out/Chromium.app/Contents/MacOS/Chromium" --version
    hdiutil create -quiet -volname Chromium -srcfolder "$out/Chromium.app" -format ULFO "$work/result/chromium.dmg"
  fi
  ls -lh "$work/result"
  pack_part last
  return "$code"
}

step=$1
shift
"${step}_step" "$@"
