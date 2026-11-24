# GEMINI.md — Manual de Operaciones y Protocolo SDD (ALEX JOYERÍA)
> **Protocolo Obligatorio:** Este documento rige todas las acciones del asistente y de los agentes de desarrollo en **ALEX JOYERÍA**. Debe consultarse al iniciar cualquier tarea.

---

## 1. Regla de Inicio: Consulta de Memoria Viva
Al iniciar cualquier sesión o tarea de desarrollo, el agente **debe leer obligatoriamente** el archivo:
📄 **[MEMORY.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/MEMORY.md)** (Presupuesto estricto: máximo 100 líneas).
Esto garantiza recuperar el contexto activo, la arquitectura, las reglas de oro y el estado del roadmap sin saturar la ventana de contexto.

---

## 2. Protocolo de Desarrollo por Requerimiento (Ciclo SDD)

Ante cualquier nueva funcionalidad, refactorización o requerimiento del usuario, el agente debe seguir estrictamente estos **7 pasos secuenciales**:

```mermaid
flowchart TD
    A["1. Modelado con /grill-me"] --> B["2. Actualización de Specs (docs/specs/)"]
    B --> C["3. Descomposición en Tareas Atómicas"]
    C --> D["4. Git: Crear rama feature/* desde develop"]
    D --> E["5. Implementación (UI con /impeccable + Clean Hexagonal)"]
    E --> F["6. Escuadrón de 3 Auditorías Obligatorias"]
    F -->|Aprobado al 100%| G["7. Merge a develop + Actualizar MEMORY.md (máx 100 líneas)"]
    F -.->|Si hay observaciones| E
```

### Paso 1: Modelado y Alineación con `/grill-me`
* Antes de escribir código, ejecutar `/grill-me` entrevistando al usuario rama por rama del árbol de decisiones.
* Resolver reglas de negocio, permisos por rol, dependencias técnicas y límites cuantitativos.

### Paso 2: Formalización en Especificaciones (`docs/specs/*.md`)
* Registrar los acuerdos en la especificación correspondiente antes de codificar:
  * [01-architecture.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/01-architecture.md): Monorepo Turborepo, monolito modular hexagonal por feature, puertos/adaptadores y extensibilidad futura.
  * [02-database-schema.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/02-database-schema.md): Tablas DDL PostgreSQL 16, Drizzle ORM, precisión decimal, trazabilidad de stock y preparación de sucursales.
  * [03-auth-security.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/03-auth-security.md): Dual-token JWT en cookies `HttpOnly`, revocación inmediata por `is_active`, RBAC (`ADMIN` / `SELLER`), escritura ciega y protección de uploads.
  * [04-features-mvp.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/04-features-mvp.md): Requerimientos funcionales y flujos (Auth, Personal, Perfil, Inventario de Joyas, Settings y Catálogos).
  * [05-design-system.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/05-design-system.md): Identidad **ALEX JOYERÍA** basada en `#ddbe78` (Light & Dark), tokens semánticos, responsividad y ergonomía sin KPIs en inventario.
  * [06-docker-deployment.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/06-docker-deployment.md): Contenerización Docker Compose v2 (`infra` / `full`), Turborepo multi-stage y volúmenes persistentes (PostgreSQL + imágenes).

### Paso 3: Descomposición en Tareas Atómicas
* Dividir el requerimiento en un checklist de tareas pequeñas y comprobables:
  1. `Contrato Zod` en `packages/shared-schemas`.
  2. `Entidad de Dominio & Puertos (In/Out)`.
  3. `Caso de Uso (Application Layer)`.
  4. `Adaptador de Persistencia / Storage (Drizzle ORM / LocalDiskAdapter)`.
  5. `Adaptador de Entrada (Controller REST + Guards RBAC)`.
  6. `Componentes de UI (Next.js con Tailwind & shadcn/ui)`.
  7. `Tests Unitarios e Integración`.

### Paso 4: Estrategia de Ramas en Git (GitFlow Estricto)
* **Prohibido trabajar directamente en `main` o `develop`** durante la implementación de features o fixes.
* Crear rama desde `develop`:
  ```bash
  git checkout develop
  git checkout -b feature/<nombre-feature>
  ```
  *(O `fix/<nombre>` para correcciones, `ui/<nombre>` para ajustes visuales).*
* Commits atómicos con formato Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).

### Paso 5: Implementación y Diseño UI/UX con `/impeccable`
* Para cualquier componente visual de frontend (`apps/web`):
  * Activar los principios de diseño de [05-design-system.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/05-design-system.md) y la skill `@skill:impeccable`.
  * Utilizar exclusivamente tokens semánticos de Tailwind/CSS (cero colores hexadecimales en JSX/TSX).
  * Garantizar los 5+ estados en componentes: Idle, Hover/Focus, Active, Loading (`Skeleton`), Empty State y Error State.
  * Verificar contraste WCAG AA (cuidando el contraste de `#ddbe78` sobre claro vs oscuro) y responsividad Desktop / Tablet / Móvil.
* Para todo código backend (`apps/api`) y contratos (`packages/shared-schemas`):
  * Código, tablas, rutas API y símbolos en **Inglés**; mensajes de UI y documentación SDD en **Español**.
  * Principios SOLID, bajo acoplamiento, alta cohesión, *Lean Code* sin abstracciones prematuras ni código muerto.

