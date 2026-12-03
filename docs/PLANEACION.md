# Planeación: Digital Budget

Última actualización: 2026-12-02

> **Para Claude (u otra sesión que retome el proyecto):** este archivo es la fuente de verdad de la planeación. Antes de proponer cambios, lee el "Registro de decisiones" y respeta lo ya resuelto. Si el usuario toma una decisión nueva, agrégala al registro con su fecha y actualiza la sección afectada. El usuario trabaja solo, quiere experiencia full stack para su CV y prefiere conversar en español.

## Registro de decisiones

| Fecha | Decisión |
| --- | --- |
| 2026-11-04 | Stack: FastAPI + PostgreSQL + React/TypeScript. Todo local con Docker, preparado para deploy. |
| 2026-11-04 | Demo el 13 nov, v1 el 4 dic. Supuesto: ~6 h/día, 6 días/semana. |
| 2026-11-04 | La captura empieza convencional (fase 1). La barra de comandos y los gestos táctiles se detallan después de la v1 (fase 2). |
| 2026-11-04 | Se agrega el modo ahorro: monto real y contable, apartados, sobrante. |
| 2026-11-05 | Compras con tarjeta en modo ahorro: el real baja el crédito disponible de la tarjeta; el contable baja el disponible igual que con débito. Las cuentas de débito no cambian hasta pagar. |
| 2026-11-05 | La cuenta de ahorro "Sobrante" se crea por defecto y recibe las diferencias de redondeo. |
| 2026-11-05 | Cuentas de ahorro con meta: se deposita desde el disponible; al completar la meta aparece "Retirar ahorro", que cierra la cuenta y pasa el total al disponible. |
| 2026-11-05 | Nombre del proyecto: **Digital Budget**. Repositorio `digital-budget`. |
| 2026-11-05 | Advertencias en compras con tarjeta: nivel 1 si supera el disponible, nivel 2 si supera el saldo real. |
| 2026-11-05 | Frontend con React 19 (no 18), Tailwind v4, TypeScript 7 y Node 26 LTS. Se mantiene ESLint en lugar de oxlint, que trae la plantilla de Vite. |
| 2026-11-05 | TypeScript 6.0 en lugar de 7: typescript-eslint aún no soporta TS 7 (compilador en Go). Subir a TS 7 cuando lo soporte. |
| 2026-11-05 | Montos con signo en la BD: negativo cuando el dinero sale de la cuenta, positivo cuando entra. La API recibe montos positivos y el tipo decide el signo. En crédito, saldo negativo = deuda. |
| 2026-11-05 | IDs UUID en todas las tablas (facilita la actualización optimista: el frontend puede generar el ID). |
| 2026-11-05 | SQLAlchemy síncrono (no async): más simple; FastAPI corre los endpoints síncronos en un threadpool. |
| 2026-11-05 | Un usuario local sembrado por la migración inicial (`00000000-…-0001`) hasta tener registro y login. Las categorías precargadas se copian por usuario. |
| 2026-11-05 | Se adelanta al día 5 una API mínima: `GET/POST /accounts`, `GET /categories`, `GET/POST /movements` y `POST /transfers`. |
| 2026-11-05 | Una compra hecha el día de corte entra en ese mismo ciclo (el que cierra ese día), no en el siguiente. Confirmado con dos estados de cuenta reales de bancos distintos. El ciclo es inclusivo en el día de corte (regla 4) y no hace falta un campo de configuración para esto. |
| 2026-11-06 | La fecha límite de pago cambia según el banco, así que cada tarjeta elige una de dos formas: un día fijo del mes (por ejemplo, el 5) o un número de días después del corte (por ejemplo, 20). Se guarda como regla + valor en la configuración de crédito. |
| 2026-11-06 | La configuración de crédito (límite, día de corte y regla de pago) es obligatoria al crear una cuenta de crédito y se rechaza en las demás. No se permiten tarjetas sin configurar para completarlas después: así no hay cálculos de ciclo erróneos. Se guarda en la tabla `credit_configs`, uno a uno con la cuenta. |
| 2026-11-06 | MSI y disponible: el crédito disponible de la tarjeta baja por el total el día de la compra, pero el disponible del usuario baja mensualidad por mensualidad, al inicio de cada ciclo, con su monto contable (el redondeo va a Sobrante). El gasto de la compra guarda real = −total y contable = 0 (excepción a "contable = real en modo simple"); el contable vive en cada mensualidad, que no es un movimiento. |
| 2026-11-06 | Séptima cifra del modo ahorro: **MSI por cargar** (mensualidades aún no descontadas del disponible). Invariante: saldo real = disponible + apartado + deuda de tarjetas + ahorros con meta + sobrante − MSI por cargar. |
| 2026-11-06 | Cifras principales en pantalla: saldo real, disponible, deuda de tarjetas y MSI por cargar. Apartado, ahorros con meta y sobrante se muestran como detalle secundario. |
| 2026-11-06 | La primera mensualidad MSI cae en el ciclo de la compra y se carga al disponible ese mismo día; las demás, el día siguiente al corte anterior. Sin procesos programados: cada mensualidad guarda su fecha de cargo. |
| 2026-11-06 | Plazos MSI de 3 a 48 meses. En el frontend se muestran primero 3, 6, 9 y 12. |
| 2026-11-09 | Se aprueba la propuesta del día 9. Al editar un movimiento no se cambian la cuenta ni el tipo (se borra y se captura de nuevo); en transferencias y pagos de tarjeta se editan las dos partes juntas (monto, fecha, descripción). |
| 2026-11-09 | Si al editar un gasto o ingreso solo se manda el monto, el contable vuelve a ser igual al real (como al crear); si solo se manda el contable, se conserva el real. Conservar el contable anterior podría dejarlo por debajo del real en un gasto. |
| 2026-11-09 | Las compras a MSI no se editan hasta la v1 (adelantar o liquidar): `PATCH` responde 409. Campos desconocidos en `PATCH /movements/{id}` (por ejemplo `account_id` o `type`) responden 422 en lugar de ignorarse. |
| 2026-11-09 | Borrado lógico: `DELETE /movements/{id}` responde 204 y un movimiento borrado da 404 en el resto de la API (también un segundo `DELETE`). `POST /movements/{id}/restore` lo deshace sin límite de tiempo (el aviso de deshacer vive en el frontend) y responde 409 si el movimiento no está borrado. Las dos partes de una transferencia se borran y restauran juntas. |
| 2026-11-09 | Borrar una compra a MSI solo marca su movimiento: el plan y sus mensualidades se conservan, y las consultas los excluyen mientras la compra esté borrada. Toda consulta nueva sobre mensualidades (por ejemplo, MSI por cargar en `/summary`) debe filtrar compras borradas. |
| 2026-11-09 | Próximo pago de una tarjeta: el estado de cuenta cerrado más antiguo cuya fecha límite no ha pasado (el día límite cuenta). Si todos vencieron, el ciclo abierto con lo cargado hasta hoy, marcado `is_closed: false`. Con corte el 15 y pago el 5: del 16 nov al 5 dic, el corte del 15 nov; del 6 al 15 dic, el ciclo que cierra el 15 dic. Un pago vencido no se arrastra (límite de la regla 8, se revisa en la v1). |
| 2026-11-09 | `GET /summary` v1: saldo real (débito y efectivo; las cuentas de ahorro no cuentan), deuda de tarjetas (una tarjeta con saldo a favor resta), MSI por cargar (mensualidades con fecha de cargo posterior a hoy, sin compras borradas) y próximo pago de cada tarjeta. No acepta `?on=`: los saldos no se filtran por fecha, y mezclar días daría cifras incoherentes. |
| 2026-11-09 | `PATCH /accounts/{id}` edita nombre (409 si ya existe), color (`null` lo quita), saldo inicial (para corregir errores de captura) y, en tarjetas, la configuración de crédito: los campos enviados se combinan con los actuales y se validan juntos. El tipo, la posición y archivar no se editan (422; reordenar y archivar son de la v1). |
| 2026-11-09 | Cambiar el día de corte de una tarjeta recalcula la fecha de corte y de cargo de todas sus mensualidades MSI, incluidas las de compras borradas; los montos no cambian. Pensado para corregir errores: si un banco cambiara de verdad el día de corte, también se reescribirían los cortes pasados (se revisa en la v1). |
| 2026-11-09 | En los servicios que editan, primero se valida todo y después se aplican los cambios, para que una edición rechazada no deje nada a medias. |
| 2026-11-09 | Tipos del frontend generados con `openapi-typescript` (`npm run api:types`, con el backend levantado). `src/api/schema.d.ts` se sube al repo para compilar sin backend y ver en el diff cómo cambia el contrato. `openapi-typescript` 7 pide TS 5 como peer: un `overrides` acotado a ese paquete le da nuestro TS 6 (mejor que `--legacy-peer-deps`, que relaja todos los peers). Un chequeo en CI de que los tipos estén al día se evalúa con GitHub Actions en la v1. |
| 2026-11-09 | Llamadas con `openapi-fetch` y TanStack Query. `unwrap()` convierte las respuestas con error en `ApiError` (`status`, `detail` de FastAPI como mensaje; los 422 juntan sus `msg`). Claves de caché centralizadas en `queryKeys` para que las mutaciones del día 11 invaliden lo necesario. Por defecto: `staleTime` 30 s y un reintento. Sin MSW por ahora: las pruebas simulan `fetch`. |
| 2026-11-09 | `formatMoney` formatea el string de la API con `Intl.NumberFormat('es-MX', MXN)`, que trata los strings como decimales exactos (ES2023), sin pasar por `float`. Rechaza lo que no tenga forma de monto en lugar de mostrar `NaN` y muestra el cero negativo sin signo. |
| 2026-11-09 | Primera pantalla: resumen (saldo real, deuda de tarjetas, MSI por cargar; disponible se agrega el día 10, sin hueco vacío mientras tanto), una tarjeta por cuenta y los últimos 50 movimientos por día. Una columna en móvil y dos desde `lg`. Solo lectura: crear, editar y borrar llegan con la captura del día 11. |
| 2026-11-09 | En la pantalla, cada sección maneja su propio estado de carga, error (con "Reintentar") y vacío, para que una llamada que falla no deje la página en blanco. El frontend no hace cuentas con dinero: la deuda y el próximo pago de cada tarjeta vienen de `/summary`. Una transferencia o pago de tarjeta se muestra como una sola fila. |
| 2026-11-09 | Las fechas de la API (`AAAA-MM-DD`) nunca pasan por `new Date(iso)`, que las lee como medianoche UTC y en México las muestra un día antes. `lib/dates.ts` las separa y formatea en UTC con `Intl` (es-MX: "vie 20 de nov", "5 dic"). |
| 2026-11-10 | Menos pruebas: un caso por regla (sin variantes parametrizadas del mismo caso), solo los bordes que están en este registro, y las validaciones se prueban en el dominio, no otra vez en la API. En la API, el camino feliz de cada endpoint y solo los errores con decisión propia (404, 409, edición rechazada sin cambios). Meta: de 265 a unas 115 pruebas en el backend. El invariante del modo ahorro se cubre con pruebas de escenario que lo revisan después de cada paso. |
| 2026-11-10 | Advertencias en compras a MSI: nivel 1 si el contable de la primera mensualidad supera el disponible; nivel 2 si el total real supera el saldo real. Si se cumplen ambas, solo el nivel 2. |
| 2026-11-10 | Las siete cifras se calculan al pedirlas, no se guardan: así editar, borrar o restaurar un movimiento no desincroniza nada. Disponible = saldos iniciales + contables de débito, efectivo y crédito − contable de las mensualidades MSI ya cargadas − apartado pendiente − ahorros con meta + sobrante liberado. Sobrante = Σ(real − contable) de esas cuentas + contable de mensualidades cargadas + MSI por cargar − sobrante liberado. Ahorros con meta valen 0 hasta la v1. |
| 2026-11-10 | La cuenta Sobrante como fila en `/accounts` se pospone a la v1 (con su historial): su saldo no sale de movimientos propios. Mientras tanto la cifra vive en `/summary`. |
| 2026-11-10 | Liberar sobrante: pasa una cantidad del sobrante al disponible. Debe ser mayor a 0, no mayor al sobrante y múltiplo del redondeo (con $196.11 y múltiplo 10, máximo $190). `/summary` devuelve cuánto se puede liberar. |
| 2026-11-10 | Apartados (`commitments`): nombre, monto y fecha esperada opcional; la recurrencia queda para la v1. Se paga con un gasto que lleva `commitment_id`; el apartado está pagado mientras ese gasto no esté borrado (sin campo de estado). Sin contable explícito, el contable del pago es el mayor entre el real y el monto del apartado (luz de $487 con $500 apartados: $13 al sobrante). Un apartado pagado no se edita (409). |
| 2026-11-10 | Preferencias: modo (simple o ahorro) y múltiplo de redondeo (entero de 1 a 1000, 10 por defecto). Sin fila guardada se responden los valores por defecto. El modo solo cambia lo que muestra el frontend: el backend guarda siempre ambos montos y `/summary` siempre da las siete cifras. |
| 2026-11-10 | Las advertencias de nivel 1 y 2 son una regla del dominio desde el día 10; el endpoint que las expone llega el día 11 con el formulario de captura. |
| 2026-11-10 | Borrar apartados: `DELETE /commitments/{id}` (borrado lógico, 204) y `POST /commitments/{id}/restore`. Solo se borran pendientes: uno pagado responde 409 (se borra antes el pago). Un apartado borrado da 404, no cuenta en el apartado y no se puede pagar; restaurar un pago cuyo apartado está borrado responde 409. |
| 2026-11-10 | Deshacer una liberación de sobrante: `DELETE /leftover-releases/{id}` (borrado lógico, 204), siempre permitido porque solo hace crecer el sobrante. Sin endpoint para listarlas: el `id` llega en la respuesta del `POST`; el historial va con la cuenta Sobrante en la v1. |
| 2026-11-10 | `PATCH /movements/{id}` acepta `commitment_id` en gastos: otro apartado pendiente mueve el pago (404 si no existe, 409 si ya está pagado) y `null` lo desliga. Sin contable explícito, el contable pasa a ser el mayor entre el real y el monto del nuevo apartado o, al desligarlo, el real. |
| 2026-11-10 | El día 11 empieza con pruebas completas (suites de backend y frontend, `alembic check`, pre-commit en todo el repo y `docker compose up --build` desde cero) y una segunda ronda de pruebas manuales con modo ahorro (sección 9 de `docs/PRUEBAS-MANUALES.md`), antes de la captura. Si la captura no alcanza, termina el jueves 12 y la pantalla de tarjeta detallada se hace más ligera. |
| 2026-11-11 | Se invierte el orden del día 11: primero la captura convencional y después la segunda ronda de pruebas manuales, para hacer desde la interfaz los pasos con movimientos (lo demás, en Swagger). |
| 2026-11-11 | La advertencia de nivel 2 (el real supera el saldo real) aplica siempre, en modo simple y en modo ahorro, con el botón "Guardar de todos modos". La de nivel 1 (el contable supera el disponible) solo en modo ahorro. |
| 2026-11-11 | Contable de las mensualidades MSI en modo ahorro: cada mensualidad se redondea hacia arriba al múltiplo del usuario y la diferencia va al sobrante; la compra por el total sigue con contable 0 y baja el crédito disponible por el total exacto. Ejemplo: $1,000 a 3 MSI = 333.33, 333.33 y 333.34, con contable de 340 cada una ($20 al sobrante en total). "MSI por cargar" se sigue midiendo con el monto real de las mensualidades. |
| 2026-11-11 | Contable propuesto al capturar en modo ahorro: los gastos se redondean hacia arriba al múltiplo y los ingresos hacia abajo (387.56 → 390; 10,164.67 → 10,160); el usuario lo puede cambiar. Lo calcula `POST /movements/preview`, que también da la advertencia y no guarda nada, para que el frontend no haga cuentas con dinero. Si el gasto paga un apartado, se propone el mayor entre el real y el apartado, y el nivel 1 compara solo lo que pasa del apartado. |
| 2026-11-11 | En modo simple, el contable de las mensualidades MSI es igual a su monto. Cuenta el modo al crear la compra; las compras existentes no se recalculan. |
| 2026-11-11 | Flujo de teclado del panel de captura (se adelanta del diseño de la fase 2): `N` abre en Gasto con el foco en las pestañas; `←` `→` cambian el tipo sin dar la vuelta (0 veces = gasto, 1 = ingreso, 2 = transferencia, 3 = pago de tarjeta); `Enter` en las pestañas va al monto y en cada campo pasa al siguiente; `Enter` en el último campo guarda directo. `Ctrl+Enter` guarda en cualquier momento: si quedan campos después del actual (vacíos o con su valor por defecto), muestra un aviso ágil dentro del panel con esos valores (`Enter` guarda, `Esc` regresa al campo). Sin monto, marca el error. El botón Guardar guarda directo. Al guardar, el flujo se reinicia en Gasto con el foco en las pestañas, para que el número de `→` siempre signifique el mismo tipo. Las advertencias de nivel 1 y 2 van aparte: el nivel 2 sigue pidiendo "Guardar de todos modos". |
| 2026-11-11 | En el panel, el contable propuesto (y la advertencia) se pide una sola vez, cuando el monto real está completo: al presionar `Enter` en el monto o al salir del campo (ratón o toque en móvil), no mientras se escribe. `Ctrl+Enter` desde el monto lo llena igual que un `Enter` antes de seguir con el guardado. Se implementa el día 12. |
| 2026-11-11 | Por ahora todos los datos de la BD de desarrollo son de prueba: las pruebas manuales se comparan con el cálculo exacto de cada paso, no con estados de cuenta. El estado al cerrar la segunda ronda (`backups/budget-2026-11-11.dump`) es el nuevo punto de partida. |
| 2026-11-11 | Selector de MSI con teclado: fila 1 con botones `Sin MSI`, 3, 6, 9 y 12 (`←` `→`, como las pestañas de tipo); fila 2 con un campo para otro plazo de 3 a 48 (`↓` baja, `↑` sube). Al llegar no hay nada elegido: `Enter` no avanza hasta elegir algo con `←`, `→` o `↓`; con una opción elegida, `Enter` pasa a Categoría. Se implementa el día 12. |
| 2026-11-11 | Una compra con tarjeta de crédito nunca puede superar su crédito disponible (límite − deuda), ni con advertencia: no hay "Guardar de todos modos". En MSI se compara el total. Lo rechaza el backend (y `POST /movements/preview` lo avisa para que el panel no ofrezca guardar). Aplica también al editar un gasto de tarjeta y al restaurar uno borrado (confirmado el mismo día). Si restaurar dejaría la tarjeta por encima del límite, se rechaza y se le explica al usuario cómo corregirlo a mano, paso a paso: borrar los movimientos posteriores que no debieron aceptarse, restaurar el original y capturar de nuevo lo que sí ocurrió. No se corrige automáticamente: solo el usuario sabe cuáles de sus gastos son reales. |
| 2026-11-12 | El límite de crédito solo aplica a compras (gastos en tarjeta, incluidas las MSI): al crear, al editar (solo si el monto sube; el monto anterior cuenta como disponible, y bajarlo siempre se permite) y al restaurar. Borrar o reducir un pago de tarjeta y borrar una devolución también suben la deuda, pero no se bloquean; esos casos se revisan en la fase 2. Al crear o editar responde 422; al restaurar, 409 con los pasos de la corrección manual. `POST /movements/preview` devuelve `credit_limit_excess` (cuánto se pasa) y en ese caso no da advertencia; el panel muestra el mensaje en rojo y deshabilita Guardar. |
| 2026-11-12 | Selector de MSI: al llegar ya está elegido `Sin MSI` (cambia la decisión del 11 nov de empezar sin nada elegido), así que `Enter` avanza directo a Categoría. `←` `→` eligen entre `Sin MSI`, 3, 6, 9 y 12 sin dar la vuelta; `↓` baja al campo "Otro plazo" (3 a 48) y `↑` regresa. Un plazo inválido marca el error y `Enter` no avanza; vaciar el campo regresa a `Sin MSI`. |
| 2026-11-12 | El preview se pide con los textos completos: el monto, el contable escrito a mano y "Otro plazo" se confirman con `Enter`, `Ctrl+Enter` o al salir del campo; las listas y los botones cuentan al instante. Se quita la espera de 300 ms tras cada tecla. Mientras se cambia un texto ya confirmado, no se muestra la sugerencia anterior. Guardar siempre revisa lo que está escrito en ese momento. |
| 2026-11-12 | En móvil, un botón `+` fijo abajo a la derecha abre la captura (se adelanta de la captura táctil de la fase 2) y el botón "Nuevo" del encabezado queda solo desde `sm`. En móvil los campos del panel usan 16 px de letra, porque iOS hace zoom al enfocar campos con menos. Revisado en Chrome con emulación de 375 px antes de probar en el celular. |
| 2026-11-12 | Pantalla de tarjeta como panel (mismo contenedor que la captura: pantalla completa en móvil, lateral en escritorio), no como página: el router y la navegación Movimientos/Cuentas/Tarjetas se deciden en la v1. Se abre tocando una tarjeta de crédito en Cuentas o con su botón "Ver detalle". Muestra deuda y crédito disponible, por pagar con días para vencer, el desglose del estado de cuenta de ese corte y los MSI activos. |
| 2026-11-12 | `/summary` da `days_until_due` en el próximo pago de cada tarjeta (0 el día límite; nunca negativo, porque pasada la fecha se muestra el ciclo abierto). `GET /cards/{id}/installment-plans` lista las compras a MSI con mensualidades por facturar: facturadas, lo que falta y el siguiente corte. Una mensualidad se cuenta como facturada cuando su corte ya pasó; el día de corte el ciclo sigue abierto (regla 4). Las compras borradas no aparecen. |
| 2026-11-14 | Se quita el demo del 13 nov: era un hito personal y nadie lo iba a ver. La prueba en el celular se hace el 14; los datos semilla y el video pasan al README de portafolio de la v1. |
| 2026-11-14 | Nueva fecha de la v1: **13 dic** (antes 4 dic). El usuario no trabaja del 16 al 23 nov; el 24 trabaja medio día y retoma completo el 25. Los domingos son de descanso. Quedan unos 17.5 días de trabajo, así que se recorta alcance en lugar de comprimir: búsqueda, etiquetas y editar en lote pasan a después de la v1. |
| 2026-11-14 | Orden de la v1 en cuatro bloques: A) lo que falta para el uso diario (editar, borrar y deshacer desde la lista, apartados, liberar sobrante, PWA), para que el usuario use la app con sus datos reales desde el 27 nov; B) usuarios y CI; C) modo ahorro completo y tarjetas, con el arrastre de saldo no pagado como prioridad; D) calidad y lanzamiento. Si algo se atrasa se recorta primero el historial de Sobrante, después los apartados recurrentes y después adelantar o liquidar MSI. El arrastre de saldo, el login y las pruebas no se recortan. |
| 2026-11-14 | Selector de MSI: "Otro plazo" deja de ser un campo de texto y pasa a una fila de botones que se desliza en horizontal, solo con los plazos enteros que faltan (4, 5, 7, 8, 10, 11 y 13 a 48); así no hay plazos inválidos que marcar. Cambia la decisión del 12 nov. `↓` desde la primera fila elige el último plazo usado abajo (4 al principio), `←` `→` eligen sin dar la vuelta y `↑` regresa a `Sin MSI` sin cambiar el plazo elegido. Se descartó una barra deslizante: 46 posiciones en el ancho de un celular son unos 7 px por mes, difícil de atinar con el dedo. |
| 2026-11-14 | Desde el celular la app se abre por HTTP en la IP local, que no es un contexto seguro: el frontend no usa APIs que lo exijan (`crypto.randomUUID` rompía el guardado). El ID temporal del guardado optimista es un contador local, porque nunca se manda a la API. El service worker de la PWA también exige HTTPS, así que para probarla en el celular hará falta HTTPS local (se resuelve con la tarea de PWA del bloque A). |
| 2026-11-14 | El jueves 19 nov se suma como día extra de trabajo dentro de la semana de ausencia. Se dedica a editar, borrar y deshacer desde la lista, que pasa del 14 al 19 (propuesta abajo, en el bloque A, pendiente de aprobar). |
| 2026-11-15 | Se aprueba la propuesta de editar, borrar y deshacer desde la lista y se implementa el domingo 15 (se adelanta del jueves 19). Las pruebas en el navegador quedan para el jueves 19, junto con la pantalla de apartados. |
| 2026-11-15 | Si el límite de crédito impide deshacer un borrado, el paso 2 de la corrección manual en la interfaz dice "captura de nuevo esta compra" en lugar de "restaura esta compra": cerrado el aviso de deshacer, la interfaz no tiene cómo restaurar un movimiento borrado. El mensaje del backend no cambia. |
| 2026-11-22 | Nuevo viaje: sin trabajo del viernes 27 nov al martes 1 dic. El lunes 23 al jueves 26 se trabaja (cambia la ausencia hasta el 23 y el medio día del 24). El jueves 19 no se usó. |
| 2026-11-22 | Horas de trabajo: los bloques de gamedev del horario semanal del usuario (hoja "Plan semanal"), unas 16.5 h por semana (lun y mar 3.5 h, mié a vie 2.5 h, sáb 2 h; domingo libre), en lugar de ~36 h. El horario está a prueba del 23 al 26 nov y el plan se ajusta después. Supuesto: sin trabajo el 24 y 25 dic ni el 31 dic y 1 ene. |
| 2026-11-22 | Se mueve la fecha de la v1 en lugar de recortar alcance: **sábado 16 de enero de 2027** (antes 13 dic). Se mantiene el orden de recorte si algo se atrasa. |
| 2026-11-22 | GitHub Actions se adelanta al bloque A (2–5 dic), antes del login: son unas 4 h y desde ahí cada push pasa por lint, tipos y pruebas. El uso con datos reales empieza el lunes 7 dic (antes el 27 nov): la app corre en la PC y durante el viaje no estaría disponible. |
| 2026-11-23 | Pruebas en el navegador de editar, borrar y deshacer: sale un bug (al editar un gasto que paga un apartado, el contable propuesto no aparece al confirmar el nuevo monto). Las pruebas en el celular se posponen. |
| 2026-11-23 | Cada sesión de gamedev cuenta como un día de trabajo del plan, aunque sea intensiva y más corta. Así, la v1 termina a más tardar el **domingo 20 de diciembre** (lanzamiento el sábado 19; el 20 es colchón). Cambia la decisión del 22 nov (16 ene). Quedan 19 sesiones del 24 nov al 19 dic. Se mantiene el orden de recorte. |
| 2026-11-23 | Se agrega a la v1 un día para diseñar la captura rápida, con un modo de una mano que se use solo con el teclado numérico como panel principal (sábado 5 dic). Ese día se decide si la implementación entra en la v1 o queda para después. |
| 2026-11-26 | `POST /movements/preview` acepta `movement_id` opcional: el movimiento que se edita. El apartado que ese movimiento ya paga cuenta como pagable (sin él respondía 409 y el panel de edición se quedaba sin contable sugerido); si lo paga otro gasto, sigue en 409. Las advertencias del preview al editar se siguen ignorando. |
| 2026-11-26 | Pantalla de apartados: una sección "Apartados" debajo de Cuentas, solo en modo ahorro. Pendientes primero (con fecha y botón Pagar) y pagados plegados en "Pagados (n)". Crear y editar en un panel lateral; uno pagado se abre en solo lectura (se borra antes su pago). Borrar es inmediato, con aviso de deshacer de 8 s (un solo aviso a la vez, de movimiento o de apartado). Pagar abre la captura en Gasto con el apartado elegido, su nombre como descripción, el monto vacío y el foco en el monto. |
| 2026-11-30 | Liberar sobrante desde la interfaz: botón "Liberar" en la línea de detalle del resumen (solo en modo ahorro y si lo liberable es mayor a $0). Abre un panel lateral con el monto ya escrito con el máximo liberable (`Enter` libera todo) y el máximo y el múltiplo como ayuda. El frontend no valida máximo ni múltiplo: los rechaza el backend y el panel muestra su mensaje. Al liberar, aviso de deshacer de 8 s ("Sobrante liberado"), que comparte la regla de un solo aviso a la vez con los de movimientos y apartados. Sin guardado optimista. |
| 2026-11-30 | PWA con `vite-plugin-pwa`: el service worker solo guarda los archivos de la app, nunca respuestas de `/api` (un saldo viejo sería peor que el error "Sin conexión"); capturar sin conexión queda fuera de la v1. Una versión nueva muestra "Hay una versión nueva · Actualizar" y no se recarga sola, para no perder una captura a medio escribir. En desarrollo no hay service worker; se prueba con `npm run pwa:preview` (puerto 4173). |
| 2026-11-30 | HTTPS local con `mkcert` (gratis y local): un certificado autofirmado no basta, porque Chrome no registra service workers con advertencias de certificado. Cada equipo tiene su propia autoridad y el celular instala las dos. Vite usa HTTPS solo si existen `frontend/certs/cert.pem` y `key.pem`; sin ellos todo sigue en HTTP (pruebas y CI no cambian). |
| 2026-11-30 | El ícono "$" sobre azul es provisional. El diseño de toda la app (ícono incluido) se hará después con Claude Design; falta decidir en qué momento del plan. |

