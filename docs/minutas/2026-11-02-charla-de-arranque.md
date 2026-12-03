# Minuta — Charla de arranque de Waby 1.0

- **Fecha:** 2026-11-02
- **Participantes:** Elias Palamidessi, Franco Libera
- **Tipo:** coordinación del equipo

## Contexto

Waby tuvo un release 1.0 en octubre de 2024 y quedó sin cambios desde enero de 2025. Tenemos la regularidad y la PoC aprobadas, y retomamos el proyecto para presentarlo para aprobación directa. Antes de la charla, Elias armó el monorepo con pnpm, auditó el backend y el frontend (`docs/research/`) y listó los problemas encontrados.

## Temas tratados

1. Estado del proyecto según la auditoría: el flujo principal anda en parte, el client no compila con `tsc`, hay credenciales en el repo, no hay tests y `main` no tiene la sobrecarga progresiva.
2. Lo que falta para aprobación directa según el enunciado: 2 niveles de acceso, CRUD de todas las clases de negocio (incluido Mesociclo), 2 CU relacionados, responsive, tests, documentación de la API, deploy, video y defensa.
3. Qué rama se usa como base de 1.0.
4. Reparto del trabajo y disponibilidad de cada uno.
5. Consulta con la cátedra.

## Decisiones

- **Retomamos Waby** para presentarlo para aprobación directa. Este repo queda para la entrega de la facultad.
- **Base de 1.0:** se integra la sobrecarga progresiva sobre `main`, porque la pide la cátedra. La rama `bugfix/sobrecarga-progresiva` es en realidad `feature/11-nuevo-requerimiento` más un commit.
- **Reparto:** Franco hace back y front; Elias, back e infraestructura, y le da soporte en front.
- **Disponibilidad:** desde el 9/11, los dos con una carga horaria parecida.
- **Consulta con la cátedra:** turno del martes 24/11 a las 15:10.

## Quedó abierto

- Qué CU y qué test hace cada integrante.
- El nombre de la entidad nueva (Mesociclo o Workout).
- La forma de trabajo: ramas, PR y tracking.

## Próximos pasos

| Tarea | Responsable |
|---|---|
| Integrar la sobrecarga progresiva sobre `main` (#45) | Elias |
| Subir los issues de 1.0 a GitHub | Elias |
| Pedir el turno de consulta con la cátedra | Elias |
