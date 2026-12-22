# Athene IA Booking

¿Pueden dos clientes reservar la última plaza? El evento 1 comienza con una plaza.
La API identifica cada intento por el par de evento y clave de idempotencia.
El objetivo es conservar una única reserva incluso si el cliente pierde la respuesta y reintenta.

## Reproducir el experimento

Usa Java 21 y ejecuta estos comandos desde `backend`. Maven Wrapper descarga las dependencias en la primera ejecución. La prueba arranca PostgreSQL temporal y el servidor HTTP en puertos locales libres.

```powershell
.\mvnw.cmd test
```

En Linux o macOS usa `sh mvnw test`. Los resultados de JUnit quedan en `target/surefire-reports`.

| Caso | Resultado esperado |
| --- | --- |
| Dos claves diferentes, una plaza | 201 y 409, una fila y cero plazas |
| Misma clave en paralelo | 201 y 200, mismo bookingId |
| Reintento posterior | 200 con la reserva original |
| Clave ausente o inválida | 400 |
| Evento inexistente | 404 |
| Respuesta sin bookingId | El validador del contrato rechaza el ejemplo |

Las dos carreras se repiten cinco veces con una barrera de salida. El orden de llegada puede variar.
Los tests verifican la respuesta HTTP contra los esquemas de [OpenAPI](src/main/resources/static/openapi.json) y consultan el estado final en PostgreSQL. La prueba de campo ausente modifica un ejemplo en memoria. Para detectar cambios incompatibles entre versiones se necesitará un contrato independiente del consumidor.

## Probar la API manualmente

Arranca la aplicación con una base temporal que se descarta al cerrar el proceso.

```powershell
.\mvnw.cmd spring-boot:test-run '-Dspring-boot.run.main-class=ia.athene.LocalBooking'
```

En otra terminal de PowerShell ejecuta lo siguiente. El tercer comando HTTP devuelve 409 porque usa otra clave.

```powershell
$url = 'http://127.0.0.1:8080/events/1/bookings'
$key = [guid]::NewGuid().ToString()
curl.exe -i -X POST $url -H "Idempotency-Key: $key"
curl.exe -i -X POST $url -H "Idempotency-Key: $key"
curl.exe -i -X POST $url -H "Idempotency-Key: $([guid]::NewGuid())"
```

El contrato se sirve en `/openapi.json`. Usa Ctrl+C para cerrar la demo. Para una base persistente dedicada al laboratorio, configura `DB_URL`, `DB_USER` y `DB_PASSWORD` y ejecuta `.\mvnw.cmd spring-boot:run`. Al arrancar se crean las tablas si faltan y el evento inicial si no existe.

## Decisión técnica

La transacción bloquea la fila del evento con `SELECT FOR UPDATE` antes de buscar una reserva previa. Así un reintento conserva su identificador incluso si ya no quedan plazas. La restricción única por evento y clave refuerza la garantía. Las operaciones de un evento se serializan, de modo que conviene medir las esperas bajo carga antes de fijar objetivos de rendimiento.

La demo solo escucha en localhost. Aún no incluye cuentas, autorización, pagos ni integración con la portada.
