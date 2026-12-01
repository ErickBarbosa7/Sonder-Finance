import { Directive } from '@angular/core';

/** Estilo de tabla de datos: <table sdTable> con thead/tbody normales. */
@Directive({
  selector: 'table[sdTable]',
  host: {
    class:
      'w-full text-left text-sm ' +
      '[&_thead]:bg-slate-50 [&_th]:px-4 [&_th]:py-3 [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-slate-500 ' +
      '[&_td]:px-4 [&_td]:py-3.5 [&_td]:text-slate-700 [&_tbody_tr]:border-t [&_tbody_tr]:border-slate-100 ' +
      '[&_tbody_tr.clickable]:cursor-pointer [&_tbody_tr.clickable:hover]:bg-slate-50',
  },
})
export class SdTable {}
