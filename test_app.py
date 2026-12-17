import unittest, json, threading
from urllib.request import urlopen
from urllib.error import HTTPError
from app import Handler, ThreadingHTTPServer
from sandbox import run
from connector import sync

class Tests(unittest.TestCase):
    def test_gate(self):
        self.assertFalse(run()["pass"])
        out = run(True,True)
        self.assertTrue(out["readonly"])
        self.assertEqual([r["meetings"] for r in out["results"]],[2,1,1,0])
        self.assertNotIn("hidden@",str(out))
        self.assertNotIn("meetings",run(False,True)["results"][0])
    def test_unauthorized(self):
        with self.assertRaisesRegex(RuntimeError,"401"):
            sync(lambda *args:(401,{}))
    def test_retry_cap(self):
        waits=[]
        with self.assertRaisesRegex(RuntimeError,"429"):
            sync(lambda *args:(429,{}),wait=waits.append)
        self.assertEqual(waits,[2,4])
    def test_http(self):
        with ThreadingHTTPServer(("127.0.0.1",0), Handler) as server:
            threading.Thread(target=server.serve_forever,daemon=True).start()
            try:
                base="http://127.0.0.1:%s"%server.server_port
                with urlopen(base+"/sandbox/1/1") as r:
                    self.assertTrue(json.load(r)["pass"])
                with urlopen(base+"/") as r:
                    self.assertIn(b"CloudEagle",r.read())
                with self.assertRaises(HTTPError):
                    urlopen(base+"/connector.py")
            finally:
                server.shutdown()
