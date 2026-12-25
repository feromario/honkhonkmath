import Phaser from 'phaser'

export type EquationToken = {
  value: string
  kind: 'number' | 'operator'
  object: Phaser.GameObjects.Text
  body: MatterJS.BodyType
  rotationToUpright: {
    startAngle: number
    rotationDelta: number
    startedAt: number
    duration: number
  } | null
}

type EquationEvaluation =
  | { valid: true; value: number }
  | { valid: false; message: string }

export const evaluateEquation = (tokens: EquationToken[]): EquationEvaluation => {
  if (tokens.length === 0) {
    return { valid: false, message: 'Place tokens in zone' }
  }

  const operands: number[] = []
  const operators: string[] = []
  let currentDigits = ''

  // Adjacent digit tokens combine into one operand, such as 3 and 7 becoming 37.
  for (const token of tokens) {
    if (token.kind === 'number' && /^\d+$/.test(token.value)) {
      currentDigits += token.value
    } else if (
      token.kind === 'operator' &&
      ['+', '−', '×'].includes(token.value)
    ) {
      if (currentDigits.length === 0) {
        return { valid: false, message: 'Invalid equation' }
      }
      const operand = Number(currentDigits)
      if (!Number.isSafeInteger(operand)) {
        return { valid: false, message: 'Invalid equation' }
      }

      operands.push(operand)
      operators.push(token.value)
      currentDigits = ''
    } else {
      return { valid: false, message: 'Invalid equation' }
    }
  }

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

  for (let index = 0; index < operators.length; index += 1) {
    const operator = operators[index]
    const nextNumber = operands[index + 1]

    if (operator === '×') {
      term *= nextNumber
    } else {
      total += pendingAdditiveOperator === '−' ? -term : term
      term = nextNumber
      pendingAdditiveOperator = operator
    }
  }

  total += pendingAdditiveOperator === '−' ? -term : term
  return { valid: true, value: total }
}
