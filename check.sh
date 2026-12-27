#!/bin/sh
# 公開してよい状態かを確かめる。1つでも残っていれば公開を止める
cd "$(dirname "$0")" || exit 1
ng=0
if grep -nE 'Q-[0-9]|未定|class="draft"' site/*.html; then
  echo "↑ まだ決まっていないところが残っています"
  ng=1
fi
if grep -n 'PRODUCTION_API = ""' site/common.js; then
  echo "↑ 申し込みの送り先（Cloudflare Worker の URL）が入っていません"
  ng=1
fi
[ "$ng" -eq 0 ] && echo "公開できます"
exit "$ng"
