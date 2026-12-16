![SlopCop, an angry robot in a police cap, next to a citation listing the slop it found](/blog/slopcop-banner.png "wide")

You have probably seen this pull request. The description is way too long. There is a comment above `form.append("file", file)` that says it appends the file to the form. Somewhere in the middle there is an empty `catch`.

The person who opened it did not read it. Now you have to.

I made [SlopCop](https://github.com/siddarthkay/slopcop) for this. It's a small Go CLI and a GitHub Action, and it fails the check when it finds this stuff. It's open source and MIT licensed.

```
$ slopcop

upload.ts
      1  error  Placeholder left in. Implement it or delete it. artifact/placeholder
      8  error  Empty catch. Handle the error or let it propagate. code/empty-catch

2 errors in 1 file.
```

## It doesn't detect AI

I use AI tools too, so I don't care who wrote the code. I care that someone read it before asking me to.

SlopCop does not guess if a model wrote something. It looks for lines like `// In a real implementation, you would validate the file here`. If that is in your pull request, it fails. Doesn't matter if you wrote it or Claude did.

## No model calls

I could have asked an LLM if the diff looks bad. But then the answer changes on every run, and every push costs money.

SlopCop uses regexes, line counts and real parsers. Same code, same answer, every time. And when it gets something wrong, you can see which rule did it.

There are 96 rules. Some of my favourites:

- `comment/redundant`: Comment restates the next line. Delete it.
- `code/sleep-to-fix-race`: Sleep used as synchronisation. Wait on the condition instead.
- `pr/checklist-theatre`: Self-graded checklist, all ticked, no evidence. Link the run instead.
- `pr/vague-title`: Title says nothing. Name the thing that changed.
- `density/em-dash`: Em dash on nearly every line. Rewrite with full stops.

`slopcop explain <rule>` shows examples of what a rule catches and what it ignores. The tests run on the same examples.

A regex can't tell you if a function is too complicated. For that SlopCop runs `golangci-lint`, `ruff`, `eslint`, `clippy` or `semgrep` if you have them installed. If you don't, it skips them and tells you.

## I ran it on my own stuff

SyncUp, my file sync app: **77 errors and 193 warnings**. 52 of them are `code/log-and-swallow`, which means I catch an error, log it and do nothing else. Oops.

This website, before this post: 15 errors. Two of them are in old blog posts, for the "it's not X, it's Y" sentence that chatbots love. This one is from [my post about this site](/blog/building-this-site-lean):

> That's not a limitation. It's the design.

## How to use it

Nobody wants 270 complaints about old code on day one. So on a pull request, SlopCop only checks the lines you added:

```yaml
name: slopcop
on: pull_request

permissions:
  contents: read

jobs:
  slopcop:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with: { fetch-depth: 0 }
      - uses: siddarthkay/slopcop@v1
```

For the old code you have two options. `slopcop baseline` saves what is there today and ignores it from then on. Or `mode: inventory` puts all of it in one GitHub issue and keeps that issue updated.

To run it on your machine:

```bash
go install github.com/siddarthkay/slopcop/cmd/slopcop@latest
slopcop diff main
```

It's fast. With only the built-in rules, it scans status-mobile (5,367 files) in 0.8 seconds on my M2.

## What it can't do

It can't tell you if the code is correct. You still have to read it.

It also gets things wrong sometimes. For example, a CLI is supposed to print to stdout, but SlopCop will think you forgot a debug print. If a rule doesn't work for your repo, turn it off in `.slopcop.yaml`. I had to do that for SlopCop's own code too, because the rule files are full of slop examples.

If it flags something it shouldn't, please [open an issue](https://github.com/siddarthkay/slopcop/issues) and paste the line.

Also, this post fails its own check. It has three errors, all from the bad lines I quoted above. SlopCop doesn't know I was quoting them.
