import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideX } from '@lucide/angular';
import { SdInput } from '../components/field';
import { SdSelect, SelectOption } from '../components/select';

/** Spec 044: opciones de orden comunes a todas las listas. */
export type ListSort = 'recent' | 'oldest' | 'name_asc' | 'name_desc' | 'amount_desc' | 'amount_asc';
export type DateRange = '' | 'today' | '7d' | '30d' | 'month' | 'custom';

export const SORT_LABELS: Record<ListSort, string> = {
  recent: 'Más recientes',
  oldest: 'Más antiguas',
  name_asc: 'Nombre A–Z',
  name_desc: 'Nombre Z–A',
  amount_desc: 'Monto mayor',
  amount_asc: 'Monto menor',
};

export const RANGE_LABELS: Record<Exclude<DateRange, ''>, string> = {
  today: 'Hoy',
  '7d': 'Últimos 7 días',
  '30d': 'Últimos 30 días',
  month: 'Este mes',
  custom: 'Personalizado',
};

/** Estado de orden y fecha tal como vive en la URL (`orden`, `fecha`, `desde`, `hasta`). */
export interface ListFilterState {
  sort: ListSort;
  range: DateRange;
  from: string;
  to: string;
}

export const DEFAULT_LIST_FILTERS: ListFilterState = { sort: 'recent', range: '', from: '', to: '' };

const pad = (n: number) => String(n).padStart(2, '0');
/** Fecha local en formato YYYY-MM-DD. */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Convierte un rango en límites inclusivos `from`/`to` (YYYY-MM-DD). */
export function rangeBounds(state: Pick<ListFilterState, 'range' | 'from' | 'to'>, now = new Date()): { from?: string; to?: string } {
  const today = isoDay(now);
  const back = (days: number) => isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
  switch (state.range) {
    case 'today': return { from: today, to: today };
    case '7d': return { from: back(6), to: today };
    case '30d': return { from: back(29), to: today };
    case 'month': return { from: isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), to: today };
    case 'custom': return { from: state.from || undefined, to: state.to || undefined };
    default: return {};
  }
}

/** Lee el estado desde query params; ignora valores desconocidos. */
export function parseListFilters(p: { orden?: string; fecha?: string; desde?: string; hasta?: string }): ListFilterState {
  const sort = (p.orden && p.orden in SORT_LABELS ? p.orden : 'recent') as ListSort;
  const range = (p.fecha && p.fecha in RANGE_LABELS ? p.fecha : '') as DateRange;
  const day = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  return { sort, range, from: day(p.desde), to: day(p.hasta) };
}

/** Query params para `router.navigate` con `queryParamsHandling: 'merge'`. */
export function listFilterParams(s: ListFilterState): Record<string, string | null> {
  return {
    orden: s.sort === 'recent' ? null : s.sort,
    fecha: s.range || null,
    desde: s.range === 'custom' && s.from ? s.from : null,
    hasta: s.range === 'custom' && s.to ? s.to : null,
  };
}

/** Parámetros para el API (spec 044 · RN-2). */
export function listFilterApiParams(s: ListFilterState): Record<string, string> {
  const { from, to } = rangeBounds(s);
  return { ...(s.sort !== 'recent' ? { sort: s.sort } : {}), ...(from ? { from } : {}), ...(to ? { to } : {}) };
}

const collator = new Intl.Collator('es-MX', { sensitivity: 'base', numeric: true });

/** Ordena y filtra en el cliente listas que se cargan completas (spec 044 · RN-2, RN-3). */
export function applyListFilters<T>(
  rows: readonly T[], s: ListFilterState,
  get: { date: (r: T) => string | null | undefined; seq?: (r: T) => number; name?: (r: T) => string | null | undefined; amount?: (r: T) => number | string | null | undefined },
): T[] {
  const { from, to } = rangeBounds(s);
  const day = (r: T) => { const d = get.date(r); return d ? isoDay(new Date(d)) : ''; };
  const time = (r: T) => { if (get.seq) return get.seq(r); const d = get.date(r); return d ? new Date(d).getTime() : 0; };
  let out = rows.filter((r) => (!from || day(r) >= from) && (!to || (day(r) !== '' && day(r) <= to)));
  const byName = (a: T, b: T) => collator.compare(get.name?.(a) ?? '', get.name?.(b) ?? '');
  const byAmount = (a: T, b: T) => Number(get.amount?.(a) ?? 0) - Number(get.amount?.(b) ?? 0);
  const byDate = (a: T, b: T) => time(a) - time(b);
  const cmp: Record<ListSort, (a: T, b: T) => number> = {
    recent: (a, b) => byDate(b, a),
    oldest: byDate,
    name_asc: byName,
    name_desc: (a, b) => byName(b, a),
    amount_desc: (a, b) => byAmount(b, a),
    amount_asc: byAmount,
  };
  out = [...out].sort((a, b) => cmp[s.sort](a, b) || byDate(b, a));
  return out;
}

