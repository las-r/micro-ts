# micro-ts
A [micro](https://github.com/las-r/micro) interpreter written in TypeScript.

## Getting Started
Install the latest `microts.exe` from the [releases](https://github.com/las-r/micro-ts/releases).

Then, with `microts.exe` in your working directory:
```sh
.\microts yourfile.mic
```

Alternatively, you can also add the directory of `microts.exe` into your path.

## Building
Prerequisites: [Git](https://git-scm.com), [Bun](https://bun.com)

```sh
git clone https://github.com/las-r/micro-ts
cd micro-ts
bun build ./src/main.ts --compile --outfile microts.exe
```