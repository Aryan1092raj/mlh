import os
import git
from datetime import datetime, timedelta

def get_file_git_metrics(repo_path: str, file_path: str) -> dict:
    """Get git metrics for a specific file"""
    result = {
        "daysSinceModified": 0,
        "commitCount90d": 0,
        "uniqueAuthors": 0,
        "primaryAuthor": None,
        "primaryAuthorActive": True,
        "lastModifiedDate": datetime.now(),
    }
    
    if not os.path.exists(repo_path):
        return result
    
    full_path = os.path.join(repo_path, file_path)
    
    if not os.path.exists(full_path):
        # File might not exist in this commit
        return result
    
    try:
        repo = git.Repo(repo_path)
        
        # Get file's commit history
        commits = list(repo.iter_commits("--all", paths=file_path, max_count=200))
        
        if not commits:
            return result
        
        # Days since last modified
        last_commit = commits[0]
        result["lastModifiedDate"] = datetime.fromtimestamp(last_commit.committed_date)
        result["daysSinceModified"] = (datetime.now() - result["lastModifiedDate"]).days
        
        # Commit count in last 90 days
        cutoff = datetime.now() - timedelta(days=90)
        result["commitCount90d"] = sum(
            1 for c in commits 
            if datetime.fromtimestamp(c.committed_date) > cutoff
        )
        
        # Unique authors
        authors = set()
        for commit in commits:
            authors.add(commit.author.email)
        
        result["uniqueAuthors"] = len(authors)
        
        # Primary author (most commits)
        from collections import Counter
        author_counts = Counter(c.author.email for c in commits)
        
        if author_counts:
            primary_email = author_counts.most_common(1)[0][0]
            
            # Find author name
            for commit in commits:
                if commit.author.email == primary_email:
                    result["primaryAuthor"] = commit.author.name
                    break
            
            # Check if primary author is active (has commits in last 6 months)
            six_months_ago = datetime.now() - timedelta(days=180)
            result["primaryAuthorActive"] = any(
                datetime.fromtimestamp(c.committed_date) > six_months_ago
                for c in commits
                if c.author.email == primary_email
            )
    
    except Exception as e:
        print(f"Error getting git metrics for {file_path}: {e}")
    
    return result