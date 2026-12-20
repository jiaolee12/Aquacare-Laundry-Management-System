<?php
declare(strict_types=1);

$distIndex = __DIR__ . '/dist/index.html';

if (is_file($distIndex)) {
    $html = (string) file_get_contents($distIndex);
    // Rewrite relative asset URLs so they load directly from dist/assets/ even if mod_rewrite is disabled
    $html = str_replace(
        ['src="./assets/', 'href="./assets/', 'src="assets/', 'href="assets/'],
        ['src="./dist/assets/', 'href="./dist/assets/', 'src="./dist/assets/', 'href="./dist/assets/'],
        $html
    );
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    echo $html;
    exit;
}

http_response_code(503);
header('Content-Type: text/html; charset=utf-8');
$hasPdoMysql = extension_loaded('pdo_mysql');
$sqlPath = __DIR__ . '/xampp-php/database/aquacare_mysql.sql';
$hasSql = is_file($sqlPath);
?>
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AquaCare — XAMPP Setup Required</title>
    <style>
      body {
        margin: 0;
        font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
        background: #f1f5f9;
        color: #0f172a;
        display: flex;
        min-height: 100vh;
        align-items: center;
        justify-content: center;
        padding: 24px;
      }
      .card {
        max-width: 640px;
        width: 100%;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 16px;
        padding: 28px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
      }
      h1 { margin: 0 0 8px; font-size: 22px; }
      p { margin: 0 0 16px; color: #475569; line-height: 1.5; }
      .box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 14px 16px;
        margin-bottom: 16px;
      }
      code {
        display: inline-block;
        background: #0f172a;
        color: #f8fafc;
        padding: 4px 10px;
        border-radius: 6px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 13px;
        margin-top: 6px;
      }
      ul { margin: 8px 0 0; padding-left: 20px; color: #334155; }
      li { margin-bottom: 6px; }
      button {
        background: #0284c7;
        color: #fff;
        border: none;
        border-radius: 10px;
        padding: 10px 18px;
        font-weight: 600;
        font-size: 14px;
        cursor: pointer;
      }
      button:hover { background: #0369a1; }
      .status { font-size: 13px; margin-top: 14px; color: #475569; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>AquaCare — Build Required for XAMPP</h1>
      <p>
        Apache cannot run raw TypeScript/React source files (<code>src/main.tsx</code>) directly.
        Build the frontend bundle once so XAMPP can load the app cleanly.
      </p>

      <div class="box">
        <strong>Step 1 — Build the frontend in VS Code terminal</strong>
        <div>Run inside this folder:</div>
        <code>npm install &amp;&amp; npm run build</code>
      </div>

      <div class="box">
        <strong>Step 2 — Verify XAMPP MySQL Database</strong>
        <ul>
          <li>Start <strong>Apache</strong> and <strong>MySQL</strong> in the XAMPP Control Panel.</li>
          <li>Open <strong>phpMyAdmin</strong> (<code>http://localhost/phpmyadmin</code>) and import <code>xampp-php/database/aquacare_mysql.sql</code>.</li>
        </ul>
      </div>

      <button type="button" onclick="window.location.reload()">Refresh Page</button>

      <div class="status">
        Checks:
        <code>dist/index.html</code>: missing &middot;
        <code>pdo_mysql</code>: <?= $hasPdoMysql ? 'enabled' : 'disabled' ?> &middot;
        <code>aquacare_mysql.sql</code>: <?= $hasSql ? 'found' : 'missing' ?>
      </div>
    </div>
  </body>
</html>
