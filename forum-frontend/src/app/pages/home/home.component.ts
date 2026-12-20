import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ForumService, Category, Topic } from '../../services/forum.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule],
  template: `
    <div class="home">
      <aside class="sidebar">
        <h3>Kategoritë</h3>
        <ul>
          <li>
            <button [class.active]="!selectedCategory" (click)="selectCategory(null)">Të gjitha</button>
          </li>
          @for (cat of categories; track cat.id) {
            <li>
              <button [class.active]="selectedCategory === cat.slug" (click)="selectCategory(cat.slug)">
                {{ cat.name_sq }} <small>({{ cat.topic_count }})</small>
              </button>
            </li>
          }
        </ul>

        @if (auth.isLoggedIn) {
          <div class="request-box">
            <h3>Kërko kategori të re</h3>
            <form [formGroup]="requestForm" (ngSubmit)="submitRequest()">
              <input formControlName="nameSq" placeholder="Emri i kategorisë" />
              <input formControlName="description" placeholder="Përshkrimi (opsional)" />
              @if (requestMsg) { <p class="request-msg">{{ requestMsg }}</p> }
              <button type="submit" [disabled]="requestForm.invalid">Dërgo kërkesën</button>
            </form>
            <p class="hint">Kërkesa duhet të aprovohet nga administratori para se të bëhet publike.</p>
          </div>
        }
      </aside>

      <main class="content">
        <div class="header-row">
          <h2>Temat e forumit</h2>
          @if (auth.isLoggedIn) {
            <a routerLink="/topics/new" class="btn-new">+ Tema e re</a>
          } @else {
            <a routerLink="/login" class="btn-new">Hyni për të postuar</a>
          }
        </div>

        @if (loading) { <p>Duke ngarkuar...</p> }
        @if (error) { <p class="error">{{ error }}</p> }

        @for (topic of topics; track topic.id) {
          <a [routerLink]="['/topics', topic.id]" class="topic-card">
            <div class="topic-meta">
              @if (topic.isPinned) { <span class="badge pin">📌 e fiksuar</span> }
              @if (topic.isLocked) { <span class="badge lock">🔒 e mbyllur</span> }
              <span class="badge cat">{{ topic.categoryName }}</span>
            </div>
            <h3>{{ topic.title }}</h3>
            <p class="topic-info">
              nga <strong>{{ topic.authorName }}</strong> ·
              {{ topic.createdAt | date:'dd.MM.yyyy HH:mm' }} ·
              💬 {{ topic.replyCount }} përgjigje · ⬆ {{ topic.voteCount }} vota
            </p>
          </a>
        } @empty {
          @if (!loading) { <p>Nuk ka tema në këtë kategori.</p> }
        }
      </main>
    </div>
  `,
  styles: [`
    .home { display: flex; gap: 1.5rem; max-width: 1100px; margin: 1.5rem auto; padding: 0 1rem; }
    .sidebar { width: 240px; flex-shrink: 0; }
    .sidebar ul { list-style: none; padding: 0; }
    .sidebar button { width: 100%; text-align: left; padding: .5rem .7rem; background: none; border: none; border-radius: 6px; cursor: pointer; font-size: .95rem; }
    .sidebar button:hover { background: #f2f2f2; }
    .sidebar button.active { background: #e43603; color: #fff; }
    .content { flex: 1; }
    .header-row { display: flex; justify-content: space-between; align-items: center; }
    .btn-new { background: #e43603; color: #fff; padding: .5rem 1rem; border-radius: 6px; text-decoration: none; }
    .topic-card { display: block; border: 1px solid #e0e0e0; border-radius: 10px; padding: 1rem; margin-bottom: .8rem; text-decoration: none; color: inherit; }
    .topic-card:hover { border-color: #e43603; }
    .topic-meta { display: flex; gap: .4rem; margin-bottom: .3rem; }
    .badge { font-size: .75rem; padding: .15rem .5rem; border-radius: 999px; background: #eee; }
    .badge.cat { background: #fdecea; color: #e43603; }
    .topic-info { color: #666; font-size: .85rem; }
    .error { color: #c0392b; }
    .request-box { margin-top: 1.5rem; padding: 1rem; border: 1px dashed #ccc; border-radius: 8px; }
    .request-box h3 { margin-top: 0; font-size: 1rem; }
    .request-box input { display: block; width: 100%; margin-bottom: .5rem; padding: .45rem; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box; font-size: .85rem; }
    .request-box button { width: 100%; padding: .45rem; background: #e43603; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-size: .85rem; }
    .request-box button:disabled { opacity: .6; }
    .request-msg { font-size: .8rem; color: #27ae60; }
    .hint { font-size: .75rem; color: #888; }
  `],
})
export class HomeComponent implements OnInit {
  categories: Category[] = [];
  topics: Topic[] = [];
  loading = true;
  error = '';
  selectedCategory = '';
  requestMsg = '';

  private fb = inject(FormBuilder);

  requestForm = this.fb.group({
    nameSq: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    description: [''],
  });

  constructor(private forum: ForumService, public auth: AuthService) {}

  ngOnInit(): void {
    this.forum.getCategories().subscribe({
      next: (res) => (this.categories = res.categories),
      error: () => (this.error = 'Gabim në ngarkimin e kategorive.'),
    });
    this.loadTopics();
  }

  selectCategory(slug: string | null): void {
    this.selectedCategory = slug || '';
    this.loadTopics();
  }

  submitRequest(): void {
    if (this.requestForm.invalid) return;
    this.requestMsg = '';
    const { nameSq, description } = this.requestForm.value;
    this.forum.requestCategory(nameSq!, description || undefined).subscribe({
      next: () => {
        this.requestMsg = 'Kërkesa u dërgua për miratim!';
        this.requestForm.reset();
      },
      error: (err) => (this.requestMsg = err.error?.error || 'Gabim në dërgimin e kërkesës.'),
    });
  }

  private loadTopics(): void {
    this.loading = true;
    this.forum.getTopics(this.selectedCategory || null).subscribe({
      next: (res) => {
        this.topics = res.topics;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Gabim në ngarkimin e temave. A është shërbyesi aktiv?';
      },
    });
  }
}