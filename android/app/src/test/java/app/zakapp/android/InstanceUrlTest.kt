package app.zakapp.android

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class InstanceUrlTest {

    @Test
    fun normalizesHttpsUrlAndTrailingSlash() {
        val parsed = InstanceUrl.normalize("  HTTPS://Example.COM:8443/zakapp/  ")
        assertEquals("https://example.com:8443/zakapp", parsed.baseUrl)
        assertEquals("https://example.com:8443", parsed.origin)
        assertFalse(parsed.isCleartext)
    }

    @Test
    fun dropsRootSlashAndKeepsDefaultPortOutOfBaseUrl() {
        val parsed = InstanceUrl.normalize("https://zakapp.example.com/")
        assertEquals("https://zakapp.example.com", parsed.baseUrl)
        assertEquals("https://zakapp.example.com:443", parsed.origin)
    }

    @Test
    fun supportsPrivateHttpUrl() {
        val parsed = InstanceUrl.normalize("http://10.0.2.2:4175/")
        assertEquals("http://10.0.2.2:4175", parsed.baseUrl)
        assertEquals("http://10.0.2.2:4175", parsed.origin)
        assertTrue(parsed.isCleartext)
        assertTrue(InstanceUrl.isPrivateHost(parsed.host))
    }

    @Test
    fun rejectsNonHttpSchemes() {
        for (url in listOf(
            "file:///etc/passwd",
            "content://com.example.provider/secret",
            "javascript:alert(1)",
            "data:text/html,<script>alert(1)</script>",
            "intent://scan/#Intent;scheme=zxing;end",
            "ftp://example.com"
        )) {
            assertThrows(IllegalArgumentException::class.java) { InstanceUrl.normalize(url) }
        }
    }

    @Test
    fun rejectsUserInfo() {
        assertThrows(IllegalArgumentException::class.java) {
            InstanceUrl.normalize("https://user@example.com")
        }
        assertThrows(IllegalArgumentException::class.java) {
            InstanceUrl.normalize("https://user:pass@example.com")
        }
    }

    @Test
    fun rejectsMissingHostAndBadPorts() {
        for (url in listOf(
            "https://",
            "https:///path",
            "http:example.com",
            "https://example.com:0",
            "https://example.com:70000",
            "https://example.com:abc"
        )) {
            assertThrows(IllegalArgumentException::class.java) { InstanceUrl.normalize(url) }
        }
    }

    @Test
    fun rejectsQueryFragmentAndBlank() {
        assertThrows(IllegalArgumentException::class.java) { InstanceUrl.normalize("   ") }
        assertThrows(IllegalArgumentException::class.java) {
            InstanceUrl.normalize("https://example.com/?token=abc")
        }
        assertThrows(IllegalArgumentException::class.java) {
            InstanceUrl.normalize("https://example.com/#frag")
        }
    }

    @Test
    fun allowsOnlyPrivateLinkLocalLoopbackAndLocalHostsForCleartext() {
        for (host in listOf(
            "localhost",
            "app.localhost",
            "zakapp.local",
            "127.0.0.1",
            "127.8.9.10",
            "10.0.0.1",
            "10.0.2.2",
            "172.16.0.1",
            "172.31.255.255",
            "192.168.1.10",
            "169.254.1.1",
            "::1",
            "fc00::1",
            "fd12:3456::1",
            "fe80::1",
            "::ffff:192.168.1.10"
        )) {
            assertTrue("expected private: $host", InstanceUrl.isPrivateHost(host))
        }
        for (host in listOf(
            "example.com",
            "8.8.8.8",
            "172.15.255.255",
            "172.32.0.1",
            "192.169.0.1",
            "169.253.1.1",
            "100.64.0.1",
            "2001:db8::1",
            "not-an-ip"
        )) {
            assertFalse("expected public: $host", InstanceUrl.isPrivateHost(host))
        }
    }

    @Test
    fun comparesOriginsBySchemeHostAndEffectivePort() {
        assertEquals(InstanceUrl.originOf("https://Example.com/a"), InstanceUrl.originOf("https://example.com:443/b"))
        assertNotEquals(InstanceUrl.originOf("https://example.com"), InstanceUrl.originOf("http://example.com"))
        assertNotEquals(InstanceUrl.originOf("https://example.com"), InstanceUrl.originOf("https://example.com:8443"))
        assertEquals("https://[::1]:8443", InstanceUrl.originOf("https://[::1]:8443/path"))
        assertNull(InstanceUrl.originOf("javascript:alert(1)"))
        assertNull(InstanceUrl.originOf("not a url"))
        assertEquals("example.com", InstanceUrl.hostOf("https://Example.com:443/"))
    }

    @Test
    fun formatsSha256Fingerprint() {
        assertEquals(
            "BA:78:16:BF:8F:01:CF:EA:41:41:40:DE:5D:AE:22:23:" +
                "B0:03:61:A3:96:17:7A:9C:B4:10:FF:61:F2:00:15:AD",
            CertFingerprint.sha256("abc".toByteArray())
        )
    }
}
