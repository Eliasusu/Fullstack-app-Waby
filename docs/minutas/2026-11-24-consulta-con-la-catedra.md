# Minuta — Consulta con la cátedra

- **Fecha:** 2026-11-24, 15:10
- **Participantes:** Meca (jefe de cátedra), Elias Palamidessi, Franco Libera
- **Tipo:** consulta de seguimiento con la cátedra

## Contexto

Llevamos un resumen de una página con el estado de Waby 1.0 y la tabla de requisitos de aprobación directa, para confirmar que el alcance alcanza y despejar dudas del enunciado.

## Temas tratados

1. Si el alcance actual alcanza para aprobación directa.
2. Si el Mesociclo simple (una duración y una cantidad de Entrenamientos) cumple como clase de negocio y como base de un CU.
3. Cómo se relacionan los 2 CU.
4. Tests, deploy, pantalla de Progresiones y listado con detalle.
5. Cómo se entrega y cuándo es la defensa, porque estamos por fuera de la cursada.

## Decisiones y respuestas de la cátedra

- **Alcance:** con lo que hay alcanza para aprobación directa. El único pedido es **unir el Mesociclo con la Meta**.
- **Relación entre los CU:** se resuelve haciendo que la Meta pertenezca a un Mesociclo, y su progreso sale de los Entrenamientos de ese Mesociclo ([ADR-0004](../adr/0004-la-meta-pertenece-a-un-mesociclo.md)).
- **Deploy:** alcanza con un deploy o con levantar todo con docker compose. Vamos con docker compose.
- **Tests:** con los que hay alcanza.
- **Progresiones:** no hace falta una pantalla.
- **Listado con filtro y detalle:** alcanza con uno.
- **Entrega:** como estamos por fuera de la cursada, no hace falta PR al repo de la cátedra. Se envían los links por el [formulario de entrega](https://kutt.to/DSWEntregaSistemaFinal). Después de la entrega, la cátedra puede cargar issues en el repo.
- **Defensa:** 16 de diciembre. Entregamos con anticipación para tener margen si cargan issues.

## Próximos pasos

| Tarea | Issue | Responsable | Estado |
|---|---|---|---|
| La Meta pertenece a un Mesociclo (ADR-0004, API, cálculo del progreso) | #40, #81 | Elias | Hecho |
| Mesociclo en el form de Metas, sacar el calendario del Home, borrar Entrenamientos, select de registro | #68, #54 | Franco | Hecho |
| Levantar la app completa con docker compose | #85 | Elias | Hecho |
| Proposal actualizada | #90 | Elias y Franco | Hecho |
| Evidencia de los tests | #43 | Elias | Hecho |
| Video, minutas y tracking, formulario de entrega | #86, #89, #93 | Elias y Franco | En curso |
