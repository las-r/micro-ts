import * as fs from "node:fs";
import * as path from "node:path";
import * as lexer from "./lexer.ts"
import * as parser from "./parser.ts"

// microts nodes
// by las-r

// operators
export const UNOPS: Record<string, (a: any) => any> = {
    "-": (a) => -a,
    "~": (a) => ~a,
    "!": (a) => Number(a === 0)
}
export const BINOPS: Record<string, (a: any, b: any) => any> = {
    "+": (a, b) => a + b,
    "-": (a, b) => a - b,
    "*": (a, b) => a * b,
    "/": (a, b) => a / b,
    "%": (a, b) => a % b,
    "&": (a, b) => a & b,
    "|": (a, b) => a | b,
    "^": (a, b) => a ^ b,
    "==": (a, b) => Number(a === b),
    "!=": (a, b) => Number(a !== b),
    ">=": (a, b) => Number(a >= b),
    "<=": (a, b) => Number(a <= b),
    ">": (a, b) => Number(a > b),
    "<": (a, b) => Number(a < b),
}

// types
export type Env = Record<string, any>
export type RV = string | number | RV[]
type Callable = (...args: any[]) => RV | void

// exceptions
class Break {}

export class Return {
    value!: RV | null

    constructor(value: RV | void | null) {
        this.value = value ?? null;
    }
}

// function object
export class Function {
    params!: string[]
    body!: Node[]
    env!: Env

    constructor(params: string[], body: Node[], env: Env) {
        Object.assign(this, { params, body, env })
    }
}

// node base
export interface Node {
    eval(env: Env): RV | void
}

// literal
export class LiteralNode implements Node {
    v!: RV

    constructor(v: RV) {
        Object.assign(this, { v })
    }
    
    eval(env: Env): RV {
        return this.v
    }
}

// variable
export class VariableNode implements Node {
    name!: string

    constructor(name: string) {
        Object.assign(this, { name })
    }
    
    eval(env: Env): RV {
        if (Object.hasOwn(env, this.name)) return env[this.name]
        throw new Error(`Undefined variable: '${this.name}'`)
    }
}

export class AssignNode implements Node {
    name!: string
    value!: Node

    constructor(name: string, value: Node) {
        Object.assign(this, { name, value })
    }

    eval(env: Env): void {
        let value = this.value.eval(env)
        if (Array.isArray(value)) {
            value = [...value]
        }
        env[this.name] = value
    }
}

// operators
export class UnOpNode implements Node {
    op!: string
    a!: Node

    constructor(op: string, a: Node) {
        Object.assign(this, { op, a })
    }
    
    eval(env: Env): RV {
        if (Object.hasOwn(UNOPS, this.op)) {
            return UNOPS[this.op](this.a.eval(env))
        }
        throw new Error(`Unknown unary operator: '${this.op}'`)
    }
}

export class BinOpNode implements Node {
    a!: Node
    op!: string
    b!: Node

    constructor(a: Node, op: string, b: Node) {
        Object.assign(this, { a, op, b })
    }
    
    eval(env: Env): RV {
        let a = this.a.eval(env)
        if (this.op == "&&") return Number(a !== 0 && this.b.eval(env) !== 0)
        if (this.op == "||") return Number(a !== 0 || this.b.eval(env) !== 0)
        let b = this.b.eval(env)
        if (Object.hasOwn(BINOPS, this.op)) {
            return BINOPS[this.op](a, b)
        }
        throw new Error(`Unknown binary operator: '${this.op}'`)
    }
}

// array
export class ArrayNode implements Node {
    items!: Node[]

    constructor(items: Node[]) {
        Object.assign(this, { items })
    }

    eval(env: Env): RV[] {
        return this.items.map((i) => i.eval(env) as RV)
    }
}

export class IndexNode implements Node {
    array!: Node
    index!: Node

    constructor(array: Node, index: Node) {
        Object.assign(this, { array, index })
    }

