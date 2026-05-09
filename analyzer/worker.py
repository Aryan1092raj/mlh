import asyncio
import json
import os
import redis
from datetime import datetime
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from analyzers.clone import clone_repo, get_commit_info
from analyzers.complexity import analyze_file_complexity
from analyzers.git_history import get_file_git_metrics
from analyzers.test_detector import find_test_file, estimate_coverage
from analyzers.coupling import analyze_imports
from analyzers.scorer import calculate_file_risk_score, get_risk_level
from ai.translator import generate_risk_card, generate_executive_summary
from db.models import Analysis, FileAnalysis, Dependency, Report, RiskLevel
from db.writer import update_analysis_status, create_file_analysis, create_report, create_dependency

# Redis connection
redis_client = redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379"))

# Database connection
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/riskengine")
engine = create_engine(DATABASE_URL)
Session = sessionmaker(bind=engine)

def start_worker():
    """Start the background worker to process analysis jobs"""
    print("Starting analysis worker...")
    
    while True:
        try:
            # Blocking pop from queue
            result = redis_client.blpop("analysis:queue", timeout=5)
            
            if result:
                _, job_data = result
                job = json.loads(job_data)
                
                if job.get("action") == "analyze":
                    analysis_id = job.get("analysis_id")
                    repository_id = job.get("repository_id")
                    
                    if analysis_id:
                        process_analysis(analysis_id, repository_id)
        except Exception as e:
            print(f"Worker error: {e}")
            import time
            time.sleep(5)

