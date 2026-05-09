def calculate_file_risk_score(metrics: dict) -> tuple:
    """
    Calculate risk score (0-100) for a file based on various metrics.
    Higher score = more risk.
    """
    
    # --- Component Scores (each 0-1, higher = more risk) ---
    
    # Complexity (30% weight)
    complexity_score = min(metrics.get("cyclomaticComplexity", 0) / 20.0, 1.0)
    
    # Test Coverage (25% weight)
    has_tests = metrics.get("hasTests", False)
    test_coverage = metrics.get("testCoverage")
    
    if has_tests and test_coverage is not None:
        coverage_score = 1.0 - test_coverage
    elif has_tests:
        coverage_score = 0.3  # has tests but no coverage data
    else:
        coverage_score = 1.0  # no tests at all
    
    # Bus Factor / Ownership (20% weight)
    unique_authors = metrics.get("uniqueAuthors", 0)
    
    if unique_authors == 1:
        ownership_score = 1.0
    elif unique_authors == 2:
        ownership_score = 0.7
    elif unique_authors <= 4:
        ownership_score = 0.4
    else:
        ownership_score = 0.1
    
    # Primary author inactive → amplify ownership risk
    if not metrics.get("primaryAuthorActive", True):
        ownership_score = min(ownership_score * 1.5, 1.0)
    
    # Staleness (15% weight)
    days_since_modified = metrics.get("daysSinceModified", 0)
    staleness_score = min(days_since_modified / 730.0, 1.0)  # > 2 years = max
    
    # Churn (10% weight)
    commit_count_90d = metrics.get("commitCount90d", 0)
    churn_score = min(commit_count_90d / 30.0, 1.0)
    
    # --- Weighted Base Score ---
    base_score = (
        complexity_score * 0.30 +
        coverage_score * 0.25 +
        ownership_score * 0.20 +
        staleness_score * 0.15 +
        churn_score * 0.10
    )
    
    # --- Criticality Multipliers ---
    multiplier = 1.0
    
    if metrics.get("isAuthRelated", False):
        multiplier *= 1.4
    
    if metrics.get("isPaymentRelated", False):
        multiplier *= 1.5
    
    if metrics.get("isEntryPoint", False):
        multiplier *= 1.2
    
    if metrics.get("importedByCount", 0) > 10:
        multiplier *= 1.3
    
    final_score = min(base_score * multiplier * 100, 100.0)
    
    breakdown = {
        "complexity": round(complexity_score, 3),
        "coverage": round(coverage_score, 3),
        "ownership": round(ownership_score, 3),
        "staleness": round(staleness_score, 3),
        "churn": round(churn_score, 3),
        "multiplier": round(multiplier, 3),
    }
    
    return round(final_score, 2), breakdown

def get_risk_level(score: float) -> str:
    """Convert score to risk level"""
    if score >= 75:
        return "CRITICAL"
    elif score >= 50:
        return "HIGH"
    elif score >= 25:
        return "MEDIUM"
    else:
        return "LOW"