## Resumen

Una webapp de finanzas personales que entiende cómo funcionan las tarjetas en México (corte, fecha límite de pago y meses sin intereses) y que, en modo ahorro, distingue tu saldo real de tu dinero disponible. v1 lista para usuarios externos a más tardar el 20 de diciembre de 2026 (2026-11-14: se quitó el demo del 13 de noviembre y la v1 se movió del 4 al 13 de diciembre; 2026-11-22: se movió al 16 de enero; 2026-11-23: regresa al 20 de diciembre).

**Objetivos**

- Registrar un movimiento rápido y sin fricción; primero con captura convencional, después con barra de comandos y gestos.
- Saber en todo momento cuánto debo pagar de cada tarjeta y antes de qué fecha.
- Construir un proyecto de portafolio full stack, con pruebas, CI y listo para deploy.

**Supuestos de trabajo**

- Una sesión de gamedev por día, de lunes a sábado (unas 16.5 h por semana), y cada sesión cuenta como un día de trabajo del plan (2026-11-23; antes ~6 h al día, 6 días a la semana).
- Un solo desarrollador, presupuesto cero, todo corre en local con Docker.
- Moneda única: MXN. Sin conexión a bancos; los datos se capturan a mano.

**Alcance**

| | Hecho al 12 nov | v1 (20 dic) |
| --- | --- | --- |
| Cuentas | Débito, efectivo, crédito y la cuenta Sobrante | + cuentas de ahorro con meta, archivar, reordenar, colores |
| Movimientos | Gasto, ingreso, transferencia, pago de tarjeta | + editar, borrar y deshacer desde la lista (búsqueda, etiquetas y editar en lote, después de la v1) |
| Tarjetas de crédito | Corte, fecha de pago, saldo del ciclo | + pago para no generar intereses, alertas en la app |
| MSI | Alta de compra y mensualidades por ciclo | + adelantar mensualidades, liquidar |
| Modo ahorro | Monto real y contable, apartados, sobrante, advertencias de compra | + redondeo automático, apartados recurrentes |
| Captura | Formulario convencional rápido, web y móvil | Igual, pulido; barra de comandos y gestos pasan a la fase 2 |
| Usuarios | Un usuario local | Registro, login y datos aislados por usuario |
| Calidad | Pruebas del dominio | + pruebas de API y E2E, CI en GitHub |

