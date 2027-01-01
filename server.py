# Prüf-Server für Fit the Space (Prompt 107): wie „python -m http.server 8770“, aber der Browser
# fragt bei jedem Laden nach, ob es neue Dateien gibt (Cache-Control: no-cache). Sonst kann er eine
# alte index.html aus seinem Speicher zeigen – und damit alte Skripte, obwohl ?v=… hochgesetzt ist.
# Prompt 273: liefert auch Teilstücke (Range, Status 206). Ohne sie springt ein Video immer an den Anfang.
import functools, http.server, io, os, re, sys

class OhneSpeicher(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def send_head(self):
        m = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        pfad = self.translate_path(self.path)
        if not m or not os.path.isfile(pfad):
            return super().send_head()
        gesamt = os.path.getsize(pfad)
        von = int(m[1])
        bis = min(int(m[2]) if m[2] else gesamt - 1, gesamt - 1)
        if von > bis:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{gesamt}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        with open(pfad, "rb") as f:
            f.seek(von)
            stueck = f.read(bis - von + 1)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(pfad))
        self.send_header("Content-Range", f"bytes {von}-{bis}/{gesamt}")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(len(stueck)))
        self.end_headers()
        return io.BytesIO(stueck)

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
    ordner = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(OhneSpeicher, directory=ordner)
    http.server.ThreadingHTTPServer(("", port), handler).serve_forever()
