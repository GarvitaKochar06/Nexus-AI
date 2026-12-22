"""Social login with provider identities and a browser-bound one-time exchange."""
import hashlib
import secrets
import time

from authlib.integrations.starlette_client import OAuth
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from sqlalchemy import Column, ForeignKey, Integer, String
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import Base, get_db
from app.core.security import create_access_token, get_password_hash
from app.models.entities import User, Wallet

router = APIRouter()
oauth = OAuth()
enabled = []
for name, options in {
    "google": dict(server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
                   client_kwargs={"scope": "openid email profile"}),
    "github": dict(authorize_url="https://github.com/login/oauth/authorize",
                   access_token_url="https://github.com/login/oauth/access_token",
                   api_base_url="https://api.github.com/",
                   client_kwargs={"scope": "read:user user:email"}),
}.items():
    key = getattr(settings, name.upper() + "_CLIENT_ID")
    secret = getattr(settings, name.upper() + "_CLIENT_SECRET")
    if key and secret:
        oauth.register(name, client_id=key, client_secret=secret, **options)
        enabled.append(name)


class Identity(Base):
    __tablename__ = "provider_identities"
    subject = Column(String(255), primary_key=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)


class Ticket(Base):
    __tablename__ = "signin_tickets"
    digest = Column(String(64), primary_key=True)
    challenge = Column(String(64), nullable=False)
    expires = Column(Integer, nullable=False)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


@router.get("/providers")
def providers():
    return enabled


@router.get("/{provider}/start")
async def start(provider: str, challenge: str, request: Request):
    if provider not in enabled or len(challenge) != 64:
        raise HTTPException(400, "Provider unavailable.")
    request.session["challenge"] = challenge
    callback = settings.API_ORIGIN.rstrip("/") + settings.API_V1_STR + "/oauth/" + provider + "/callback"
    return await oauth.create_client(provider).authorize_redirect(request, callback)


async def profile(provider, client, token):
    if provider == "google":
        info = token["userinfo"]
        if info.get("email_verified") is True:
            return str(info["sub"]), info["email"], info.get("name")
    else:
        info = (await client.get("user", token=token)).json()
        emails = (await client.get("user/emails", token=token)).json()
        for item in emails:
            if item["primary"] and item["verified"]:
                return str(info["id"]), item["email"], info.get("name") or info["login"]
    raise ValueError("Verified email required")


@router.get("/{provider}/callback")
async def callback(provider: str, request: Request, db: Session = Depends(get_db)):
    landing = settings.WEB_ORIGIN.rstrip("/") + "/login"
    challenge = request.session.pop("challenge", None)
    if provider not in enabled or not challenge:
        raise HTTPException(400, "Restart sign-in.")
    client = oauth.create_client(provider)
    try:
        token = await client.authorize_access_token(request)
        sub, email, name = await profile(provider, client, token)
    except Exception:
        return RedirectResponse(landing + "?signin=failed")
    subject = provider + ":" + sub
    identity = db.get(Identity, subject)
    if not identity:
        # Never merge an existing password account solely on an email match.
        if db.query(User).filter_by(email=email).first():
            return RedirectResponse(landing + "?signin=existing")
        user = User(email=email, full_name=(name or email)[:255], is_verified=True,
                    hashed_password=get_password_hash(secrets.token_urlsafe(32)))
        db.add(user)
        db.flush()
        db.add(Wallet(user_id=user.id, credits_balance=50))
        identity = Identity(subject=subject, user_id=user.id)
        db.add(identity)
    code = secrets.token_urlsafe(32)
    db.query(Ticket).filter(Ticket.expires <= int(time.time())).delete()
    db.add(Ticket(digest=digest(code), challenge=challenge, user_id=identity.user_id,
                  expires=int(time.time()) + 60))
    db.commit()
    return RedirectResponse(landing + "#ticket=" + code, headers={"Cache-Control":"no-store"})


class Exchange(BaseModel):
    ticket: str = Field(max_length=100)
    verifier: str = Field(min_length=32, max_length=100)


@router.post("/exchange")
def exchange(body: Exchange, db: Session = Depends(get_db)):
    query = db.query(Ticket).filter(Ticket.digest == digest(body.ticket),
                                    Ticket.challenge == digest(body.verifier),
                                    Ticket.expires > int(time.time()))
    ticket = query.first()
    if not ticket:
        raise HTTPException(401, "Sign-in expired.")
    uid = ticket.user_id
    if query.delete(synchronize_session=False) != 1:
        raise HTTPException(401, "Sign-in expired.")
    db.commit()
    user = db.get(User, uid)
    return dict(access_token=create_access_token(uid), token_type="bearer", user_id=uid,
                email=user.email, role=user.role, full_name=user.full_name)
