import os
import sys
from datetime import date
from pathlib import Path

# Add backend to path so we can import save_more
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from save_more import models

DB = os.getenv("DATABASE_URL", "sqlite:///save_more.db")
engine = create_engine(DB, connect_args={"check_same_thread": False} if "sqlite" in DB else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def seed():
    # Create all tables
    models.Base.metadata.create_all(engine)
    
    session = SessionLocal()
    try:
        # create demo user Asha
        u = models.User(name="Asha", email="asha@example.com", monthly_income=50000, savings_goal_pct=20)
        session.add(u)
        session.commit()
        
        txs = [
            models.Transaction(user_id=u.id, date=date(2025,6,1), amount=-320.5, merchant="BigMart", raw="BigMart #123 06/01"),
            models.Transaction(user_id=u.id, date=date(2025,6,5), amount=-1500, merchant="Landlord", raw="RENT 06/05"),
            models.Transaction(user_id=u.id, date=date(2025,6,10), amount=20000, merchant="ACME Corp", raw="ACME PAYROLL"),
            models.Transaction(user_id=u.id, date=date(2025,7,4), amount=-450, merchant="ChaatCorner", raw="CHAAT 07/04"),
        ]
        for t in txs:
            session.add(t)
        session.commit()
        print("Seeded demo user Asha with ID:", u.id)
    finally:
        session.close()

if __name__ == '__main__':
    seed()
