# 06 · Estándar de código limpio y buenas prácticas

Guía general para proyectos de software. Aplica las reglas según el
lenguaje, framework y arquitectura utilizados. Si una regla no encaja con el
proyecto, documenta la excepción y su motivo. No sacrifiques claridad por
cumplir una regla de manera mecánica.

---

## 1. Principios de código limpio

- **Legibilidad primero:** el código se escribe para que otras personas puedan
  entenderlo y mantenerlo.
- **Simplicidad (KISS):** elige la solución más sencilla que resuelva
  correctamente el problema.
- **No te repitas (DRY):** evita duplicar lógica o conocimiento. No crees
  abstracciones prematuras para eliminar similitudes superficiales.
- **No lo necesitarás (YAGNI):** no desarrolles funcionalidades hipotéticas que
  no forman parte de los requisitos actuales.
- **Responsabilidad única (SRP):** cada módulo, clase y función debe tener una
  responsabilidad coherente.
- **Bajo acoplamiento y alta cohesión:** agrupa lo que cambia junto y limita
  dependencias innecesarias.
- **Composición antes que herencia:** utiliza composición cuando produzca un
  diseño más flexible y sencillo.
- **Principio de menor sorpresa:** una función o componente debe comportarse
  como su nombre y contrato indican.
- **Fallos explícitos:** valida, maneja y comunica errores; nunca los ocultes
  silenciosamente.
- **Consistencia:** sigue las convenciones existentes antes de introducir otras
  nuevas.

---

## 2. Antes de escribir código

1. Comprende el problema y el objetivo de la funcionalidad.
2. Revisa el código, la arquitectura y las convenciones existentes.
3. Identifica requisitos, reglas de negocio, entradas, salidas y restricciones.
4. Considera casos límite, errores y escenarios de permisos.
5. Divide el trabajo en cambios pequeños y verificables.
6. Define criterios de aceptación y cómo probarlos.
7. Reutiliza componentes existentes cuando sea apropiado.
8. Evita añadir dependencias sin una necesidad justificada.

No empieces a modificar archivos sin entender cómo encaja el cambio en el
sistema.

---

## 3. Nombres claros y significativos

- Usa nombres que expresen intención y contexto.
- Elige nombres pronunciables, buscables y fáciles de recordar.
- Usa sustantivos para variables, propiedades y entidades.
- Usa verbos para funciones y métodos.
- Usa nombres booleanos que expresen una condición: `isActive`,
  `hasPermission`, `canEdit`.
- Evita nombres genéricos como `data`, `value`, `temp`, `item`, `manager` o
  `helper` cuando no expliquen su propósito.
- Evita abreviaturas ambiguas y nombres excesivamente largos.
- Mantén una convención consistente: `camelCase`, `PascalCase`, `snake_case`,
  etc., según el lenguaje.
- No uses diferencias mínimas entre nombres que puedan confundirse.
- No incluyas información redundante en los nombres.
- Los nombres deben reflejar el dominio del negocio cuando corresponda.

```typescript
// Preferible
const monthlyRevenue = calculateMonthlyRevenue(orders);
const isEmailVerified = user.emailVerified;

// Evitar
const x = calc(data);
const flag = user.ev;
```

---

## 4. Funciones y métodos

- Una función debe hacer una sola cosa y hacerla bien.
- Mantén las funciones pequeñas y con un nivel de abstracción coherente.
- Evita funciones extensas con múltiples responsabilidades.
- Limita el número de parámetros. Si hay demasiados, considera un objeto de
  opciones o un tipo específico.
- Evita parámetros booleanos que cambien radicalmente el comportamiento; divide
  la función o utiliza opciones explícitas.
- Evita efectos secundarios inesperados.
- No modifiques argumentos u objetos recibidos si no es parte explícita del
  contrato.
- Devuelve resultados consistentes y previsibles.
- Evita mezclar validación, acceso a datos, reglas de negocio y presentación en
  una misma función.
- Extrae bloques complejos a funciones con nombres descriptivos.
- Evita anidar demasiados condicionales; usa cláusulas de retorno temprano
  (guard clauses) cuando mejoren la claridad.
- Evita listas extensas de parámetros posicionales.
- No uses excepciones como flujo normal de control.
- Evita funciones que dependan de variables globales o estado oculto.

Una función debe poder explicarse brevemente por su propósito, entradas, salida
y posibles errores.

---

## 5. Clases, objetos y módulos

