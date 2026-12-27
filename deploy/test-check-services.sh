#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
systemctl() {
    case "$2" in
        show) echo 123 ;;
        try-restart) echo "restart $3" ;;
        *) return 1 ;;
    esac
}
ps() { echo "$age_seconds"; }
sleep() { :; }
curl() {
    [[ $scenario == down ]] && return 1
    echo '{"public_url":"https://proquest.ngrok.app"}'
}
export -f systemctl ps sleep curl
export scenario=healthy age_seconds=1000
[[ -z $(bash check-services.sh) ]]
scenario=down
age_seconds=30
[[ -z $(bash check-services.sh) ]]
age_seconds=200
[[ $(bash check-services.sh | grep '^restart ') == $'restart proquest-frontend.service\nrestart proquest-ngrok.service' ]]
age_seconds=1000
[[ $(bash check-services.sh | grep -c '^restart ') == 3 ]]
