import { Tokens } from "./lexer.ts"
import { UNOPS, BINOPS, type Node, LiteralNode, VariableNode, AssignNode, UnOpNode, BinOpNode } from "./nodes.ts"

// microts parser
// by las-r

// constants
const BINARYOPS = new Set([...Object.keys(BINOPS), "&&", "||"])
const ESCAPES: Record<string, string> = {
    n: "\n",
    t: "\t",
    r: "\r",
    "\\": "\\",
    '"': '"',
}

// atom
function parsea(tokens: Tokens): Node {
    // unary ops
    if (Object.hasOwn(UNOPS, tokens.peek())) {
        let op = tokens.peek()
        let a = parsea(tokens)
        return new UnOpNode(op, a)
    }

    // parentheses
    if (tokens.peek() === "(") {
        tokens.eat()
        let node = parsex(tokens)
        tokens.expect(")")
        return node
    }

    // literal and variable
    const tok = tokens.eat()
    const c = tok
    let node: Node
    if (c === '"') {
        const unescaped = tok
            .slice(1, -1)
            .replace(/\\(.)/g, (_, ch: string) => ESCAPES[ch] ?? ch)
        node = new LiteralNode(unescaped)
    } else if (/^\d$/.test(c)) {
        node = new LiteralNode(Number(tok))
    } else if (/^[a-zA-Z_]$/.test(c)) {
        node = new VariableNode(tok)
    } else {
        throw new SyntaxError(`Unexpected token: ${tok}`)
    }
    return node
}

// expression
function parsex(tokens: Tokens): Node {
    let a = parsea(tokens)
    while (tokens.canEat() && BINARYOPS.has(tokens.peek())) {
        let op = tokens.eat()
        let b = parsea(tokens)
        a = new BinOpNode(a, op, b)
    }
    return a
}

// statement
function parses(tokens: Tokens): Node {
    // assignment
    let left = parsex(tokens)
    if (tokens.peek() === "=") {
        tokens.eat()
        let right = parsex(tokens)
        if (left instanceof VariableNode) {
            return new AssignNode(left.name, right)
        }
    }

    // fallback
    return left
}

// source
export function parse(tokens: Tokens): Node[] {
    let nodes: Node[] = []
    while (tokens.canEat()) {
        nodes.push(parses(tokens))
    }
    return nodes
}