**Fuera de alcance por ahora:** sincronización bancaria, varias monedas, presupuestos por categoría, cobro de donaciones (solo un enlace), app nativa.

## Stack recomendado

FastAPI en el backend y React con TypeScript en el frontend: es la combinación con más vacantes para perfiles junior/mid full stack y deja ver tipado de punta a punta.

| Capa | Elección | Por qué suma al CV |
| --- | --- | --- |
| Backend | Python 3.12 + FastAPI + Pydantic v2 | API moderna, async, documentación OpenAPI automática |
| ORM y migraciones | SQLAlchemy 2.0 + Alembic | El estándar en Python; las migraciones se piden en casi cualquier puesto |
| Base de datos | PostgreSQL 16 | La base relacional más pedida; transacciones y `NUMERIC` para dinero |
| Frontend | React 19 + TypeScript + Vite | El framework con más demanda; TypeScript ya es requisito común |
| Estado del servidor | TanStack Query | Caché, reintentos y actualizaciones optimistas para que la captura se sienta instantánea |
| Estilos | Tailwind CSS | Rápido para iterar en web y móvil con un solo código |
| Cliente de API | Tipos generados desde OpenAPI (`openapi-typescript`) | Contrato tipado entre backend y frontend |
| PWA | `vite-plugin-pwa` | Instalable en el celular sin tienda de apps |
| Pruebas | pytest + httpx, Vitest, Playwright | Pruebas unitarias, de API y E2E: muy valorado en entrevistas |
| Infraestructura | Docker Compose, GitHub Actions | Todo local hoy; el mismo contenedor sirve para el deploy |
| Calidad | Ruff, mypy, ESLint, Prettier, pre-commit | Señal de profesionalismo en el repo |

