"""Local preview server with HTTP Range support so videos can scrub."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os

PORT = 5500


class RangeRequestHandler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def send_head(self):
        path = self.translate_path(self.path.split("?", 1)[0])
        if os.path.isdir(path):
            return super().send_head()
        if not os.path.isfile(path):
            self.send_error(404, "File not found")
            return None

        try:
            file_obj = open(path, "rb")
        except OSError:
            self.send_error(404, "File not found")
            return None

        size = os.path.getsize(path)
        ctype = self.guess_type(path)
        range_header = self.headers.get("Range")
        self._send_length = size

        if range_header and range_header.startswith("bytes="):
            spec = range_header.split("=", 1)[1].split(",", 1)[0].strip()
            start_s, _, end_s = spec.partition("-")
            try:
                start = int(start_s) if start_s else size - int(end_s)
                end = int(end_s) if end_s else size - 1
            except ValueError:
                file_obj.close()
                self.send_error(400, "Invalid Range")
                return None
            start = max(0, start)
            end = min(end, size - 1)
            if start > end:
                file_obj.close()
                self.send_error(416, "Requested Range Not Satisfiable")
                return None
            self._send_length = end - start + 1
            file_obj.seek(start)
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        else:
            self.send_response(200)

        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(self._send_length))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Last-Modified", self.date_time_string(os.path.getmtime(path)))
        self.end_headers()
        return file_obj

    def copyfile(self, source, outputfile):
        remaining = getattr(self, "_send_length", None)
        if remaining is None:
            super().copyfile(source, outputfile)
            return
        while remaining > 0:
            chunk = source.read(min(64 * 1024, remaining))
            if not chunk:
                break
            outputfile.write(chunk)
            remaining -= len(chunk)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), RangeRequestHandler)
    print(f"Serving with Range support at http://127.0.0.1:{PORT}")
    server.serve_forever()
