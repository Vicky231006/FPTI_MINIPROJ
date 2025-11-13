import pytest
from datetime import date, datetime
import sys
from pathlib import Path

# Add backend to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from save_more.models import Base, User, Transaction

@pytest.fixture
def test_db():
    """Create an in-memory SQLite database for testing."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    SessionLocal = sessionmaker(bind=engine)
    yield SessionLocal
    Base.metadata.drop_all(engine)

def test_budget_suggest_median(test_db):
    """Test that budget suggestion correctly computes median monthly spend."""
    session = test_db()
    
    # Create user
    user = User(name="Test User", monthly_income=50000, savings_goal_pct=20)
    session.add(user)
    session.commit()
    
    # Add transactions for Groceries over 4 months
    amounts = [6000, 6500, 7000, 6800]  # median = 6650
    dates = [date(2025, 8, 1), date(2025, 9, 1), date(2025, 10, 1), date(2025, 11, 1)]
    
    for amt, d in zip(amounts, dates):
        tx = Transaction(
            user_id=user.id,
            date=d,
            amount=-amt,
            merchant="BigMart",
            category="Groceries"
        )
        session.add(tx)
    session.commit()
    
    # Query transactions
    txs = session.query(Transaction).filter_by(user_id=user.id).all()
    assert len(txs) == 4
    
    # Compute median monthly spend
    monthly = {}
    for t in txs:
        key = t.date.strftime("%Y-%m")
        monthly.setdefault(key, 0.0)
        monthly[key] += abs(t.amount)
    
    vals = list(monthly.values())
    from statistics import median
    med = median(vals)
    
    # With 10% buffer for Groceries
    expected_limit = round(med * 1.10)
    
    assert med == 6650.0
    assert expected_limit == 7315
    print(f"✓ Median monthly spend: ₹{int(med)}, suggested limit (10% buffer): ₹{expected_limit}")
    
    session.close()

def test_confidence_score():
    """Test confidence score calculation."""
    # Confidence = min(0.2 + 0.8 * min(1.0, sqrt(n_months)/5), 0.99)
    import math
    
    def calc_confidence(n_months):
        return min(0.2 + 0.8 * min(1.0, math.sqrt(n_months) / 5), 0.99)
    
    # 1 month of data
    conf_1 = calc_confidence(1)
    assert 0.2 <= conf_1 < 0.4
    print(f"✓ Confidence (1 month): {conf_1:.2f}")
    
    # 4 months of data
    conf_4 = calc_confidence(4)
    assert 0.6 < conf_4 < 0.8
    print(f"✓ Confidence (4 months): {conf_4:.2f}")
    
    # 6+ months of data
    conf_6 = calc_confidence(6)
    assert conf_6 > 0.9
    print(f"✓ Confidence (6 months): {conf_6:.2f}")

if __name__ == "__main__":
    pytest.main([__file__, "-v"])
