#!/usr/bin/env bash
set -euo pipefail

HOST="127.0.0.1"
BACKEND_PORT="8000"
FRONTEND_PORT="5173"
BACKEND_ONLY="false"
FRONTEND_ONLY="false"
NO_WAIT="false"
PROBE_ONLY="false"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --host)
      HOST="$2"
      shift 2
      ;;
    --backend-port)
      BACKEND_PORT="$2"
      shift 2
      ;;
    --frontend-port)
      FRONTEND_PORT="$2"
      shift 2
      ;;
    --backend-only)
      BACKEND_ONLY="true"
      shift
      ;;
    --frontend-only)
      FRONTEND_ONLY="true"
      shift
      ;;
    --no-wait)
      NO_WAIT="true"
      shift
      ;;
    --probe-only)
      PROBE_ONLY="true"
      shift
      ;;
    *)
      echo "Unknown argument: $1"
      exit 1
      ;;
  esac
done

if [[ "$BACKEND_ONLY" == "true" && "$FRONTEND_ONLY" == "true" ]]; then
  echo "Use only one of --backend-only or --frontend-only."
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$ROOT_DIR/frontend"

if [[ ! -d "$FRONTEND_DIR" ]]; then
  echo "Frontend directory not found at $FRONTEND_DIR"
  exit 1
fi

command -v python >/dev/null 2>&1 || { echo "python not found"; exit 1; }
if [[ "$BACKEND_ONLY" != "true" ]]; then
  command -v npm >/dev/null 2>&1 || { echo "npm not found"; exit 1; }
fi

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  if [[ -n "$FRONTEND_PID" ]] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    kill "$FRONTEND_PID" 2>/dev/null || true
    echo "Stopped frontend process ($FRONTEND_PID)."
  fi

  if [[ -n "$BACKEND_PID" ]] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    kill "$BACKEND_PID" 2>/dev/null || true
    echo "Stopped backend process ($BACKEND_PID)."
  fi
}

wait_url() {
  local url="$1"
  local max_seconds="$2"
  local start
  start="$(date +%s)"

  while true; do
    if curl -fsS --max-time 2 "$url" >/dev/null 2>&1; then
      return 0
    fi

    if (( $(date +%s) - start >= max_seconds )); then
      return 1
    fi

    sleep 0.5
  done
}

trap cleanup EXIT INT TERM

if [[ "$FRONTEND_ONLY" != "true" ]]; then
  (
    cd "$ROOT_DIR"
    python -m uvicorn app.main:app --host "$HOST" --port "$BACKEND_PORT" --reload
  ) &
  BACKEND_PID="$!"
  echo "Backend started (PID: $BACKEND_PID) at http://$HOST:$BACKEND_PORT"

  if [[ "$NO_WAIT" != "true" ]]; then
    if ! wait_url "http://$HOST:$BACKEND_PORT/health" 30; then
      echo "Backend health check failed at http://$HOST:$BACKEND_PORT/health"
      exit 1
    fi
  fi
fi

if [[ "$BACKEND_ONLY" != "true" ]]; then
  (
    cd "$FRONTEND_DIR"
    npm run dev -- --host "$HOST" --port "$FRONTEND_PORT" --strictPort
  ) &
  FRONTEND_PID="$!"
  echo "Frontend started (PID: $FRONTEND_PID) at http://$HOST:$FRONTEND_PORT"

  if [[ "$NO_WAIT" != "true" ]]; then
    if ! wait_url "http://$HOST:$FRONTEND_PORT/" 45; then
      echo "Frontend check failed at http://$HOST:$FRONTEND_PORT/"
      exit 1
    fi
  fi
fi

echo
if [[ "$PROBE_ONLY" == "true" ]]; then
  echo "Probe checks passed. Exiting after verification."
  exit 0
fi

echo "Roametry is running. Press Ctrl+C to stop started processes."

while true; do
  if [[ -n "$BACKEND_PID" ]] && ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    echo "Backend process exited unexpectedly."
    exit 1
  fi

  if [[ -n "$FRONTEND_PID" ]] && ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
    echo "Frontend process exited unexpectedly."
    exit 1
  fi

  sleep 1
done

