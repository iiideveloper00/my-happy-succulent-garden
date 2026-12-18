package tw.pioter.succulentgarden;

import android.app.Activity;
import android.webkit.WebView;

/** Compile-time sentinel. The free Play variant intentionally has no Billing SDK or billing permission. */
final class PlayCoffee {
    PlayCoffee(Activity activity, WebView page, String origin, GardenKeeper keeper) {
        throw new IllegalStateException("Payments unavailable in the offline release");
    }
    void leave() { }
    void resume() { }
    void close() { }
}
