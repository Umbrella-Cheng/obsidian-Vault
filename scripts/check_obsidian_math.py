#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""只读检查 Obsidian Markdown 数学源码；Python 3.9+，无第三方依赖。
退出码：0 无阻断错误；1 存在错误；2 输入或 Git 操作失败。
不验证数学事实、全部 LaTeX 语法或 Obsidian 实际渲染。
"""
import argparse
import re
import subprocess
import sys
from pathlib import Path
from dataclasses import dataclass


@dataclass(frozen=True)
class Issue:
    line: int
    code: str
    message: str
    warning: bool = False


def escaped(s, i):
    j = i - 1
    while j >= 0 and s[j] == '\\':
        j -= 1
    return (i - j - 1) % 2 == 1


def math_tokens(s):
    """未转义美元符号的连续串。"""
    i = 0
    while i < len(s):
        if s[i] == '$' and not escaped(s, i):
            j = i + 1
            while j < len(s) and s[j] == '$':
                j += 1
            yield i, j
            i = j
        else:
            i += 1


def mask_code(s):
    """屏蔽同一行内配对的反引号代码段，保留字符位置。"""
    runs = list(re.finditer(r'`+', s))
    out = list(s)
    i = 0
    while i < len(runs):
        a = runs[i]
        if escaped(s, a.start()):
            i += 1
            continue
        j = i + 1
        while j < len(runs) and len(runs[j][0]) != len(a[0]):
            j += 1
        if j == len(runs):
            i += 1
            continue
        b = runs[j]
        out[a.start():b.end()] = ' ' * (b.end() - a.start())
        i = j + 1
    return ''.join(out)


def strip_quote(s):
    return re.sub(r'^(?:[ \t]*>[ \t]?)+', '', s)


def latex_checks(formula, line):
    issues = []
    # TeX 注释与转义花括号不参与分组计数。
    clean = []
    for part in formula.splitlines():
        for i, c in enumerate(part):
            if c == '%' and not escaped(part, i):
                part = part[:i]
                break
        clean.append(part)
    body = '\n'.join(clean)
    stack = []
    for i, c in enumerate(body):
        if c not in '{}' or escaped(body, i):
            continue
        if c == '{':
            stack.append(i)
        elif not stack:
            issues.append(Issue(line + body[:i].count('\n'), 'M004', '多余的右花括号 }'))
        else:
            stack.pop()
    if stack:
        issues.append(Issue(line + body[:stack[-1]].count('\n'), 'M004', '左花括号 { 未闭合'))
    # 对 \\left / \\right 仅作提示：宏及跨环境的特殊写法需人工复核。
    sides = [m for m in re.finditer(r'\\(left|right)\b', body) if not escaped(body, m.start())]
    depth = 0
    bad = False
    for m in sides:
        depth += 1 if m[1] == 'left' else -1
        if depth < 0:
            bad = True
    if bad or depth:
        issues.append(Issue(line, 'M101', r'\left 与 \right 可能不配对，请复核', True))
    envs = []
    for m in re.finditer(r'\\(begin|end)\s*\{([^{}]+)\}', body):
        if escaped(body, m.start()):
            continue
        n = line + body[:m.start()].count('\n')
        if m[1] == 'begin':
            envs.append((m[2], n))
        elif not envs or envs[-1][0] != m[2]:
            issues.append(Issue(n, 'M005', f'环境 {m[2]} 的结束标记不匹配'))
        else:
            envs.pop()
    for name, n in envs:
        issues.append(Issue(n, 'M005', f'环境 {name} 未闭合'))
    return issues


def check(text):
    issues = []
    fence = None
    display = None
    display_lines = []
    front = False
    # Obsidian 的 %% 注释；跨行保留状态。
    comment = False
    html_comment = False
    for n, raw in enumerate(text.splitlines(), 1):
        if n == 1 and raw.strip() == '---':
            front = True
            continue
        if front:
            if raw.strip() in ('---', '...'):
                front = False
            continue
        s = strip_quote(raw)
        if fence:
            char, size = fence
            if re.fullmatch(r'\s*' + re.escape(char) + '{' + str(size) + r',}\s*', s):
                fence = None
            continue
        # 公式块内部不能将反引号或 %% 当作 Markdown 标记。
        if display is not None:
            if s.strip() == '$$':
                if not any(x.strip() for x in display_lines):
                    issues.append(Issue(display, 'M006', '空公式块'))
                issues.extend(latex_checks('\n'.join(display_lines), display + 1))
                display = None
                display_lines = []
            else:
                # TeX 注释中的美元不计入。
                part = s
                for i, c in enumerate(s):
                    if c == '%' and not escaped(s, i):
                        part = s[:i]
                        break
                if list(math_tokens(part)):
                    issues.append(Issue(n, 'M007', '独立公式内部出现未转义美元符号，可能是定界符错误'))
                if not s.strip():
                    issues.append(Issue(n, 'M102', '独立公式内部有空行，请复核渲染兼容性', True))
                display_lines.append(s)
            continue
        if not comment and not html_comment:
            m = re.match(r'^\s*(`{3,}|~{3,})(.*)$', s)
            if m and (m[1][0] == '~' or '`' not in m[2]):
                fence = (m[1][0], len(m[1]))
                continue
        # 屏蔽行内代码与 Markdown 注释（常见 Obsidian 写法）。
        s = mask_code(s)
        out = []
        i = 0
        while i < len(s):
            if comment:
                if s.startswith('%%', i):
                    comment = False
                    i += 2
                else:
                    i += 1
                out.append(' ')
            elif html_comment:
                if s.startswith('-->', i):
                    html_comment = False
                    i += 3
                else:
                    i += 1
                out.append(' ')
            elif s.startswith('%%', i) and not escaped(s, i):
                comment = True
                i += 2
                out.append(' ')
            elif s.startswith('<!--', i):
                html_comment = True
                i += 4
                out.append(' ')
            else:
                out.append(s[i])
                i += 1
        s = ''.join(out)
        t = s.strip()
        if t == '$':
            issues.append(Issue(n, 'M001', '单美元符号独占一行；独立公式的起止行应使用 $$'))
            continue
        if t == '$$':
            display = n
            display_lines = []
            continue
        # €$ 是字面货币符号（如欧元美元），只在数学环境外排除。
        # 不把所有数字开头的 $ 当作货币：$2x$ 仍是合法公式。
        tokens = []
        for a, b in math_tokens(s):
            if b - a == 1 and a > 0 and s[a - 1] == '€' and len(tokens) % 2 == 0:
                continue
            tokens.append((a, b))
        if any(b - a != 1 for a, b in tokens):
            issues.append(Issue(n, 'M002', '双美元或连续美元定界符未独占一行；请按规范拆分公式块'))
            continue
        if len(tokens) % 2:
            issues.append(Issue(n, 'M003', '行内单美元定界符未配对（跨行公式请使用 $$；字面美元请转义）'))
        for (a, b), (c, d) in zip(tokens[::2], tokens[1::2]):
            body = s[b:c]
            if not body.strip():
                issues.append(Issue(n, 'M006', '空行内公式'))
            issues.extend(latex_checks(body, n))
    if display is not None:
        issues.append(Issue(display, 'M008', '独立公式缺少结束定界符 $$'))
    if fence:
        issues.append(Issue(n, 'M103', '代码围栏可能未闭合，后续数学内容可能被跳过', True))
    if front or comment or html_comment:
        issues.append(Issue(n, 'M104', '元数据或注释可能未闭合，后续数学内容可能被跳过', True))
    return sorted(issues, key=lambda x: (x.line, x.code))


def git(*args, cwd=None):
    return subprocess.check_output(['git', *args], cwd=cwd, stderr=subprocess.PIPE)


def inputs(args):
    if args.stdin:
        yield args.stdin, sys.stdin.read()
        return
    if args.staged:
        root = Path(git('rev-parse', '--show-toplevel').decode('utf-8').strip())
        names = git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z', cwd=root).decode('utf-8').split('\0')
        for name in names:
            if name.lower().endswith('.md'):
                yield name, git('show', ':' + name, cwd=root).decode('utf-8-sig')
        return
    seen = set()
    for value in args.paths or ['.']:
        p = Path(value)
        if not p.exists():
            raise OSError(f'路径不存在：{p}')
        files = sorted(p.rglob('*')) if p.is_dir() else [p]
        for file in files:
            if not file.is_file() or file.suffix.lower() != '.md':
                continue
            if p.is_dir() and any(part.startswith('.') for part in file.relative_to(p).parts):
                continue
            key = file.resolve()
            if key in seen:
                continue
            seen.add(key)
            yield str(file), file.read_text(encoding='utf-8-sig')


def self_test():
    tests = [
        ('独立单美元', '$\nM=N_{\\mathrm A}m_0\n$\n', ['M001', 'M001']),
        ('正确独立公式', '$$\nM=N_{\\mathrm A}m_0\n$$\n', []),
        ('连续块', '$$\nx=1\n$$\n$$\ny=2\n$$', []),
        ('正确行内', r'定义 $n=\frac{N}{N_A}$，另有 $m=nM$。', []),
        ('缺少结束', '$$\nx=1', ['M008']),
        ('未配对行内', '定义 $n=1', ['M003']),
        ('花括号', r'$\frac{1}{2$', ['M004']),
        ('转义花括号', r'$\{x\mid x>0\}$', []),
        ('转义美元', r'价格 \$10', []),
        ('双反斜杠不转义美元', r'\\$x$', []),
        ('反引号', '`$` 和 `$x`，还有 $x$', []),
        ('围栏示例', '~~~md\n$\nx\n$\n~~~', []),
        ('引用公式', '> $$\n> x=1\n> $$', []),
        ('元数据', '---\ntitle: $\n---\n$x$', []),
        ('注释', '%%\n$\n%%\n<!-- $ -->\n$x$', []),
        ('环境匹配', '$$\n\\begin{aligned}\nx&=1\\\\\ny&=2\n\\end{aligned}\n$$', []),
        ('环境错误', r'$\begin{aligned}x\end{cases}$', ['M005', 'M005']),
        ('非独占双美元', '$$x$$', ['M002']),
        ('TeX 注释', '$$\nx=1 % $ ignored\n$$', []),
        ('化学公式', r'$\ce{CaCl2 -> Ca^{2+} + 2Cl-}$', []),
        ('空公式块', '$$\n$$', ['M006']),
        ('左右定界符', r'$\left(x$', ['M101']),
        ('货币符号', '€$1、€$10；€$', []),
        ('货币与公式混排', '€$10，且 $2x=4$；€$50', []),
        ('货币旁未闭合公式', '€$1，且 $x=1', ['M003']),
        ('货币旁非法公式块', '€$1，且 $$x$$', ['M002']),
        ('数学内部美元仍配对', '$€$', []),
        ('货币不掩盖独立单美元', '€$10\n$\nx=1\n$', ['M001', 'M001']),
        ('数字开头的公式', '$2x=4$', []),
        ('空白文件', '', []),
    ]
    for name, text, expected in tests:
        actual = [x.code for x in check(text)]
        if sorted(actual) != sorted(expected):
            print(f'FAIL {name}: {actual} != {expected}')
            return 1
    print(f'PASS: {len(tests)} 项测试全部通过')
    return 0


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('paths', nargs='*', help='Markdown 文件或目录，默认当前目录')
    p.add_argument('--staged', action='store_true', help='仅检查 Git 暂存区中的新增/修改 Markdown（读取实际暂存内容）')
    p.add_argument('--stdin', metavar='NAME', help='从标准输入读取待提交或回读的 Markdown；NAME 为报告文件名')
    p.add_argument('--strict', action='store_true', help='警告也导致非零退出码')
    p.add_argument('--self-test', action='store_true', help='运行内置回归测试')
    a = p.parse_args()
    if sum(bool(x) for x in (a.paths, a.staged, a.stdin, a.self_test)) > 1:
        p.error('路径、--staged、--stdin、--self-test 不可混用')
    if a.self_test:
        return self_test()
    count = errors = warnings = 0
    try:
        for name, text in inputs(a):
            count += 1
            for issue in check(text):
                print(f'{name}:{issue.line}: {"WARNING" if issue.warning else "ERROR"} {issue.code} {issue.message}')
                if issue.warning:
                    warnings += 1
                else:
                    errors += 1
    except (OSError, UnicodeError, subprocess.CalledProcessError) as e:
        print(f'检查未完成：{e}', file=sys.stderr)
        return 2
    print(f'检查 {count} 个 Markdown 文件；错误 {errors}，警告 {warnings}。')
    if count == 0:
        print('没有匹配的 Markdown 文件。')
    return int(bool(errors or (a.strict and warnings)))


if __name__ == '__main__':
    sys.exit(main())