    eval(env: Env): RV {
        const array = this.array.eval(env)
        const index = this.index.eval(env)
        if ((Array.isArray(array) || typeof array === "string") && typeof index === "number") {
            return array[index]
        }
        throw new Error("Invalid index operation")
    }
}

export class IndexAssignNode implements Node {
    array!: Node
    index!: Node
    value!: Node

    constructor(array: Node, index: Node, value: Node) {
        Object.assign(this, { array, index, value })
    }

    eval(env: Env): void {
        const array = this.array.eval(env)
        const index = this.index.eval(env)
        const value = this.value.eval(env)
        if (Array.isArray(array) && typeof index === "number" && value !== undefined) {
            array[index] = Array.isArray(value) ? [...value] : value
            return
        }
        throw new Error("Invalid index assignment")
    }
}

// control flow
export class IfNode implements Node {
    cond!: Node
    body!: Node[]
    ebody!: Node[]

    constructor(cond: Node, body: Node[], ebody: Node[]) {
        Object.assign(this, { cond, body, ebody })
    }

    eval(env: Env): void {
        if (this.cond.eval(env) !== 0) {
            for (const n of this.body) n.eval(env)
        } else {
            for (const n of this.ebody) n.eval(env)
        }
    }
}

export class WhileNode implements Node {
    cond!: Node
    body!: Node[]

    constructor(cond: Node, body: Node[]) {
        Object.assign(this, { cond, body})
    }

    eval(env: Env): void {
        while (this.cond.eval(env) !== 0) {
            try {
                for (const n of this.body) n.eval(env)
            } catch (e) {
                if (e instanceof Break) break 
                else throw e
            }
        }
    }
}

export class BreakNode implements Node {
    eval(env: Env): never {
        throw new Break()
    }
}

// functional
export class FunctionNode implements Node {
    name!: string
    params!: string[]
    body!: Node[]

    constructor(name: string, params: string[], body: Node[]) {
        Object.assign(this, { name, params, body })
    }

    eval(env: Env): void {
        env[this.name] = new Function(this.params, this.body, env)
    }
}

export class CallNode implements Node {
    name!: string
    args!: Node[]

    constructor(name: string, args: Node[]) {
        Object.assign(this, { name, args })
    }

    eval(env: Env): RV | void {
        if (!Object.hasOwn(env, this.name)) throw new Error(`Undefined function: '${this.name}'`)
        const f = env[this.name]
        const copy = <T>(v: T): T => (Array.isArray(v) ? structuredClone(v) : v)
        const eargs = this.args.map((a) => a.eval(env))
        if (typeof f === "function") return (f as Callable)(...eargs.map(copy))
        if (f instanceof Function) {
            if (this.args.length !== f.params.length) throw new Error(`Argument mismatch for ${this.name}`)
            const lenv: Env = Object.fromEntries(Object.entries(f.env).map(([k, v]) => [k, copy(v)]))
            f.params.forEach((p, i) => { lenv[p] = copy(eargs[i]) })
            try {
                for (const node of f.body) node.eval(lenv)
            } catch (e) {
                if (e instanceof Return) return e.value ?? undefined
                throw e
            }
            return
        }
        throw new Error(`'${this.name}' is not a callable function`)
    }
}

export class ReturnNode implements Node {
    x!: Node | null

    constructor(x: Node | null) {
        Object.assign(this, { x })
    }

    eval(env: Env): never {
        throw new Return(this.x ? this.x.eval(env) : null)
    }
}

// import
export class ImportNode implements Node {
    path!: Node

    constructor(path: Node) {
        Object.assign(this, { path })
    }

    eval(env: Env): void {
        const target = this.path.eval(env);
        if (typeof target !== "string") {
            throw new Error("Import path must be a string")
        }
        const base = path.dirname(env["__file"])
        const res = path.resolve(base, target)
        const source = fs.readFileSync(res, "utf-8")
        const tokens = lexer.tokenize(source)
        const nodes = parser.parse(tokens)
        const prevf = env["__file"]
        env["__file"] = res
        try {
            for (const n of nodes) n.eval(env)
        } finally {
            env["__file"] = prevf
        }
    }
}