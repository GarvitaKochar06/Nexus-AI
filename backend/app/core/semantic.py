"""English WordPiece and mean-pooled MiniLM sentence vectors."""
from functools import lru_cache
from pathlib import Path
import json
import re
import unicodedata

ROOT = Path(__file__).resolve().parents[2] / "minilm"


def available():
    return all((ROOT / f).is_file() for f in ("tokenizer.json", "model.onnx"))


@lru_cache(maxsize=1)
def model():
    import onnxruntime as ort
    opts = ort.SessionOptions()
    opts.intra_op_num_threads = 2
    vocab = json.loads((ROOT / "tokenizer.json").read_text(encoding="utf8"))["model"]["vocab"]
    return vocab, ort.InferenceSession(str(ROOT / "model.onnx"), opts, providers=["CPUExecutionProvider"])


def encode(text, vocab):
    ids = [vocab["[CLS]"]]
    clean = "".join(c for c in unicodedata.normalize("NFD", text.lower()) if not unicodedata.combining(c))
    for word in re.findall(r"[a-z0-9]+|[^\s]", clean):
        pieces = []
        pos = 0
        while pos < len(word):
            for end in range(min(pos + 100, len(word)), pos, -1):
                piece = ("##" if pos else "") + word[pos:end]
                if piece in vocab:
                    pieces.append(vocab[piece])
                    pos = end
                    break
            else:
                pieces = [vocab["[UNK]"]]
                break
            if len(pieces) >= 254:
                break
        ids.extend(pieces)
        if len(ids) >= 255:
            break
    return ids[:255] + [vocab["[SEP]"]]


def embed(texts):
    import numpy as np
    vocab, session = model()
    vectors = []
    for start in range(0, len(texts), 8):
        batch = [encode(t, vocab) for t in texts[start:start+8]]
        ids = np.zeros((len(batch), max(map(len, batch))), dtype=np.int64)
        for i, row in enumerate(batch):
            ids[i, :len(row)] = row
        mask = (ids != 0).astype(np.int64)
        hidden = session.run(None, {"input_ids": ids, "attention_mask": mask,
                                    "token_type_ids": np.zeros_like(ids)})[0]
        pooled = (hidden * mask[:, :, None]).sum(axis=1)
        vectors.extend(pooled / np.maximum(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-9))
    return np.array(vectors, dtype=np.float32)
