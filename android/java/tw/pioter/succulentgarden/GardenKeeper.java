package tw.pioter.succulentgarden;

import android.annotation.SuppressLint;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Consumer;

/**
 * Authority for this installation. No JS interface in the visible page can
 * supply an inventory, a game clock, a wallet amount or a purchase proof.
 * Only the packaged rulebook has access to the decrypted checkpoint.
 */
final class GardenKeeper {
    private static final String RULES = "https://rules.succulent.invalid";
    private static final String PAUSED = "無法核對本機存檔，已保留原檔。請重新開啟花園。";
    private static final String RECOVER = "無法接回，請核對備份檔、版本及換機碼。原存檔沒有變更。";
    private static final ExecutorService IO = Executors.newSingleThreadExecutor();
    private final MainActivity activity;
    private final GardenVault vault;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final WebView engine;
    private final ArrayDeque<Job> pending = new ArrayDeque<>();
    private boolean pageReady, loaded, running;
    private volatile boolean closed;
    private volatile String account;
    private GardenVault.Record record;
    private GardenWallet wallet;
    private static final class Job {
        final JSONObject action;
        final int seq;
        final JavaScriptReplyProxy page;
        final Consumer<Boolean> verified;
        Job(JSONObject action, int seq, JavaScriptReplyProxy page, Consumer<Boolean> verified) {
            this.action = action;
            this.seq = seq;
            this.page = page;
            this.verified = verified;
        }
        void respond(String value, String error) {
            if (verified != null) { verified.accept(error == null); return; }
            if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
            try {
                page.postMessage("{\"seq\":" + seq + (error != null ?
                        ",\"error\":" + JSONObject.quote(error) : ",\"result\":" + value) + "}");
            } catch (RuntimeException navigated) { /* A later join reads the checkpoint. */ }
        }
    }
    @SuppressLint("SetJavaScriptEnabled")
    GardenKeeper(MainActivity activity, WebView page, String appOrigin) {
        this.activity = activity;
        vault = new GardenVault(activity);
        engine = new WebView(activity);
        WebSettings settings = engine.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setDomStorageEnabled(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        engine.setWebViewClient(new RulesClient());
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(page, "GardenKeeper", Collections.singleton(appOrigin),
                    (view, message, source, mainFrame, reply) -> {
                        if (!mainFrame || !"https".equals(source.getScheme())
                                || !Uri.parse(appOrigin).getHost().equals(source.getHost())
                                || (source.getPort() != -1 && source.getPort() != 443)) return;
                        String text = message.getData();
                        if (text == null || text.length() > 12000) return;
                        try {
                            JSONObject packet = new JSONObject(text);
                            int seq = packet.getInt("seq");
                            JSONObject action = packet.getJSONObject("action");
                            if (seq <= 0 || packet.length() != 2) return;
                            Job job = new Job(action, seq, reply, null);
                            if (closed) job.respond(null, PAUSED);
                            else submit(job);
                        } catch (JSONException invalid) { /* Only structured requests are allowed. */ }
                    });
        }
    }

