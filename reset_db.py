#!/usr/bin/env python
"""Reset database script - removes old DB and creates fresh one with new schema."""
import os
import sys

# Remove old database files
db_paths = [
    "save_more.db",
    "backend/save_more/save_more.db",
    "sqlite:///save_more.db"
]

for db_path in db_paths:
    if db_path.startswith("sqlite:///"):
        db_path = db_path.replace("sqlite:///", "")
    
    if os.path.exists(db_path):
        try:
            os.remove(db_path)
            print(f"✓ Removed old database: {db_path}")
        except Exception as e:
            print(f"✗ Could not remove {db_path}: {e}")

# Import and create models
try:
    from backend.save_more import models
    from sqlalchemy import create_engine
    
    DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///save_more.db")
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {})
    
    # Create all tables
    models.Base.metadata.create_all(engine)
    print(f"✓ Created new database with schema: {DATABASE_URL}")
    print("✓ Database reset complete!")
except Exception as e:
    print(f"✗ Error creating database: {e}")
    sys.exit(1)
