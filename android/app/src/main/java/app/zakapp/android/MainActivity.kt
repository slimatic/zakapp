package app.zakapp.android

import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.net.http.SslCertificate
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.InputType
import android.text.TextUtils
import android.view.View
import android.view.ViewGroup
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.HttpAuthHandler
import android.webkit.SslErrorHandler
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebStorage
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebViewDatabase
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import kotlin.math.roundToInt

class MainActivity : Activity() {
    private lateinit var prefs: SharedPreferences
    private lateinit var root: FrameLayout
    private var webView: WebView? = null
    private var pendingFileCallback: ValueCallback<Array<Uri>>? = null
    private var sslDialogShowing = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        root = FrameLayout(this).apply {
            setBackgroundColor(Color.WHITE)
            setOnApplyWindowInsetsListener { view, insets ->
                val left: Int
                val top: Int
                val right: Int
                val bottom: Int
                if (Build.VERSION.SDK_INT >= 30) {
                    val bars = insets.getInsets(
                        WindowInsets.Type.systemBars() or
                            WindowInsets.Type.displayCutout() or
                            WindowInsets.Type.ime()
                    )
                    left = bars.left
                    top = bars.top
                    right = bars.right
                    bottom = bars.bottom
                } else {
                    @Suppress("DEPRECATION")
                    left = insets.systemWindowInsetLeft
                    @Suppress("DEPRECATION")
                    top = insets.systemWindowInsetTop
                    @Suppress("DEPRECATION")
                    right = insets.systemWindowInsetRight
                    @Suppress("DEPRECATION")
                    bottom = insets.systemWindowInsetBottom
                }
                view.setPadding(left, top, right, bottom)
                insets
            }
        }
        setContentView(root)
        setupEdgeToEdge()
        root.requestApplyInsets()

