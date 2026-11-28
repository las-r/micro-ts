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

// environment type
export type Env = Record<string, any>

// node base class
export interface Node {
    eval(env: Env): any
}

// literal
export class LiteralNode implements Node {
    v!: any

    constructor(v: any) {
        Object.assign(this, { v })
    }
    
    eval(env: Env): any {
        return this.v
    }
}

// variable
export class VariableNode implements Node {
    name!: string

    constructor(name: string) {
        Object.assign(this, { name })
    }
    
    eval(env: Env): any {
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

    eval(env: Env): any {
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
    
    eval(env: Env): any {
        if (Object.hasOwn(UNOPS, this.op)) {
            return UNOPS[this.op](this.a.eval(env))
        }
        throw new Error(`Unknown unary operator: ${this.op}`)
    }
}

export class BinOpNode implements Node {
    a!: Node
    op!: string
    b!: Node

    constructor(a: Node, op: string, b: Node) {
        Object.assign(this, { a, op, b })
    }
    
    eval(env: Env): any {
        let a = this.a.eval(env)
        if (this.op == "&&") return Number(a !== 0 && this.b.eval(env) !== 0)
        if (this.op == "||") return Number(a !== 0 || this.b.eval(env) !== 0)
        let b = this.b.eval(env)
        if (Object.hasOwn(BINOPS, this.op)) {
            return BINOPS[this.op](a, b)
        }
        throw new Error(`Unknown binary operator: ${this.op}`)
    }
}