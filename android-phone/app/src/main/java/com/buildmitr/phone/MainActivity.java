package com.buildmitr.phone;

import android.Manifest;
import android.app.Activity;
import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Process;
import android.provider.CallLog;
import android.provider.MediaStore;
import android.provider.Settings;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.util.Base64;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * BuildMitr Phone — BuildMitr in a WebView with a small bridge (window.bmPhone) for the company's call and phone-use report.
 * The page (phone.js) decides what to send: only working hours, numbers that are not the company's contacts masked, and only
 * after the person agreed to the notice. This class only reads when the page asks, while the app is open.
 */
public class MainActivity extends Activity {
    private static final String HOST = "buildmitr.github.io";
    private static final String START = "https://buildmitr.github.io/buildmitr_1/?src=phone";
    private static final String PATH = "/buildmitr_1";
    /** A new secret for every page load, given only to BuildMitr's own top page: other pages shown in frames (videos, file previews)
     *  can see window.bmPhone but cannot read anything without it. */
    private volatile String tok = "";
    private static final int REQ_FILES = 11, REQ_CALLS = 12;
    private WebView web;
    private ValueCallback<Uri[]> fileCb;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " BuildMitrPhone/1.0");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.addJavascriptInterface(new Bridge(), "bmPhone");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                String sc = u.getScheme() == null ? "" : u.getScheme();
                if (!r.isForMainFrame()) return false;                               // frames inside the page: leave them to the page
                if ("https".equals(sc) && HOST.equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith(PATH)) return false;   // BuildMitr itself stays inside
                open(u);                                                              // calls, WhatsApp, maps, other sites: their own apps
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                Uri u = Uri.parse(url == null ? "" : url);
                if (!"https".equals(u.getScheme()) || !HOST.equals(u.getHost()) || u.getPath() == null || !u.getPath().startsWith(PATH)) return;
                byte[] r = new byte[18];
                new SecureRandom().nextBytes(r);
                tok = Base64.encodeToString(r, Base64.NO_WRAP | Base64.URL_SAFE);
                v.evaluateJavascript("window.__bmTok='" + tok + "';try{document.dispatchEvent(new Event('bmphone'))}catch(e){}", null);   // the top page only
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try {
                    startActivityForResult(p.createIntent(), REQ_FILES);
                } catch (ActivityNotFoundException e) {
                    fileCb = null;
                    return false;
                }
                return true;
            }
        });
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            if (url != null && (url.startsWith("https:") || url.startsWith("http:"))) open(Uri.parse(url));
        });
        if (b != null) web.restoreState(b);
        else web.loadUrl(START);
    }

    private void open(Uri u) {
        try {
            Intent i = "intent".equals(u.getScheme()) ? Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, u);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle o) {
        super.onSaveInstanceState(o);
        web.saveState(o);
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILES && fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] p, int[] g) {
        super.onRequestPermissionsResult(req, p, g);
        if (req == REQ_CALLS) web.evaluateJavascript("try{document.dispatchEvent(new Event('visibilitychange'))}catch(e){}", null);
    }

    private boolean callsOk() {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.READ_CALL_LOG) == PackageManager.PERMISSION_GRANTED;
    }

    @SuppressWarnings("deprecation")
    private boolean usageOk() {
        try {
            AppOpsManager ops = (AppOpsManager) getSystemService(Context.APP_OPS_SERVICE);
            int mode = Build.VERSION.SDK_INT >= 29
                    ? ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), getPackageName())
                    : ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), getPackageName());
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean okTok(String t) {
        return t != null && !tok.isEmpty() && tok.equals(t);
    }

    private SharedPreferences prefs() {
        return getSharedPreferences("bm", MODE_PRIVATE);
    }

    /** [[from,to],…] working-hours windows (ms) sent by the page; nothing outside them is ever returned. */
    private long[][] wins(String j) {
        try {
            JSONArray a = new JSONArray(j);
            long[][] w = new long[a.length()][2];
            for (int i = 0; i < a.length(); i++) {
                JSONArray x = a.getJSONArray(i);
                w[i][0] = x.getLong(0);
                w[i][1] = x.getLong(1);
            }
            return w;
        } catch (Exception e) {
            return new long[0][2];
        }
    }

    private boolean agreed() {
        return prefs().getLong("agreed", 0) > 0;
    }

    /** window.bmPhone — every answer is a JSON string. */
    private class Bridge {
        @JavascriptInterface
        public String version() {
            return "1.0";
        }

        @JavascriptInterface
        public String status() {
            try {
                JSONObject o = new JSONObject();
                o.put("calls", callsOk());
                o.put("usage", usageOk());
                o.put("sdk", Build.VERSION.SDK_INT);
                o.put("model", (Build.MANUFACTURER + " " + Build.MODEL).trim());
                o.put("agreed", agreed());
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        /** The person tapped "I agree" on BuildMitr's notice (the page passes the secret, so only BuildMitr can set it). */
        @JavascriptInterface
        public void agree(String t, String on) {
            if (!okTok(t)) return;
            prefs().edit().putLong("agreed", "1".equals(on) ? System.currentTimeMillis() : 0).apply();
        }

        @JavascriptInterface
        public void openSettings() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } catch (Exception ignored) {
                }
            });
        }

        /** Saves a file made by the page (reports, CSV, PDF) into Downloads/BuildMitr. */
        @JavascriptInterface
        public String save(String t, String name, String mime, String b64) {
            if (!okTok(t)) return "";
            try {
                byte[] data = Base64.decode(b64, Base64.DEFAULT);
                String nm = (name == null || name.isEmpty()) ? "BuildMitr file" : name.replaceAll("[\\\\/:*?\"<>|]", "_");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, nm);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, mime == null || mime.isEmpty() ? "application/octet-stream" : mime);
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/BuildMitr");
                    Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (u == null) return "";
                    try (OutputStream os = getContentResolver().openOutputStream(u)) {
                        if (os == null) return "";
                        os.write(data);
                    }
                    runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved in Downloads/BuildMitr: " + nm, Toast.LENGTH_LONG).show());
                    return "Download/BuildMitr/" + nm;
                } else {
                    File dir = getExternalFilesDir("Download");
                    if (dir == null) return "";
                    File f = new File(dir, nm);
                    try (FileOutputStream os = new FileOutputStream(f)) {
                        os.write(data);
                    }
                    runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved: " + f.getAbsolutePath(), Toast.LENGTH_LONG).show());
                    return f.getAbsolutePath();
                }
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void askCalls() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[]{Manifest.permission.READ_CALL_LOG}, REQ_CALLS);
            });
        }

        @JavascriptInterface
        public void askUsage() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
                    if (Build.VERSION.SDK_INT >= 29) i.setData(Uri.parse("package:" + getPackageName()));
                    startActivity(i);
                } catch (Exception e) {
                    try {
                        startActivity(new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        /** Calls since the given time (ms): number, type (1 in, 2 out, 3 missed, 5 rejected, 6 blocked), time, seconds. No contact names. */
        @JavascriptInterface
        public String calls(String t, String since, String winJ) {
            JSONArray a = new JSONArray();
            if (!okTok(t) || !agreed() || !callsOk()) return a.toString();
            long[][] w = wins(winJ);
            long from;
            try {
                from = Long.parseLong(since);
            } catch (Exception e) {
                from = System.currentTimeMillis() - 7L * 86400000L;
            }
            String[] cols = {CallLog.Calls.NUMBER, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION};
            try (Cursor c = getContentResolver().query(CallLog.Calls.CONTENT_URI, cols, CallLog.Calls.DATE + ">=?",
                    new String[]{String.valueOf(from)}, CallLog.Calls.DATE + " ASC")) {
                if (c != null) {
                    int n = 0;
                    while (c.moveToNext() && n < 3000) {
                        long at = c.getLong(2);
                        boolean in = false;
                        for (long[] x : w) if (at >= x[0] && at < x[1]) { in = true; break; }
                        if (!in) continue;                                   // outside working hours: never leaves the phone
                        JSONObject o = new JSONObject();
                        o.put("n", c.getString(0) == null ? "" : c.getString(0));
                        o.put("t", c.getInt(1));
                        o.put("at", c.getLong(2));
                        o.put("d", c.getLong(3));
                        a.put(o);
                        n++;
                    }
                }
            } catch (Exception ignored) {
            }
            return a.toString();
        }

        /** Time each app was on screen between from and to (ms): [{p: package, l: app name, s: start, e: end}]. */
        @JavascriptInterface
        public String usage(String t, String fromS, String toS, String winJ) {
            JSONArray a = new JSONArray();
            if (!okTok(t) || !agreed() || !usageOk()) return a.toString();
            long[][] w = wins(winJ);
            long from, to;
            try {
                from = Long.parseLong(fromS);
                to = Long.parseLong(toS);
            } catch (Exception e) {
                to = System.currentTimeMillis();
                from = to - 7L * 86400000L;
            }
            to = Math.min(to, System.currentTimeMillis());
            try {
                UsageStatsManager usm = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
                PackageManager pm = getPackageManager();
                Set<String> skip = new HashSet<>();
                skip.add("com.android.systemui");
                List<ResolveInfo> homes = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0);
                for (ResolveInfo r : homes) if (r.activityInfo != null) skip.add(r.activityInfo.packageName);   // the home screen is not an app
                Map<String, String> names = new HashMap<>();
                UsageEvents ev = usm.queryEvents(from, to);
                UsageEvents.Event e = new UsageEvents.Event();
                String cur = null;
                long start = 0;
                int n = 0;
                while (ev.hasNextEvent() && n < 20000) {
                    ev.getNextEvent(e);
                    int t = e.getEventType();
                    String p = e.getPackageName();
                    long ts = e.getTimeStamp();
                    boolean off = (Build.VERSION.SDK_INT >= 28 && (t == UsageEvents.Event.SCREEN_NON_INTERACTIVE || t == UsageEvents.Event.KEYGUARD_SHOWN));
                    if (t == UsageEvents.Event.MOVE_TO_FOREGROUND) {            // = ACTIVITY_RESUMED
                        if (cur != null && !cur.equals(p)) {
                            n += put(a, w, names, pm, cur, start, ts);
                            cur = null;
                        }
                        if (cur == null && p != null && !skip.contains(p)) {
                            cur = p;
                            start = ts;
                        }
                    } else if ((t == UsageEvents.Event.MOVE_TO_BACKGROUND && cur != null && cur.equals(p)) || (off && cur != null)) {   // = ACTIVITY_PAUSED, or the screen went off
                        n += put(a, w, names, pm, cur, start, ts);
                        cur = null;
                    }
                }
                if (cur != null) put(a, w, names, pm, cur, start, to);
            } catch (Exception ignored) {
            }
            return a.toString();
        }

        /** One app session, cut to the working-hours windows (the parts outside are dropped). */
        private int put(JSONArray a, long[][] w, Map<String, String> names, PackageManager pm, String p, long s0, long e0) {
            int k = 0;
            for (long[] x : w) {
                long s = Math.max(s0, x[0]), e = Math.min(e0, x[1]);
                if (e > s) k += put1(a, names, pm, p, s, e);
            }
            return k;
        }

        private int put1(JSONArray a, Map<String, String> names, PackageManager pm, String p, long s, long e) {
            if (e <= s) return 0;
            try {
                String l = names.get(p);
                if (l == null) {
                    try {
                        ApplicationInfo ai = pm.getApplicationInfo(p, 0);
                        l = String.valueOf(pm.getApplicationLabel(ai));
                    } catch (Exception x) {
                        l = p;
                    }
                    if (p.equals(getPackageName())) l = "BuildMitr";
                    names.put(p, l);
                }
                JSONObject o = new JSONObject();
                o.put("p", p);
                o.put("l", l);
                o.put("s", s);
                o.put("e", e);
                a.put(o);
                return 1;
            } catch (Exception x) {
                return 0;
            }
        }
    }
}
