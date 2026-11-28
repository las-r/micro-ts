# micro-ts
A [micro](https://github.com/las-r/micro) interpreter written in TypeScript.

This interpreter lacks `import` capabilities, similar to [microbe](https://github.com/las-r/microbe) and [micro-jl](https://github.com/las-r/micro-jl).

## Getting Started
Install the latest `microts.exe` from the [releases](https://github.com/las-r/micro-ts/releases).

Then, with `microts.exe` in your working directory:
```sh
.\microts yourfile.mic
```

## Building
Prerequisites:
- [Git](https://git-scm.com)
- [Bun](https://bun.com)

```sh
git clone https://github.com/las-r/micro-ts
cd micro-ts
bun build ./src/main.ts --compile --outfile microts.exe
```