import os
from socketserver import ThreadingMixIn
from wsgiref.simple_server import WSGIServer, make_server

from api.metadata import handler


class ThreadingWSGIServer(ThreadingMixIn, WSGIServer):
    daemon_threads = True


def main() -> None:
    port = int(os.environ.get("PORT", "3002"))
    server = make_server(
        "localhost",
        port,
        handler,
        server_class=ThreadingWSGIServer,
    )
    server.serve_forever()


if __name__ == "__main__":
    main()