**Alternativa considerada:** Next.js o NestJS con TypeScript en todo el stack. Tiene buena demanda, pero cambiarías Python por Node; con FastAPI ya muestras dos lenguajes, lo cual suele pesar más en un CV.

## Modelo de dominio y reglas de negocio

El corazón del proyecto es la tarjeta de crédito: un ciclo de corte, una fecha límite y compras a MSI que se reparten entre ciclos. Todo lo demás es un movimiento entre cuentas.

**Entidades**

| Entidad | Campos clave | Notas |
| --- | --- | --- |
| Cuenta | tipo (débito, efectivo, crédito, ahorro), nombre, saldo inicial, color | Una tabla con campos opcionales para crédito; ahorro: "Sobrante" por defecto y cuentas con meta (monto objetivo, estado) |
| Config. de crédito | límite, día de corte, regla de pago (día fijo o días después del corte) y su valor | Uno a uno con la cuenta de crédito |
| Movimiento | cuenta, tipo, monto real, monto contable, fecha, descripción, categoría, apartado | Tipos: gasto, ingreso, transferencia, pago de tarjeta. Monto contable = real en modo simple |
| Transferencia | grupo que une dos movimientos | Sale de una cuenta y entra a otra en una sola transacción de BD |
| Apartado | nombre, monto, fecha esperada, recurrencia, estado | Gasto contemplado del modo ahorro; se consume al pagarlo |
| Plan MSI | cuenta, monto total, meses, fecha de compra | Genera una mensualidad por ciclo |
| Mensualidad MSI | plan, número, monto, monto contable, fecha de corte, fecha de cargo al disponible | Se calcula al crear el plan; no es un movimiento |
| Categoría | nombre, ícono | Precargadas; el usuario puede agregar |
| Preferencias | modo (simple o ahorro), múltiplo de redondeo | Una por usuario |

**Reglas**

1. El dinero se guarda como `NUMERIC(12,2)` en Postgres y `Decimal` en Python; nunca `float`.
2. Saldo de débito/efectivo = saldo inicial + ingresos − gastos ± transferencias.
3. Deuda de crédito = cargos − pagos, incluido el total de las compras a MSI. Crédito disponible = límite − deuda.
4. El ciclo de una tarjeta va del día siguiente al corte anterior hasta el día de corte, inclusive: una compra hecha el día de corte entra en el ciclo que cierra ese día. Ejemplo con corte el 15: el ciclo va del 16 del mes anterior al 15; una compra del 15 de noviembre entra en el corte del 15 de noviembre y una del 16, en el del 15 de diciembre. (Confirmado con dos estados de cuenta reales.)
5. Si el día de corte o de pago no existe en el mes (por ejemplo 31 en noviembre), se usa el último día del mes.
6. Una compra a MSI ocupa el crédito completo de inmediato (se registra como un gasto por el total), pero solo su mensualidad entra en el pago de cada ciclo. La primera mensualidad cae en el ciclo de la compra. Plazos de 3 a 48 meses.
7. Mensualidad = total ÷ meses, redondeada a centavos; la última absorbe la diferencia para que la suma cuadre exacta.
8. Pago para no generar intereses = cargos normales del ciclo cerrado + mensualidades MSI de ese ciclo − pagos hechos después del corte.
9. Un pago de tarjeta es una transferencia de una cuenta de débito (o efectivo) a la cuenta de crédito.
10. Los movimientos nunca se borran físicamente: se marcan como eliminados para poder deshacer.

**Confirmado con tus tarjetas reales (2026-11-05):** una compra hecha el día de corte entra en ese mismo ciclo, según dos estados de cuenta de bancos distintos.

**Límites conocidos del estado de cuenta (2026-11-06):** la regla 8 no arrastra saldo de ciclos que no pagaste completos, y el saldo inicial de una tarjeta no cae en ningún ciclo. Para el demo basta; se revisa en la v1.

**Fecha límite de pago (2026-11-06):** depende del banco, así que cada tarjeta elige una de dos reglas:

- Día fijo: la primera fecha con ese día del mes posterior al corte (con la regla 5 si el día no existe). Con corte el 15 y pago el 5, el corte del 15 de noviembre se paga el 5 de diciembre.
- Días después del corte: la fecha de corte más N días naturales. Con corte el 15 y 20 días, el corte del 15 de noviembre se paga el 5 de diciembre.

## Modo ahorro

Un modo opcional que separa el dinero que tienes del dinero que de verdad puedes gastar. Con $5,000 en el banco y la luz de $500 ya contemplada, tu disponible es $4,500.

**Siete cifras**

