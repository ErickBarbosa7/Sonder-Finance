import 'package:material_ui/material_ui.dart';
import 'package:sonder_mobile/core/format/format.dart';
import 'package:sonder_mobile/core/theme/sonder_colors.dart';
import 'package:sonder_mobile/core/widgets/status_badge.dart';
import 'package:sonder_mobile/features/requests/domain/purchase_request.dart';

class RequestCard extends StatelessWidget {
  const new({required this.request, required this.onTap, super.key});

  final PurchaseRequest request;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final text = Theme.of(context).textTheme;
    final r = request;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(SonderSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Text(
                    r.folio,
                    style: text.labelMedium?.copyWith(
                      color: SonderColors.gray500,
                    ),
                  ),
                  const Spacer(),
                  StatusBadge(status: r.status),
                ],
              ),
              const SizedBox(height: SonderSpacing.sm),
              Text(r.title, style: text.titleMedium),
              const SizedBox(height: SonderSpacing.xs),
              Row(
                children: [
                  Text(
                    '${r.itemsCount ?? r.items.length} artículos · '
                    '${formatRelative(r.createdAt)}',
                    style: text.bodySmall?.copyWith(
                      color: SonderColors.gray500,
                    ),
                  ),
                  const Spacer(),
                  if (r.totalEstimated > 0)
                    Text(
                      formatMoney(r.totalEstimated),
                      style: text.titleSmall?.copyWith(
                        fontWeight: FontWeight.w600,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
