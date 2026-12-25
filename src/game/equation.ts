/** Domain types and arithmetic for tokens arranged in the construction zone. */
import Phaser from 'phaser'

/** A visible token and its physics body, plus state used while it settles upright. */
export type EquationToken = {
  /** Glyph and category used by equation parsing. */
  value: string
  /** Distinguishes digits from operators during parsing and rendering. */
  kind: 'number' | 'operator'
  /** Phaser display object and Matter body that move together in the scene. */
  object: Phaser.GameObjects.Text
  body: MatterJS.BodyType
  /** Progress state for the in-zone rotation animation; null means inactive. */
  rotationToUpright: {
    startAngle: number
    rotationDelta: number
    startedAt: number
    duration: number
  } | null
}

/** The result contract shared by equation validation and the result panel. */
type EquationEvaluation =
  // Keep numeric success output distinct from user-facing validation errors.
  | { valid: true; value: number }
  | { valid: false; message: string }

/**
 * Parses tokens from left to right, groups adjacent digits, and evaluates arithmetic.
 * Multiplication is applied before addition and subtraction.
 */
export const evaluateEquation = (tokens: EquationToken[]): EquationEvaluation => {
  // An empty zone is a normal user state, reported separately from malformed input.
  if (tokens.length === 0) {
    return { valid: false, message: 'Place tokens in zone' }
  }

  const operands: number[] = []
  const operators: string[] = []
  // Buffer adjacent digit tokens so a sequence such as 1, 2, 3 becomes 123.
  let currentDigits = ''

  // Building these arrays separates token parsing from precedence-aware evaluation.
  // Adjacent digit tokens combine into one operand, such as 3 and 7 becoming 37.
  for (const token of tokens) {
    if (token.kind === 'number' && /^\d+$/.test(token.value)) {
      currentDigits += token.value
    } else if (
      token.kind === 'operator' &&
      ['+', '−', '×'].includes(token.value)
    ) {
      // Operators require a complete left operand; this rejects leading/repeated operators.
      if (currentDigits.length === 0) {
        return { valid: false, message: 'Invalid equation' }
      }
      const operand = Number(currentDigits)
      // Reject values that JavaScript cannot represent as exact integers.
      if (!Number.isSafeInteger(operand)) {
        return { valid: false, message: 'Invalid equation' }
      }

      operands.push(operand)
      operators.push(token.value)
      // Begin parsing the next operand after accepting this operator.
      currentDigits = ''
    } else {
      return { valid: false, message: 'Invalid equation' }
    }
  }

  // A trailing operator leaves no final operand and therefore cannot form an equation.
  if (currentDigits.length === 0) {
    return { valid: false, message: 'Invalid equation' }
  }
  const finalOperand = Number(currentDigits)
  if (!Number.isSafeInteger(finalOperand) || operators.length === 0) {
    return { valid: false, message: 'Invalid equation' }
  }
  operands.push(finalOperand)

  let total = 0
  let term = operands[0]
  let pendingAdditiveOperator = '+'

  // Accumulate multiplication into each term before applying its additive operator.
  for (let index = 0; index < operators.length; index += 1) {
    const operator = operators[index]
    const nextNumber = operands[index + 1]

    if (operator === '×') {
      term *= nextNumber
    } else {
      // Addition/subtraction closes the previous term and starts a new one.
      total += pendingAdditiveOperator === '−' ? -term : term
      term = nextNumber
      pendingAdditiveOperator = operator
    }
  }

  // Apply the last unfinished term after the operator loop.
  total += pendingAdditiveOperator === '−' ? -term : term
  return { valid: true, value: total }
}
