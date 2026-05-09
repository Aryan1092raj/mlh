import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from models import Analysis, FileAnalysis, Dependency, Report, AnalysisStatus, RiskLevel

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/riskengine")
engine = create_engine(DATABASE_URL)
Session = sessionmaker(bind=engine)

def update_analysis_status(analysis_id: str, status: str):
    """Update analysis status in database"""
    session = Session()
    
    try:
        analysis = session.query(Analysis).filter(Analysis.id == analysis_id).first()
        
        if analysis:
            analysis.status = AnalysisStatus[status]
            session.commit()
    finally:
        session.close()

def create_file_analysis(file_data: dict) -> FileAnalysis:
    """Create a file analysis record"""
    session = Session()
    
    try:
        file_analysis = FileAnalysis(**file_data)
        session.add(file_analysis)
        session.commit()
        session.refresh(file_analysis)
        return file_analysis
    finally:
        session.close()

def create_report(report_data: dict) -> Report:
    """Create a report record"""
    session = Session()
    
    try:
        report = Report(**report_data)
        session.add(report)
        session.commit()
        session.refresh(report)
        return report
    finally:
        session.close()

def create_dependency(dep_data: dict) -> Dependency:
    """Create a dependency record"""
    session = Session()
    
    try:
        dependency = Dependency(**dep_data)
        session.add(dependency)
        session.commit()
        session.refresh(dependency)
        return dependency
    finally:
        session.close()

def get_analysis(analysis_id: str) -> Analysis:
    """Get analysis by ID"""
    session = Session()
    
    try:
        return session.query(Analysis).filter(Analysis.id == analysis_id).first()
    finally:
        session.close()

def get_repository_analysis_count(repository_id: str) -> int:
    """Get count of analyses for a repository"""
    session = Session()
    
    try:
        return session.query(Analysis).filter(
            Analysis.repositoryId == repository_id
        ).count()
    finally:
        session.close()