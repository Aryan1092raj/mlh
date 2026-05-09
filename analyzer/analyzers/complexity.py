import os
import subprocess

def analyze_file_complexity(file_path: str) -> dict:
    """Analyze cyclomatic complexity of a file using lizard"""
    result = {
        "linesOfCode": 0,
        "cyclomaticComplexity": 0,
        "maxFunctionComplexity": 0,
        "functionCount": 0,
    }
    
    if not os.path.exists(file_path):
        return result
    
    try:
        # Count lines of code
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            lines = f.readlines()
            result["linesOfCode"] = len([l for l in lines if l.strip() and not l.strip().startswith("//")])
        
        # Use lizard for complexity analysis
        proc = subprocess.run(
            ["lizard", file_path, "--json"],
            capture_output=True,
            text=True,
            timeout=30,
        )
        
        if proc.returncode == 0 and proc.stdout:
            import json
            try:
                data = json.loads(proc.stdout)
                
                if isinstance(data, list) and len(data) > 0:
                    file_data = data[0]
                    
                    result["functionCount"] = len(file_data.get("functions", []))
                    
                    complexities = [f.get("cyclomaticComplexity", 0) for f in file_data.get("functions", [])]
                    
                    if complexities:
                        result["cyclomaticComplexity"] = sum(complexities) / len(complexities)
                        result["maxFunctionComplexity"] = max(complexities)
                    
            except (json.JSONDecodeError, KeyError, IndexError):
                pass
    
    except FileNotFoundError:
        # Lizard not installed, try radon for Python files
        if file_path.endswith(".py"):
            return analyze_python_complexity(file_path)
    except subprocess.TimeoutExpired:
        print(f"Timeout analyzing {file_path}")
    except Exception as e:
        print(f"Error analyzing {file_path}: {e}")
    
    return result

def analyze_python_complexity(file_path: str) -> dict:
    """Analyze Python complexity using radon"""
    result = {
        "linesOfCode": 0,
        "cyclomaticComplexity": 0,
        "maxFunctionComplexity": 0,
        "functionCount": 0,
    }
    
    try:
        import radon.cli as radon_cli
        
        # Use radon to analyze
        from radon.visitors import ComplexityVisitor
        from radon.raw import from_code
        
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            code = f.read()
        
        # Get raw metrics
        try:
            raw = from_code(code)
            result["linesOfCode"] = raw.loc
        except:
            pass
        
        # Get complexity
        try:
            visitor = ComplexityVisitor()
            visitor.visit(code)
            result["functionCount"] = len(visitor.functions)
            
            if visitor.functions:
                complexities = [f.complexity for f in visitor.functions]
                result["cyclomaticComplexity"] = sum(complexities) / len(complexities)
                result["maxFunctionComplexity"] = max(complexities)
        except:
            pass
    
    except Exception as e:
        print(f"Error in Python complexity analysis: {e}")
    
    return result