"""Loopback adapter for Ollama and a fixed set of demo resources on the fork."""
import json
import os
import re
import subprocess
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from urllib.request import Request, urlopen

lab = Path(os.environ["LAB_DIR"])
cfg = json.loads((lab/"local.json").read_text())
repo = "daniilantonovv/ITMOv2"
prefix = "/repos/"+repo


def model(data):
    name = data["model"]
    if name not in ("qwen3.5:4b","gemma3:1b"):
        raise ValueError("unsupported model")
    payload = {"model":name,"messages":data["messages"],"stream":False,
               "options":{"temperature":0,"num_predict":450,"num_ctx":8192}}
    if name.startswith("qwen"):
        payload["think"] = False
    if "Classify a GitHub issue" in str(payload["messages"]):
        payload["format"] = {"type":"object","properties":{
            "type":{"type":"string","enum":["task","bug","feature","unknown"]},
            "confidence":{"type":"number","minimum":0,"maximum":1}},"required":["type","confidence"]}
        payload["format"] = {"type":"object","properties":{"output":payload["format"]},"required":["output"]}
    req = Request("http://127.0.0.1:11434/api/chat",json.dumps(payload).encode(),
                  {"Content-Type":"application/json"})
    with urlopen(req, timeout=160) as res:
        response = json.load(res)
    text = response["message"]["content"].strip()
    if not text:
        raise ValueError("Ollama returned no answer")
    return {"id":"chatcmpl-demo","object":"chat.completion","created":int(time.time()),"model":name,
            "choices":[{"index":0,"message":{"role":"assistant","content":text},"finish_reason":"stop"}],
            "usage":{"prompt_tokens":response.get("prompt_eval_count",0),"completion_tokens":response["eval_count"]}}


def github(method, path, data):
    allowed = json.loads((lab/"targets.json").read_text())
    url = urlsplit(path)
    query = parse_qs(url.query)
    pr = allowed.get("pr")
    if method == "GET":
        if url.path == "/search/issues":
            if not query.get("q",[""])[0].startswith("repo:"+repo+" is:issue label:"):
                raise ValueError("only weekly searches allowed")
        elif not pr or url.path not in (prefix+f"/pulls/{pr}",prefix+f"/pulls/{pr}/files"):
            raise ValueError("only demo PRs allowed")
    elif pr and path == prefix+f"/pulls/{pr}/reviews":
        if (data.get("event")!="COMMENT" or data.get("commit_id")!=allowed["head"] or
            data.get("body") not in ("AI · qwen3.5:4b","AI · gemma3:1b") or
            {c["path"] for c in data["comments"]} != {"demo/average.py","demo/basket.py"}):
            raise ValueError("unexpected review")
    elif path in [prefix+f"/issues/{i}/labels" for i in allowed["issues"]]:
        if not data["labels"] or set(data["labels"])-{"bug","feature","task","needs-triage","first-time-contributor"}:
            raise ValueError("unexpected labels")
    else:
        raise ValueError("unapproved action")
    args = ["gh","api","--method",method,path]
    if data:
        args += ["--input","-"]
    res = subprocess.run(args,input=json.dumps(data).encode() if data else None,
                         stdout=subprocess.PIPE,timeout=45,check=True)
    return json.loads(res.stdout)


class Adapter(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def handle_call(self):
        prefix_path = "/"+cfg["path"]+"/"
        if not self.path.startswith(prefix_path):
            return self.send_error(404)
        path = self.path[len(prefix_path):]
        size = int(self.headers.get("content-length",0))
        if not 0 <= size <= 100000:
            return self.send_error(413)
        try:
            data = json.loads(self.rfile.read(size)) if size else None
            if path=="v1/chat/completions" and self.headers.get("Authorization")=="Bearer "+cfg["key"]:
                result = model(data)
            elif path.startswith("github/"):
                result = github(self.command, path[6:], data)
            else:
                return self.send_error(404)
            out=json.dumps(result).encode()
            self.send_response(200)
            self.send_header("Content-Type","application/json")
            self.send_header("Content-Length",str(len(out)))
            self.end_headers()
            self.wfile.write(out)
        except Exception as e:
            print(type(e).__name__,str(e)[:160],flush=True)
            self.send_error(502)

    do_GET = do_POST = handle_call


if __name__=="__main__":
    ThreadingHTTPServer(("127.0.0.1",18792),Adapter).serve_forever()
