from connector import ROUTES, sync

def run(activity=True, fix=False):
    calls, log = [], []
    def mock(method, path, params):
        calls.append((method, path))
        if len(calls) == 3:
            log.append("HTTP 429 · Too many requests")
            return 429, {}
        log.append("GET " + path + " · HTTP 200")
        if path == ROUTES[0]:
            return 200, {"resource": {"current_organization": "demo"}}
        if path == ROUTES[1]:
            second = bool(params.get("page_token"))
            names = ["Mia","Liam"] if second else ["Ava","Noah"]
            rows = [{"user":{"uri":n,"email":"hidden@example.invalid"}} for n in names]
            token = None if second else "second"
        else:
            rows = [{"uri":str(i),"status":"active","event_memberships":[{"user":n}]}
                    for i,n in enumerate(["Ava","Noah","Ava","Mia"])]
            token = None
        return 200, {"collection":rows,"pagination":{"next_page_token":token}}
    try:
        results = sync(mock, activity, 2 if fix else 0,
                       lambda seconds: log.append(f"Simulated wait {seconds}s"))
    except RuntimeError as e:
        if str(e) != "HTTP 429":
            raise
        results = []
    return {"results":results, "logs":log, "pass":len(results)==4,
            "readonly":all(m=="GET" and p in ROUTES for m,p in calls)}