    String account() { return account; }
    void verified(JSONObject proof, Consumer<Boolean> done) {
        // Called by native Play verification only. Web commands cannot set this callback.
        main.post(() -> {
            if (closed) done.accept(false);
            else submit(new Job(proof, 0, null, done));
        });
    }
    private boolean requested;
    private void submit(Job job) {
        if (pending.size() >= 24) { job.respond(null, "正在儲存，請稍候。"); return; }
        pending.addLast(job);
        if (!requested) {
            requested = true;
            IO.execute(() -> {
                try {
                    GardenVault.verifyApplication(activity);
                    main.post(() -> { if (!closed) engine.loadUrl(RULES + "/"); });
                } catch (Exception invalidPackage) { main.post(this::halt); }
            });
        } else drain();
    }
    private final class RulesClient extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            // Both exact URLs are supplied from the signed package. No request
            // can fall through to the network, including an unexpected redirect.
            if ("GET".equals(request.getMethod())) {
                String url = request.getUrl().toString();
                if (request.isForMainFrame() && (RULES + "/").equals(url)) {
                    String html = "<!doctype html><meta charset=utf-8><meta http-equiv=Content-Security-Policy "
                            + "content=\"default-src 'none'; script-src 'self'; base-uri 'none'; form-action 'none'\">"
                            + "<script src=\"/keeper.js\"></script>";
                    return new WebResourceResponse("text/html", "UTF-8",
                            new ByteArrayInputStream(html.getBytes(StandardCharsets.UTF_8)));
                }
                if (!request.isForMainFrame() && (RULES + "/keeper.js").equals(url)) {
                    try {
                        return new WebResourceResponse("application/javascript", "UTF-8",
                                activity.getAssets().open("keeper.js"));
                    } catch (IOException missing) { /* Fail closed. */ }
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return true; }
        @Override public void onPageFinished(WebView view, String url) {
            if (closed || !url.equals(RULES + "/")) return;
            pageReady = true;
            drain();
        }
        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (!closed) halt();
            return true;
        }
    }
    private void halt() {
        if (closed) return;
        closed = true;
        for (Job job : pending) job.respond(null, PAUSED);
        pending.clear();
        engine.destroy();
    }
    void close() { halt(); }
    private void finish(String reply, String error) {
        if (closed) return;
        Job job = pending.removeFirst();
        running = false;
        job.respond(reply, error);
        drain();
    }
    private void fail(String msg) {
        if (closed) return;
        loaded = false;
        account = null;
        finish(null, msg);
    }
    private void drain() {
        if (closed || !pageReady || running || pending.isEmpty()) return;
        running = true;
        if (loaded) { dispatch(); return; }
        IO.execute(() -> {
            try {
                GardenVault.Record saved = vault.load();
                main.post(() -> loadState(saved, null));
            } catch (Exception corrupt) { main.post(() -> fail(PAUSED)); }
        });
    }
    private void loadState(GardenVault.Record saved, String imported) {
        if (closed) return;
        String clear = imported != null ? imported : saved == null ? "" : saved.clear;
        String method = imported == null ? "load" : "transfer";
        engine.evaluateJavascript("runGardenRule('" + method + "'," + JSONObject.quote(clear) + ",0)", result ->
            IO.execute(() -> {
                try {
                    String text = (String) new JSONTokener(result).nextValue();
                    JSONObject ack = new JSONObject(text);
                    if (!ack.optBoolean("ready")) throw new IOException();
                    long step = ack.getLong("step");
                    GardenWallet verified = clear.isEmpty() ? null :
                            new GardenWallet(clear, step, ack.getString("account"));
                    GardenVault.Record current = saved;
                    if (imported == null) {
                        if (step != (saved == null ? 0 : saved.step)) throw new IOException();
                    } else {
                        if (saved != null || vault.load() != null) throw new IOException();
                        current = vault.commit(null, step, true, clear);
                    }
                    GardenVault.Record accepted = current;
                    String response = imported == null ? null : describe(accepted, true);
                    main.post(() -> {
                        if (closed) return;
                        record = accepted;
                        wallet = verified;
                        account = ack.optString("account", "");
                        loaded = true;
                        if (imported != null) finish(response, null);
                        else dispatch();
                    });
                } catch (Exception invalid) { main.post(() -> fail(imported == null ? PAUSED : RECOVER)); }
            }));
    }
    private String describe(GardenVault.Record r, boolean restored) throws JSONException {
        if (r == null) return "{\"joined\":false}";
        JSONObject me = new JSONObject(r.clear).getJSONObject("me");
        return new JSONObject().put("joined", true).put("restored", restored)
                .put("count", me.getJSONArray("plants").length()).put("time", me.getLong("savedAt")).toString();
    }
    private void dispatch() {
        Job job = pending.element();
        if (job.verified == null) {
            String which = job.action.optString("op");
            if ("info".equals(which)) {
                IO.execute(() -> {
                    try {
                        String response = describe(record, false);
                        main.post(() -> finish(response, null));
                    } catch (Exception e) { main.post(() -> fail(PAUSED)); }
                });
                return;
            }
            if ("archive".equals(which)) {
                if (record == null) finish(null, "還沒有花園，先種下第一盆吧。");
                else activity.pickHandoff(true, this::saveArchive);
                return;
            }
            if ("restore".equals(which)) {
                if (record != null) finish(null, "已經有花園，無法覆蓋目前進度。");
                else activity.pickHandoff(false, uri -> restoreArchive(uri, job.action.optString("code")));
                return;
            }
        }
        String operation = job.verified == null ? "apply" : "play";
        String safe = JSONObject.quote(job.action.toString());
        int boot = -1;
        try { boot = Settings.Global.getInt(activity.getContentResolver(), Settings.Global.BOOT_COUNT, -1); }
        catch (SecurityException unsupported) { /* Fallback to device wall time. */ }
        String clock = "{boot:" + boot + ",elapsed:" + SystemClock.elapsedRealtime()
                + ",wall:" + System.currentTimeMillis() + "}";
        String script = "runGardenRule('" + operation + "',JSON.parse(" + safe + ")," + clock + ")";
        engine.evaluateJavascript(script, result -> IO.execute(() -> process(result, job)));
    }
    private void process(String encoded, Job job) {
        try {
            String result = (String) new JSONTokener(encoded).nextValue();
            int divider = result.indexOf('\n');
            if (divider < 0) {
                String error = new JSONObject(result).getString("error");
                main.post(() -> finish(null, error));
                return;
            }
            JSONObject meta = new JSONObject(result.substring(0, divider));
            int end = result.indexOf('\n', divider + 1);
            String response = result.substring(end + 1);
            boolean changed = meta.getBoolean("changed");
            long step = meta.getLong("step");
            String owner = meta.getString("account");
            if (record != null && !owner.equals(account)) throw new IOException();
            if (closed) return;
            String clear = changed ? result.substring(divider + 1, end) : null;
            GardenWallet next = changed ? new GardenWallet(clear, step, owner) : wallet;
            boolean rotate = changed && next.checkTransition(wallet, job.action, job.verified != null);
            GardenVault.Record saved = changed ? vault.commit(record, step, rotate || meta.getBoolean("rotate"), clear) : record;
            if (saved == null || step != saved.step) throw new IOException();
            main.post(() -> {
                if (closed) return;
                record = saved;
                wallet = next;
                account = owner;
                finish(response, null);
            });
        } catch (Exception invalid) {
            main.post(() -> fail(PAUSED));
        }
    }
    private static boolean selected(Uri uri) { return uri != null && "content".equals(uri.getScheme()); }
    private void saveArchive(Uri uri) {
        if (!selected(uri)) { finish("{\"cancelled\":true}", null); return; }
        IO.execute(() -> {
            try {
                GardenVault.Handoff transfer = vault.archive(record);
                try (OutputStream out = activity.getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new IOException();
                    out.write(transfer.bytes);
                }
                String result = new JSONObject().put("code", transfer.code).toString();
                main.post(() -> finish(result, null));
            } catch (Exception err) {
                main.post(() -> finish(null, "備份未儲存，請確認有足夠空間後再試。"));
            }
        });
    }
    private void restoreArchive(Uri uri, String code) {
        if (!selected(uri)) { finish("{\"cancelled\":true}", null); return; }
        IO.execute(() -> {
            try (InputStream in = activity.getContentResolver().openInputStream(uri)) {
                if (in == null) throw new IOException();
                JSONObject portable = new JSONObject(vault.openHandoff(GardenVault.readLimited(in), code));
                portable.remove("deviceTime");
                String value = portable.toString();
                main.post(() -> loadState(null, value));
            } catch (Exception err) { main.post(() -> finish(null, RECOVER)); }
        });
    }
}
