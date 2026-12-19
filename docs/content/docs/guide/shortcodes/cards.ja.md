---
title: カードコンポーネント
linkTitle: カード
---

## 例

{{< cards >}}
  {{< card link="../callout" title="コールアウト" icon="warning" >}}
  {{< card link="../callout" title="タグ付きカード" icon="tag" tag="カスタムタグ">}}
  {{< card link="/" title="アイコンなし" >}}
{{< /cards >}}

{{< cards >}}
  {{< card link="/" title="画像カード" image="https://github.com/user-attachments/assets/71b7e3ec-1a8d-4582-b600-5425c6cc0407" subtitle="インターネット画像" >}}
  {{< card link="/" title="ローカル画像" image="/images/card-image-unprocessed.jpg" subtitle="staticディレクトリ下の未加工画像" >}}
  {{< card link="/" title="ローカル画像" image="images/space.jpg" subtitle="assetsディレクトリ下の画像、Hugoで処理済み" method="Resize" options="600x q80 webp" >}}
{{< /cards >}}

## 使用方法

```
{{</* cards */>}}
  {{</* card link="../callout" title="コールアウト" icon="warning" */>}}
  {{</* card link="../callout" title="タグ付きカード" icon="tag" tag= "カスタムタグ" */>}}
  {{</* card link="/" title="アイコンなし" */>}}
{{</* /cards */>}}
```

```
{{</* cards */>}}
  {{</* card link="/" title="画像カード" image="https://source.unsplash.com/featured/800x600?landscape" subtitle="Unsplashの風景画像" */>}}
  {{</* card link="/" title="ローカル画像" image="/images/card-image-unprocessed.jpg" subtitle="staticディレクトリ下の未加工画像" */>}}
  {{</* card link="/" title="ローカル画像" image="images/space.jpg" subtitle="assetsディレクトリ下の画像、Hugoで処理済み" method="Resize" options="600x q80 webp" */>}}
{{</* /cards */>}}
```

## カードパラメータ

| パラメータ      | 説明                                            |
|------------|-----------------------------------------------|
| `link`     | URL（内部または外部）。                                 |
| `title`    | カードのタイトル見出し。                                  |
| `subtitle` | サブタイトル見出し（Markdown対応）。                        |
| `icon`     | アイコン名。                                        |
| `tag`      | タグのテキスト。                                      |
| `tagType`  | タグのタイプ: デフォルト (グレー)、`info`、`warning`、`error`。 |
  
## 画像カード

さらに、カードには画像の追加と以下のパラメータを通じた処理がサポートされています:

| パラメータ        | 説明                         |
|--------------|----------------------------|
| `image`      | カードの画像URLを指定します。           |
| `method`     | Hugoの画像処理方法を設定します。         |
| `options`    | Hugoの画像処理オプションを設定します。      |
| `imageStyle` | 画像タグのスタイル属性を入力するために使用されます。 |

`image`パラメータは次の順で検索されます:

1. ページバンドルの画像: ページの`index.md`と同じ場所にあるファイル。例: `image="cover.jpg"`。Hugoで処理されます。
2. 処理済み画像: Hugoの`assets/`ディレクトリ内のパス。例: `assets/images/space.jpg`なら`image="images/space.jpg"`。Hugoで処理されます。
3. 静的画像: Hugoの`static/`ディレクトリ内のパスに**先頭の`/`を付けて**指定。例: `static/images/card.jpg`なら`image="/images/card.jpg"`。そのまま使われ、サイトのベースパスが付加されます。先頭の`/`がないと、ブラウザは現在のページからの相対パスで画像を探すため、ホームページ以外のページでは表示されません。
4. リモート画像: 完全なURL。例: `image="https://example.com/card.jpg"`。そのまま使われます。

SVG画像は処理されません。`static/`またはページバンドルに置いてください。

Hextraはビルド時に画像処理が必要か自動検出し、`options`パラメータまたはデフォルト設定（Resize、800x、品質80、WebP形式）を適用します。
現在サポートされている`method`: `Resize`、`Fit`、`Fill`、`Crop`。

Hugoの組み込み画像処理コマンド、方法、オプションの詳細については、[画像処理ドキュメント](https://gohugo.io/content-management/image-processing/)を参照してください。

## タグ

カードはタグの追加をサポートしており、追加のステータス情報を表示するのに便利です。

{{< cards >}}
  {{< card link="../callout" title="デフォルトタグ付きカード" tag="タグテキスト" >}}
  {{< card link="../callout" title="エラータグ付きカード" tag="タグテキスト" tagType="error" >}}
  {{< card link="../callout" title="情報タグ付きカード" tag="タグテキスト" tagType="info" >}}
  {{< card link="../callout" title="警告タグ付きカード" tag="タグテキスト" tagType="warning" >}}
  {{< card link="/" title="画像カード" image="https://github.com/user-attachments/assets/71b7e3ec-1a8d-4582-b600-5425c6cc0407" subtitle="インターネット画像" tag="タグテキスト" tagType="error" >}}
{{< /cards >}}

```
{{</* cards */>}}
  {{</* card link="../callout" title="デフォルト色タグ付きカード" tag="タグテキスト" */>}}
  {{</* card link="../callout" title="赤タグ付きカード" tag="タグテキスト" tagType="error" */>}}
  {{</* card link="../callout" title="青タグ付きカード" tag="タグテキスト" tagType="info" */>}}
  {{</* card link="../callout" title="黄タグ付きカード" tag="タグテキスト" tagType="warning" */>}}
{{</* /cards */>}}
```

## 列

`cards`ショートコードに`cols`パラメータを渡すことで、カードが広がる最大列数を指定できます。ただし、小さい画面では列は折りたたまれます。

{{< cards cols="1" >}}
  {{< card link="/" title="上部カード" >}}
  {{< card link="/" title="下部カード" >}}
{{< /cards >}}

{{< cards cols="2" >}}
  {{< card link="/" title="左カード" >}}
  {{< card link="/" title="右カード" >}}
{{< /cards >}}

```
{{</* cards cols="1" */>}}
  {{</* card link="/" title="上部カード" */>}}
  {{</* card link="/" title="下部カード" */>}}
{{</* /cards */>}}

{{</* cards cols="2" */>}}
  {{</* card link="/" title="左カード" */>}}
  {{</* card link="/" title="右カード" */>}}
{{</* /cards */>}}
```