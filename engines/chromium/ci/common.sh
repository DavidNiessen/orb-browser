# Shared by the steps of the build on GitHub's runners. Linux only for now.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
version=${CHROMIUM_VERSION:-$(tr -d '\r\n ' < "$here/../VERSION")}
work=/work
src=$work/c/src
out=$src/out/o
export CCACHE_DIR=$work/ccache
# Every machine has its own copy of the compiler with its own date, so the cache
# compares contents. The builds do not use the date and time of compiling.
export CCACHE_COMPILERCHECK=content CCACHE_SLOPPINESS=time_macros CCACHE_NOHASHDIR=1
export CCACHE_MAXSIZE=60G CCACHE_COMPRESSLEVEL=3
export PATH=$work/bin:$PATH

say() { echo "$(date -u +%H:%M:%S) $*"; }

# The large storage is not promised by GitHub, so it is checked first.
prepare() {
  sudo rm -rf /usr/local/lib/android /usr/share/dotnet /opt/ghc /usr/local/.ghcup /opt/hostedtoolcache /usr/share/swift
  sudo mkdir -p $work && sudo chown "$USER" $work
  local free
  free=$(df --output=avail -BG $work | tail -1 | tr -dc 0-9)
  say "$free GB of storage free, $(nproc) processors, $(free -g | awk '/Mem/{print $2}') GB of memory"
  if ((free < 90)); then
    echo "::error::Only $free GB of storage are free. The build needs 90."
    exit 1
  fi
}

install_ccache() {
  local name=ccache-4.14.4-linux-x86_64-glibc
  mkdir -p $work/bin
  curl -sSfL -o $work/ccache.tar.gz "https://github.com/ccache/ccache/releases/download/v4.14.4/$name.tar.gz"
  echo "239cfd2344a3de92629c7a517fea55f6d81f72bfcfae16075e6415628a57202a  $work/ccache.tar.gz" | sha256sum --check --quiet
  tar -xzf $work/ccache.tar.gz -C $work/bin --strip-components=1 "$name/ccache"
  ccache --version | head -1
}

# Puts the parts of an earlier build or of the other machines into the cache.
unpack_parts() {
  local file
  for file in "$1"/cache-*.tar; do
    [[ -e $file ]] || continue
    tar -xf "$file" -C $work
    rm "$file"
  done
  mkdir -p $CCACHE_DIR
  ccache --zero-stats > /dev/null
  say "In the cache: $(du -sh $CCACHE_DIR | cut -f1)"
}

unpack_source() {
  mkdir -p $work/c
  zstd -dc -T0 "$work/source/source.tar.zst" | tar -xf - -C $work/c
  rm -r $work/source
  sudo "$src/build/install-build-deps.sh" --no-prompt --no-chromeos-fonts --no-arm > $work/deps.log 2>&1 || tail -30 $work/deps.log
  generate
}

generate() {
  mkdir -p "$out"
  cp "$here/../args/linux-ci.gn" "$out/args.gn"
  (cd "$src" && buildtools/linux64/gn gen out/o)
}

# Notes the memory in use every 5 seconds, and the largest process.
watch_memory() {
  while sleep 5; do
    echo "$(date +%s) $(free -m | awk '/Mem/{m=$3} /Swap/{print m, $3}') $(ps -eo rss=,comm= --sort=-rss | head -1)"
  done > $work/memory.log &
  watcher=$!
}

report_memory() {
  kill "$watcher" || true
  echo "Most memory in use: $(sort -k2 -n $work/memory.log | tail -1 | awk '{print $2}') MB, extra storage used as memory: $(sort -k3 -n $work/memory.log | tail -1 | awk '{print $3}') MB"
  echo "Largest process: $(sort -k4 -n $work/memory.log | tail -1 | awk '{print $4/1024 " MB " $5}')"
}