def process_analysis(analysis_id: str, repository_id: str):
    """Process a single analysis job"""
    session = Session()
    
    try:
        # Get analysis from DB
        analysis = session.query(Analysis).filter(Analysis.id == analysis_id).first()
        
        if not analysis:
            print(f"Analysis {analysis_id} not found")
            return
        
        # Update status to CLONING
        update_analysis_status(analysis_id, "CLONING")
        publish_progress(analysis_id, "CLONING", 10, "Cloning repository...")
        
        # Clone the repository
        clone_path = clone_repo(analysis.repository.fullName, analysis_id)
        
        # Get commit info
        commit_sha, commit_message = get_commit_info(clone_path)
        analysis.commitSha = commit_sha
        analysis.commitMessage = commit_message
        session.commit()
        
        # Update status to ANALYZING
        update_analysis_status(analysis_id, "ANALYZING")
        publish_progress(analysis_id, "ANALYZING", 30, "Analyzing files...")
        
        # Discover and analyze files
        files = discover_files(clone_path)
        analysis.totalFiles = len(files)
        session.commit()
        
        file_analyses = []
        
        for i, file_path in enumerate(files):
            # Calculate progress
            progress = 30 + int((i / len(files)) * 30)
            publish_progress(analysis_id, "ANALYZING", progress, f"Analyzing {file_path}...")
            
            # Analyze each metric
            complexity = analyze_file_complexity(file_path)
            git_metrics = get_file_git_metrics(clone_path, file_path)
            test_info = find_test_file(file_path, clone_path)
            coupling = analyze_imports(file_path)
            
            # Calculate risk score
            metrics = {
                "linesOfCode": complexity.get("linesOfCode", 0),
                "cyclomaticComplexity": complexity.get("cyclomaticComplexity", 0),
                "maxFunctionComplexity": complexity.get("maxFunctionComplexity", 0),
                "functionCount": complexity.get("functionCount", 0),
                "hasTests": test_info["hasTests"],
                "testCoverage": test_info.get("coverage"),
                "daysSinceModified": git_metrics.get("daysSinceModified", 0),
                "commitCount90d": git_metrics.get("commitCount90d", 0),
                "uniqueAuthors": git_metrics.get("uniqueAuthors", 0),
                "primaryAuthor": git_metrics.get("primaryAuthor"),
                "primaryAuthorActive": git_metrics.get("primaryAuthorActive", True),
                "importCount": coupling.get("importCount", 0),
                "importedByCount": coupling.get("importedByCount", 0),
                "isAuthRelated": is_auth_related(file_path),
                "isPaymentRelated": is_payment_related(file_path),
                "isEntryPoint": is_entry_point(file_path),
            }
            
            risk_score, risk_factors = calculate_file_risk_score(metrics)
            risk_level = get_risk_level(risk_score)
            
            # Create file analysis record
            file_analysis = FileAnalysis(
                analysisId=analysis_id,
                filePath=file_path,
                language=detect_language(file_path),
                linesOfCode=complexity.get("linesOfCode", 0),
                cyclomaticComplexity=complexity.get("cyclomaticComplexity", 0),
                maxFunctionComplexity=complexity.get("maxFunctionComplexity", 0),
                functionCount=complexity.get("functionCount", 0),
                hasTests=test_info["hasTests"],
                testFilePath=test_info.get("testFilePath"),
                testCoverage=test_info.get("coverage"),
                lastModifiedDate=git_metrics.get("lastModifiedDate", datetime.now()),
                daysSinceModified=git_metrics.get("daysSinceModified", 0),
                commitCount90d=git_metrics.get("commitCount90d", 0),
                uniqueAuthors=git_metrics.get("uniqueAuthors", 0),
                primaryAuthor=git_metrics.get("primaryAuthor"),
                primaryAuthorActive=git_metrics.get("primaryAuthorActive", True),
                importCount=coupling.get("importCount", 0),
                importedByCount=coupling.get("importedByCount", 0),
                isEntryPoint=is_entry_point(file_path),
                isAuthRelated=is_auth_related(file_path),
                isPaymentRelated=is_payment_related(file_path),
                riskScore=risk_score,
                riskLevel=risk_level,
                riskFactors=risk_factors,
            )
            
            session.add(file_analysis)
            file_analyses.append(file_analysis)
        
        session.commit()
        
        # Analyze dependencies
        analyze_dependencies(clone_path, analysis_id)
        
        # Update status to AI_PROCESSING
        update_analysis_status(analysis_id, "AI_PROCESSING")
        publish_progress(analysis_id, "AI_PROCESSING", 70, "Generating risk insights...")
        
        # Generate risk cards for top files
        top_files = sorted(file_analyses, key=lambda f: f.riskScore, reverse=True)[:20]
        
        for i, file_analysis in enumerate(top_files):
            progress = 70 + int((i / len(top_files)) * 20)
            publish_progress(analysis_id, "AI_PROCESSING", progress, f"Generating insights for {file_analysis.filePath}...")
            
            # Generate AI risk card
            risk_card = generate_risk_card(file_analysis)
            
            if risk_card:
                file_analysis.businessRiskSummary = risk_card.get("businessRiskSummary")
                file_analysis.estimatedFixDays = risk_card.get("estimatedFixDays")
                file_analysis.estimatedRevenueLoss = risk_card.get("estimatedRevenueLoss")
                file_analysis.recommendations = risk_card.get("recommendations")
        
        session.commit()
        
        # Calculate overall risk score
        if file_analyses:
            analysis.riskScore = sum(f.riskScore for f in file_analyses) / len(file_analyses)
            session.commit()
        
        # Generate executive summary
        critical_high = [f for f in file_analyses if f.riskLevel in [RiskLevel.CRITICAL, RiskLevel.HIGH]]
        
        summary = generate_executive_summary(critical_high[:10])
        
        # Create report
        critical_count = len([f for f in file_analyses if f.riskLevel == RiskLevel.CRITICAL])
        high_count = len([f for f in file_analyses if f.riskLevel == RiskLevel.HIGH])
        medium_count = len([f for f in file_analyses if f.riskLevel == RiskLevel.MEDIUM])
        low_count = len([f for f in file_analyses if f.riskLevel == RiskLevel.LOW])
        
        report = Report(
            analysisId=analysis_id,
            executiveSummary=summary.get("executiveSummary", ""),
            criticalCount=critical_count,
            highCount=high_count,
            mediumCount=medium_count,
            lowCount=low_count,
            totalRiskScore=analysis.riskScore or 0,
            estimatedTotalDebt=summary.get("estimatedTotalDebt"),
        )
        
        session.add(report)
        session.commit()
        
        # Mark complete
        analysis.status = "COMPLETED"
        analysis.completedAt = datetime.now()
        session.commit()
        
        publish_progress(analysis_id, "COMPLETED", 100, "Analysis complete!")
        
        # Cleanup cloned repo
        cleanup_repo(clone_path)
        
        print(f"Analysis {analysis_id} completed successfully")
        
    except Exception as e:
        print(f"Analysis {analysis_id} failed: {e}")
        
        try:
            analysis = session.query(Analysis).filter(Analysis.id == analysis_id).first()
            if analysis:
                analysis.status = "FAILED"
                session.commit()
            
            publish_progress(analysis_id, "FAILED", 100, str(e))
        except:
            pass
        
    finally:
        session.close()

