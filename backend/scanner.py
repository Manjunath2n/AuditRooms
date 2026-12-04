"""
AuditRooms Scanner Module
Implements 4 async audit functions for website security, accessibility, and performance.
"""

import asyncio
import time
import ssl
import socket
from typing import Any
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from urllib.parse import urljoin, urlparse
import re

import certifi
import httpx
from bs4 import BeautifulSoup


# ============================================================================
# Data Models
# ============================================================================

@dataclass
class CodeFix:
    """Code fix recommendation with exact copy-paste instructions."""
    title: str
    description: str
    code: str
    file: str = "config/headers.conf"
    priority: str = "medium"


@dataclass
class ErrorDetail:
    """Detailed error information with severity level."""
    severity: str  # critical, high, medium, low
    message: str
    element: str
    context: str
    code_fix: CodeFix


@dataclass
class Room:
    """Dungeon room representing one audit category."""
    name: str
    description: str
    pass_status: str  # "passed" or "failed"
    severity_score: int = 0
    monster_count: int = 0
    monsters: list = field(default_factory=list)
    errors: list = field(default_factory=list)
    keys_collected: list = field(default_factory=list)


@dataclass
class DungeonBlueprint:
    """Complete dungeon blueprint from all audits."""
    audit_url: str
    timestamp: str
    rooms: list[Room]
    overall_statistics: dict


# ============================================================================
# Monster Definitions
# ============================================================================

MONSTER_TYPES = {
    "security": {
        "appearance": "shadowy with glowing red eyes",
        "names": [
            "ShadowStalker", "DataGhoul", "CryptoWraith", "PrivilegePhantom",
            "TokenTerror", "SecretSpecter", "CredentialCorpse", "KeyKraken"
        ]
    },
    "broken_links": {
        "appearance": "fragmented with cracked body",
        "names": [
            "BrokenBanshee", "404Ghost", "LinkLich", "MissingMonster",
            "BrokenWraith", "DeadEndSpecter", "NullNecromancer", "VoidVampire"
        ]
    },
    "wcag": {
        "appearance": "multi-eyed with wrong-positioned eyes",
        "names": [
            "BlindBogeyman", "AltAbyss", "LabelLurker", "FocusFright",
            "AriaApparition", "SemanticsShade", "ColorChimera", "ContrastCrab"
        ]
    },
    "performance": {
        "appearance": "glitchy with lag effects",
        "names": [
            "LatencyLurker", "SlowSpecter", "BufferBanshee", "RenderRevenant",
            "TTFBTerror", "PayloadPhantom", "CompressCryptid", "FrameFright"
        ]
    }
}


def generate_monster_name(monster_type: str, failure_count: int) -> str:
    """Generate unique monster names based on failure types."""
    type_data = MONSTER_TYPES[monster_type]
    base_names = type_data["names"]
    if failure_count <= len(base_names):
        return base_names[failure_count - 1]
    return f"{base_names[0]}#{failure_count}"


# ============================================================================
# URL Validation
# ============================================================================

def validate_url(url: str) -> tuple[bool, str]:
    """Validate URL format and scheme."""
    if not url or not url.strip():
        return False, "URL cannot be empty"
    
    url = url.strip()
    
    # Check scheme first (before format validation)
    parsed = urlparse(url)
    if parsed.scheme and parsed.scheme not in ['http', 'https']:
        return False, "Only http and https schemes are allowed"
    
    # Check if it's a valid URL format
    url_pattern = re.compile(
        r'^https?://'  # http:// or https://
        r'(?:(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+(?:[A-Z]{2,6}\.?|[A-Z0-9-]{2,}\.?)|'  # domain
        r'localhost|'  # localhost
        r'\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})'  # IP address
        r'(?::\d+)?'  # optional port
        r'(?:/?|[/?]\S+)$', re.IGNORECASE)
    
    if not url_pattern.match(url):
        return False, "Invalid URL format"
    
    return True, ""


# ============================================================================
# Security Headers Audit
# ============================================================================

