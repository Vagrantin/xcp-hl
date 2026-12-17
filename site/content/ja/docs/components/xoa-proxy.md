---
title: xoa-proxy
weight: 1
translationKey: xoa-proxy
aliases: ["/ja/developers/xoa-proxy.html"]
---

XOA のイメージを XAPI へ流し込む、Rust 製の HTTP/HTTPS プロキシです。
{class="lead"}

**リポジトリ：** [Vagrantin/xoa-proxy](https://github.com/Vagrantin/xoa-proxy) · 言語：Rust · ライセンス：AGPL-3.0

## 目的

XAPI の `VM.import` が読み込めるのは、通常の HTTP で配信される、圧縮されていない XVA ファイルだけです。HTTPS のサーバーには接続できず、gzip で圧縮されたイメージも読み込めません。Ronivay 氏のイメージなど一部の XOA イメージは、HTTPS でしか取得できない gzip ファイルです。

xoa-proxy はホスト（dom0）で動き、この差を埋めます。HTTP または HTTPS（自己署名証明書のサーバーを含む）でイメージをダウンロードし、gzip をその場で展開して、通常の XVA のストリームとして XAPI に渡します。これにより XO Lite CE は、GitHub、ほかの公開サーバー、またはローカルネットワーク上のサーバーから XOA のイメージを展開できます。

このページは、コミット [`ffd1e24`](https://github.com/Vagrantin/xoa-proxy/tree/ffd1e24) の xoa-proxy について説明します。このコミットは `xoa-proxy-0.1.3.2-74.gffd1e24` として v8.3-ce56 と v8.3-ce57 に含まれています。

---

## 設計

### 技術の選択

| 選択 | 理由 |
|---|---|
| **Rust** | dom0 で動くプロセスのためのメモリ安全性 |
| **tokio と axum** | 大きなイメージをメモリに保持せずにストリームで渡せる、非同期の HTTP サーバー |
| **reqwest と rustls** | OpenSSL を使わずに HTTPS に対応できるため、dom0 の古い OpenSSL に依存しない musl の静的バイナリーにできます |

### リクエストの流れ

```
XO Lite CE（ブラウザー）
    │  VM.import、url = http://127.0.0.1:9001/image.xva?src=<イメージの URL>
    ▼
ホストの XAPI
    │  HTTP GET http://127.0.0.1:9001/image.xva?src=<イメージの URL>
    ▼
ホストの xoa-proxy（127.0.0.1:9001）
    │  形式を判別（ファイル名の末尾、不明な場合は HEAD リクエスト）
    │  HTTP または HTTPS でイメージをダウンロード
    │  必要に応じて gzip をその場で展開
    ▼
XAPI VM.import
    │  選択した SR にディスクを書き込む
    ▼
XOA の VM が作成される
```

イメージをダウンロードするのはブラウザーではなくホストです。そのため、イメージの URL にはホストから接続できる必要があります。ローカルネットワーク上のサーバーから展開する方法は、[インターネットに接続せずに XOA-HL を展開する](/docs/guides/offline-deploy/)を参照してください。

### HTTP と HTTPS

xoa-proxy は、上流の XOA イメージを取得するときに HTTP と HTTPS の両方（自己署名証明書を含む）に対応します。ダウンロード中、gzip で圧縮されたイメージはその場で展開されるため、XAPI が受け取るのは常に圧縮されていない XVA のストリームです。受け付けるイメージの URL は `http://` と `https://` だけです。それ以外の形式には HTTP 400 を返します。

HTTPS のサーバーの証明書を確認するかどうかは、リクエストごとに `verify_ssl` パラメーターで指定します。既定では確認します。XO Lite CE は、**Verify if ssl certificate is valid** のスイッチがオフのときに `verify_ssl=false` を付けます。

XAPI への `VM.import` による受け渡しは、意図的に HTTP/1.0 で行っています。XAPI はチャンク転送エンコーディング（HTTP/1.1 の機能）に対応していないため、HTTP/1.1 の形式を使うと取り込みが壊れてしまいます。プロキシがこの制約を内部で処理するので、呼び出す側で設定することはありません。

同時に実行できる取り込みは 1 つだけです。取り込み中の 2 つ目のリクエストには HTTP 409 を返します。ダウンロードに失敗した場合は HTTP 502 を返します。エラーは `/var/log/xoa-proxy.log` に記録されます。

---

## コードの構成

```
xoa-proxy/
├── src/
│   ├── main.rs        ← エントリポイント、ログ、正常な終了処理
│   ├── lib.rs         ← ルートの定義（/image.xva）
│   ├── config.rs      ← 環境変数からの設定
│   ├── lifecycle.rs   ← systemd のソケット起動と、アイドル時の終了
│   ├── state.rs       ← 共有状態：2 つの HTTP クライアントと取り込みのロック
│   ├── stream.rs      ← ダウンロード処理と形式の扱い
│   ├── handler.rs     ← リクエストの処理
│   └── error.rs       ← エラーを HTTP の応答に変換
├── tests/             ← 結合テスト
├── packaging/         ← systemd のソケットとサービスのユニット、logrotate、preset
└── SPECS/             ← RPM の spec
```

---

## ビルド

ビルドはすべて GitHub Actions で行います。`.github/workflows/xoa-proxy.yml` が、`x86_64-unknown-linux-musl` の静的バイナリーと署名付きの RPM を作成します。このバイナリーは共有ライブラリに依存しないため、XCP-ng の dom0 環境で動作します。

---

## 必要なときだけ動く仕組み

RPM は systemd のユニット `xoa-proxy.socket` を有効にします。このユニットが `127.0.0.1:9001` で待ち受けます。起動時にはプロキシのプロセスは動いていません。最初の接続で `xoa-proxy.service` が起動します。最後のリクエストが終わってから 60 秒後に、プロキシは終了します。取り込みが失敗した場合や取り消した場合も同じです。ソケットは次の展開に備えて待ち受けを続けます。

`xoa-proxy.socket` は `active` になっているはずです。展開と展開の間に `xoa-proxy.service` が `inactive` なのは正常です。展開の受け付けを止めるには、**両方**のユニットを停止します。サービスだけを停止しても、ソケットによる起動は有効なままです。

```bash
systemctl is-active xoa-proxy.socket
systemctl stop xoa-proxy.socket xoa-proxy.service
systemctl start xoa-proxy.socket
```

---

## 設定

| 項目 | 既定値 | 変更方法 |
|---|---|---|
| 待ち受けアドレス | `127.0.0.1:9001` | systemd のソケットのドロップイン（`ListenStream=`） |
| エンドポイント | `/image.xva?src=<URL>`、必要に応じて `&verify_ssl=false` | 固定 |
| アイドル時の終了までの時間 | 60 秒 | サービスのドロップインで `XOA_PROXY_IDLE_SECONDS` を設定 |
| ログファイル | `/var/log/xoa-proxy.log` | 固定 |

XCP-hl のホストでは、待ち受けポートを変更しないでください。XO Lite CE は常にポート 9001 を使うため、プロキシが別のポートで待ち受けると展開できなくなります。ソケットで起動する場合、環境変数 `XOA_PROXY_BIND` と `XOA_PROXY_PORT` は待ち受けに影響しません。これらは systemd を使わずにバイナリーを実行するときだけ使われます。

---

## GPG 署名

`xoa-proxy` の RPM は、XCP-hl の鍵ペアの **RPM 署名用サブキー**で署名しています。同じサブキーで `xo-lite-ce` と `xcp-hl-release` の RPM にも署名しており、3 つの RPM でサブキーは 1 つだけです。

プロジェクトの共通の[公開鍵](https://www.xcp-hl.org/xcp-ng-ce-public.asc)は本番サイトのルートで配布しています。インポート前にマスター鍵のフィンガープリントを確認してください。以下のコマンドには署名サブキーに対応した RPM が必要です。XCP-ng 8.3 の Dom0 は古い RPM 4.11 を使用するため、ホストでは `repo_gpgcheck=1` で署名付きリポジトリメタデータを検証します。[アップデート](/docs/guides/updates)に記載のリポジトリ設定を維持してください。

ローカルで RPM を検証するには次のようにします。

```bash
curl -fLO https://www.xcp-hl.org/xcp-ng-ce-public.asc
gpg --show-keys --with-fingerprint xcp-ng-ce-public.asc
# 2F59 1DB9 D2C1 28C4 C3D9 63F4 6DA0 0DCA 5BBA 215A
rpm --import xcp-ng-ce-public.asc
rpm --checksig xoa-proxy-*.rpm
```

---

## XO Lite CE との連携

[`xolite-ce`](/docs/components/xolite-ce) の展開用パッチ（`010-xoa-deploy.patch`）は、プロキシのポートを 9001 に設定します。XOA-HL、Ronivay、**Custom URL** の各イメージでは、`http://127.0.0.1:9001/image.xva?src=<イメージの URL>` を指定して `VM.import` を呼び出します。これは `xoa-proxy.socket` が待ち受けるアドレスです。Vates のイメージは、元の XO Lite と同じく、プロキシを通さずに直接取り込みます。

---

## テスト

`.github/workflows/check-rust.yml` はプルリクエストで実行されます。ユニットテストと結合テストを実行し、実際の systemd のソケットの動作を確認し、合成の上流サーバーを使って変更前後の CPU とメモリの使用量を比較します。

---

## 開発に参加する

問題の報告や変更の提案は、[Vagrantin/xcp-hl](https://github.com/Vagrantin/xcp-hl/issues)で issue を作成してください。
