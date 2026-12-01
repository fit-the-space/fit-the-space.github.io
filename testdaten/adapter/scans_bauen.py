"""Erzeugt Test-Scans von Anschlüssen (Rohrenden) für den Querschnitt aus dem Scan (Fit the Space, Prompt 29).
Rohr = Außen- und Innenfläche mit Ringen an den Enden; Querschnittsform als Funktion r(theta); Rauschen wie ein Scan."""
import math, struct, sys, os
import numpy as np

rng = np.random.default_rng(29)

def stadium(w, h):
    """Radius eines Langlochs (w x h, Halbkreise an den Enden) in Richtung theta."""
    a, r = w / 2 - h / 2, h / 2
    def f(t):
        c, s = math.cos(t), math.sin(t)
        # Langloch = Rechteck (|x|<=a, |y|<=r) vereinigt mit zwei Kreisen um (+-a, 0). Die Mitte liegt in allen dreien,
        # also verlässt der Strahl die Vereinigung beim größten Austrittsabstand.
        rect = min(a / abs(c) if abs(c) > 1e-9 else 1e9, r / abs(s) if abs(s) > 1e-9 else 1e9)
        best = rect
        for cx in (a, -a):
            b = -2 * cx * c; cc = cx * cx - r * r
            disc = b * b - 4 * cc
            if disc >= 0: best = max(best, (-b + math.sqrt(disc)) / 2)
        return best
    return f

def rohr(r_aussen, r_innen, laenge, n=128, nz=40, rauschen=0.08, kragen=None):
    """Dreiecke eines Rohrs entlang z. r_aussen/r_innen: Funktionen theta -> Radius. kragen=(z0, z1, extra) verdickt außen."""
    th = np.linspace(0, 2 * math.pi, n, endpoint=False)
    zs = np.linspace(0, laenge, nz)
    def ring(rf, z, aussen):
        extra = kragen[2] if (kragen and aussen and kragen[0] <= z <= kragen[1]) else 0
        return [((rf(t) + extra + rng.normal(0, rauschen)) * math.cos(t), (rf(t) + extra + rng.normal(0, rauschen)) * math.sin(t), z) for t in th]
    A = [ring(r_aussen, z, True) for z in zs]
    I = [ring(r_innen, z, False) for z in zs]
    tris = []
    for k in range(nz - 1):
        for i in range(n):
            j = (i + 1) % n
            a, b, c, d = A[k][i], A[k][j], A[k + 1][j], A[k + 1][i]
            tris += [(a, b, c), (a, c, d)]                 # außen, Normale nach außen
            a, b, c, d = I[k][i], I[k][j], I[k + 1][j], I[k + 1][i]
            tris += [(a, c, b), (a, d, c)]                 # innen, Normale nach innen
    for k, unten in ((0, True), (nz - 1, False)):          # Ringe an den Enden
        for i in range(n):
            j = (i + 1) % n
            a, b, c, d = A[k][i], A[k][j], I[k][j], I[k][i]
            tris += [(a, c, b), (a, d, c)] if unten else [(a, b, c), (a, c, d)]
    return np.array(tris, dtype=np.float64)

def drehen(t, achse):
    """Rohr-Achse z auf x oder y legen (wie ein liegend gescanntes Teil)."""
    if achse == "x": return t[..., [2, 1, 0]] * np.array([1, 1, -1])
    if achse == "y": return t[..., [0, 2, 1]] * np.array([1, 1, -1])
    return t

def schreiben(pfad, t, titel):
    t = t - t.reshape(-1, 3).min(axis=0)                   # in den positiven Bereich
    with open(pfad, "wb") as f:
        f.write(titel.encode()[:80].ljust(80, b" "))
        f.write(struct.pack("<I", len(t)))
        for tri in t:
            nrm = np.cross(tri[1] - tri[0], tri[2] - tri[0]); l = np.linalg.norm(nrm); nrm = nrm / l if l else nrm
            f.write(struct.pack("<12fH", *nrm, *tri[0], *tri[1], *tri[2], 0))
    print(pfad, len(t), "Dreiecke")

ziel = sys.argv[1]; os.makedirs(ziel, exist_ok=True)
kreis = lambda r: (lambda t: r)
# 1 Saugrohr: außen Ø 35, innen Ø 31, 60 mm lang, unten ein Kragen Ø 40 (8 mm hoch), steht auf dem Ende
schreiben(os.path.join(ziel, "saugrohr_35_aussen.stl"), rohr(kreis(17.5), kreis(15.5), 60, kragen=(0, 8, 2.5)), "Fit the Space Test-Scan Saugrohr 35 aussen")
# 2 Alte Düse: Anschluss innen Ø 32, außen Ø 36, 40 mm lang, liegt (Achse x)
schreiben(os.path.join(ziel, "duese_32_innen.stl"), drehen(rohr(kreis(18), kreis(16), 40), "x"), "Fit the Space Test-Scan Duese 32 innen")
# 3 Ovaler Anschluss: Langloch außen 40 x 22, Wand 2, 50 mm lang, liegt (Achse y)
schreiben(os.path.join(ziel, "anschluss_langloch_40x22.stl"), drehen(rohr(stadium(40, 22), stadium(36, 18), 50), "y"), "Fit the Space Test-Scan Langloch 40x22")
