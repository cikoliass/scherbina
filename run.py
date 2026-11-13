import os
import sys
import socket
import webbrowser
import threading
import time
import uvicorn

def find_available_port(preferred_port=8000, fallback_ports=(8080, 5000, 3000, 8001)):
    ports_to_try = [preferred_port] + [p for p in fallback_ports if p != preferred_port]
    for p in ports_to_try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            s.bind(('127.0.0.1', p))
            s.close()
            return p
        except Exception:
            continue
    return preferred_port

if __name__ == "__main__":
    env_port = int(os.getenv("PORT", "0"))
    port = env_port if env_port > 0 else find_available_port()
    
    url = f"http://127.0.0.1:{port}"
    print("=" * 66)
    print("  Physics 10-4 Grade & Debt Tracker (Real-Time Service)")
    print("=" * 66)
    print(f"  Web Application: {url}")
    print(f"  API Docs:        {url}/docs")
    print("=" * 66)
    print("  Press Ctrl+C to stop the server.\n")

    # Automatically open browser once server is starting
    def open_browser():
        time.sleep(1.2)
        try:
            webbrowser.open(url)
        except Exception:
            pass

    threading.Thread(target=open_browser, daemon=True).start()

    uvicorn.run("backend.app.main:app", host="127.0.0.1", port=port, reload=False)
