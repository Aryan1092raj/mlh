import os
import re

def find_test_file(file_path: str, repo_path: str) -> dict:
    """Find associated test file for a source file"""
    result = {
        "hasTests": False,
        "testFilePath": None,
        "coverage": None,
    }
    
    dir_name = os.path.dirname(file_path)
    base_name = os.path.splitext(os.path.basename(file_path))[0]
    
    # Common test file patterns
    test_patterns = {
        ".js": [f"test/{base_name}.test.js", f"test/{base_name}.spec.js", f"{base_name}.test.js", f"{base_name}.spec.js"],
        ".jsx": [f"test/{base_name}.test.jsx", f"test/{base_name}.spec.jsx", f"{base_name}.test.jsx"],
        ".ts": [f"test/{base_name}.test.ts", f"test/{base_name}.spec.ts", f"{base_name}.test.ts", f"__tests__/{base_name}.ts"],
        ".tsx": [f"test/{base_name}.test.tsx", f"test/{base_name}.spec.tsx", f"{base_name}.test.tsx"],
        ".py": [f"test_{base_name}.py", f"{base_name}_test.py", f"tests/test_{base_name}.py"],
        ".go": [f"{base_name}_test.go"],
        ".java": [f"{base_name}Test.java", f"Test{base_name}.java"],
    }
    
    ext = os.path.splitext(file_path)[1]
    patterns = test_patterns.get(ext, [])
    
    # Search in same directory
    for pattern in patterns:
        test_path = os.path.join(dir_name, pattern)
        if os.path.exists(os.path.join(repo_path, test_path)):
            result["hasTests"] = True
            result["testFilePath"] = pattern
            return result
    
    # Search in test/ or __tests__/ directories
    test_dirs = ["test", "tests", "__tests__", "spec"]
    
    for test_dir in test_dirs:
        for pattern in patterns:
            test_path = os.path.join(test_dir, pattern)
            if os.path.exists(os.path.join(repo_path, test_path)):
                result["hasTests"] = True
                result["testFilePath"] = test_path
                return result
    
    # Check for test configuration files
    coverage_files = [
        "coverage/coverage-summary.json",
        "coverage/lcov.info",
        ".coverage",
    ]
    
    for cov_file in coverage_files:
        cov_path = os.path.join(repo_path, cov_file)
        if os.path.exists(cov_path):
            result["coverage"] = estimate_coverage(cov_path, base_name)
            break
    
    return result

def estimate_coverage(coverage_file: str, target_file: str) -> float:
    """Estimate test coverage from coverage file"""
    try:
        if coverage_file.endswith(".json"):
            import json
            with open(coverage_file) as f:
                data = json.load(f)
                
                # Try to find coverage for specific file
                for key in data:
                    if target_file in key or key.endswith(target_file):
                        coverage = data[key]
                        if "lines" in coverage:
                            return coverage["lines"]["pct"] / 100
        
        elif coverage_file.endswith(".info") or coverage_file == "lcov.info":
            # Parse lcov format
            with open(coverage_file) as f:
                for line in f:
                    if line.startswith("SF:") and target_file in line:
                        # Found file, look for LH (lines hit) and LF (lines found)
                        lh = 0
                        lf = 0
                        for l in f:
                            if l.startswith("LH:"):
                                lh = int(l.split(":")[1])
                            elif l.startswith("LF:"):
                                lf = int(l.split(":")[1])
                            elif l.startswith("end_of_record"):
                                break
                        
                        if lf > 0:
                            return lh / lf
    
    except Exception as e:
        print(f"Error reading coverage: {e}")
    
    return None