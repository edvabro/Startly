import type { Direction, MoveCommand, TurnCommand } from '@levels/types';
import type { RuntimeContext, ConditionType } from './runtime';
import { evaluateCondition } from './runtime';

const MAX_INSTRUCTIONS = 1000;
const MAX_NESTING_DEPTH = 10;
const MAX_CALL_DEPTH = 50;

export interface ParseError {
  message: string;
  line: number;
  column?: number;
}

export interface ParseResult {
  success: boolean;
  ast: ASTNode[];
  functions: Map<string, FunctionDef>;
  errors: ParseError[];
}

export interface ExecuteResult {
  success: boolean;
  moves: MoveCommand[];
  turns: TurnCommand[];
  errors: ParseError[];
  totalExpanded: number;
}

type TokenType =
  | 'MOVE'
  | 'TURN'
  | 'REPEAT'
  | 'IF'
  | 'ELSE'
  | 'DEF'
  | 'IDENTIFIER'
  | 'CONDITION'
  | 'NUMBER'
  | 'LBRACE'
  | 'RBRACE'
  | 'LPAREN'
  | 'RPAREN'
  | 'EOF';

interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

const TURN_MAP: Record<string, Direction> = {
  R: 'right',
  L: 'left',
  U: 'up',
  D: 'down',
};

const FORWARD_KEYWORDS = new Set(['F', 'Forward', 'forward', 'move', 'Move']);

const KEYWORDS = new Set(['repeat', 'if', 'else', 'def']);

const CONDITION_NAMES: Set<string> = new Set([
  'frontIsClear',
  'frontIsBlocked',
  'onBook',
  'onTerminal',
  'onCollectible',
  'onExit',
  'facingUp',
  'facingDown',
  'facingLeft',
  'facingRight',
]);

/**
 * Count the number of non-empty, non-comment lines in code
 */
function countLines(code: string): number {
  const lines = code.split('\n');
  let count = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed !== '' && !trimmed.startsWith('//')) {
      count++;
    }
  }
  return count;
}

function tokenize(code: string): { tokens: Token[]; errors: ParseError[] } {
  const tokens: Token[] = [];
  const errors: ParseError[] = [];
  const lines = code.split('\n');

  for (let lineNum = 0; lineNum < lines.length; lineNum++) {
    const line = lines[lineNum] ?? '';
    let col = 0;

    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('//')) {
      continue;
    }

    while (col < line.length) {
      const char = line[col];

      if (char === ' ' || char === '\t') {
        col++;
        continue;
      }

      if (char === '/' && line[col + 1] === '/') {
        break;
      }

      if (char === '{') {
        tokens.push({ type: 'LBRACE', value: '{', line: lineNum + 1, column: col + 1 });
        col++;
        continue;
      }
      if (char === '}') {
        tokens.push({ type: 'RBRACE', value: '}', line: lineNum + 1, column: col + 1 });
        col++;
        continue;
      }
      if (char === '(') {
        tokens.push({ type: 'LPAREN', value: '(', line: lineNum + 1, column: col + 1 });
        col++;
        continue;
      }
      if (char === ')') {
        tokens.push({ type: 'RPAREN', value: ')', line: lineNum + 1, column: col + 1 });
        col++;
        continue;
      }

      if (char === ';') {
        col++;
        continue;
      }

      if (/\d/.test(char ?? '')) {
        let numStr = '';
        const startCol = col;
        while (col < line.length && /\d/.test(line[col] ?? '')) {
          numStr += line[col];
          col++;
        }
        tokens.push({ type: 'NUMBER', value: numStr, line: lineNum + 1, column: startCol + 1 });
        continue;
      }

      if (/[a-zA-Z_]/.test(char ?? '')) {
        let ident = '';
        const startCol = col;
        while (col < line.length && /[a-zA-Z_0-9]/.test(line[col] ?? '')) {
          ident += line[col];
          col++;
        }

        if (ident === 'repeat') {
          tokens.push({ type: 'REPEAT', value: ident, line: lineNum + 1, column: startCol + 1 });
        } else if (ident === 'if') {
          tokens.push({ type: 'IF', value: ident, line: lineNum + 1, column: startCol + 1 });
        } else if (ident === 'else') {
          tokens.push({ type: 'ELSE', value: ident, line: lineNum + 1, column: startCol + 1 });
        } else if (ident === 'def') {
          tokens.push({ type: 'DEF', value: ident, line: lineNum + 1, column: startCol + 1 });
        } else if (CONDITION_NAMES.has(ident)) {
          tokens.push({ type: 'CONDITION', value: ident, line: lineNum + 1, column: startCol + 1 });
        } else if (TURN_MAP[ident]) {
          tokens.push({ type: 'TURN', value: ident, line: lineNum + 1, column: startCol + 1 });
        } else if (FORWARD_KEYWORDS.has(ident)) {
          tokens.push({ type: 'MOVE', value: ident, line: lineNum + 1, column: startCol + 1 });
        } else {
          tokens.push({ type: 'IDENTIFIER', value: ident, line: lineNum + 1, column: startCol + 1 });
        }
        continue;
      }

      errors.push({
        message: `Unexpected character: "${char}"`,
        line: lineNum + 1,
        column: col + 1,
      });
      col++;
    }
  }

  tokens.push({ type: 'EOF', value: '', line: lines.length, column: 0 });
  return { tokens, errors };
}

