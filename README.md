# Control de Cuotas — Club

Sistema de control de cuotas sociales y deportivas del club.

## Stack

- **Netlify Database** (Postgres administrado)
- **Drizzle ORM**
- Autenticación por cookie de sesión
- React + Vite / TanStack
- Despliegue en Netlify

## Estructura

```
club-cuotas-netlify/
├── db/
│   ├── schema.ts          # Definición de todas las tablas
│   └── index.ts           # Cliente Drizzle
├── netlify/
│   └── database/
│       └── migrations/    # Migraciones generadas por drizzle-kit
├── src/
│   ├── lib/               # Utilidades y sesión
│   ├── server/            # Lógica de backend (server functions)
│   ├── components/
│   └── routes/            # Páginas
├── .github/workflows/     # Validaciones automáticas de CI
├── drizzle.config.ts
├── netlify.toml
└── package.json
```

## Piloto de consulta de pagos importados

El piloto permite importar y consultar pagos históricos cargados desde Google Sheets, identificándolos por DNI. Este circuito es independiente de la cobranza habitual.

- Los pagos importados se almacenan en la tabla `pagos_importados`.
- La pantalla de administración está en `/admin/importar-pagos`.
- La actualización desde Google Sheets y la confirmación de importación son acciones separadas.
- La función **Reiniciar pagos importados** permite vaciar únicamente los registros de `pagos_importados`. Requiere permisos de administrador y confirmación explícita.
- El reinicio no elimina el historial de lotes de importación ni modifica socios, cuotas o pagos del circuito habitual.
- Si se corrigen datos en la planilla de origen, se puede reiniciar el conjunto importado y volver a cargarlo para evitar conservar registros anteriores incorrectos.

**Alcance del piloto:** estos registros sirven para consulta. No generan cuotas, deuda, vencimientos ni imputaciones, y no modifican saldos de caja o bancos ni el circuito habitual de cobranzas.

## Validaciones automáticas

El workflow `.github/workflows/build.yml` ejecuta `npm ci` y `npm run build` al hacer push a `piloto-consulta-pagos` y en los pull requests dirigidos a esa rama. El resultado debe revisarse en la pestaña **Actions** de GitHub.

## Desarrollo local

```bash
npm install
# o pnpm install

# Para desarrollo con base de datos real:
netlify dev
```

## Base de datos

El esquema está en `db/schema.ts`.

Para generar una migración después de cambiar el schema:

```bash
npx drizzle-kit generate --name nombre_del_cambio
```

Netlify aplica automáticamente las migraciones de `netlify/database/migrations/` al desplegar.

## Próximos pasos

1. Esperar y revisar el resultado del workflow de compilación.
2. Ejecutar pruebas funcionales del reinicio: permisos, confirmación, alcance del borrado e integridad de datos.
3. Verificar la reimportación de la planilla corregida.
4. Configurar y validar la consulta pública por DNI / N° socio / grupo familiar.
5. Continuar con el panel de administración y los módulos de gestión de cuotas.

## Estado de validación

La implementación del reinicio de pagos importados está incorporada en la rama de trabajo. Se agregó una validación automática de compilación, pero su resultado todavía debe revisarse. La prueba funcional contra una base de datos real sigue pendiente; no se considera lista para desplegar hasta completar esos controles.