| Cifra | Qué es | En el ejemplo |
| --- | --- | --- |
| Saldo real | Lo que hay en tus cuentas de débito y efectivo | $5,000.00 |
| Apartado | Gastos contemplados que aún no pagas | $500.00 |
| Deuda de tarjetas | Lo que debes en tus tarjetas de crédito | $0.00 |
| Disponible | Lo que puedes gastar sin tocar lo apartado, lo ahorrado ni lo que debes | $4,500.00 |
| Sobrante | Saldo a favor que generan tus redondeos, en la cuenta "Sobrante" | $0.00 |
| Ahorros con meta | Lo depositado en tus cuentas de ahorro con objetivo | $0.00 |
| MSI por cargar | Mensualidades MSI que aún no se descuentan de tu disponible (ya están dentro de la deuda) | $0.00 |

En pantalla, las cuatro principales son saldo real, disponible, deuda de tarjetas y MSI por cargar; apartado, ahorros con meta y sobrante van como detalle.

Las siete siempre cuadran (invariante que se prueba en cada operación):

```
Saldo real = Disponible + Apartado + Deuda de tarjetas + Ahorros con meta + Sobrante − MSI por cargar
```

El invariante no suma deudas a tu dinero: reparte tu saldo real en partes. Despejado: Disponible = Saldo real − Apartado − (Deuda − MSI por cargar) − Ahorros − Sobrante. Tu dinero neto sería Saldo real − Deuda de tarjetas.

**Monto real y monto contable**

Cada movimiento guarda dos montos: el real, que es lo que se movió en el banco o la tarjeta, y el contable, que es lo que afecta tu disponible. La diferencia se acumula en el sobrante. En modo simple ambos son iguales.

| Paso | Real (MXN) | Contable (MXN) | Saldo real | Deuda | Disponible | Sobrante |
| --- | --- | --- | --- | --- | --- | --- |
| Inicio, luz apartada ($500) | — | — | 5,000.00 | 0.00 | 4,500.00 | 0.00 |
| Cine con débito | −387.56 | −400.00 | 4,612.44 | 0.00 | 4,100.00 | 12.44 |
| Despensa con tarjeta | −634.00 | −640.00 | 4,612.44 | 634.00 | 3,460.00 | 18.44 |
| Quincena | +10,164.67 | +10,000.00 | 14,777.11 | 634.00 | 13,460.00 | 183.11 |
| Pago de luz (costó 487.00) | −487.00 | −500.00 del apartado | 14,290.11 | 634.00 | 13,460.00 | 196.11 |
| Pago de tarjeta | −634.00 | — | 13,656.11 | 0.00 | 13,460.00 | 196.11 |

**Reglas**

1. En gastos el monto contable es mayor o igual al real; en ingresos, menor o igual. La app avisa si capturas lo contrario.
2. Al capturar, la app propone el monto contable redondeando al múltiplo que elijas (10 por defecto); lo puedes cambiar a mano.
3. Un apartado tiene nombre, monto y fecha esperada, y puede repetirse (luz cada dos meses). Pagarlo consume el apartado, no el disponible; la diferencia va al sobrante.
4. Una compra con tarjeta de crédito funciona igual que con débito para el disponible: baja por el monto contable. El monto real baja el crédito disponible de la tarjeta y sube su deuda; las cuentas de débito no cambian hasta que pagas.
5. Las compras a MSI no bajan el disponible por el total: cada mensualidad lo baja por su monto contable al inicio de su ciclo (la primera, el día de la compra) y la diferencia del redondeo va al sobrante. El contable de cada mensualidad es su monto redondeado hacia arriba al múltiplo ($1,000 a 3 MSI: 333.33, 333.33 y 333.34, con contable de 340 cada una). El total sí sube la deuda y baja el crédito disponible de la tarjeta desde el día de la compra. Mientras tanto, lo pendiente se ve en "MSI por cargar".
6. Pagar la tarjeta es una transferencia de débito a crédito: bajan el saldo real y la deuda por igual; el disponible y el sobrante no cambian.
7. La cuenta de ahorro "Sobrante" se crea de forma predeterminada y no se puede borrar. Ahí se acumula la diferencia entre montos reales y contables, y no cuenta en el disponible. (2026-11-10: en el demo es una cifra de `/summary`; la cuenta como fila llega en la v1. Se puede liberar al disponible en múltiplos del redondeo.)
8. El modo se activa por usuario. Los datos guardan ambos montos desde el día 1, así que cambiar de modo no pierde información.

**Advertencias en compras con tarjeta de crédito**

El modo ahorro existe para no gastar dinero que no tienes. Por eso, al capturar una compra con tarjeta, la app compara antes de guardar y avisa, sin bloquear:

| Nivel | Cuándo | Qué ve el usuario |
| --- | --- | --- |
| 1 · Aviso | El monto contable supera el disponible | Mensaje en amarillo: "Esta compra supera tu disponible por $X" |
| 2 · Alerta | El monto real supera el saldo real de todas tus cuentas de débito y efectivo | Mensaje en rojo, más visible, y confirmar con un clic extra antes de guardar |

Si se cumplen ambas, solo se muestra el nivel 2. Aplica a cualquier compra con tarjeta, cerca o lejos de la quincena, incluidas las MSI.

**Por modo (2026-11-11):** el nivel 2 aplica siempre, también en modo simple, y el botón cambia a "Guardar de todos modos". El nivel 1 solo en modo ahorro, porque en modo simple no se muestra el disponible.

**En MSI (2026-11-10):** nivel 1 si el contable de la primera mensualidad supera el disponible; nivel 2 si el total real supera el saldo real.

**Límite de crédito (2026-11-11):** antes de las advertencias, una compra que supere el crédito disponible de la tarjeta se rechaza siempre; no es una advertencia y no se puede guardar. Solo aplica a compras: borrar un pago de tarjeta o una devolución no se bloquea (se revisa en la fase 2).

**Cuentas de ahorro con meta**

Además de Sobrante, puedes crear cuentas de ahorro con un objetivo. Funcionan como un apartado que se llena con depósitos desde tu disponible.

| Paso | Disponible | Ahorro "Consola" | Falta | Saldo real |
| --- | --- | --- | --- | --- |
| Crear meta de $10,000 | 13,460.00 | 0.00 | 10,000.00 | 13,656.11 |
| Depositar $1,000 | 12,460.00 | 1,000.00 | 9,000.00 | 13,656.11 |
| Completar con depósitos | 3,460.00 | 10,000.00 | 0.00 | 13,656.11 |
| Retirar ahorro | 13,460.00 | cerrada | — | 13,656.11 |

1. Una meta tiene nombre, monto objetivo y lo ahorrado; la app muestra cuánto falta y el avance.
2. Depositar baja el disponible y sube la meta. El saldo real no cambia: el dinero sigue en tus cuentas.
3. Al llegar al objetivo aparece "Retirar ahorro": cierra la meta y pasa el total a tu disponible para hacer la compra.
4. Puedes tener varias metas a la vez. Sobrante no tiene meta y solo recibe las diferencias de redondeo.

**Por definir:** si se permite retirar una meta antes de completarla y si se puede depositar más del objetivo.

## Diseño de interacción

La captura llega en dos fases: primero una convencional que funcione bien en web y móvil, y después de la v1 la barra de comandos y los gestos, que se diseñarán a detalle en su momento.

**Fase 1 (demo y v1) · captura convencional**

- Un botón "Nuevo" (o la tecla `N`) abre un panel con tipo (pestañas), monto, cuenta y categoría. Fecha de hoy y última cuenta usada por defecto.
- Teclado (2026-11-11): el panel abre en Gasto con el foco en las pestañas; `←` `→` eligen el tipo (sin dar la vuelta) y `Enter` va al monto. `Enter` pasa al siguiente campo y, en el último, guarda. `Ctrl+Enter` guarda en cualquier momento; si faltan campos por revisar, un aviso muestra sus valores (`Enter` guarda, `Esc` regresa). Al guardar, el flujo vuelve a empezar en Gasto. `Esc` cierra el panel.
- En móvil el panel ocupa la pantalla y el campo de monto abre el teclado numérico del sistema.
- En modo ahorro aparece un segundo campo, monto contable, ya precargado con el redondeo propuesto.
- En compras con tarjeta se muestran las advertencias de nivel 1 o 2 antes de guardar.
- Pantalla inicial con saldo real, disponible, deuda de tarjetas y MSI por cargar (apartado, ahorros y sobrante como detalle); y cuánto pagar de cada tarjeta.
- Al elegir plazo MSI se muestran primero `Sin MSI` (elegido al llegar), 3, 6, 9 y 12 meses, con `←` `→`; debajo (`↓`), una fila deslizable con los demás plazos de 3 a 48 (2026-11-14: botones en lugar de un campo de texto).

**Fase 2 (después de la v1) · propuesta preliminar, se detallará más adelante**

*Web: barra de captura.* Una sola barra siempre visible arriba de la lista. Se enfoca con `/` o `N`. Mientras escribes, el texto se convierte en chips (monto, cuenta, categoría, fecha) para que veas cómo se interpretó. `Tab` autocompleta, `Enter` guarda, `Esc` limpia.

| Escribes | Se guarda como |
| --- | --- |
| `350 tacos @bbva #comida` | Gasto de $350 en BBVA, categoría Comida, hoy |
| `+15000 nómina @nu` | Ingreso de $15,000 en Nu |
| `2000 @bbva > @nu` | Transferencia de BBVA a Nu |
| `pago 5000 @bbva > @tdc-oro` | Pago de $5,000 a la tarjeta Oro desde BBVA |
| `12000 laptop @tdc-oro 12msi` | Compra a 12 MSI, mensualidades de $1,000 |
| `90 uber ayer` | Gasto de ayer en la última cuenta usada |