async def check_security_headers(client: httpx.AsyncClient, url: str) -> Room:
    """Audit security headers, TLS, cookies, CORS, and exposed configuration files."""
    room = Room(
        name="Security Headers",
        description="The Security Chamber - Protects against attacks and data exposure",
        pass_status="passed",
        severity_score=0
    )
    
    errors = []
    
    try:
        # Fetch the page with redirects followed
        response = await client.get(url, timeout=15.0)
        headers = response.headers
        
        # Check HTTPS
        if not url.startswith('https://'):
            error = ErrorDetail(
                severity="critical",
                message="Site is not served over HTTPS",
                element="URL Protocol",
                context=f"Current URL: {url}",
                code_fix=CodeFix(
                    title="Enable HTTPS",
                    description="Redirect all HTTP traffic to HTTPS using server configuration",
                    code="server {\n    listen 80;\n    server_name yourdomain.com;\n    return 301 https://$host$request_uri;\n}",
                    priority="critical"
                )
            )
            errors.append(error)
            room.severity_score += 40
        
        # TLS Certificate Verification for HTTPS URLs
        if url.startswith('https://'):
            parsed = urlparse(url)
            hostname = parsed.hostname
            port = parsed.port or 443
            
            try:
                context = ssl.create_default_context(cafile=certifi.where())
                with socket.create_connection((hostname, port), timeout=10) as sock:
                    with context.wrap_socket(sock, server_hostname=hostname) as ssock:
                        cert = ssock.getpeercert()
                        
                        # Check certificate expiration
                        not_after = cert.get('notAfter')
                        if not_after:
                            expiry_date = datetime.strptime(not_after, '%b %d %H:%M:%S %Y %Z')
                            days_until_expiry = (expiry_date - datetime.utcnow()).days
                            
                            if days_until_expiry < 0:
                                error = ErrorDetail(
                                    severity="critical",
                                    message=f"TLS certificate expired {abs(days_until_expiry)} days ago",
                                    element="TLS Certificate",
                                    context=f"Certificate expired on {not_after}",
                                    code_fix=CodeFix(
                                        title="Renew TLS Certificate",
                                        description="Renew the TLS certificate immediately",
                                        code="# Let's Encrypt renewal:\ncertbot renew\n# Or manually renew from your CA",
                                        priority="critical"
                                    )
                                )
                                errors.append(error)
                                room.severity_score += 50
                            elif days_until_expiry < 30:
                                error = ErrorDetail(
                                    severity="high",
                                    message=f"TLS certificate expires in {days_until_expiry} days",
                                    element="TLS Certificate",
                                    context=f"Certificate expires on {not_after}",
                                    code_fix=CodeFix(
                                        title="Renew TLS Certificate Soon",
                                        description="Renew the TLS certificate before expiration",
                                        code="# Let's Encrypt renewal:\ncertbot renew\n# Set up auto-renewal",
                                        priority="high"
                                    )
                                )
                                errors.append(error)
                                room.severity_score += 20
                        
                        # Check TLS version
                        tls_version = ssock.version()
                        if tls_version in ['TLSv1', 'TLSv1.1', 'SSLv2', 'SSLv3']:
                            error = ErrorDetail(
                                severity="high",
                                message=f"Outdated TLS version: {tls_version}",
                                element="TLS Version",
                                context="TLS 1.2 or higher is required",
                                code_fix=CodeFix(
                                    title="Upgrade TLS Version",
                                    description="Configure server to use TLS 1.2 or higher",
                                    code="# Nginx:\nssl_protocols TLSv1.2 TLSv1.3;\n# Apache:\nSSLProtocol -all +TLSv1.2 +TLSv1.3",
                                    priority="high"
                                )
                            )
                            errors.append(error)
                            room.severity_score += 25
                            
            except ssl.SSLCertVerificationError as e:
                error = ErrorDetail(
                    severity="critical",
                    message=f"TLS certificate verification failed: {str(e)}",
                    element="TLS Certificate",
                    context="Invalid, self-signed, or untrusted certificate",
                    code_fix=CodeFix(
                        title="Fix TLS Certificate",
                        description="Install a valid certificate from a trusted CA",
                        code="# Let's Encrypt (free):\ncertbot --nginx -d yourdomain.com\n# Or purchase from a trusted CA",
                        priority="critical"
                    )
                )
                errors.append(error)
                room.severity_score += 50
            except (socket.timeout, socket.gaierror, OSError):
                pass  # Network issues, skip TLS check
        
        # Check HSTS header
        hsts_header = headers.get('strict-transport-security', '')
        if not hsts_header:
            error = ErrorDetail(
                severity="high",
                message="Missing HSTS header",
                element="Header: Strict-Transport-Security",
                context="HTTP Strict Transport Security not enforced",
                code_fix=CodeFix(
                    title="Add HSTS Header",
                    description="Configure server to send Strict-Transport-Security header",
                    code="AddHeader Strict-Transport-Security \"max-age=31536000; includeSubDomains\" always;",
                    priority="high"
                )
            )
            errors.append(error)
            room.severity_score += 20
        else:
            # Check max-age value
            max_age_match = re.search(r'max-age=(\d+)', hsts_header)
            if max_age_match:
                max_age = int(max_age_match.group(1))
                if max_age < 15552000:  # 180 days
                    error = ErrorDetail(
                        severity="medium",
                        message=f"HSTS max-age too short: {max_age} seconds (< 180 days)",
                        element="Header: Strict-Transport-Security",
                        context="HSTS should have max-age of at least 15552000 seconds",
                        code_fix=CodeFix(
                            title="Increase HSTS max-age",
                            description="Set HSTS max-age to at least 180 days",
                            code="AddHeader Strict-Transport-Security \"max-age=31536000; includeSubDomains\" always;",
                            priority="medium"
                        )
                    )
                    errors.append(error)
                    room.severity_score += 10
        
        # Check CSP header
        csp_header = headers.get('content-security-policy', '')
        if not csp_header:
            error = ErrorDetail(
                severity="high",
                message="Missing Content Security Policy header",
                element="Header: Content-Security-Policy",
                context="No CSP configured - vulnerable to XSS attacks",
                code_fix=CodeFix(
                    title="Add Content Security Policy",
                    description="Configure CSP header to restrict resource loading",
                    code="AddHeader Content-Security-Policy \"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'\"",
                    priority="high"
                )
            )
            errors.append(error)
            room.severity_score += 20
        else:
            # Check for unsafe-eval
            if 'unsafe-eval' in csp_header:
                error = ErrorDetail(
                    severity="medium",
                    message="CSP allows 'unsafe-eval' which weakens XSS protection",
                    element="Header: Content-Security-Policy",
                    context="unsafe-eval allows eval() and similar functions",
                    code_fix=CodeFix(
                        title="Remove unsafe-eval from CSP",
                        description="Remove 'unsafe-eval' from script-src directive",
                        code="# Replace:\nscript-src 'self' 'unsafe-eval'\n# With:\nscript-src 'self'",
                        priority="medium"
                    )
                )
                errors.append(error)
                room.severity_score += 10
        
        # Check Clickjacking Protection: X-Frame-Options OR CSP frame-ancestors
        has_xfo = 'x-frame-options' in headers
        has_frame_ancestors = csp_header and 'frame-ancestors' in csp_header
        
        if not has_xfo and not has_frame_ancestors:
            error = ErrorDetail(
                severity="medium",
                message="Missing clickjacking protection (X-Frame-Options or CSP frame-ancestors)",
                element="Header: X-Frame-Options / CSP",
                context="Clickjacking protection not enabled",
                code_fix=CodeFix(
                    title="Add Clickjacking Protection",
                    description="Add X-Frame-Options or CSP frame-ancestors",
                    code="# Option 1: X-Frame-Options\nAddHeader X-Frame-Options \"SAMEORIGIN\"\n# Option 2: CSP frame-ancestors\nContent-Security-Policy: frame-ancestors 'self'",
                    priority="medium"
                )
            )
            errors.append(error)
            room.severity_score += 10
        
        # Check X-Content-Type-Options header
        xcto = headers.get('x-content-type-options', '').lower()
        if 'nosniff' not in xcto:
            error = ErrorDetail(
                severity="medium",
                message="Missing X-Content-Type-Options: nosniff header",
                element="Header: X-Content-Type-Options",
                context="MIME-type sniffing protection not enabled",
                code_fix=CodeFix(
                    title="Add X-Content-Type-Options Header",
                    description="Prevent MIME-type sniffing",
                    code="AddHeader X-Content-Type-Options \"nosniff\"",
                    priority="medium"
                )
            )
            errors.append(error)
            room.severity_score += 10
        
        # Check Set-Cookie headers for Secure and HttpOnly
        set_cookies = response.headers.get_list('set-cookie')
        if set_cookies:
            for cookie_header in set_cookies:
                cookie_lower = cookie_header.lower()
                cookie_name = cookie_header.split('=')[0] if '=' in cookie_header else 'unknown'
                
                if url.startswith('https://') and 'secure' not in cookie_lower:
                    error = ErrorDetail(
                        severity="high",
                        message=f"Cookie '{cookie_name}' missing Secure flag on HTTPS",
                        element=f"Set-Cookie: {cookie_name}",
                        context="Cookies over HTTPS must have Secure flag",
                        code_fix=CodeFix(
                            title="Add Secure Flag to Cookies",
                            description="Set the Secure flag on all cookies over HTTPS",
                            code=f"Set-Cookie: {cookie_name}=value; Secure; HttpOnly; SameSite=Strict",
                            priority="high"
                        )
                    )
                    errors.append(error)
                    room.severity_score += 15
                
                if 'httponly' not in cookie_lower:
                    error = ErrorDetail(
                        severity="medium",
                        message=f"Cookie '{cookie_name}' missing HttpOnly flag",
                        element=f"Set-Cookie: {cookie_name}",
                        context="HttpOnly protects cookies from JavaScript access",
                        code_fix=CodeFix(
                            title="Add HttpOnly Flag to Cookies",
                            description="Set the HttpOnly flag on session cookies",
                            code=f"Set-Cookie: {cookie_name}=value; HttpOnly; SameSite=Strict",
                            priority="medium"
                        )
                    )
                    errors.append(error)
                    room.severity_score += 10
        
        # CORS probe: check for reflected origin with credentials
        try:
            cors_response = await client.get(
                url, 
                timeout=5.0,
                headers={'Origin': 'https://untrusted-audit-check.example'}
            )
            acao = cors_response.headers.get('access-control-allow-origin', '')
            acac = cors_response.headers.get('access-control-allow-credentials', '').lower()
            
            if 'untrusted-audit-check.example' in acao and acac == 'true':
                error = ErrorDetail(
                    severity="critical",
                    message="CORS misconfiguration: untrusted origin reflected with credentials",
                    element="Header: Access-Control-Allow-Origin",
                    context="Server reflects arbitrary origins with credentials enabled",
                    code_fix=CodeFix(
                        title="Fix CORS Configuration",
                        description="Do not reflect arbitrary origins when credentials are allowed",
                        code="# Instead of reflecting any origin:\n# Access-Control-Allow-Origin: <requesting-origin>\n# Use a whitelist:\nallowed_origins = ['https://trusted1.com', 'https://trusted2.com']\nif origin in allowed_origins:\n    response.headers['Access-Control-Allow-Origin'] = origin",
                        priority="critical"
                    )
                )
                errors.append(error)
                room.severity_score += 40
        except httpx.RequestError:
            pass  # CORS check failed, skip
        
        # Check X-Powered-By header (version disclosure)
        x_powered_by = headers.get('x-powered-by', '')
        if x_powered_by:
            error = ErrorDetail(
                severity="low",
                message=f"Version disclosure via X-Powered-By: {x_powered_by}",
                element="Header: X-Powered-By",
                context="Revealing server technology aids attackers",
                code_fix=CodeFix(
                    title="Remove X-Powered-By Header",
                    description="Hide server version information",
                    code="# PHP:\nexpose_php = Off\n# Express.js:\napp.disable('x-powered-by');\n# Nginx:\nmore_clear_headers 'X-Powered-By';",
                    priority="low"
                )
            )
            errors.append(error)
            room.severity_score += 5
        
        # Check for exposed configuration files with real content detection
        config_files = {
            '/.env': ['=', 'PASSWORD', 'SECRET', 'API_KEY'],
            '/.git/config': ['[core]', '[remote'],
            '/config.php': ['<?php', '$'],
            '/.htaccess': ['RewriteEngine', 'DirectoryIndex']
        }
        
        for config_path, markers in config_files.items():
            try:
                config_url = urljoin(url, config_path)
                config_response = await client.get(config_url, timeout=5.0, follow_redirects=False)
                
                if config_response.status_code == 200:
                    # Check if response contains actual config markers
                    response_text = config_response.text[:5000]  # First 5KB
                    has_real_content = any(marker in response_text for marker in markers)
                    
                    if has_real_content:
                        error = ErrorDetail(
                            severity="critical",
                            message=f"Exposed configuration file detected: {config_path}",
                            element=f"File: {config_path}",
                            context=f"Accessible at: {config_url}",
                            code_fix=CodeFix(
                                title=f"Secure Configuration File: {config_path}",
                                description="Remove public access to sensitive configuration files",
                                code=f"# Configure web server to block access to {config_path}\n# Apache:\n<Files \"{config_path.lstrip('/')}\">\n    Order allow,deny\n    Deny from all\n</Files>\n# Nginx:\nlocation ~ /{config_path.lstrip('/')}$ {{\n    deny all;\n}}",
                                priority="critical"
                            )
                        )
                        errors.append(error)
                        room.severity_score += 30
            except httpx.RequestError:
                pass  # File not accessible, good!
        
        # Check HTML for insecure forms and missing SRI
        try:
            soup = BeautifulSoup(response.text, 'html.parser')
            
            # Check for insecure form actions
            forms = soup.find_all('form')
            for form in forms[:10]:
                action = form.get('action', '')
                if action.startswith('http://'):
                    error = ErrorDetail(
                        severity="high",
                        message=f"Form submits to insecure HTTP URL: {action}",
                        element="<form action='...'>",
                        context="Forms should submit to HTTPS URLs",
                        code_fix=CodeFix(
                            title="Use HTTPS for Form Actions",
                            description="Change form action to HTTPS",
                            code=f"<form action=\"https://example.com/submit\" method=\"post\">",
                            priority="high"
                        )
                    )
                    errors.append(error)
                    room.severity_score += 15
            
            # Check for external scripts missing integrity (SRI)
            scripts = soup.find_all('script', src=True)
            missing_sri_count = 0
            for script in scripts[:20]:
                src = script.get('src', '')
                integrity = script.get('integrity', '')
                
                # Check if external script
                if src.startswith('http') and not src.startswith(url):
                    if not integrity:
                        missing_sri_count += 1
                        if missing_sri_count <= 3:  # Report first 3
                            error = ErrorDetail(
                                severity="medium",
                                message=f"External script missing integrity (SRI): {src[:100]}",
                                element="<script src='...'>",
                                context="External scripts should have SRI for integrity verification",
                                code_fix=CodeFix(
                                    title="Add Subresource Integrity (SRI)",
                                    description="Add integrity attribute to external scripts",
                                    code=f"<script src=\"{src}\" integrity=\"sha384-...\" crossorigin=\"anonymous\"></script>\n# Generate hash at: https://www.srihash.org/",
                                    priority="medium"
                                )
                            )
                            errors.append(error)
                            room.severity_score += 5
        except Exception:
            pass  # HTML parsing error, skip
        
        # Determine pass/fail based on severity threshold (>= 50 = failed)
        if room.severity_score >= 50:
            room.pass_status = "failed"
            room.monster_count = max(1, room.severity_score // 20)
            for i in range(room.monster_count):
                monster_name = generate_monster_name("security", i + 1)
                room.monsters.append({
                    "name": monster_name,
                    "appearance": MONSTER_TYPES["security"]["appearance"],
                    "severity": "critical" if i == 0 else "high"
                })
        
        room.errors = [
            {
                "severity": e.severity,
                "message": e.message,
                "element": e.element,
                "context": e.context,
                "code_fix": {
                    "title": e.code_fix.title,
                    "description": e.code_fix.description,
                    "code": e.code_fix.code,
                    "file": e.code_fix.file,
                    "priority": e.code_fix.priority
                }
            }
            for e in errors
        ]
        
    except asyncio.TimeoutError:
        room.pass_status = "failed"
        room.severity_score = 100
        room.monster_count = 3
        room.monsters = [{"name": "ConnectionCrawler", "appearance": "slow and sluggish", "severity": "high"}]
        room.errors = [{"severity": "high", "message": "Request timed out", "element": "Network", "context": "Connection timeout after 15s", "code_fix": {"title": "Check Network Connection", "description": "Verify target server is reachable", "code": "# Verify network connectivity", "file": "network", "priority": "high"}}]
    except httpx.TimeoutException as e:
        room.pass_status = "failed"
        room.severity_score = 80
        room.monster_count = 2
        room.monsters = [{"name": "SlowSpecter", "appearance": "glitchy with lag effects", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Timeout while connecting", "element": "Connection", "context": str(e), "code_fix": {"title": "Add Connection Timeout", "description": "Implement proper timeout handling", "code": "client = httpx.AsyncClient(timeout=15.0)", "file": "http_client", "priority": "medium"}}]
    except httpx.RequestError as e:
        room.pass_status = "failed"
        room.severity_score = 60
        room.monster_count = 2
        room.monsters = [{"name": "NetworkNecromancer", "appearance": "corrupted data form", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Network error occurred", "element": "HTTP Client", "context": str(e), "code_fix": {"title": "Handle Network Errors", "description": "Add proper exception handling for HTTP requests", "code": "try:\n    response = await client.get(url, timeout=15.0)\nexcept httpx.RequestError as e:\n    # Handle network errors\n    pass", "file": "error_handling", "priority": "medium"}}]
    
    return room


# ============================================================================
# Broken Links Audit
# ============================================================================

async def check_broken_links(client: httpx.AsyncClient, url: str) -> Room:
    """Crawl and check for broken links (up to 20 internal links)."""
    room = Room(
        name="Broken Links",
        description="The Link Labyrinth - Navigation pitfalls and broken paths",
        pass_status="passed",
        severity_score=0
    )
    
    found_links = []
    broken_links = []
    visited = set()
    max_links = 20
    
    try:
        # Initial page fetch
        response = await client.get(url, timeout=15.0)
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Extract internal links
        for link in soup.find_all('a', href=True):
            href = link['href']
            full_url = urljoin(url, href)
            parsed_full = urlparse(full_url)
            parsed_base = urlparse(url)
            
            # Only check internal links
            if parsed_full.netloc == parsed_base.netloc and full_url not in visited:
                visited.add(full_url)
                found_links.append(full_url)
                
                if len(visited) >= max_links:
                    break
        
        # Concurrently check each link
        async def check_link(link_url: str) -> dict:
            try:
                response = await client.get(link_url, timeout=10.0, follow_redirects=True)
                return {
                    "url": link_url,
                    "status": response.status_code,
                    "error": None,
                    "redirect_count": len(response.history)
                }
            except asyncio.TimeoutError:
                return {"url": link_url, "status": None, "error": "timeout", "redirect_count": 0}
            except httpx.TimeoutException:
                return {"url": link_url, "status": None, "error": "timeout", "redirect_count": 0}
            except httpx.RequestError as e:
                return {"url": link_url, "status": None, "error": str(e), "redirect_count": 0}
        
        # Check links with semaphore limit
        semaphore = asyncio.Semaphore(20)
        
        async def limited_check(link_url: str) -> dict:
            async with semaphore:
                return await check_link(link_url)
        
        # Check all found links concurrently
        tasks = [limited_check(link) for link in found_links]
        results = await asyncio.gather(*tasks)
        
        # Process results
        for result in results:
            if result["error"]:
                broken_links.append(result)
                room.severity_score += 15
            elif result["status"] == 404:
                broken_links.append(result)
                room.severity_score += 10
            elif result["status"] and result["status"] >= 500:
                broken_links.append(result)
                room.severity_score += 20
        
        # Determine pass/fail based on severity threshold (>= 50 = failed)
        if room.severity_score >= 50:
            room.pass_status = "failed"
            room.monster_count = max(1, min(len(broken_links), 5))
            for i in range(room.monster_count):
                monster_name = generate_monster_name("broken_links", i + 1)
                room.monsters.append({
                    "name": monster_name,
                    "appearance": MONSTER_TYPES["broken_links"]["appearance"],
                    "severity": "high" if i < 2 else "medium"
                })
        
        # Add error details
        for link_data in broken_links[:5]:  # Limit to 5 error details
            error = ErrorDetail(
                severity="high" if link_data.get("status") and link_data["status"] >= 500 else "medium",
                message=f"Broken link detected: {link_data['url']}",
                element=f"Link: {link_data['url']}",
                context=f"Status: {link_data.get('status') or link_data.get('error')}",
                code_fix=CodeFix(
                    title=f"Fix Broken Link: {link_data['url']}",
                    description="Update or remove the broken link in your content",
                    code=f"# Update link in HTML\n<!-- Remove or update: {link_data['url']} -->",
                    priority="high"
                )
            )
            room.errors.append({
                "severity": error.severity,
                "message": error.message,
                "element": error.element,
                "context": error.context,
                "code_fix": {
                    "title": error.code_fix.title,
                    "description": error.code_fix.description,
                    "code": error.code_fix.code,
                    "file": error.code_fix.file,
                    "priority": error.code_fix.priority
                }
            })
        
    except asyncio.TimeoutError:
        room.pass_status = "failed"
        room.severity_score = 100
        room.monster_count = 3
        room.monsters = [{"name": "CrawlCrawler", "appearance": "slow moving web creature", "severity": "high"}]
        room.errors = [{"severity": "high", "message": "Crawling timed out", "element": "Crawler", "context": "Maximum time exceeded", "code_fix": {"title": "Optimize Crawler", "description": "Reduce concurrent requests or increase timeout", "code": "semaphore = asyncio.Semaphore(10)  # Reduce from 20", "file": "crawler", "priority": "medium"}}]
    except httpx.TimeoutException as e:
        room.pass_status = "failed"
        room.severity_score = 80
        room.monster_count = 2
        room.monsters = [{"name": "LinkLurker", "appearance": "fragmented with cracked body", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Connection timeout during crawl", "element": "HTTP Client", "context": str(e), "code_fix": {"title": "Add Connection Timeout", "description": "Implement proper timeout handling", "code": "client = httpx.AsyncClient(timeout=10.0)", "file": "http_client", "priority": "medium"}}]
    except httpx.RequestError as e:
        room.pass_status = "failed"
        room.severity_score = 70
        room.monster_count = 2
        room.monsters = [{"name": "WebWraith", "appearance": "corrupted spider form", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Network error during crawl", "element": "HTTP Client", "context": str(e), "code_fix": {"title": "Handle Network Errors", "description": "Add proper exception handling for HTTP requests", "code": "try:\n    response = await client.get(url)\nexcept httpx.RequestError as e:\n    pass", "file": "error_handling", "priority": "medium"}}]
    
    return room


# ============================================================================
# WCAG Accessibility Audit
# ============================================================================

async def check_accessibility(client: httpx.AsyncClient, url: str) -> Room:
    """Check WCAG accessibility compliance."""
    room = Room(
        name="Accessibility",
        description="The Accessibility Altar - Inclusive design and assistive tech",
        pass_status="passed",
        severity_score=0
    )
    
    accessibility_issues = []
    
    try:
        response = await client.get(url, timeout=15.0)
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Check 1: Missing html lang attribute
        html_tag = soup.find('html')
        if not html_tag or not html_tag.get('lang'):
            accessibility_issues.append({
                "severity": "critical",
                "message": "Missing lang attribute on <html> element",
                "element": "<html>",
                "context": "Screen readers need language declaration",
                "code_fix": CodeFix(
                    title="Add lang Attribute",
                    description="Add language attribute to html element for screen readers",
                    code='<html lang="en">',
                    priority="critical"
                )
            })
            room.severity_score += 25
        
        # Check 2: Images without alt text
        images = soup.find_all('img')
        missing_alt = []
        for img in images[:20]:  # Limit to 20 images
            if not img.get('alt'):
                missing_alt.append(str(img)[:100])
                room.severity_score += 5
                if room.severity_score >= 30:
                    break
        
        if missing_alt:
            for i, img_snippet in enumerate(missing_alt[:3]):
                accessibility_issues.append({
                    "severity": "medium" if len(missing_alt) <= 5 else "high",
                    "message": f"Image missing alt text: {img_snippet}",
                    "element": "<img>",
                    "context": "Screen readers cannot describe the image",
                    "code_fix": CodeFix(
                        title="Add Alt Text to Images",
                        description="Provide descriptive alt text for all images",
                        code=f'<img src="image.jpg" alt="Descriptive text about the image">',
                        priority="medium"
                    )
                })
                if len(accessibility_issues) >= 5:
                    break
        
        # Check 3: Inputs without labels or aria-labels
        inputs = soup.find_all(['input', 'select', 'textarea'])
        unlabeled_inputs = []
        for inp in inputs[:15]:  # Limit to 15 inputs
            name = inp.get('name', '')
            id_attr = inp.get('id', '')
            aria_label = inp.get('aria-label', '')
            aria_labelledby = inp.get('aria-labelledby', '')
            label_for = inp.find_previous('label', {'for': id_attr}) if id_attr else None
            
            if not name and not id_attr and not aria_label and not aria_labelledby:
                unlabeled_inputs.append(str(inp)[:80])
                room.severity_score += 8
                if room.severity_score >= 30:
                    break
        
        if unlabeled_inputs:
            for i, inp_snippet in enumerate(unlabeled_inputs[:3]):
                accessibility_issues.append({
                    "severity": "medium" if len(unlabeled_inputs) <= 5 else "high",
                    "message": f"Input missing label: {inp_snippet}",
                    "element": "<input> or <select>",
                    "context": "Form fields need accessible labels",
                    "code_fix": CodeFix(
                        title="Add Accessible Labels",
                        description="Add labels or aria-labels to form inputs",
                        code='<label for="email">Email Address</label>\n<input type="email" id="email" name="email" aria-label="Enter your email address">',
                        priority="medium"
                    )
                })
                if len(accessibility_issues) >= 5:
                    break
        
        # Check 4: Empty buttons and anchors
        buttons = soup.find_all('button')
        empty_buttons = [str(btn)[:80] for btn in buttons[:10] if not btn.get_text(strip=True)]
        
        if empty_buttons:
            for btn_snippet in empty_buttons[:3]:
                accessibility_issues.append({
                    "severity": "low",
                    "message": f"Empty button: {btn_snippet}",
                    "element": "<button>",
                    "context": "Buttons need accessible text",
                    "code_fix": CodeFix(
                        title="Add Button Text",
                        description="Add accessible text to buttons",
                        code='<button aria-label="Submit form">Submit</button>',
                        priority="low"
                    )
                })
                room.severity_score += 3
        
        anchors = soup.find_all('a')
        empty_anchors = [str(a)[:80] for a in anchors[:10] if not a.get_text(strip=True) and not a.get('aria-label')]
        
        if empty_anchors:
            for anchor_snippet in empty_anchors[:3]:
                accessibility_issues.append({
                    "severity": "low",
                    "message": f"Empty anchor: {anchor_snippet}",
                    "element": "<a>",
                    "context": "Links need accessible text",
                    "code_fix": CodeFix(
                        title="Add Link Text",
                        description="Add accessible text to anchor elements",
                        code='<a href="/page" aria-label="Read more about topic">Read more</a>',
                        priority="low"
                    )
                })
                room.severity_score += 3
        
        # Determine pass/fail based on severity threshold (>= 50 = failed)
        if room.severity_score >= 50:
            room.pass_status = "failed"
            room.monster_count = max(1, min(len(accessibility_issues), 4))
            for i in range(room.monster_count):
                monster_name = generate_monster_name("wcag", i + 1)
                room.monsters.append({
                    "name": monster_name,
                    "appearance": MONSTER_TYPES["wcag"]["appearance"],
                    "severity": "high" if i < 2 else "medium"
                })
        
        room.errors = accessibility_issues[:5]
        
    except asyncio.TimeoutError:
        room.pass_status = "failed"
        room.severity_score = 100
        room.monster_count = 3
        room.monsters = [{"name": "SlowSpecter", "appearance": "lagging and delayed", "severity": "high"}]
        room.errors = [{"severity": "high", "message": "Accessibility check timed out", "element": "Scanner", "context": "Max time exceeded", "code_fix": {"title": "Optimize Scanner", "description": "Reduce scan depth or increase timeout", "code": "timeout = 10  # seconds", "file": "scanner", "priority": "medium"}}]
    except httpx.TimeoutException as e:
        room.pass_status = "failed"
        room.severity_score = 80
        room.monster_count = 2
        room.monsters = [{"name": "ParsePhantom", "appearance": "broken HTML form", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Timeout while parsing", "element": "HTTP Client", "context": str(e), "code_fix": {"title": "Add Connection Timeout", "description": "Implement proper timeout handling", "code": "client = httpx.AsyncClient(timeout=15.0)", "file": "http_client", "priority": "medium"}}]
    except httpx.RequestError as e:
        room.pass_status = "failed"
        room.severity_score = 70
        room.monster_count = 2
        room.monsters = [{"name": "DOMDemon", "appearance": "corrupted HTML structure", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Network error during scan", "element": "HTTP Client", "context": str(e), "code_fix": {"title": "Handle Network Errors", "description": "Add proper exception handling for HTTP requests", "code": "try:\n    response = await client.get(url)\nexcept httpx.RequestError as e:\n    pass", "file": "error_handling", "priority": "medium"}}]
    
    return room


# ============================================================================
# Performance Audit
# ============================================================================

async def check_performance(client: httpx.AsyncClient, url: str) -> Room:
    """Measure performance metrics: TTFB, size, compression."""
    room = Room(
        name="Performance",
        description="The Performance Pit - Speed optimization and payload management",
        pass_status="passed",
        severity_score=0
    )
    
    performance_issues = []
    
    try:
        # Measure TTFB (Time To First Byte)
        start_time = time.time()
        
        response = await client.get(url, timeout=10.0, follow_redirects=False)
        
        ttfb = (time.time() - start_time) * 1000  # Convert to milliseconds
        content = response.content
        content_size = len(content)
        
        # Check response time (raised threshold to 1500ms)
        if ttfb > 1500:
            performance_issues.append({
                "severity": "high" if ttfb > 3000 else "medium",
                "message": f"Slow Time To First Byte: {ttfb:.0f}ms",
                "element": "Response Timing",
                "context": "Server response time exceeded threshold (>1500ms)",
                "code_fix": CodeFix(
                    title="Optimize TTFB",
                    description="Reduce server response time through caching and optimization",
                    code="# Add caching\n# Example: Redis cache for database queries\n# Example: CDN for static assets\n# Example: Optimize database queries",
                    priority="high"
                )
            })
            room.severity_score += 30
        
        # Check content size
        if content_size > 100000:  # 100KB
            performance_issues.append({
                "severity": "medium" if content_size < 500000 else "high",
                "message": f"Large HTML payload: {content_size:,} bytes",
                "element": "Document Size",
                "context": "HTML document size exceeds recommended limit",
                "code_fix": CodeFix(
                    title="Reduce HTML Size",
                    description="Minify HTML and remove unnecessary content",
                    code="# Enable HTML minification\n# Example for Nginx:\n# gzip on;\n# gzip_types text/html;\n# Remove whitespace and comments",
                    priority="medium"
                )
            })
            room.severity_score += 15
        
        if content_size > 2000000:  # 2MB
            performance_issues.append({
                "severity": "high",
                "message": f"Very large payload: {content_size:,} bytes (>2MB)",
                "element": "Payload Size",
                "context": "Page exceeds 2MB which significantly impacts load time",
                "code_fix": CodeFix(
                    title="Optimize Page Size",
                    description="Compress assets and remove unnecessary content",
                    code="# Enable gzip compression\n# Configure CDN\n# Optimize images\n# Minify CSS/JS",
                    priority="high"
                )
            })
            room.severity_score += 30
        
        # Check compression
        content_encoding = response.headers.get('content-encoding', '').lower()
        if 'gzip' not in content_encoding and 'br' not in content_encoding:
            performance_issues.append({
                "severity": "low",
                "message": "Response not compressed",
                "element": "Content-Encoding",
                "context": "Server should send compressed responses",
                "code_fix": CodeFix(
                    title="Enable Compression",
                    description="Enable gzip or brotli compression on the server",
                    code="# Nginx configuration:\ngzip on;\ngzip_types text/plain text/css application/json application/javascript;\ngzip_min_length 1000;\n\n# Apache configuration:\nAddOutputFilterByType DEFLATE text/html text/css application/json",
                    priority="low"
                )
            })
            room.severity_score += 10
        
        # Determine pass/fail based on severity threshold (>= 50 = failed)
        if room.severity_score >= 50:
            room.pass_status = "failed"
            room.monster_count = max(1, min(len(performance_issues), 4))
            for i in range(room.monster_count):
                monster_name = generate_monster_name("performance", i + 1)
                room.monsters.append({
                    "name": monster_name,
                    "appearance": MONSTER_TYPES["performance"]["appearance"],
                    "severity": "high" if i < 2 else "medium"
                })
        
        room.errors = performance_issues
        
    except asyncio.TimeoutError:
        room.pass_status = "failed"
        room.severity_score = 100
        room.monster_count = 3
        room.monsters = [{"name": "LagLurker", "appearance": "glitchy with frozen frames", "severity": "high"}]
        room.errors = [{"severity": "high", "message": "Performance check timed out", "element": "Scanner", "context": "Max time exceeded", "code_fix": {"title": "Optimize Scanner", "description": "Reduce timeout or optimize scanning", "code": "timeout = 8  # seconds", "file": "scanner", "priority": "medium"}}]
    except httpx.TimeoutException as e:
        room.pass_status = "failed"
        room.severity_score = 80
        room.monster_count = 2
        room.monsters = [{"name": "RenderRevenant", "appearance": "slow animation effects", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Timeout during performance measurement", "element": "HTTP Client", "context": str(e), "code_fix": {"title": "Add Connection Timeout", "description": "Implement proper timeout handling", "code": "client = httpx.AsyncClient(timeout=10.0)", "file": "http_client", "priority": "medium"}}]
    except httpx.RequestError as e:
        room.pass_status = "failed"
        room.severity_score = 70
        room.monster_count = 2
        room.monsters = [{"name": "BufferBanshee", "appearance": "corrupted stream", "severity": "medium"}]
        room.errors = [{"severity": "medium", "message": "Network error during performance check", "element": "HTTP Client", "context": str(e), "code_fix": {"title": "Handle Network Errors", "description": "Add proper exception handling for HTTP requests", "code": "try:\n    response = await client.get(url)\nexcept httpx.RequestError as e:\n    pass", "file": "error_handling", "priority": "medium"}}]
    
    return room


# ============================================================================
# Main Audit Function
# ============================================================================

async def run_audit(url: str) -> DungeonBlueprint:
    """Run all four audits and return dungeon blueprint."""
    timeout = httpx.Timeout(15.0, read=25.0)
    
    # Desktop Chrome User-Agent for realistic responses
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    
    async with httpx.AsyncClient(
        timeout=timeout,
        follow_redirects=True,
        headers=headers
    ) as client:
        # Run all audits concurrently
        results = await asyncio.gather(
            check_security_headers(client, url),
            check_broken_links(client, url),
            check_accessibility(client, url),
            check_performance(client, url),
            return_exceptions=True
        )
    
    # Process results
    rooms = []
    partial_data = False
    
    for i, result in enumerate(results):
        if isinstance(result, Exception):
            # Handle audit failure
            audit_names = ["security", "broken_links", "wcag", "performance"]
            room = Room(
                name=audit_names[i],
                description=f"Error in {audit_names[i]} audit",
                pass_status="failed",
                severity_score=100,
                monster_count=1,
                monsters=[{"name": "AuditError", "appearance": "glitchy corrupted form", "severity": "critical"}],
                errors=[{"severity": "critical", "message": f"Audit failed: {str(result)}", "element": "System", "context": "Internal error during audit", "code_fix": {"title": "Retry Audit", "description": "Check server logs and retry", "code": "# Check server logs\n# Verify network connectivity\n# Retry the audit", "file": "system", "priority": "critical"}}]
            )
            partial_data = True
        else:
            room = result
        
        rooms.append(room)
    
    # Calculate overall statistics
    total_severity = sum(room.severity_score for room in rooms)
    total_monsters = sum(room.monster_count for room in rooms)
    failed_rooms = sum(1 for room in rooms if room.pass_status == "failed")
    passed_rooms = len(rooms) - failed_rooms
    
    overall_statistics = {
        "total_severity_score": total_severity,
        "total_monsters": total_monsters,
        "failed_rooms": failed_rooms,
        "passed_rooms": passed_rooms,
        "total_issues": sum(len(room.errors) for room in rooms),
        "partial_data": partial_data
    }
    
    return DungeonBlueprint(
        audit_url=url,
        timestamp=datetime.utcnow().isoformat() + "Z",
        rooms=rooms,
        overall_statistics=overall_statistics
    )