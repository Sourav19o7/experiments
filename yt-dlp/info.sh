#!/bin/sh
cd "$(dirname "$0")" || exit 1
. ../dashboard/env.sh
./ytdlp.sh --skip-download \
  --print 'title:    %(title)s' --print 'uploader: %(uploader)s' --print 'license:  %(license|not stated)s' \
  --print 'length:   %(duration_string)s' --print 'source:   %(extractor)s' \
  -- "${INPUT:-https://www.youtube.com/watch?v=aqz-KE-bpKQ}"
