import math

def solve(A, b):
    n = len(A)
    M = [row[:] + [b[i]] for i, row in enumerate(A)]
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(M[r][c]))
        M[c], M[p] = M[p], M[c]
        for r in range(n):
            if r != c:
                f = M[r][c] / M[c][c]
                for k in range(c, n + 1):
                    M[r][k] -= f * M[c][k]
    return [M[i][n] / M[i][i] for i in range(n)]

def homography(src, dst):
    """h tal que (x,y)->(u,v) con 8 incógnitas (mínimos cuadrados si hay >4 puntos)."""
    rows, rhs = [], []
    for (x, y), (u, v) in zip(src, dst):
        rows.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); rhs.append(u)
        rows.append([0, 0, 0, x, y, 1, -v * x, -v * y]); rhs.append(v)
    if len(rows) == 8:
        return solve(rows, rhs)
    # normal equations
    AtA = [[sum(r[i] * r[j] for r in rows) for j in range(8)] for i in range(8)]
    Atb = [sum(r[i] * b for r, b in zip(rows, rhs)) for i in range(8)]
    return solve(AtA, Atb)

def apply(h, x, y):
    d = h[6] * x + h[7] * y + 1
    return ((h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d)
