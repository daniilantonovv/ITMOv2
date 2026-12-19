"""Forward authenticated demo deliveries from GitHub to the loopback integration lab."""
import json
import os
import subprocess
import sys
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

lab = Path(os.environ["LAB_DIR"])
targets=json.loads((lab/"targets.json").read_text())
cfg=json.loads((lab/"local.json").read_text())


def send(name, body, event="manual"):
    url="http://127.0.0.1:18793/webhook/"+cfg["path"]+"-"+name
    req=Request(url,json.dumps(body).encode(),{"Content-Type":"application/json","X-GitHub-Event":event})
    try:
        with urlopen(req,timeout=300) as res:
            content=res.read()
            print(name,event,res.status,len(content),flush=True)
            if name=="weekly" and content:
                (lab/"report.json").write_bytes(content)
            elif content and len(content)<400:
                print(content.decode()[:300])
    except HTTPError as e:
        print(e.code,e.read()[:180])
        raise SystemExit(1)


def gh(path):
    return json.loads(subprocess.check_output(["gh","api",path]))


if __name__=="__main__":
    if sys.argv[1] in ("setup","weekly"):
        send(sys.argv[1],{})
    else:
        hook=str(int(os.environ["LAB_HOOK"]))
        base="repos/daniilantonovv/ITMOv2/hooks/"+hook+"/deliveries"
        deliveries=gh(base+"?per_page=100")
        for record in reversed(deliveries):
            event=record["event"]
            if event not in ("pull_request","issue_comment","issues") or record["action"] not in ("opened","created"):
                continue
            delivery=gh(base+"/"+str(record["id"]))
            data=delivery["request"]["payload"]
            number=data.get("number") or data["issue"]["number"]
            if number not in targets["issues"]+[targets["pr"]] or data["sender"]["login"]!="daniilantonovv":
                continue
            key=str(number) if event!="issue_comment" else data["comment"]["body"].strip()
            if key not in sys.argv[1:]:
                continue
            print(key,record["status_code"],record["id"],flush=True)
            send("issues" if event=="issues" else "review",data,event)
