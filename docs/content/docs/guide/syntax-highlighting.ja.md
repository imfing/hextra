---
title: "シンタックスハイライト"
weight: 3
---

Hugo は構文強調表示に、純粋な Go で書かれた汎用シンタックスハイライタ [Chroma](https://github.com/alecthomas/chroma) を使用しています。
Markdown コンテンツ内のコードブロックにはバッククォートを使用することを推奨します。例えば:

<!--more-->

````markdown {filename="Markdown"}
```python
def say_hello():
    print("Hello!")
```
````

は次のようにレンダリングされます:

```python
def say_hello():
    print("Hello!")
```

## 機能

### ファイル名

コードブロックにファイル名やタイトルを追加するには、`filename` 属性を設定します:

````markdown {filename="Markdown"}
```python {filename="hello.py"}
def say_hello():
    print("Hello!")
```
````

```python {filename="hello.py"}
def say_hello():
    print("Hello!")
```

### ファイルへのリンク

{{< new-feature version="v0.9.2" >}}

`base_url` 属性を使用してベース URL を指定し、ファイル名と組み合わせてリンクを生成できます。

ファイル名には、ベースパス内のファイルの場所を指定する相対パスを含めることができます。

````markdown {filename="Markdown"}
```go {base_url="https://github.com/imfing/hextra/blob/main/",filename="docs/hugo.work"}
go 1.20
```
````

```go {base_url="https://github.com/imfing/hextra/blob/main/",filename="docs/hugo.work"}
go 1.20
```

また、`full_url` 属性を使用すると、`base_url` と `filename` を組み合わせずにリンク先を直接指定できます。この属性は `filename` と併せて指定した場合にのみ有効で、両方が設定されている場合は `base_url` より優先されます:

````markdown {filename="Markdown"}
```go {full_url="https://github.com/imfing/hextra/blob/main/docs/hugo.work",filename="hugo.work"}
go 1.20
```
````

```go {full_url="https://github.com/imfing/hextra/blob/main/docs/hugo.work",filename="hugo.work"}
go 1.20
```

### 行番号

行番号を表示するには、`linenos` 属性を `table` に設定し、必要に応じて `linenostart` で開始行番号を指定します:

````markdown {filename="Markdown"}
```python {linenos=table,linenostart=42}
def say_hello():
    print("Hello!")
```
````

```python {linenos=table,linenostart=42}
def say_hello():
    print("Hello!")
```

### 行のハイライト

特定の行をハイライト表示するには、`hl_lines` 属性に行番号のリストを設定します:

````markdown {filename="Markdown"}
```python {linenos=table,hl_lines=[2,4],linenostart=1,filename="hello.py"}
def say_hello():
    print("Hello!")

def main():
    say_hello()
```
````

```python {linenos=table,hl_lines=[2,4],linenostart=1,filename="hello.py"}
def say_hello():
    print("Hello!")

def main():
    say_hello()
```

### コピーボタン

デフォルトでコードブロックにはコピーボタンが有効になっています。この動作はサイト設定ファイルで変更できます:

```yaml {linenos=table,linenostart=42,filename="hugo.yaml"}
params:
  highlight:
    copy:
      enable: true
      # hover | always
      display: hover
```

## Theme {#theme}

Hextra generates the syntax highlighting stylesheet when the site is built, using the [Chroma style](https://xyproto.github.io/splash/docs/all.html) set in `markup.highlight.style`.
Set `noClasses` to `false` so that code blocks are styled by this stylesheet instead of inline styles:

```yaml {filename="hugo.yaml"}
markup:
  highlight:
    noClasses: false
    style: github
```

Chroma styles come in light and dark variants (for example, `github` and `github-dark`, or `gruvbox` and `gruvbox-light`).
Hextra uses the light variant in light mode and the dark variant in dark mode, whichever of the two you set.
A style without a counterpart (for example, `dracula`) is used in its own mode only, and `github` is used in the other one.

{{< callout type="info" >}}
If `markup.highlight.style` is not set, Hextra uses `github`. Hugo's own default, `monokai`, is treated as not set; use `monokailight` to get the Monokai light and dark pair.
Line numbers and highlighted lines always use Hextra's own colors so they stay readable with any style.
{{< /callout >}}

{{< callout type="warning" >}}
Generating the stylesheet requires Hugo v0.165.0 or later.
With older Hugo versions, Hextra falls back to the bundled `github` styles and ignores `markup.highlight.style`.
{{< /callout >}}

## 対応言語

対応言語の一覧については、[Chroma のドキュメント](https://github.com/alecthomas/chroma#supported-languages)を参照してください。
