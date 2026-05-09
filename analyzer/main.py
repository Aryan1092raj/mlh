from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

from worker import start_worker
from routers import health

app = FastAPI(
    title="Codebase Risk Analyzer",
    description="Analyzes GitHub repositories for code risk",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)

@app.on_event("startup")
async def startup_event():
    # Start the background worker
    start_worker()

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)