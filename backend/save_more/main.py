import os
from flask import Flask
from sqlalchemy import create_engine
from . import models, api

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///save_more.db")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {})

app = Flask(__name__)

# Create tables on startup
models.Base.metadata.create_all(engine)

# Register API routes (includes /api/health)
api.register_routes(app)

