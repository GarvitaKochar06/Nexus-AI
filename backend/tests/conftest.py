import os
import tempfile
from pathlib import Path

# Never touch the developer's database during integration tests.
_store = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
os.environ["DATABASE_URL"] = "sqlite:///" + (Path(_store.name) / "test.db").as_posix()
os.environ["GEMINI_API_KEY"] = ""
