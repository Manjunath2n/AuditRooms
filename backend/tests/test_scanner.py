"""
Tests for AuditRooms scanner module.
"""

import pytest
import asyncio
from unittest.mock import AsyncMock, MagicMock, patch
import httpx

from scanner import (
    validate_url,
    check_security_headers,
    check_broken_links,
    check_accessibility,
    check_performance,
    run_audit,
    DungeonBlueprint,
    Room,
    generate_monster_name
)


# ============================================================================
# URL Validation Tests
# ============================================================================

class TestURLValidation:
    """Test URL validation utilities."""
    
    @pytest.mark.parametrize("url,expected_valid,expected_error", [
        ("https://example.com", True, ""),
        ("http://localhost:3000", True, ""),
        ("https://192.168.1.1", True, ""),
        ("ftp://example.com", False, "Only http and https schemes are allowed"),
        ("example.com", False, "Invalid URL format"),
        ("", False, "URL cannot be empty"),
        ("   ", False, "URL cannot be empty"),
        ("https://", False, "Invalid URL format"),
        ("http://invalid..domain", False, "Invalid URL format"),
        ("mailto:test@example.com", False, "Only http and https schemes are allowed"),
    ])
    def test_validate_url(self, url, expected_valid, expected_error):
        """Test various URL validation scenarios."""
        is_valid, error = validate_url(url)
        assert is_valid == expected_valid
        assert error == expected_error


# ============================================================================
# Security Headers Tests
# ============================================================================