def discover_files(repo_path: str) -> list:
    """Discover all code files in the repository"""
    import os
    from pathlib import Path
    
    exclude_dirs = {".git", "node_modules", "__pycache__", "dist", "build", "vendor", ".venv", "venv"}
    extensions = {".js", ".jsx", ".ts", ".tsx", ".py", ".go", ".java", ".rb", ".rs", ".c", ".cpp", ".cs"}
    
    files = []
    
    for root, dirs, filenames in os.walk(repo_path):
        # Skip excluded directories
        dirs[:] = [d for d in dirs if d not in exclude_dirs]
        
        for filename in filenames:
            ext = Path(filename).suffix
            if ext in extensions:
                full_path = os.path.join(root, filename)
                rel_path = os.path.relpath(full_path, repo_path)
                files.append(rel_path)
    
    return files

def detect_language(file_path: str) -> str:
    """Detect language from file extension"""
    ext = file_path.split(".")[-1].lower()
    
    lang_map = {
        "js": "JavaScript",
        "jsx": "JavaScript",
        "ts": "TypeScript",
        "tsx": "TypeScript",
        "py": "Python",
        "go": "Go",
        "java": "Java",
        "rb": "Ruby",
        "rs": "Rust",
        "c": "C",
        "cpp": "C++",
        "cs": "C#",
    }
    
    return lang_map.get(ext, "Unknown")

def is_auth_related(file_path: str) -> bool:
    """Check if file is auth-related"""
    auth_keywords = ["auth", "login", "logout", "session", "token", "password", "credential"]
    path_lower = file_path.lower()
    return any(kw in path_lower for kw in auth_keywords)

def is_payment_related(file_path: str) -> bool:
    """Check if file is payment-related"""
    payment_keywords = ["payment", "stripe", "checkout", "billing", "invoice", "subscription"]
    path_lower = file_path.lower()
    return any(kw in path_lower for kw in payment_keywords)

def is_entry_point(file_path: str) -> bool:
    """Check if file is an entry point"""
    entry_names = ["main", "index", "app", "server", "server.js", "app.js"]
    filename = file_path.split("/")[-1].lower()
    return filename in entry_names

def analyze_dependencies(repo_path: str, analysis_id: str):
    """Analyze project dependencies"""
    import os
    
    session = Session()
    
    try:
        # Check for package.json
        package_json = os.path.join(repo_path, "package.json")
        if os.path.exists(package_json):
            try:
                import json
                with open(package_json) as f:
                    pkg = json.load(f)
                
                # Run npm audit (simplified - would use actual npm audit in production)
                dependencies = pkg.get("dependencies", {})
                
                for name, version in dependencies.items():
                    # Create dependency record (in production, would check actual versions)
                    dep = Dependency(
                        analysisId=analysis_id,
                        name=name,
                        ecosystem="npm",
                        currentVersion=version.replace("^", "").replace("~", ""),
                        latestVersion=version.replace("^", "").replace("~", ""),
                        daysBehind=0,
                        cveCount=0,
                        highSeverityCve=0,
                        riskLevel=RiskLevel.LOW,
                    )
                    session.add(dep)
                
                session.commit()
            except Exception as e:
                print(f"Error analyzing dependencies: {e}")
        
        # Check for requirements.txt
        requirements_txt = os.path.join(repo_path, "requirements.txt")
        if os.path.exists(requirements_txt):
            try:
                with open(requirements_txt) as f:
                    for line in f:
                        line = line.strip()
                        if line and not line.startswith("#"):
                            parts = line.split("==")
                            if len(parts) == 2:
                                name, version = parts
                                dep = Dependency(
                                    analysisId=analysis_id,
                                    name=name,
                                    ecosystem="pip",
                                    currentVersion=version,
                                    latestVersion=version,
                                    daysBehind=0,
                                    cveCount=0,
                                    highSeverityCve=0,
                                    riskLevel=RiskLevel.LOW,
                                )
                                session.add(dep)
                
                session.commit()
            except Exception as e:
                print(f"Error analyzing requirements.txt: {e}")
    
    finally:
        session.close()

def cleanup_repo(repo_path: str):
    """Clean up cloned repository"""
    import shutil
    try:
        if os.path.exists(repo_path):
            shutil.rmtree(repo_path)
    except Exception as e:
        print(f"Failed to cleanup {repo_path}: {e}")

def publish_progress(analysis_id: str, status: str, progress: int, message: str):
    """Publish progress to Redis"""
    data = json.dumps({
        "status": status,
        "progress": progress,
        "message": message,
    })
    
    redis_client.publish(f"analysis:{analysis_id}", data)

if __name__ == "__main__":
    start_worker()