/** Controles "Ordenar" y "Fecha" con chips de filtros activos (spec 044 · CA-1..CA-3, CA-6). */
@Component({
  selector: 'sd-list-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdInput, SdSelect, FormsModule, LucideX],
  host: { class: 'contents' },
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <label class="flex items-center gap-2 text-sm text-slate-600">
        <span>Ordenar</span>
        <sd-select class="w-52" [options]="sortSelect()" [ngModel]="state().sort" (ngModelChange)="set({ sort: $event })" />
      </label>
      @if (withDate()) {
        <label class="flex items-center gap-2 text-sm text-slate-600">
          <span>Fecha</span>
          <sd-select class="w-48" [options]="rangeSelect" [ngModel]="state().range" (ngModelChange)="set({ range: $event ?? '' })" />
        </label>
        @if (state().range === 'custom') {
          <label class="flex items-center gap-2 text-sm text-slate-600"><span>Desde</span>
            <input sdInput type="date" class="!w-auto !py-2" [value]="state().from" [max]="state().to || null" (change)="set({ from: $any($event.target).value })" />
          </label>
          <label class="flex items-center gap-2 text-sm text-slate-600"><span>Hasta</span>
            <input sdInput type="date" class="!w-auto !py-2" [value]="state().to" [min]="state().from || null" (change)="set({ to: $any($event.target).value })" />
          </label>
        }
      }
    </div>
    @if (chips().length) {
      <ul class="flex w-full flex-wrap items-center gap-2" aria-label="Filtros activos">
        @for (c of chips(); track c.key) {
          <li class="inline-flex items-center gap-1 rounded-full bg-primary-50 py-1 pl-3 pr-1 text-xs font-medium text-primary-700">
            {{ c.label }}
            <button type="button" class="rounded-full p-1 hover:bg-primary-100" [attr.aria-label]="'Quitar ' + c.label" (click)="set(c.reset)">
              <svg lucideX size="12" aria-hidden="true"></svg>
            </button>
          </li>
        }
        <li><button type="button" class="text-xs font-medium text-slate-600 underline-offset-2 hover:underline" (click)="clear()">Limpiar filtros</button></li>
      </ul>
    }
  `,
})
export class SdListControls {
  readonly state = input.required<ListFilterState>();
  readonly sortOptions = input<readonly ListSort[]>(['recent', 'oldest', 'name_asc', 'name_desc']);
  readonly withDate = input(true);
  /** Emite el nuevo estado completo; la página lo pasa a la URL. */
  readonly stateChange = output<ListFilterState>();

  protected readonly labels = SORT_LABELS;
  protected readonly ranges = Object.entries(RANGE_LABELS) as [DateRange, string][];
  protected readonly rangeSelect: SelectOption[] = [
    { value: '', label: 'Cualquiera' },
    ...this.ranges.map(([value, label]) => ({ value, label })),
  ];
  protected readonly sortSelect = computed<SelectOption[]>(() => this.sortOptions().map((o) => ({ value: o, label: SORT_LABELS[o] })));

  protected readonly chips = computed(() => {
    const s = this.state();
    const out: { key: string; label: string; reset: Partial<ListFilterState> }[] = [];
    if (s.sort !== 'recent') out.push({ key: 'sort', label: SORT_LABELS[s.sort], reset: { sort: 'recent' } });
    if (s.range) {
      const label = s.range === 'custom'
        ? [s.from && `desde ${s.from}`, s.to && `hasta ${s.to}`].filter(Boolean).join(' ') || RANGE_LABELS.custom
        : RANGE_LABELS[s.range];
      out.push({ key: 'range', label, reset: { range: '', from: '', to: '' } });
    }
    return out;
  });

  protected set(patch: Partial<ListFilterState>) {
    const next = { ...this.state(), ...patch };
    if (next.range !== 'custom') { next.from = ''; next.to = ''; }
    this.stateChange.emit(next);
  }

  protected clear() { this.stateChange.emit({ ...DEFAULT_LIST_FILTERS }); }
}
