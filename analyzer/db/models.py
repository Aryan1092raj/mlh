from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text, Enum, ForeignKey, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from datetime import datetime
import enum

Base = declarative_base()

class RiskLevel(enum.Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"

class AnalysisStatus(enum.Enum):
    PENDING = "PENDING"
    CLONING = "CLONING"
    ANALYZING = "ANALYZING"
    AI_PROCESSING = "AI_PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class User(Base):
    __tablename__ = "User"
    
    id = Column(String, primary_key=True)
    githubId = Column(String, unique=True)
    login = Column(String)
    email = Column(String)
    avatarUrl = Column(String)
    accessToken = Column(String)
    createdAt = Column(DateTime, default=datetime.now)

class Repository(Base):
    __tablename__ = "Repository"
    
    id = Column(String, primary_key=True)
    userId = Column(String, ForeignKey("User.id"))
    githubId = Column(Integer, unique=True)
    fullName = Column(String)
    name = Column(String)
    language = Column(String)
    defaultBranch = Column(String, default="main")
    webhookId = Column(Integer)
    lastAnalyzedAt = Column(DateTime)
    createdAt = Column(DateTime, default=datetime.now)
    
    analyses = relationship("Analysis", back_populates="repository")

class Analysis(Base):
    __tablename__ = "Analysis"
    
    id = Column(String, primary_key=True)
    repositoryId = Column(String, ForeignKey("Repository.id"))
    commitSha = Column(String)
    commitMessage = Column(Text)
    status = Column(Enum(AnalysisStatus), default=AnalysisStatus.PENDING)
    totalFiles = Column(Integer, default=0)
    riskScore = Column(Float)
    startedAt = Column(DateTime, default=datetime.now)
    completedAt = Column(DateTime)
    
    repository = relationship("Repository", back_populates="analyses")
    fileAnalyses = relationship("FileAnalysis", back_populates="analysis")
    report = relationship("Report", back_populates="analysis", uselist=False)
    dependencies = relationship("Dependency", back_populates="analysis")

class FileAnalysis(Base):
    __tablename__ = "FileAnalysis"
    
    id = Column(String, primary_key=True)
    analysisId = Column(String, ForeignKey("Analysis.id"))
    filePath = Column(String)
    language = Column(String)
    
    # Raw Metrics
    linesOfCode = Column(Integer)
    cyclomaticComplexity = Column(Float)
    maxFunctionComplexity = Column(Float)
    functionCount = Column(Integer)
    hasTests = Column(Boolean)
    testFilePath = Column(String)
    testCoverage = Column(Float)
    
    # Git Metrics
    lastModifiedDate = Column(DateTime)
    daysSinceModified = Column(Integer)
    commitCount90d = Column(Integer)
    uniqueAuthors = Column(Integer)
    primaryAuthor = Column(String)
    primaryAuthorActive = Column(Boolean, default=True)
    
    # Coupling
    importCount = Column(Integer)
    importedByCount = Column(Integer)
    
    # Flags
    isEntryPoint = Column(Boolean, default=False)
    isAuthRelated = Column(Boolean, default=False)
    isPaymentRelated = Column(Boolean, default=False)
    
    # Risk Scoring
    riskScore = Column(Float)
    riskLevel = Column(Enum(RiskLevel))
    riskFactors = Column(JSON)
    
    # AI Generated
    businessRiskSummary = Column(Text)
    estimatedFixDays = Column(Float)
    estimatedRevenueLoss = Column(String)
    recommendations = Column(JSON)
    
    analysis = relationship("Analysis", back_populates="fileAnalyses")

class Dependency(Base):
    __tablename__ = "Dependency"
    
    id = Column(String, primary_key=True)
    analysisId = Column(String, ForeignKey("Analysis.id"))
    name = Column(String)
    ecosystem = Column(String)
    currentVersion = Column(String)
    latestVersion = Column(String)
    daysBehind = Column(Integer)
    cveCount = Column(Integer, default=0)
    highSeverityCve = Column(Integer, default=0)
    riskLevel = Column(Enum(RiskLevel))
    
    analysis = relationship("Analysis", back_populates="dependencies")

class Report(Base):
    __tablename__ = "Report"
    
    id = Column(String, primary_key=True)
    analysisId = Column(String, ForeignKey("Analysis.id"))
    executiveSummary = Column(Text)
    criticalCount = Column(Integer)
    highCount = Column(Integer)
    mediumCount = Column(Integer)
    lowCount = Column(Integer)
    totalRiskScore = Column(Float)
    estimatedTotalDebt = Column(String)
    generatedAt = Column(DateTime, default=datetime.now)
    
    analysis = relationship("Analysis", back_populates="report")