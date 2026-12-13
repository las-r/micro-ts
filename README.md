# micro-ts
A [micro](https://github.com/las-r/micro) interpreter written in TypeScript.

## Getting Started
Download the latest binary for your operating system from the [releases](https://github.com) and rename it to `microts` (`microts.exe` on Windows).

### Windows
With `microts.exe` in your working directory:
```sh
.\microts.exe yourfile.mic
```

### macOS & Linux
Make the downloaded binary executable, then run it:
```sh
chmod +x ./microts
./microts yourfile.mic
```

## Building
Prerequisites: [Git](https://git-scm.com), [Bun](https://bun.com)

```sh
git clone https://github.com/las-r/micro-ts
cd micro-ts
bun build ./src/main.ts --compile --outfile microts
```

### Cross-Compiling
To compile microts for other platforms:
```sh
# Windows (x64)
bun build ./src/main.ts --compile --target=bun-windows-x64 --outfile microts.exe

# Linux (x64 / ARM64)
bun build ./src/main.ts --compile --target=bun-linux-x64 --outfile microts-linux-x64
bun build ./src/main.ts --compile --target=bun-linux-arm64 --outfile microts-linux-arm64

# macOS (Apple Silicon / Intel)
bun build ./src/main.ts --compile --target=bun-darwin-arm64 --outfile microts-macos-arm64
bun build ./src/main.ts --compile --target=bun-darwin-x64 --outfile microts-macos-x64
```