Otros atajos: `↑` `↓` para moverte en la lista, `E` editar, `Supr` eliminar con aviso de deshacer, `Ctrl+Z` deshacer, `1`–`9` para filtrar por cuenta y `?` para ver todos los atajos.

*Móvil: captura táctil.*

1. Un botón `+` grande abre un teclado numérico a pantalla completa: escribes el monto.
2. Debajo aparecen chips de cuenta (la última ya seleccionada) y las 6 categorías que más usas. Un toque elige.
3. Confirmas con un botón grande. Mantener presionado `+` cambia entre gasto, ingreso y transferencia.

En la lista: deslizar a la izquierda elimina (con deshacer), a la derecha duplica. Arriba, las cuentas son tarjetas que se deslizan horizontalmente.

**Principios**

- Un solo nivel de navegación: Movimientos, Cuentas, Tarjetas. Sin submenús.
- La configuración vive dentro de la cuenta que configura, no en una pantalla aparte.
- La UI se actualiza al instante (actualización optimista) y se sincroniza con la API en segundo plano.
- El intérprete de la barra (fase 2) será una función pura en TypeScript con pruebas propias; la API valida igual.

## Arquitectura

Un monorepo con dos aplicaciones y una base de datos, levantadas con `docker compose up`. Las reglas de negocio viven en una capa de dominio sin dependencias de FastAPI ni de la BD, para probarlas aisladas.

```mermaid
flowchart LR
    NAV["Navegador<br/>Web con teclado<br/>Móvil (PWA)"] --> FE["Frontend<br/>React + TypeScript<br/>TanStack Query<br/>Captura de movimientos"]
    FE -->|HTTP / JSON| API
    subgraph BE["Backend FastAPI"]
        API["api/ · routers"] --> SVC["services/"]
        SVC --> DOM["domain/<br/>(reglas puras)"]
        SVC --> REPO["repositories/"]
    end
    REPO --> DB[("PostgreSQL<br/>en Docker")]
```

La API solo traduce HTTP; `services/` orquesta y abre transacciones; `domain/` calcula ciclos, MSI, saldos y modo ahorro sin tocar la base de datos.

**Estructura del repositorio**

```
digital-budget/
├── backend/
│   ├── app/
│   │   ├── domain/        # reglas: ciclos, MSI, saldos, modo ahorro (Python puro)
│   │   ├── models/        # SQLAlchemy
│   │   ├── schemas/       # Pydantic
│   │   ├── repositories/  # acceso a datos
│   │   ├── services/      # casos de uso, transacciones de BD
│   │   └── api/           # routers FastAPI
│   ├── alembic/
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── features/      # movements, accounts, cards
│   │   ├── capture/       # formulario de captura (barra en fase 2)
│   │   ├── api/           # cliente generado desde OpenAPI
│   │   └── ui/            # componentes compartidos
│   └── tests/
├── docker-compose.yml
├── CLAUDE.md
├── docs/PLANEACION.md
└── .github/workflows/ci.yml
```

**API principal (`/api/v1`)**

| Método y ruta | Uso |
| --- | --- |
| `GET/POST /accounts` | Listar y crear cuentas |
| `PATCH /accounts/{id}` | Editar cuenta y su configuración de crédito |
| `GET/POST /movements` | Listar con filtros y registrar gasto, ingreso o transferencia (monto real y contable); la respuesta de validación incluye advertencias de nivel 1 o 2 |
| `PATCH/DELETE /movements/{id}` | Editar o eliminar (borrado lógico) |
| `POST /installment-plans` | Crear compra a MSI y sus mensualidades |
| `GET /cards/{id}/statement?cycle=` | Resumen del ciclo: cargos, MSI, pagado, por pagar, fechas |
| `GET /cards/{id}/installment-plans` | Compras a MSI con mensualidades por facturar y su avance |
| `GET/POST/PATCH /commitments` | Apartados del modo ahorro |
| `DELETE /commitments/{id}`, `POST /commitments/{id}/restore` | Borrar un apartado pendiente (borrado lógico) y deshacerlo |
| `GET /summary` | Las siete cifras del modo ahorro y próximos pagos |
| `POST /savings-goals`, `/{id}/deposit`, `/{id}/withdraw` | Crear metas de ahorro, depositar y retirar al completarlas |
| `GET/PATCH /preferences` | Modo simple o ahorro y múltiplo de redondeo |
| `POST /leftover-releases`, `DELETE /leftover-releases/{id}` | Liberar sobrante al disponible en múltiplos del redondeo y deshacerlo |
| `POST /auth/register`, `/auth/login` | Usuarios (v1, semana 1) |

**Listo para deploy sin costo hoy:** configuración por variables de entorno, contenedores con imágenes de producción, migraciones automáticas al arrancar, CORS configurable y `user_id` en todas las tablas desde el día 1, aunque el demo tenga un solo usuario.

## Plan al demo (4–13 nov)

Ocho días de trabajo y un día de respiro. Primero el dominio con pruebas, luego la API, al final la interfaz: así la lógica de tarjetas queda sólida aunque la UI se recorte.

**Mié 4 · Base del proyecto**

- [x] Crear repo en GitHub con la estructura del monorepo
- [x] `docker-compose.yml` con Postgres, backend y frontend
- [x] FastAPI con `/health` y Vite + React + TS + Tailwind arrancando
- [x] Ruff, mypy, ESLint, Prettier y pre-commit

**Jue 5 · Cuentas y movimientos**

- [x] Modelos de cuenta, movimiento (con monto real y contable) y categoría + primera migración
- [x] Cálculo de saldos en `domain/` con pruebas
- [x] Transferencias como dos movimientos en una transacción
- [x] (Adelantado del día 9) API mínima: crear y listar cuentas, categorías, movimientos y transferencias

**Vie 6 · Ciclos de tarjeta de crédito**

- [x] Cálculo del ciclo, fecha de corte y fecha de pago
- [x] Pruebas de bordes: día 31, febrero, compra el día de corte (entra en ese ciclo), cambio de año
- [x] Pago de tarjeta y deuda/crédito disponible (con MSI, la deuda incluye el total de la compra)

**Sáb 7 · MSI**

- [x] Plan MSI y generación de mensualidades con redondeo exacto
- [x] Endpoint de resumen del ciclo (`/cards/{id}/statement`)

**Dom 8 · Respiro o colchón** para lo que se haya atrasado.

**Estado al cerrar la sesión del 2026-11-06:** días 4 a 7 completos (el 6 y el 7 se hicieron el mismo 6 de noviembre, así que hay un día de adelanto). Pendientes menores: la base de desarrollo tiene una tarjeta de prueba "Smoke TDC" con una compra a 3 MSI (se borra con `docker compose down -v`); las advertencias de nivel 1 y 2 en MSI se definen el día 10.

**Lun 9 · API completa y primera pantalla**

> **Propuesta detallada (2026-11-06), aprobada el 2026-11-09:**
>
> - `PATCH /movements/{id}`: en gastos e ingresos se editan monto, contable, fecha, descripción y categoría (cambiar cuenta o tipo = borrar y capturar de nuevo). En transferencias y pagos de tarjeta se editan las dos partes juntas (monto, fecha, descripción). Las compras a MSI no se editan por ahora (adelantar o liquidar es de la v1).
> - `DELETE /movements/{id}` (borrado lógico) y `POST /movements/{id}/restore` (deshacer). Borrar una transferencia borra sus dos partes; borrar una compra a MSI saca sus mensualidades del estado de cuenta.
> - `GET /summary` v1: saldo real, deuda de tarjetas, MSI por cargar y próximo pago de cada tarjeta. Disponible, apartado, ahorros y sobrante se agregan el día 10.
> - Frontend: tipos con `openapi-typescript` + llamadas con `openapi-fetch` (`npm run api:types`, archivo generado en el repo), TanStack Query y `formatMoney` sin `float`, con pruebas en Vitest.
> - Primera pantalla: cifras del resumen arriba, una tarjeta por cuenta (en crédito: disponible y próximo pago) y lista de movimientos. Responsiva, sin menús.
> - Al cerrar el día: sesión de pruebas manuales con datos reales (guion en `docs/PRUEBAS-MANUALES.md`): dar de alta cuentas reales, capturar un ciclo cerrado (con MSI si hay), comparar `/cards/{id}/statement` con el estado de cuenta del banco, probar editar/borrar/deshacer y anotar diferencias. Antes, agregar a CLAUDE.md un comando de respaldo con `pg_dump`, porque `docker compose down -v` borraría esos datos.

- [x] CRUD de movimientos + `/summary` (crear y listar desde el día 5; `PATCH`, `DELETE` y `restore` de movimientos y `GET /summary` hechos el 2026-11-09)
- [x] `PATCH /accounts/{id}` (editar cuenta y su configuración de crédito), agregado el 2026-11-09 para poder corregir errores antes de las pruebas manuales con datos reales
- [x] Generar cliente TypeScript desde OpenAPI (con TanStack Query y `formatMoney`, 2026-11-09)
- [x] Layout con lista de movimientos y tarjetas de cuenta (2026-11-09, revisado por el usuario en el navegador)
- [x] Sesión de pruebas manuales con datos reales y respaldo de la BD (2026-11-09, sin diferencias contra el estado de cuenta)

**Mar 10 · Modo ahorro en el dominio**

- [x] Apartados, deuda de tarjetas y cuenta Sobrante en `domain/` con pruebas del invariante (2026-11-10; la fila de Sobrante en `/accounts` pasa a la v1)
- [x] Regla de advertencias de nivel 1 y 2 con pruebas (2026-11-10; el endpoint llega el día 11)
- [x] Probar con tus números reales: cine, despensa con tarjeta, quincena, luz (2026-11-10: pasa al día 11, junto con la sección 9 de `docs/PRUEBAS-MANUALES.md`; 2026-11-11: hecho con datos de prueba y cálculos exactos)
- [x] Endpoints `/commitments`, `/preferences` y `/summary` con las siete cifras, más `POST /leftover-releases` para liberar sobrante (2026-11-10)

