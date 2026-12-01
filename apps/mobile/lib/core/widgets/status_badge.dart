import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';

typedef _Style = ({String label, Color bg, Color fg});

const ({Color bg, Color fg}) _warning = (
  bg: SonderColors.warning50,
  fg: SonderColors.warning800,
);
const ({Color bg, Color fg}) _info = (
  bg: SonderColors.primary50,
  fg: SonderColors.primary700,
);
const ({Color bg, Color fg}) _success = (
  bg: SonderColors.success50,
  fg: SonderColors.success600,
);
const ({Color bg, Color fg}) _danger = (
  bg: SonderColors.danger50,
  fg: SonderColors.danger600,
);
const ({Color bg, Color fg}) _neutral = (
  bg: SonderColors.gray100,
  fg: SonderColors.gray500,
);

/// Estado del dominio → etiqueta en español y colores.
final Map<String, _Style> _styles = {
  'draft': (label: 'Borrador', bg: _neutral.bg, fg: _neutral.fg),
  'pending': (label: 'Pendiente', bg: _warning.bg, fg: _warning.fg),
  'changes_requested': (
    label: 'Cambios solicitados',
    bg: _warning.bg,
    fg: _warning.fg,
  ),
  'approved': (label: 'Aprobada', bg: _success.bg, fg: _success.fg),
  'rejected': (label: 'Rechazada', bg: _danger.bg, fg: _danger.fg),
  'cancelled': (label: 'Cancelada', bg: _danger.bg, fg: _danger.fg),
  'in_sourcing': (label: 'En cotización', bg: _info.bg, fg: _info.fg),
  'ordered': (label: 'Ordenada', bg: _info.bg, fg: _info.fg),
  'completed': (label: 'Completada', bg: _success.bg, fg: _success.fg),
};

class StatusBadge extends StatelessWidget {
  const new({required this.status, super.key});

  final String status;

  @override
  Widget build(BuildContext context) {
    final s =
        _styles[status] ?? (label: status, bg: _neutral.bg, fg: _neutral.fg);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(
        color: s.bg,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 6,
            height: 6,
            decoration: BoxDecoration(color: s.fg, shape: BoxShape.circle),
          ),
          const SizedBox(width: 6),
          Text(
            s.label,
            style: TextStyle(
              color: s.fg,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