export type ASTNode = MoveNode | TurnNode | RepeatNode | IfNode | CallNode;

export interface MoveNode {
  type: 'move';
  line: number;
}

export interface TurnNode {
  type: 'turn';
  direction: Direction;
  line: number;
}

export interface RepeatNode {
  type: 'repeat';
  count: number;
  body: ASTNode[];
  line: number;
}

export interface IfNode {
  type: 'if';
  condition: ConditionType;
  thenBody: ASTNode[];
  elseBody: ASTNode[];
  line: number;
}

export interface CallNode {
  type: 'call';
  name: string;
  line: number;
}

export interface FunctionDef {
  name: string;
  body: ASTNode[];
  line: number;
}

function parse(tokens: Token[]): {
  ast: ASTNode[];
  functions: Map<string, FunctionDef>;
  errors: ParseError[];
} {
  const errors: ParseError[] = [];
  const functions = new Map<string, FunctionDef>();
  let pos = 0;

  function current(): Token {
    return tokens[pos] ?? { type: 'EOF', value: '', line: 0, column: 0 };
  }

  function advance(): Token {
    const tok = current();
    pos++;
    return tok;
  }

  function expect(type: TokenType, context: string): Token | null {
    const tok = current();
    if (tok.type !== type) {
      errors.push({
        message: `Expected ${type.toLowerCase()} ${context}, got "${tok.value || tok.type}"`,
        line: tok.line,
        column: tok.column,
      });
      return null;
    }
    return advance();
  }

  function parseBlock(depth: number): ASTNode[] {
    if (depth > MAX_NESTING_DEPTH) {
      const tok = current();
      errors.push({
        message: `Maximum nesting depth (${MAX_NESTING_DEPTH}) exceeded`,
        line: tok.line,
        column: tok.column,
      });
      return [];
    }

    const nodes: ASTNode[] = [];

    while (current().type !== 'RBRACE' && current().type !== 'EOF') {
      const tok = current();

      if (tok.type === 'TURN') {
        advance();
        const direction = TURN_MAP[tok.value];
        if (direction) {
          nodes.push({ type: 'turn', direction, line: tok.line });
        }
      } else if (tok.type === 'MOVE') {
        advance();
        nodes.push({ type: 'move', line: tok.line });
      } else if (tok.type === 'REPEAT') {
        const repeatNode = parseRepeat(depth);
        if (repeatNode) {
          nodes.push(repeatNode);
        }
      } else if (tok.type === 'IF') {
        const ifNode = parseIf(depth);
        if (ifNode) {
          nodes.push(ifNode);
        }
      } else if (tok.type === 'DEF') {
        // Parse function definition (only at top level, but we allow it in blocks too)
        parseFunctionDef();
      } else if (tok.type === 'IDENTIFIER') {
        // Function call
        advance();
        nodes.push({ type: 'call', name: tok.value, line: tok.line });
      } else if (tok.type === 'ELSE') {
        errors.push({
          message: 'Unexpected "else" without matching "if"',
          line: tok.line,
          column: tok.column,
        });
        advance();
      } else {
        errors.push({
          message: `Unexpected token: "${tok.value || tok.type}"`,
          line: tok.line,
          column: tok.column,
        });
        advance();
      }
    }

    return nodes;
  }

  function parseRepeat(depth: number): RepeatNode | null {
    const repeatTok = advance();

    if (!expect('LPAREN', 'after repeat')) {
      while (current().type !== 'LBRACE' && current().type !== 'EOF') {
        advance();
      }
    }

    const countTok = current();
    let count = 1;
    if (countTok.type === 'NUMBER') {
      count = parseInt(countTok.value, 10);
      advance();

      if (count <= 0) {
        errors.push({
          message: `Repeat count must be positive, got ${count}`,
          line: countTok.line,
          column: countTok.column,
        });
        count = 1;
      }

      if (count > 100) {
        errors.push({
          message: `Repeat count too large (max 100), got ${count}`,
          line: countTok.line,
          column: countTok.column,
        });
        count = 100;
      }
    } else {
      errors.push({
        message: 'Expected number after repeat(',
        line: countTok.line,
        column: countTok.column,
      });
    }

    expect('RPAREN', 'after repeat count');

    if (!expect('LBRACE', 'to start repeat block')) {
      return null;
    }

    const body = parseBlock(depth + 1);
    expect('RBRACE', 'to end repeat block');

    return { type: 'repeat', count, body, line: repeatTok.line };
  }

  function parseIf(depth: number): IfNode | null {
    const ifTok = advance();

    if (!expect('LPAREN', 'after if')) {
      while (current().type !== 'LBRACE' && current().type !== 'EOF') {
        advance();
      }
    }

    const condTok = current();
    let condition: ConditionType = 'frontIsClear';

    if (condTok.type === 'CONDITION') {
      condition = condTok.value as ConditionType;
      advance();
    } else {
      errors.push({
        message: `Expected condition (e.g., frontIsClear, onBook), got "${condTok.value || condTok.type}"`,
        line: condTok.line,
        column: condTok.column,
      });
    }

    expect('RPAREN', 'after condition');

    if (!expect('LBRACE', 'to start if block')) {
      return null;
    }

    const thenBody = parseBlock(depth + 1);
    expect('RBRACE', 'to end if block');

    let elseBody: ASTNode[] = [];
    if (current().type === 'ELSE') {
      advance();

      if (!expect('LBRACE', 'to start else block')) {
        return { type: 'if', condition, thenBody, elseBody, line: ifTok.line };
      }

      elseBody = parseBlock(depth + 1);
      expect('RBRACE', 'to end else block');
    }

    return { type: 'if', condition, thenBody, elseBody, line: ifTok.line };
  }

  function parseFunctionDef(): void {
    const defTok = advance(); // consume 'def'

    const nameTok = current();
    if (nameTok.type !== 'IDENTIFIER') {
      errors.push({
        message: `Expected function name after "def", got "${nameTok.value || nameTok.type}"`,
        line: nameTok.line,
        column: nameTok.column,
      });
      // Try to recover
      while (current().type !== 'LBRACE' && current().type !== 'EOF') {
        advance();
      }
      if (current().type === 'LBRACE') {
        advance();
        parseBlock(1);
        if (current().type === 'RBRACE') advance();
      }
      return;
    }
    advance();

    const funcName = nameTok.value;

    // Check for reserved names
    if (KEYWORDS.has(funcName) || TURN_MAP[funcName] || CONDITION_NAMES.has(funcName)) {
      errors.push({
        message: `Cannot use reserved word "${funcName}" as function name`,
        line: nameTok.line,
        column: nameTok.column,
      });
    }

    // Check for duplicate
    if (functions.has(funcName)) {
      errors.push({
        message: `Function "${funcName}" is already defined`,
        line: nameTok.line,
        column: nameTok.column,
      });
    }

    if (!expect('LBRACE', 'to start function body')) {
      return;
    }

    const body = parseBlock(1);
    expect('RBRACE', 'to end function body');

    functions.set(funcName, { name: funcName, body, line: defTok.line });
  }

  // First pass: collect all function definitions
  // We need to scan ahead for all 'def' statements
  const savedPos = pos;
  while (current().type !== 'EOF') {
    if (current().type === 'DEF') {
      parseFunctionDef();
    } else {
      advance();
    }
  }

  // Reset and parse main code (skipping def statements)
  pos = 0;

  const mainNodes: ASTNode[] = [];
  while (current().type !== 'EOF') {
    const tok = current();

    if (tok.type === 'DEF') {
      // Skip function definition (already parsed)
      advance(); // def
      if (current().type === 'IDENTIFIER') advance(); // name
      if (current().type === 'LBRACE') {
        advance();
        let braceDepth = 1;
        while (braceDepth > 0 && current().type !== 'EOF') {
          if (current().type === 'LBRACE') braceDepth++;
          if (current().type === 'RBRACE') braceDepth--;
          advance();
        }
      }
    } else if (tok.type === 'TURN') {
      advance();
      const direction = TURN_MAP[tok.value];
      if (direction) {
        mainNodes.push({ type: 'turn', direction, line: tok.line });
      }
    } else if (tok.type === 'MOVE') {
      advance();
      if (current().type === 'LPAREN') {
        advance();
        expect('RPAREN', 'after move command');
      }
      mainNodes.push({ type: 'move', line: tok.line });
    } else if (tok.type === 'REPEAT') {
      const repeatNode = parseRepeat(0);
      if (repeatNode) {
        mainNodes.push(repeatNode);
      }
    } else if (tok.type === 'IF') {
      const ifNode = parseIf(0);
      if (ifNode) {
        mainNodes.push(ifNode);
      }
    } else if (tok.type === 'IDENTIFIER') {
      advance();
      mainNodes.push({ type: 'call', name: tok.value, line: tok.line });
    } else if (tok.type === 'ELSE') {
      errors.push({
        message: 'Unexpected "else" without matching "if"',
        line: tok.line,
        column: tok.column,
      });
      advance();
    } else {
      advance();
    }
  }

  return { ast: mainNodes, functions, errors };
}

