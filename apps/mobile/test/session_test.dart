import 'package:flutter_test/flutter_test.dart';
import 'package:sonder_mobile/features/auth/domain/session.dart';

void main() {
  test('Session parses /auth/me payload with first company', () {
    final s = Session.fromMe('tok', {
      'id': 1,
      'name': 'Juan Pérez López',
      'email': 'juan@test.mx',
      'companies': [
        {
          'id': 7,
          'name': 'Constructora',
          'department': {'id': 2, 'name': 'Obra'},
          'roles': ['requester'],
        },
      ],
    });
    expect(s.companyId, 7);
    expect(s.departmentName, 'Obra');
    expect(s.roles, ['requester']);
    expect(s.initials, 'JP');
    expect(s.firstName, 'Juan');
  });
}
