<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="api-base" content="{{ config('app.frontend_api_url') ?: url('/api') }}">
    <title>FlipPlay — Personal Library</title>
    <link rel="stylesheet" href="{{ asset('flipplay/app.css') }}">
    <script type="module" src="{{ asset('flipplay/app.js') }}"></script>
</head>
<body><div id="app"><div class="boot">Memuat FlipPlay…</div></div></body>
</html>
