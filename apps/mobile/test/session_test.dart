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

  test('Session reads must_change_password (spec 054 · CA-2)', () {
    final base = {'id': 1, 'name': 'Ana Ruiz', 'email': 'a@test.mx', 'companies': <dynamic>[]};
    expect(Session.fromMe('t', {...base, 'must_change_password': true}).mustChangePassword, isTrue);
    expect(Session.fromMe('t', base).mustChangePassword, isFalse);
  });
}