export function executeAST(
  nodes: ASTNode[],
  context: RuntimeContext,
  functions: Map<string, FunctionDef>,
  stepCounter: { value: number },
  callStack: string[],
  errors: ParseError[]
): { moves: MoveCommand[]; turns: TurnCommand[] } {
  const moves: MoveCommand[] = [];
  const turns: TurnCommand[] = [];

  for (const node of nodes) {
    if (stepCounter.value >= MAX_INSTRUCTIONS) {
      errors.push({
        message: `Maximum instruction limit (${MAX_INSTRUCTIONS}) exceeded. Simplify your code.`,
        line: node.line,
      });
      break;
    }

    if (node.type === 'turn') {
      stepCounter.value++;
      context.facing = node.direction;
      turns.push({ direction: node.direction, step: stepCounter.value });
    } else if (node.type === 'move') {
      stepCounter.value++;
      moves.push({ direction: context.facing, step: stepCounter.value });
      updateContextPosition(context, context.facing);
    } else if (node.type === 'repeat') {
      for (let i = 0; i < node.count; i++) {
        if (stepCounter.value >= MAX_INSTRUCTIONS) {
          errors.push({
            message: `Maximum instruction limit (${MAX_INSTRUCTIONS}) exceeded at repeat iteration ${i + 1}.`,
            line: node.line,
          });
          break;
        }
        const expanded = executeAST(
          node.body,
          context,
          functions,
          stepCounter,
          callStack,
          errors
        );
        moves.push(...expanded.moves);
        turns.push(...expanded.turns);
      }
    } else if (node.type === 'if') {
      const conditionResult = evaluateCondition(node.condition, context);
      const branch = conditionResult ? node.thenBody : node.elseBody;
      const branchResult = executeAST(
        branch,
        context,
        functions,
        stepCounter,
        callStack,
        errors
      );
      moves.push(...branchResult.moves);
      turns.push(...branchResult.turns);
    } else if (node.type === 'call') {
      const funcDef = functions.get(node.name);

      if (!funcDef) {
        errors.push({
          message: `Undefined function: "${node.name}"`,
          line: node.line,
        });
        continue;
      }

      // Check for recursion
      if (callStack.includes(node.name)) {
        errors.push({
          message: `Recursion detected: "${node.name}" calls itself (call chain: ${[...callStack, node.name].join(' → ')})`,
          line: node.line,
        });
        continue;
      }

      // Check call depth
      if (callStack.length >= MAX_CALL_DEPTH) {
        errors.push({
          message: `Maximum call depth (${MAX_CALL_DEPTH}) exceeded when calling "${node.name}"`,
          line: node.line,
        });
        continue;
      }

      // Execute function body
      const newCallStack = [...callStack, node.name];
      const funcResult = executeAST(
        funcDef.body,
        context,
        functions,
        stepCounter,
        newCallStack,
        errors
      );
      moves.push(...funcResult.moves);
      turns.push(...funcResult.turns);
    }
  }

  return { moves, turns };
}

