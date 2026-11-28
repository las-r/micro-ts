import { Tokens } from "./lexer.ts"
import { 
    UNOPS, 
    BINOPS, 
    type Node, 
    LiteralNode, 
    VariableNode, 
    AssignNode, 
    UnOpNode, 
    BinOpNode, 
    ArrayNode, 
    IndexNode, 
    IndexAssignNode, 
    IfNode,
    WhileNode,
    BreakNode
} from "./nodes.ts"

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
function parsea(tokens: Tokens, index = true): Node {
    // array
    if (tokens.peek() === "[") {
        tokens.eat()
        const items = []
        if (tokens.peek() !== "]") {
            items.push(parsex(tokens))
            while (tokens.peek() === ",") {
                tokens.eat()
                items.push(parsex(tokens))
            }
        }
        tokens.expect("]")
        let node: Node = new ArrayNode(items)
        while (index && tokens.peek() === ":") {
            tokens.eat()
            const ix = parsea(tokens, false)
            node = new IndexNode(node, ix)
        }
        return node
    }

    // unary ops
    if (Object.hasOwn(UNOPS, tokens.peek())) {
        let op = tokens.eat()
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
    if (c.startsWith('"')) {
        const unescaped = tok
            .slice(1, -1)
            .replace(/\\(.)/g, (_, ch: string) => ESCAPES[ch] ?? ch)
        node = new LiteralNode(unescaped)
    } else if (/^\d+$/.test(c)) {
        node = new LiteralNode(Number(tok))
    } else if (/^[a-zA-Z_]\w*$/.test(c)) {
        node = new VariableNode(tok)
    } else {
        throw new SyntaxError(`Unexpected token: '${tok}'`)
    }

    // indexing
    while (index && tokens.peek() == ":") {
        tokens.eat()
        const iexpr = parsea(tokens, false)
        node = new IndexNode(node, iexpr)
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
    // if
    if (tokens.peek() === "if" || tokens.peek() === "else if") {
        tokens.eat()
        const cond = parsex(tokens)
        const body = []
        while (
            tokens.canEat() && !(
                tokens.peek() == "else if" || 
                tokens.peek() == "else" || 
                tokens.peek() == "end"
            )
        ) body.push(parses(tokens))
        if (tokens.peek() == "else if") return new IfNode(cond, body, [parses(tokens)])
        const ebody = []
        if (tokens.peek() == "else") {
            tokens.eat()
            while (tokens.canEat() && tokens.peek() != "end") {
                ebody.push(parses(tokens))
            }
        }
        tokens.expect("end")
        return new IfNode(cond, body, ebody)
    }

    // while
    if (tokens.peek() == "while") {
        tokens.eat()
        const cond = parsex(tokens)
        const body = []
        while (tokens.canEat() && tokens.peek() != "end") {
            body.push(parses(tokens))
        }
        tokens.expect("end")
        return new WhileNode(cond, body)
    }

    // break
    if (tokens.peek() == "break") {
        tokens.eat()
        return new BreakNode()
    }
    
    // assignment
    let left = parsex(tokens)
    if (tokens.peek() === "=") {
        tokens.eat()
        let right = parsex(tokens)
        if (left instanceof VariableNode) {
            return new AssignNode(left.name, right)
        } else if (left instanceof IndexNode) {
            return new IndexAssignNode(left.array, left.index, right)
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