- Cada clase debe tener una responsabilidad clara.
- Evita clases gigantes que concentren demasiadas operaciones.
- Mantén los datos y comportamientos relacionados juntos cuando tenga sentido.
- Expón únicamente la interfaz pública necesaria.
- Oculta detalles internos de implementación.
- Evita getters, setters o capas adicionales sin una necesidad real.
- Evita objetos con demasiadas responsabilidades o propiedades ambiguas.
- Separa módulos por funcionalidad o dominio, no únicamente por tipo técnico
  cuando eso dificulte entender el negocio.
- Evita dependencias circulares.
- No crees clases para operaciones simples que se resuelven mejor con funciones.

---

## 6. Formato y organización del código

- Utiliza un formateador automático compatible con el lenguaje.
- Configura un linter y respeta sus reglas acordadas.
- Mantén una indentación uniforme.
- Usa espacios y saltos de línea para separar ideas.
- Mantén líneas y archivos de tamaño razonable; prioriza la cohesión sobre un
  límite arbitrario.
- Agrupa declaraciones relacionadas.
- Ordena imports y elimina los que no se utilizan.
- Evita bloques de código comentados o código muerto.
- No comprimas código para escribir menos líneas.
- Usa paréntesis y agrupaciones que hagan explícita la intención cuando mejoren
  la lectura.
- Mantén una estructura de carpetas predecible.
- Evita archivos que concentren funcionalidades no relacionadas.

El formato debe automatizarse siempre que sea posible; las revisiones humanas
deben centrarse en lógica, diseño y comportamiento.

---

## 7. Comentarios y documentación

- Escribe código que se explique por sí mismo.
- Comenta el **porqué** de una decisión, no repitas lo que el código ya dice.
- Documenta reglas de negocio complejas, decisiones no obvias, limitaciones y
  soluciones alternativas descartadas.
- Actualiza los comentarios cuando cambie el comportamiento.
- Elimina comentarios obsoletos, redundantes o engañosos.
- No utilices comentarios para justificar código confuso: simplifica el código.
- Documenta APIs públicas, contratos, parámetros, retornos y errores relevantes.
- Usa `TODO` o `FIXME` solo cuando exista una tarea concreta y rastreable;
  incluye contexto si es necesario.
- Mantén el README actualizado con instalación, configuración, ejecución y
  pruebas.

---

## 8. Condicionales y control de flujo

- Mantén las condiciones simples y legibles.
- Evita condicionales profundamente anidados.
- Usa retornos tempranos cuando reduzcan niveles de anidación.
- Evita comparaciones redundantes.
- Maneja explícitamente valores nulos, indefinidos y opcionales.
- Usa estructuras de selección (`switch`, pattern matching, etc.) cuando hagan
  más clara la lógica.
- Evita condiciones duplicadas o contradictorias.
- No dependas de conversiones implícitas poco claras.
- Considera los casos límite: colecciones vacías, valores extremos, fechas,
  zonas horarias y entradas inválidas.
- Asegura que todos los caminos relevantes tengan un resultado definido.

---

## 9. Manejo de errores y validaciones

- Valida los datos en los límites del sistema: formularios, APIs, archivos,
  eventos y servicios externos.
- No confíes en datos enviados por el cliente.
- Valida tipos, formatos, rangos, longitudes y reglas de negocio.
- Distingue errores esperados de fallos inesperados.
- Usa excepciones o mecanismos de resultado de forma consistente con el
  lenguaje.
- No captures errores para ignorarlos.
- No devuelvas respuestas exitosas cuando la operación falló.
- Proporciona mensajes útiles sin exponer información interna.
- Registra los errores con contexto suficiente para diagnosticar el problema.
- Evita registrar contraseñas, tokens, datos personales sensibles o secretos.
- Mantén los mensajes para usuarios separados de los detalles técnicos.
- Define contratos claros de error en APIs y servicios.
- Limpia o revierte recursos cuando una operación falle, cuando corresponda.

---

## 10. Tipos, datos y estado

- Aprovecha el sistema de tipos del lenguaje.
- Evita `any`, tipos dinámicos o conversiones forzadas sin justificación.
- Prefiere tipos explícitos en límites importantes del sistema.
- Representa estados válidos de manera que sea difícil construir estados
  inválidos.
- Evita valores mágicos: usa constantes o enumeraciones con nombres
  descriptivos.
- **Nada hardcodeado**: colores, URLs, correos, tasas, límites y listas de
  opciones no se escriben sueltos en el código. Colores → tokens del tema
  (`sonder.css`, y solo tokens que existan); URLs, correos y secretos →
  configuración por entorno (`.env`, `.env.example`); reglas y opciones →
  constantes, enumeraciones o base de datos. Sin fallbacks inventados.
