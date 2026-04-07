
const FUNCTIONS = [
    {
        label: 'Вариант 7 (осн.)',
        formula: '4x³ − 5x² + 6x − 7',
        fn: x => 4*x**3 - 5*x**2 + 6*x - 7,
        antideriv: x => x**4 - (5/3)*x**3 + 3*x**2 - 7*x
    },
    {
        label: 'sin(x) + cos(x)',
        formula: 'sin(x) + cos(x)',
        fn: x => Math.sin(x) + Math.cos(x),
        antideriv: x => -Math.cos(x) + Math.sin(x)
    },
    {
        label: 'e^x − x²',
        formula: 'e^x − x²',
        fn: x => Math.exp(x) - x**2,
        antideriv: x => Math.exp(x) - x**3/3
    },
    {
        label: 'Вариант 8 (из табл.)',
        formula: '3x³ − 2x² − 7x − 8',
        fn: x => 3*x**3 - 2*x**2 - 7*x - 8,
        antideriv: x => (3/4)*x**4 - (2/3)*x**3 - (3.5)*x**2 - 8*x,
        defaultA: 2,
        defaultB: 3
    },
    {
        label: '1/√x  [несобств., разрыв в a]',
        formula: '1/√x',
        fn: x => 1 / Math.sqrt(x),
        antideriv: x => 2*Math.sqrt(x),
        improper: 'a',
        defaultA: 0,
        defaultB: 1
    },
    {
        label: '1/(1−x)  [несобств., расходящийся]',
        formula: '1/(1−x)',
        fn: x => 1/(1-x),
        antideriv: null,
        improper: 'b',
        divergent: true,
        defaultA: 0,
        defaultB: 1
    },
    {
        label: 'Вариант 9 (из табл.)',
        formula: '2x³ − 3x² + 5x − 9',
        fn: x => 2*x**3 - 3*x**2 + 5*x - 9,
        antideriv: x => 0.5*x**4 - x**3 + 2.5*x**2 - 9*x,
        defaultA: 1,
        defaultB: 2
    }
];

const METHODS = [
    { key: 'rectLeft',  label: 'Прямоугольники (левые)',   p: 1 },
    { key: 'rectRight', label: 'Прямоугольники (правые)',  p: 1 },
    { key: 'rectMid',   label: 'Прямоугольники (средние)', p: 2 },
    { key: 'trapezoid', label: 'Метод трапеций',           p: 2 },
    { key: 'simpson',   label: 'Метод Симпсона',           p: 4 }
];

let selectedFn = 0;
const methodState = { rectLeft: true, rectRight: true, rectMid: true, trapezoid: true, simpson: true };


//Методы

function evalFn(fn, x) {
    try {
        const v = fn(x);
        return isFinite(v) ? v : NaN;
    } catch { return NaN; }
}

function rectLeft(fn, a, b, n) {
    const h = (b - a) / n;
    let s = 0;
    for (let i = 0; i < n; i++) s += evalFn(fn, a + i * h);
    return s * h;
}

function rectRight(fn, a, b, n) {
    const h = (b - a) / n;
    let s = 0;
    for (let i = 1; i <= n; i++) s += evalFn(fn, a + i * h);
    return s * h;
}

function rectMid(fn, a, b, n) {
    const h = (b - a) / n;
    let s = 0;
    for (let i = 0; i < n; i++) s += evalFn(fn, a + (i + 0.5) * h);
    return s * h;
}

function trapezoid(fn, a, b, n) {
    const h = (b - a) / n;
    let s = (evalFn(fn, a) + evalFn(fn, b)) / 2;
    for (let i = 1; i < n; i++) s += evalFn(fn, a + i * h);
    return s * h;
}

function simpson(fn, a, b, n) {
    if (n % 2 !== 0) n++;
    const h = (b - a) / n;
    let s = evalFn(fn, a) + evalFn(fn, b);
    for (let i = 1; i < n; i++) s += evalFn(fn, a + i * h) * (i % 2 === 0 ? 2 : 4);
    return s * h / 3;
}

// Ньютон-Котес n=6 (
function newtonCotes6(fn, a, b) {
    const h = (b - a) / 6;
    const w = [41, 216, 27, 272, 27, 216, 41];
    let s = 0;
    for (let i = 0; i <= 6; i++) s += w[i] * evalFn(fn, a + i * h);
    return s * h / 140;
}

const INTEGRATORS = { rectLeft, rectRight, rectMid, trapezoid, simpson };


//Правило Рунге

function rungeMethod(integrator, fn, a, b, eps, p) {
    let n = 4;
    const iterations = [];
    let I_prev = integrator(fn, a, b, n);
    iterations.push({ n, value: I_prev, runge: null });

    for (let iter = 0; iter < 20; iter++) {
        n *= 2;
        const I_curr = integrator(fn, a, b, n);
        const runge = Math.abs(I_curr - I_prev) / (2**p - 1);
        iterations.push({ n, value: I_curr, runge });
        if (runge < eps) return { value: I_curr, n, iterations };
        I_prev = I_curr;
    }
    return { value: I_prev, n, iterations };
}


