package tw.pioter.succulentgarden;

import android.app.Activity;
import android.net.Uri;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import android.webkit.WebView;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;

/**
 * One-time Google Play products. The page can select a product but cannot
 * supply a purchase token, name its reward, or credit a wallet. No JavaScript
 * interface is installed for unsupported WebViews or untrusted origins.
 */
final class PlayCoffee {
    private static final String INAPP = BillingClient.ProductType.INAPP;
    private static final int OK = BillingClient.BillingResponseCode.OK;
    private static final String[] IDS = {"garden_coffee_30", "garden_coffee_60", "garden_coffee_100"};
    private final Activity activity;
    private final String origin;
    private final GardenKeeper keeper;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Map<String, ProductDetails> products = new HashMap<>();
    private final Map<String, ProductDetails.OneTimePurchaseOfferDetails> offers = new HashMap<>();
    private final Set<String> settling = new HashSet<>();
    private final Set<String> pending = new HashSet<>();
    private JavaScriptReplyProxy page;
    private BillingClient billing;
    private String account;
    private boolean connecting, launched, closed, querying, restored;
    private int generation;

    PlayCoffee(Activity activity, WebView web, String origin, GardenKeeper keeper) {
        this.keeper = keeper;
        this.activity = activity;
        this.origin = origin;
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        WebViewCompat.addWebMessageListener(web, "GardenPlay", Collections.singleton(origin),
                (view, message, source, main, reply) -> {
                    // Some WebViews include the default port or a trailing slash.
                    if (!main || closed || !"https".equals(source.getScheme()) ||
                            !Uri.parse(origin).getHost().equals(source.getHost()) ||
                            (source.getPort() != -1 && source.getPort() != 443)) return;
                    String raw = message.getData();
                    if (raw == null || raw.length() > 240) return;
                    try {
                        JSONObject request = new JSONObject(raw);
                        String op = request.optString("op");
                        String user = request.optString("account");
                        if ("leave".equals(op)) { leave(); return; }
                        if (!user.matches("[a-f0-9]{64}") || !user.equals(keeper.account())) return;
                        if ("prepare".equals(op)) {
                            if (!user.equals(account)) leave();
                            account = user;
                            page = reply;
                            connect();
                        } else if ("buy".equals(op) && user.equals(account) && web.hasWindowFocus()) {
                            buy(request.optString("sku"));
                        }
                    } catch (JSONException invalid) { /* Ignore malformed messages. */ }
                });
    }

