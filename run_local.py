#!/usr/bin/env python3
"""
Single-command local runner for Hybrid Agentic RAG.
Starts the backend on port 8000 and the frontend on port 3000 simultaneously.
"""

import os
import sys
import subprocess
import time
import webbrowser

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.join(base_dir, "backend")
    frontend_dir = os.path.join(base_dir, "frontend")

    print("=" * 60)
    print("HYBRID AGENTIC RAG - LOCAL RUNNER")
    print("=" * 60)
    print("Starting services on local host...")

    # Start Frontend Server on 3000
    frontend_proc = subprocess.Popen(
        [sys.executable, "-m", "http.server", "3000"],
        cwd=frontend_dir
    )
    print("Frontend UI running at:  http://localhost:3000")

    # Start Backend FastAPI Server on 8000
    try:
        import uvicorn
        print("Starting FastAPI Backend at: http://localhost:8000")
        backend_proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "agent.api:app", "--host", "0.0.0.0", "--port", "8000"],
            cwd=backend_dir
        )
    except ImportError:
        print("[Notice] uvicorn not in current python env. Run: pip install -r backend/requirements.txt")
        backend_proc = None

    print("\nPress Ctrl+C to stop all servers.")
    try:
        frontend_proc.wait()
    except KeyboardInterrupt:
        print("\nShutting down servers...")
        frontend_proc.terminate()
        if backend_proc:
            backend_proc.terminate()
        print("Done.")

if __name__ == "__main__":
    main()
