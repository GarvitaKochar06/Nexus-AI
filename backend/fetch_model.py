"""Fetch and verify the public all-MiniLM-L6-v2 quantized model."""
from pathlib import Path
from hashlib import sha256
import httpx

root = Path(__file__).parent / "minilm"
root.mkdir(exist_ok=True)
for name, remote, digest in [
    ("model.onnx", "onnx/model_quint8_avx2.onnx", "b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21"),
    ("tokenizer.json", "tokenizer.json", "be50c3628f2bf5bb5e3a7f17b1f74611b2561a3a27eeab05e5aa30f411572037"),
]:
    path = root / name
    if path.exists() and sha256(path.read_bytes()).hexdigest() == digest:
        continue
    url = "https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/main/"
    response = httpx.get(url + remote, follow_redirects=True, timeout=120)
    response.raise_for_status()
    if sha256(response.content).hexdigest() != digest:
        raise RuntimeError("Unexpected model version. Review the upstream revision.")
    temp = path.with_suffix(".download")
    temp.write_bytes(response.content)
    temp.replace(path)
