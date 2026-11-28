import * as fs from "node:fs"
import * as lexer from "./lexer.ts"
import * as parser from "./parser.ts"
import { type Env } from "./nodes.ts"

// microts
// by las-r

const file = process.argv[2]
if (!file) {
  console.error("usage: node src/main.ts <file.mic>")
  process.exit(1)
}
const code = fs.readFileSync(file, "utf-8")

const tokens = lexer.tokenize(code)
const nodes = parser.parse(tokens)

let env: Env = {}
for (const n of nodes) {
    n.eval(env)
}

console.log(env)