/**
 * Update context position based on a move direction
 */
function updateContextPosition(context: RuntimeContext, direction: Direction): void {
  const deltas: Record<Direction, { dx: number; dy: number }> = {
    up: { dx: 0, dy: -1 },
    down: { dx: 0, dy: 1 },
    left: { dx: -1, dy: 0 },
    right: { dx: 1, dy: 0 },
  };
  const delta = deltas[direction];
  context.playerX += delta.dx;
  context.playerY += delta.dy;
  context.facing = direction;

  const tile = context.getPlayerTile();
  if (tile.collectible && !context.collected.has(tile.collectible.id)) {
    context.collected.add(tile.collectible.id);
  }

  const button = context.level.buttons?.find(
    (b) => b.x === context.playerX && b.y === context.playerY
  );
  if (button && !context.pressedButtons.has(button.id)) {
    context.pressedButtons.add(button.id);
    for (const doorId of button.opens) {
      context.openDoors.add(doorId);
    }
  }
}

export function parseCode(code: string): ParseResult {
  const { tokens, errors: tokenErrors } = tokenize(code);

  if (tokenErrors.length > 0) {
    return {
      success: false,
      ast: [],
      functions: new Map(),
      errors: tokenErrors,
    };
  }

  const { ast, functions, errors: parseErrors } = parse(tokens);

  if (parseErrors.length > 0) {
    return {
      success: false,
      ast: [],
      functions: new Map(),
      errors: parseErrors,
    };
  }

  return {
    success: true,
    ast,
    functions,
    errors: [],
  };
}

