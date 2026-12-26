export const rows=[
['Backend','Backend','¿Dos reservas para una sola plaza?','Two bookings for one seat?','Lanzar dos peticiones simultáneas y comprobar en la base de datos que solo se confirma una reserva. Repetir la petición ganadora con la misma clave y verificar que devuelve la misma reserva.','Send concurrent requests and check the database for a single confirmed booking. Replay the winning request with the same key and verify the booking ID stays the same.','REST Assured · JUnit · PostgreSQL'],
['Contratos','Contracts','¿Qué ocurre si falta bookingId?','What happens when bookingId is missing?','Edita la respuesta de una reserva y contrástala con el esquema OpenAPI del backend. Cambia el tipo de eventId o prueba un UUID incorrecto.','Edit the booking response and check it against the backend OpenAPI schema. Change the eventId type or try an invalid UUID.','Ajv · OpenAPI 3.1 · JUnit'],
['Rendimiento','Performance','¿Cuándo crece la cola?','When does the queue grow?','Ajusta la carga en el modelo y compara los percentiles. La medición de k6 corresponde a una prueba separada con cuatro usuarios virtuales.','Adjust the model load and compare percentiles. The k6 measurement comes from a separate test with four virtual users.','k6 · PostgreSQL · GitHub Actions'],
['Eventos','Events','¿Se envía dos veces la confirmación?','Two confirmation emails?','Entregar dos veces el mismo evento y reiniciar el consumidor antes del acuse de recibo. Verificar una sola notificación en el buzón de pruebas.','Deliver the same event twice and restart the consumer before acknowledgement. Check the test inbox for exactly one notification.','RabbitMQ · PostgreSQL · Mailpit'],
['Nativo','Native','¿Qué pasa al volver a la app?','What happens on resume?','Enviar la app a segundo plano durante la confirmación. Al volver, verificar que recupera el estado del servidor en Android y en iOS.','Background the app during confirmation. On resume, verify that Android and iOS restore the booking state from the server.','Kotlin · Espresso / Swift · XCUITest'],
['Híbrido','Hybrid','¿Se pierde la reserva al abrir la cámara?','Does opening the camera lose the booking?','En una app con WebView, denegar el permiso de cámara al escanear el QR. Volver a la vista web y validar que se conserva la sesión y hay una alternativa manual.','Deny camera access during QR scanning. Return to the WebView and verify session persistence and a manual fallback.','Capacitor · Appium · WebView'],
['Web','Web','¿Puede una entrada ocupar dos butacas?','Can one ticket take two seats?','Mueve la entrada entre butacas, intenta ocupar una bloqueada y suelta fuera del mapa. Compara el resultado con la regla esperada.','Move a ticket between seats, try a blocked seat and drop outside the map. Compare the outcome with the expected rule.','React · Pointer Events · Playwright'],
['IA','AI','¿Cuándo debería abstenerse la IA?','When should AI abstain?','Dar a Trace registros de fallos con causa conocida y otros incompletos. Medir diagnósticos correctos, causas inventadas y derivaciones a revisión humana.','Give Trace known failures and incomplete logs. Measure correct diagnoses, invented causes and escalations to human review.','Trace AI · Evals · CI'],
['QA Lead','QA Lead','¿Publicamos esta versión?','Should we ship?','Bloquear si hay sobreventa o se rompe el contrato móvil. Documentar los riesgos pendientes, quién los acepta y cuándo revertir el despliegue.','Block overselling and broken mobile contracts. Document remaining risks, who accepts them and when to roll back.','Release criteria · Risk matrix · Rollback']
,
['Resiliencia','Resilience','¿Y si el pago tarda demasiado?','What if payment times out?','Simular un cobro aceptado cuya respuesta se pierde. Reintentar con la misma referencia y reconciliar la operación con el proveedor simulado.','Simulate a successful charge whose response is lost. Retry with the same reference and reconcile with the mock provider.','WireMock · HTTP'],
['Acceso','Access','¿Quién puede ver una reserva?','Who can view a booking?','Con dos cuentas de prueba, verificar en la API que solo el titular puede consultar su reserva.','With two test accounts, verify at the API boundary that only the owner can retrieve a booking.','API · RBAC'],
['Visual Testing','Visual Testing','¿Detectamos un cambio de color?','Can we detect a color change?','Compara las capturas de la galería y de Proyectos con las referencias aprobadas. Un control independiente modifica el botón para comprobar que la prueba detecta el cambio.','Compare gallery and project screenshots with approved baselines. An independent control changes the button to verify detection.','Playwright · Chromium · pixelmatch'],
['Evaluación IA','AI evaluation','¿Sabe el asistente cuándo abstenerse?','Does the assistant know when to abstain?','Contrasta predicciones con etiquetas conocidas y comprueba las cifras de los informes de QA Lead.','Compare predictions with known labels and check the numbers in QA Lead reports.','MiniLM · ONNX · QA Lead'],
['Calibración','Calibration','¿Cuándo conviene que el modelo se abstenga?','When should the model abstain?','Ajusta los dos umbrales de MiniLM y compara cada predicción con el asistente de QA Lead.','Adjust both MiniLM thresholds and compare each prediction with the QA Lead assistant.','MiniLM · ONNX · Precision / Coverage']
]
export const criteria=[
'Una plaza, una reserva confirmada y un único identificador tras el reintento.|One seat, one confirmed booking and one ID after retry.',
'El esquema debe rechazar una reserva sin bookingId. La prueba negativa de JUnit comprueba ese caso.|The schema must reject a booking without bookingId. The negative JUnit test checks this case.',
'p95 inferior a 300 ms en la prueba de 200 peticiones y a 500 ms en la de 30 s. Cada reintento conserva el identificador.|p95 below 300 ms for 200 requests and below 500 ms for the 30 s test. Every retry preserves the booking ID.',
'Un solo correo por reserva, incluso tras el reinicio.|One email per booking even after restart.',
'Ambos clientes muestran el mismo identificador que la API sin repetir la compra.|Both clients display the API booking ID without repeating the purchase.',
'El código manual permite continuar sin volver a iniciar sesión.|Manual entry works without signing in again.',
'Una entrada solo puede estar en un lugar. Un movimiento rechazado o cancelado conserva el origen. El flujo también funciona con teclado.|One ticket can only be in one place. A rejected or cancelled move preserves its origin. Keyboard users can complete the flow too.',
'Cada diagnóstico cita evidencia verificable. Sin evidencia, el caso va a revisión.|Each diagnosis cites verifiable evidence. Cases without evidence go to review.',
'La decisión conserva enlaces a pruebas, responsable y plan de reversión.|The decision records test links, owner and rollback plan.',
'Un solo cargo y una reserva confirmada tras la reconciliación.|One charge and one confirmed booking after reconciliation.',
'La segunda cuenta no recibe datos de la reserva ajena.|The second account receives no data from the other booking.',
'Máximo de 40 píxeles distintos por captura. El control debe superar ese límite.|At most 40 different pixels per screenshot. The control must exceed that limit.',
'Inspecciona los falsos positivos y las abstenciones. Toda cifra del informe debe tener respaldo.|Inspect false positives and abstentions. Every reported number must be supported.',
'El ajuste inicial debe reproducir las predicciones de QA Lead con los mismos casos.|The initial configuration must reproduce QA Lead predictions on the same inputs.'
]
export const checks=['Pagos sin cobros duplicados|Payments verified for duplicate charges','Permisos y acceso a datos verificados|Permissions and data access checked','Recuperación ante fallos bajo carga|Failure recovery under load','Flujos críticos en web y móvil aprobados|Critical web and mobile flows passed','Responsable y plan de reversión definidos|Owner and rollback plan defined']

