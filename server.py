# Prüf-Server für Fit the Space (Prompt 107): wie „python -m http.server 8770“, aber der Browser
# fragt bei jedem Laden nach, ob es neue Dateien gibt (Cache-Control: no-cache). Sonst kann er eine
# alte index.html aus seinem Speicher zeigen – und damit alte Skripte, obwohl ?v=… hochgesetzt ist.
import functools, http.server, os, sys

class OhneSpeicher(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8770
    ordner = os.path.dirname(os.path.abspath(__file__))
    handler = functools.partial(OhneSpeicher, directory=ordner)
    http.server.ThreadingHTTPServer(("", port), handler).serve_forever()
