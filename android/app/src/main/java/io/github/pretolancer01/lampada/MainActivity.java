package io.github.pretolancer01.lampada;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.ClipboardManager;
import android.content.IntentFilter;
import android.database.Cursor;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetManager;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/**
 * Lâmpada para Android: o app web inteiro (Bíblias, dados de estudo, índice e modelo de IA)
 * vem dentro do APK em assets/www e é servido num endereço https interno. Funciona sem internet.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String HOME = "https://" + HOST + "/index.html";
    private static final int ESCOLHER_ARQUIVO = 41;

    private WebView web;
    private ValueCallback<Uri[]> escolha;

    // ---------- Atualização do app (baixa o APK novo do GitHub e abre o instalador) ----------
    private long baixando = -1;
    private File apkNovo;
    private String[] pendente; // {url, código} esperando a permissão de instalar
    private final BroadcastReceiver fimDownload = new BroadcastReceiver() {
        @Override
        public void onReceive(Context c, Intent i) {
            long id = i.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1);
            if (id != baixando) return;
            baixando = -1;
            DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            boolean ok = false;
            try (Cursor cur = dm.query(new DownloadManager.Query().setFilterById(id))) {
                if (cur != null && cur.moveToFirst())
                    ok = cur.getInt(cur.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)) == DownloadManager.STATUS_SUCCESSFUL;
            }
            avisarJs(ok ? "instalar" : "erro");
            if (ok) instalar();
            else Toast.makeText(MainActivity.this, "Não foi possível baixar a atualização. Tente de novo com internet.", Toast.LENGTH_LONG).show();
        }
    };

    private void avisarJs(String estado) {
        runOnUiThread(() -> web.evaluateJavascript("window.dispatchEvent(new CustomEvent('lampada:apk',{detail:'" + estado + "'}))", null));
    }

    private boolean podeInstalar() {
        return Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls();
    }

    void baixarAtualizacao(String url, String codigo) {
        if (!url.startsWith("https://github.com/pretolancer01/l-mpada/releases/")) return; // só do repositório oficial
        if (!podeInstalar()) {
            pendente = new String[]{url, codigo};
            Toast.makeText(this, "Permita que o Lâmpada instale atualizações e volte para o app.", Toast.LENGTH_LONG).show();
            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            return;
        }
        if (baixando != -1) return;
        String nome = "Lampada-" + codigo.replaceAll("[^0-9]", "") + ".apk";
        apkNovo = new File(getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), nome);
        if (apkNovo.exists()) apkNovo.delete();
        DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url))
                .setTitle("Atualização do Lâmpada")
                .setDescription("Baixando a versão " + codigo)
                .setMimeType("application/vnd.android.package-archive")
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
                .setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, nome);
        baixando = ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(r);
        avisarJs("baixando");
    }

    private void instalar() {
        if (apkNovo == null || !apkNovo.exists()) return;
        Uri u = FileProvider.getUriForFile(this, getPackageName() + ".arquivos", apkNovo);
        Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(i);
    }

    private void limparApksAntigos() {
        File d = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        File[] fs = d == null ? null : d.listFiles();
        if (fs != null) for (File f : fs) if (f.getName().endsWith(".apk")) f.delete();
    }

    long codigoVersao() {
        try {
            android.content.pm.PackageInfo p = getPackageManager().getPackageInfo(getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        web = new WebView(this);
        web.setBackgroundColor(0xFF1C1A17);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100); // o tamanho da letra é ajustado dentro do app (Ajustes › Aparência)
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setUserAgentString(s.getUserAgentString() + " LampadaAndroid/" + versao());

        web.addJavascriptInterface(new Ponte(), "LampadaNative");
        web.setWebViewClient(new Cliente(getAssets()));
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (escolha != null) escolha.onReceiveValue(null);
                escolha = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    startActivityForResult(Intent.createChooser(i, "Escolher arquivo"), ESCOLHER_ARQUIVO);
                } catch (Exception e) {
                    escolha = null;
                    return false;
                }
                return true;
            }
        });

        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(fimDownload, f, Context.RECEIVER_EXPORTED);
        else registerReceiver(fimDownload, f);
        limparApksAntigos(); // o APK de atualização já instalado não ocupa espaço

        if (estado != null) web.restoreState(estado);
        else web.loadUrl(HOME);
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent dados) {
        if (pedido == ESCOLHER_ARQUIVO && escolha != null) {
            escolha.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultado, dados));
            escolha = null;
            return;
        }
        super.onActivityResult(pedido, resultado, dados);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    protected void onPause() {
        // Garante que o esboço aberto seja salvo antes de o Android pausar o app
        web.evaluateJavascript("window.dispatchEvent(new Event('lampada:flush'))", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        if (pendente != null && podeInstalar()) { String[] p = pendente; pendente = null; baixarAtualizacao(p[0], p[1]); }
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        // Voltar fecha janelas e telas do app (que usam o histórico); só sai no início
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(fimDownload); } catch (Exception ignored) { }
        if (web != null) {
            web.destroy();
        }
        super.onDestroy();
    }

    String versao() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception e) {
            return "?";
        }
    }

    // ---------- Servidor interno: entrega assets/www como https://appassets.androidplatform.net/ ----------
    static class Cliente extends WebViewClient {
        private final AssetManager assets;
        private static final Map<String, String> TIPOS = new HashMap<>();
        static {
            TIPOS.put("html", "text/html");
            TIPOS.put("js", "text/javascript");
            TIPOS.put("mjs", "text/javascript");
            TIPOS.put("css", "text/css");
            TIPOS.put("json", "application/json");
            TIPOS.put("webmanifest", "application/manifest+json");
            TIPOS.put("wasm", "application/wasm");
            TIPOS.put("onnx", "application/octet-stream");
            TIPOS.put("bin", "application/octet-stream");
            TIPOS.put("svg", "image/svg+xml");
            TIPOS.put("png", "image/png");
            TIPOS.put("woff2", "font/woff2");
            TIPOS.put("txt", "text/plain");
        }

        Cliente(AssetManager a) {
            assets = a;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String caminho = u.getPath();
            if (caminho == null || caminho.equals("/") || caminho.isEmpty()) caminho = "/index.html";
            if (caminho.contains("..")) return erro(403);
            String ext = caminho.substring(caminho.lastIndexOf('.') + 1).toLowerCase();
            String tipo = TIPOS.containsKey(ext) ? TIPOS.get(ext) : "application/octet-stream";
            try {
                InputStream in = assets.open("www" + caminho, AssetManager.ACCESS_STREAMING);
                boolean texto = tipo.startsWith("text/") || tipo.contains("json") || tipo.contains("svg");
                WebResourceResponse r = new WebResourceResponse(tipo, texto ? "utf-8" : null, in);
                Map<String, String> h = new HashMap<>();
                h.put("Access-Control-Allow-Origin", "*");
                h.put("Cache-Control", "no-cache");
                r.setResponseHeaders(h);
                return r;
            } catch (IOException e) {
                return erro(404);
            }
        }

        private static WebResourceResponse erro(int codigo) {
            WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8",
                    new java.io.ByteArrayInputStream(new byte[0]));
            r.setStatusCodeAndReasonPhrase(codigo, codigo == 404 ? "Not Found" : "Forbidden");
            return r;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (HOST.equals(u.getHost())) return false;
            // Links externos (WhatsApp, sites) abrem no app certo do celular
            try {
                v.getContext().startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (Exception e) {
                Toast.makeText(v.getContext(), "Nenhum app para abrir este link", Toast.LENGTH_SHORT).show();
            }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            // Se o Android encerrar o motor da página por falta de memória, reabre o app em vez de fechar
            Activity a = (Activity) v.getContext();
            a.recreate();
            return true;
        }
    }

    // ---------- Ponte chamada pelo app (js/native.js) ----------
    class Ponte {
        @JavascriptInterface
        public void shareFile(String nome, String tipo, String conteudo) {
            try {
                File dir = new File(getCacheDir(), "compartilhar");
                dir.mkdirs();
                String seguro = nome.replaceAll("[^\\p{L}\\p{N} ._-]", "_");
                File f = new File(dir, seguro);
                try (FileOutputStream out = new FileOutputStream(f)) {
                    out.write(conteudo.getBytes(StandardCharsets.UTF_8));
                }
                Uri uri = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".arquivos", f);
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType(tipo == null || tipo.isEmpty() ? "application/octet-stream" : tipo);
                i.putExtra(Intent.EXTRA_STREAM, uri);
                i.putExtra(Intent.EXTRA_SUBJECT, seguro);
                i.setClipData(ClipData.newRawUri(seguro, uri));
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(() -> startActivity(Intent.createChooser(i, "Salvar ou enviar " + seguro)));
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Não foi possível compartilhar o arquivo", Toast.LENGTH_LONG).show());
            }
        }

        @JavascriptInterface
        public void shareText(String titulo, String texto) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_SUBJECT, titulo);
            i.putExtra(Intent.EXTRA_TEXT, texto);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, "Compartilhar")));
        }

        @JavascriptInterface
        public void print(String titulo) {
            runOnUiThread(() -> {
                PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                String nome = (titulo == null || titulo.isEmpty()) ? "Esboço" : titulo;
                pm.print(nome, web.createPrintDocumentAdapter(nome), new PrintAttributes.Builder().build());
            });
        }

        @JavascriptInterface
        public void copy(String texto) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("Lâmpada", texto));
        }

        @JavascriptInterface
        public void keepAwake(boolean ligar) {
            runOnUiThread(() -> {
                if (ligar) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void downloadUpdate(String url, String codigo) {
            runOnUiThread(() -> baixarAtualizacao(url, codigo));
        }

        @JavascriptInterface
        public String info() {
            try {
                return new JSONObject().put("app", "android").put("versao", versao()).put("codigo", codigoVersao()).toString();
            } catch (Exception e) {
                return "{}";
            }
        }
    }
}
