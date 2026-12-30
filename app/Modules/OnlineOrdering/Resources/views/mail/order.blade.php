<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }}</title>
</head>
<body style="margin:0;background:#f4f4f5;color:#18181b;font-family:Arial,sans-serif;line-height:1.5">
    <main style="max-width:560px;margin:24px auto;padding:24px;background:#fff">
        <p style="margin:0;color:#52525b">{{ $storeName }}</p>
        <h1 style="margin:8px 0 12px;font-size:24px;line-height:1.2">{{ $title }}</h1>
        <p style="margin:0 0 20px">
            <strong>#{{ $order->orderCode }}</strong><br>
            {{ $order->createdAt->format('d/m/Y H:i') }}<br>
            {{ $statusLabel }}<br>
            {{ $order->tableNumber ? 'Meja '.$order->tableNumber : 'Bawa pulang' }} · {{ $order->paymentMethod === 'cash' ? 'Tunai' : 'Nontunai' }}
        </p>

        <table style="width:100%;border-collapse:collapse;font-size:14px">
            <thead>
                <tr>
                    <th scope="col" style="text-align:left;padding:8px 0;border-bottom:1px solid #d4d4d8">Item</th>
                    <th scope="col" style="text-align:right;padding:8px 0;border-bottom:1px solid #d4d4d8">Jumlah</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($order->items as $line)
                    <tr>
                        <td style="padding:8px 8px 8px 0;border-bottom:1px solid #e4e4e7;overflow-wrap:anywhere">
                            {{ $line->quantity }} × {{ $line->name }}
                        </td>
                        <td style="text-align:right;white-space:nowrap;border-bottom:1px solid #e4e4e7">
                            Rp {{ number_format((float) $line->price * $line->quantity, 0, ',', '.') }}
                        </td>
                    </tr>
                @endforeach
            </tbody>
            <tfoot>
                <tr>
                    <th scope="row" style="text-align:left;font-weight:normal;padding-top:12px">Subtotal</th>
                    <td style="text-align:right;white-space:nowrap;padding-top:12px">Rp {{ number_format((float) $order->subtotal, 0, ',', '.') }}</td>
                </tr>
                @if ($order->discount > 0)
                    <tr>
                        <th scope="row" style="text-align:left;font-weight:normal;color:#047857">
                            Diskon{{ $order->couponCode ? ' ('.$order->couponCode.')' : '' }}
                        </th>
                        <td style="text-align:right;white-space:nowrap;color:#047857">-Rp {{ number_format((float) $order->discount, 0, ',', '.') }}</td>
                    </tr>
                @endif
                @if ($order->tax > 0)
                    <tr>
                        <th scope="row" style="text-align:left;font-weight:normal">Pajak</th>
                        <td style="text-align:right;white-space:nowrap">Rp {{ number_format((float) $order->tax, 0, ',', '.') }}</td>
                    </tr>
                @endif
                <tr>
                    <th scope="row" style="text-align:left;padding-top:8px">Total</th>
                    <td style="text-align:right;white-space:nowrap;padding-top:8px"><strong>Rp {{ number_format((float) $order->grandTotal, 0, ',', '.') }}</strong></td>
                </tr>
            </tfoot>
        </table>

        <p style="margin:24px 0 8px">
            <a href="{{ $historyUrl }}" style="display:inline-block;padding:12px 18px;border-radius:6px;background:#18181b;color:#fff;text-decoration:none">
                Lihat pesanan
            </a>
        </p>
    </main>
</body>
</html>