- No mutar datos compartidos innecesariamente.
- Prefiere datos inmutables cuando simplifiquen el razonamiento.
- Evita estado global mutable.
- Define claramente quién es responsable de crear, modificar y persistir cada
  dato.
- No confundas ausencia de dato, valor nulo y valor vacío.
- Usa fechas, monedas, porcentajes e identificadores con tipos y formatos
  adecuados.

---

## 11. Arquitectura y separación de responsabilidades

Cuando la complejidad del proyecto lo justifique, separa las capas y sus
responsabilidades:

| Capa | Responsabilidad |
|---|---|
| **Presentación** | Interfaz, controladores, componentes y adaptación de entradas/salidas. |
| **Aplicación** | Coordinación de casos de uso y flujos de trabajo. |
| **Dominio** | Reglas de negocio, entidades y políticas centrales. |
| **Infraestructura** | Base de datos, servicios externos, archivos, correo y proveedores técnicos. |

Reglas:

- La lógica de negocio no debe depender innecesariamente de la interfaz.
- Evita consultas a la base de datos directamente desde componentes visuales.
- Evita que los controladores contengan reglas de negocio complejas.
- Centraliza las reglas de negocio para evitar implementaciones distintas de la
  misma regla.
- Define contratos claros entre módulos.
- No introduzcas capas, patrones o interfaces si no resuelven un problema real.
- Mantén las dependencias dirigidas hacia las reglas centrales del negocio
  cuando la arquitectura lo requiera.
- Aísla las integraciones externas para que puedan sustituirse o probarse.

---

## 12. Seguridad desde el diseño

- Nunca guardes contraseñas en texto plano; utiliza algoritmos de hash de
  contraseñas adecuados.
- Nunca escribas secretos, tokens, claves privadas o credenciales directamente
  en el código.
- Usa variables de entorno o un gestor de secretos.
- Incluye un `.env.example` sin credenciales reales.
- Valida y normaliza las entradas según el contexto.
- Usa consultas parametrizadas u ORM de forma segura para evitar inyección SQL.
- Codifica las salidas según el contexto para prevenir XSS.
- Protege operaciones contra CSRF cuando aplique.
- Aplica autenticación y autorización en el servidor.
- Comprueba permisos en cada operación protegida; ocultar botones no es
  autorización.
- Aplica el principio de mínimo privilegio.
- Limita intentos y frecuencia en operaciones sensibles cuando corresponda.
- Usa HTTPS y configura correctamente cookies y sesiones.
- No expongas trazas, consultas, rutas internas ni detalles sensibles al usuario
  final.
- Mantén dependencias actualizadas y revisa vulnerabilidades.
- No desactives controles de seguridad para hacer que una prueba o
  funcionalidad pase.
- Considera riesgos de carga de archivos, deserialización, redirecciones y
  consumo excesivo de recursos.

---

## 13. Bases de datos y persistencia

- Diseña tablas y relaciones de acuerdo con el dominio.
- Define claves primarias, claves foráneas y restricciones.
- Usa índices basados en consultas reales y mide su impacto.
- Evita consultas dentro de bucles cuando puedan producir problemas N+1.
- Selecciona solo las columnas necesarias.
- Usa transacciones para operaciones que deban ser atómicas.
- Define políticas claras de borrado, actualización e integridad referencial.
- Usa migraciones versionadas; no dependas de cambios manuales en producción.
- Evita almacenar información duplicada sin una razón de negocio.
- Define convenciones para nombres, fechas, zonas horarias y auditoría.
- Usa paginación para listados potencialmente grandes.
- No expongas entidades internas directamente si es mejor utilizar DTOs o
  recursos de API.
- Revisa planes de ejecución cuando una consulta sea lenta.

---

## 14. APIs e integraciones

- Define contratos claros y consistentes.
- Utiliza correctamente los métodos y códigos de estado HTTP.
- Valida parámetros, cuerpo, encabezados y permisos.
- Mantén respuestas con una estructura consistente.
- Versiona cambios incompatibles cuando sea necesario.
- Documenta endpoints, autenticación, parámetros, respuestas y errores.
- Establece límites de tiempo, reintentos controlados y manejo de fallos para
  servicios externos.
- Considera idempotencia en operaciones que puedan repetirse.
- No confíes en que un proveedor externo siempre estará disponible.
- No filtres secretos ni información interna en respuestas.
- Evita enviar más información de la necesaria.

---

## 15. Rendimiento y eficiencia

- Prioriza primero la corrección, claridad y mantenibilidad.
- Mide antes de optimizar.
- Identifica cuellos de botella mediante perfiles y métricas.
- Evita operaciones repetidas e innecesarias.
- Evita consultas, solicitudes de red o cálculos costosos dentro de bucles sin
  justificación.
