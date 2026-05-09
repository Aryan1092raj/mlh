from fastapi import APIRouter

router = APIRouter()

@router.get("/health")
async def health_check():
    return {"status": "healthy", "service": "codebase-risk-analyzer"}

@router.get("/")
async def root():
    return {"message": "Codebase Risk Analyzer API", "version": "1.0.0"}