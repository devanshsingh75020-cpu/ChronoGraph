#!/usr/bin/env python3
"""
Simple local preview server for Hybrid Agentic RAG UI.
Runs without needing Node.js or npm dependencies installed.
"""

import http.server
import socketserver
import webbrowser
import os
import sys

DEFAULT_PORT = 3000

def run_server(port=DEFAULT_PORT):
    # Change working directory to the directory of this script
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)

    Handler = http.server.SimpleHTTPRequestHandler
    Handler.extensions_map.update({
        '.js': 'application/javascript',
        '.mjs': 'application/javascript',
        '.json': 'application/json',
        '.css': 'text/css',
        '.html': 'text/html'
    })

    while port < 3050:
        try:
            with socketserver.TCPServer(("", port), Handler) as httpd:
                url = f"http://localhost:{port}"
                print("=" * 65)
                print(f"🚀 Hybrid Agentic RAG UI is running at:")
                print(f"👉 {url}")
                print("=" * 65)
                print("Press Ctrl+C to stop the server.")
                
                try:
                    webbrowser.open(url)
                except Exception:
                    pass
                
                httpd.serve_forever()
                break
        except OSError as e:
            if "address already in use" in str(e).lower() or e.errno == 98 or e.errno == 10048:
                print(f"Port {port} in use, trying {port + 1}...")
                port += 1
            else:
                raise e

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PORT
    try:
        run_server(port)
    except KeyboardInterrupt:
        print("\nServer stopped.")