        val saved = prefs.getString(KEY_URL, null)
        if (saved == null) {
            showConnectScreen()
        } else {
            try {
                loadInstance(InstanceUrl.normalize(saved))
            } catch (_: IllegalArgumentException) {
                prefs.edit().remove(KEY_URL).apply()
                showConnectScreen()
            }
        }
    }

    private fun setupEdgeToEdge() {
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            val light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
            window.decorView.windowInsetsController?.setSystemBarsAppearance(light, light)
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_LAYOUT_STABLE or
                    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or
                    View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION or
                    View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or
                    View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR
                )
        }
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= 29) {
            window.isNavigationBarContrastEnforced = false
        }
    }

    private fun showConnectScreen() {
        root.removeAllViews()
        val scroll = ScrollView(this).apply { isFillViewport = true }
        val column = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(24), dp(24), dp(24), dp(24))
        }

        val title = TextView(this).apply {
            text = getString(R.string.connect_title)
            textSize = 28f
            setTextColor(Color.rgb(28, 27, 31))
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val intro = TextView(this).apply {
            text = getString(R.string.connect_intro)
            textSize = 16f
            setTextColor(Color.rgb(60, 59, 64))
            setLineSpacing(0f, 1.15f)
        }
        val label = TextView(this).apply {
            text = getString(R.string.url_label)
            textSize = 14f
            setTextColor(Color.rgb(28, 27, 31))
        }
        val input = EditText(this).apply {
            id = View.generateViewId()
            hint = getString(R.string.url_hint)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            imeOptions = EditorInfo.IME_ACTION_GO
            isSingleLine = true
            importantForAutofill = View.IMPORTANT_FOR_AUTOFILL_NO
            textSize = 16f
            setTextColor(Color.rgb(28, 27, 31))
            setHintTextColor(Color.rgb(120, 118, 128))
            setPadding(dp(12), dp(12), dp(12), dp(12))
        }
        label.labelFor = input.id
        val errorView = TextView(this).apply {
            visibility = View.GONE
            textSize = 14f
            setTextColor(Color.rgb(179, 38, 30))
            accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_ASSERTIVE
        }
        val button = Button(this).apply {
            text = getString(R.string.connect_action)
            textSize = 16f
            minHeight = dp(48)
            setTextColor(Color.WHITE)
            backgroundTintList = ColorStateList.valueOf(Color.rgb(79, 70, 229))
            isAllCaps = false
            setOnClickListener { connect(input.text.toString(), errorView) }
        }
        input.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO) {
                connect(input.text.toString(), errorView)
                true
            } else {
                false
            }
        }
        val note = TextView(this).apply {
            text = getString(R.string.connect_storage_note)
            textSize = 13f
            setTextColor(Color.rgb(95, 94, 104))
            setLineSpacing(0f, 1.15f)
        }

        addFull(column, title)
        addFull(column, intro, 12)
        addFull(column, label, 24)
        addFull(column, input, 6)
        addFull(column, errorView, 8)
        addFull(column, button, 20)
        addFull(column, note, 16)
        scroll.addView(column)
        root.addView(scroll, FrameLayout.LayoutParams(MATCH, MATCH))
    }

    private fun addFull(column: LinearLayout, view: View, topMarginDp: Int = 0) {
        column.addView(
            view,
            LinearLayout.LayoutParams(MATCH, ViewGroup.LayoutParams.WRAP_CONTENT).apply {
                topMargin = dp(topMarginDp)
            }
        )
    }

    private fun connect(raw: String, errorView: TextView) {
        val parsed = try {
            InstanceUrl.normalize(raw)
        } catch (e: IllegalArgumentException) {
            errorView.text = e.message ?: "That URL is not valid."
            errorView.visibility = View.VISIBLE
            return
        }
        if (parsed.isCleartext && !InstanceUrl.isPrivateHost(parsed.host)) {
            errorView.text =
                "Plain http:// is only allowed for private, link-local or loopback addresses. Use https:// for public servers."
            errorView.visibility = View.VISIBLE
            return
        }
        errorView.visibility = View.GONE
        if (parsed.isCleartext) {
            val dialog = AlertDialog.Builder(this)
                .setTitle(R.string.http_warning_title)
                .setMessage(getString(R.string.http_warning_message, parsed.host))
                .setPositiveButton(R.string.http_warning_continue) { _, _ -> saveAndLoad(parsed) }
                .setNegativeButton(R.string.cancel, null)
                .create()
            dialog.setOnShowListener {
                dialog.getButton(AlertDialog.BUTTON_POSITIVE)
                    ?.setTextColor(Color.rgb(179, 38, 30))
            }
            dialog.show()
        } else {
            saveAndLoad(parsed)
        }
    }

    private fun saveAndLoad(parsed: InstanceUrl.Parsed) {
        prefs.edit().putString(KEY_URL, parsed.baseUrl).apply()
        loadInstance(parsed)
    }

    private fun loadInstance(parsed: InstanceUrl.Parsed) {
        releaseWebView()
        val wv = WebView(this)
        configureWebView(wv, parsed)
        webView = wv
        root.removeAllViews()
        val screen = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val topBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = android.view.Gravity.CENTER_VERTICAL
            setPadding(dp(12), 0, dp(4), 0)
            setBackgroundColor(Color.rgb(247, 246, 250))
        }
        val originLabel = TextView(this).apply {
            text = parsed.origin
            textSize = 13f
            setTextColor(Color.rgb(60, 59, 64))
            isSingleLine = true
            ellipsize = TextUtils.TruncateAt.END
        }
        val reloadButton = topBarButton(R.string.menu_reload) { webView?.reload() }
        val changeButton = topBarButton(R.string.menu_change_server) { confirmChangeServer() }
        topBar.addView(originLabel, LinearLayout.LayoutParams(0, WRAP, 1f))
        topBar.addView(reloadButton)
        topBar.addView(changeButton)
        screen.addView(topBar, LinearLayout.LayoutParams(MATCH, dp(48)))
        screen.addView(wv, LinearLayout.LayoutParams(MATCH, 0, 1f))
        root.addView(screen, FrameLayout.LayoutParams(MATCH, MATCH))
        wv.loadUrl(parsed.baseUrl + "/")
    }

    private fun topBarButton(labelRes: Int, onClick: () -> Unit): Button =
        Button(this).apply {
            text = getString(labelRes)
            textSize = 13f
            isAllCaps = false
            minHeight = dp(48)
            minWidth = 0
            minimumWidth = 0
            setPadding(dp(10), 0, dp(10), 0)
            setTextColor(Color.rgb(79, 70, 229))
            backgroundTintList = ColorStateList.valueOf(Color.TRANSPARENT)
            setOnClickListener { onClick() }
        }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView(wv: WebView, parsed: InstanceUrl.Parsed) {
        wv.setBackgroundColor(Color.WHITE)
        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            @Suppress("DEPRECATION")
            allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            allowUniversalAccessFromFileURLs = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            setSupportMultipleWindows(false)
            javaScriptCanOpenWindowsAutomatically = false
            builtInZoomControls = false
            displayZoomControls = false
        }
        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(wv, false)
        }
        wv.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest): Boolean {
                val url = request.url
                if (InstanceUrl.originOf(url.toString()) == parsed.origin) return false
                if (url.scheme == "http" || url.scheme == "https") openExternal(url)
                return true
            }

            override fun onReceivedHttpAuthRequest(
                view: WebView?,
                handler: HttpAuthHandler,
                host: String?,
                realm: String?
            ) {
                handler.cancel()
            }

            override fun onReceivedSslError(view: WebView?, handler: SslErrorHandler, error: SslError) {
                handleSslError(handler, error)
            }
        }
        wv.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                pendingFileCallback?.onReceiveValue(null)
                pendingFileCallback = filePathCallback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "*/*"
                    if (fileChooserParams.mode == FileChooserParams.MODE_OPEN_MULTIPLE) {
                        putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                    }
                }
                return try {
                    @Suppress("DEPRECATION")
                    startActivityForResult(intent, REQ_FILE_CHOOSER)
                    true
                } catch (_: Exception) {
                    pendingFileCallback = null
                    filePathCallback.onReceiveValue(null)
                    false
                }
            }
        }
        wv.setDownloadListener { url, _, _, _, _ ->
            // shortcut: jsPDF/CSV blob: downloads never reach DownloadListener; http(s) downloads hand off to the system browser until a scoped in-app download bridge exists.
            val uri = Uri.parse(url)
            if (uri.scheme == "http" || uri.scheme == "https") openExternal(uri)
        }
    }

    private fun handleSslError(handler: SslErrorHandler, error: SslError) {
        val host = InstanceUrl.hostOf(error.url) ?: Uri.parse(error.url).host ?: "unknown host"
        // Only the configured instance may be trusted; an SSL error from any
        // other origin is cancelled without a dialog.
        val currentUrl = prefs.getString(KEY_URL, null)
        if (currentUrl == null || InstanceUrl.originOf(error.url) != InstanceUrl.originOf(currentUrl)) {
            handler.cancel()
            return
        }
        val fingerprint = certificateFingerprint(error.certificate)
        if (fingerprint == null) {
            handler.cancel()
            if (!isFinishing) {
                AlertDialog.Builder(this)
                    .setTitle(R.string.ssl_new_title)
                    .setMessage(R.string.ssl_unavailable)
                    .setPositiveButton(R.string.ok, null)
                    .show()
            }
            return
        }
        val pinKey = PIN_PREFIX + host
        val pinned = prefs.getString(pinKey, null)
        if (pinned != null) {
            // A trusted self-signed certificate fails as SSL_UNTRUSTED. Expired,
            // not-yet-valid or hostname-mismatched certs are never auto-accepted.
            if (pinned == fingerprint && error.primaryError == SslError.SSL_UNTRUSTED) {
                handler.proceed()
                return
            }
            handler.cancel()
            if (sslDialogShowing || isFinishing) return
            sslDialogShowing = true
            AlertDialog.Builder(this)
                .setTitle(R.string.ssl_mismatch_title)
                .setMessage(getString(R.string.ssl_mismatch_message, host, fingerprint))
                .setPositiveButton(R.string.ok) { _, _ -> sslDialogShowing = false }
                .setOnCancelListener { sslDialogShowing = false }
                .show()
            return
        }
        if (sslDialogShowing) {
            handler.cancel()
            return
        }
        sslDialogShowing = true
        AlertDialog.Builder(this)
            .setTitle(R.string.ssl_new_title)
            .setMessage(getString(R.string.ssl_new_message, host, fingerprint))
            .setPositiveButton(R.string.ssl_trust) { _, _ ->
                prefs.edit().putString(pinKey, fingerprint).apply()
                sslDialogShowing = false
                handler.proceed()
            }
            .setNegativeButton(R.string.cancel) { _, _ ->
                sslDialogShowing = false
                handler.cancel()
            }
            .setOnCancelListener {
                sslDialogShowing = false
                handler.cancel()
            }
            .show()
    }

    private fun certificateFingerprint(certificate: SslCertificate?): String? {
        val der = certificate?.let {
            SslCertificate.saveState(it).getByteArray("x509-certificate")
        } ?: return null
        if (der.isEmpty()) return null
        return CertFingerprint.sha256(der)
    }

    @Suppress("DEPRECATION")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != REQ_FILE_CHOOSER) return
        val callback = pendingFileCallback ?: return
        pendingFileCallback = null
        if (resultCode != RESULT_OK || data == null) {
            callback.onReceiveValue(null)
            return
        }
        val clip = data.clipData
        val uris: Array<Uri>? = when {
            clip != null -> Array(clip.itemCount) { clip.getItemAt(it).uri }
            data.data != null -> arrayOf(data.data!!)
            else -> null
        }
        callback.onReceiveValue(uris)
    }

    private fun confirmChangeServer() {
        AlertDialog.Builder(this)
            .setTitle(R.string.change_server_title)
            .setMessage(R.string.change_server_message)
            .setPositiveButton(R.string.change_server_confirm) { _, _ -> changeServer() }
            .setNegativeButton(R.string.cancel, null)
            .show()
    }

    private fun changeServer() {
        // Ask the page to drop IndexedDB, Cache Storage and service workers before
        // teardown: WebStorage.deleteAllData() does not cover any of them.
        webView?.evaluateJavascript(
            "(function(){try{if(indexedDB.databases){indexedDB.databases().then(function(ds){ds.forEach(function(d){if(d.name)indexedDB.deleteDatabase(d.name)})})}}catch(e){}" +
                "try{if(window.caches){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k)})})}}catch(e){}" +
                "try{if(navigator.serviceWorker){navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister()})})}}catch(e){}})()",
            null
        )
        Handler(Looper.getMainLooper()).postDelayed({ finishChangeServer() }, 250)
    }

    private fun finishChangeServer() {
        webView?.clearCache(true)
        releaseWebView()
        CookieManager.getInstance().apply {
            removeAllCookies(null)
            flush()
        }
        WebStorage.getInstance().deleteAllData()
        WebViewDatabase.getInstance(this).apply {
            clearFormData()
            @Suppress("DEPRECATION")
            clearHttpAuthUsernamePassword()
        }
        cacheDir.listFiles()?.forEach { it.deleteRecursively() }
        val editor = prefs.edit()
        editor.remove(KEY_URL)
        prefs.all.keys.filter { it.startsWith(PIN_PREFIX) }.forEach { editor.remove(it) }
        editor.apply()
        showConnectScreen()
    }

    private fun releaseWebView() {
        pendingFileCallback?.onReceiveValue(null)
        pendingFileCallback = null
        webView?.let { view ->
            view.stopLoading()
            (view.parent as? ViewGroup)?.removeView(view)
            view.destroy()
        }
        webView = null
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        val view = webView
        if (view != null && view.canGoBack()) {
            view.goBack()
            return
        }
        super.onBackPressed()
    }

    override fun onDestroy() {
        releaseWebView()
        super.onDestroy()
    }

    private fun openExternal(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(this, R.string.link_no_handler, Toast.LENGTH_SHORT).show()
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).roundToInt()

    companion object {
        private const val PREFS = "zakapp"
        private const val KEY_URL = "instance_url"
        private const val PIN_PREFIX = "tls_pin_"
        private const val REQ_FILE_CHOOSER = 1001
        private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
        private const val WRAP = ViewGroup.LayoutParams.WRAP_CONTENT
    }
}
