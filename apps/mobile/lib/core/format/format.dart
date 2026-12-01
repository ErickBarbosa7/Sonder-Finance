import 'package:intl/intl.dart';

final _money = NumberFormat.currency(locale: 'es_MX', symbol: r'$');
final _date = DateFormat('d MMM yyyy', 'es_MX');
final _dateTime = DateFormat('d MMM yyyy, HH:mm', 'es_MX');

String formatMoney(num value) => _money.format(value);
String formatDate(DateTime d) => _date.format(d.toLocal());
String formatDateTime(DateTime d) => _dateTime.format(d.toLocal());

String formatRelative(DateTime d, {DateTime? now}) {
  final diff = (now ?? DateTime.now()).difference(d);
  if (diff.inMinutes < 1) return 'justo ahora';
  if (diff.inHours < 1) return 'hace ${diff.inMinutes} min';
  if (diff.inDays < 1) return 'hace ${diff.inHours} h';
  if (diff.inDays == 1) return 'ayer';
  if (diff.inDays < 7) return 'hace ${diff.inDays} días';
  return formatDate(d);
}