export const anchors=['backend','contracts','performance-lab','events','native','hybrid','web','ai','lead','resilience','access','visual','eval','calibration']
export const coverageRows=[
  ['Reservas, reintentos y cobro simulado|Bookings, retries and mock payment','Cancelación y devolución|Cancellation and refund'],
  ['Editor OpenAPI y compatibilidad con 0.1.0|OpenAPI editor and 0.1.0 compatibility','Contratos de otros consumidores|Additional consumer contracts'],
  ['k6 · 200 peticiones y 30 s de carga|k6 · 200 requests and 30 s of load','Prueba de larga duración|Extended soak test'],
  ['Reentrega con RabbitMQ y Mailpit|Redelivery with RabbitMQ and Mailpit','Recuperación ante fallo SMTP|SMTP failure recovery'],
  ['Vuelta al primer plano|App resume','Android e iOS en dispositivo|Android and iOS on device'],
  ['Permiso de cámara|Camera permission','WebView con Appium|WebView with Appium'],
  ['Arrastrar y soltar con ratón, tacto y teclado|Drag and drop with mouse, touch and keyboard','Auditoría con axe-core|axe-core audit'],
  ['MiniLM y cuatro ejemplos locales|MiniLM and four local examples','Evaluación automática en CI|Automated CI evaluation'],
  ['Lista de comprobaciones manual|Manual checklist','Bloqueo automático de entregas|Automated release gates'],
  ['Timeout y reintento con WireMock|Timeout and retry with WireMock','Caída prolongada del proveedor|Extended provider outage'],
  ['Titular y otra cuenta|Owner and second account','Autorización en la API|API authorization'],
  ['Comparación en escritorio y móvil|Desktop and mobile comparison','Firefox y WebKit|Firefox and WebKit'],
  ['24 casos y 4 auditorías|24 cases and 4 audits','Validación con casos de producción|Validation on production data'],
  ['Comparación de umbrales en vivo|Live threshold comparison','Validación independiente|Independent validation']
]

export const suiteIds=['all','backend','contracts','performance','ai']
export function reportLink(i:number){return '#ci/'+suiteIds[i===7?4:i+1]}
export const kind=(i:number)=>i===6?'Playground local|Local playground':i===11?'Pruebas locales|Local tests':i<=3||i===9?'Pruebas en CI|CI tests':i===7||i===12||i===13?'IA local|Local AI':'Simulación|Simulation'
