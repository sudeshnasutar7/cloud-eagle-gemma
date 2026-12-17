---
title: CloudEagle Calendly Demo
sdk: docker
app_port: 7860
---
# Calendly Integration Studio
A PM assignment prototype for a read-only SaaS connector. Python 3.10+ with no pip dependencies.

## Run locally
From the extracted project directory run `python3 -m unittest -v`, then `python3 app.py`. Open http://127.0.0.1:8000. Stop with Ctrl+C.

## Try the flow
Keep the prefilled request, select Discover API and review the member and meeting options. Preview the example code. Optional browser-side Gemma 3 270M IT generates a short, unverified suggestion via Transformers.js from jsDelivr and model weights from Hugging Face (about 580 MB). Suggestions may be incomplete. No paid key is needed. Continue without the model if the download is slow.

Run the sandbox, observe the blocked 429, then apply the retry rule. The Python service uses mock data and a fixed read-only connector. Inspect the results, confirm the review, approve the simulated release and try pausing sync. The plan uses built-in Calendly endpoint notes. No arbitrary URL fetching, live accounts, AI code execution, actual approval enforcement or production sync. Never enter credentials.

## Deployment
Use a Docker host with the supplied Dockerfile. Set PORT to the port assigned by the host (default 7860). The server only serves the demo files and synthetic sandbox endpoints. GitHub Pages cannot run the Python server. Use an HTTPS reverse proxy for a hosted demo. This development server is for demonstrations only.
