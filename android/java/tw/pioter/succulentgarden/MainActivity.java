package tw.pioter.succulentgarden;

import android.annotation.SuppressLint;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.res.AssetManager;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.view.ViewGroup;
import android.view.WindowInsets;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Consumer;

/** All garden assets, commands and save data stay on this installation. */
public final class MainActivity extends ComponentActivity {
    private static final String HOST = "yaya-succulent-island-test-1214.vercel.app";
    private static final String ORIGIN = "https://" + HOST;
    private static final String HOME = ORIGIN + "/?welcome";
    private final ActivityResultLauncher<String> photoTarget = registerForActivityResult(
            new ActivityResultContracts.CreateDocument("image/png"), this::writePhoto);
    private static final String PHOTO_PREFIX = "data:image/png;base64,";
    private FrameLayout root;
    private WebView garden;
    private PlayCoffee coffee;
    private GardenKeeper keeper;
    private Consumer<Uri> transferCallback;
    private final ActivityResultLauncher<String> archiveTarget = registerForActivityResult(
            new ActivityResultContracts.CreateDocument("application/octet-stream"), this::selectedHandoff);
    private final ActivityResultLauncher<String[]> archiveSource = registerForActivityResult(
            new ActivityResultContracts.OpenDocument(), this::selectedHandoff);
    void pickHandoff(boolean save, Consumer<Uri> callback) {
        if (transferCallback != null) { callback.accept(null); return; }
        transferCallback = callback;
        try {
            if (save) archiveTarget.launch("多肉花園-" + System.currentTimeMillis() + ".garden");
            else archiveSource.launch(new String[]{"*/*"});
        } catch (RuntimeException unavailable) { selectedHandoff(null); }
    }
    private void selectedHandoff(Uri uri) {
        Consumer<Uri> callback = transferCallback;
        transferCallback = null;
        if (callback != null) callback.accept(uri);
    }
    private byte[] pendingPhoto;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(0xff183f35);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets edge = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(edge.left, edge.top, edge.right, edge.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() { back(); }
        });
        WebView.setWebContentsDebuggingEnabled(
                (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        openGarden();
    }

    // The three.js client needs scripts. Only APK resources can become a
    // document or script. Even a direct API request is denied in this page.
    @SuppressLint("SetJavaScriptEnabled")
    private void openGarden() {
        WebView w = new WebView(this);
        garden = w;
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WebSettings cfg = w.getSettings();
        cfg.setJavaScriptEnabled(true);
        cfg.setUserAgentString(cfg.getUserAgentString() + " GardenSolo/1.1");
        cfg.setDomStorageEnabled(true);
        cfg.setAllowContentAccess(false);
        cfg.setAllowFileAccess(false);
        cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        cfg.setSafeBrowsingEnabled(true);
        cfg.setJavaScriptCanOpenWindowsAutomatically(false);
        cfg.setMediaPlaybackRequiresUserGesture(true);
        CookieManager.getInstance().setAcceptCookie(false);
        CookieManager.getInstance().setAcceptThirdPartyCookies(w, false);
        w.setBackgroundColor(0xff183f35);
        w.setWebViewClient(new GardenClient());
        w.setWebChromeClient(new WebChromeClient());
        w.setDownloadListener((url, ua, cd, type, bytes) -> savePhoto(url));
        root.addView(w, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        keeper = new GardenKeeper(this, w, ORIGIN);
        if (BuildConfig.PLAY_ENABLED) coffee = new PlayCoffee(this, w, ORIGIN, keeper);
        w.loadUrl(HOME);
    }

    private static boolean sameOrigin(Uri url) {
        return "https".equals(url.getScheme()) && HOST.equals(url.getEncodedAuthority());
    }
    private static boolean homePath(String path) {
        return "/".equals(path) || "/index.html".equals(path);
    }
    private static WebResourceResponse deny() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private final class GardenClient extends WebViewClient {
        @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap icon) {
            if (coffee != null) coffee.leave();
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            Uri target = req.getUrl();
            if (sameOrigin(target)) return !homePath(target.getEncodedPath());
            if (req.hasGesture() && req.isForMainFrame()
                    && "https".equals(target.getScheme()) && target.getUserInfo() == null) {
                try { startActivity(new Intent(Intent.ACTION_VIEW, target)); }
                catch (android.content.ActivityNotFoundException ignored) { toast("找不到可開啟連結的瀏覽器"); }
            }
            return true;
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest req) {
            Uri url = req.getUrl();
            if (!sameOrigin(url)) return deny();
            String path = url.getEncodedPath();
            if (!"GET".equals(req.getMethod()) || path == null) return deny();
            String asset, mime;
            if (homePath(path)) { asset = "index.html"; mime = "text/html"; }
            else if (req.isForMainFrame()) return deny();
            else if ("/garden.js".equals(path) || "/care.js".equals(path)) {
                asset = path.substring(1); mime = "application/javascript";
            } else if ("/music/out/sounds.json".equals(path)) {
                asset = path.substring(1); mime = "application/json";
            } else if (path.matches("/artwork/[A-Za-z0-9_-]+\\.(webp|woff2)")) {
                asset = path.substring(1); mime = path.endsWith(".webp") ? "image/webp" : "font/woff2";
            } else return deny();
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-store");
            headers.put("X-Content-Type-Options", "nosniff");
            headers.put("Referrer-Policy", "no-referrer");
            String charset = mime.startsWith("image/") || mime.startsWith("font/") ? null : "UTF-8";
            try {
                return new WebResourceResponse(mime, charset, 200, "OK", headers,
                        getAssets().open(asset, AssetManager.ACCESS_STREAMING));
            } catch (IOException missing) { return deny(); }
        }
        @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail detail) {
            if (garden == w) {
                if (coffee != null) { coffee.close(); coffee = null; }
                if (keeper != null) { keeper.close(); keeper = null; }
                transferCallback = null;
                garden = null;
            }
            root.removeView(w);
            w.destroy();
            if (!isFinishing() && !isDestroyed()) {
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle("重新打開溫室").setMessage("畫面暫停了，重新開啟後可接回本機儲存的進度。")
                        .setPositiveButton("回到首頁", (d, i) -> openGarden())
                        .setNegativeButton("離開", (d, i) -> finish())
                        .setCancelable(false).show();
            }
            return true;
        }
    }

    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
    private void savePhoto(String url) {
        if (pendingPhoto != null || url == null || !url.startsWith(PHOTO_PREFIX)
                || url.length() > 16 * 1024 * 1024) { toast("請從花園相簿儲存照片"); return; }
        try {
            byte[] bytes = Base64.decode(url.substring(PHOTO_PREFIX.length()), Base64.NO_WRAP);
            if (bytes.length < 24 || (bytes[0] & 255) != 137 || bytes[1] != 'P'
                    || bytes[2] != 'N' || bytes[3] != 'G') throw new IllegalArgumentException();
            pendingPhoto = bytes;
            photoTarget.launch("多肉園-" + System.currentTimeMillis() + ".png");
        } catch (RuntimeException invalid) { pendingPhoto = null; toast("照片暫時無法存下，請再試一次"); }
    }
    private void writePhoto(Uri to) {
        byte[] bytes = pendingPhoto;
        pendingPhoto = null;
        if (to == null) return;
        if (bytes == null || !"content".equals(to.getScheme())) { toast("請再選一次照片"); return; }
        new Thread(() -> {
            try (OutputStream out = getContentResolver().openOutputStream(to, "w")) {
                if (out == null) throw new IOException();
                out.write(bytes);
            } catch (IOException | RuntimeException e) {
                runOnUiThread(() -> toast("未儲存，請檢查剩餘空間"));
                return;
            }
            runOnUiThread(() -> toast("照片已儲存"));
        }).start();
    }
    private void back() {
        WebView w = garden;
        if (w == null) { finish(); return; }
        w.evaluateJavascript("(()=>{const d=document.querySelector('#doorSheet[open]')||document.querySelector('dialog[open]');"
                + "if(d){if(d.dispatchEvent(new Event('cancel',{cancelable:true}))&&d.open)d.close();return true;}"
                + "const h=document.getElementById('entryHall');if(h&&h.hidden){location.replace('?welcome');return true;}"
                + "return false})()", result -> {
            if (!"true".equals(result) && garden == w) moveTaskToBack(true);
        });
    }
    @Override protected void onPause() {
        if (garden != null) garden.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (garden != null) garden.onResume();
        if (coffee != null) coffee.resume();
    }
    @Override protected void onDestroy() {
        if (coffee != null) { coffee.close(); coffee = null; }
        if (keeper != null) { keeper.close(); keeper = null; }
        transferCallback = null;
        if (garden != null) {
            root.removeView(garden);
            garden.destroy();
            garden = null;
        }
        super.onDestroy();
    }
}
