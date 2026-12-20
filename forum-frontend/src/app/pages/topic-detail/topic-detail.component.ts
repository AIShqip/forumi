import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ForumService, TopicDetail } from '../../services/forum.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-topic-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    @if (loading) { <p class="page">Duke ngarkuar...</p> }
    @if (error) { <p class="page error">{{ error }}</p> }

    @if (topic) {
      <div class="topic-page">
        <article class="topic-main">
          <div class="topic-meta">
            @if (topic.isPinned) { <span class="badge">📌 e fiksuar</span> }
            @if (topic.isLocked) { <span class="badge">🔒 e mbyllur</span> }
            <span class="badge cat">{{ topic.categoryName }}</span>
          </div>
          <h1>{{ topic.title }}</h1>
          <p class="topic-info">nga <strong>{{ topic.authorName }}</strong> · {{ topic.createdAt | date:'dd.MM.yyyy HH:mm' }}</p>
          <p class="topic-body">{{ topic.body }}</p>

          <div class="actions">
            <button (click)="vote()">⬆ Voto ({{ topic.voteCount }})</button>
            @if (auth.isAdmin) {
              <button (click)="togglePin()">{{ topic.isPinned ? 'Hiq fiksimin' : 'Fikso' }}</button>
              <button (click)="toggleLock()">{{ topic.isLocked ? 'Zhblloko' : 'Blloko' }}</button>
              <button class="danger" (click)="remove()">🗑 Fshij</button>
            }
          </div>
        </article>

        <section class="replies">
          <h2>Përgjigjet ({{ topic.replies.length }})</h2>
          @for (reply of topic.replies; track reply.id) {
            <div class="reply-card">
              <p class="reply-info"><strong>{{ reply.authorName }}</strong> · {{ reply.createdAt | date:'dd.MM.yyyy HH:mm' }}</p>
              <p>{{ reply.body }}</p>
            </div>
          }

          @if (auth.isLoggedIn && !topic.isLocked) {
            <form [formGroup]="replyForm" (ngSubmit)="sendReply()" class="reply-form">
              <textarea formControlName="body" rows="4" placeholder="Shkruani një përgjigje..."></textarea>
              @if (replyError) { <p class="error">{{ replyError }}</p> }
              <button type="submit" [disabled]="replyForm.invalid">Dërgo përgjigjen</button>
            </form>
          } @else if (!auth.isLoggedIn) {
            <p><a routerLink="/login">Hyni</a> për të postuar një përgjigje.</p>
          } @else {
            <p class="muted">Tema është e mbyllur për përgjigje të reja.</p>
          }
        </section>
      </div>
    }
  `,
  styles: [`
    .topic-page { max-width: 800px; margin: 1.5rem auto; padding: 0 1rem; }
    .topic-main { border: 1px solid #e0e0e0; border-radius: 10px; padding: 1.5rem; }
    .topic-meta { display: flex; gap: .4rem; }
    .badge { font-size: .75rem; padding: .15rem .5rem; border-radius: 999px; background: #eee; }
    .badge.cat { background: #fdecea; color: #e43603; }
    .topic-info { color: #666; font-size: .85rem; }
    .topic-body { white-space: pre-wrap; }
    .actions { display: flex; gap: .5rem; margin-top: 1rem; }
    .actions button { padding: .4rem .8rem; border: 1px solid #ccc; border-radius: 6px; background: #fff; cursor: pointer; }
    .actions button.danger { color: #c0392b; border-color: #c0392b; }
    .reply-card { border: 1px solid #eee; border-radius: 8px; padding: .8rem 1rem; margin-bottom: .6rem; }
    .reply-info { color: #666; font-size: .85rem; margin: 0 0 .3rem; }
    .reply-form textarea { width: 100%; padding: .6rem; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box; font-family: inherit; }
    .reply-form button { margin-top: .5rem; padding: .5rem 1.2rem; background: #e43603; color: #fff; border: none; border-radius: 6px; cursor: pointer; }
    .reply-form button:disabled { opacity: .6; }
    .error { color: #c0392b; }
    .muted { color: #888; }
    .page { max-width: 800px; margin: 2rem auto; }
  `],
})
export class TopicDetailComponent implements OnInit {
  topic: TopicDetail | null = null;
  loading = true;
  error = '';
  replyError = '';

  private fb = inject(FormBuilder);

  replyForm = this.fb.group({
    body: ['', [Validators.required, Validators.minLength(2)]],
  });

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private forum: ForumService,
    public auth: AuthService
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.forum.getTopic(id).subscribe({
      next: (res) => {
        this.topic = res.topic;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = 'Tema nuk u gjet.';
      },
    });
  }

  vote(): void {
    if (!this.topic || !this.auth.isLoggedIn) return;
    this.forum.voteTopic(this.topic.id).subscribe(() => this.reload());
  }

  togglePin(): void {
    if (!this.topic) return;
    this.forum.setTopicFlags(this.topic.id, { isPinned: !this.topic.isPinned }).subscribe(() => this.reload());
  }

  toggleLock(): void {
    if (!this.topic) return;
    this.forum.setTopicFlags(this.topic.id, { isLocked: !this.topic.isLocked }).subscribe(() => this.reload());
  }

  remove(): void {
    if (!this.topic || !confirm('Jeni i sigurt që doni ta fshini këtë temë?')) return;
    this.forum.deleteTopic(this.topic.id).subscribe(() => this.router.navigate(['/']));
  }

  sendReply(): void {
    if (!this.topic || this.replyForm.invalid) return;
    this.replyError = '';
    this.forum.createReply(this.topic.id, this.replyForm.value.body!).subscribe({
      next: () => {
        this.replyForm.reset();
        this.reload();
      },
      error: (err) => (this.replyError = err.error?.error || 'Dërgimi dështoi.'),
    });
  }

  private reload(): void {
    if (this.topic) {
      this.forum.getTopic(this.topic.id).subscribe((res) => (this.topic = res.topic));
    }
  }
}