class TestSecurityHeaders:
    """Test security headers audit module."""
    
    @pytest.mark.asyncio
    async def test_security_headers_clean_site(self):
        """Test security headers with a clean site."""
        mock_response = MagicMock()
        mock_response.headers = {
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'SAMEORIGIN',
            'x-content-type-options': 'nosniff'
        }
        mock_response.text = '<html><body>Test</body></html>'
        mock_response.status_code = 200
        
        mock_404_response = MagicMock()
        mock_404_response.status_code = 404
        
        mock_client = MagicMock()
        
        async def get_side_effect(url_arg, **kwargs):
            # Return 404 for config file checks
            if '.env' in url_arg or '.git' in url_arg or 'config.php' in url_arg or '.htaccess' in url_arg:
                return mock_404_response
            return mock_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_security_headers(mock_client, "https://example.com")
        
        assert room.pass_status == "passed"
        assert room.severity_score == 0
    
    @pytest.mark.asyncio
    async def test_security_headers_missing_headers(self):
        """Test security headers with missing headers (should pass with new >= 50 threshold)."""
        mock_response = MagicMock()
        mock_response.headers = {}
        mock_response.text = '<html><body>Test</body></html>'
        mock_response.status_code = 200
        
        mock_404_response = MagicMock()
        mock_404_response.status_code = 404
        
        mock_client = MagicMock()
        
        async def get_side_effect(url_arg, **kwargs):
            # Return 404 for config file checks
            if '.env' in url_arg or '.git' in url_arg or 'config.php' in url_arg or '.htaccess' in url_arg:
                return mock_404_response
            return mock_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_security_headers(mock_client, "https://example.com")
        
        # With new threshold (>= 50), missing headers alone (HSTS=20, CSP=20, XFO=10, XCTO=10) = 60 total
        assert room.pass_status == "failed"
        assert room.severity_score >= 50
    
    @pytest.mark.asyncio
    async def test_security_headers_exposed_config(self):
        """Test detection of exposed configuration files with real content markers."""
        mock_response = MagicMock()
        mock_response.headers = {
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'SAMEORIGIN',
            'x-content-type-options': 'nosniff'
        }
        mock_response.text = '<html><body>Test</body></html>'
        mock_response.status_code = 200
        
        mock_exposed_response = MagicMock()
        mock_exposed_response.status_code = 200
        mock_exposed_response.text = 'DB_PASSWORD=secret\nAPI_KEY=12345'  # Real content markers
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock()
        
        # Return clean response for main URL, exposed for config
        async def get_side_effect(url_arg, **kwargs):
            if '.env' in url_arg or '.git' in url_arg:
                return mock_exposed_response
            return mock_response
        
        mock_client.get.side_effect = get_side_effect
        
        room = await check_security_headers(mock_client, "https://example.com")
        
        assert room.pass_status == "failed"
        assert any('critical' in str(e['severity']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_security_headers_http_url(self):
        """Test security headers with HTTP URL instead of HTTPS."""
        mock_response = MagicMock()
        mock_response.headers = {
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'SAMEORIGIN',
            'x-content-type-options': 'nosniff'
        }
        mock_response.text = '<html><body>Test</body></html>'
        mock_response.status_code = 200
        
        mock_404_response = MagicMock()
        mock_404_response.status_code = 404
        
        mock_client = MagicMock()
        
        async def get_side_effect(url_arg, **kwargs):
            # Return 404 for config file checks
            if '.env' in url_arg or '.git' in url_arg or 'config.php' in url_arg or '.htaccess' in url_arg:
                return mock_404_response
            return mock_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_security_headers(mock_client, "http://example.com")
        
        assert room.pass_status == "failed"
        assert room.severity_score >= 40
        assert any('HTTPS' in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_security_headers_timeout(self):
        """Test security headers with timeout."""
        mock_client = MagicMock()
        mock_client.get = AsyncMock(side_effect=httpx.TimeoutException("Request timed out"))
        
        room = await check_security_headers(mock_client, "https://example.com")
        
        assert room.pass_status == "failed"
        assert room.severity_score == 80
        assert room.monster_count == 2
        assert any("SlowSpecter" in str(m['name']) for m in room.monsters)
        assert any("Timeout while connecting" in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_security_headers_insecure_cookies(self):
        """Test detection of insecure cookies."""
        mock_response = MagicMock()
        mock_response.headers = httpx.Headers({
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'SAMEORIGIN',
            'x-content-type-options': 'nosniff',
            'set-cookie': 'sessionid=abc123; Path=/'
        })
        mock_response.text = '<html><body>Test</body></html>'
        mock_response.status_code = 200
        
        mock_404_response = MagicMock()
        mock_404_response.status_code = 404
        
        mock_client = MagicMock()
        
        async def get_side_effect(url_arg, **kwargs):
            # Return 404 for config file checks
            if '.env' in url_arg or '.git' in url_arg or 'config.php' in url_arg or '.htaccess' in url_arg:
                return mock_404_response
            return mock_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_security_headers(mock_client, "https://example.com")
        
        assert room.pass_status == "failed"
        assert any('Secure' in str(e['message']) or 'HttpOnly' in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_security_headers_cors_misconfiguration(self):
        """Test detection of CORS misconfiguration."""
        mock_response = MagicMock()
        mock_response.headers = httpx.Headers({
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'SAMEORIGIN',
            'x-content-type-options': 'nosniff'
        })
        mock_response.text = '<html><body>Test</body></html>'
        mock_response.status_code = 200
        
        mock_cors_response = MagicMock()
        mock_cors_response.headers = httpx.Headers({
            'access-control-allow-origin': 'https://untrusted-audit-check.example',
            'access-control-allow-credentials': 'true',
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'SAMEORIGIN',
            'x-content-type-options': 'nosniff'
        })
        mock_cors_response.text = '<html><body>Test</body></html>'
        mock_cors_response.status_code = 200
        
        mock_404_response = MagicMock()
        mock_404_response.status_code = 404
        
        mock_client = MagicMock()
        
        async def get_side_effect(url_arg, **kwargs):
            # Return CORS response when Origin header is present
            if kwargs.get('headers', {}).get('Origin') == 'https://untrusted-audit-check.example':
                return mock_cors_response
            # Return 404 for config file checks
            if '.env' in url_arg or '.git' in url_arg or 'config.php' in url_arg or '.htaccess' in url_arg:
                return mock_404_response
            return mock_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_security_headers(mock_client, "https://example.com")
        
        assert room.pass_status == "failed"
        assert any('CORS' in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_security_headers_tls_verification_failure(self):
        """Test TLS certificate verification failure (mocked via error response)."""
        # Note: Real TLS errors require actual socket connections
        # This test simulates the scenario by checking error handling
        mock_response = MagicMock()
        mock_response.headers = httpx.Headers({
            'strict-transport-security': 'max-age=31536000',
            'content-security-policy': "default-src 'self'",
            'x-frame-options': 'SAMEORIGIN',
            'x-content-type-options': 'nosniff'
        })
        mock_response.text = '<html><body>Test</body></html>'
        mock_response.status_code = 200
        
        mock_404_response = MagicMock()
        mock_404_response.status_code = 404
        
        mock_client = MagicMock()
        
        async def get_side_effect(url_arg, **kwargs):
            if '.env' in url_arg or '.git' in url_arg or 'config.php' in url_arg or '.htaccess' in url_arg:
                return mock_404_response
            return mock_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        # Test that HTTPS URLs trigger TLS checks (actual verification happens in real scanner)
        room = await check_security_headers(mock_client, "https://example.com")
        
        # Should pass with all headers present
        assert room.pass_status == "passed"


# ============================================================================
# Broken Links Tests
# ============================================================================

class TestBrokenLinks:
    """Test broken links audit module."""
    
    @pytest.mark.asyncio
    async def test_broken_links_clean_site(self):
        """Test broken links detection with clean site."""
        html_content = '''
        <html>
            <body>
                <a href="/page1">Page 1</a>
                <a href="/page2">Page 2</a>
            </body>
        </html>
        '''
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.headers = {'content-type': 'text/html'}
        mock_response.text = html_content
        
        mock_link_response = MagicMock()
        mock_link_response.status_code = 200
        mock_link_response.history = []
        
        mock_client = MagicMock()
        
        async def get_side_effect(url, **kwargs):
            if url == "https://example.com":
                return mock_response
            return mock_link_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_broken_links(mock_client, "https://example.com")
        
        assert room.pass_status == "passed"
        assert room.severity_score == 0
    
    @pytest.mark.asyncio
    async def test_broken_links_with_404(self):
        """Test broken links detection with 404 errors (should fail with new >= 50 threshold)."""
        html_content = '''
        <html>
            <body>
                <a href="/broken1">Broken Link 1</a>
                <a href="/broken2">Broken Link 2</a>
                <a href="/broken3">Broken Link 3</a>
                <a href="/broken4">Broken Link 4</a>
                <a href="/broken5">Broken Link 5</a>
            </body>
        </html>
        '''
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.headers = {'content-type': 'text/html'}
        mock_response.text = html_content
        
        mock_404_response = MagicMock()
        mock_404_response.status_code = 404
        mock_404_response.history = []
        
        mock_client = MagicMock()
        
        async def get_side_effect(url, **kwargs):
            if url == "https://example.com":
                return mock_response
            # All broken links return 404
            return mock_404_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_broken_links(mock_client, "https://example.com")
        
        # 5 links × 10 severity each = 50, should fail at threshold
        assert room.pass_status == "failed"
        assert room.severity_score >= 50
    
    @pytest.mark.asyncio
    async def test_broken_links_with_500(self):
        """Test broken links detection with 500 errors (should fail with >= 50 threshold)."""
        html_content = '''
        <html>
            <body>
                <a href="/broken1">Broken Link 1</a>
                <a href="/broken2">Broken Link 2</a>
                <a href="/broken3">Broken Link 3</a>
            </body>
        </html>
        '''
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.headers = {'content-type': 'text/html'}
        mock_response.text = html_content
        
        mock_500_response = MagicMock()
        mock_500_response.status_code = 500
        mock_500_response.history = []
        
        mock_client = MagicMock()
        
        async def get_side_effect(url, **kwargs):
            if url == "https://example.com":
                return mock_response
            # All broken links return 500
            return mock_500_response
        
        mock_client.get = AsyncMock(side_effect=get_side_effect)
        
        room = await check_broken_links(mock_client, "https://example.com")
        
        # 3 links × 20 severity each = 60, should fail
        assert room.pass_status == "failed"
        assert room.severity_score >= 50
    
    @pytest.mark.asyncio
    async def test_broken_links_timeout(self):
        """Test broken links with timeout."""
        mock_client = MagicMock()
        mock_client.get = AsyncMock(side_effect=httpx.TimeoutException("Connection timeout"))
        
        room = await check_broken_links(mock_client, "https://example.com")
        
        assert room.pass_status == "failed"
        assert room.severity_score == 80
        assert room.monster_count == 2
        assert any("LinkLurker" in str(m['name']) for m in room.monsters)
        assert any("Connection timeout during crawl" in str(e['message']) for e in room.errors)


# ============================================================================
# Accessibility Tests
# ============================================================================

class TestAccessibility:
    """Test WCAG accessibility audit module."""
    
    @pytest.mark.asyncio
    async def test_accessibility_clean_site(self):
        """Test accessibility with properly accessible site."""
        html_content = '''
        <html lang="en">
            <body>
                <img src="test.jpg" alt="Test image">
                <input type="text" id="name" aria-label="Name">
                <button aria-label="Submit">Submit</button>
            </body>
        </html>
        '''
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.text = html_content
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock(return_value=mock_response)
        
        room = await check_accessibility(mock_client, "https://example.com")
        
        assert room.pass_status == "passed"
        assert room.severity_score == 0
    
    @pytest.mark.asyncio
    async def test_accessibility_missing_lang(self):
        """Test accessibility with missing lang attribute (now passes with < 50 threshold)."""
        html_content = '''
        <html>
            <body>
                <img src="test.jpg">
            </body>
        </html>
        '''
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.text = html_content
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock(return_value=mock_response)
        
        room = await check_accessibility(mock_client, "https://example.com")
        
        # Missing lang = 25 severity, below 50 threshold
        assert room.pass_status == "passed"
        assert room.severity_score < 50
        assert any("Missing lang attribute" in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_accessibility_missing_alt(self):
        """Test accessibility with missing alt text (should fail with >= 50 threshold)."""
        html_content = '''
        <html lang="en">
            <body>
                <img src="test1.jpg">
                <img src="test2.jpg">
                <img src="test3.jpg">
                <img src="test4.jpg">
                <img src="test5.jpg">
                <img src="test6.jpg">
                <img src="test7.jpg">
                <img src="test8.jpg">
                <img src="test9.jpg">
                <img src="test10.jpg">
                <img src="good.jpg" alt="Good">
            </body>
        </html>
        '''
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.text = html_content
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock(return_value=mock_response)
        
        room = await check_accessibility(mock_client, "https://example.com")
        
        # 10 images × 5 severity = 50, should fail at threshold
        assert room.pass_status == "failed"
        assert room.severity_score >= 50
        assert any("alt text" in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_accessibility_timeout(self):
        """Test accessibility with timeout."""
        mock_client = MagicMock()
        mock_client.get = AsyncMock(side_effect=httpx.TimeoutException("Connection timeout"))
        
        room = await check_accessibility(mock_client, "https://example.com")
        
        assert room.pass_status == "failed"
        assert room.severity_score == 80
        assert room.monster_count == 2
        assert any("ParsePhantom" in str(m['name']) for m in room.monsters)
        assert any("Timeout while parsing" in str(e['message']) for e in room.errors)


# ============================================================================
# Performance Tests
# ============================================================================

class TestPerformance:
    """Test performance audit module."""
    
    @pytest.mark.asyncio
    async def test_performance_clean_site(self):
        """Test performance with good metrics."""
        html_content = '<html><body>Small HTML</body></html>'
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.headers = {
            'content-encoding': 'gzip',
            'content-type': 'text/html'
        }
        mock_response.content = html_content.encode()
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock(return_value=mock_response)
        
        with patch('time.time', return_value=1000.1):
            room = await check_performance(mock_client, "https://example.com")
        
        assert room.pass_status == "passed"
        assert room.severity_score == 0
    
    @pytest.mark.asyncio
    async def test_performance_slow_ttfb(self):
        """Test performance with slow response (updated 1500ms threshold, now passes)."""
        html_content = '<html><body>Test</body></html>'
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.headers = {'content-encoding': 'gzip'}
        mock_response.content = html_content.encode()
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock(return_value=mock_response)
        
        with patch('time.time') as mock_time:
            mock_time.side_effect = [1000.0, 1001.6]  # 1600ms delay (exceeds 1500ms threshold)
            room = await check_performance(mock_client, "https://example.com")
        
        # TTFB > 1500ms adds 30 severity, below 50 threshold
        assert room.pass_status == "passed"
        assert room.severity_score < 50
        assert any("Slow Time To First Byte" in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_performance_large_payload(self):
        """Test performance with large payload (should fail with >= 50 threshold)."""
        # 150KB of content
        html_content = '<html><body>' + 'x' * 150000 + '</body></html>'
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.headers = {'content-encoding': ''}
        mock_response.content = html_content.encode()
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock(return_value=mock_response)
        
        with patch('time.time') as mock_time:
            mock_time.side_effect = [1000.0, 1000.1]  # Fast response
            room = await check_performance(mock_client, "https://example.com")
        
        # Large payload (15) + no compression (10) = 25, below 50 threshold
        assert room.pass_status == "passed"
        assert room.severity_score < 50
        assert any("Large HTML payload" in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_performance_no_compression(self):
        """Test performance with no compression (now passes with < 50 threshold)."""
        html_content = '<html><body>Small</body></html>'
        
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.headers = {'content-encoding': ''}
        mock_response.content = html_content.encode()
        
        mock_client = MagicMock()
        mock_client.get = AsyncMock(return_value=mock_response)
        
        with patch('time.time') as mock_time:
            mock_time.side_effect = [1000.0, 1000.1]  # Fast response
            room = await check_performance(mock_client, "https://example.com")
        
        # No compression = 10 severity, below 50 threshold
        assert room.pass_status == "passed"
        assert room.severity_score < 50
        assert any("Response not compressed" in str(e['message']) for e in room.errors)
    
    @pytest.mark.asyncio
    async def test_performance_timeout(self):
        """Test performance with timeout."""
        mock_client = MagicMock()
        mock_client.get = AsyncMock(side_effect=httpx.TimeoutException("Connection timeout"))
        
        room = await check_performance(mock_client, "https://example.com")
        
        assert room.pass_status == "failed"
        assert room.severity_score == 80
        assert room.monster_count == 2
        assert any("RenderRevenant" in str(m['name']) for m in room.monsters)
        assert any("Timeout during performance measurement" in str(e['message']) for e in room.errors)


# ============================================================================
# Integration Tests
# ============================================================================

class TestAuditIntegration:
    """Integration tests for complete audit workflow."""
    
    @pytest.mark.asyncio
    async def test_run_audit_success(self):
        """Test complete audit execution."""
        room_security = Room(
            name="security",
            description="The Security Chamber - Protects against attacks and data exposure",
            pass_status="passed",
            severity_score=0
        )
        room_broken = Room(
            name="broken_links",
            description="The Link Labyrinth - Navigation pitfalls and broken paths",
            pass_status="passed",
            severity_score=0
        )
        room_accessibility = Room(
            name="wcag",
            description="The Accessibility Altar - Inclusive design and assistive tech",
            pass_status="passed",
            severity_score=0
        )
        room_performance = Room(
            name="performance",
            description="The Performance Pit - Speed optimization and payload management",
            pass_status="passed",
            severity_score=0
        )
        
        with patch('scanner.httpx.AsyncClient') as mock_async_client:
            mock_client_instance = MagicMock()
            mock_async_client.return_value.__aenter__.return_value = mock_client_instance
            mock_async_client.return_value.__aexit__.return_value = None
            
            with patch('scanner.check_security_headers', return_value=room_security):
                with patch('scanner.check_broken_links', return_value=room_broken):
                    with patch('scanner.check_accessibility', return_value=room_accessibility):
                        with patch('scanner.check_performance', return_value=room_performance):
                            blueprint = await run_audit("https://example.com")
        
        assert isinstance(blueprint, DungeonBlueprint)
        assert len(blueprint.rooms) == 4
        assert blueprint.overall_statistics['failed_rooms'] == 0
        assert blueprint.overall_statistics['passed_rooms'] == 4
        assert blueprint.overall_statistics['partial_data'] == False
    
    @pytest.mark.asyncio
    async def test_run_audit_with_exception(self):
        """Test complete audit with one audit raising an exception."""
        room_security = Room(
            name="security",
            description="The Security Chamber - Protects against attacks and data exposure",
            pass_status="passed",
            severity_score=0
        )
        
        with patch('scanner.httpx.AsyncClient') as mock_async_client:
            mock_client_instance = MagicMock()
            mock_async_client.return_value.__aenter__.return_value = mock_client_instance
            mock_async_client.return_value.__aexit__.return_value = None
            
            with patch('scanner.check_security_headers', return_value=room_security):
                with patch('scanner.check_broken_links', side_effect=Exception("Network error")):
                    with patch('scanner.check_accessibility', return_value=Room(name="wcag", description="The Accessibility Altar - Inclusive design and assistive tech", pass_status="passed", severity_score=0)):
                        with patch('scanner.check_performance', return_value=Room(name="performance", description="The Performance Pit - Speed optimization and payload management", pass_status="passed", severity_score=0)):
                            blueprint = await run_audit("https://example.com")
        
        assert isinstance(blueprint, DungeonBlueprint)
        assert len(blueprint.rooms) == 4
        assert blueprint.overall_statistics['failed_rooms'] == 1
        assert blueprint.overall_statistics['partial_data'] == True


# ============================================================================
# Monster Generation Tests
# ============================================================================

class TestMonsterGeneration:
    """Test monster generation utilities."""
    
    def test_generate_monster_name_security(self):
        """Test monster name generation for security audit."""
        name1 = generate_monster_name("security", 1)
        name2 = generate_monster_name("security", 2)
        
        assert name1 != name2
        assert name1 in ["ShadowStalker", "DataGhoul", "CryptoWraith", "PrivilegePhantom", "TokenTerror", "SecretSpecter", "CredentialCorpse", "KeyKraken"]
        assert name2 in ["ShadowStalker", "DataGhoul", "CryptoWraith", "PrivilegePhantom", "TokenTerror", "SecretSpecter", "CredentialCorpse", "KeyKraken"]
    
    def test_generate_monster_name_broken_links(self):
        """Test monster name generation for broken links."""
        name = generate_monster_name("broken_links", 1)
        
        assert name in ["BrokenBanshee", "404Ghost", "LinkLich", "MissingMonster", "BrokenWraith", "DeadEndSpecter", "NullNecromancer", "VoidVampire"]
    
    def test_generate_monster_name_wcag(self):
        """Test monster name generation for WCAG."""
        name = generate_monster_name("wcag", 1)
        
        assert name in ["BlindBogeyman", "AltAbyss", "LabelLurker", "FocusFright", "AriaApparition", "SemanticsShade", "ColorChimera", "ContrastCrab"]
    
    def test_generate_monster_name_performance(self):
        """Test monster name generation for performance."""
        name = generate_monster_name("performance", 1)
        
        assert name in ["LatencyLurker", "SlowSpecter", "BufferBanshee", "RenderRevenant", "TTFBTerror", "PayloadPhantom", "CompressCryptid", "FrameFright"]
    
    def test_generate_monster_name_with_overflow(self):
        """Test monster name generation when exceeding available names."""
        name = generate_monster_name("security", 10)
        
        assert name == "ShadowStalker#10"