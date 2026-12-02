# 03 — Criterios de aceptación (Gherkin)

Formato `Dado / Cuando / Entonces`.

## División determinista vs. IA

- **Lógica determinista (TDD/BDD)**: todo el MVP. Se traduce a pruebas en `/tests`.
- **IA (EDD)**: **no aplica en el MVP**. No hay componente de LLM. Se reserva `/evals` para un futuro diagnóstico por IA de fotos.

---

## 1. Registro y edición de plantas

```gherkin
Dado que estoy en la pantalla de plantas
Cuando registro una planta con nombre "Monstera" y una foto de portada
Entonces la planta queda guardada con su foto y aparece en la lista

Dado una planta registrada
Cuando edito sus datos descriptivos (especie, descripción, foto de portada)
Entonces los cambios se persisten y se muestran al reabrir la planta

Dado una planta registrada
Cuando la elimino
Entonces deja de mostrarse en la lista (borrado lógico)
```

## 2. Calendarización de cuidados

```gherkin
Dado una planta con plan de riego "cada 7 días"
Cuando abro su calendario de cuidados
Entonces se muestra la frecuencia configurada por cada tipo (riego, cambio de tierra, fertilizante, poda)

Dado una planta sin plan para un tipo de atención
Cuando ese tipo no está configurado
Entonces ese tipo no genera semáforo ni recordatorio
```

## 3. Semáforo

```gherkin
Dado una planta regada hace 3 días con frecuencia 7 días y antelación 3 días
Cuando calculo su semáforo hoy
Entonces está en VERDE (falta para el vencimiento, fuera de la ventana)

Dado una planta regada hace 5 días con frecuencia 7 días y antelación 3 días
Cuando calculo su semáforo hoy
Entonces está en AMARILLO (dentro de los 3 días previos)

Dado una planta regada hace 7 días con frecuencia 7 días
Cuando calculo su semáforo hoy
Entonces está en ROJO (es el día de la atención)

Dado una planta regada hace 10 días con frecuencia 7 días
Cuando calculo su semáforo hoy
Entonces está en ROJO (atención vencida)

Dado una planta con varios cuidados y al menos uno en rojo
Cuando calculo su semáforo
Entonces el semáforo de la planta es ROJO

Dado una planta sin atenciones registradas y con plan de riego
Cuando calculo su semáforo
Entonces el vencimiento se cuenta desde la fecha de registro de la planta
```

## 4. Histórico y atenciones

```gherkin
Dado una planta registrada
Cuando registro una atención de riego con una foto nueva
Entonces se crea un registro en el histórico con foto, tipo y fecha

Dado un histórico con varias atenciones
Cuando lo abro
Entonces se muestran las atenciones en orden cronológico con sus fotos
```

## 5. Slider cronológico de imágenes

```gherkin
Dado una planta con fotos de portada y de varias atenciones
Cuando abro la vista de evolución
Entonces puedo deslizar las imágenes en orden cronológico para comparar la evolución

Dado el slider de evolución
Cuando una imagen aún no está descargada localmente
Entonces se muestra su miniatura y se descarga la imagen completa al pedirla
```

## 6. Offline

```gherkin
Dado que el dispositivo no tiene conexión
Cuando registro una planta, edito datos o registro una atención
Entonces todo se guarda localmente y la app sigue funcionando sin errores

Dado que el dispositivo no tiene conexión
Cuando abro una planta
Entonces veo sus datos y fotos ya descargadas localmente
```

## 7. Sincronización

```gherkin
Dado dos dispositivos con la app
Cuando el dispositivo A registra una planta estando offline y luego vuelve a tener conexión
Entonces la planta se sincroniza al server

Dado la planta sincronizada desde el dispositivo A
Cuando el dispositivo B sincroniza
Entonces el dispositivo B recibe la planta y descarga su foto usando la ruta de la BD

Dado una planta editada en dos dispositivos offline con el mismo campo
Cuando ambos sincronizan
Entonces gana la edición más reciente (last-write-wins por actualizadoEn)

Dado un registro eliminado en un dispositivo
Cuando el otro dispositivo sincroniza
Entonces el borrado se propaga (tombstone)
```

## 8. Repositorio de imágenes en el server

```gherkin
Dado que subo una imagen desde un dispositivo
Entonces el server la guarda como archivo (no base64) y devuelve la ruta y su miniatura

Dado una imagen guardada en el server
Entonces la base de datos solo contiene la ruta de descarga, nunca el contenido de la imagen
```

## 9. Recordatorios push

```gherkin
Dado una planta cuyo semáforo pasa a amarillo o rojo en la evaluación diaria
Cuando el server ejecuta la evaluación
Entonces envía un push a los dispositivos suscritos con el color del semáforo en la notificación

Dado una planta con semáforo en verde
Cuando el server ejecuta la evaluación
Entonces no envía recordatorio para esa planta
```

## 10. Configuración de antelación

```gherkin
Dado una planta con antelación por defecto de 3 días
Cuando cambio la antelación a 5 días
Entonces el semáforo pasa a amarillo 5 días antes del vencimiento
```
