from pydantic import BaseModel, ConfigDict


class AuthenticatedUser(BaseModel):
    id: str
    email: str | None = None
    role: str | None = None

    model_config = ConfigDict(extra="ignore")