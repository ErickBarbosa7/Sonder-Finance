@php($money = fn ($v) => '$'.number_format((float) $v, 2))
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>{{ $order->folio }}</title>
<style>
  body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; }
  h1 { font-size: 20px; margin: 0; color: #0f2747; }
  .muted { color: #64748b; }
  table { width: 100%; border-collapse: collapse; }
  .parties td { vertical-align: top; width: 50%; padding: 8px 0; }
  .items th { background: #0f2747; color: #fff; text-align: left; padding: 6px; font-size: 10px; }
  .items td { border-bottom: 1px solid #e2e8f0; padding: 6px; }
  .r { text-align: right; }
  .totals { width: 40%; margin-left: 60%; margin-top: 10px; }
  .totals td { padding: 3px 6px; }
  .grand td { font-weight: bold; font-size: 13px; border-top: 2px solid #0f2747; }
</style>
</head>
<body>
  <table>
    <tr>
      <td><h1>Orden de compra</h1><span class="muted">{{ $order->folio }} · {{ $order->created_at->format('d/m/Y') }}</span></td>
      <td class="r"><strong>{{ $order->company->name }}</strong></td>
    </tr>
  </table>

  <table class="parties">
    <tr>
      <td>
        <strong>Empresa</strong><br>
        {{ $order->company->legal_name ?? $order->company->name }}<br>
        @if($order->company->rfc) RFC: {{ $order->company->rfc }}<br>@endif
        @if($order->company->address) {{ $order->company->address }}<br>@endif
        @if($order->company->phone) Tel. {{ $order->company->phone }}@endif
      </td>
      <td>
        <strong>Proveedor</strong><br>
        {{ $order->supplier->legal_name }}<br>
        RFC: {{ $order->supplier->rfc }}<br>
        {{ $order->supplier->email }} · {{ $order->supplier->phone }}
        @if($order->supplier->address)<br>{{ $order->supplier->address }}@endif
      </td>
    </tr>
  </table>

  <p class="muted">Solicitud {{ $order->purchaseRequest->folio }}: {{ $order->purchaseRequest->title }}</p>

  <table class="items">
    <thead><tr><th>Descripción</th><th class="r">Cantidad</th><th>Unidad</th><th class="r">Precio unitario</th><th class="r">Importe</th></tr></thead>
    <tbody>
      @foreach($order->items as $item)
        <tr>
          <td>{{ $item->description }}</td>
          <td class="r">{{ rtrim(rtrim($item->quantity, '0'), '.') }}</td>
          <td>{{ $item->unit }}</td>
          <td class="r">{{ $money($item->unit_price) }}</td>
          <td class="r">{{ $money($item->amount) }}</td>
        </tr>
      @endforeach
    </tbody>
  </table>

  <table class="totals">
    <tr><td>Subtotal</td><td class="r">{{ $money($order->subtotal) }}</td></tr>
    <tr><td>IVA {{ (float) $order->tax_rate }}%</td><td class="r">{{ $money($order->tax) }}</td></tr>
    <tr class="grand"><td>Total MXN</td><td class="r">{{ $money($order->total) }}</td></tr>
  </table>

  <p><strong>Condiciones</strong><br>
    Pago: {{ $order->payment_terms }}<br>
    @if($order->delivery_days !== null) Entrega: {{ $order->delivery_days }} días<br>@endif
    @if($order->notes) Notas: {{ $order->notes }}@endif
  </p>
  <p class="muted">Emitida por {{ $order->creator->name }}.</p>
</body>
</html>