//Несобственные интегралы 2 рода

function improperIntegral(integrator, fnObj, a, b, eps) {
    const delta = 1e-4;
    if (fnObj.improper === 'a') {
        return rungeMethod(integrator, fnObj.fn, a + delta, b, eps, 2);
    } else if (fnObj.improper === 'b') {
        return rungeMethod(integrator, fnObj.fn, a, b - delta, eps, 2);
    } else if (fnObj.improper === 'mid') {
        const sing = fnObj.singularity;
        const r1 = rungeMethod(integrator, fnObj.fn, a, sing - delta, eps / 2, 2);
        const r2 = rungeMethod(integrator, fnObj.fn, sing + delta, b, eps / 2, 2);
        return { value: r1.value + r2.value, n: Math.max(r1.n, r2.n), iterations: r1.iterations };
    }
    return rungeMethod(integrator, fnObj.fn, a, b, eps, 2);
}


//Валидация

const LIMITS = {
    a:   { min: -1000, max: 1000 },
    b:   { min: -1000, max: 1000 },
    eps: { min: 1e-9,  max: 0.1  }
};

function validateField(id, name) {
    const input = document.getElementById(id);
    const hint = document.getElementById(id + 'Hint');
    const raw = input.value.trim();

    input.classList.remove('error');
    hint.textContent = LIMITS[name].hint || '';
    hint.classList.remove('err-msg');

    if (raw === '' || raw === '-') {
        input.classList.add('error');
        hint.textContent = 'Введите число';
        hint.classList.add('err-msg');
        return null;
    }

    const val = parseFloat(raw);

    if (isNaN(val)) {
        input.classList.add('error');
        hint.textContent = 'Недопустимое значение';
        hint.classList.add('err-msg');
        return null;
    }

    if (val < LIMITS[name].min || val > LIMITS[name].max) {
        input.classList.add('error');
        hint.textContent = `Допустимо от ${LIMITS[name].min} до ${LIMITS[name].max}`;
        hint.classList.add('err-msg');
        return null;
    }

    return val;
}

function validateAll() {
    const a   = validateField('inputA', 'a');
    const b   = validateField('inputB', 'b');
    const eps = validateField('inputEps', 'eps');

    if (a === null || b === null || eps === null) return null;

    if (a >= b) {
        const hint = document.getElementById('inputBHint');
        document.getElementById('inputB').classList.add('error');
        hint.textContent = 'b должно быть больше a';
        hint.classList.add('err-msg');
        return null;
    }

    return { a, b, eps };
}


// ---- Построение UI ----

function buildFnGrid() {
    const grid = document.getElementById('fnGrid');
    grid.innerHTML = '';
    FUNCTIONS.forEach((f, i) => {
        const card = document.createElement('div');
        card.className = 'fn-card' + (i === selectedFn ? ' selected' : '');
        card.innerHTML = `<div class="fn-label">f${i+1}(x)${f.improper ? ' · несобств.' : ''}</div><div class="fn-formula">${f.formula}</div>`;
        card.onclick = () => {
            selectedFn = i;
            if (f.defaultA !== undefined) document.getElementById('inputA').value = f.defaultA;
            if (f.defaultB !== undefined) document.getElementById('inputB').value = f.defaultB;
            buildFnGrid();
        };
        grid.appendChild(card);
    });
}

function buildMethodGrid() {
    const grid = document.getElementById('methodGrid');
    grid.innerHTML = '';
    METHODS.forEach(m => {
        const el = document.createElement('div');
        el.className = 'method-toggle' + (methodState[m.key] ? ' active' : '');
        el.innerHTML = `<div class="dot"></div>${m.label}`;
        el.onclick = () => {
            methodState[m.key] = !methodState[m.key];
            el.classList.toggle('active');
            el.querySelector('.dot').style.background = methodState[m.key] ? '#89b4fa' : '';
        };
        grid.appendChild(el);
    });
}


// Основное вычисление

