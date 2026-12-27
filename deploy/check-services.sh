#!/usr/bin/env bash
set -eu
healthy() {
    case "$1" in
        backend) curl -fsS --max-time 10 http://127.0.0.1:8000/health >/dev/null ;;
        frontend) curl -fsS --max-time 10 http://127.0.0.1:3000/ >/dev/null ;;
        ngrok) curl -fsS --max-time 10 http://127.0.0.1:4040/api/tunnels |
            grep -Fq 'https://proquest.ngrok.app"' ;;
    esac
}

# Skip intentional stops and let Restart=always handle exited processes.
ready_to_check() {
    local pid age
    pid=$(systemctl --user show -p MainPID --value "$1") || return 1
    [[ "$pid" =~ ^[1-9][0-9]*$ ]] || return 1
    age=$(ps -o etimes= -p "$pid") || return 1
    (( age >= $2 ))
}

result=0
for component in frontend ngrok backend; do
    unit="proquest-$component.service"
    grace=90
    if [[ $component == backend ]]; then grace=900; fi
    ready_to_check "$unit" "$grace" || continue
    healthy "$component" && continue
    sleep 20
    if ready_to_check "$unit" "$grace" && ! healthy "$component"; then
        echo "$unit failed two checks, requesting restart"
        systemctl --user try-restart "$unit" || result=1
    fi
done
exit "$result"
