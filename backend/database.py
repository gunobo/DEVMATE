"""
os.getenv로 .env에서 DB 정보 읽기
create_engine으로 MySQL 연결
SessionLocal 만들기
get_db 의존성 함수 만들기 (라우터에서 Depends(get_db)로 주입)
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
DB_user = os.getenv("DB_USER")
DB_password = os.getenv("DB_PASSWORD")
DB_host = os.getenv("DB_HOST")
DB_port = os.getenv("DB_PORT")
DB_name = os.getenv("DB_NAME")

db_url = f"mysql+pymysql://{DB_user}:{DB_password}@{DB_host}:{DB_port}/{DB_name}"
engine = create_engine(db_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
