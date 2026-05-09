import os
import re

def analyze_imports(file_path: str) -> dict:
    """Analyze imports/dependencies for a file"""
    result = {
        "importCount": 0,
        "importedByCount": 0,
    }
    
    if not os.path.exists(file_path):
        return result
    
    try:
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
        
        ext = os.path.splitext(file_path)[1].lower()
        
        if ext in [".js", ".jsx", ".ts", ".tsx"]:
            # JavaScript/TypeScript imports
            imports = re.findall(r"import\s+(?:.*?)\s+from\s+['\"]([^'\"]+)['\"]", content)
            requires = re.findall(r"require\s*\(\s*['\"]([^'\"]+)['\"]\s*\)", content)
            
            result["importCount"] = len(imports) + len(requires)
        
        elif ext == ".py":
            # Python imports
            imports = re.findall(r"^(?:from\s+(\S+)\s+import|import\s+(\S+))", content, re.MULTILINE)
            result["importCount"] = sum(1 for i in imports if i[0] or i[1])
        
        elif ext == ".go":
            # Go imports
            imports = re.findall(r'"([^"]+)"', content)
            result["importCount"] = len([i for i in imports if not i.startswith(".")])
        
        elif ext == ".java":
            # Java imports
            imports = re.findall(r"import\s+([\w.]+)", content)
            result["importCount"] = len(imports)
    
    except Exception as e:
        print(f"Error analyzing imports for {file_path}: {e}")
    
    return result

def get_imported_by_count(repo_path: str, file_path: str) -> int:
    """Count how many other files import this file"""
    count = 0
    
    ext = os.path.splitext(file_path)[1].lower()
    base_name = os.path.splitext(os.path.basename(file_path))[0]
    
    try:
        for root, dirs, files in os.walk(repo_path):
            # Skip certain directories
            if any(skip in root for skip in [".git", "node_modules", "__pycache__"]):
                continue
            
            for filename in files:
                if not filename.endswith(ext):
                    continue
                
                file_full = os.path.join(root, filename)
                
                try:
                    with open(file_full, "r", encoding="utf-8", errors="ignore") as f:
                        content = f.read()
                    
                    if ext in [".js", ".jsx", ".ts", ".tsx"]:
                        if base_name in content:
                            count += 1
                    
                    elif ext == ".py":
                        if f"import {base_name}" in content or f"from {base_name}" in content:
                            count += 1
                
                except:
                    pass
    
    except Exception as e:
        print(f"Error counting imported by: {e}")
    
    return count