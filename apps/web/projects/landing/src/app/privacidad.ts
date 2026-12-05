import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../environments/environment';

/** Spec 040 · CA-7: aviso de privacidad público exigido por Google Play. */
@Component({
  selector: 'app-privacidad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { style: 'display: block; min-height: 100dvh; background: var(--as-bg);' },
  template: `
    <header
      class="sticky top-0 z-40 flex h-16 items-center"
      style="background: var(--as-glass); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); border-bottom: 1px solid var(--as-glass-border);"
    >
      <nav class="mx-auto flex w-full max-w-[960px] items-center justify-between px-5 lg:px-8">
        <a routerLink="/" class="font-bold" style="color: var(--as-text); letter-spacing: -0.025em;">Sonder</a>
        <a routerLink="/" class="text-sm transition-colors sd-link" style="color: var(--as-text-secondary);">Volver al inicio</a>
      </nav>
    </header>

    <main class="mx-auto max-w-[760px] px-5 py-14 lg:px-8" style="color: var(--as-text);">
      <p class="text-xs font-medium uppercase tracking-[0.18em]" style="color: var(--as-text-secondary);">Legal</p>
      <h1 class="mt-3 text-4xl font-bold tracking-tight lg:text-5xl">Política de privacidad</h1>
      <p class="mt-4 text-sm" style="color: var(--as-text-secondary);">Última actualización: 4 de diciembre de 2026</p>

      <div class="mt-10 space-y-8 text-[0.9375rem] leading-7" style="color: var(--as-text-secondary);">
        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Quién es el responsable</h2>
          <p>
            Sonder es una plataforma de gestión de compras para empresas y proveedores. El responsable del
            tratamiento de los datos es Sonder. Para cualquier duda sobre esta política puedes escribir a
            <a [href]="'mailto:' + supportEmail" class="font-medium underline" style="color: var(--as-accent);">{{ supportEmail }}</a>.
          </p>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Qué datos recabamos</h2>
          <ul class="list-disc space-y-1 pl-5">
            <li>Datos de la cuenta: nombre, correo electrónico, teléfono y contraseña cifrada.</li>
            <li>Datos de la empresa: nombre comercial, RFC y datos de contacto de la empresa.</li>
            <li>Datos operativos: solicitudes de compra, cotizaciones, órdenes, departamentos y adjuntos que subes.</li>
            <li>Datos de solicitudes de baja: nombre, correo, empresa, motivo, dirección IP y fecha.</li>
            <li>Datos técnicos: dirección IP, fecha y hora de acceso, y registros de seguridad.</li>
          </ul>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Para qué los usamos</h2>
          <ul class="list-disc space-y-1 pl-5">
            <li>Crear y administrar tu cuenta y el acceso de tu empresa.</li>
            <li>Operar el flujo de compras: solicitudes, aprobaciones, cotizaciones y órdenes.</li>
            <li>Enviarte avisos del servicio, invitaciones y recuperación de contraseña.</li>
            <li>Dar soporte, prevenir fraudes y mantener la seguridad de la plataforma.</li>
            <li>Cumplir obligaciones legales y fiscales cuando corresponda.</li>
          </ul>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Con quién los compartimos</h2>
          <p>
            No vendemos tus datos. Los compartimos solo con proveedores de infraestructura que nos permiten
            operar el servicio (por ejemplo, hospedaje de la aplicación, base de datos y envío de correo),
            bajo obligaciones de confidencialidad. También podemos compartirlos cuando la ley lo exija.
          </p>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Cuánto tiempo los conservamos</h2>
          <p>
            Conservamos los datos mientras tu cuenta esté activa. Si solicitas la eliminación, la atendemos en
            un plazo máximo de 30 días naturales. Después de eliminar la cuenta, las copias de seguridad
            cifradas se conservan hasta 90 días y luego se borran de forma segura. Podemos conservar registros
            contables, fiscales u órdenes que la empresa deba mantener por ley hasta por 5 años, y el registro
            de la solicitud de baja hasta por 2 años para acreditar el cumplimiento. En esos casos, los datos se
            desvinculan de tu cuenta o se anonimizan cuando sea posible.
          </p>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Seguridad</h2>
          <p>
            Usamos conexiones cifradas (HTTPS), contraseñas cifradas y acceso restringido a la información.
            Ningún sistema es completamente infalible, pero trabajamos para proteger tus datos y avisarte si
            ocurre un incidente relevante.
          </p>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Tus derechos</h2>
          <p>
            Puedes solicitar acceso, corrección, eliminación u oposición al tratamiento de tus datos.
            Para eliminar tu cuenta usa la página
            <a routerLink="/eliminar-cuenta" class="font-medium underline" style="color: var(--as-accent);">Eliminar mi cuenta</a>
            o escribe a
            <a [href]="'mailto:' + supportEmail" class="font-medium underline" style="color: var(--as-accent);">{{ supportEmail }}</a>.
            También puedes ejercerlos desde la app móvil, en Perfil → Eliminar mi cuenta.
          </p>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Cookies y almacenamiento local</h2>
          <p>
            Usamos almacenamiento local del navegador para recordar preferencias y mantener la sesión.
            No usamos cookies de publicidad ni vendemos información a anunciantes.
          </p>
        </section>

        <section>
          <h2 class="mb-2 text-lg font-semibold" style="color: var(--as-text);">Cambios a esta política</h2>
          <p>
            Podemos actualizar esta política para reflejar cambios en el servicio o en la ley. Publicaremos
            la versión vigente en esta misma página con su fecha de actualización.
          </p>
        </section>
      </div>
    </main>
  `,
})
export class PrivacidadPage {
  protected readonly supportEmail = environment.supportEmail;
}
