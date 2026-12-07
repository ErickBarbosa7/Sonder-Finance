/// Usuario autenticado y su empresa activa (MVP: una empresa en móvil).
class Session {
  const new({
    required this.token,
    required this.userId,
    required this.name,
    required this.email,
    this.companyId,
    this.companyName,
    this.departmentName,
    this.roles = const [],
    this.mustChangePassword = false,
  });

  factory fromMe(String token, Map<String, dynamic> user) {
    final companies = (user['companies'] as List<dynamic>? ?? [])
        .cast<Map<String, dynamic>>();
    final company = companies.isEmpty ? null : companies.first;
    final department = company?['department'] as Map<String, dynamic>?;
    return Session(
      token: token,
      userId: user['id'] as int,
      name: user['name'] as String,
      email: user['email'] as String,
      companyId: company?['id'] as int?,
      companyName: company?['name'] as String?,
      departmentName: department?['name'] as String?,
      roles: (company?['roles'] as List<dynamic>? ?? []).cast<String>(),
      mustChangePassword: user['must_change_password'] == true,
    );
  }

  final String token;
  final int userId;
  final String name;
  final String email;
  final int? companyId;
  final String? companyName;
  final String? departmentName;
  final List<String> roles;

  /// Spec 054: la cuenta entró con contraseña temporal y debe crear la suya.
  final bool mustChangePassword;

  String get firstName => name.split(' ').first;

  String get initials => name
      .split(' ')
      .where((p) => p.isNotEmpty)
      .take(2)
      .map((p) => p[0].toUpperCase())
      .join();
}
