package app.zakapp.android

import java.security.MessageDigest

object CertFingerprint {
    fun sha256(der: ByteArray): String =
        MessageDigest.getInstance("SHA-256").digest(der)
            .joinToString(":") { "%02X".format(it.toInt() and 0xFF) }
}
