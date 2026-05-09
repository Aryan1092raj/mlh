import os
import git
import tempfile

def clone_repo(full_name: str, analysis_id: str) -> str:
    """Clone a GitHub repository"""
    repo_url = f"https://github.com/{full_name}.git"
    
    # Create temp directory for cloning
    clone_base = os.getenv("REPOS_CLONE_PATH", "/tmp/repos")
    os.makedirs(clone_base, exist_ok=True)
    
    clone_path = os.path.join(clone_base, analysis_id)
    
    # Clone with limited depth for performance
    try:
        repo = git.Repo.clone_from(
            repo_url,
            clone_path,
            depth=50,
            filter=["blob:none"],  # Shallow clone
        )
        return clone_path
    except git.GitCommandError as e:
        print(f"Failed to clone {full_name}: {e}")
        # Try without depth limit as fallback
        clone_path = os.path.join(clone_base, f"{analysis_id}_full")
        repo = git.Repo.clone_from(repo_url, clone_path)
        return clone_path

def get_commit_info(repo_path: str) -> tuple:
    """Get the latest commit SHA and message"""
    try:
        repo = git.Repo(repo_path)
        head = repo.head
        commit = head.commit
        
        sha = commit.hexsha
        message = commit.message.strip() if commit.message else None
        
        return sha, message
    except Exception as e:
        print(f"Failed to get commit info: {e}")
        return "unknown", None

def get_repo_info(full_name: str) -> dict:
    """Get repository metadata"""
    # Would use GitHub API to get repo metadata
    return {
        "fullName": full_name,
        "name": full_name.split("/")[-1],
    }