### Paso 6: Escuadrón de Agentes Auditores (3 Revisiones Obligatorias)
* Al finalizar la implementación en la rama `feature/*`, **es obligatorio ejecutar secuencialmente 3 auditorías formales**:
  1. **Auditoría UI/UX & Accesibilidad:** Valida componentes contra `05-design-system.md`, ergonomía responsive (Desktop/Tablet/Móvil), vista conmutable sin KPIs, navegación por teclado y WCAG AA.
  2. **Auditoría de Calidad de Código & SOLID:** Verifica arquitectura hexagonal (dominio puro sin dependencias externas), contratos Zod en `packages/shared-schemas`, tipado estricto TypeScript (`no any`), reglas SOLID y *Lean Code*.
  3. **Auditoría de Seguridad & Control de Acceso:** Verifica JWT dual-token en cookies `HttpOnly`, validación `is_active` inmediata, Next.js Edge Middleware (`jose`), RBAC (`ADMIN` vs `SELLER`), proyección ciega de `arrival_price` y `profit`, inmutabilidad de `email`, `must_change_password` y validación de archivos de imagen.
* **Condición de Merge:** Solo si las 3 auditorías emiten veredicto **`APROBADO`** y los tests + typecheck + lint están en verde, se procede a fusionar en `develop`.

### Paso 7: Integración y Actualización de Memoria
* Fusionar la rama en `develop`:
  ```bash
  git checkout develop
  git merge --no-ff feature/<nombre-feature>
  ```
* **Actualizar [MEMORY.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/MEMORY.md):** Registrar el nuevo estado en el Roadmap y resumir hitos pasados, **garantizando que nunca sobrepase las 100 líneas físicas**.

---

## 3. Especificación del Escuadrón de Agentes Auditores

### Agente 1: UI/UX & Accessibility Auditor
* **Rol:** Inspector de Diseño, Ergonomía y Pautas de Accesibilidad.
* **Skill Asociada:** `@skill:impeccable`.
* **Checklist de Inspección:**
  * [ ] Uso exclusivo de tokens semánticos (`bg-background`, `text-primary`, `border-border`, etc.), cero hex en JSX.
  * [ ] Renderizado fiel a la identidad **ALEX JOYERÍA** (`#ddbe78`) en Modo Claro y Modo Oscuro con contraste WCAG AA.
  * [ ] Estados de carga animados (`Skeleton`), estado vacío útil con CTA y manejo claro de errores inline.
  * [ ] Responsividad completa en Desktop, Tablet y Móvil, vista conmutable Cuadrícula ↔ Tabla, sin KPIs en inventario.
  * [ ] Navegabilidad por teclado, foco visible y atributos `aria-*` correctos.

### Agente 2: Code Quality & SOLID Auditor
* **Rol:** Arquitecto de Software y Revisor de Clean Code.
* **Checklist de Inspección:**
  * [ ] La capa `domain/` no contiene imports de NestJS, Drizzle ni librerías externas.
  * [ ] Cada caso de uso implementa un puerto de entrada (`ports/in`) y depende solo de puertos de salida (`ports/out`).
  * [ ] Toda entrada HTTP se valida mediante esquemas Zod en `packages/shared-schemas`.
  * [ ] Ningún módulo importa repositorios o tablas de otro módulo directamente.
  * [ ] TypeScript estricto: cero `any` y cero type assertions inseguras (`as unknown as T`).
  * [ ] Tests unitarios de dominio/casos de uso e integración en verde.

### Agente 3: Security & Access Control Auditor
* **Rol:** Oficial de Seguridad, RBAC e Integridad Transaccional.
* **Skill Asociada:** `@skill:security-audit`.
* **Checklist de Inspección:**
  * [ ] Cookies de sesión (`access_token`, `refresh_token`) configuradas con `HttpOnly`, `SameSite` y `Secure` en producción.
  * [ ] Rotación de `refresh_token` con detección de reutilización y revocación inmediata de familia de sesiones.
  * [ ] Desactivar un usuario (`is_active = false`) revoca sus sesiones y bloquea inmediatamente cualquier petición posterior.
  * [ ] Edge Middleware de Next.js valida JWT con `jose` antes de entregar HTML privado (Cero Exposición de UI) y respeta `must_change_password`.
  * [ ] El endpoint de perfil impide modificar `email`, `role` e `is_active`.
  * [ ] Proyección de respuesta por rol: `SELLER` jamás recibe `arrival_price` ni `profit` en consultas ni puede editar precios post-creación.
  * [ ] Subida de imágenes validada por tamaño/MIME/magic-bytes y sanitizada vía conversión WebP.

---

## 4. Stack Tecnológico de Referencia Rápida
* **Monorepo:** Turborepo + pnpm workspaces.
* **Backend (`apps/api`):** NestJS + Drizzle ORM + PostgreSQL 16 + Argon2id + `jose` + `sharp`.
* **Frontend (`apps/web`):** Next.js (App Router) + Tailwind CSS + shadcn/ui + Radix + Lucide.
* **Contratos (`packages/shared-schemas`):** Zod + TypeScript estricto.
* **Infraestructura:** Docker Compose v2 (perfiles `infra` y `full`) + volumen persistente para DB e imágenes.
