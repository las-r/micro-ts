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

// exceptions
class Break {}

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
    eval(env: Env): RV | void {
        throw new Break()
    }
}