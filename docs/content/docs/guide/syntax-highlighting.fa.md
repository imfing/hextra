---
title: "رنگ‌آمیزی نحوی"
weight: 3
---

Hugo از [Chroma](https://github.com/alecthomas/chroma)، یک رنگ‌آمیزی نحوی همه‌منظوره در Go خالص، برای رنگ‌آمیزی نحوی استفاده می‌کند.
توصیه می‌شود برای بلوک‌های کد در محتوای Markdown از بک‌تیک استفاده کنید. به عنوان مثال:

<!--more-->

````markdown {filename="Markdown"}
```python
def say_hello():
    print("Hello!")
```
````

به صورت زیر نمایش داده می‌شود:

```python
def say_hello():
    print("Hello!")
```

## ویژگی‌ها

### نام فایل

برای افزودن نام فایل یا عنوان به بلوک کد، ویژگی `filename` را تنظیم کنید:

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

### پیوند به فایل

{{< new-feature version="v0.9.2" >}}

می‌توانید از ویژگی `base_url` برای ارائه یک URL پایه استفاده کنید که با نام فایل ترکیب می‌شود تا یک پیوند ایجاد کند.

نام فایل می‌تواند شامل یک مسیر نسبی باشد اگر محل فایل را در مسیر پایه مشخص کند.

````markdown {filename="Markdown"}
```go {base_url="https://github.com/imfing/hextra/blob/main/",filename="docs/hugo.work"}
go 1.20
```
````

```go {base_url="https://github.com/imfing/hextra/blob/main/",filename="docs/hugo.work"}
go 1.20
```

همچنین می‌توانید از ویژگی `full_url` استفاده کنید تا مقصد دقیق پیوند را مستقیماً و بدون ترکیب `base_url` و `filename` مشخص کنید. این ویژگی فقط همراه با `filename` اثر دارد و اگر هر دو تنظیم شده باشند، بر `base_url` اولویت دارد:

````markdown {filename="Markdown"}
```go {full_url="https://github.com/imfing/hextra/blob/main/docs/hugo.work",filename="hugo.work"}
go 1.20
```
````

```go {full_url="https://github.com/imfing/hextra/blob/main/docs/hugo.work",filename="hugo.work"}
go 1.20
```

### شماره خطوط

برای تنظیم شماره خطوط، ویژگی `linenos` را به `table` تنظیم کنید و اختیاریاً `linenostart` را به شماره خط شروع تنظیم کنید:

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

### برجسته‌سازی خطوط

برای برجسته‌سازی خطوط، ویژگی `hl_lines` را به لیستی از شماره خطوط تنظیم کنید:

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

### دکمه کپی

به طور پیش‌فرض، دکمه کپی برای بلوک‌های کد فعال است. رفتار آن را می‌توان با تغییر فایل پیکربندی سایت تغییر داد:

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

## زبان‌های پشتیبانی شده

برای مشاهده لیست زبان‌های پشتیبانی شده، لطفاً به [مستندات Chroma](https://github.com/alecthomas/chroma#supported-languages) مراجعه کنید.
