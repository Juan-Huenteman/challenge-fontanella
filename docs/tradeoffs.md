# Compromisos y límites de diseño

1. **Rango de listados `from` / `to`**  
   Días anclados a medianoche **UTC** en el query; simple y predecible en servidor. Un producto centrado en “día de trabajo en ciudad del abogado” podría traducir rango a UTC desde la IANA de ese abogado o de la sede.

2. **Health HTTP (`GET /health`)**  
   Indica que el proceso HTTP responde; no ejecuta comprobación de conexión a la base. Para *readiness* estricta en orquestador (K8s, etc.) se puede añadir un endpoint que haga `SELECT 1` o reutilizar un pool check.

3. **Migraciones duplicadas en código**  
   La lista vive en `app.module` (arranque) y en `typeorm.datasource` (CLI). Cualquier migración nueva debe añadirse en ambos sitios, o unificar con una factoría (evitar divergencia manual).

4. **CORS**  
   Origen configurable (`CORS_ORIGIN` o lista separada por comas). Con proxy inverso y mismo origen, el CORS de navegador podría reducirse o desaparecer.

5. **Autenticación**  
   JWT y cookie; no hay OAuth/OIDC. Rate limiting, rotación de token y auditoría fina quedan como mejoras de endurecimiento.

6. **Pruebas**  
   Hay tests unitarios en dominios clave; faltan suites de integración (DB) y e2e del front salvo lo que añada el proyecto explícitamente.

7. **Semilla (seed)**  
   Idempotencia sencilla (p. ej. no insertar abogados si ya existen). Un seed por claves naturales o upsert daría re-ejecuciones más controladas.

8. **Vínculo cita–expediente**  
   La coherencia (mismo abogado asignado, titular del expediente alineado al contacto de la cita) se valida en servicio, no con triggers en BD.
