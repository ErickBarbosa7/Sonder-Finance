import { environment } from '../../environments/environment';
import { EntryUrls } from './access-state';

/** Spec 038 · RN-2: destinos de entrada según el environment. */
export const ENTRY_URLS: EntryUrls = {
  business: environment.businessUrl,
  suppliers: environment.suppliersUrl,
  mobile: environment.mobileUrl,
};
