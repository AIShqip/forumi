import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-card">
      <h2>Krijo llogari</h2>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label>Emri i shfaqur
          <input formControlName="displayName" placeholder="Emri juaj" />
        </label>
        <label>Email
          <input type="email" formControlName="email" placeholder="emri@shembull.com" />
        </label>
        <label>Fjalëkalim (min. 8 karaktere)
          <input type="password" formControlName="password" />
        </label>
        @if (error) { <p class="error">{{ error }}</p> }
        @if (success) { <p class="success">{{ success }}</p> }
        <button type="submit" [disabled]="form.invalid || loading">Regjistrohu</button>
      </form>
      <p>Keni tashmë llogari? <a routerLink="/login">Hyni</a></p>
    </div>
  `,
  styles: [`
    .auth-card { max-width: 420px; margin: 3rem auto; padding: 2rem; border: 1px solid #ddd; border-radius: 12px; }
    label { display: block; margin-bottom: 1rem; font-weight: 600; }
    input { display: block; width: 100%; margin-top: .3rem; padding: .6rem; border: 1px solid #ccc; border-radius: 6px; box-sizing: border-box; }
    button { width: 100%; padding: .7rem; background: #e43603; color: #fff; border: none; border-radius: 6px; font-size: 1rem; cursor: pointer; }
    button:disabled { opacity: .6; cursor: not-allowed; }
    .error { color: #c0392b; }
    .success { color: #27ae60; }
  `],
})
export class RegisterComponent {
  error = '';
  success = '';
  loading = false;

  private fb = inject(FormBuilder);

  form = this.fb.group({
    displayName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  constructor(private auth: AuthService, private router: Router) {}

  submit(): void {
    if (this.form.invalid) return;
    this.loading = true;
    this.error = '';
    const { email, password, displayName } = this.form.value;
    this.auth.register(email!, password!, displayName!).subscribe({
      next: () => {
        this.success = 'Llogaria u krijua! Ju drejtojmë te faqja e hyrjes...';
        setTimeout(() => this.router.navigate(['/login']), 1500);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.error || 'Regjistrimi dështoi. Provoni sërish.';
      },
    });
  }
}