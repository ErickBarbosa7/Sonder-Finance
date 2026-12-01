# 017 · Plan

- `PreferencesStore` (ui): tema, tamaño de letra y reducir animaciones en `localStorage` (`sonder.prefs`); pone clases en `<html>`.
- Script en `index.html` aplica las clases antes de pintar (sin parpadeo).
- Tema oscuro en `sonder.css`: se redefinen las variables de color (grises invertidos, tonos suaves oscuros) bajo `html.dark`; superficies blancas pasan a `--surface`.
- Tamaño: `html.text-large` 112.5%, `html.text-xlarge` 125% (todo está en rem).
- `SdSettingsPage` en `/configuracion` (Business y Suppliers), enlace en el menú de usuario.
