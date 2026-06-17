from datetime import datetime
from typing import Literal
from pydantic import BaseModel, EmailStr, Field

Severity = Literal["critical", "high", "medium", "low"]
AlertStatus = Literal["open", "investigating", "closed"]


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict[str, str]


class Alert(BaseModel):
    id: str
    title: str
    source: str
    severity: Severity
    mitreTechnique: str
    createdAt: datetime
    status: AlertStatus
    host: str
    description: str


class Incident(BaseModel):
    id: str
    title: str
    severity: Severity
    status: Literal["new", "investigating", "contained", "closed"]
    assets: list[str]
    alertCount: int
    mitreTechniques: list[str]
    updatedAt: datetime


class HuntRequest(BaseModel):
    query: str = Field(min_length=3, max_length=5000)


class IOCRequest(BaseModel):
    value: str = Field(min_length=3, max_length=2048)


class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
