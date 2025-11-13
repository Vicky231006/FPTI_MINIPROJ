from flask import request, jsonify
from datetime import datetime, date, timedelta
from statistics import median
from sqlalchemy.orm import sessionmaker
from sqlalchemy import create_engine
import os
import json
from . import models

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///save_more.db")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def register_routes(app):
    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({"status": "ok"})

    @app.route("/api/register", methods=["POST"])
    def register():
        """Register new user with full profile: name, email, contact, password, income, savings goal, risk tolerance"""
        data = request.json
        session = SessionLocal()
        try:
            # Validate required fields
            required = ["name", "email", "contact", "monthly_income", "savings_goal_pct", "income_cadence", "risk_tolerance"]
            if not all(data.get(field) for field in required):
                return jsonify({"error": "Missing required fields"}), 400

            # Check if email already exists
            existing = session.query(models.User).filter_by(email=data.get("email")).first()
            if existing:
                return jsonify({"error": "Email already registered"}), 409

            # Create user with complete profile
            user = models.User(
                name=data.get("name"),
                email=data.get("email"),
                contact=data.get("contact"),
                monthly_income=float(data.get("monthly_income", 0)),
                savings_goal_pct=int(data.get("savings_goal_pct", 20)),
                income_cadence=data.get("income_cadence", "monthly"),
                risk_tolerance=data.get("risk_tolerance", "moderate"),
                password_hash=data.get("password")  # In production, hash this!
            )
            session.add(user)
            session.commit()
            
            return jsonify({
                "user_id": user.id,
                "name": user.name,
                "email": user.email,
                "token": f"token_{user.id}",
                "message": "Registration successful!"
            }), 201
        except Exception as e:
            session.rollback()
            return jsonify({"error": str(e)}), 500
        finally:
            session.close()

    @app.route("/api/user-login", methods=["POST"])
    def user_login():
        """Login user with email and password"""
        data = request.json
        session = SessionLocal()
        try:
            email = data.get("email")
            password = data.get("password")
            
            if not email or not password:
                return jsonify({"error": "Email and password required"}), 400
            
            # Find user by email
            user = session.query(models.User).filter_by(email=email).first()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            # Check password (simple comparison - in production, use proper hashing)
            if user.password_hash != password:
                return jsonify({"error": "Invalid password"}), 401
            
            return jsonify({
                "user_id": user.id,
                "name": user.name,
                "email": user.email,
                "token": f"token_{user.id}",
                "message": "Login successful!"
            }), 200
        except Exception as e:
            session.rollback()
            return jsonify({"error": str(e)}), 500
        finally:
            session.close()

    @app.route("/api/user/<user_id>", methods=["GET"])
    def get_user(user_id):
        """Get user profile"""
        session = SessionLocal()
        try:
            user = session.query(models.User).filter_by(id=user_id).first()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            return jsonify({
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "contact": getattr(user, 'contact', None),
                "monthly_income": user.monthly_income,
                "savings_goal_pct": user.savings_goal_pct,
                "income_cadence": user.income_cadence,
                "risk_tolerance": user.risk_tolerance,
                "created_at": user.created_at.isoformat()
            })
        finally:
            session.close()

    @app.route("/api/transactions/import", methods=["POST"])
    def import_transactions():
        """Import transactions from CSV"""
        payload = request.json
        txs = payload.get("transactions") or []
        user_id = payload.get("user_id")
        
        if not user_id:
            return jsonify({"error": "user_id required"}), 400
        
        session = SessionLocal()
        try:
            imported = 0
            failed = 0
            
            for t in txs:
                try:
                    tr = models.Transaction(
                        user_id=user_id,
                        date=datetime.fromisoformat(t.get("date")).date() if isinstance(t.get("date"), str) else t.get("date"),
                        amount=float(t.get("amount", 0)),
                        merchant=t.get("merchant", "Unknown"),
                        raw=t.get("description", ""),
                        category=t.get("category", "Other"),
                        import_source="csv"
                    )
                    session.add(tr)
                    imported += 1
                except Exception as e:
                    failed += 1
                    print(f"Transaction import error: {e}")
            
            session.commit()
            return jsonify({
                "import_id": "csv-" + datetime.utcnow().strftime("%Y%m%d%H%M%S"),
                "imported": imported,
                "failed": failed,
                "total": len(txs)
            }), 201
        except Exception as e:
            session.rollback()
            return jsonify({"error": str(e)}), 500
        finally:
            session.close()

    @app.route("/api/transactions", methods=["GET"])
    def list_transactions():
        """Get all transactions for user"""
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id required"}), 400
        
        session = SessionLocal()
        try:
            txs = session.query(models.Transaction).filter_by(user_id=user_id).order_by(models.Transaction.date.desc()).all()
            return jsonify([{
                "id": t.id,
                "date": t.date.isoformat(),
                "amount": t.amount,
                "merchant": t.merchant,
                "category": t.category,
                "description": t.raw
            } for t in txs])
        finally:
            session.close()

    @app.route("/api/budget/suggest", methods=["GET"])
    def suggest_budget():
        """Get AI-suggested budget based on transaction history"""
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id required"}), 400
        
        session = SessionLocal()
        try:
            user = session.query(models.User).filter_by(id=user_id).first()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            # Fetch all transactions
            txs = session.query(models.Transaction).filter_by(user_id=user_id).all()
            
            # Group by category
            by_category = {}
            for t in txs:
                cat = t.category or "Other"
                by_category.setdefault(cat, []).append(t)
            
            # Calculate budget for each category
            suggestions = []
            for cat, items in by_category.items():
                # Group by month
                monthly = {}
                for item in items:
                    key = item.date.strftime("%Y-%m")
                    monthly.setdefault(key, 0.0)
                    monthly[key] += abs(item.amount)
                
                vals = sorted(list(monthly.values()))
                if vals:
                    med = median(vals)
                    n_months = len(vals)
                else:
                    med = 0.0
                    n_months = 0
                
                # Apply buffer based on volatility
                if n_months > 0:
                    variance = (max(vals) - min(vals)) / med if med > 0 else 0
                    if variance > 0.5:  # High volatility
                        buffer_pct = 0.15
                    elif cat in ("Groceries", "Food", "Dining"):
                        buffer_pct = 0.10
                    else:
                        buffer_pct = 0.05
                else:
                    buffer_pct = 0.10
                
                limit = round(med * (1 + buffer_pct), 2)
                
                # Confidence based on data consistency
                if n_months >= 6:
                    confidence = 0.95
                elif n_months >= 3:
                    confidence = 0.85
                else:
                    confidence = 0.65
                
                # Apply risk tolerance adjustment
                if user.risk_tolerance == "conservative":
                    limit *= 1.15  # More conservative = higher budget
                elif user.risk_tolerance == "aggressive":
                    limit *= 0.85  # More aggressive = lower budget
                
                reason = f"Based on {n_months} months of data; median ₹{int(med)}; +{int(buffer_pct*100)}% buffer"
                
                suggestions.append({
                    "name": cat,
                    "limit": int(limit),
                    "confidence": round(confidence, 2),
                    "reason": reason,
                    "icon": get_category_icon(cat),
                    "recommended": confidence >= 0.85
                })
            
            # Sort by confidence descending
            suggestions = sorted(suggestions, key=lambda x: x["confidence"], reverse=True)
            
            return jsonify({
                "user_id": user_id,
                "monthly_income": user.monthly_income,
                "savings_goal_pct": user.savings_goal_pct,
                "suggestions": suggestions,
                "overall_advice": f"Allocate {user.savings_goal_pct}% of ₹{int(user.monthly_income)} = ₹{int(user.monthly_income * user.savings_goal_pct / 100)} to savings"
            }), 200
        finally:
            session.close()

    @app.route("/api/budget/accept", methods=["POST"])
    def accept_budget():
        """Accept and save a budget"""
        payload = request.json
        user_id = payload.get("user_id")
        period = payload.get("period") or datetime.utcnow().strftime("%Y-%m")
        
        session = SessionLocal()
        try:
            budget = models.Budget(
                user_id=user_id,
                period=period,
                data=payload.get("categories", {}),
                accepted=1
            )
            session.add(budget)
            session.commit()
            
            return jsonify({
                "budget_id": budget.id,
                "status": "accepted",
                "period": period
            }), 201
        except Exception as e:
            session.rollback()
            return jsonify({"error": str(e)}), 500
        finally:
            session.close()

    @app.route("/api/alerts/project", methods=["GET"])
    def project_spending():
        """Project spending vs budget and generate alerts"""
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id required"}), 400
        
        session = SessionLocal()
        try:
            user = session.query(models.User).filter_by(id=user_id).first()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            # Get current month's transactions
            today = date.today()
            month_start = date(today.year, today.month, 1)
            current_txs = session.query(models.Transaction).filter(
                models.Transaction.user_id == user_id,
                models.Transaction.date >= month_start
            ).all()
            
            # Get accepted budget
            current_budget = session.query(models.Budget).filter_by(
                user_id=user_id,
                period=today.strftime("%Y-%m")
            ).first()
            
            # Group current spending by category
            current_spend = {}
            for t in current_txs:
                cat = t.category or "Other"
                current_spend.setdefault(cat, 0.0)
                current_spend[cat] += abs(t.amount)
            
            alerts_list = []
            
            if current_budget and current_budget.data:
                budget_data = current_budget.data if isinstance(current_budget.data, dict) else json.loads(current_budget.data)
                
                # Check each category
                for cat, budget_limit in budget_data.items():
                    spent = current_spend.get(cat, 0.0)
                    pct_used = (spent / budget_limit * 100) if budget_limit > 0 else 0
                    
                    if pct_used >= 90:
                        alerts_list.append({
                            "id": f"alert_{cat}_{today.strftime('%Y%m%d')}",
                            "type": "budget_warning",
                            "severity": "critical" if pct_used >= 100 else "warning",
                            "category": cat,
                            "message": f"⚠️ {cat} spending at {int(pct_used)}% of budget (₹{int(spent)}/₹{int(budget_limit)})",
                            "spent": int(spent),
                            "budget": int(budget_limit),
                            "percentage": int(pct_used),
                            "created_at": datetime.utcnow().isoformat()
                        })
            
            # Check savings rate
            total_income = user.monthly_income or 0
            days_in_month = (date(today.year, today.month + 1, 1) - timedelta(days=1)).day if today.month < 12 else 31
            expected_daily_income = total_income / days_in_month
            expected_ytd_income = expected_daily_income * (today.day - 1)
            total_spent = sum(current_spend.values())
            expected_savings = expected_ytd_income * (user.savings_goal_pct / 100)
            actual_savings = expected_ytd_income - total_spent
            
            if actual_savings < expected_savings * 0.8:  # Less than 80% of expected savings
                alerts_list.append({
                    "id": f"alert_savings_{today.strftime('%Y%m%d')}",
                    "type": "savings_projection",
                    "severity": "info",
                    "message": f"💡 On track to save ₹{int(actual_savings)} this month (goal: ₹{int(expected_savings)})",
                    "projected_savings": int(actual_savings),
                    "savings_goal": int(expected_savings),
                    "created_at": datetime.utcnow().isoformat()
                })
            
            return jsonify({
                "user_id": user_id,
                "month": today.strftime("%Y-%m"),
                "total_spent": int(total_spent),
                "alerts": alerts_list,
                "alert_count": len(alerts_list)
            }), 200
        finally:
            session.close()

    @app.route("/api/alerts", methods=["GET"])
    def list_alerts():
        """Get all alerts for user"""
        user_id = request.args.get("user_id")
        if not user_id:
            return jsonify({"error": "user_id required"}), 400
        
        session = SessionLocal()
        try:
            alerts = session.query(models.Alert).filter_by(user_id=user_id).order_by(
                models.Alert.created_at.desc()
            ).limit(20).all()
            
            return jsonify([{
                "id": a.id,
                "type": a.type,
                "message": a.message,
                "metadata": a.metadata_ or {},
                "created_at": a.created_at.isoformat()
            } for a in alerts]), 200
        finally:
            session.close()

def get_category_icon(category: str) -> str:
    """Map category to emoji icon"""
    icons = {
        "Groceries": "🛒",
        "Rent": "🏠",
        "Utilities": "⚡",
        "Transportation": "🚗",
        "Entertainment": "🎬",
        "Dining": "🍽️",
        "Healthcare": "🏥",
        "Shopping": "🛍️",
        "Food": "🍕",
        "Income": "💰",
        "Other": "📦"
    }
    return icons.get(category, "📦")
