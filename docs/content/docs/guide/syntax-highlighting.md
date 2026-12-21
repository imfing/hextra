---
title: "Syntax Highlighting"
weight: 3
---

Hugo uses [Chroma](https://github.com/alecthomas/chroma), a general purpose syntax highlighter in pure Go, for syntax highlighting.
It is recommended to use backticks for code blocks in Markdown content. For example:

<!--more-->

````markdown {filename="Markdown"}
```python
def say_hello():
    print("Hello!")
```
````

will be rendered as:

```python
def say_hello():
    print("Hello!")
```

## Features

### Filename

To add a filename or title to the code block, set attribute `filename`:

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

### Link to File

{{< new-feature version="v0.9.2" >}}

You can use the `base_url` attribute to provide a base URL that will be combined with the file name to generate a link.

The file name can include a relative path if it specifies the file's location within the base path.

````markdown {filename="Markdown"}
```go {base_url="https://github.com/imfing/hextra/blob/main/",filename="docs/hugo.work"}
go 1.20
```
````

```go {base_url="https://github.com/imfing/hextra/blob/main/",filename="docs/hugo.work"}
go 1.20
```

### Overriding Link Text

For links that do not contain the desired filename of the code snippet, you can use `name_override` to provide an overridden name for your link.

````markdown {filename="name_override"}
```c++ {base_url="https://godbolt.org/z/6Y7v7e19f", name_override="default godbolt"}
// Type your code here, or load an example.
int square(int num) {
    return num * num;
}
```
````

```c++ {base_url="https://godbolt.org/z/6Y7v7e19f", name_override="default godbolt"}
// Type your code here, or load an example.
int square(int num) {
    return num * num;
}
```

### Line Numbers

To set line numbers, set attribute `linenos` to `table` and optionally set `linenostart` to the starting line number:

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

### Highlighting Lines

To highlight lines, set attribute `hl_lines` to a list of line numbers:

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

### Copy Button

By default, copy button is enabled for code blocks. Its behavior can changed by modifying the site configuration file:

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

## Supported Languages

For a list of supported languages, please see the [Chroma documentation](https://github.com/alecthomas/chroma#supported-languages).
