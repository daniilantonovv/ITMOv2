"""One-shot adapter for the private homework fixture. No access to the course repository."""
import base64
import json
import os
import subprocess
from http.server import ThreadingHTTPServer
from pathlib import Path
import bridge

LAB = Path(os.environ["LAB_DIR"])
REPO = "daniilantonovv/itmo-n8n-repair-lab"
ROOT = "/repos/" + REPO
BRANCH = "codex/average-1"
FILE = "demo/average.py"
BEFORE = "def average(prices):\n    return sum(prices) / len(prices)\n"
AFTER = BEFORE.rstrip() + " if prices else 0\n"
TITLE = "[autofix] average([]) must return 0"


def require(condition):
    if not condition:
        raise ValueError("outside the test fixture")


def api(path, method="GET", body=None):
    args = ["gh", "api", "-X", method, ROOT + path]
    if body is not None:
        args.extend(["--input", "-"])
    return json.loads(subprocess.check_output(
        args, input=json.dumps(body).encode() if body else None, timeout=45))


def content(ref):
    obj = api("/contents/" + FILE + "?ref=" + ref)
    return base64.b64decode(obj["content"]).decode()


def check_fix(source):
    # Only the exact two-line allowlisted function can run.
    require(source == AFTER)
    namespace = {"__builtins__": {"len": len, "sum": sum}}
    exec(AFTER, namespace)
    for values, expected in [([], 0), ([2, 4], 3), ([-1, 0], -0.5), ([7], 7)]:
        require(namespace["average"](values) == expected)


class Lab:
    def __init__(self):
        info = api("")
        require(info["private"] and info["default_branch"] == "main")
        self.base = api("/git/ref/heads/main")["object"]["sha"]
        require(content(self.base) == BEFORE)
        self.head = self.pr = self.review = None

    def request(self, method, path, body):
        require(path.startswith(ROOT + "/"))
        path = path[len(ROOT):]
        if method == "GET":
            require(path in {"/issues/1", "/git/ref/heads/main",
                             "/contents/" + FILE + "?ref=" + self.base, f"/pulls/{self.pr}"})
            return api(path)
        if (method, path) == ("POST", "/git/refs"):
            require(body == {"ref": "refs/heads/" + BRANCH, "sha": self.base})
        elif (method, path) == ("PUT", "/contents/" + FILE):
            require(body["branch"] == BRANCH and base64.b64decode(body["content"]).decode() == AFTER)
            result = api(path, method, body)
            self.head = result["commit"]["sha"]
            check_fix(content(self.head))
            return result
        elif (method, path) == ("POST", "/pulls"):
            require(self.head and body["head"] == BRANCH and body["base"] == "main")
            result = api(path, method, body)
            require(result["head"]["sha"] == self.head)
            self.pr = result["number"]
            return result
        elif self.pr and (method, path) == ("POST", f"/pulls/{self.pr}/reviews"):
            require(body["event"] == "COMMENT" and body["commit_id"] == self.head)
            result = api(path, method, body)
            self.review = result["body"].strip()
            return result
        elif self.pr and (method, path) == ("PUT", f"/pulls/{self.pr}/merge"):
            require(self.review == "APPROVE" and body == {"sha": self.head, "merge_method": "squash"})
            require(api("/git/ref/heads/main")["object"]["sha"] == self.base)
            require([f["filename"] for f in api(f"/pulls/{self.pr}/files")] == [FILE])
            check_fix(content(self.head))
            result = api(path, method, body)
            require(result["merged"])
            check_fix(content("main"))
            print("Verified merge", result["sha"], "PR", self.pr, flush=True)
            return result
        else:
            raise ValueError("unsupported operation")
        return api(path, method, body)


if __name__ == "__main__":
    lab = Lab()
    issue = api("/issues/1")
    require(issue["state"] == "open" and issue["title"] == TITLE and issue["user"]["login"] == REPO.split("/")[0])
    bridge.github = lab.request
    bridge.Adapter.do_PUT = bridge.Adapter.handle_call
    ThreadingHTTPServer(("127.0.0.1", 18792), bridge.Adapter).serve_forever()
