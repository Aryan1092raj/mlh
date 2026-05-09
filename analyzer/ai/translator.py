import os
import json
from groq import Groq

client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))

RISK_CARD_SYSTEM_PROMPT = """
You are a senior engineering advisor writing risk assessments for both 
technical and non-technical stakeholders.

You will receive raw metrics about a code file. You must produce:
1. A plain-English risk summary (2-3 sentences, zero jargon, for a PM or CTO)
2. Estimated days to fix and refactor properly
3. Estimated revenue impact if this file causes a production outage
4. 2-3 prioritized recommendations

Rules:
- Never use words like: cyclomatic complexity, coupling, refactor, codebase
- Use business language: "handles all login requests", "processes payments", 
  "has never been tested", "only one person understands this code"
- Revenue estimates should be ranges, not single numbers
- Be specific about what breaks if this file fails
- Output ONLY valid JSON, no markdown, no explanation
"""

def generate_risk_card(file_analysis) -> dict:
    """Generate a risk card for a single file using Groq"""
    
    user_prompt = f"""
File: {file_analysis.filePath}
Language: {file_analysis.language or 'Unknown'}
Lines of code: {file_analysis.linesOfCode}
Complexity score: {file_analysis.cyclomaticComplexity}/20 (higher = harder to understand)
Has tests: {file_analysis.hasTests}
Test coverage: {int(file_analysis.testCoverage * 100) if file_analysis.testCoverage else 'N/A'}%
Days since last change: {file_analysis.daysSinceModified}
Number of engineers who've ever touched this: {file_analysis.uniqueAuthors}
Primary author still active: {file_analysis.primaryAuthorActive}
Files that depend on this: {file_analysis.importedByCount}
Is this an auth/login related file: {file_analysis.isAuthRelated}
Is this payment related: {file_analysis.isPaymentRelated}
Is this an entry point (route/main): {file_analysis.isEntryPoint}
Commits in last 90 days: {file_analysis.commitCount90d}
Overall risk score: {file_analysis.riskScore}/100

Return JSON with this exact shape:
{{
  "businessRiskSummary": "string",
  "estimatedFixDays": number,
  "estimatedRevenueLoss": "string like '$20,000 – $60,000'",
  "recommendations": [
    {{ "priority": 1, "action": "string", "effort": "Low|Medium|High" }}
  ]
}}
"""
    
    try:
        response = client.chat.completions.create(
            model="mixtral-8x7b-32768",
            messages=[
                {"role": "system", "content": RISK_CARD_SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=1000,
            response_format={"type": "json_object"}
        )
        
        result = response.choices[0].message.content
        
        # Parse JSON
        return json.loads(result)
    
    except Exception as e:
        print(f"Error generating risk card: {e}")
        return {
            "businessRiskSummary": "Risk analysis in progress.",
            "estimatedFixDays": 1,
            "estimatedRevenueLoss": "$10,000 – $30,000",
            "recommendations": []
        }

def generate_executive_summary(top_risks: list) -> dict:
    """Generate executive summary for the report using Groq"""
    
    if not top_risks:
        return {
            "executiveSummary": "No significant risks identified.",
            "estimatedTotalDebt": "$0"
        }
    
    risk_summary = "\n\n".join([
        f"- {r.filePath}: {r.businessRiskSummary or 'High risk file'}"
        for r in top_risks[:10]
    ])
    
    system_prompt = """
You are writing a one-paragraph executive summary for a CTO or VP Engineering.
You will receive a list of the top critical risks in their codebase.
Write 3-4 sentences. Plain English. No jargon.
Lead with the single most dangerous risk. Close with a recommendation.
Also estimate total fix cost in the format "$X to $Y".
"""
    
    user_prompt = f"""
Top critical risks in this codebase:

{risk_summary}

Return JSON with this exact shape:
{{
  "executiveSummary": "string",
  "estimatedTotalDebt": "string like '$50,000 – $100,000'"
}}
"""
    
    try:
        response = client.chat.completions.create(
            model="mixtral-8x7b-32768",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            temperature=0.3,
            max_tokens=500,
            response_format={"type": "json_object"}
        )
        
        result = response.choices[0].message.content
        return json.loads(result)
    
    except Exception as e:
        print(f"Error generating executive summary: {e}")
        return {
            "executiveSummary": "Analysis complete. Please review the risk cards for details.",
            "estimatedTotalDebt": "$10,000 – $30,000"
        }