function runIntegration() {
    const params = validateAll();
    if (!params) return;

    const { a, b, eps } = params;
    const fnObj = FUNCTIONS[selectedFn];

    document.getElementById('results').style.display = 'block';

    // Точное значение через первообразную
    let exactValue = null;
    if (fnObj.antideriv) {
        const v = fnObj.antideriv(b) - fnObj.antideriv(a);
        if (isFinite(v)) exactValue = v;
    }

    const banner = document.getElementById('exactBanner');
    if (exactValue !== null) {
        banner.innerHTML = `Точное значение: <span>${exactValue.toFixed(8)}</span> &nbsp;(ε = ${eps})`;
        banner.style.display = 'block';
    } else {
        banner.style.display = 'none';
    }

    const grid = document.getElementById('resultsGrid');
    grid.innerHTML = '';

    // Проверка сходимости несобственного
    if (fnObj.divergent) {
        grid.innerHTML = `<div class="warn-box"> Интеграл не существует (расходящийся несобственный интеграл 2 рода)</div>`;
        document.getElementById('cmpTable').innerHTML = '';
        return;
    }

    const cmpRows = [];

    // Ньютон-Котес
    {
        const ncVal = fnObj.improper
            ? improperIntegral(newtonCotes6, fnObj, a, b, eps).value
            : newtonCotes6(fnObj.fn, a, b);
        const absErr = exactValue !== null ? Math.abs(ncVal - exactValue) : null;
        const relErr = exactValue !== null && exactValue !== 0 ? absErr / Math.abs(exactValue) * 100 : null;
        cmpRows.push({ name: 'Ньютон-Котес (n=6)', value: ncVal, n: 6, absErr, relErr });
        grid.appendChild(makeCard('Ньютон-Котес (n=6)', ncVal, 6, absErr, relErr,
            `<div class="nc-info">Формула Уэддла: узлы x₀…x₆, веса 41,216,27,272,27,216,41, делитель 140·h</div>`, ''));
    }

    // Итерационные методы с правилом Рунге
    METHODS.forEach(m => {
        if (!methodState[m.key]) return;

        const result = fnObj.improper
            ? improperIntegral(INTEGRATORS[m.key], fnObj, a, b, eps)
            : rungeMethod(INTEGRATORS[m.key], fnObj.fn, a, b, eps, m.p);

        const absErr = exactValue !== null ? Math.abs(result.value - exactValue) : null;
        const relErr = exactValue !== null && exactValue !== 0 ? absErr / Math.abs(exactValue) * 100 : null;
        cmpRows.push({ name: m.label, value: result.value, n: result.n, absErr, relErr });

        let iterRows = '';
        result.iterations.forEach(it => {
            iterRows += `<tr>
                <td>${it.n}</td>
                <td>${it.value.toFixed(8)}</td>
                <td>${it.runge !== null ? it.runge.toExponential(3) : '—'}</td>
                <td>${exactValue !== null ? Math.abs(it.value - exactValue).toExponential(3) : '—'}</td>
            </tr>`;
        });

        const iterTable = `<div class="scroll-x"><table>
            <thead><tr><th>n</th><th>I(n)</th><th>|Δ Рунге|</th><th>|I − точн.|</th></tr></thead>
            <tbody>${iterRows}</tbody>
        </table></div>`;

        grid.appendChild(makeCard(m.label, result.value, result.n, absErr, relErr, '', iterTable));
    });

    buildCmpTable(cmpRows, exactValue);
}

function makeCard(name, value, n, absErr, relErr, extra, iterTable) {
    const div = document.createElement('div');
    div.className = 'result-card';
    div.innerHTML = `
        <div class="rc-header">
            <span>${name}</span>
            <span style="font-size:11px;color:#6c7086">n = ${n}</span>
        </div>
        <div class="rc-body">
            ${extra}
            <div class="rc-stats">
                <div class="stat-box"><div class="stat-label">Значение</div><div class="stat-value">${value.toFixed(8)}</div></div>
                <div class="stat-box"><div class="stat-label">Абс. погрешность</div><div class="stat-value">${absErr !== null ? absErr.toExponential(3) : '—'}</div></div>
                <div class="stat-box"><div class="stat-label">Отн. погрешность</div><div class="stat-value">${relErr !== null ? relErr.toFixed(6) + '%' : '—'}</div></div>
            </div>
            ${iterTable}
        </div>`;
    return div;
}

function buildCmpTable(rows, exact) {
    let html = `<table class="cmp-table">
        <thead><tr><th>Метод</th><th>Значение</th><th>n</th><th>|Абс. погр.|</th><th>|Отн. погр., %|</th><th>Точное значение</th></tr></thead>
        <tbody>`;
    rows.forEach(r => {
        const cls = r.relErr === null ? '' : r.relErr < 0.001 ? 'good' : r.relErr < 0.1 ? 'medium' : 'bad';
        html += `<tr>
            <td>${r.name}</td>
            <td>${r.value.toFixed(8)}</td>
            <td>${r.n}</td>
            <td class="${cls}">${r.absErr !== null ? r.absErr.toExponential(4) : '—'}</td>
            <td class="${cls}">${r.relErr !== null ? r.relErr.toFixed(6) : '—'}</td>
            <td>${exact !== null ? exact.toFixed(8) : '—'}</td>
        </tr>`;
    });
    html += '</tbody></table>';
    document.getElementById('cmpTable').innerHTML = html;
}


// Инициализация

buildFnGrid();
buildMethodGrid();

// Запрет ввода нечисл в поля
document.querySelectorAll('input[type="text"]').forEach(inp => {
    inp.addEventListener('input', () => {
        const name = inp.id.replace('input', '').toLowerCase();
        validateField(inp.id, name);
    });
    inp.addEventListener('keydown', e => {
        const allowed = ['0','1','2','3','4','5','6','7','8','9','-','.','Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End'];
        if (!allowed.includes(e.key) && !e.ctrlKey) e.preventDefault();
    });
});
