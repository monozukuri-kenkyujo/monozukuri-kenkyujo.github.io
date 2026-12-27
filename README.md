# モノづくり研究所のサイト

| 場所 | 中身 | 置き場所 |
| --- | --- | --- |
| `site/` | トップページ（`index.html`）と申し込みのページ（`apply.html`）。HTML・CSS・JavaScript だけ | GitHub Pages |
| `worker/` | 申し込みを受け取って D1 に保存する API | Cloudflare Workers |
| `tools/title.mjs` | はじめの画面のドット絵（`site/title-*.svg`）を作る。絵や文字を直したら `node tools/title.mjs` を実行する | 手元だけ |

GitHub Pages からはデータベースに直接つなげないので、ページは `worker/` に送り、`worker/` が D1 に書き込む。

このフォルダは公開リポジトリに入る。申し込んだ人の情報や、スタッフの相談メモは置かない。

## 手元で動かす

```sh
cd worker
pnpm install
pnpm db:local   # 手元用の DB を作る（最初だけ）
pnpm dev        # http://localhost:8787
```

別のターミナルで、`web/` から:

```sh
python3 -m http.server 8000 -d site   # http://localhost:8000
```

`127.0.0.1` ではなく `localhost` で開く。手元の DB には架空のデータだけを入れる。

## はじめて公開するとき

### 1. API を出す（`worker/` で）

ページを公開する前に済ませてよい。

```sh
npx wrangler login                                     # 個人の Cloudflare アカウントで
npx wrangler whoami                                    # アカウントが合っているか確かめる
npx wrangler d1 create monozukuri --location apac      # 表示された database_id を wrangler.jsonc に書く
pnpm db:remote                                         # 表を作る
npx wrangler deploy                                    # 表示された URL を控える
npx wrangler secret put RESEND_API_KEY                 # Resend の API キーを貼り付ける
npx wrangler secret put NOTIFY_TO                      # Resend に登録したメールアドレスを入れる
```

`secret put` は `deploy` のあとに行う。

### 2. ページを公開する

1. 控えた URL を `site/common.js` の `PRODUCTION_API` に書く。
2. `wrangler.jsonc` の `ALLOWED_ORIGIN` が、ページを置く場所と合っているか確かめる。変えたら `npx wrangler deploy` し直す。
3. `site/index.html` と `site/apply.html` の `<mark>Q-…</mark>` をすべて消し、`sh check.sh` が「公開できます」になるのを確かめる。
4. GitHub のリポジトリの Settings → Pages で、Source を「GitHub Actions」にする。
5. `main` に push すると公開される。`check.sh` に引っかかると公開されない。
6. 公開したページから試しに1件申し込み、D1 に入ったことと通知のメールが届いたことを確かめてから、その1件を消す。

## 申し込みの通知

申し込みがあると、[Resend](https://resend.com/) から1人にメールが届く。載せるのは開催日と残り人数だけで、名前や電話番号は載せない。

通知を受け取る人のメールアドレスで Resend に登録して API キーを作り、上の `secret put` で入れる。値はファイルに書かない。通知を受け取る人を変えるときは、同じコマンドで入れ直す。

独自ドメインがないあいだは、Resend に登録したアドレスにしか送れない。無料で送れるのは1日100通、1か月3,000通まで（2026-12-27 に確認）。手元で動かすときは設定しなくてよく、メールは送られない。

## 開催日を足す

`site/events.json` に1件足して push し、`worker/` で `npx wrangler deploy` も実行する。定員と対象年齢は API もこのファイルを見ているので、片方だけだと食い違う。終わった日は自動で「これまでの開催」に移る。

## 申し込みを見る・消す

Cloudflare の管理画面で D1 の `monozukuri` を開き、Console で実行する。

```sql
SELECT * FROM applications WHERE event_id = '2027-01-23';
DELETE FROM applications WHERE id = 1;                      -- キャンセルが出たとき
DELETE FROM applications WHERE event_id = '2027-01-23';     -- イベントが終わったあと
```
