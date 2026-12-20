import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ForumService } from '../../services/forum.service';

@Component({
  selector: 'app-new-topic',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="form-card">
      <h2>Krijo temë të re</h2>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label>Kategoria
          <select formControlName="category">
            @for (cat of categories; track cat.id) {
              <option [value]="cat.slug">{{ cat.name_sq }}</option>
            }
          </select>
        </label>
        <label>Titulli
          <input formControlName="title" placeholder="Titulli i temës (min. 5 karaktere)" />
        </label>
        <label>Përmbajtja
          <textarea formControlName="body" rows="8" placeholder="Përshkruani idenë tuaj..."></textarea>
        </label>
        @if (error) { <p class="error">{{ error }}</p> }
        <button type="submit" [disabled]="form.invalid || loading">Publiko temën</button>
      </form>
    </div>
  `,
  styles: [`
    .form-card { max-width: 700px; margin: 2rem auto; padding: 2rem; border: 1px solid #ddd; border-radius: 12px; }
    label { display: block; margin-bottom: 1rem; font-weight: 600; }
    input, select, textarea { display: block; width: 100%; margin-top: .3rem; padding: .6rem; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box; font-family: inherit; }
    button { padding: .7rem 1.5rem; background: #e43603; color: #fff; border: none; border-radius: 6px; font-size: 1rem; cursor: pointer; }
    button:disabled { opacity: .6; }
    .error { color: #c0392b; }
  `],
})
export class NewTopicComponent implements OnInit {
  categories: { id: number; slug: string; name_sq: string }[] = [];
  error = '';
  loading = false;

  private fb = inject(FormBuilder);

  form = this.fb.group({
    category: ['', Validators.required],
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200)]],
    body: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(20000)]],
  });

  constructor(private forum: ForumService, private router: Router) {}

  ngOnInit(): void {
    this.forum.getCategories().subscribe((res) => {
      this.categories = res.categories;
      if (this.categories.length > 0) {
        this.form.patchValue({ category: this.categories[0].slug });
      }
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.error = '';
    const { category, title, body } = this.form.value;
    this.forum.createTopic(category!, title!, body!).subscribe({
      next: (res: any) => this.router.navigate(['/topics', res.topic.id]),
      error: (err) => {
        this.loading = false;
        this.error = err.error?.error || 'Krijimi i temës dështoi.';
      },
    });
  }
}