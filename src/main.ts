import * as fs from "node:fs"
import * as lexer from "./lexer.ts"
import * as parser from "./parser.ts"
import { type Env, type RV, Function as MicroFunction } from "./nodes.ts"

// microts
// by las-r

// builtins
function typename(x: unknown): string {
    if (x instanceof MicroFunction || typeof x === "function") return "func"
    if (Array.isArray(x)) return "arr"
    if (typeof x === "string") return "str"
    if (typeof x === "number") return Number.isInteger(x) ? "int" : "float"
    return typeof x
}

function readLineSync(prompt: string): string {
    process.stdout.write(prompt)
    const buf = Buffer.alloc(1)
    let line = ""
    while (true) {
        const bytesRead = fs.readSync(0, buf, 0, 1, null)
        if (bytesRead === 0) break
        const ch = buf.toString("utf-8")
        if (ch === "\n") break
        if (ch !== "\r") line += ch
    }
    return line
}

function conv(x: RV, t: string): RV {
    switch (t) {
        case "str": return String(x)
        case "int": return Math.trunc(Number(x))
        case "float": return Number(x)
        case "arr": return typeof x === "string" ? x.split("") : Array.isArray(x) ? [...x] : [x]
        default: throw new Error(`Unknown convertible type: ${t}`)
    }
}

function add(a: RV[], i: number, x: RV): RV[] {
    const ac = [...a]
    ac.splice(i, 0, x)
    return ac
}

function del(a: RV[], i: number): RV[] {
    const ac = [...a]
    ac.splice(i, 1)
    return ac
}

// entry point
const args = process.argv[1]?.endsWith(".ts") || process.argv[1]?.endsWith(".js")
    ? process.argv.slice(2)
    : process.argv.slice(1)

const file = args[0]
if (!file) {
    console.error("usage: node src/main.ts <file.mic>")
    process.exit(1)
}
const code = fs.readFileSync(file, "utf-8")

const tokens = lexer.tokenize(code)
const nodes = parser.parse(tokens)

const env: Env = {
    print: (x: RV) => console.log(x),
    input: (p: string = "") => readLineSync(p),
    type: typename,
    conv,
    len: (a: string | RV[]) => a.length,
    add,
    del,
}

for (const n of nodes) {
    n.eval(env)
}