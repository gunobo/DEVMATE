from starlette.middleware.sessions import SessionMiddleware
from fastapi import FastAPI
from router import router
import os
from database import Base, engine

app = FastAPI()
app.add_middleware(SessionMiddleware, secret_key=os.getenv("SECRET_KEY"))
app.include_router(router)

Base.metadata.create_all(bind=engine)