export function parseAndExecute(
  code: string,
  context: RuntimeContext
): ExecuteResult {
  // Check line limit BEFORE parsing
  const lineCount = countLines(code);
  if (context.level.constraints?.maxLines !== undefined) {
    if (lineCount > context.level.constraints.maxLines) {
      return {
        success: false,
        moves: [],
        turns: [],
        errors: [
          {
            message: `Too many lines! Maximum allowed: ${context.level.constraints.maxLines}, your code has ${lineCount} lines.`,
            line: 1,
          },
        ],
        totalExpanded: 0,
      };
    }
  }

  const parseResult = parseCode(code);

  if (!parseResult.success) {
    return {
      success: false,
      moves: [],
      errors: parseResult.errors,
      totalExpanded: 0,
    };
  }

  const executeErrors: ParseError[] = [];
  const stepCounter = { value: 0 };
  const callStack: string[] = [];
  const result = executeAST(
    parseResult.ast,
    context,
    parseResult.functions,
    stepCounter,
    callStack,
    executeErrors
  );

  if (executeErrors.length > 0) {
    return {
      success: false,
      moves: [],
      turns: [],
      errors: executeErrors,
      totalExpanded: stepCounter.value,
    };
  }

  if (result.moves.length === 0 && result.turns.length === 0) {
    return {
      success: false,
      moves: [],
      turns: [],
      errors: [{ message: 'No commands found', line: 1 }],
      totalExpanded: 0,
    };
  }

  return {
    success: true,
    moves: result.moves,
    turns: result.turns,
    errors: [],
    totalExpanded: stepCounter.value,
  };
}

export function formatErrors(errors: ParseError[]): string {
  return errors
    .map((e) => {
      const location = e.column ? `Line ${e.line}:${e.column}` : `Line ${e.line}`;
      return `${location}: ${e.message}`;
    })
    .join('\n');
}
