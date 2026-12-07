if [ -x build/ffmpeg ] && [ -x build/ffprobe ]; then
  FFMPEG=$PWD/build/ffmpeg FFPROBE=$PWD/build/ffprobe
else
  FFMPEG=ffmpeg FFPROBE=ffprobe
  echo "no local build found, using the installed ffmpeg"
fi
expand() { case $1 in "~/"*) printf '%s\n' "$HOME/${1#??}" ;; *) printf '%s\n' "$1" ;; esac; }
