import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SdSettingsPage } from 'ui';

/** Spec 017: envoltura para cargar Configuración de forma diferida. */
@Component({
  selector: 'app-configuration-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SdSettingsPage],
  template: `<sd-settings-page />`,
})
export class ConfigurationPage {}