- [x] Borrar y restaurar apartados, deshacer una liberación de sobrante y cambiar el apartado de un pago (2026-11-10)

**Mié 11 · Pruebas completas y captura convencional**

- [x] Pruebas completas en la mañana: suites de backend y frontend, `alembic check`, `pre-commit run --all-files` y `docker compose up --build` desde cero (2026-11-11: 130 pruebas de backend y 28 de frontend en verde; la BD de desarrollo estaba vacía porque el volumen se recreó el 10 nov y se restauró el respaldo del 9)
- [x] Segunda ronda de pruebas manuales con modo ahorro (sección 9 de `docs/PRUEBAS-MANUALES.md`, con respaldo antes y después); incluye la prueba con tus números reales del día 10 (2026-11-11: los 13 pasos cuadraron con el cálculo exacto y el invariante se cumplió en cada uno; salen cuatro tareas para el día 12)
- [x] Panel de nuevo movimiento con valores por defecto y `Enter` para guardar (2026-11-11: gasto, ingreso, transferencia y pago de tarjeta; tecla `N`, `Esc` y última cuenta usada)
- [x] Campo de monto contable con redondeo propuesto en modo ahorro (2026-11-11, con `POST /movements/preview` y el selector de apartado)
- [x] Guardado optimista con TanStack Query y advertencias de nivel 1 y 2 en compras con tarjeta (2026-11-11, incluidas las compras a MSI desde el panel)

**Estado al cerrar la sesión del 2026-11-11:** la captura del día 11 está completa (commits `b9ea558`, `d32e447` y `d7993bc`; 137 pruebas de backend y 46 de frontend en verde) y la segunda ronda de pruebas manuales también: los 13 pasos de la sección 9 de `docs/PRUEBAS-MANUALES.md` cuadraron con el cálculo exacto y el invariante se cumplió en cada uno (solo faltó probar a mano el 409 al borrar un apartado pagado, que tiene prueba automática). Todos los datos de la BD son de prueba: no hay estados de cuenta reales que comparar. El estado al terminar es el nuevo punto de partida (`backups/budget-2026-11-11.dump`, 22:48), con modo ahorro activo, dos apartados pendientes (Luz y Agua) y una compra a 3 MSI; sus cifras están en `docs/pruebas-manuales.local.md`.

Para retomar en una sesión nueva:

1. Proponer el plan del jueves 12 con las cuatro tareas que salieron de las pruebas (disponible y apartados en pantalla, contable propuesto al terminar el monto, selector de MSI con flechas y límite de crédito, que también bloquea al editar y al restaurar, con los pasos de corrección manual al restaurar).
2. Evaluar también con el día 12: editar y borrar desde la lista de movimientos, pantalla de apartados y liberar sobrante desde la interfaz (por ahora en Swagger).

**Jue 12 · Pantallas de saldos y tarjetas**

- [x] Inicio con saldo real, disponible, deuda y MSI por cargar (apartado, ahorros y sobrante como detalle) (2026-11-12: disponible y el detalle solo en modo ahorro; ahorros con meta se muestra aunque valga $0 hasta la v1)
- [x] Contable propuesto al presionar `Enter` en el monto, al salir del campo o con `Ctrl+Enter`, no en cada tecla (pruebas manuales del 11 nov; 2026-11-12, también el contable escrito a mano y "Otro plazo")
- [x] Selector de MSI con flechas: `Sin MSI`, 3, 6, 9, 12 y una fila para otro plazo (pruebas manuales del 11 nov; 2026-11-12, empieza en `Sin MSI`)
- [x] Rechazar compras con tarjeta que superen su crédito disponible, en el backend y en el panel (pruebas manuales del 11 nov; hecho el 2026-11-12, solo compras: pagos y devoluciones se revisan en la fase 2)
- [x] Pantalla de tarjeta: por pagar, días para vencer, MSI activos (2026-11-12, como panel)
- [x] Diseño responsivo y prueba en el celular por la red local (2026-11-12: diseño hecho y revisado en Chrome a 375 px; 2026-11-14: probado en el celular, ver bloque A)

**Estado al cerrar la sesión del 2026-11-12:** las seis tareas del día 12 están hechas salvo la prueba en el celular, que se hace en la sesión de pruebas del 13 (la app ya responde en la red local, `http://<IP de la PC>:5173`). 145 pruebas de backend y 52 de frontend en verde. El panel de captura y el de tarjeta se revisaron en Chrome con emulación de 375 px.

Para retomar en una sesión nueva:

1. Sesión de pruebas en el celular: abrir la app por la red local, capturar con el teclado numérico, MSI con toques, límite de crédito, panel de tarjeta, sin zoom al enfocar campos. Si no carga, revisar el firewall de Windows (regla para el puerto 5173 en redes privadas).
2. Después, las tareas del día 13 (datos semilla, README y video).

**Vie 13 · Demo** (2026-11-14: se quita; la prueba en el celular pasa al bloque A y los datos semilla y el video, al bloque D de la v1)

## Plan a la v1 (14 nov – 20 dic 2026)

Replaneado el 2026-11-14, el 2026-11-22 y el 2026-11-23. Desde el 23 nov el proyecto usa los bloques de gamedev del horario semanal del usuario (hoja "Plan semanal"), que convive con el trabajo de Uber: lunes y martes 3.5 h (2.5 h fuertes y 1 h ligera), miércoles a viernes 2.5 h y sábado 2 h; los domingos son de descanso. Las horas ligeras se usan para pruebas manuales, documentación y bugs. Desde el 23 nov cada sesión cuenta como un día de trabajo del plan, aunque sea intensiva y más corta.

Quedan 19 sesiones del martes 24 nov al sábado 19 dic, sin trabajo del viernes 27 nov al martes 1 dic (viaje). El domingo 20 dic es colchón. El pendiente al 22 nov se estimó en unas 95 h a ~6 h por día (unos 16 días); con el bug del 23 nov y el día de diseño de la captura rápida, son unas 18 sesiones. La primera semana (24 al 26 nov) sirve para comprobar si una sesión rinde lo que un día del plan anterior; si no, se recorta en el orden de abajo.

| Sesión | Qué |
| --- | --- |
| Lun 23 nov | Pruebas en el navegador de editar, borrar y deshacer (hecho); replanear |
| Mar 24 nov | Corregir el contable al editar un gasto que paga un apartado; empezar la pantalla de apartados |
| Mié 25 nov | Pantalla de apartados (crear, editar, borrar y pagar) |
| Jue 26 nov | Liberar sobrante desde la interfaz (y deshacer) |
| 27 nov – 1 dic | Viaje |
| Mié 2 dic | PWA instalable con HTTPS local |
| Jue 3 dic | GitHub Actions: lint, tipos y pruebas en cada push |
| Vie 4 dic | Pruebas en el celular (editar, borrar, deshacer, apartados, PWA); respaldo y carga de datos reales |
| Sáb 5 dic | Diseñar la captura rápida y el modo de una mano con teclado numérico |
| Lun 7 dic | Registro y login (1/2); empieza el uso con datos reales |
| Mar 8 dic | Registro y login (2/2) |
| Mié 9 dic | Aislar datos por usuario con pruebas |
| Jue 10 dic | Arrastre de saldo no pagado (1/2) |
| Vie 11 dic | Arrastre de saldo (2/2) y saldo inicial de la tarjeta |
| Sáb 12 dic | Cuentas de ahorro con meta (1/2) |
| Lun 14 dic | Cuentas de ahorro con meta (2/2) |
| Mar 15 dic | Adelantar o liquidar MSI |
| Mié 16 dic | Apartados recurrentes e historial de Sobrante |
| Jue 17 dic | Pruebas de punta a punta del modo ahorro; Playwright |
| Vie 18 dic | Correcciones del uso real; bienvenida; datos semilla |
| Sáb 19 dic | README y video; guía de deploy; lanzamiento |
| Dom 20 dic | Colchón (fecha máxima) |

**Bloque A · Uso diario · lun 23 nov – sáb 5 dic**

- [x] Prueba en el celular por la red local (2026-11-14: carga y validaciones bien; se corrigieron el guardado, que fallaba por `crypto.randomUUID` sin HTTPS, y el contable que parecía llenarse al escribir el monto, y "Otro plazo" pasó a una fila de botones)
- [x] Editar, borrar y deshacer desde la lista de movimientos (2026-11-15: commits `c49d5c4` y `93cd741`)
- [x] Probar en el navegador editar, borrar y deshacer (2026-11-23: sale el bug de abajo)
- [ ] Probar en el celular editar, borrar y deshacer (se pospone al vie 4 dic)
- [x] Bug: al editar un gasto que paga un apartado, el contable propuesto no aparece al terminar de escribir el nuevo monto (al confirmarlo con `Enter` o al salir del campo) (2026-11-26: el preview respondía 409 porque el apartado ya estaba pagado por ese mismo gasto; se corrige con `movement_id` en el preview)
- [x] Pantalla de apartados (crear, editar, borrar y pagar) (2026-11-26; falta probarla en el navegador)
- [x] Liberar sobrante desde la interfaz (y deshacer) (2026-11-30; falta probarlo en el navegador)
- [x] PWA instalable con íconos y pantalla de inicio (2026-11-30, con HTTPS local por `mkcert`; falta instalar `mkcert` en cada equipo y probarla en el celular el vie 4 dic)
- [ ] GitHub Actions: lint, tipos y pruebas en cada push (se adelanta del bloque B el 2026-11-22)
- [ ] Diseñar la captura rápida (sáb 5 dic): un modo de una mano que se use ágilmente solo con el teclado numérico como panel principal. Sale un plan para aprobar y se decide si la implementación entra en la v1
- [ ] Desde el lun 7 dic, usar la app con tus datos reales en lugar del Excel y anotar fricciones

