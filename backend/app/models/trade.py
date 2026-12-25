from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class Trade(Base):
    __tablename__ = "trades"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    pair = Column(String, nullable=False)
    direction = Column(String, nullable=False)  # LONG or SHORT
    entry_price = Column(Float, nullable=False)
    stop_loss = Column(Float)
    take_profit = Column(Float)
    exit_price = Column(Float)
    
    lot_size = Column(Float)
    profit_loss = Column(Float)
    rr_ratio = Column(Float)  # Risk/Reward ratio
    
    status = Column(String, default="open")  # open, closed, cancelled
    outcome = Column(String)  # win, loss, breakeven
    
    entry_date = Column(DateTime(timezone=True))
    exit_date = Column(DateTime(timezone=True))
    
    strategy_used = Column(String)
    timeframe = Column(String)
    setup_type = Column(String)
    
    notes = Column(Text)
    mistakes = Column(Text)
    lessons_learned = Column(Text)
    
    screenshot_url = Column(String)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User")
