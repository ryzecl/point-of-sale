<!doctype html>
<html lang="id">
<body style="margin:0;background:#f4f4f5;color:#18181b;font:16px/1.6 Arial,sans-serif">
    <div style="max-width:480px;margin:auto;padding:32px 24px;background:white">
        <strong>{{ $storeName }}</strong>
        <h1 style="font-size:22px">Verifikasi email Anda</h1>
        <p>Masukkan kode ini di halaman {{ $purpose === 'history' ? 'riwayat pesanan' : 'checkout' }} untuk memverifikasi alamat email dan mengakses pesanan Anda.</p>
        <p style="font:700 32px monospace;letter-spacing:6px">{{ $code }}</p>
        <p>Kode berlaku hingga {{ now()->setTimestamp($expiresAt)->format('H:i:s') }} WIB. Kode ini tidak mengonfirmasi pembayaran.</p>
        <p style="color:#52525b;font-size:14px">Jangan bagikan kode ini kepada siapa pun, termasuk staf toko. Jika Anda tidak meminta kode, abaikan email ini.</p>
    </div>
</body>
</html>
