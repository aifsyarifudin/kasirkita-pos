package com.kasirkita.pos;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private WebView printWebView;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        attachPrintBridge();
    }

    @Override
    public void onStart() {
        super.onStart();
        attachPrintBridge();
    }

    private void attachPrintBridge() {
        if (getBridge() != null && getBridge().getWebView() != null) {
            WebView wv = getBridge().getWebView();
            wv.removeJavascriptInterface("KasirKitaPrint");
            wv.addJavascriptInterface(new PrintBridge(), "KasirKitaPrint");
        }
    }

    public class PrintBridge {
        @JavascriptInterface
        public void printHtml(final String html, final String jobName) {
            final String safeName = (jobName != null && !jobName.trim().isEmpty())
                ? jobName.trim()
                : "KasirKita-Print";

            runOnUiThread(() -> {
                try {
                    WebView wv = new WebView(MainActivity.this);
                    wv.getSettings().setJavaScriptEnabled(false);
                    wv.setWebViewClient(new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            try {
                                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                                if (pm != null) {
                                    PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(safeName);
                                    pm.print(safeName, adapter, new PrintAttributes.Builder().build());
                                } else {
                                    Toast.makeText(MainActivity.this, "Layanan cetak Android tidak tersedia.", Toast.LENGTH_SHORT).show();
                                }
                            } catch (Exception e) {
                                Toast.makeText(MainActivity.this, "Gagal membuka cetak: " + e.getMessage(), Toast.LENGTH_LONG).show();
                            }
                        }
                    });
                    wv.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                    printWebView = wv;
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Gagal menyiapkan dokumen cetak: " + e.getMessage(), Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public boolean openRawBT(final String base64Text) {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("rawbt:base64," + base64Text));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception e) {
                    Toast.makeText(
                        MainActivity.this,
                        "Aplikasi RawBT belum terpasang. Gunakan tombol Cetak / PDF atau install RawBT dari Play Store.",
                        Toast.LENGTH_LONG
                    ).show();
                }
            });
            return true;
        }
    }
}