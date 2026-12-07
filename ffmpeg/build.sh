#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
mkdir -p build && cd build || exit 1
echo "configuring (log: $PWD/configure.log)"
../FFmpeg/configure --disable-doc --disable-ffplay > configure.log 2>&1 || { tail -20 configure.log; exit 1; }
echo "compiling, takes several minutes (log: $PWD/make.log)"
make -j"$(sysctl -n hw.ncpu)" > make.log 2>&1 || { tail -30 make.log; exit 1; }
./ffmpeg -version | head -3
