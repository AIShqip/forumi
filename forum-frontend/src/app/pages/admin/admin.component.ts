import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ForumService, AdminUser, Category, CategoryRequest } from '../../services/forum.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="admin-page">
      <h2>Paneli i administratorit</h2>
      @if (message) { <p class="success">{{ message }}</p> }
      @if (error) { <p class="error">{{ error }}</p> }

      <div class="tabs">
        <button [class.active]="tab === 'users'" (click)="tab = 'users'">Përdoruesit</button>
        <button [class.active]="tab === 'requests'" (click)="tab = 'requests'; loadRequests()">
          Kërkesat e kategorive
          @if (pendingCount > 0) { <span class="badge-count">{{ pendingCount }}</span> }
        </button>
        <button [class.active]="tab === 'categories'" (click)="tab = 'categories'; loadCategories()">Kategoritë</button>
      </div>

      <!-- PËRDORUESIT -->
      @if (tab === 'users') {
        @if (loadingUsers) { <p>Duke ngarkuar...</p> }
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Emri</th><th>Roli</th><th>Statusi</th><th>Krijuar</th><th>Veprime</th>
            </tr>
          </thead>
          <tbody>
            @for (u of users; track u.id) {
              <tr>
                <td>{{ u.id }}</td>
                <td>{{ u.displayName }}</td>
                <td>{{ u.role }}</td>
                <td>{{ u.isActive ? 'aktiv' : 'i çaktivizuar' }}</td>
                <td>{{ u.createdAt | date:'dd.MM.yyyy' }}</td>
                <td class="actions">
                  <button (click)="toggleStatus(u)">{{ u.isActive ? 'Çaktivizoj' : 'Aktivizoj' }}</button>
                  <button (click)="toggleRole(u)">Bëje {{ u.role === 'admin' ? 'përdorues' : 'admin' }}</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      }

      <!-- KËRKESAT E KATEGORIVE -->
      @if (tab === 'requests') {
        @if (loadingRequests) { <p>Duke ngarkuar...</p> }
        @for (r of requests; track r.id) {
          <div class="card">
            <div class="card-head">
              <strong>{{ r.nameSq }}</strong>
              <span class="status" [class.pending]="r.status === 'pending'" [class.approved]="r.status === 'approved'" [class.rejected]="r.status === 'rejected'">
                {{ statusLabel(r.status) }}
              </span>
            </div>
            @if (r.description) { <p class="desc">{{ r.description }}</p> }
            <p class="meta">
              Kërkoi: <strong>{{ r.requestedBy }}</strong> · {{ r.createdAt | date:'dd.MM.yyyy HH:mm' }}
              @if (r.reviewedByName) { · Shqyrtoi: {{ r.reviewedByName }} }
            </p>
            @if (r.status === 'pending') {
              <div class="actions">
                <button class="approve" (click)="review(r, true)">✓ Mirato</button>
                <button class="reject" (click)="review(r, false)">✕ Refuzo</button>
              </div>
            }
          </div>
        } @empty {
          @if (!loadingRequests) { <p>Nuk ka kërkesa.</p> }
        }
      }

      <!-- KATEGORITË -->
      @if (tab === 'categories') {
        @if (loadingCategories) { <p>Duke ngarkuar...</p> }
        <table>
          <thead>
            <tr><th>Emri</th><th>Slug</th><th>Përshkrimi</th><th>Tema</th><th>Veprime</th></tr>
          </thead>
          <tbody>
            @for (c of categories; track c.id) {
              <tr>
                <td>{{ c.name_sq }}</td>
                <td><code>{{ c.slug }}</code></td>
                <td>{{ c.description }}</td>
                <td>{{ c.topic_count }}</td>
                <td class="actions">
                  <button (click)="startEdit(c)">Përditëso</button>
                  <button class="reject" (click)="removeCategory(c)">Fshij</button>
                </td>
              </tr>
            }
          </tbody>
        </table>

        @if (editing) {
          <form [formGroup]="editForm" (ngSubmit)="saveEdit()" class="edit-form">
            <h3>Përditëso kategorinë: {{ editing.name_sq }}</h3>
            <label>Emri <input formControlName="nameSq" /></label>
            <label>Përshkrimi <input formControlName="description" /></label>
            @if (editError) { <p class="error">{{ editError }}</p> }
            <button type="submit" [disabled]="editForm.invalid">Ruaj</button>
            <button type="button" (click)="editing = null">Anulo</button>
          </form>
        }
      }
    </div>
  `,
  styles: [`
    .admin-page { max-width: 950px; margin: 2rem auto; padding: 0 1rem; }
    .tabs { display: flex; gap: .5rem; margin: 1rem 0; }
    .tabs button { padding: .5rem 1rem; border: 1px solid #ccc; border-radius: 6px; background: #fff; cursor: pointer; }
    .tabs button.active { background: #1a1a2e; color: #fff; border-color: #1a1a2e; }
    .badge-count { background: #e43603; color: #fff; border-radius: 999px; padding: 0 .45rem; font-size: .75rem; margin-left: .3rem; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #ddd; padding: .5rem .7rem; text-align: left; font-size: .9rem; }
    th { background: #f5f5f5; }
    .actions button { margin-right: .3rem; padding: .3rem .6rem; border: 1px solid #ccc; border-radius: 5px; background: #fff; cursor: pointer; font-size: .8rem; }
    .actions button.approve { color: #27ae60; border-color: #27ae60; }
    .actions button.reject { color: #c0392b; border-color: #c0392b; }
    .card { border: 1px solid #e0e0e0; border-radius: 8px; padding: 1rem; margin-bottom: .8rem; }
    .card-head { display: flex; justify-content: space-between; align-items: center; }
    .status { font-size: .75rem; padding: .15rem .6rem; border-radius: 999px; }
    .status.pending { background: #fff3cd; color: #856404; }
    .status.approved { background: #d4edda; color: #155724; }
    .status.rejected { background: #f8d7da; color: #721c24; }
    .desc { margin: .4rem 0; }
    .meta { color: #666; font-size: .8rem; }
    .edit-form { margin-top: 1.5rem; padding: 1rem; border: 1px solid #ddd; border-radius: 8px; }
    .edit-form label { display: block; margin-bottom: .6rem; font-weight: 600; font-size: .9rem; }
    .edit-form input { display: block; width: 100%; margin-top: .2rem; padding: .5rem; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box; }
    .edit-form button { margin-right: .4rem; padding: .4rem .9rem; border: 1px solid #ccc; border-radius: 6px; background: #fff; cursor: pointer; }
    .edit-form button[type=submit] { background: #e43603; color: #fff; border-color: #e43603; }
    .error { color: #c0392b; }
    .success { color: #27ae60; }
  `],
})
export class AdminComponent implements OnInit {
  tab: 'users' | 'requests' | 'categories' = 'users';

  users: AdminUser[] = [];
  requests: CategoryRequest[] = [];
  categories: Category[] = [];
  editing: Category | null = null;

  loadingUsers = true;
  loadingRequests = false;
  loadingCategories = false;
  error = '';
  message = '';
  editError = '';

  private fb = inject(FormBuilder);

  editForm = this.fb.group({
    nameSq: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    description: [''],
  });

  constructor(private forum: ForumService) {}

  get pendingCount(): number {
    return this.requests.filter((r) => r.status === 'pending').length;
  }

  ngOnInit(): void {
    this.loadUsers();
    this.loadRequests();
  }

  statusLabel(status: string): string {
    return { pending: 'Në pritje', approved: 'E miratuar', rejected: 'E refuzuar' }[status] || status;
  }

  loadUsers(): void {
    this.loadingUsers = true;
    this.forum.getUsers().subscribe({
      next: (res) => {
        this.users = res.users;
        this.loadingUsers = false;
      },
      error: () => {
        this.loadingUsers = false;
        this.error = 'Gabim në ngarkimin e përdoruesve.';
      },
    });
  }

  loadRequests(): void {
    this.loadingRequests = true;
    this.forum.getCategoryRequests().subscribe({
      next: (res) => {
        this.requests = res.requests;
        this.loadingRequests = false;
      },
      error: () => {
        this.loadingRequests = false;
        this.error = 'Gabim në ngarkimin e kërkesave.';
      },
    });
  }

  loadCategories(): void {
    this.loadingCategories = true;
    this.forum.getCategories().subscribe({
      next: (res) => {
        this.categories = res.categories;
        this.loadingCategories = false;
      },
      error: () => {
        this.loadingCategories = false;
        this.error = 'Gabim në ngarkimin e kategorive.';
      },
    });
  }

  toggleStatus(user: AdminUser): void {
    this.forum.setUserStatus(user.id, !user.isActive).subscribe(() => {
      this.message = 'Statusi u ndryshua.';
      this.loadUsers();
    });
  }

  toggleRole(user: AdminUser): void {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    this.forum.setUserRole(user.id, newRole).subscribe(() => {
      this.message = `Roli u ndryshua në ${newRole}.`;
      this.loadUsers();
    });
  }

  review(request: CategoryRequest, approve: boolean): void {
    this.forum.reviewCategoryRequest(request.id, approve).subscribe({
      next: () => {
        this.message = approve ? 'Kategoria u miratua.' : 'Kërkesa u refuzua.';
        this.loadRequests();
      },
      error: (err) => (this.error = err.error?.error || 'Veprimi dështoi.'),
    });
  }

  startEdit(category: Category): void {
    this.editing = category;
    this.editError = '';
    this.editForm.patchValue({ nameSq: category.name_sq, description: category.description || '' });
  }

  saveEdit(): void {
    if (!this.editing || this.editForm.invalid) return;
    this.editError = '';
    const { nameSq, description } = this.editForm.value;
    this.forum.updateCategory(this.editing.id, { nameSq: nameSq!, description: description || undefined }).subscribe({
      next: () => {
        this.message = 'Kategoria u përditësua.';
        this.editing = null;
        this.loadCategories();
      },
      error: (err) => (this.editError = err.error?.error || 'Përditësimi dështoi.'),
    });
  }

  removeCategory(category: Category): void {
    if (!confirm(`Jeni i sigurt që doni ta fshini kategorinë "${category.name_sq}"?`)) return;
    this.forum.deleteCategory(category.id).subscribe({
      next: () => {
        this.message = 'Kategoria u fshi.';
        this.loadCategories();
      },
      error: (err) => (this.error = err.error?.error || 'Fshirja dështoi.'),
    });
  }
}