"""Read-only connector. Transport is injected so offline tests need no secrets."""
import logging
from collections import Counter
from datetime import datetime, timedelta, timezone
from time import sleep

ROUTES = ("/users/me", "/organization_memberships", "/scheduled_events")

def sync(request, activity=True, retries=2, wait=sleep):
    def get(path, **params):
        if path not in ROUTES:
            raise ValueError("Endpoint outside approved scope")
        for attempt in range(retries + 1):
            status, payload = request("GET", path, params)
            logging.info("GET %s HTTP %s", path, status)
            if status == 200:
                return payload
            if status != 429 or attempt >= retries:
                raise RuntimeError(f"HTTP {status}")
            wait(2 ** (attempt + 1))

    def pages(path, **params):
        seen = set()
        for _ in range(100):
            data = get(path, **params)
            yield from data["collection"]
            token = data["pagination"].get("next_page_token")
            if not token:
                return
            if token in seen:
                raise RuntimeError("Repeated cursor")
            seen.add(token)
            params["page_token"] = token
        raise RuntimeError("Page limit reached")

    org = get(ROUTES[0])["resource"]["current_organization"]
    members = [m["user"]["uri"] for m in pages(ROUTES[1], organization=org)]
    counts = Counter()
    if activity:
        now = datetime.now(timezone.utc)
        seen = set()
        for event in pages(ROUTES[2], organization=org, status="active",
                           min_start_time=(now-timedelta(days=30)).isoformat(),
                           max_start_time=now.isoformat()):
            if event["uri"] in seen or event["status"] != "active":
                continue
            seen.add(event["uri"])
            counts.update({h["user"] for h in event["event_memberships"]})
    return [{"member": name, **({"meetings": counts[name]} if activity else {})}
            for name in members]
