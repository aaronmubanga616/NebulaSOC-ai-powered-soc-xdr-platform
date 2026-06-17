from fastapi import APIRouter, HTTPException, status

from ..core.security import create_access_token, verify_password
from ..data import DEMO_USERS
from ..schemas import LoginRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest) -> TokenResponse:
    user = DEMO_USERS.get(payload.email.lower())
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    token = create_access_token(user["email"], user["role"])
    return TokenResponse(
        access_token=token,
        user={"email": user["email"], "name": user["name"], "role": user["role"]},
    )
