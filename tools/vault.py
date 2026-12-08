#!/usr/bin/env python3
"""Encrypt / decrypt the private tracker data (applications, contacts, CV profile).

The repository is public, so personal data only ever lands in it encrypted.
The site decrypts it in the browser with the same passphrase (WebCrypto:
PBKDF2-SHA256 -> AES-256-GCM).

  python tools/vault.py encrypt private.json docs/data/vault.json   # asks for passphrase
  python tools/vault.py decrypt docs/data/vault.json private.json

Set VAULT_PASSPHRASE to skip the prompt. Never commit the plaintext file.
"""
import base64, getpass, json, os, sys

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITER = 600_000
b64 = lambda b: base64.b64encode(b).decode()


def key(passphrase, salt, iterations=ITER):
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=iterations).derive(passphrase.encode())


def passphrase():
    return os.environ.get("VAULT_PASSPHRASE") or getpass.getpass("Vault passphrase: ")


def encrypt(src, dst):
    data = json.load(open(src))
    salt, iv = os.urandom(16), os.urandom(12)
    ct = AESGCM(key(passphrase(), salt)).encrypt(iv, json.dumps(data, ensure_ascii=False).encode(), None)
    json.dump({"v": 1, "kdf": "PBKDF2-SHA256", "iter": ITER, "salt": b64(salt), "iv": b64(iv), "ct": b64(ct)},
              open(dst, "w"))
    print(f"encrypted {src} -> {dst}")


def decrypt(src, dst):
    v = json.load(open(src))
    pt = AESGCM(key(passphrase(), base64.b64decode(v["salt"]), v["iter"])).decrypt(
        base64.b64decode(v["iv"]), base64.b64decode(v["ct"]), None)
    json.dump(json.loads(pt), open(dst, "w"), indent=1, ensure_ascii=False)
    print(f"decrypted {src} -> {dst}")


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in ("encrypt", "decrypt"):
        sys.exit(__doc__)
    {"encrypt": encrypt, "decrypt": decrypt}[sys.argv[1]](sys.argv[2], sys.argv[3])
