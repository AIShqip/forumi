import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="banner">
      <img src="images/baneri.jpg" alt="Forum i Shqiptarëve — Inteligjenca Artificiale" class="banner-img" />
      <div class="banner-overlay">
        <img src="images/profili.jpg" alt="Ikona e forumit" class="banner-logo" />
        <h1>Forumi i Shqiptarëve</h1>
        <p>Ide për produktivitetin dhe marrëdhëniet e komunitetit shqiptar</p>
      </div>
    </div>
    <header class="navbar">
      <a routerLink="/" class="brand">
        <img src="images/profili.jpg" alt="Logo" class="brand-logo" />
        Forumi i Shqiptarëve
      </a>
      <nav>
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Forum</a>
        @if (auth.isAdmin) {
          <a routerLink="/admin" routerLinkActive="active">Admin</a>
        }
      </nav>
      <div class="user-area">
        @if (auth.isLoggedIn) {
          <span class="user-name">{{ (auth.user$ | async)?.displayName }}</span>
          <button (click)="logout()">Dil</button>
        } @else {
          <a routerLink="/login">Hyr</a>
          <a routerLink="/register" class="btn-register">Regjistrohu</a>
        }
      </div>
    </header>
    <main>
      <router-outlet />
    </main>
    <footer>
      <p>Forum për shkëmbim ideve për produktivitetin dhe marrëdhëniet e komunitetit shqiptar.</p>
    </footer>
  `,
  styles: [`
    .banner { position: relative; width: 100%; max-height: 320px; overflow: hidden; }
    .banner-img { width: 100%; height: 320px; object-fit: cover; object-position: center; display: block; }
    .banner-overlay { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .4rem; background: rgba(10, 15, 40, .45); color: #fff; text-align: center; }
    .banner-logo { width: 84px; height: 84px; border-radius: 50%; object-fit: cover; border: 3px solid #fff; box-shadow: 0 2px 10px rgba(0,0,0,.4); }
    .banner-overlay h1 { margin: .4rem 0 0; font-size: 1.8rem; text-shadow: 0 2px 6px rgba(0,0,0,.6); }
    .banner-overlay p { margin: 0; font-size: 1rem; text-shadow: 0 1px 4px rgba(0,0,0,.6); }
    .navbar { display: flex; align-items: center; gap: 1.5rem; padding: .8rem 1.5rem; background: #1a1a2e; color: #fff; }
    .brand { display: flex; align-items: center; gap: .6rem; color: #fff; font-weight: 700; text-decoration: none; font-size: 1.1rem; }
    .brand-logo { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 2px solid #e43603; }
    nav { display: flex; gap: 1rem; flex: 1; }
    nav a { color: #ccc; text-decoration: none; }
    nav a.active, nav a:hover { color: #fff; }
    .user-area { display: flex; align-items: center; gap: .8rem; }
    .user-area a { color: #ccc; text-decoration: none; }
    .btn-register { background: #e43603; color: #fff !important; padding: .35rem .8rem; border-radius: 6px; }
    .user-name { font-size: .9rem; }
    .user-area button { background: none; border: 1px solid #666; color: #ccc; padding: .3rem .7rem; border-radius: 6px; cursor: pointer; }
    footer { text-align: center; color: #888; font-size: .85rem; padding: 2rem 1rem; }
  `],
})
export class AppComponent {
  constructor(public auth: AuthService) {}

  logout(): void {
    this.auth.logout();
  }
}