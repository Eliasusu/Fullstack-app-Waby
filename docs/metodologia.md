# Metodología y tracking

Cómo organizamos el trabajo de Waby 1.0, desde que retomamos el proyecto en noviembre de 2026.

## Metodología: Kanban con hitos de entrega

Usamos **Kanban**: un tablero con el flujo de cada tarea y sin iteraciones de duración fija. Las tareas se priorizan en el tablero y cada integrante toma la siguiente de su zona cuando termina la anterior.

Los **milestones** de GitHub marcan los hitos de entrega. No son sprints: no tienen duración fija y agrupan los issues por objetivo, no por período.

| Milestone | Objetivo |
|---|---|
| `v1.0-demo` | El flujo principal anda para mostrárselo a la cátedra |
| `v1.0` | Lo que pide el enunciado para aprobación directa, más los arreglos de seguridad |
| `v1.0-confirmar` | Temas que dependían de la consulta con la cátedra |

Los puntos de control fueron las reuniones de coordinación y la consulta con la cátedra (ver [Minutas](#minutas)). Después de cada una se reordenó el tablero y se cerraron o reabrieron issues.

## Tracking

- **Tablero:** [GitHub Project "Waby 1.0"](https://github.com/users/Eliasusu/projects/5), con las columnas Backlog, Ready, In progress, In review y Done.
- **Issues:** cada feature, bug o tarea es un issue con un responsable asignado, un milestone y labels:
  - Prioridad: `P0` (bloquea la demo o es de seguridad), `P1` y `P2`.
  - Tipo: `bug`, `enhancement`, `chore`, `docs`, `test`, `refactor`, `security`.
  - Área: `api`, `client`, `infra`, `domain`, `auth`, `deploy`.
  - `entrega` y `facultad` para lo que pide la cátedra.
- **Tamaño:** S, M o L en el campo Size del Project, estimado al crear el issue.
- Los issues de la etapa anterior (#9, #11, #12 y #13) se cerraron con un link a los que los reemplazan.

## Reparto por zona

| Franco Libera | Elias Palamidessi |
|---|---|
| Client: pantallas, componentes y responsive | API, base de datos, infraestructura (Docker) y documentación técnica |
| CU "Crear rutina para un Mesociclo" y test de componente | CU "Registrar una Meta" y tests de la API |

Compartidos: la relación entre los dos CU, el video, las minutas, la proposal y la entrega.

## Flujo de trabajo en git

- `main` es la rama estable. El trabajo se hace en una rama por bloque, con prefijo por tipo (`feature/`, `fix/`, `chore/`, `test/`), y entra a `main` por pull request.
- Commits con [Conventional Commits](https://www.conventionalcommits.org/es/) y scope: `fix(api): ...`, `feat(client): ...`, `docs: ...`.
- Los PR referencian los issues que cierran.

Pull requests de Waby 1.0:

| PR | Rama | Autor |
|---|---|---|
| [#14](https://github.com/Eliasusu/Fullstack-app-Waby/pull/14) | `feature/modelo-de-dominio` | Elias |
| [#95](https://github.com/Eliasusu/Fullstack-app-Waby/pull/95) | `fix/bugs-criticos` | Franco |
| [#96](https://github.com/Eliasusu/Fullstack-app-Waby/pull/96) | `chore/entorno-local` | Elias |
| [#97](https://github.com/Eliasusu/Fullstack-app-Waby/pull/97) | `test/e2e-smoke` | Elias |
| [#98](https://github.com/Eliasusu/Fullstack-app-Waby/pull/98) | `fix/demo-y-roles` | Franco |
| [#103](https://github.com/Eliasusu/Fullstack-app-Waby/pull/103) | `feat/tests-catalogos-mesociclo` | Franco |
| [#104](https://github.com/Eliasusu/Fullstack-app-Waby/pull/104) | `fix/activity-dias-semana` | Elias |
| [#105](https://github.com/Eliasusu/Fullstack-app-Waby/pull/105) | `chore/docs-y-entorno` | Elias |

## Minutas

Una por reunión de coordinación desde que retomamos el proyecto. Las reuniones de 2024 y 2025 no quedaron registradas.

- [2026-11-02 — Charla de arranque de Waby 1.0](minutas/2026-11-02-charla-de-arranque.md)
- [2026-11-24 — Consulta con la cátedra](minutas/2026-11-24-consulta-con-la-catedra.md)