- Usa caché solo cuando exista una estrategia clara de expiración e
  invalidación.
- Pagina o transmite datos grandes.
- Libera recursos cuando corresponda.
- Evita dependencias pesadas si una alternativa sencilla es suficiente.
- No sacrifiques legibilidad por microoptimizaciones sin evidencia.

---

## 16. Pruebas y calidad

- Escribe pruebas para el comportamiento observable, no para detalles internos
  de implementación.
- Cubre casos normales, límites, errores y permisos.
- Prioriza pruebas unitarias para lógica aislada.
- Usa pruebas de integración para verificar módulos, persistencia y servicios.
- Usa pruebas de extremo a extremo para flujos críticos del usuario.
- Mantén las pruebas deterministas, independientes y repetibles.
- No dependas del orden de ejecución.
- Evita pruebas que solo verifican que una función fue llamada sin comprobar el
  resultado relevante.
- Usa datos de prueba claros y aislados.
- No conectes pruebas automatizadas con servicios o datos de producción.
- Corrige la causa de los fallos; no desactives pruebas para conseguir una
  ejecución exitosa.
- Ejecuta la suite pertinente antes de integrar cambios.

### Patrón AAA

Organiza las pruebas con tres fases:

1. **Arrange:** prepara los datos y el contexto.
2. **Act:** ejecuta la acción.
3. **Assert:** comprueba el resultado.

---

## 17. Git y control de versiones

- Realiza cambios pequeños, enfocados y fáciles de revisar.
- Usa ramas para funcionalidades, correcciones y experimentos según el flujo del
  equipo.
- No incluyas archivos generados, secretos, dependencias instaladas o archivos
  locales innecesarios.
- Mantén un `.gitignore` adecuado.
- Escribe mensajes de commit claros, en imperativo y que describan el cambio.
- No mezcles refactorizaciones grandes con cambios funcionales sin necesidad.
- Revisa `git diff` antes de confirmar cambios.
- No sobrescribas trabajo de otras personas.
- Resuelve conflictos comprendiendo ambas modificaciones.
- No hagas force push sobre ramas compartidas sin autorización.
- Mantén la rama actualizada según el flujo del equipo.

```
feat: add supplier registration
fix: validate purchase order totals
refactor: extract payment validation
test: cover user permission checks
docs: update installation instructions
```

---

## 18. Dependencias y configuración

- Instala únicamente dependencias necesarias.
- Prefiere paquetes mantenidos, confiables y compatibles con el proyecto.
- Revisa licencia, actividad, reputación y vulnerabilidades antes de adoptar un
  paquete importante.
- Fija y conserva versiones mediante el archivo de bloqueo correspondiente.
- No edites manualmente archivos generados por el gestor de paquetes.
- Separa configuración por entorno.
- Falla de forma clara cuando falte una variable de configuración obligatoria.
- No incluyas secretos en repositorios ni registros.
- Documenta comandos de instalación, desarrollo, pruebas y compilación.

---

## 19. Revisiones de código

Antes de aprobar un cambio, comprueba:

- ¿Resuelve el requisito correcto?
- ¿Es fácil de leer y entender?
- ¿Cada función y módulo tiene una responsabilidad clara?
- ¿Introduce duplicación o abstracciones innecesarias?
- ¿Maneja entradas inválidas y errores?
- ¿Respeta permisos y controles de seguridad?
- ¿Puede afectar datos existentes?
- ¿Incluye pruebas relevantes?
- ¿Mantiene compatibilidad con el resto del sistema?
- ¿Añade dependencias justificadas?
- ¿La documentación sigue siendo correcta?
- ¿El cambio es pequeño y enfocado?

Los comentarios de revisión deben ser respetuosos, específicos y accionables.
Explica el riesgo o motivo y, cuando sea posible, sugiere una alternativa.

---

## 20. Refactorización

- Refactoriza sin cambiar el comportamiento esperado.
- Haz cambios pequeños y verifica las pruebas después de cada paso.
- Elimina duplicación real, código muerto y complejidad innecesaria.
- Mejora nombres, límites y responsabilidades.
- No combines una refactorización extensa con una funcionalidad nueva si
  dificulta revisar el cambio.
- No cambies muchas capas a la vez sin una estrategia.
- Evita refactorizar código que no está relacionado con la tarea sin una razón
  clara.
- Conserva o añade pruebas antes de modificar lógica delicada.

---

## 21. Antipatrones que se deben evitar

