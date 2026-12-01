/// Solicitud de compra (respuesta de /purchase-requests).
class PurchaseRequest {
  const new({
    required this.id,
    required this.folio,
    required this.title,
    required this.priority,
    required this.status,
    required this.neededBy,
    required this.totalEstimated,
    required this.createdAt,
    this.justification,
    this.itemsCount,
    this.items = const [],
    this.timeline = const [],
    this.canCancel = false,
  });

  factory fromJson(Map<String, dynamic> j) => PurchaseRequest(
    id: j['id'] as int,
    folio: j['folio'] as String,
    title: j['title'] as String,
    justification: j['justification'] as String?,
    priority: j['priority'] as String,
    status: j['status'] as String,
    neededBy: DateTime.parse(j['needed_by'] as String),
    totalEstimated: double.parse(j['total_estimated'] as String),
    createdAt: DateTime.parse(j['created_at'] as String),
    itemsCount: j['items_count'] as int?,
    items: (j['items'] as List<dynamic>? ?? [])
        .map((e) => RequestItem.fromJson(e as Map<String, dynamic>))
        .toList(),
    timeline: (j['timeline'] as List<dynamic>? ?? [])
        .map((e) => TimelineEntry.fromJson(e as Map<String, dynamic>))
        .toList(),
    canCancel:
        ((j['can'] as Map<String, dynamic>?)?['cancel'] as bool?) ?? false,
  );

  final int id;
  final String folio;
  final String title;
  final String? justification;
  final String priority;
  final String status;
  final DateTime neededBy;
  final double totalEstimated;
  final DateTime createdAt;
  final int? itemsCount;
  final List<RequestItem> items;
  final List<TimelineEntry> timeline;
  final bool canCancel;
}

class RequestItem {
  const new({
    required this.description,
    required this.quantity,
    required this.unit,
    this.estimatedUnitPrice,
  });

  factory fromJson(Map<String, dynamic> j) => RequestItem(
    description: j['description'] as String,
    quantity: double.parse(j['quantity'] as String),
    unit: j['unit'] as String,
    estimatedUnitPrice: j['estimated_unit_price'] == null
        ? null
        : double.parse(j['estimated_unit_price'] as String),
  );

  final String description;
  final double quantity;
  final String unit;
  final double? estimatedUnitPrice;

  Map<String, dynamic> toJson() => {
    'description': description,
    'quantity': quantity,
    'unit': unit,
    'estimated_unit_price': ?estimatedUnitPrice,
  };
}

class TimelineEntry {
  const new({required this.status, required this.at, this.by, this.comment});

  factory fromJson(Map<String, dynamic> j) => TimelineEntry(
    status: j['status'] as String,
    by: j['by'] as String?,
    comment: j['comment'] as String?,
    at: DateTime.parse(j['at'] as String),
  );

  final String status;
  final String? by;
  final String? comment;
  final DateTime at;
}

const priorityLabels = {
  'low': 'Baja',
  'normal': 'Normal',
  'high': 'Alta',
  'urgent': 'Urgente',
};

const commonUnits = [
  'pieza',
  'saco',
  'caja',
  'metro',
  'kg',
  'litro',
  'par',
  'servicio',
];