    private void emit(String state) {
        if (closed || page == null || account == null) return;
        try {
            JSONObject out = new JSONObject().put("state", state).put("account", account);
            JSONArray rows = new JSONArray();
            if ("catalog".equals(state)) {
                for (String id : IDS) {
                    ProductDetails.OneTimePurchaseOfferDetails offer = offers.get(id);
                    if (offer != null) rows.put(new JSONObject().put("sku", id)
                            .put("price", offer.getPriceAmountMicros() / 1000000L));
                }
            }
            if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                page.postMessage(out.put("rows", rows).toString());
            }
        } catch (JSONException | IllegalStateException ignored) { /* Page closed. */ }
    }
    private boolean current(int round) {
        return !closed && account != null && generation == round && !activity.isDestroyed();
    }
    private void connect() {
        if (connecting || closed || account == null) return;
        if (billing != null && billing.isReady()) { refresh(); return; }
        if (billing == null) {
            billing = BillingClient.newBuilder(activity)
                    .setListener((r, items) -> activity.runOnUiThread(() -> updated(r, items)))
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder()
                            .enableOneTimeProducts().build())
                    .enableAutoServiceReconnection().build();
        }
        connecting = true;
        final int round = generation;
        billing.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                activity.runOnUiThread(() -> {
                    if (!current(round)) return;
                    connecting = false;
                    if (result.getResponseCode() == OK) refresh();
                    else emit("unavailable");
                });
            }
            @Override public void onBillingServiceDisconnected() {
                activity.runOnUiThread(() -> {
                    if (!current(round)) return;
                    connecting = false;
                    emit("disconnected");
                });
            }
        });
    }
    private void refresh() {
        if (closed || account == null || billing == null || !billing.isReady()) return;
        List<QueryProductDetailsParams.Product> wanted = new ArrayList<>();
        for (String id : IDS) {
            wanted.add(QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(id).setProductType(INAPP).build());
        }
        final int round = generation;
        billing.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(wanted).build(),
                (result, details) -> activity.runOnUiThread(() -> {
                    if (!current(round)) return;
                    offers.clear();
                    products.clear();
                    if (result.getResponseCode() == OK) {
                        for (ProductDetails p : details.getProductDetailsList()) {
                            if (!INAPP.equals(p.getProductType()) || !known(p.getProductId())) continue;
                            List<ProductDetails.OneTimePurchaseOfferDetails> choices =
                                    p.getOneTimePurchaseOfferDetailsList();
                            if (choices == null) continue;
                            for (ProductDetails.OneTimePurchaseOfferDetails item : choices) {
                                // Only show a regular, Taiwan-dollar, single-purchase option.
                                if (!"TWD".equals(item.getPriceCurrencyCode())
                                        || item.getRentalDetails() != null || item.getPreorderDetails() != null
                                        || item.getOfferId() != null || item.getPriceAmountMicros() <= 0
                                        || item.getPriceAmountMicros() % 1000000L != 0
                                        || item.getPriceAmountMicros() > 100000000L
                                        || item.getOfferToken() == null || item.getOfferToken().isEmpty()) continue;
                                offers.put(p.getProductId(), item);
                                products.put(p.getProductId(), p);
                                break;
                            }
                        }
                    }
                    emit(offers.isEmpty() ? "unavailable" : "catalog");
                }));
        restore();
    }
    private static boolean known(String sku) {
        for (String id : IDS) if (id.equals(sku)) return true;
        return false;
    }
    private void buy(String sku) {
        if (closed || launched || !settling.isEmpty() || activity.isFinishing()) return;
        if (!restored || querying || !pending.isEmpty()) { emit("pending"); return; }
        ProductDetails product = products.get(sku);
        ProductDetails.OneTimePurchaseOfferDetails offer = offers.get(sku);
        if (billing == null || !billing.isReady() || product == null || offer == null) {
            emit("unavailable");
            return;
        }
        BillingFlowParams.ProductDetailsParams choice = BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(product).setOfferToken(offer.getOfferToken()).build();
        BillingFlowParams request = BillingFlowParams.newBuilder().setObfuscatedAccountId(account)
                .setProductDetailsParamsList(Collections.singletonList(choice)).build();
        launched = true;
        emit("inPlay");
        BillingResult r = billing.launchBillingFlow(activity, request);
        if (r.getResponseCode() != OK) updated(r, null);
    }
    private void updated(BillingResult result, List<Purchase> purchases) {
        launched = false;
        if (closed || account == null) return;
        int code = result.getResponseCode();
        if (code == OK && purchases != null && !purchases.isEmpty()) {
            for (Purchase p : purchases) process(p);
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            emit("cancelled");
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            emit("checking");
            restore();
        } else emit("disconnected");
    }
    private void restore() {
        if (closed || account == null || querying || billing == null || !billing.isReady()) return;
        querying = true;
        final int round = generation;
        billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(INAPP).build(),
                (r, items) -> activity.runOnUiThread(() -> {
                    if (!current(round)) return;
                    querying = false;
                    restored = r.getResponseCode() == OK;
                    if (!restored) { emit("disconnected"); return; }
                    pending.clear();
                    for (Purchase item : items) process(item);
                    if (!launched && settling.isEmpty() && pending.isEmpty()) emit("ready");
                }));
    }
    private void process(Purchase p) {
        List<String> list = p.getProducts();
        if (list.size() != 1 || !known(list.get(0)) || p.getQuantity() != 1) return;
        String token = p.getPurchaseToken();
        if (p.getAccountIdentifiers() == null ||
                !account.equals(p.getAccountIdentifiers().getObfuscatedAccountId())) {
            pending.add(token);
            emit("otherGarden");
            return;
        }
        if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
            pending.add(token);
            emit("pending");
            return;
        }
        if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED || !settling.add(token)) return;
        pending.remove(token);
        final String owner = account;
        final int round = generation;
        emit("checking");
        executor.execute(() -> {
            String outcome = submit(token, owner);
            activity.runOnUiThread(() -> {
                if (!current(round)) return;
                settling.remove(token);
                if (!"saved".equals(outcome)) pending.add(token);
                emit(outcome);
            });
        });
    }

    private String submit(String token, String owner) {
        boolean saved = false;
        try {
            JSONObject proof = call("verify", token, owner, null);
            String id = GardenVault.digestHex(token.getBytes(StandardCharsets.UTF_8));
            String confirmation = proof.getString("confirmation");
            int amount = proof.getInt("amount");
            if (!id.equals(proof.getString("id")) || !owner.equals(proof.getString("account"))
                    || !confirmation.matches("[a-f0-9]{64}") || amount < 1 || amount > 10000)
                return "retry";
            CompletableFuture<Boolean> written = new CompletableFuture<>();
            keeper.verified(new JSONObject().put("account", owner).put("id", id)
                    .put("amount", amount), written::complete);
            saved = written.get(25, TimeUnit.SECONDS);
            if (!saved) return "retry";
            return call("finish", token, owner, confirmation).optBoolean("consumed") ?
                    "saved" : "finishing";
        } catch (Exception unavailable) { return saved ? "finishing" : "retry"; }
    }

    private JSONObject call(String command, String token, String owner, String confirmation) throws Exception {
        HttpsURLConnection conn = (HttpsURLConnection) new URL(origin + "/api/coffee").openConnection();
        try {
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(35000);
            conn.setInstanceFollowRedirects(false);
            conn.setDoOutput(true);
            conn.setUseCaches(false);
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            JSONObject request = new JSONObject().put("op", command).put("account", owner).put("token", token);
            if (confirmation != null) request.put("confirmation", confirmation);
            byte[] body = request.toString().getBytes(StandardCharsets.UTF_8);
            conn.setFixedLengthStreamingMode(body.length);
            try (OutputStream out = conn.getOutputStream()) { out.write(body); }
            if (conn.getResponseCode() != 200) throw new java.io.IOException();
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            try (InputStream in = conn.getInputStream()) {
                byte[] chunk = new byte[256];
                for (int len; (len = in.read(chunk)) != -1;) {
                    if (bytes.size() + len > 2048) throw new java.io.IOException();
                    bytes.write(chunk, 0, len);
                }
            }
            return new JSONObject(bytes.toString("UTF-8"));
        } finally { conn.disconnect(); }
    }
    void resume() {
        if (!closed && account != null && !launched && settling.isEmpty()) {
            if (billing != null && billing.isReady()) restore();
            else connect();
        }
    }
    void leave() {
        ++generation;
        account = null;
        page = null;
        offers.clear();
        products.clear();
        pending.clear();
        settling.clear();
        restored = launched = connecting = querying = false;
        if (billing != null) { billing.endConnection(); billing = null; }
    }
    void close() {
        closed = true;
        leave();
        executor.shutdown();
    }
}
