# Política FinOps para tarifas de modelos

## Política aprobada para el MVP

- Se conserva el costo que OpenCode reporte como `REPORTED`.
- Las estimaciones quedan `UNAVAILABLE` si no existe una tarifa verificable que corresponda al proveedor, modelo y modalidad de facturación usados.
- No se aplican descuentos, niveles contratados ni conversiones de moneda sin información contractual comprobable.
- Una tarifa estimada debe ser trazable: proveedor, ID exacto del modelo, versión, moneda, unidades, fuente oficial HTTPS, fecha de verificación y fecha de vigencia.
- El responsable del proyecto revisa las tarifas una vez al mes y cuando el proveedor anuncie un cambio. Se conservan las versiones previas para explicar los registros históricos.
- Las alertas se calculan sobre costos etiquetados como reportados o estimados. Se mantienen los umbrales de aviso al 80% y pausa al 100%; no se agrega una reserva arbitraria.

## Alcance de OpenAI en esta demo

El modelo predeterminado es `openai/gpt-6-luna` con inicio de sesión de ChatGPT en OpenCode. La lista pública de [precios de OpenAI API](https://developers.openai.com/api/docs/pricing) publica tarifas por modelo y modalidad de servicio, pero esos importes no describen necesariamente el costo de una suscripción de ChatGPT. Por eso no se configuran como tarifa activa para esta autenticación y no se presentan como costo real ni como presupuesto facturado.

La tarifa solo se podrá configurar cuando el proyecto use una modalidad de API cuyo precio corresponda a la llamada real y se determine cómo mapear la modalidad de velocidad, tokens de razonamiento y escritura de caché. Si el dato no se puede mapear sin ambigüedad, la estimación sigue `UNAVAILABLE`.

## Configuración auditable

`MODEL_TARIFFS_JSON` acepta una lista vacía o tarifas con estos campos. Todos los importes se expresan en USD por millón de tokens:

```json
[
  {
    "provider": "provider-id",
    "model": "exact-model-id",
    "version": "2026-12-01",
    "sourceUrl": "https://provider.example/pricing",
    "verifiedAt": "2026-12-01",
    "effectiveFrom": "2026-12-01",
    "inputUsdPerMillionTokens": 0,
    "outputUsdPerMillionTokens": 0,
    "reasoningUsdPerMillionTokens": 0,
    "cacheReadUsdPerMillionTokens": 0,
    "cacheWriteUsdPerMillionTokens": 0
  }
]
```

Los ceros del ejemplo son marcadores de esquema, no una tarifa y no deben copiarse como precios. La versión debe cambiar cuando cambie cualquier importe o alcance aplicable. `sourceUrl` debe usar HTTPS y las fechas deben tener formato `YYYY-MM-DD`.

## Revisión mensual

1. Confirmar proveedor, ID exacto, modalidad de facturación y unidad de consumo.
2. Revisar la fuente oficial y la fecha efectiva; registrar una nueva versión en un PR.
3. Comparar una muestra de costos reportados con estimaciones cuando ambos existan.
4. Mantener `UNAVAILABLE` para combinaciones de modelo o métricas que no tengan tarifa comprobada.

