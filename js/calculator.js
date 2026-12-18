document.addEventListener('DOMContentLoaded', function () {
  const displayEl = document.getElementById('calc-display');
  const exprEl = document.getElementById('calc-expression');
  const keysEl = document.getElementById('calc-keys');
  const angleBtn = document.getElementById('angle-toggle');
  const historyListEl = document.getElementById('calc-history-list');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const copyBtn = document.getElementById('copy-result-btn');

  let currentInput = '0';
  let justEvaluated = false;
  let angleMode = 'DEG';
  let history = JSON.parse(localStorage.getItem('calc_history_v2') || '[]');

  function formatNumber(num) {
    if (!Number.isFinite(num)) return 'Error';
    if (Math.abs(num) < 1e-12) return '0';
    const cleaned = Number(num.toPrecision(12));
    return String(cleaned);
  }

  function factorial(n) {
    if (!Number.isInteger(n) || n < 0 || n > 170) {
      throw new Error('Invalid factorial');
    }
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }

  // Safe Tokenizer + Recursive Descent Parser (no eval)
  function tokenize(expr) {
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (ch === ' ') {
        i++;
        continue;
      }
      if ((ch >= '0' && ch <= '9') || ch === '.') {
        let num = '';
        let dots = 0;
        while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
          if (expr[i] === '.') dots++;
          if (dots > 1) throw new Error('Invalid number');
          num += expr[i++];
        }
        tokens.push({ type: 'num', value: parseFloat(num) });
        continue;
      }
      if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
        let id = '';
        while (i < expr.length && ((expr[i] >= 'a' && expr[i] <= 'z') || (expr[i] >= 'A' && expr[i] <= 'Z'))) {
          id += expr[i++].toLowerCase();
        }
        tokens.push({ type: 'id', value: id });
        continue;
      }
      if ('+-*/^()%!'.includes(ch)) {
        tokens.push({ type: 'op', value: ch });
        i++;
        continue;
      }
      throw new Error(`Unexpected character: ${ch}`);
    }
    return tokens;
  }

  function evaluateExpression(rawExpr) {
    // Auto-close unmatched opening parentheses
    let openCount = 0;
    for (const ch of rawExpr) {
      if (ch === '(') openCount++;
      if (ch === ')') openCount--;
    }
    let balanced = rawExpr;
    while (openCount > 0) {
      balanced += ')';
      openCount--;
    }

    const tokens = tokenize(balanced);
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function toRad(val) {
      return angleMode === 'DEG' ? (val * Math.PI) / 180 : val;
    }

    function parseExpr() {
      let left = parseTerm();
      while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parsePower();
        if (op === '/' && right === 0) throw new Error('Divide by zero');
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }

    function parsePower() {
      const base = parseUnary();
      if (peek() && peek().type === 'op' && peek().value === '^') {
        consume();
        const exp = parsePower();
        return Math.pow(base, exp);
      }
      return base;
    }

    function parseUnary() {
      if (peek() && peek().type === 'op' && peek().value === '-') {
        consume();
        return -parseUnary();
      }
      if (peek() && peek().type === 'op' && peek().value === '+') {
        consume();
        return parseUnary();
      }
      return parsePostfix();
    }

    function parsePostfix() {
      let val = parsePrimary();
      while (peek() && peek().type === 'op' && (peek().value === '!' || peek().value === '%')) {
        const op = consume().value;
        val = op === '!' ? factorial(val) : val / 100;
      }
      return val;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Incomplete expression');

      if (tok.type === 'num') {
        consume();
        // Implicit multiplication before '(' or identifier, e.g. 2pi or 2(3)
        if (peek() && ((peek().type === 'op' && peek().value === '(') || peek().type === 'id')) {
          return tok.value * parsePrimary();
        }
        return tok.value;
      }

      if (tok.type === 'id') {
        consume();
        if (tok.value === 'pi') return Math.PI;
        if (tok.value === 'e') return Math.E;

        if (!peek() || peek().type !== 'op' || peek().value !== '(') {
          throw new Error(`Expected '(' after ${tok.value}`);
        }
        consume(); // '('
        const arg = parseExpr();
        if (!peek() || peek().type !== 'op' || peek().value !== ')') {
          throw new Error("Expected ')'");
        }
        consume(); // ')'

        switch (tok.value) {
          case 'sin': return Math.sin(toRad(arg));
          case 'cos': return Math.cos(toRad(arg));
          case 'tan': return Math.tan(toRad(arg));
          case 'sqrt':
            if (arg < 0) throw new Error('Negative sqrt');
            return Math.sqrt(arg);
          case 'log':
            if (arg <= 0) throw new Error('Invalid log');
            return Math.log10(arg);
          case 'ln':
            if (arg <= 0) throw new Error('Invalid ln');
            return Math.log(arg);
          default:
            throw new Error(`Unknown function: ${tok.value}`);
        }
      }

      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const val = parseExpr();
        if (!peek() || peek().type !== 'op' || peek().value !== ')') {
          throw new Error("Missing ')'");
        }
        consume();
        return val;
      }

      throw new Error('Syntax error');
    }

    const result = parseExpr();
    if (pos < tokens.length) throw new Error('Unexpected trailing input');
    return result;
  }

  function updateUI() {
    displayEl.value = currentInput;
  }

  function renderHistory() {
    historyListEl.innerHTML = '';
    if (history.length === 0) {
      historyListEl.innerHTML = '<p class="text2" style="font-size:0.86rem;">No calculations yet.</p>';
      return;
    }
    history.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item';
      btn.innerHTML = `<div class="h-expr mono">${item.expr} =</div><div class="h-res mono">${item.result}</div>`;
      btn.addEventListener('click', () => {
        currentInput = item.result;
        exprEl.textContent = item.expr;
        justEvaluated = true;
        updateUI();
      });
      historyListEl.appendChild(btn);
    });
  }

  function insertValue(val) {
    const isOperator = '+-*/^%'.includes(val);

    if (currentInput === 'Error') {
      currentInput = '0';
    }

    if (justEvaluated) {
      if (isOperator || val === '!') {
        justEvaluated = false;
      } else {
        currentInput = val === '.' ? '0.' : val;
        justEvaluated = false;
        updateUI();
        return;
      }
    }

    if (currentInput === '0' && val !== '.' && !isOperator && val !== '!') {
      currentInput = val;
    } else {
      currentInput += val;
    }
    updateUI();
  }

  function handleEquals() {
    try {
      const raw = currentInput;
      const resultNum = evaluateExpression(raw);
      const formatted = formatNumber(resultNum);
      if (formatted === 'Error') throw new Error('Overflow');

      exprEl.textContent = `${raw} =`;
      currentInput = formatted;
      justEvaluated = true;
      updateUI();

      history.unshift({ expr: raw, result: formatted });
      history = history.slice(0, 20);
      localStorage.setItem('calc_history_v2', JSON.stringify(history));
      renderHistory();
    } catch (err) {
      exprEl.textContent = currentInput;
      currentInput = 'Error';
      justEvaluated = true;
      updateUI();
      if (window.showToast) window.showToast(err.message || 'Invalid expression');
    }
  }

  function handleAction(action) {
    if (action === 'all-clear') {
      currentInput = '0';
      exprEl.textContent = '\u00a0';
      justEvaluated = false;
      updateUI();
      return;
    }

    if (action === 'backspace') {
      if (currentInput === 'Error' || justEvaluated) {
        currentInput = '0';
        justEvaluated = false;
      } else if (currentInput.length <= 1) {
        currentInput = '0';
      } else {
        currentInput = currentInput.slice(0, -1);
      }
      updateUI();
      return;
    }

    if (action === 'equals') {
      handleEquals();
      return;
    }

    if (action === 'square') {
      currentInput = `(${currentInput})^2`;
      handleEquals();
      return;
    }

    if (action === 'reciprocal') {
      currentInput = `1/(${currentInput})`;
      handleEquals();
      return;
    }

    if (action === 'negate') {
      if (currentInput === '0' || currentInput === 'Error') return;
      currentInput = currentInput.startsWith('-') ? currentInput.slice(1) : `-${currentInput}`;
      updateUI();
    }
  }

  keysEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.insert) insertValue(btn.dataset.insert);
    else if (btn.dataset.action) handleAction(btn.dataset.action);
  });

  angleBtn.addEventListener('click', () => {
    angleMode = angleMode === 'DEG' ? 'RAD' : 'DEG';
    angleBtn.textContent = angleMode;
    if (window.showToast) window.showToast(`Angle mode: ${angleMode}`);
  });

  clearHistoryBtn.addEventListener('click', () => {
    history = [];
    localStorage.removeItem('calc_history_v2');
    renderHistory();
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentInput);
      if (window.showToast) window.showToast(`Copied ${currentInput}`);
    } catch {
      if (window.showToast) window.showToast('Copy failed');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (document.getElementById('cmd-palette')?.classList.contains('open')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if ((e.key >= '0' && e.key <= '9') || '+-*/^().%!'.includes(e.key)) {
      e.preventDefault();
      insertValue(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      handleAction('equals');
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      handleAction('backspace');
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleAction('all-clear');
    }
  });

  updateUI();
  renderHistory();
});
