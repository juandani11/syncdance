import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { StudioCourse, apiError } from '../../core/api.models';
import { StudioService } from '../../core/studio.service';

/** The instructor's courses: create them, share their code and see progress. */
@Component({
  selector: 'sd-studio-courses',
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-head">
      <div>
        <h1>Administrar cursos</h1>
        <p>
          Crea tus cursos y comparte su código para que tus alumnos se unan desde la app. Entra a
          cada curso para ver en qué pasos les cuesta más y calificar sus prácticas.
        </p>
      </div>
      @if (!creating()) {
        <button class="button" type="button" (click)="startCreating()">Nuevo curso</button>
      }
    </div>

    @if (creating()) {
      <form class="create" (ngSubmit)="create()">
        <label>
          Nombre del curso
          <input
            name="name"
            maxlength="120"
            required
            placeholder="Salsa nivel 1"
            [ngModel]="newName()"
            (ngModelChange)="newName.set($event)"
            [disabled]="busy() === 'new'"
          />
        </label>
        <label class="check">
          <input
            name="accepts"
            type="checkbox"
            [ngModel]="newAccepts()"
            (ngModelChange)="newAccepts.set($event)"
            [disabled]="busy() === 'new'"
          />
          Acepta alumnos nuevos con el código
        </label>
        <div class="actions">
          <button class="button" type="submit" [disabled]="!newName().trim() || busy() !== null">
            Crear curso
          </button>
          <button
            class="button button--quiet"
            type="button"
            (click)="cancelCreating()"
            [disabled]="busy() === 'new'"
          >
            Cancelar
          </button>
        </div>
      </form>
    }

    @if (message()) {
      <p class="notice" role="status">{{ message() }}</p>
    }
    @if (error()) {
      <p class="alert" role="alert">{{ error() }}</p>
    }

    @if (loaded() && !courses().length) {
      <div class="empty">
        <h2>Todavía no tienes cursos</h2>
        <p>Crea el primero y comparte su código con tus alumnos para que se unan desde la app.</p>
        <button class="button" type="button" (click)="startCreating()">
          Crear mi primer curso
        </button>
      </div>
    } @else if (courses().length) {
      <ul class="list">
        @for (course of courses(); track course.id) {
          <li>
            <div class="main">
              @if (editing() === course.id) {
                <form class="rename" (ngSubmit)="saveName(course)">
                  <input
                    name="editName"
                    maxlength="120"
                    required
                    aria-label="Nombre del curso"
                    [ngModel]="editName()"
                    (ngModelChange)="editName.set($event)"
                    [disabled]="busy() === course.id"
                  />
                  <button
                    class="button button--small"
                    type="submit"
                    [disabled]="!editName().trim() || busy() !== null"
                  >
                    Guardar
                  </button>
                  <button
                    class="button button--small button--quiet"
                    type="button"
                    (click)="cancelEdit()"
                    [disabled]="busy() === course.id"
                  >
                    Cancelar
                  </button>
                </form>
              } @else {
                <div class="title">
                  <a [routerLink]="['/estudio/cursos', course.id]">
                    <strong>{{ course.name }}</strong>
                  </a>
                  <span
                    [class]="course.accepts_students ? 'status status--ok' : 'status status--warn'"
                  >
                    {{
                      course.accepts_students ? 'Inscripciones abiertas' : 'Inscripciones cerradas'
                    }}
                  </span>
                </div>
                <p class="meta">
                  <span
                    >{{ course.students }} {{ course.students === 1 ? 'alumno' : 'alumnos' }}</span
                  >
                  <span
                    >Código <code>{{ course.join_code }}</code></span
                  >
                </p>
              }
            </div>
            @if (editing() !== course.id) {
              <div class="actions">
                <a class="button button--small" [routerLink]="['/estudio/cursos', course.id]">
                  Ver progreso
                </a>
                <button
                  class="button button--small button--quiet"
                  type="button"
                  (click)="startEdit(course)"
                  [disabled]="busy() !== null"
                >
                  Renombrar
                </button>
                <button
                  class="button button--small button--quiet"
                  type="button"
                  (click)="toggleRegistration(course)"
                  [disabled]="busy() !== null"
                >
                  {{ course.accepts_students ? 'Cerrar inscripciones' : 'Abrir inscripciones' }}
                </button>
                <button
                  class="button button--small button--quiet"
                  type="button"
                  (click)="newCode(course)"
                  [disabled]="busy() !== null"
                >
                  Código nuevo
                </button>
                <button
                  class="button button--small button--danger"
                  type="button"
                  (click)="remove(course)"
                  [disabled]="busy() !== null"
                >
                  Eliminar
                </button>
              </div>
            }
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .create {
      display: grid;
      gap: 0.9rem;
      padding: 1.1rem 1.2rem;
      margin-bottom: 1.25rem;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 12px;
      max-width: 36rem;
    }
    .create label {
      font-weight: 700;
    }
    .check {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 400;
    }
    .list {
      list-style: none;
      padding: 0;
      margin: 1.5rem 0 0;
      display: grid;
      gap: 0.75rem;
    }
    li {
      display: grid;
      gap: 0.8rem;
      padding: 1rem 1.1rem;
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: 12px;
    }
    .title {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.6rem 0.9rem;
    }
    .title a {
      color: inherit;
      text-decoration: none;
    }
    .title strong {
      font-size: var(--step-1);
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem 1.25rem;
      margin: 0.35rem 0 0;
      color: var(--muted);
      font-size: var(--step--1);
    }
    .meta code {
      color: var(--ink);
      font-weight: 700;
      font-size: var(--step-0);
      letter-spacing: 0.06em;
    }
    .rename {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
    }
    .rename input {
      flex: 1 1 14rem;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
    }
    .empty {
      margin-top: 2rem;
      padding: 2rem;
      border: 1.5px dashed var(--line);
      border-radius: 16px;
      max-width: 36rem;
    }
  `,
})
export class StudioCoursesPage implements OnInit {
  private readonly studio = inject(StudioService);

  readonly courses = signal<StudioCourse[]>([]);
  readonly loaded = signal(false);
  readonly error = signal('');
  readonly message = signal('');

  readonly creating = signal(false);
  readonly newName = signal('');
  readonly newAccepts = signal(true);
  /** Course being saved, or 'new' while creating. */
  readonly busy = signal<number | 'new' | null>(null);

  readonly editing = signal<number | null>(null);
  readonly editName = signal('');

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.studio.courses().subscribe({
      next: (courses) => {
        this.courses.set(courses);
        this.loaded.set(true);
      },
      error: (error: unknown) =>
        this.error.set(apiError(error, 'No se pudieron cargar tus cursos.')),
    });
  }

  startCreating(): void {
    this.clearNotices();
    this.creating.set(true);
  }

  cancelCreating(): void {
    this.creating.set(false);
    this.newName.set('');
    this.newAccepts.set(true);
  }

  create(): void {
    const name = this.newName().trim();
    if (!name || this.busy() !== null) return;
    this.busy.set('new');
    this.clearNotices();
    this.studio.createCourse(name, this.newAccepts()).subscribe({
      next: (course) => {
        this.busy.set(null);
        this.courses.update((list) =>
          [...list, course].sort((a, b) => a.name.localeCompare(b.name, 'es')),
        );
        this.cancelCreating();
        this.message.set(`Curso «${course.name}» creado. Código para unirse: ${course.join_code}.`);
      },
      error: (error: unknown) => {
        this.busy.set(null);
        this.error.set(apiError(error, 'No se pudo crear el curso.'));
      },
    });
  }

  startEdit(course: StudioCourse): void {
    this.clearNotices();
    this.editName.set(course.name);
    this.editing.set(course.id);
  }

  cancelEdit(): void {
    this.editing.set(null);
    this.editName.set('');
  }

  saveName(course: StudioCourse): void {
    const name = this.editName().trim();
    if (!name || this.busy() !== null) return;
    this.save(course.id, { name }, (updated) => {
      this.cancelEdit();
      this.message.set(`El curso ahora se llama «${updated.name}».`);
    });
  }

  toggleRegistration(course: StudioCourse): void {
    const accepts = !course.accepts_students;
    this.save(course.id, { accepts_students: accepts }, (updated) => {
      this.message.set(
        updated.accepts_students
          ? `«${updated.name}» acepta alumnos nuevos con el código ${updated.join_code}.`
          : `«${updated.name}» ya no acepta alumnos nuevos; los inscritos siguen en el curso.`,
      );
    });
  }

  private save(
    id: number,
    fields: { name?: string; accepts_students?: boolean },
    done: (course: StudioCourse) => void,
  ): void {
    this.busy.set(id);
    this.clearNotices();
    this.studio.updateCourse(id, fields).subscribe({
      next: (course) => {
        this.busy.set(null);
        this.replace(course);
        done(course);
      },
      error: (error: unknown) => {
        this.busy.set(null);
        this.error.set(apiError(error, 'No se pudo guardar el cambio.'));
      },
    });
  }

  newCode(course: StudioCourse): void {
    if (
      !confirm(
        `¿Generar un código nuevo para «${course.name}»? El código actual (${course.join_code}) deja de servir; los alumnos inscritos siguen en el curso.`,
      )
    ) {
      return;
    }
    this.busy.set(course.id);
    this.clearNotices();
    this.studio.newJoinCode(course.id).subscribe({
      next: (updated) => {
        this.busy.set(null);
        this.replace(updated);
        this.message.set(
          `Código nuevo para «${updated.name}»: ${updated.join_code}. Compártelo con tus alumnos.`,
        );
      },
      error: (error: unknown) => {
        this.busy.set(null);
        this.error.set(apiError(error, 'No se pudo generar el código.'));
      },
    });
  }

  remove(course: StudioCourse): void {
    const students =
      course.students === 0
        ? ''
        : ` También se borran sus ${course.students} ${course.students === 1 ? 'inscripción' : 'inscripciones'} y sus tareas.`;
    if (
      !confirm(`¿Borrar el curso «${course.name}»?${students} Esta acción no se puede deshacer.`)
    ) {
      return;
    }
    this.busy.set(course.id);
    this.clearNotices();
    this.studio.deleteCourse(course.id).subscribe({
      next: () => {
        this.busy.set(null);
        if (this.editing() === course.id) this.cancelEdit();
        this.courses.update((list) => list.filter((item) => item.id !== course.id));
        this.message.set(`Curso «${course.name}» eliminado.`);
      },
      error: (error: unknown) => {
        this.busy.set(null);
        this.error.set(apiError(error, 'No se pudo eliminar el curso.'));
      },
    });
  }

  private replace(course: StudioCourse): void {
    this.courses.update((list) => list.map((item) => (item.id === course.id ? course : item)));
  }

  private clearNotices(): void {
    this.error.set('');
    this.message.set('');
  }
}