- Funciones o clases gigantes.
- Código duplicado.
- Nombres sin significado.
- Números y cadenas mágicas.
- Condicionales profundamente anidados.
- Demasiados parámetros.
- Estado global mutable.
- Dependencias circulares.
- Acoplamiento excesivo entre interfaz y negocio.
- Capturar errores y no hacer nada.
- Comentarios que describen obviedades.
- Código comentado que ya no se utiliza.
- Abstracciones prematuras.
- Patrones de diseño aplicados sin necesidad.
- Consultas a base de datos dentro de bucles sin control.
- Validaciones exclusivamente en el frontend.
- Autorización basada solo en ocultar elementos de interfaz.
- Funciones con efectos secundarios inesperados.
- Archivos que mezclan responsabilidades no relacionadas.
- Copiar y pegar soluciones sin comprenderlas.

---

## 22. Documentación mínima del proyecto

Todo proyecto debe explicar, como mínimo:

- Qué problema resuelve.
- Tecnologías y versiones relevantes.
- Requisitos previos.
- Cómo instalar dependencias.
- Cómo configurar variables de entorno.
- Cómo ejecutar en desarrollo.
- Cómo ejecutar pruebas.
- Cómo compilar o desplegar.
- Estructura general de carpetas.
- Decisiones técnicas importantes.
- Limitaciones conocidas.

Documenta las decisiones arquitectónicas relevantes y el motivo de tomarlas. No
documentes cada línea de código.

---

## 23. Flujo de trabajo recomendado

1. Analizar el requisito y el código existente.
2. Identificar módulos afectados y riesgos.
3. Proponer una solución simple y coherente con la arquitectura.
4. Dividir la implementación en tareas pequeñas.
5. Implementar una parte a la vez.
6. Formatear y ejecutar el análisis estático.
7. Ejecutar pruebas relevantes y corregir errores.
8. Revisar seguridad, permisos y efectos sobre los datos.
9. Revisar el diff completo.
10. Actualizar documentación si cambió el comportamiento o la configuración.
11. Crear un commit claro.
12. Integrar mediante revisión y validaciones del proyecto.

---

## 24. Checklist antes de entregar código

- [ ] El cambio cumple los requisitos y criterios de aceptación.
- [ ] Los nombres son claros y consistentes.
- [ ] Las funciones y clases tienen responsabilidades definidas.
- [ ] No existe duplicación innecesaria.
- [ ] No se agregaron abstracciones o dependencias sin justificación.
- [ ] Se validan entradas y reglas de negocio.
- [ ] Los errores se manejan correctamente.
- [ ] Se respetan autenticación, autorización y privacidad.
- [ ] No hay secretos ni datos sensibles en el código o logs.
- [ ] Nada hardcodeado: colores, URLs, correos y reglas salen de tokens, configuración o constantes.
- [ ] Se contemplan casos límite.
- [ ] Se añadieron o actualizaron pruebas.
- [ ] El formateador y el linter no reportan problemas relevantes.
- [ ] No hay código muerto, comentarios obsoletos ni imports sin usar.
- [ ] La documentación está actualizada cuando corresponde.
- [ ] El diff contiene únicamente cambios relacionados con la tarea.

---

## 25. Instrucción para asistentes de programación

Al utilizar herramientas de IA para escribir o modificar código:

1. Inspecciona primero la estructura y las convenciones del proyecto.
2. No inventes archivos, funciones, dependencias, endpoints ni esquemas
   existentes.
3. Antes de cambiar una implementación, comprende sus dependencias y efectos
   secundarios.
4. Respeta el lenguaje, framework, versiones y arquitectura ya establecidos.
5. No reescribas archivos completos cuando un cambio localizado sea suficiente.
6. No elimines funcionalidades existentes para simplificar una implementación
   sin autorización.
7. No introduzcas dependencias nuevas sin explicar por qué son necesarias.
8. No afirmes que algo funciona si no lo has ejecutado o verificado.
9. Ejecuta las pruebas, el linter y el formateador disponibles cuando sea
   posible.
10. Si no puedes ejecutar una validación, indícalo claramente.
11. No ocultes errores ni desactives pruebas o controles para que el resultado
    parezca correcto.
12. Explica brevemente los archivos modificados, las decisiones relevantes y las
    validaciones realizadas.
13. Si hay ambigüedad que pueda cambiar la arquitectura o el comportamiento,
    pregunta antes de asumir.
14. Prioriza cambios pequeños, seguros, reversibles y fáciles de revisar.

> **Regla final:** el mejor código no es el que tiene más patrones, más capas o
> menos líneas; es el que resuelve correctamente el problema y sigue siendo
> fácil de comprender, probar, modificar y mantener.
