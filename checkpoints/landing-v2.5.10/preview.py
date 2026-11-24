"""Open the private Dayframe preview at a stable local origin; no deployment or GitHub actions."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os, sys, threading, webbrowser
os.chdir(Path(__file__).parent/'dist')
port=8770 if '--fresh' in sys.argv else 8765
try:
    server=ThreadingHTTPServer(('127.0.0.1',port),SimpleHTTPRequestHandler)
except OSError as exc:
    print(f'Port {port} is in use. Close the older Dayframe preview and try again. Details: {exc}',flush=True)
    raise SystemExit(1)
url=f'http://127.0.0.1:{port}/?build=2.5.10'
print('Dayframe V2.5.10 - Landing review\n'+url+'\nPress Ctrl+C to stop.\n',flush=True)
threading.Timer(.5,lambda:webbrowser.open(url)).start()
try:server.serve_forever()
except KeyboardInterrupt:pass
finally:server.server_close()
