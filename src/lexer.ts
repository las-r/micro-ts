// microts lexer
// by las-r

// token regex
const REGEX = new RegExp(
    [
        /(?<COMMENT>\/\/[^\n]*)/.source,
        /(?<NUMBER>\d+(?:\.\d+)?)/.source,
        /(?<STRING>"(?:\\.|[^"\\])*")/.source,
        /(?<KEYWORD>\b(?:end|if|else[ \t]+if|else|while|func|break|return)\b)/.source,
        /(?<OPER>==|!=|<=|>=|&&|\|\||[+\-*/%<>~&\|^()!:=,\[\]])/.source,
        /(?<IDENT>[a-zA-Z_]\w*)/.source,
        /(?<SKIP>[ \t\r\n]+)/.source,
        /(?<MISMATCH>.)/.source,
    ].join("|"),
    "g"
)

// token class
export class Tokens {
    private i = 0
    constructor(private tokens: string[]) {}

    canEat(): boolean {
        return this.i < this.tokens.length
    }

    eat(): string {
        this.i += 1
        return this.tokens[this.i - 1]
    }

    peek(): string {
        if (this.i >= this.tokens.length) {
            return ""
        }
        return this.tokens[this.i + 1]
    }

    expect(v: string): void {
        if (this.peek() !== v) {
            throw new SyntaxError(`Expected '${v}', got ${this.peek()}`)
        }
    }
}

// tokenizer
export function tokenize(code: string): Tokens {
    const tokens: string[] = []

    for (const match of code.matchAll(REGEX)) {
        const v = match[0]
        const groups = match.groups!

        if (groups.SKIP !== undefined || groups.COMMENT !== undefined) {
            continue
        } else if (groups.MISMATCH !== undefined) {
            throw new SyntaxError(`Unexpected token: '${v}'`)
        } else if (groups.KEYWORD !== undefined && v.startsWith("else") && v !== "else") {
            tokens.push("else if")
            continue
        }

        tokens.push(v)
    }

    return new Tokens(tokens)
}