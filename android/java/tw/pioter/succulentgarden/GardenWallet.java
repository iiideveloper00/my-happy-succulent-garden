package tw.pioter.succulentgarden;

import android.util.JsonReader;
import android.util.JsonToken;
import org.json.JSONObject;

import java.io.IOException;
import java.io.StringReader;

/**
 * Independent check at the Java persistence boundary. An instruction to save
 * is never authority to mint currency. Only the signed rulebook calculates a
 * new state, and this class checks the resulting income/debit before commit.
 * Scan the actual private checkpoint, not metadata supplied by the visible UI.
 */
final class GardenWallet {
    private static final long START = 150;
    private static final int[] DAILY = {3, 3, 4, 4, 6, 6, 0, 0, 9, 0};
    private static final int[] STORY = {8, 0, 10, 16, 0, 20, 0, 0};
    private static final int[] COLLECTION = {10, 0, 0, 80, 0};

    private long cash = -1, spent = -1, step = -1, revision = -1;
    private int sales = -1, awards = -1, orders = -1;
    private long lastPot;
    private String account;

    private static void require(boolean condition) throws IOException {
        if (!condition) throw new IOException("Wallet integrity");
    }

    private static long amount(JsonReader reader) throws IOException {
        require(reader.peek() == JsonToken.NUMBER);
        long value = reader.nextLong();
        require(value >= 0 && value <= 9007199254740991L);
        return value;
    }

    private static int count(JsonReader reader) throws IOException {
        reader.beginObject();
        int size = 0;
        while (reader.hasNext()) {
            reader.nextName();
            require(amount(reader) > 0);
            size++;
        }
        reader.endObject();
        return size;
    }

    private void owner(JsonReader in) throws IOException {
        in.beginObject();
        while (in.hasNext()) {
            switch (in.nextName()) {
                case "cash": cash = amount(in); break;
                case "rev": revision = amount(in); break;
                case "sold":
                    sales = 0;
                    in.beginArray();
                    while (in.hasNext()) { lastPot = amount(in); sales++; }
                    in.endArray();
                    break;
                default: in.skipValue();
            }
        }
        in.endObject();
    }

    private void ledger(JsonReader in) throws IOException {
        in.beginObject();
        while (in.hasNext()) {
            switch (in.nextName()) {
                case "spent": spent = amount(in); break;
                case "rewards": awards = count(in); break;
                default: in.skipValue();
            }
        }
        in.endObject();
    }

    GardenWallet(String clear, long expectedStep, String expectedAccount) throws IOException {
        try (JsonReader in = new JsonReader(new StringReader(clear))) {
            in.beginObject();
            while (in.hasNext()) {
                switch (in.nextName()) {
                    case "me": owner(in); break;
                    case "account": account = in.nextString(); break;
                    case "audit": ledger(in); break;
                    case "orders": orders = count(in); break;
                    case "step": step = amount(in); break;
                    default: in.skipValue();
                }
            }
            in.endObject();
            require(in.peek() == JsonToken.END_DOCUMENT);
        }
        require(step == expectedStep && step == revision && expectedAccount.equals(account));
        require(cash >= 0 && cash < 100000000 && spent >= 0 && sales >= 0 && awards >= 0 && orders >= 0);
        // The offline pilot cannot have any real-money receipts, including
        // in a transfer created on an unknown device.
        require(BuildConfig.PLAY_ENABLED || orders == 0);
    }

    private static long reward(JSONObject action) throws IOException {
        int index = action.optInt("index", -1);
        require(index >= 0);
        switch (action.optString("category")) {
            case "check": return index == 0 ? 5 : 0;
            case "daily": return index < DAILY.length ? DAILY[index] : 0;
            case "narrative": return index < STORY.length ? STORY[index] : 0;
            case "shelf": return index < COLLECTION.length ? COLLECTION[index] : 0;
            default: return 0;
        }
    }

    // Return true when the balance changes, forcing anti-rollback key rotation
    // even if a later version of the rulebook omits the explicit rotate flag.
    boolean checkTransition(GardenWallet old, JSONObject action, boolean verified) throws IOException {
        String op = action.optString("op", "");
        if (old == null) {
            require(!verified && "join".equals(op) && cash == START && step == 1);
            require(spent == 0 && awards == 0 && orders == 0 && sales == 0);
            return true;
        }
        require(step == old.step + 1 && account.equals(old.account));
        long delta = cash - old.cash;
        require(spent - old.spent == Math.max(0, -delta));
        if (verified) {
            require(BuildConfig.PLAY_ENABLED && orders == old.orders + 1 && delta > 0 && delta <= 10000);
            require(account.equals(action.optString("account")) && delta == action.optLong("amount", -1));
            require(sales == old.sales && awards == old.awards);
            return true;
        }
        require(orders == old.orders);
        boolean newSale = sales == old.sales + 1;
        if (newSale) {
            require(lastPot == action.optLong("id", -1) && awards == old.awards);
            if ("retire".equals(op)) require(delta == 0);
            else {
                require("wholesale".equals(op) && (delta == 20 || delta == 40 || delta == 160));
                require(delta == action.optLong("price", -1));
            }
        } else if (delta > 0) {
            require(sales == old.sales && awards == old.awards + 1);
            if ("claim".equals(op)) require(delta == reward(action));
            else require("handWeed".equals(op) && action.optInt("id", -1) == 0 &&
                    "pull".equals(action.optString("step")) && delta == 25);
        } else {
            require(sales == old.sales && awards == old.awards);
        }
        return delta != 0;
    }
}
