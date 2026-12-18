package app.zakapp.android

import java.net.URI

/** Pure-JVM URL rules so validation is unit-testable without Android. */
object InstanceUrl {
    data class Parsed(
        val baseUrl: String,
        val scheme: String,
        val host: String,
        val port: Int
    ) {
        val origin: String get() = originKey(scheme, host, port)
        val isCleartext: Boolean get() = scheme == "http"
    }

    private val ALLOWED_SCHEMES = setOf("http", "https")

    fun normalize(raw: String): Parsed {
        val input = raw.trim()
        require(input.isNotEmpty()) { "Enter your instance URL." }
        val uri = try {
            URI(input)
        } catch (_: Exception) {
            throw IllegalArgumentException("That is not a valid URL.")
        }
        val scheme = uri.scheme?.lowercase()
        require(scheme == "http" || scheme == "https") {
            "Only http:// and https:// addresses are allowed."
        }
        require(uri.rawUserInfo == null && uri.rawAuthority?.contains('@') != true) {
            "Remove the username or password from the URL."
        }
        val host = normalizeHost(uri.host)
            ?: throw IllegalArgumentException("Enter a URL with a valid host name.")
        val rawPort = uri.port
        require(rawPort == -1 || rawPort in 1..65535) {
            "Enter a port between 1 and 65535."
        }
        require(uri.rawQuery == null && uri.rawFragment == null) {
            "Remove any ?query or #fragment from the instance URL."
        }
        val effectivePort = if (rawPort == -1) defaultPort(scheme) else rawPort
        val path = (uri.rawPath ?: "").trimEnd('/')
        val hostForUrl = if (host.contains(':')) "[$host]" else host
        val portForUrl = if (rawPort == -1) "" else ":$rawPort"
        return Parsed(
            baseUrl = "$scheme://$hostForUrl$portForUrl$path",
            scheme = scheme,
            host = host,
            port = effectivePort
        )
    }

    /** Origin lock key: scheme + host + effective port. */
    fun originOf(url: String): String? {
        return try {
            val uri = URI(url)
            val scheme = uri.scheme?.lowercase() ?: return null
            if (scheme !in ALLOWED_SCHEMES) return null
            val host = normalizeHost(uri.host) ?: return null
            val port = if (uri.port == -1) defaultPort(scheme) else uri.port
            originKey(scheme, host, port)
        } catch (_: Exception) {
            null
        }
    }

    fun hostOf(url: String): String? {
        return try {
            normalizeHost(URI(url).host)
        } catch (_: Exception) {
            null
        }
    }

    /** http:// is only allowed for loopback, RFC1918, link-local/ULA and mDNS local hosts. */
    fun isPrivateHost(host: String): Boolean {
        val h = host.lowercase().removePrefix("[").removeSuffix("]").trimEnd('.')
        if (h == "localhost" || h.endsWith(".localhost")) return true
        if (h.endsWith(".local")) return true
        parseIpv4(h)?.let { return isPrivateIpv4(it) }
        if (h == "::1") return true
        if (h.startsWith("::ffff:")) {
            parseIpv4(h.removePrefix("::ffff:"))?.let { return isPrivateIpv4(it) }
        }
        if (h.contains(':')) {
            val first = h.substringBefore(':')
            val group = if (first.isEmpty()) 0 else first.toIntOrNull(16) ?: return false
            if ((group and 0xFE00) == 0xFC00) return true // fc00::/7 unique local
            if ((group and 0xFFC0) == 0xFE80) return true // fe80::/10 link-local
        }
        return false
    }

    private fun isPrivateIpv4(ip: IntArray): Boolean =
        ip[0] == 127 || ip[0] == 10 ||
            (ip[0] == 172 && ip[1] in 16..31) ||
            (ip[0] == 192 && ip[1] == 168) ||
            (ip[0] == 169 && ip[1] == 254)

    private fun parseIpv4(value: String): IntArray? {
        val parts = value.split('.')
        if (parts.size != 4) return null
        val out = IntArray(4)
        for (i in 0..3) {
            val part = parts[i]
            if (part.isEmpty() || part.length > 3 || part.any { it !in '0'..'9' }) return null
            if (part.length > 1 && part.startsWith('0')) return null
            val n = part.toIntOrNull() ?: return null
            if (n > 255) return null
            out[i] = n
        }
        return out
    }

    private fun normalizeHost(host: String?): String? =
        host?.lowercase()?.removePrefix("[")?.removeSuffix("]")?.takeIf { it.isNotEmpty() }

    private fun defaultPort(scheme: String): Int = if (scheme == "https") 443 else 80

    private fun originKey(scheme: String, host: String, port: Int): String =
        "$scheme://${if (host.contains(':')) "[$host]" else host}:$port"
}
