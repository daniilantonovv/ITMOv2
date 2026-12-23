"""Run the retry test against a temporary copy with a missing error message."""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as temp:
    root = Path(temp)
    shutil.copytree("app", root / "app")
    for name in ("test_ui.py", "demo.py"):
        shutil.copy(name, root)
    js = root / "app/static/search.js"
    js.write_text(js.read_text().replace("Не удалось загрузить подборки. Попробуйте ещё раз.", ""))
    run = subprocess.run([sys.executable, "-m", "pytest", "-q", "test_ui.py::test_retry"],
                         cwd=temp, capture_output=True, text=True)
    if run.returncode != 1 or "Не удалось" not in run.stdout or "AssertionError" not in run.stdout:
        sys.exit(run.stdout + run.stderr)
    print("PASS: removing the error message caused test_retry to fail as expected")
