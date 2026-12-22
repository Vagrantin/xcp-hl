---
title: ビルドでの ISO アップロード
weight: 6
translationKey: iso-uploads
---

XCP-hl 向けにビルドするツールはすべて、インストール用 ISO を `Local storage`
ではなく、ホストに組み込まれた **XCP-HL ISO library** にアップロードします。
この SR がないホストだけが、VM ディスクを置く SR にフォールバックします。
{class="lead"}

## ISO ライブラリ {#iso-library}

| 項目 | 値 |
|---|---|
| SR 名 | `XCP-HL ISO library`。この綴りのとおりに書きます。XAPI は SR 名の大文字と小文字を区別します |
| 種類 | `iso`、コンテンツタイプ `iso`、`legacy_mode=true` |
| ディレクトリ | `/var/opt/xen/xcp-hl-iso`。ラベル `xcphl-iso` の専用 20 GB ext4 パーティション上 |
| 目印 | `other-config:xcp-hl-managed=iso-store` |
| 作成元 | インストーラーと初回起動ユニット `xcp-hl-iso-store.service`（ISO リリース ce30 以降） |

100 GB 未満のディスクにインストールしたホスト、標準の XCP-ng からインストール
したホスト、初回起動時にユーザーの ISO SR がすでにあったホストには、ライブラリが
ありません。[ISO ストレージ](/docs/features#iso-storage)を参照してください。

## ルール {#rule}

Packer を起動する前に、ビルドは対象ホストでアップロード先の SR を調べます。

| 対象ホストの状態 | ビルドの動作 |
|---|---|
| ライブラリがあり、接続済みで、ISO を置く空きがある | ISO をそこにアップロードする |
| その名前の SR がない | ISO を VM ディスクの SR（`sr_name`、通常は `Local storage`）にアップロードし、警告をログに残す |
| ライブラリの空き容量が ISO のサイズより小さい | 停止し、空き容量、ISO のサイズ、空きの作り方を表示する |
| ライブラリが接続されていない（PBD が外れている）、または同じ名前の SR が 2 つある | 停止し、直し方を表示する |

ライブラリが満杯でも接続が外れていても、フォールバックの理由にはなりません。
直すべきなのはホストのほうで、黙ってフォールバックすると ISO がまた
`Local storage` に溜まります。

空き容量は SR の `physical_size` から `physical_utilisation` を引いた値で、
`SR.scan` の後に読み取ります。ISO のサイズは ISO の URL への `HEAD`
リクエスト、またはローカルファイルから取得します。どちらかが不明な場合は、
警告を出してチェックを省略します。ライブラリは全体で 20 GB なので、不要に
なった ISO は削除してください。

```bash
xe vdi-list sr-name-label="XCP-HL ISO library" params=uuid,name-label,virtual-size
xe vdi-destroy uuid=<uuid>
```

ライブラリのパーティションがマウントされていない場合でも、XAPI は SR を接続済みと
表示し、dom0 のルートファイルシステムのサイズを報告します。このときアップロードは
ルートディスクに書き込まれます。[ISO ストレージ](/docs/features#iso-storage)は原因の
一つとして再起動なしの PBD の付け直しを挙げていますが、`xcp-hl-release-0.0.5-5` では
単純な `xe pbd-unplug` と `xe pbd-plug` でパーティションはマウントされたままでした
（2026-12-22）。迷ったときは、ビルドの前に `mountpoint /var/opt/xen/xcp-hl-iso` を
実行してください。

## Packer: `sr_iso_name` を設定する {#packer}

[`ddelnano/xenserver`](https://github.com/ddelnano/packer-plugin-xenserver)
プラグインでは、`sr_name` が VM ディスクを置く SR で、`sr_iso_name` が
プラグインのアップロードするすべてのディスク（ISO、`cd_files` の CD、
`floppy_files` のフロッピー）を受け取ります。ビルドが決めた名前で両方を
設定します。

```json
"sr_name": "Local storage",
"sr_iso_name": "XCP-HL ISO library",
```

`sr_iso_name` が空でも `sr_name` にはなりません。プラグイン v0.11.4 は、その
場合プールのデフォルト SR にアップロードします。必ず決めた名前を書いてください。

プラグインは再利用するディスク（`iso_name`）をすべての SR でラベルから探すので、
ライブラリにあるディスクも `Local storage` にあるディスクと同じように見つかります。

2026-12-22 に、`xcp-hl-release-0.0.5-5` の XCP-hl ホストで、プラグイン v0.11.4 を
使った実際の Packer 実行が ISO と `floppy_files` のフロッピーをライブラリに置き
（sha256 は同一）、`Local storage` には VM ディスクだけを置きました。ライブラリの名前を
変えた状態では、同じ実行が 3 つすべてを `Local storage` に置きました。`temp=temp` の
目印と変更したラベルは `SR.scan` の後も残ります。

## このルールに従うツール {#tools}

| ツール | 設定 |
|---|---|
| [Vagrantin/buildorchestration](https://github.com/Vagrantin/buildorchestration) の `xoa-vm-agent`（公開されている XOA-HL イメージをビルドする）。xoa-vm-agent 0.3.9.6（[xcp-orchestrator-v0.3.9.6](https://github.com/Vagrantin/buildorchestration/releases/tag/xcp-orchestrator-v0.3.9.6)、[buildorchestration#52](https://github.com/Vagrantin/buildorchestration/pull/52)）以降 | build.config の `SR_ISO_NAME`（既定値 `XCP-HL ISO library`。`""` にすると ISO は `SR_NAME` に送られる） |

XCP-hl ホストに ISO をアップロードする新しいツールも同じルールに従い、その設定を
ここに記載します。