**Estado al cerrar la sesión del 2026-11-14:** plan de la v1 replaneado y prueba en el celular hecha, con tres correcciones (commits `b6402a2`, `2d9820d` y `9220800`). 52 pruebas de frontend en verde. Respaldo de la BD al cerrar: `backups/budget-2026-11-14-close.dump` (incluye lo capturado desde el celular).

**Estado al cerrar la sesión del 2026-11-15:** editar, borrar y deshacer desde la lista está implementado (se adelantó del jueves 19): `installment_plan_id` en `MovementRead` (subconsulta en el mismo `SELECT`), panel de edición, compra a MSI en solo lectura, borrado optimista con aviso de deshacer de 8 s y los pasos de corrección si el límite de crédito impide deshacer. 147 pruebas de backend y 57 de frontend en verde.

**Estado al 2026-11-22:** sin avances desde el 15 nov; `main` al día con GitHub. Se replaneó la v1 al 16 ene y se prepara una laptop como segundo equipo de trabajo.

**Estado al cerrar la sesión del 2026-11-23:** pruebas en el navegador de editar, borrar y deshacer hechas, con un bug (el contable al editar un gasto que paga un apartado). Las pruebas en el celular pasan al vie 4 dic. La v1 se replaneó al 20 dic, a una sesión por día. Respaldo antes de las pruebas: `backups/budget-2026-11-23.dump` (en la PC).

Para retomar el martes 24:

1. Arrancar Docker Desktop y `docker compose up -d` (si se cambia de equipo, traer el último respaldo).
2. Reproducir y corregir el bug del contable con apartado al editar, con una prueba que lo cubra.
3. Proponer la pantalla de apartados (crear, editar, borrar y pagar) y empezarla.

**Estado al cerrar la sesión del 2026-11-26 (laptop con Ubuntu):** laptop lista como segundo equipo (venv, pre-commit, Docker; 146 pruebas de backend y 57 de frontend en verde al llegar). Bug del contable con apartado al editar corregido (`movement_id` en el preview) y pantalla de apartados hecha (commits `3c49ca1`, `0d584af` y `9566ae8`). 147 pruebas de backend y 65 de frontend en verde. La BD de la laptop está vacía (no se restauró el respaldo de la PC) y no se capturó nada real, así que no hace falta respaldarla.

Para retomar:

1. Si los commits no están en GitHub, autenticar la laptop (`gh auth login` y `gh auth setup-git`) y hacer `git push`. Antes de trabajar en la PC, `git pull`.
2. Probar en el navegador la pantalla de apartados (crear, editar, borrar y deshacer, pagado en solo lectura, Pagar desde la captura) y a 375 px; también el contable al editar un pago de apartado.
3. Liberar sobrante desde la interfaz (y deshacer).

**Estado al cerrar la sesión del 2026-11-30 (laptop con Ubuntu, durante el viaje):** se restauró en la laptop el respaldo de la PC (`backups/budget-2026-11-23.dump`; la carpeta llegó como `backup/` y se renombró, porque solo `backups/` está en `.gitignore`). Se adelantaron dos tareas del bloque A: liberar sobrante desde la interfaz (commit `d7c74fd`) y la PWA con HTTPS local por `mkcert` (commits `59bea85` y `303bfdc`). 71 pruebas de frontend en verde. La laptop ya tiene `mkcert` y su certificado (`localhost` y 192.168.1.119), así que ahí el puerto 5173 responde solo por HTTPS. No se capturó nada en la BD de la laptop: sigue igual que el respaldo del 23 nov. Sin pruebas manuales en esta sesión, a petición del usuario.

Para retomar:

1. En la PC: `git pull` y recrear el contenedor del frontend (`docker compose up -d --build -V frontend`), porque cambiaron dependencias. Instalar `mkcert` y generar su certificado (pasos en CLAUDE.md) cuando se vaya a probar la PWA en el celular.
2. Pruebas manuales pendientes (vie 4 dic o antes): pantalla de apartados, contable al editar un pago de apartado, liberar sobrante y deshacer, instalar la PWA en Chrome y en el celular (con el `rootCA.pem` de cada equipo), y editar, borrar y deshacer en el celular.
3. Siguiente tarea: GitHub Actions (lint, tipos y pruebas en cada push). Proponer el plan antes de empezar.

**Estado al cerrar la sesión del 2026-12-02 (laptop con Ubuntu):** la laptop ya puede hacer push a GitHub por SSH (llave `ed25519` propia; el remoto `origin` pasó de HTTPS a `git@github.com:DaFox416/digital-budget.git`). Se subieron los commits pendientes desde el 26 nov y `main` quedó al día con GitHub. Sin cambios de código ni capturas en la BD de la laptop, así que no hace falta respaldarla. La PC sigue con su remoto por HTTPS: para hacer push desde ahí, crear su propia llave SSH y cambiar el remoto igual.

Para retomar en la PC:

1. `git pull` y `docker compose up -d --build -V frontend` (cambiaron dependencias), después `docker compose up -d`. No restaurar nada: la BD de la PC ya está en el estado del 23 nov.
2. Respaldar la BD y hacer las pruebas manuales pendientes de la sesión del 30 nov (apartados, contable al editar un pago de apartado, liberar sobrante y deshacer, PWA en Chrome y en el celular con `mkcert`, y editar, borrar y deshacer en el celular).
3. Siguiente tarea: GitHub Actions. Proponer el plan antes de empezar.

**Bloque B · Usuarios · 7 – 9 dic**

- [ ] Registro y login con contraseñas en Argon2 y JWT en cookie httpOnly (la migración conserva los datos del usuario local)
- [ ] Aislar todos los datos por `user_id` con pruebas que lo verifiquen

**Bloque C · Modo ahorro completo y tarjetas · 10 – 17 dic**

- [ ] Arrastre de saldo no pagado entre ciclos (límite de la regla 8) y saldo inicial de la tarjeta
- [ ] Cuentas de ahorro con meta (depositar y retirar)
- [ ] Adelantar o liquidar MSI
- [ ] Apartados recurrentes
- [ ] Historial de la cuenta Sobrante
- [ ] Pruebas de punta a punta del modo ahorro con tarjetas y MSI

**Bloque D · Calidad y lanzamiento · 17 – 20 dic**

- [ ] Pruebas E2E con Playwright del flujo de captura en web y móvil
- [ ] Corregir lo anotado en el uso real
- [ ] Página de bienvenida con enlace de donación
- [ ] Datos semilla realistas (2 débito, 2 crédito, 1 MSI) para capturas y video
- [ ] README de portafolio: arquitectura, decisiones, capturas, video
- [ ] Dejar documentado el paso a deploy en un servicio con plan gratuito

**Si algo se atrasa, se recorta en este orden:** historial de Sobrante, apartados recurrentes, adelantar o liquidar MSI (juntos, unas 2 sesiones). El arrastre de saldo, el login y las pruebas no se recortan.

**Después de la v1:** búsqueda, etiquetas y editar en lote (salen de la v1 el 2026-11-14).

**Después de la v1 · Fase 2 de captura:** diseñar a detalle la barra de comandos en web y los gestos táctiles en móvil (el modo de una mano con teclado numérico se diseña antes, el 5 dic, dentro de la v1), partiendo de la propuesta preliminar de este documento y de lo que aprendas usando la captura convencional.

## Riesgos, decisiones abiertas y valor para el CV

El mayor riesgo ahora es la interacción entre el modo ahorro y las tarjetas de crédito: es la regla de negocio más original del proyecto y la que más casos de borde tiene.

| Riesgo | Mitigación |
| --- | --- |
| Las reglas de ciclo no coinciden con tu banco | Validar con tus estados de cuenta reales el viernes 6 |
| El modo ahorro se descuadra | El invariante saldo real = disponible + apartado + deuda + ahorros + sobrante − MSI por cargar se prueba en cada operación |
| Tarjetas de crédito y MSI complican el modo ahorro | Regla ya definida; cubrir el invariante con pruebas que incluyan deuda de tarjetas y MSI |
| Curva de aprendizaje de React + TS | Empezar con componentes simples; nada de librerías de estado extra más allá de TanStack Query |
| Manejar datos financieros de terceros | Sin datos bancarios sensibles; aviso de privacidad y exportación/borrado de datos antes de abrir a otros |

**Decisiones abiertas**

- [x] Regla de compras hechas el día de corte en tus bancos: entran en ese mismo ciclo (2026-11-05)
- [x] Fecha límite de pago: cada tarjeta elige día fijo del mes o días después del corte (2026-11-06)
- [ ] Retiro anticipado de metas de ahorro y depósitos por encima del objetivo
- [ ] Dominio para Digital Budget (y búsqueda de marca en MARCia antes de lanzar)
- [ ] Plataforma de donación (se decide en la semana 3)

**Lo que podrás contar en una entrevista**

- Modelaste reglas financieras reales (ciclos, MSI y un sistema de ahorro propio) con casos de borde y pruebas.
- Diseñaste una API tipada de punta a punta con OpenAPI.
- Construiste una UI rápida con actualización optimista y pensada para teclado y táctil.
- Tienes CI, contenedores y un camino claro a producción.
