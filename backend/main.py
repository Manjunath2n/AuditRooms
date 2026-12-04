"""
AuditRooms Backend API
FastAPI application for automated web auditing with horror-themed results.
"""

import asyncio
from datetime import datetime
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator
from typing import Optional
import re
import httpx

from scanner import run_audit, validate_url


# ============================================================================
# Pydantic Models
# ============================================================================

class AuditRequest(BaseModel):
    """Request model for audit endpoint."""
    url: str
    preset: Optional[str] = None
    
    @field_validator('url')
    @classmethod
    def validate_url(cls, v):
        """Validate URL format and scheme."""
        if not v or not v.strip():
            raise ValueError('URL cannot be empty')
        
        v = v.strip()
        is_valid, error = validate_url(v)
        if not is_valid:
            raise ValueError(error)
        
        return v


class AuditResponse(BaseModel):
    """Response model with dungeon blueprint."""
    success: bool
    url: str
    dungeon_blueprint: dict
    error: Optional[str] = None


# ============================================================================
# FastAPI Application
# ============================================================================

app = FastAPI(
    title="AuditRooms API",
    description="Automated web auditing with horror-themed 3D visualization",
    version="1.0.0"
)

# Configure CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://audit-rooms-mu.vercel.app", "http://localhost:3000", "*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================================
# Preset URLs
# ============================================================================

PRESET_URLS = {
    "clean_sanctuary": "https://example.com",  # Clean test site
    "cursed_mansion": "https://testssl.com",  # Site with known issues
    "custom": None
}


# ============================================================================
# API Endpoints
# ============================================================================

@app.get("/")
async def root():
    """Health check endpoint."""
    return {
        "service": "AuditRooms Backend",
        "version": "1.0.0",
        "status": "operational",
        "endpoints": {
            "audit": "/api/audit",
            "health": "/"
        }
    }


@app.get("/health")
async def health_check():
    """Health check for monitoring."""
    return {"status": "healthy"}


@app.post("/api/audit", response_model=AuditResponse)
async def audit(request: AuditRequest, background_tasks: BackgroundTasks):
    """
    Perform automated security, accessibility, and performance audit.
    
    - **url**: Target URL to audit (http/https only)
    - **preset**: Optional preset name (clean_sanctuary, cursed_mansion)
    
    Returns dungeon blueprint with 4 rooms representing each audit category.
    """
    try:
        url = request.url
        preset = request.preset
        
        # Handle preset URLs
        if preset and preset in PRESET_URLS:
            if PRESET_URLS[preset]:
                url = PRESET_URLS[preset]
        
        # Validate URL again with preset resolution
        is_valid, error = validate_url(url)
        if not is_valid:
            raise HTTPException(status_code=400, detail=error)
        
        # Run audit with 15 second timeout
        try:
            dungeon_blueprint = await asyncio.wait_for(
                run_audit(url),
                timeout=60.0  # Total timeout
            )
            
            return AuditResponse(
                success=True,
                url=url,
                dungeon_blueprint=dungeon_blueprint.__dict__
            )
            
        except asyncio.TimeoutError:
            raise HTTPException(
                status_code=504,
                detail="Audit timed out after 60 seconds. Please try a simpler site or break down the audit into smaller parts."
            )
            
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Audit failed: {str(e)}. Please check the URL and try again."
        )


@app.get("/api/presets")
async def get_presets():
    """Get available preset URLs."""
    return {
        "presets": {
            "clean_sanctuary": {
                "url": PRESET_URLS["clean_sanctuary"],
                "description": "A clean test site with good security practices"
            },
            "cursed_mansion": {
                "url": PRESET_URLS["cursed_mansion"],
                "description": "A site with known security and performance issues"
            }
        }
    }


# ============================================================================
# Main Entry Point
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)