import 'package:flutter_test/flutter_test.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';

void main() {
  test('PurchaseRequest parses API detail', () {
    final r = PurchaseRequest.fromJson({
      'id': 1,
      'folio': 'SOL-00001',
      'title': 'Cemento',
      'justification': null,
      'priority': 'high',
      'status': 'rejected',
      'needed_by': '2026-12-05',
      'total_estimated': '22000.00',
      'created_at': '2026-12-01T10:00:00+00:00',
      'items': [
        {
          'id': 1,
          'description': 'Cemento gris',
          'quantity': '100.00',
          'unit': 'saco',
          'estimated_unit_price': '220.00',
        },
      ],
      'timeline': [
        {
          'status': 'rejected',
          'by': 'Roberto',
          'comment': 'Hay en almacén',
          'at': '2026-12-01T11:00:00+00:00',
        },
      ],
      'can': {'decide': false, 'cancel': false},
    });
    expect(r.totalEstimated, 22000);
    expect(r.items.single.estimatedUnitPrice, 220);
    expect(r.timeline.single.comment, 'Hay en almacén');
    expect(r.canCancel, isFalse);
  });

  test('RequestItem omits null price in JSON', () {
    const item = RequestItem(description: 'X', quantity: 2, unit: 'pieza');
    expect(item.toJson().containsKey('estimated_unit_price'), isFalse);
  });
}
