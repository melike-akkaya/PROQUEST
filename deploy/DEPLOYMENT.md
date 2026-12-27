# Deploying and operating the ProQuest demo

The public demo (https://proquest.ngrok.app) runs on a local GPU server as three processes:

| Component | Command | Port | Health check |
|---|---|---|---|
| Backend (FastAPI) | `uvicorn main:app --host 127.0.0.1 --port 8000` in `backend/` | 8000 (local only) | `curl http://127.0.0.1:8000/health` |
| Frontend (React) | `npm start` in `frontend/` (proxies API calls to port 8000) | 3000 | `curl http://127.0.0.1:3000/` |
| Tunnel | `ngrok http --domain=proquest.ngrok.app 127.0.0.1:3000 --host-header=rewrite` | 4040 (agent API) | `curl http://127.0.0.1:4040/api/tunnels` |

Run the backend **without** `--reload` in production: with `--reload`, any change to a file under `backend/`
restarts the server, and a failed reload leaves it down.

## Automatic restart and monitoring
Use one supervisor. Before switching, remove any previous `proquest_watchdog.sh`
cron entries and stop manually launched demo processes. Keep the existing
systemd backend if already installed. Check the checkout, Conda, Node and
ngrok paths, GPU number, cached weights and ngrok login first. The frontend
runs React directly to bind only to loopback. The tunnel rewrites the Host header.

From the repository root as the demo account, run once. An administrator
can enable lingering to start the user manager at boot without a login.

```sh
sudo loginctl enable-linger "$USER"
loginctl show-user "$USER" -p Linger
mkdir -p ~/.config/systemd/user
install -m 0644 deploy/proquest-*.service deploy/proquest-health.timer ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now proquest-{backend,frontend,ngrok}.service proquest-health.timer
# Reload the catalog if the backend was already running
systemctl --user restart proquest-backend.service
systemctl --user list-timers proquest-health.timer
```

Each process restarts ten seconds after exit. The timer checks local endpoints
every five minutes, allowing 15 minutes for backend loading and 90 seconds
for other services. Two failures 20 seconds apart trigger a restart of that
service. An intentional systemctl stop lasts until manual start or reboot.
The local tunnel check verifies registration only.

After startup or a reboot, verify the demo and inspect recovery logs with

```sh
systemctl --user is-active proquest-{backend,frontend,ngrok}.service proquest-health.timer
curl -fsS http://127.0.0.1:8000/health
curl -fsS https://proquest.ngrok.app/health
journalctl --user -u 'proquest-*' -n 60
```

For maintenance across reboots run
`systemctl --user disable --now proquest-health.timer proquest-{backend,frontend,ngrok}.service`.
The legacy cron watchdog is for hosts without these services only.

For outside monitoring, add a free uptime monitor (for example UptimeRobot) for
`https://proquest.ngrok.app/health` with e-mail alerts.

## Assets
`backend/asset/` must contain `protein_index2.db` (SQLite: flat files, mappings, FTS5 index), `protein_embeddings_2.ann`
(Annoy, ProtT5 embeddings), `bm25_model_fromflatfiles.pkl`, `docs_sp.joblib`, `uniprot_sprot.fasta` (sequences for the
global re-ranking) and the dense index directory `chroma_uniprot_nomic/` (built with `config/buildDenseIndex.py`).
Prebuilt assets are available from the Zenodo record given in the README.

## Python dependencies added in the revision
`parasail` (global alignment re-ranking of SeqSim): `pip install parasail`.
