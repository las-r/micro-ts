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
    BreakNode,
    FunctionNode,
    CallNode,
    ReturnNode,
    ImportNode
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
        const items: Node[] = []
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
        const op = tokens.eat()
        const a = parsea(tokens, index)
        return new UnOpNode(op, a)
    }

    // parentheses
    if (tokens.peek() === "(") {
        tokens.eat()
        let node = parsex(tokens)
        tokens.expect(")")
        while (index && tokens.peek() === ":") {
            tokens.eat()
            const ix = parsea(tokens, false)
            node = new IndexNode(node, ix)
        }
        return node
    }

    // literal, variable, and function call
    const tok = tokens.eat()
    let node: Node
    if (tok.startsWith('"')) {
        const unescaped = tok
            .slice(1, -1)
            .replace(/\\(.)/g, (_, ch: string) => ESCAPES[ch] ?? ch)
        node = new LiteralNode(unescaped)
    } else if (/^\d+(\.\d+)?$/.test(tok)) {
        node = new LiteralNode(Number(tok))
    } else if (/^[a-zA-Z_]\w*$/.test(tok)) {
        if (tokens.peek() === "(") {
            tokens.eat()
            const args: Node[] = []
            if (tokens.peek() !== ")") {
                args.push(parsex(tokens))
                while (tokens.peek() === ",") {
                    tokens.eat()
                    args.push(parsex(tokens))
                }
            }
            tokens.expect(")")
            node = new CallNode(tok, args)
        } else {
            node = new VariableNode(tok)
        }
    } else {
        throw new SyntaxError(`Unexpected token: '${tok}'`)
    }

    // indexing
    while (index && tokens.peek() === ":") {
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
        const op = tokens.eat()
        const b = parsea(tokens)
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
        const body: Node[] = []
        while (
            tokens.canEat() &&
            !["else if", "else", "end"].includes(tokens.peek())
        ) {
            body.push(parses(tokens))
        }
        if (tokens.peek() === "else if") {
            return new IfNode(cond, body, [parses(tokens)])
        }
        const ebody: Node[] = []
        if (tokens.peek() === "else") {
            tokens.eat()
            while (tokens.canEat() && tokens.peek() !== "end") {
                ebody.push(parses(tokens))
            }
        }
        tokens.expect("end")
        return new IfNode(cond, body, ebody)
    }

    // while
    if (tokens.peek() === "while") {
        tokens.eat()
        const cond = parsex(tokens)
        const body: Node[] = []
        while (tokens.canEat() && tokens.peek() !== "end") {
            body.push(parses(tokens))
        }
        tokens.expect("end")
        return new WhileNode(cond, body)
    }

    // break
    if (tokens.peek() === "break") {
        tokens.eat()
        return new BreakNode()
    }

    // function definition
    if (tokens.peek() === "func") {
        tokens.eat()
        const name = tokens.eat()
        const params: string[] = []
        if (tokens.peek() === "(") {
            tokens.eat()
            if (tokens.peek() !== ")") {
                params.push(tokens.eat())
                while (tokens.peek() === ",") {
                    tokens.eat()
                    params.push(tokens.eat())
                }
            }
            tokens.expect(")")
        }
        const body: Node[] = []
        while (tokens.canEat() && tokens.peek() !== "end") {
            body.push(parses(tokens))
        }
        tokens.expect("end")
        return new FunctionNode(name, params, body)
    }

    // return
    if (tokens.peek() === "return") {
        tokens.eat()
        let expr: Node | null = null
        if (
            tokens.canEat() &&
            !["end", "if", "else", "while", "func"].includes(tokens.peek())
        ) {
            expr = parsex(tokens)
        }
        return new ReturnNode(expr)
    }

    // import
    if (tokens.peek() === "import") {
        tokens.eat()
        const path = parsex(tokens)
        return new ImportNode(path)
    }

    // assignment
    const lhs = parsex(tokens)
    if (tokens.peek() === "=") {
        tokens.eat()
        const rhs = parsex(tokens)
        if (lhs instanceof VariableNode) {
            return new AssignNode(lhs.name, rhs)
        }
        if (lhs instanceof IndexNode) {
            return new IndexAssignNode(lhs.array, lhs.index, rhs)
        }
        throw new SyntaxError("Invalid assignment target")
    }

    // fallback expression
    return lhs
}

// parser
export function parse(tokens: Tokens): Node[] {
    const nodes: Node[] = []
    while (tokens.canEat()) {
        nodes.push(parses(tokens))
    }
    return nodes
}
